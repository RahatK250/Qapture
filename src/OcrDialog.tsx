import { useEffect, useRef, useState } from 'react'
import { Clipboard, ScanText, X } from 'lucide-react'
import { invoke } from '@tauri-apps/api/core'
import { encode } from './editor-document'

export function OcrDialog({ image, onClose }: { image: HTMLCanvasElement; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [attempt, setAttempt] = useState(0)
  const [status, setStatus] = useState<'reading' | 'ready' | 'empty' | 'failed'>('reading')
  const [text, setText] = useState('')
  const [copyNotice, setCopyNotice] = useState('')

  useEffect(() => {
    const panel = dialog.current!
    panel.showModal()
    return () => panel.close()
  }, [])

  useEffect(() => {
    let active = true
    let worker: Worker | undefined
    const fail = () => {
      worker?.terminate()
      if (active) setStatus('failed')
    }
    void encode(image, 'image/png').then((png) => {
      if (!active) return
      worker = new Worker(new URL('./ocr.worker.ts', import.meta.url), { type: 'module' })
      worker.onerror = fail
      worker.onmessage = ({ data }) => {
        if (data.error) { fail(); return }
        worker?.terminate()
        if (!active) return
        setText(data.text)
        setStatus(data.text ? 'ready' : 'empty')
      }
      worker.postMessage(png)
    }).catch(fail)
    return () => { active = false; worker?.terminate() }
  }, [image, attempt])

  async function copy(value: string) {
    try {
      await invoke('copy_ocr_text', { text: value })
      setCopyNotice('Text copied')
    } catch (problem) { setCopyNotice(String(problem)) }
  }

  return <dialog ref={dialog} className="ocr-dialog" aria-labelledby="ocr-title"
    onCancel={(event) => { event.preventDefault(); onClose() }}>
    <header><ScanText aria-hidden="true" /><h2 id="ocr-title">Extract text</h2>
      <button className="studio-icon" aria-label="Close OCR" onClick={onClose}><X size={18} /></button></header>
    <p>Thai and English · Processed on this device</p>
    {status === 'ready' ? <textarea aria-label="Recognized text" spellCheck={false} value={text}
      onChange={(event) => { setText(event.target.value); setCopyNotice('') }}
      onCopy={(event) => {
        event.preventDefault()
        const field = event.currentTarget
        const selected = field.value.slice(field.selectionStart, field.selectionEnd)
        if (selected) void copy(selected)
      }} /> : <div role="status" className="ocr-status">
      {status === 'reading' ? 'Reading text…' : status === 'empty'
        ? 'No text found. Try cropping closer to clear, readable text.'
        : 'Could not read this image. Try again or crop a smaller area.'}
    </div>}
    <footer><span role="status">{copyNotice}</span>
      {status === 'failed' && <button className="studio-tool" onClick={() => { setStatus('reading'); setAttempt(n => n + 1) }}>Retry</button>}
      {status === 'ready' && <button className="studio-copy" disabled={!text.trim()} onClick={() => void copy(text)}><Clipboard size={16} />Copy text</button>}
    </footer>
  </dialog>
}
