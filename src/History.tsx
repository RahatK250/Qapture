import { ChoiceField } from './ChoiceField'
import { invoke } from '@tauri-apps/api/core'
import { listen } from '@tauri-apps/api/event'
import { FolderOpen, Images } from 'lucide-react'
import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import './history.css'
import { imagePacket, restoreDocument } from './editor-document'

import { decodeImage, paintMark } from './markup'

export type OutputPreferences = {
  retainProjects: boolean
  autoSave: boolean
  directory: string
  prefix: string
  historyDays: number
}
type Project = { id: string; title: string }

export function History() {
  const [items, setItems] = useState<Project[]>([])
  const [search, setSearch] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [clear, setClear] = useState(false)
  const [deleting, setDeleting] = useState<string>()
  const [page, setPage] = useState(0)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    let mounted = true
    let revision = 0
    const refresh = async () => {
      const request = ++revision
      try {
        const projects = await invoke<Project[]>('list_projects')
        if (mounted && revision === request) { setItems(projects); setLoaded(true) }
      } catch (problem) { if (mounted && revision === request) setMessage(String(problem)) }
    }
    const subscribed = listen('qapture-project-saved', refresh)
    void subscribed.then(() => { if (mounted) void refresh() }, (problem) => {
      if (mounted) { setMessage(String(problem)); void refresh() }
    })
    return () => { mounted = false; void subscribed.then((stop) => stop(), () => undefined) }
  }, [])

  async function perform(action: () => Promise<void>) {
    if (busy) return
    setBusy(true)
    setMessage('')
    try { await action() } catch (problem) { setMessage(String(problem)) } finally { setBusy(false) }
  }

  function loadFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!file) return
    void perform(async () => {
      if (!['image/png', 'image/jpeg', 'image/webp', 'image/bmp'].includes(file.type)) {
        throw Error('Choose a PNG, JPG, WebP or BMP image.')
      }
      const bitmap = await createImageBitmap(file)
      try {
        if (bitmap.width * bitmap.height > 24 * 1024 * 1024) throw Error('Choose an image smaller than 24 megapixels.')
        const canvas = document.createElement('canvas')
        canvas.width = bitmap.width
        canvas.height = bitmap.height
        const ctx = canvas.getContext('2d', { willReadFrequently: true })
        if (!ctx) throw Error('Could not read the selected image.')
        ctx.drawImage(bitmap, 0, 0)
        await invoke('import_image', imagePacket(canvas))
      } finally {
        bitmap.close()
      }
    })
  }

  const filtered = items.filter((item) => item.title.toLowerCase().includes(search.toLowerCase()))
  const pageSize = 8
  const lastPage = Math.max(0, Math.ceil(filtered.length / pageSize) - 1)
  const currentPage = Math.min(page, lastPage)
  const visible = filtered.slice(currentPage * pageSize, (currentPage + 1) * pageSize)
  const visibleIds = visible.map(({ id }) => id).join(',')
  const thumbnails = useRef(new Map<string, HTMLCanvasElement>())
  const [failedPreviews, setFailedPreviews] = useState<Set<string>>(new Set())

  useEffect(() => {
    let active = true
    async function loadPreviews() {
      for (const id of visibleIds.split(',').filter(Boolean)) {
        if (!active) return
        const canvas = thumbnails.current.get(id)
        if (!canvas) continue
        try {
          const packet = await invoke<ArrayBuffer>('load_project_preview', { id })
          if (!active) return
          const headerLength = new DataView(packet).getUint32(4, true)
          const header = JSON.parse(new TextDecoder().decode(new Uint8Array(packet, 8, headerLength)))
          const image = decodeImage(packet, 8 + headerLength)
          const doc = restoreDocument(header.document, image)
          const source = document.createElement('canvas')
          source.width = image.width
          source.height = image.height
          const ctx = source.getContext('2d')
          if (!ctx) throw Error('Preview unavailable.')
          ctx.putImageData(new ImageData(image.pixels, image.width, image.height), 0, 0)
          for (const mark of doc.marks) paintMark(ctx, mark)
          const area = doc.crop ?? { x: 0, y: 0, width: image.width, height: image.height }
          const scale = Math.min(1, 240 / area.width, 144 / area.height)
          canvas.width = Math.max(1, Math.round(area.width * scale))
          canvas.height = Math.max(1, Math.round(area.height * scale))
          canvas.getContext('2d')?.drawImage(source, area.x, area.y, area.width, area.height, 0, 0, canvas.width, canvas.height)
          source.width = 0
        } catch {
          if (active) setFailedPreviews((previous) => new Set(previous).add(id))
        }
      }
    }
    void loadPreviews()
    return () => { active = false }
  }, [visibleIds])

  return <section className="history-page" aria-labelledby="history-title">
    <h1 id="history-title">Capture history</h1>
    <p className="history-muted">Find and reopen captures you saved as editable projects.</p>
    <div className="history-actions">
      <label className="history-search">Search <input type="search" value={search} onChange={(event) => { setSearch(event.target.value); setPage(0) }} placeholder="Project name" /></label>
      <label className="shortcut-button import-button">
        Import image <input type="file" accept="image/png,image/jpeg,image/webp,image/bmp" onChange={loadFile} disabled={busy} />
      </label>
      <button className="shortcut-button" disabled={busy || !items.length} onClick={() => setClear(true)}>Clear history</button>
    </div>
    {clear && <div className="history-confirm" role="alert">
      <p>Delete all editable project files on this device?</p>
      <div className="history-confirm-actions">
        <button className="shortcut-button" onClick={() => setClear(false)}>Cancel</button>
        <button className="shortcut-button history-delete-all" disabled={busy} onClick={() => void perform(async () => {
          await invoke('clear_projects')
          setItems([])
          setClear(false)
        })}>Delete all</button>
      </div>
    </div>}
    <ul className="history-list">
      {visible.map((item) => <li key={item.id}>
        <div className="history-item">
          <div className="history-preview">
            {failedPreviews.has(item.id) ? <span>Preview unavailable</span> : <canvas role="img" aria-label={`Preview of ${item.title || 'capture'}`} ref={(canvas) => {
              if (canvas) thumbnails.current.set(item.id, canvas)
              else thumbnails.current.delete(item.id)
            }} />}
          </div>
          <span>{item.title || 'Capture'}</span>
        </div>
        <div className="history-actions">
          <button className="shortcut-button" disabled={busy} onClick={() => void perform(async () => { await invoke('reopen_project', { id: item.id }) })}>Open</button>
          {deleting === item.id && <button className="shortcut-button" onClick={() => setDeleting(undefined)}>Cancel</button>}
          <button className="shortcut-button" disabled={busy} onClick={() => {
            if (deleting !== item.id) { setDeleting(item.id); return }
            void perform(async () => {
              await invoke('delete_project', { id: item.id })
              setItems((current) => current.filter((entry) => entry.id !== item.id))
              setDeleting(undefined)
            })
          }}>{deleting === item.id ? 'Confirm delete' : 'Delete'}</button>
        </div>
      </li>)}
    </ul>
    {lastPage > 0 && <div className="history-actions" aria-label="History pages">
      <button className="shortcut-button" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}>Previous</button>
      <span>Page {currentPage + 1} of {lastPage + 1}</span>
      <button className="shortcut-button" disabled={currentPage === lastPage} onClick={() => setPage(currentPage + 1)}>Next</button>
    </div>}
    {items.length > 0 && !filtered.length && <p className="history-muted">No matching projects.</p>}
    {loaded && !items.length && <div className="history-empty">
      <Images size={26} aria-hidden="true" />
      <h2>No saved projects yet</h2>
      <p>Enable <strong>Editable projects</strong> in Settings, then use <strong>Save to History</strong> in the editor to reopen a capture here.</p>
    </div>}
    <p role="status">{message}</p>
  </section>
}

export function StorageSettings() {
  const [preferences, setPreferences] = useState<OutputPreferences>()
  const [startWithWindows, setStartWithWindows] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    let active = true
    void Promise.all([invoke<OutputPreferences>('output_preferences'), invoke<boolean>('startup_enabled')])
      .then(([output, startup]) => {
        if (active) {
          setPreferences(output)
          setStartWithWindows(startup)
        }
      }).catch((problem) => { if (active) setMessage(String(problem)) })
    return () => { active = false }
  }, [])

  async function perform(action: () => Promise<void>) {
    if (busy) return
    setBusy(true)
    setMessage('')
    try { await action() } catch (problem) { setMessage(String(problem)) } finally { setBusy(false) }
  }

  return <section className="history-page" aria-labelledby="storage-title">
    <h1 id="storage-title">Settings</h1>
    {preferences && <form className="history-settings" onSubmit={(event) => {
      event.preventDefault()
      void perform(async () => {
        setPreferences(await invoke<OutputPreferences>('set_output_preferences', { preferences }))
        setMessage('Settings saved')
      })
    }}>
      <section className="settings-card" aria-labelledby="history-settings-title">
        <h2 id="history-settings-title">History</h2>
        <label className="settings-row">
          <span><strong>Editable projects</strong><small>Enables Save to History in the editor. Saved projects retain the original pixels.</small></span>
          <input type="checkbox" checked={preferences.retainProjects} onChange={(event) => setPreferences({ ...preferences, retainProjects: event.target.checked })} />
        </label>
        <div className="settings-row">
          <span><strong>Delete projects after</strong><small>Permanently deletes expired projects, including existing ones. Exported images are kept.</small></span>
          <ChoiceField label="Delete projects after" value={String(preferences.historyDays)} choices={[
            { value: '0', label: 'Never' }, { value: '1', label: '1 day' },
            { value: '7', label: '7 days' }, { value: '30', label: '30 days' },
          ]} onChange={(days) => setPreferences({ ...preferences, historyDays: Number(days) })} />
        </div>
      </section>
      <section className="settings-card" aria-labelledby="export-settings-title">
        <h2 id="export-settings-title">Image export</h2>
        <label className="settings-row">
          <span><strong>Auto Save</strong><small>Save an image to the export folder when closing the editor.</small></span>
          <input type="checkbox" checked={preferences.autoSave} onChange={(event) => setPreferences({ ...preferences, autoSave: event.target.checked })} />
        </label>
        <div className="settings-fields">
          <div className="folder-setting">
            <label htmlFor="export-directory">Export folder</label>
            <div className="folder-picker">
              <input id="export-directory" value={preferences.directory} aria-describedby="export-directory-hint"
                onChange={(event) => setPreferences({ ...preferences, directory: event.target.value })} placeholder="Ask where to save" />
              <button className="shortcut-button" type="button" disabled={busy} onClick={() => void perform(async () => {
                const directory = await invoke<string | null>('choose_export_folder', { initial: preferences.directory })
                if (directory) setPreferences((current) => current && { ...current, directory })
              })}><FolderOpen size={15} aria-hidden="true" /> Browse…</button>
            </div>
            <small id="export-directory-hint">Leave blank to choose a location each time you save.</small>
          </div>
          <label>File name prefix <input value={preferences.prefix} onChange={(event) => setPreferences({ ...preferences, prefix: event.target.value })} maxLength={48} required /></label>
        </div>
      </section>
      <section className="settings-card" aria-labelledby="startup-settings-title">
        <h2 id="startup-settings-title">Startup</h2>
        <label className="settings-row">
          <span><strong>Start with Windows</strong><small>Open Qapture in the tray at sign-in. This setting takes effect immediately.</small></span>
          <input type="checkbox" checked={startWithWindows} disabled={busy} onChange={(event) => {
            const enabled = event.target.checked
            void perform(async () => {
              await invoke('set_startup', { enabled })
              setStartWithWindows(enabled)
            })
          }} />
        </label>
      </section>
      <div className="settings-save">
        <p role="status">{message}</p>
        <button type="submit" className="shortcut-button" disabled={busy}>Save storage settings</button>
      </div>
    </form>}
    {!preferences && <p role="status">{message}</p>}
  </section>
}
