use std::{
    fs::{self, File, OpenOptions},
    io::{Read, Write},
    path::{Path, PathBuf},
    sync::Mutex,
    time::{Duration, SystemTime, UNIX_EPOCH},
};

use serde::{Deserialize, Serialize};
use tauri::{
    AppHandle, Emitter, Manager, State,
    ipc::{InvokeBody, Request, Response},
};

use crate::{
    editor::{Editor, Image},
    session::Sessions,
};

const MAX_DOCUMENT_BYTES: usize = 8 * 1024 * 1024;
const MAX_IMAGE_BYTES: u64 = 8 + 64 * 1024 * 1024 * 4;
const MAGIC: &[u8] = b"QAP1";

#[derive(Clone, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Preferences {
    pub retain_projects: bool,
    pub history_days: u32,
    pub adjust_region: bool,
    pub auto_save: bool,
    pub directory: String,
    pub prefix: String,
}

impl Default for Preferences {
    fn default() -> Self {
        Self {
            retain_projects: false,
            history_days: 0,
            adjust_region: false,
            auto_save: false,
            directory: String::new(),
            prefix: "Qapture".into(),
        }
    }
}

pub struct Storage {
    root: PathBuf,
    preferences: Mutex<Preferences>,
    files: Mutex<()>,
}

impl Storage {
    pub fn new(root: PathBuf) -> Self {
        let preferences = fs::read(root.join("output.json"))
            .ok()
            .and_then(|bytes| serde_json::from_slice(&bytes).ok())
            .unwrap_or_default();
        Self {
            root,
            preferences: Mutex::new(preferences),
            files: Mutex::new(()),
        }
    }

    pub fn preferences(&self) -> Preferences {
        self.preferences.lock().unwrap().clone()
    }

    fn path(&self, id: &str) -> Result<PathBuf, String> {
        if id.is_empty() || id.len() > 24 || !id.bytes().all(|byte| byte.is_ascii_digit()) {
            return Err("Invalid history item.".into());
        }
        Ok(self.root.join("projects").join(format!("{id}.qapture")))
    }

    fn keep(&self, title: &str, document: serde_json::Value, bytes: &[u8]) -> Result<(), String> {
        let preference = self.preferences.lock().unwrap();
        if !preference.retain_projects {
            return Err("Enable saving editable projects in Settings first.".into());
        }
        let _files = self.files.lock().unwrap();
        let header = serde_json::to_vec(&ProjectHeader {
            title: title.trim().chars().take(100).collect(),
            document,
        })
        .map_err(problem)?;
        if header.len() > MAX_DOCUMENT_BYTES {
            return Err("The annotation document is too large to retain.".into());
        }
        let path = self.path(&stamp())?;
        fs::create_dir_all(path.parent().unwrap()).map_err(problem)?;
        let pending = path.with_extension("tmp");
        let result = (|| -> std::io::Result<()> {
            let mut output = OpenOptions::new()
                .write(true)
                .create_new(true)
                .open(&pending)?;
            output.write_all(MAGIC)?;
            output.write_all(&(header.len() as u32).to_le_bytes())?;
            output.write_all(&header)?;
            output.write_all(bytes)?;
            output.sync_all()?;
            drop(output);
            fs::rename(&pending, &path)
        })();
        if result.is_err() {
            let _ = fs::remove_file(pending);
        }
        result.map_err(problem)
    }

    fn remove_expired(&self) -> Result<(), String> {
        let preferences = self.preferences.lock().unwrap();
        let days = preferences.history_days;
        if !matches!(days, 1 | 7 | 30) {
            return Ok(());
        }
        let Some(cutoff) = SystemTime::now()
            .checked_sub(Duration::from_secs(u64::from(days) * 86_400))
            .and_then(|time| time.duration_since(UNIX_EPOCH).ok())
        else {
            return Ok(());
        };
        let _files = self.files.lock().unwrap();
        for item in self.items()? {
            if item
                .id
                .parse::<u128>()
                .is_ok_and(|stamp| stamp <= cutoff.as_nanos())
            {
                let path = self.path(&item.id)?;
                // Expiration uses IDs written by Qapture and requires a valid project header.
                if item.id.len() == 24
                    && File::open(&path).is_ok_and(|mut file| read_header(&mut file).is_ok())
                {
                    fs::remove_file(path).map_err(problem)?;
                }
            }
        }
        Ok(())
    }

    fn items(&self) -> Result<Vec<ProjectItem>, String> {
        let entries = match fs::read_dir(self.root.join("projects")) {
            Ok(entries) => entries,
            Err(error) if error.kind() == std::io::ErrorKind::NotFound => return Ok(vec![]),
            Err(error) => return Err(problem(error)),
        };
        let mut items = Vec::new();
        for entry in entries {
            let entry = entry.map_err(problem)?;
            if !entry.file_type().map_err(problem)?.is_file() {
                continue;
            }
            let path = entry.path();
            let Some(id) = path.file_stem().and_then(|stem| stem.to_str()) else {
                continue;
            };
            if self.path(id).ok().as_ref() != Some(&path) {
                continue;
            }
            let title = File::open(&path)
                .ok()
                .and_then(|mut file| read_header(&mut file).ok())
                .map_or_else(|| "Unreadable project".into(), |header| header.title);
            items.push(ProjectItem {
                id: id.into(),
                title,
            });
        }
        items.sort_unstable_by(|a, b| b.id.cmp(&a.id));
        Ok(items)
    }
}

#[derive(Serialize)]
pub struct ProjectItem {
    id: String,
    title: String,
}

#[derive(Clone, Serialize, Deserialize)]
pub struct ProjectHeader {
    title: String,
    document: serde_json::Value,
}

fn read_header(file: &mut impl Read) -> Result<ProjectHeader, String> {
    let mut prefix = [0; 8];
    file.read_exact(&mut prefix).map_err(problem)?;
    if &prefix[..4] != MAGIC {
        return Err("This is not a Qapture project.".into());
    }
    let length = u32::from_le_bytes(prefix[4..].try_into().unwrap()) as usize;
    if length > MAX_DOCUMENT_BYTES {
        return Err("Project metadata is too large.".into());
    }
    let mut header = vec![0; length];
    file.read_exact(&mut header).map_err(problem)?;
    serde_json::from_slice(&header).map_err(problem)
}

pub fn stamp() -> String {
    format!(
        "{:024}",
        SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap_or_default()
            .as_nanos()
    )
}

fn problem(error: impl std::fmt::Display) -> String {
    format!("Could not access local Qapture storage. {error}")
}

#[tauri::command]
pub fn output_preferences(storage: State<'_, Storage>) -> Preferences {
    storage.preferences()
}

#[tauri::command]
pub async fn set_output_preferences(
    storage: State<'_, Storage>,
    preferences: Preferences,
) -> Result<Preferences, String> {
    if !matches!(preferences.history_days, 0 | 1 | 7 | 30) {
        return Err("Choose an available History retention period.".into());
    }
    let directory = Path::new(&preferences.directory);
    if (preferences.auto_save || !preferences.directory.is_empty())
        && (!directory.is_absolute() || !directory.is_dir())
    {
        return Err("Enter the full path to an existing folder, or clear the folder and turn off Auto Save.".into());
    }
    if preferences.prefix.is_empty()
        || preferences.prefix.chars().count() > 48
        || preferences
            .prefix
            .chars()
            .any(|ch| ch.is_control() || "<>:\"/\\|?*".contains(ch))
        || preferences.prefix.ends_with(['.', ' '])
    {
        return Err("Enter a file name prefix without Windows filename punctuation.".into());
    }
    let mut current = storage.preferences.lock().unwrap();
    let preferences = Preferences {
        adjust_region: current.adjust_region,
        ..preferences
    };
    write_preferences(&storage.root, &preferences)?;
    *current = preferences.clone();
    Ok(preferences)
}

fn write_preferences(root: &Path, preferences: &Preferences) -> Result<(), String> {
    fs::create_dir_all(root).map_err(problem)?;
    let pending = root.join("output.tmp");
    fs::write(
        &pending,
        serde_json::to_vec_pretty(preferences).map_err(problem)?,
    )
    .map_err(problem)?;
    fs::rename(&pending, root.join("output.json")).map_err(problem)
}

#[tauri::command]
pub async fn set_region_adjustment(
    storage: State<'_, Storage>,
    enabled: bool,
) -> Result<bool, String> {
    let mut current = storage.preferences.lock().unwrap();
    if current.adjust_region != enabled {
        let preferences = Preferences {
            adjust_region: enabled,
            ..current.clone()
        };
        write_preferences(&storage.root, &preferences)?;
        *current = preferences;
    }
    Ok(current.adjust_region)
}

#[tauri::command]
pub async fn list_projects(storage: State<'_, Storage>) -> Result<Vec<ProjectItem>, String> {
    storage.remove_expired()?;
    let _files = storage.files.lock().unwrap();
    storage.items()
}

pub fn schedule_expiration(app: AppHandle) {
    std::thread::spawn(move || {
        loop {
            let _ = app.state::<Storage>().remove_expired();
            std::thread::sleep(Duration::from_secs(3600));
        }
    });
}

#[tauri::command]
pub async fn load_project_preview(
    storage: State<'_, Storage>,
    id: String,
) -> Result<Response, String> {
    let _files = storage.files.lock().unwrap();
    let path = storage.path(&id)?;
    if !fs::symlink_metadata(&path)
        .map_err(problem)?
        .file_type()
        .is_file()
    {
        return Err("The History item is not a project file.".into());
    }
    let mut file = File::open(path).map_err(problem)?;
    let mut prefix = [0; 8];
    file.read_exact(&mut prefix).map_err(problem)?;
    let header_length = u32::from_le_bytes(prefix[4..].try_into().unwrap()) as usize;
    if &prefix[..4] != MAGIC || header_length > MAX_DOCUMENT_BYTES {
        return Err("The History preview contains invalid metadata.".into());
    }
    let maximum = 8 + header_length as u64 + MAX_IMAGE_BYTES;
    let mut packet = prefix.to_vec();
    file.take(maximum - 7)
        .read_to_end(&mut packet)
        .map_err(problem)?;
    if packet.len() as u64 > maximum || packet.len() < 8 + header_length + 8 {
        return Err("The History preview has an invalid size.".into());
    }
    Ok(Response::new(packet))
}

#[tauri::command]
pub async fn keep_project(
    app: AppHandle,
    storage: State<'_, Storage>,
    editor: State<'_, Editor>,
    title: String,
    document: serde_json::Value,
) -> Result<(), String> {
    editor.with_original(|bytes| storage.keep(&title, document, bytes))?;
    let _ = app.emit_to("main", "qapture-project-saved", ());
    Ok(())
}

#[tauri::command]
pub async fn keep_layer_project(
    app: AppHandle,
    storage: State<'_, Storage>,
    request: Request<'_>,
) -> Result<(), String> {
    let InvokeBody::Raw(packet) = request.body() else {
        return Err("Missing project images.".into());
    };
    let mut bytes = packet.as_slice();
    let header = read_header(&mut bytes)?;
    Image::dimensions(bytes)?;
    storage.keep(&header.title, header.document, bytes)?;
    let _ = app.emit_to("main", "qapture-project-saved", ());
    Ok(())
}

#[tauri::command]
pub async fn delete_project(storage: State<'_, Storage>, id: String) -> Result<(), String> {
    let _files = storage.files.lock().unwrap();
    fs::remove_file(storage.path(&id)?).map_err(problem)
}

#[tauri::command]
pub async fn clear_projects(storage: State<'_, Storage>) -> Result<(), String> {
    let _files = storage.files.lock().unwrap();
    for item in storage.items()? {
        fs::remove_file(storage.path(&item.id)?).map_err(problem)?;
    }
    Ok(())
}

#[tauri::command]
pub async fn reopen_project(
    app: AppHandle,
    storage: State<'_, Storage>,
    id: String,
) -> Result<(), String> {
    let (image, document) = {
        let _files = storage.files.lock().unwrap();
        let mut file = File::open(storage.path(&id)?).map_err(problem)?;
        let header = read_header(&mut file)?;
        let mut packet = Vec::new();
        file.take(MAX_IMAGE_BYTES + 1)
            .read_to_end(&mut packet)
            .map_err(problem)?;
        (Image::from_packet(packet)?, header)
    };
    app.state::<Sessions>()
        .open_editor(&app, image, Some(document))
}

#[tauri::command]
pub async fn import_image(app: AppHandle, request: Request<'_>) -> Result<(), String> {
    let InvokeBody::Raw(packet) = request.body() else {
        return Err("The imported pixels are missing.".into());
    };
    if packet.len() as u64 > MAX_IMAGE_BYTES {
        return Err("The imported image is too large.".into());
    }
    let image = Image::from_packet(packet.clone())?;
    app.state::<Sessions>().open_editor(&app, image, None)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn region_adjustment_defaults_off_and_survives_a_restart() {
        let directory = std::env::temp_dir().join(format!("qapture-adjustment-{}", stamp()));
        fs::create_dir(&directory).unwrap();
        fs::write(directory.join("output.json"), br#"{"retainProjects":true}"#).unwrap();
        let previous = Storage::new(directory.clone()).preferences();
        assert!(!previous.adjust_region);
        write_preferences(
            &directory,
            &Preferences {
                adjust_region: true,
                ..previous
            },
        )
        .unwrap();
        let restored = Storage::new(directory.clone()).preferences();
        assert!(restored.adjust_region);
        assert!(restored.retain_projects);
        fs::remove_file(directory.join("output.json")).unwrap();
        fs::remove_dir(directory).unwrap();
    }

    #[test]
    fn expiration_keeps_new_projects_and_leaves_exports_alone() {
        let directory = std::env::temp_dir().join(format!("qapture-expiration-{}", stamp()));
        let storage = Storage::new(directory.clone());
        storage.preferences.lock().unwrap().retain_projects = true;
        let packet = [1, 0, 0, 0, 1, 0, 0, 0, 1, 2, 3, 255];
        storage
            .keep("Old", serde_json::json!({"marks": []}), &packet)
            .unwrap();
        let old = storage.path("000000000000000000000001").unwrap();
        fs::rename(storage.path(&storage.items().unwrap()[0].id).unwrap(), &old).unwrap();
        storage
            .keep("New", serde_json::json!({"marks": []}), &packet)
            .unwrap();
        let export = directory.join("projects/export.png");
        fs::write(&export, b"fixture").unwrap();
        storage.remove_expired().unwrap();
        assert!(old.exists());
        storage.preferences.lock().unwrap().history_days = 1;
        storage.remove_expired().unwrap();
        assert!(!old.exists());
        assert_eq!(storage.items().unwrap()[0].title, "New");
        assert!(export.exists());
        fs::remove_file(export).unwrap();
        fs::remove_file(storage.path(&storage.items().unwrap()[0].id).unwrap()).unwrap();
        fs::remove_dir(directory.join("projects")).unwrap();
        fs::remove_dir(directory).unwrap();
    }

    #[test]
    fn retention_is_opt_in_and_project_files_keep_the_original_separate() {
        let directory = std::env::temp_dir().join(format!("qapture-fixture-{}", stamp()));
        let storage = Storage::new(directory.clone());
        let packet = [1, 0, 0, 0, 1, 0, 0, 0, 1, 2, 3, 255];
        let document = serde_json::json!({"marks": []});
        assert!(storage.keep("Fixture", document.clone(), &packet).is_err());
        assert!(!directory.exists());
        assert!(storage.path("../output").is_err());
        storage.preferences.lock().unwrap().retain_projects = true;
        storage.keep("ภาษาไทย", document.clone(), &packet).unwrap();
        let items = storage.items().unwrap();
        assert_eq!(items.len(), 1);
        assert_eq!(items[0].title, "ภาษาไทย");
        let path = storage.path(&items[0].id).unwrap();
        let mut file = File::open(&path).unwrap();
        assert_eq!(read_header(&mut file).unwrap().document, document);
        let mut restored = Vec::new();
        file.read_to_end(&mut restored).unwrap();
        assert_eq!(restored, packet);
        drop(file);
        fs::remove_file(path).unwrap();
        fs::remove_dir(directory.join("projects")).unwrap();
        fs::remove_dir(directory).unwrap();
    }
}
