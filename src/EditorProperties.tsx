import { ChoiceField } from './ChoiceField'
import type { Mark, Tool } from './markup'

export type Properties = Pick<Mark, 'color' | 'width' | 'opacity' | 'fontSize' | 'family' | 'bold' | 'italic' | 'align' | 'background' | 'pointerStyle'>
export const defaults: Properties = { color: '#f04462', width: 5, opacity: 1, fontSize: 24, family: 'Segoe UI', align: 'left' }

export function EditorProperties({ values, tool, selected, onChange, onText }: {
  tool: Tool | 'crop' | 'select'
  values: Properties
  selected?: Mark
  onChange: (change: Partial<Properties>) => void
  onText: (value: string) => void
}) {
  const effect = tool === 'blur' || tool === 'mosaic'
  const solid = tool === 'redact'
  return <>
    {tool === 'pointer' && <div className="studio-choice-row"><span>Pointer style</span>
      <ChoiceField label="Pointer style" value={values.pointerStyle ?? 'arrow'} choices={[
        { value: 'arrow', label: 'Arrow cursor' }, { value: 'click', label: 'Click highlight' },
        { value: 'hand', label: 'Hand' }, { value: 'ibeam', label: 'Typing (I-beam)' },
      ]} onChange={(pointerStyle) => onChange({ pointerStyle })} />
    </div>}
    {!effect && <label>Color <input type="color" value={values.color} onChange={(e) => onChange({ color: e.target.value })} /></label>}
    {tool !== 'text' && !solid && <label>{tool === 'pointer' ? 'Size' : effect ? 'Strength' : 'Stroke'} <input type="number" min="1" max="128" value={Math.round(values.width)}
      onChange={(e) => { if (e.target.value) onChange({ width: Math.max(1, Math.min(128, +e.target.value)) }) }} /></label>}
    {!solid && <label>Opacity <input type="range" min="0.05" max="1" step="0.05" value={values.opacity} onChange={(e) => onChange({ opacity: +e.target.value })} /></label>}
    {tool === 'text' && <>
      <div className="studio-choice-row"><span>Font</span><ChoiceField label="Font" value={values.family ?? 'Segoe UI'}
        choices={['Segoe UI', 'Leelawadee UI', 'Tahoma', 'Arial', 'Georgia'].map((name) => ({ value: name, label: name }))}
        onChange={(family) => onChange({ family })} /></div>
      <label>Size <input type="number" min="8" max="240" value={values.fontSize}
        onChange={(e) => { if (e.target.value) onChange({ fontSize: Math.max(8, Math.min(240, +e.target.value)) }) }} /></label>
      <label><input type="checkbox" checked={!!values.bold} onChange={(e) => onChange({ bold: e.target.checked })} /> Bold</label>
      <label><input type="checkbox" checked={!!values.italic} onChange={(e) => onChange({ italic: e.target.checked })} /> Italic</label>
      <div className="studio-choice-row"><span>Align</span><ChoiceField label="Align" value={values.align ?? 'left'}
        choices={[{ value: 'left', label: 'Left' }, { value: 'center', label: 'Center' }, { value: 'right', label: 'Right' }]}
        onChange={(align) => onChange({ align })} /></div>
      <label><input type="checkbox" checked={!!values.background}
        onChange={(e) => onChange({ background: e.target.checked ? '#ffffff' : undefined })} /> Background</label>
      {values.background && <label>Background color <input type="color" value={values.background} onChange={(e) => onChange({ background: e.target.value })} /></label>}
      {selected && <textarea key={selected.id} aria-label="Annotation text" rows={3} value={selected.text} placeholder="Enter annotation text"
        onChange={(e) => onText(e.target.value)} />}
    </>}
  </>
}
