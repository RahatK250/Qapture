import { invoke } from '@tauri-apps/api/core'
import { getCurrentWindow } from '@tauri-apps/api/window'
import { ArrowDownToLine, ArrowUpRight, Blend, Circle, Clipboard, Crop, Grid2X2, Hash, Highlighter, Minus, MousePointerClick, MousePointer2, Pencil, Pin, Plus, RectangleHorizontal, Redo2, Square, Type, Undo2, X } from 'lucide-react'
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import icon from '../src-tauri/icons/icon.ico?url'
import { boundsOf, decodeImage, defaultFontSize, imagePoint, inside, resize, selectionBox, textFont, textInset, textLineHeight, translate, visibleMark, type ImageSize, type Mark, type Point, type Tool } from './markup'
import { applyTextEdit, commit, compose, emptyHistory, encode, imagePacket, imagePixels, redo, renderDocument, undo, type Document } from './editor-document'
import { defaults, EditorProperties, type Properties } from './EditorProperties'
import { ChoiceField } from './ChoiceField'
import { appendCapture, packLayers, rasterize, unpackLayers, type Placement } from './capture-layers'
import { ScanText, ImagePlus } from 'lucide-react'
import { OcrDialog } from './OcrDialog'
import type { OutputPreferences } from './History'
import './editor.css'

type EditorTool = Tool | 'select' | 'crop'
const tools = [
  { id: 'select', label: 'Select', icon: MousePointer2, key: 'V' },
  { id: 'rectangle', label: 'Rectangle', icon: Square, key: 'R' },
  { id: 'ellipse', label: 'Ellipse', icon: Circle, key: 'O' },
  { id: 'arrow', label: 'Arrow', icon: ArrowUpRight, key: 'A' },
  { id: 'line', label: 'Line', icon: Minus, key: 'L' },
  { id: 'pen', label: 'Pen', icon: Pencil, key: 'P' },
  { id: 'highlighter', label: 'Highlighter', icon: Highlighter, key: 'H' },
  { id: 'text', label: 'Text', icon: Type, key: 'T' },
  { id: 'pointer', label: 'Mouse pointer', icon: MousePointerClick, key: 'M' },
  { id: 'step', label: 'Step number', icon: Hash, key: 'N' },
  { id: 'blur', label: 'Blur', icon: Blend, key: 'B' },
  { id: 'mosaic', label: 'Mosaic', icon: Grid2X2 },
  { id: 'redact', label: 'Solid redaction', icon: RectangleHorizontal },
  { id: 'crop', label: 'Crop', icon: Crop },
] as const

type Gesture = { pointer: number; start: Point; action: 'draw' | 'move' | 'resize' | 'crop'; original: Mark; mark: Mark }
type TextEntry = { mark: Mark; isNew: boolean }
type SavedProject = { title: string; document: unknown }
const preferencesKey = 'qapture.editor.tools'
const presetsKey = 'qapture.editor.presets'
const lastToolKey = 'qapture.editor.last-tool'
type Preset = { name: string; tool?: EditorTool; values: Properties }

function loadPresets(): Preset[] {
  try {
    const saved = JSON.parse(localStorage.getItem(presetsKey) ?? '[]')
    return Array.isArray(saved) ? saved : []
  } catch { return [] }
}

function loadPreferences(): Partial<Record<EditorTool, Properties>> {
  try { return JSON.parse(localStorage.getItem(preferencesKey) ?? '{}') ?? {} } catch { return {} }
}

function loadLastTool(): EditorTool {
  try {
    const saved = localStorage.getItem(lastToolKey)
    return tools.find(({ id }) => id === saved)?.id ?? 'pen'
  } catch { return 'pen' }
}

export function Editor() {
  const [baseSize, setImage] = useState<ImageSize>()
  const [placement, setPlacement] = useState<Placement>('right')
  const [adding, setAdding] = useState(false)
  const captureActive = useRef(false)
  const [tool, setTool] = useState<EditorTool>(loadLastTool)
  const [preferences, setPreferences] = useState(loadPreferences)
  const [history, setHistory] = useState(emptyHistory)
  const [selectedId, setSelectedId] = useState<string>()
  const [draft, setDraft] = useState<Gesture>()
  const [textEntry, setTextEntry] = useState<TextEntry>()
  const [available, setAvailable] = useState<ImageSize>({ width: 0, height: 0 })
  const [zoom, setZoom] = useState<number>()
  const [mime, setMime] = useState('image/png')
  const [output, setOutput] = useState<OutputPreferences>()
  const [projectTitle, setProjectTitle] = useState('')
  const [reopened, setReopened] = useState(false)
  const [keeping, setKeeping] = useState(false)
  const [autoSaving, setAutoSaving] = useState(false)
  const [autoSaveFailed, setAutoSaveFailed] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [ocrImage, setOcrImage] = useState<HTMLCanvasElement>()
  const [exporting, setExporting] = useState<'copy' | 'save' | 'pin'>()
  const [presets, setPresets] = useState(loadPresets)
  const [presetName, setPresetName] = useState('')
  const [presetChoices, setPresetChoices] = useState<Partial<Record<EditorTool, string>>>({})
  const presetPanel = useRef<HTMLDivElement>(null)
  const opening = useRef<Promise<{ capture: ImageSize; restored: Document; title?: string }> | null>(null)
  const preferencesRequest = useRef<Promise<OutputPreferences> | null>(null)
  const editor = useRef<HTMLElement>(null)
  const workspace = useRef<HTMLDivElement>(null)
  const source = useRef<HTMLCanvasElement | null>(null)
  const preview = useRef<HTMLCanvasElement>(null)
  const gesture = useRef<Gesture | null>(null)
  const textInput = useRef<HTMLTextAreaElement>(null)
  const activeText = useRef<TextEntry>(undefined)
  const closeRequest = useRef<() => void>(() => undefined)
  const closeActive = useRef(false)

  const doc = history.current
  const image = doc.canvas ?? baseSize
  const selected = doc.marks.find((item) => item.id === selectedId)
  const activeMark = draft && (draft.action === 'move' || draft.action === 'resize') ? draft.mark : selected
  const propertyTool = textEntry?.mark.tool ?? selected?.tool ?? tool
  const toolPresets = presets.filter((preset) => preset.tool === propertyTool)
  const legacyPresets = presets.filter((preset) => preset.tool === undefined)
  const chosenPreset = toolPresets.find(({ name }) => name === presetChoices[propertyTool])?.name ?? ''
  const standard = propertyTool === 'highlighter' ? { ...defaults, color: '#ffdc29', width: 22, opacity: .4 }
    : propertyTool === 'pointer' ? { ...defaults, color: '#ffffff', width: 30 } : defaults
  const props = { ...standard, ...preferences[propertyTool] }
  const values = textEntry?.mark ?? selected ?? props
  const fit = image ? Math.min(1, available.width / image.width, available.height / image.height) : 0
  const scale = zoom ?? fit

  function readOutputPreferences() {
    preferencesRequest.current ??= invoke<OutputPreferences>('output_preferences')
      .finally(() => { preferencesRequest.current = null })
    return preferencesRequest.current
  }

  useEffect(() => {
    let active = true
    opening.current ??= Promise.all([
      invoke<ArrayBuffer>('load_edit_image').then(decodeImage),
      invoke<SavedProject | null>('load_edit_document'),
    ]).then(([capture, project]) => {
      const { restored, base } = unpackLayers(project?.document ?? null, capture)
      source.current = base
      return { capture: { width: base.width, height: base.height }, restored, title: project?.title }
    })
    void opening.current.then(({ capture, restored, title }) => {
      if (!active) return
      setProjectTitle(title ?? '')
      setReopened(title !== undefined)
      setHistory({ ...emptyHistory, current: restored })
      setImage(capture)
    }).catch((problem) => {
      if (active) setError(String(problem))
    })
    void readOutputPreferences().then((prefs) => {
      if (active) setOutput(prefs)
    }).catch((problem) => { if (active) setError(String(problem)) })
    return () => { active = false }
  }, [])

  useEffect(() => {
    const unlisten = getCurrentWindow().onCloseRequested((event) => {
      event.preventDefault()
      closeRequest.current()
    })
    void unlisten.catch((problem) => setError(String(problem)))
    return () => { void unlisten.then((dispose) => dispose(), () => undefined) }
  }, [])

  useEffect(() => {
    let pending = Promise.resolve()
    function focusChanged() {
      const target = document.activeElement
      const active = document.hasFocus() && target instanceof HTMLElement && target.matches('textarea, input:not([type]), input[type="number"]')
      pending = pending.then(() => invoke<void>('set_editor_text_input', { active })).catch((problem) => setError(String(problem)))
    }
    document.addEventListener('focusin', focusChanged)
    document.addEventListener('focusout', focusChanged)
    window.addEventListener('focus', focusChanged)
    window.addEventListener('blur', focusChanged)
    return () => {
      document.removeEventListener('focusin', focusChanged)
      document.removeEventListener('focusout', focusChanged)
      window.removeEventListener('focus', focusChanged)
      window.removeEventListener('blur', focusChanged)
    }
  }, [])

  useEffect(() => {
    try { localStorage.setItem(preferencesKey, JSON.stringify(preferences)) } catch { /* Preferences remain available in this window. */ }
  }, [preferences])

  useEffect(() => {
    try { localStorage.setItem(presetsKey, JSON.stringify(presets)) } catch { /* Presets remain available in this window. */ }
  }, [presets])

  useLayoutEffect(() => {
    editor.current?.focus({ preventScroll: true })
    const target = workspace.current
    if (!target) return
    const observer = new ResizeObserver(([entry]) => {
      setAvailable({ width: entry.contentRect.width, height: entry.contentRect.height })
    })
    observer.observe(target)
    return () => observer.disconnect()
  }, [])

  useLayoutEffect(() => {
    if (!image || !source.current || !preview.current) return
    let marks = doc.marks.map((mark) => {
      if (textEntry?.mark.id === mark.id) return { ...mark, text: '' }
      return draft?.mark.id === mark.id ? draft.mark : mark
    })
    if (draft?.action === 'draw') marks = [...marks, draft.mark]
    if (textEntry?.isNew && textEntry.mark.background) marks = [...marks, textEntry.mark]
    renderDocument(preview.current, source.current, marks, !!doc.canvas)
  }, [image, doc.marks, doc.canvas, draft, textEntry])

  useLayoutEffect(() => {
    const input = textInput.current
    if (!textEntry || !input) return
    input.focus({ preventScroll: true })
    input.setSelectionRange(input.value.length, input.value.length)
  }, [textEntry])

  function edit(update: (previous: Document) => Document) {
    setHistory((previous) => commit(previous, update(previous.current)))
  }

  function choose(next: EditorTool) {
    if (gesture.current) return
    if (next !== 'select') setSelectedId(undefined)
    setTool(next)
    try { localStorage.setItem(lastToolKey, next) } catch { /* The tool remains active in this window. */ }
  }

  function pointFor(event: PointerEvent<HTMLCanvasElement>) {
    return imagePoint({ x: event.clientX, y: event.clientY }, event.currentTarget.getBoundingClientRect(), image!)
  }

  function start(event: PointerEvent<HTMLCanvasElement>) {
    if (!image || event.button !== 0 || gesture.current || exporting || document.querySelector('.choice-panel:popover-open, #editor-presets:popover-open')) return
    const point = pointFor(event)
    const current = finishText()
    let action: Gesture['action'] = 'draw'
    let mark: Mark
    if (tool === 'select') {
      const bounds = selected && selectionBox(selected)
      const onHandle = bounds && Math.hypot(point.x - bounds.x - bounds.width, point.y - bounds.y - bounds.height) < 14 / scale
      const item = onHandle ? selected : [...current.marks].reverse().find((entry) => inside(point, selectionBox(entry), 4 / scale))
      setSelectedId(item?.id)
      if (!item) return
      mark = item
      action = onHandle ? 'resize' : 'move'
    } else {
      action = tool === 'crop' ? 'crop' : 'draw'
      mark = { ...props, id: crypto.randomUUID(), tool: tool === 'crop' ? 'rectangle' : tool, points: [point] }
      if (tool === 'step') {
        const number = Math.max(0, ...doc.marks.filter((item) => item.tool === 'step').map((item) => +(item.text ?? 0))) + 1
        mark = { ...mark, width: Math.max(12, mark.width), text: String(number) }
      }
      if (tool === 'text') mark.text = ''
    }
    gesture.current = { pointer: event.pointerId, start: point, action, original: mark, mark }
    setDraft(gesture.current)
    event.currentTarget.focus({ preventScroll: true })
    event.currentTarget.setPointerCapture(event.pointerId)
    setNotice('')
  }

  function extend(event: PointerEvent<HTMLCanvasElement>) {
    const active = gesture.current
    if (!active || active.pointer !== event.pointerId) return
    const point = pointFor(event)
    const { original, start, action } = active
    let { mark } = active
    if (action === 'move') mark = translate(original, point.x - start.x, point.y - start.y)
    else if (action === 'resize') {
      const padding = (selectionBox(original).width - boundsOf(original.points).width) / 2
      mark = resize(original, ['step', 'pointer'].includes(original.tool) ? point : { x: point.x - padding, y: point.y - padding })
    } else if (mark.tool === 'pen' || mark.tool === 'highlighter') {
      const last = mark.points.at(-1)!
      if (point.x !== last.x || point.y !== last.y) mark = { ...mark, points: [...mark.points, point] }
    } else if (!['step', 'pointer'].includes(mark.tool)) mark = { ...mark, points: [start, point] }
    if (mark === active.mark) return
    gesture.current = { ...active, mark }
    setDraft(gesture.current)
  }

  function cancel() {
    gesture.current = null
    setDraft(undefined)
  }

  function finish(event: PointerEvent<HTMLCanvasElement>) {
    if (gesture.current?.pointer !== event.pointerId) return
    const wasClick = Math.hypot(pointFor(event).x - gesture.current.start.x, pointFor(event).y - gesture.current.start.y) < 2 / scale
    extend(event)
    const { action, mark } = gesture.current
    cancel()
    if (action === 'crop') {
      const { x, y, width, height } = boundsOf(mark.points)
      const crop = { x: Math.floor(x), y: Math.floor(y), width: Math.ceil(x + width) - Math.floor(x), height: Math.ceil(y + height) - Math.floor(y) }
      if (!wasClick && crop.width > 1 && crop.height > 1) edit((previous) => ({ ...previous, crop }))
      return
    }
    if (action !== 'draw') {
      if (!wasClick) edit((previous) => ({
        ...previous,
        marks: previous.marks.map((entry) => entry.id === mark.id ? { ...entry, points: mark.points, width: mark.width } : entry),
      }))
      return
    }
    if (mark.tool === 'text' && image) {
      // Pointer down can blur a pending Size input. Use the committed default at pointer up.
      const textMark = { ...mark, fontSize: props.fontSize }
      const { x, y } = mark.points[0]
      if (wasClick || !visibleMark(textMark)) {
        const lineHeight = (textMark.fontSize ?? defaultFontSize) * textLineHeight
        const left = Math.max(0, Math.min(x, image.width - 64))
        const top = Math.max(0, Math.min(y, image.height - lineHeight))
        textMark.points = [{ x: left, y: top }, { x: Math.min(left + 350, image.width), y: Math.min(top + Math.max(115, lineHeight), image.height) }]
      }
      if (visibleMark(textMark)) beginText(textMark, true)
      return
    }
    if (!visibleMark(mark)) return
    edit((previous) => ({ ...previous, marks: [...previous.marks, mark] }))
  }

  function beginText(mark: Mark, isNew = false) {
    const entry = { mark, isNew }
    activeText.current = entry
    setTextEntry(entry)
    setTool('select')
    setSelectedId(mark.id)
  }

  function finishText(discard = false) {
    const entry = activeText.current
    if (!entry) return doc
    activeText.current = undefined
    const text = textInput.current?.value ?? entry.mark.text ?? ''
    textInput.current?.blur()
    setTextEntry(undefined)
    if (discard) {
      if (entry.isNew) setSelectedId(undefined)
      return doc
    }
    const next = applyTextEdit(doc, entry.mark, text, entry.isNew)
    if (!text.trim()) setSelectedId(undefined)
    if (next !== doc) edit((previous) => applyTextEdit(previous, entry.mark, text, entry.isNew))
    return next
  }

  function updateProperties(change: Partial<Properties>) {
    setPreferences((previous) => ({ ...previous, [propertyTool]: { ...props, ...change } }))
    if (selected) edit((previous) => ({
      ...previous, marks: previous.marks.map((mark) => mark.id === selected.id ? { ...mark, ...change } : mark),
    }))
  }

  function objectAction(action: 'delete' | 'duplicate' | 'front' | 'back') {
    if (!selected || draft) return
    const remaining = doc.marks.filter((mark) => mark.id !== selected.id)
    if (action === 'duplicate') {
      const clone = { ...translate(selected, 12, 12), id: crypto.randomUUID() }
      edit(() => ({ ...doc, marks: [...doc.marks, clone] }))
      setSelectedId(clone.id)
      return
    }
    const marks = action === 'delete' ? remaining : action === 'front' ? [...remaining, selected] : [selected, ...remaining]
    edit(() => ({ ...doc, marks }))
    if (action === 'delete') setSelectedId(undefined)
  }

  async function exportImage(action: 'copy' | 'save' | 'pin', chooseLocation = false) {
    if (!source.current || exporting || gesture.current) return
    const current = finishText()
    setExporting(action)
    setError('')
    setNotice('')
    try {
      const composed = compose(source.current, current)
      if (action === 'save') {
        const blob = await encode(composed, mime)
        const bytes = new Uint8Array(await blob.arrayBuffer())
        if (output?.directory && !chooseLocation) {
          await invoke('save_to_export_folder', bytes)
          setNotice('Image saved to the export folder')
        } else {
          const saved = await invoke<boolean>('save_edited_image', bytes)
          setNotice(saved ? 'Image saved' : 'Save cancelled')
        }
      } else if (action === 'pin') {
        await invoke('pin_image', imagePacket(composed))
        setNotice('Pinned above other windows')
      } else {
        if (current.canvas) {
          await invoke('copy_edited_image', imagePacket(composed), { headers: { 'X-Qapture-Canvas': '1' } })
        } else if (current.crop) {
          await invoke('copy_edited_image', imagePacket(composed), { headers: { 'X-Qapture-Cropped': '1' } })
        } else await invoke('copy_edited_image', new Uint8Array(imagePixels(composed).buffer))
        setNotice('Copied to clipboard')
      }
    } catch (problem) {
      setError(String(problem))
    } finally {
      setExporting(undefined)
    }
  }

  async function addCapture() {
    if (!source.current || captureActive.current || closeActive.current || exporting || keeping || gesture.current) return
    if (doc.crop) { setError('Reset the export crop before adding another capture.'); return }
    const current = finishText()
    captureActive.current = true
    setAdding(true)
    setError('')
    setNotice('')
    try {
      const packet = await invoke<ArrayBuffer>('capture_layer')
      if (!packet.byteLength) return
      const id = crypto.randomUUID()
      const next = appendCapture(current, source.current, rasterize(decodeImage(packet)), placement, id)
      edit(() => next)
      setTool('select')
      setSelectedId(id)
      setZoom(undefined)
      setNotice('Capture added. Drag the image to move it, or drag its corner to resize.')
    } catch (problem) { setError(String(problem)) }
    finally { captureActive.current = false; setAdding(false) }
  }

  function openOcr() {
    if (!source.current || gesture.current) return
    try { setOcrImage(compose(source.current, finishText())) }
    catch (problem) { setError(String(problem)) }
  }

  async function keepProject() {
    if (keeping || !image) return
    const current = finishText()
    setKeeping(true)
    setError('')
    setNotice('')
    try {
      const title = projectTitle.trim() || 'Capture ' + new Date().toLocaleString()
      if (current.canvas) await invoke('keep_layer_project', packLayers(title, current, source.current!))
      else await invoke('keep_project', { title, document: current })
      setNotice('Editable project saved to History')
    } catch (problem) {
      setError(String(problem))
    } finally {
      setKeeping(false)
    }
  }

  async function close(skipAutoSave = false) {
    if (closeActive.current || captureActive.current || exporting || keeping) return
    closeActive.current = true
    const current = finishText()
    try {
      if (!skipAutoSave) {
        setAutoSaving(true)
        setAutoSaveFailed(false)
        const prefs = await readOutputPreferences()
        setOutput(prefs)
        if (prefs.autoSave) {
          const loaded = await opening.current
          if (!loaded || !source.current) throw Error('The capture is still opening. Try closing again.')
          const blob = await encode(compose(source.current, image ? current : loaded.restored), mime)
          await invoke('auto_save_image', new Uint8Array(await blob.arrayBuffer()))
        }
      }
      await getCurrentWindow().destroy()
    } catch (problem) {
      setError(String(problem))
      setAutoSaving(false)
      setAutoSaveFailed(!skipAutoSave)
    } finally {
      closeActive.current = false
    }
  }

  useLayoutEffect(() => { closeRequest.current = () => { void close() } })

  const keys = useEffectEvent((event: KeyboardEvent) => {
    if (captureActive.current || ocrImage || event.defaultPrevented || event.isComposing || event.key === 'Process' || exporting || autoSaving) return
    const target = event.target instanceof HTMLElement ? event.target : document.activeElement
    if (event.key === 'Escape' && document.querySelector('.choice-panel:popover-open')) return
    if (presetPanel.current?.matches(':popover-open') && (event.key === 'Escape' || target?.closest('#editor-presets'))) return
    const control = target?.closest<HTMLElement>('input, textarea, select, [contenteditable]')
    if (event.ctrlKey && !event.altKey && !event.metaKey && event.code === 'KeyC') {
      const editsText = control?.matches('textarea, input:not([type]), input[type="text"], input[type="number"]')
        || (target instanceof HTMLElement && target.isContentEditable)
      if (!editsText && image && !event.repeat && !draft) {
        event.preventDefault()
        void exportImage('copy')
      }
      return
    }
    if (control) {
      if (event.key === 'Escape') control.blur()
      return
    }
    if (event.key === 'F2' && selected?.tool === 'text') {
      event.preventDefault()
      beginText(selected)
      return
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      if (gesture.current) cancel()
      else if (selected) setSelectedId(undefined)
      else void close()
      return
    }
    if (event.repeat || draft || event.altKey || event.metaKey) return
    if (event.ctrlKey) {
      const actions: Record<string, () => void> = {
        KeyS: () => { void exportImage('save', event.shiftKey) },
        KeyZ: () => setHistory(event.shiftKey ? redo : undo),
        KeyY: () => setHistory(redo),
        KeyD: () => objectAction('duplicate'),
      }
      const action = actions[event.code]
      if (action) { event.preventDefault(); action() }
    } else if (event.key === 'Delete') {
      event.preventDefault()
      objectAction('delete')
    } else {
      const match = tools.find((item) => 'key' in item && 'Key' + item.key === event.code)
      if (match) { event.preventDefault(); choose(match.id) }
    }
  })

  useEffect(() => {
    window.addEventListener('keydown', keys)
    return () => window.removeEventListener('keydown', keys)
  }, [])

  const shownCrop = draft?.action === 'crop' ? boundsOf(draft.mark.points) : doc.crop
  const dimensions = doc.crop ?? image
  const boxStyle = (box: { x: number; y: number; width: number; height: number }) => ({
    left: box.x * scale, top: box.y * scale, width: box.width * scale, height: box.height * scale,
  })

  return (
    <main className="studio" ref={editor} tabIndex={-1} inert={autoSaving || adding} aria-busy={autoSaving || adding}>
      <header className="studio-header">
        <img src={icon} alt="" width="30" height="30" />
        <div className="studio-heading">
          <h1>Annotation Editor</h1>
          {dimensions && <p>{dimensions.width} × {dimensions.height} px</p>}
        </div>
        <button type="button" className="studio-copy" aria-keyshortcuts="Control+C" title="Copy final image (Ctrl+C)" onClick={() => void exportImage('copy')} disabled={!image || !!exporting || !!draft}>
          <Clipboard size={17} aria-hidden="true" /> {exporting === 'copy' ? 'Copying…' : 'Copy image'}
          <kbd aria-hidden="true">Ctrl+C</kbd>
        </button>
        <div className="studio-save">
          <button type="button" className="studio-tool" aria-keyshortcuts="Control+S" title={output?.directory ? 'Save to export folder (Ctrl+S)' : 'Choose where to save (Ctrl+S)'}
            onClick={() => void exportImage('save')} disabled={!image || !!exporting || !!draft}>
            <ArrowDownToLine size={17} aria-hidden="true" /> {exporting === 'save' ? 'Saving…' : 'Save'}
          </button>
          <ChoiceField label={output?.directory ? 'Export format and location' : 'Export format'} value={mime} onChange={setMime} disabled={!image || !!exporting || !!draft} choices={[
            { value: 'image/png', label: 'PNG' }, { value: 'image/jpeg', label: 'JPG' }, { value: 'image/webp', label: 'WebP' },
          ]} action={output?.directory ? {
            label: 'Save as…', keyShortcut: 'Control+Shift+S', hint: 'Ctrl+Shift+S', onClick: () => void exportImage('save', true),
          } : undefined} />
        </div>
        <button type="button" className="studio-icon" aria-label="Pin image" title="Pin image above other windows" onClick={() => void exportImage('pin')} disabled={!image || !!exporting || !!draft}>
          <Pin size={17} aria-hidden="true" />
        </button>
        <button type="button" className="studio-icon" aria-label="Close editor" title="Close editor (Esc)" onClick={() => void close()} disabled={!!exporting || autoSaving || keeping}>
          <X size={20} aria-hidden="true" />
        </button>
      </header>
      <div className="studio-controls">
        <div className="studio-view-controls">
          <div className="studio-history">
            <button type="button" className="studio-tool" onClick={() => void addCapture()} disabled={!image || !!draft || !!exporting || keeping}
              title="Capture another region into this canvas"><ImagePlus size={17} aria-hidden="true" /> Add capture</button>
            <ChoiceField label="Place next capture" value={placement} onChange={value => setPlacement(value as Placement)}
              choices={[{ value: 'right', label: 'To the right' }, { value: 'below', label: 'Below' }]} />
            <button className="studio-tool" title="Read Thai and English text in the image" onClick={openOcr} disabled={!image || !!draft || !!exporting}>
              <ScanText size={17} aria-hidden="true" /> OCR
            </button>
            <button type="button" className="studio-icon" aria-label="Undo" title="Undo (Ctrl+Z)" onClick={() => setHistory(undo)} disabled={!history.past.length || !!draft}>
              <Undo2 size={18} aria-hidden="true" />
            </button>
            <button type="button" className="studio-icon" aria-label="Redo" title="Redo (Ctrl+Shift+Z)" onClick={() => setHistory(redo)} disabled={!history.future.length || !!draft}>
              <Redo2 size={18} aria-hidden="true" />
            </button>
          </div>
          <div className="studio-zoom">
            <button aria-label="Zoom out" title="Zoom out" onClick={() => setZoom(Math.max(.1, scale / 1.25))} disabled={!image || scale <= .1}><Minus size={15} /></button>
            <button onClick={() => setZoom(undefined)} disabled={!image} title="Fit to screen">Fit</button>
            <span>{Math.round(scale * 100)}%</span>
            <button aria-label="Zoom in" title="Zoom in" onClick={() => setZoom(Math.min(4, scale * 1.25))} disabled={!image || scale >= 4}><Plus size={15} /></button>
          </div>
        </div>
        <div className="studio-properties">
          {image && <span className="studio-context-label">{propertyTool === 'image' ? 'Image layer' : tools.find(({ id }) => id === propertyTool)?.label}</span>}
          {image && propertyTool !== 'image' && (selected || textEntry || !['select', 'crop'].includes(tool)) && <EditorProperties tool={propertyTool} values={values} onChange={updateProperties} />}
          {image && propertyTool !== 'image' && (selected || !['select', 'crop'].includes(tool)) && <>
            <button type="button" className="studio-presets-trigger" popoverTarget="editor-presets">
              Presets{chosenPreset && <span title={chosenPreset}>{chosenPreset}</span>}
            </button>
            <div id="editor-presets" className="studio-presets" ref={presetPanel} popover="auto" role="dialog" aria-labelledby="presets-title">
              <div className="studio-preset-header"><h2 id="presets-title">Annotation presets</h2><button type="button" className="studio-icon" aria-label="Close presets" popoverTarget="editor-presets" popoverTargetAction="hide"><X size={16} aria-hidden="true" /></button></div>
              {toolPresets.length ? <>
                <div className="studio-preset-list" role="group" aria-label="Saved presets">
                  {toolPresets.map((preset) => <button key={preset.name} type="button" aria-pressed={chosenPreset === preset.name}
                    onClick={() => {
                      setPresetChoices((previous) => ({ ...previous, [propertyTool]: preset.name }))
                      updateProperties(preset.values)
                    }}>
                    <span className="studio-preset-swatch" style={{ backgroundColor: preset.values.color }} aria-hidden="true" />
                    <span>{preset.name}</span>
                    {chosenPreset === preset.name && <span className="studio-preset-selected">Selected</span>}
                  </button>)}
                </div>
                <div className="studio-preset-actions">
                  <button type="button" disabled={!chosenPreset} onClick={() => {
                    const preset = toolPresets.find(({ name }) => name === chosenPreset)
                    if (preset) updateProperties(preset.values)
                  }}>Apply</button>
                  <button type="button" disabled={!chosenPreset} onClick={() => {
                    setPresets((previous) => previous.filter(({ name, tool }) => tool !== propertyTool || name !== chosenPreset))
                    setPresetChoices((previous) => ({ ...previous, [propertyTool]: '' }))
                  }}>Delete preset</button>
                </div>
              </> : <p>No presets for this tool.</p>}
              {legacyPresets.length > 0 && <details className="studio-legacy-presets">
                <summary>Earlier presets</summary>
                {legacyPresets.map((preset) => <div key={preset.name} className="studio-preset-actions">
                  <button type="button" onClick={() => {
                    setPresetChoices((previous) => ({ ...previous, [propertyTool]: '' }))
                    updateProperties(preset.values)
                    setPresetName(preset.name)
                  }}>Use {preset.name}</button>
                  <button type="button" aria-label={`Delete earlier preset ${preset.name}`} onClick={() => setPresets((previous) =>
                    previous.filter((item) => item.tool !== undefined || item.name !== preset.name))}>Delete</button>
                </div>)}
              </details>}
              <label>Preset name <input value={presetName} maxLength={40} onChange={(event) => setPresetName(event.target.value)} /></label>
              <button type="button" disabled={!presetName.trim()} onClick={() => {
                const name = presetName.trim()
                const { color, width, opacity, fontSize, family, bold, italic, align, background, pointerStyle } = values
                setPresets((previous) => [...previous.filter((item) => item.name !== name || item.tool !== propertyTool), { name, tool: propertyTool, values: { color, width, opacity, fontSize, family, bold, italic, align, background, pointerStyle } }])
                setPresetChoices((previous) => ({ ...previous, [propertyTool]: name }))
                setPresetName('')
              }}>Save current style</button>
            </div>
          </>}
          {selected && <div className="studio-object-actions">
            {selected.tool === 'text' && <button onClick={() => beginText(selected)} title="Edit text (F2)">Edit text</button>}
            <button onClick={() => objectAction('duplicate')} title="Duplicate (Ctrl+D)">Duplicate</button>
            <button onClick={() => objectAction('back')}>Send to back</button>
            <button onClick={() => objectAction('front')}>Bring to front</button>
            <button onClick={() => objectAction('delete')} title="Delete selected object (Del)">Delete</button>
          </div>}
          {doc.crop && <button onClick={() => edit(previous => ({ ...previous, crop: undefined }))}>Reset crop</button>}

        </div>
      </div>

      <div className="studio-canvas-area">
        <div className="studio-tools" aria-label="Annotation tools" role="group">
          {tools.map((item) => (
            <button key={item.id} type="button" className="studio-tool" aria-label={item.label} aria-pressed={tool === item.id}
              onClick={() => choose(item.id)} title={'key' in item ? item.label + ' (' + item.key + ')' : item.label} disabled={!image || !!draft}>
              <item.icon size={17} aria-hidden="true" />
            </button>
          ))}
        </div>
        <div className="studio-viewport" ref={workspace}>
          <div className="studio-workspace">
            {image ? (
              <div className="studio-stage" style={{ width: image.width * scale, height: image.height * scale }}>
                <canvas ref={preview} className="studio-markup" data-tool={tool} width={image.width} height={image.height} tabIndex={0} aria-label="Annotate the capture"
                  onPointerDown={start} onPointerMove={extend} onPointerUp={finish}
                  onDoubleClick={() => { if (tool === 'select' && selected?.tool === 'text') beginText(selected) }}
                  onPointerCancel={cancel} onLostPointerCapture={cancel} />
                {shownCrop && <div className="studio-crop" style={boxStyle(shownCrop)} aria-hidden="true" />}
                {activeMark && !textEntry && <div className="studio-selection" style={boxStyle(selectionBox(activeMark))} aria-hidden="true" />}
                {textEntry && <textarea key={textEntry.mark.id} ref={textInput} className="studio-inline-text" aria-label="Annotation text"
                  defaultValue={textEntry.mark.text ?? ''} placeholder="Type here" wrap="off" spellCheck={false}
                  style={{
                    ...boxStyle(boundsOf(textEntry.mark.points)),
                    color: `color-mix(in srgb, ${textEntry.mark.color} ${textEntry.mark.opacity * 100}%, transparent)`,
                    font: textFont(textEntry.mark, scale), lineHeight: textLineHeight, paddingInline: textInset * scale,
                    textAlign: textEntry.mark.align ?? 'left',
                  }}
                  onBlur={() => finishText()}
                  onKeyDown={(event) => {
                    if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return
                    if (event.ctrlKey && !event.altKey && !event.metaKey && event.code === 'KeyS') {
                      event.preventDefault()
                      if (!event.repeat) void exportImage('save', event.shiftKey)
                      return
                    }
                    if (event.key !== 'Escape' && !(event.ctrlKey && event.key === 'Enter')) return
                    event.preventDefault()
                    finishText(event.key === 'Escape')
                    preview.current?.focus({ preventScroll: true })
                  }} />}
              </div>
            ) : !error && <p role="status">Opening capture…</p>}
          </div>
        </div>
      </div>
      <footer className="studio-footer">
        <p role="status" className={error ? 'error' : undefined}>{autoSaving ? 'Saving image…' : error || notice || (tool === 'redact' ? 'Solid redaction covers pixels in the exported image.' : tool === 'crop' ? 'Drag to set the export crop.' : '')}</p>
        {autoSaveFailed && <button className="studio-tool" disabled={autoSaving} onClick={() => void close(true)}>Close without saving</button>}
        {output?.retainProjects && <div className="studio-project">
          <label>Project name <input placeholder="Name this capture" value={projectTitle} maxLength={100} onChange={(event) => setProjectTitle(event.target.value)} /></label>
          <button onClick={() => void keepProject()} disabled={!image || keeping || !!draft}>{reopened ? 'Save copy to History' : 'Save to History'}</button>
        </div>}
      </footer>
      {ocrImage && <OcrDialog image={ocrImage} onClose={() => setOcrImage(undefined)} />}
    </main>
  )
}
