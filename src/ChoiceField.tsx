import { ChevronDown } from 'lucide-react'
import { useId, useRef } from 'react'

export function ChoiceField<Value extends string>({ label, value, choices, onChange, disabled, action }: {
  label: string
  value: Value
  choices: readonly { value: Value; label: string }[]
  onChange: (value: Value) => void
  disabled?: boolean
  action?: { label: string; keyShortcut: string; hint: string; onClick: () => void }
}) {
  const id = useId()
  const trigger = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const current = choices.find((choice) => choice.value === value)
  return <div className="choice-field" onKeyDown={(event) => {
    if (!panel.current?.matches(':popover-open')) return
    event.stopPropagation()
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    event.preventDefault()
    const options = [...panel.current.querySelectorAll('button')]
    const index = options.findIndex((option) => option === document.activeElement)
    const direction = event.key === 'ArrowDown' ? 1 : -1
    options[(index < 0 ? (direction > 0 ? 0 : options.length - 1) : (index + direction + options.length) % options.length)]?.focus()
  }}>
    <button type="button" ref={trigger} className="choice-trigger" popoverTarget={id} disabled={disabled} onClick={(event) => {
      const box = event.currentTarget.getBoundingClientRect()
      const popup = panel.current
      if (!popup) return
      const below = box.bottom < window.innerHeight / 2
      popup.style.left = `${Math.max(12, Math.min(box.left, window.innerWidth - 192))}px`
      popup.style.top = below ? `${box.bottom + 5}px` : 'auto'
      popup.style.bottom = below ? 'auto' : `${window.innerHeight - box.top + 5}px`
    }}
      aria-label={`${label}: ${current?.label ?? value}`} title={label}>
      <span>{current?.label ?? value}</span><ChevronDown size={14} aria-hidden="true" />
    </button>
    <div ref={panel} id={id} className="choice-panel" popover="auto" role="group" aria-label={label}>
      {choices.map((choice) => <button type="button" key={choice.value} aria-pressed={value === choice.value}
        onClick={() => {
          onChange(choice.value)
          panel.current?.hidePopover()
          trigger.current?.focus({ preventScroll: true })
        }}>{choice.label}</button>)}
      {action && <button type="button" className="choice-action" aria-keyshortcuts={action.keyShortcut} onClick={() => {
        panel.current?.hidePopover()
        trigger.current?.focus({ preventScroll: true })
        action.onClick()
      }}>{action.label}<kbd aria-hidden="true">{action.hint}</kbd></button>}
    </div>
  </div>
}
