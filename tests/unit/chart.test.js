// tests/unit/chart.test.js
// Unit tests for the Expense Chart feature.
// Feature: expense-chart

// @vitest-environment jsdom

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { readFileSync } from 'fs'
import { resolve } from 'path'

// Load the real index.html to get the full DOM structure
const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf-8')

function setupDOM() {
  document.documentElement.innerHTML = html
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
}

// ─── 6.1 DOM structure: chart-section exists and is positioned correctly ───
describe('6.1 DOM structure: chart-section position', () => {
  beforeEach(() => setupDOM())

  it('chart-section exists in the DOM', () => {
    const section = document.getElementById('chart-section')
    expect(section).not.toBeNull()
  })

  it('chart-section appears after monthly-summary-section', () => {
    const sections = [...document.querySelectorAll('section[id]')]
    const ids = sections.map(s => s.id)
    const chartIdx   = ids.indexOf('chart-section')
    const summaryIdx = ids.indexOf('monthly-summary-section')
    expect(chartIdx).toBeGreaterThan(summaryIdx)
  })

  it('chart-section appears before spending-limit-section', () => {
    const sections = [...document.querySelectorAll('section[id]')]
    const ids = sections.map(s => s.id)
    const chartIdx = ids.indexOf('chart-section')
    const limitIdx  = ids.indexOf('spending-limit-section')
    expect(chartIdx).toBeLessThan(limitIdx)
  })
})

// ─── 6.2 Chart section heading text ───
describe('6.2 Chart section heading text', () => {
  beforeEach(() => setupDOM())

  it('heading inside chart-section has text "Expense Chart"', () => {
    const section = document.getElementById('chart-section')
    const heading = section.querySelector('h2')
    expect(heading).not.toBeNull()
    expect(heading.textContent.trim()).toBe('Expense Chart')
  })
})

// ─── 6.3 Canvas element exists inside chart-section ───
describe('6.3 Canvas element inside chart-section', () => {
  beforeEach(() => setupDOM())

  it('#expense-chart is a descendant of #chart-section', () => {
    const section = document.getElementById('chart-section')
    const canvas  = document.getElementById('expense-chart')
    expect(canvas).not.toBeNull()
    expect(section.contains(canvas)).toBe(true)
  })
})

// ─── 6.4 Empty expense list shows empty message and hides canvas ───
describe('6.4 Empty expense list shows empty message and hides canvas', () => {
  beforeEach(() => setupDOM())

  it('shows #chart-empty-message and hides canvas when expenses is empty', async () => {
    // Dynamically import app.js after DOM is set up so module-level code runs
    // against our jsdom. We use a cache-busting query to get a fresh module.
    const { state, renderChart } = await import('../../js/app.js?v=6.4')
    state.expenses = []
    renderChart()

    const emptyMsg = document.getElementById('chart-empty-message')
    const canvas   = document.getElementById('expense-chart')

    expect(emptyMsg.hasAttribute('hidden')).toBe(false)
    expect(canvas.hidden).toBe(true)
  })
})

// ─── 6.5 No-data month draws "No data for this period" ───
describe('6.5 No-data month: canvas shown, empty message hidden', () => {
  beforeEach(() => setupDOM())

  it('shows canvas and hides empty message when expenses exist but not for selected month', async () => {
    const { state, renderChart } = await import('../../js/app.js?v=6.5')

    // Expenses exist for month A (2024-01)
    state.expenses = [
      { id: '1', description: 'Coffee', amount: 5, category: 'Food', date: '2024-01-10' }
    ]

    // Render once to populate the selector with month A
    renderChart()

    // Now select month B (2024-02) which has no expenses
    const selector = document.getElementById('chart-month-selector')
    selector.innerHTML = '<option value="2024-02">February 2024</option>'
    selector.value = '2024-02'

    // Mock canvas context so drawing doesn't throw in jsdom
    const canvas = document.getElementById('expense-chart')
    canvas.getContext = vi.fn(() => ({
      clearRect: vi.fn(),
      fillText: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      stroke: vi.fn(),
      fillRect: vi.fn(),
      scale: vi.fn(),
    }))
    // Give canvas non-zero clientWidth so renderChart doesn't bail early
    Object.defineProperty(canvas, 'clientWidth',  { value: 400, configurable: true })
    Object.defineProperty(canvas, 'clientHeight', { value: 260, configurable: true })

    renderChart()

    const emptyMsg = document.getElementById('chart-empty-message')
    expect(canvas.hidden).toBe(false)
    expect(emptyMsg.hidden).toBe(true)
  })
})

// ─── 6.6 Summary table has sr-only class ───
describe('6.6 Summary table has sr-only class', () => {
  beforeEach(() => setupDOM())

  it('#chart-summary-table has class sr-only', () => {
    const table = document.getElementById('chart-summary-table')
    expect(table).not.toBeNull()
    expect(table.classList.contains('sr-only')).toBe(true)
  })
})
