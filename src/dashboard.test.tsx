import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { App } from './App'

describe('dashboard controls', () => {
  const markup = renderToStaticMarkup(<App />)

  it('keeps the header outside the dashboard content scroll region', () => {
    expect(markup).toMatch(/<div class="dashboard-shell"><header class="app-header">.*?<\/header><main class="dashboard">/)
  })

  it('shows both capture actions while native settings load', () => {
    expect(markup).toMatch(/<button[^>]+class="capture-card region"[^>]+disabled=""[^>]*>.*Capture a region/)
    expect(markup).toMatch(/<button[^>]+class="capture-card full"[^>]+disabled=""[^>]*>.*Copy full desktop/)
  })

  it('provides separate History and Settings entries and keeps capture immediate', () => {
    expect(markup).toContain('<h2 id="shortcuts-heading" tabindex="-1">Keyboard shortcuts</h2>')
    expect(markup).toContain(' History</button>')
    expect(markup).toContain(' Settings</button>')
    expect(markup).not.toContain('capture delay')
  })

  it('keeps Capture, History and Settings in a stable navigation group with a current page', () => {
    expect(markup).toMatch(/<nav[^>]*aria-label="Main navigation">.*?aria-current="page".*? Capture<\/button>.*? History<\/button>.*? Settings<\/button><\/nav>/)
  })

  it('gives each shortcut a visible Edit button with a distinct accessible name', () => {
    expect(markup).toMatch(/aria-label="Edit region capture shortcut" aria-expanded="false".*?<\/svg> Edit<\/button>/)
    expect(markup).toMatch(/aria-label="Edit full desktop shortcut" aria-expanded="false".*?<\/svg> Edit<\/button>/)
    expect(markup).not.toContain('<form')
  })
})
