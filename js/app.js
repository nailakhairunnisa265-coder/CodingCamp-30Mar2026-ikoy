// js/app.js
import { CATEGORIES, generateId, getMonthKey, validateExpense, validateLimit } from './utils.js'

// --- Chart Constants ---
const CHART_COLORS = {
  Food:          '#f59e0b',
  Transport:     '#3b82f6',
  Entertainment: '#8b5cf6',
  Health:        '#10b981',
  Other:         '#6b7280',
}
const CHART_PADDING = { top: 32, right: 16, bottom: 48, left: 16 }
const MIN_BAR_WIDTH = 32   // px
const BAR_GAP_RATIO = 0.3  // gap = barWidth * BAR_GAP_RATIO

// --- State ---
export let state = { expenses: [], limit: null, theme: 'light' }

// --- Storage ---
function loadState() {
  try {
    const raw = localStorage.getItem('expenses')
    state.expenses = raw ? JSON.parse(raw) : []
    if (!Array.isArray(state.expenses)) state.expenses = []
  } catch (e) {
    state.expenses = []
  }

  try {
    const raw = localStorage.getItem('limit')
    state.limit = raw !== null ? JSON.parse(raw) : null
  } catch (e) {
    state.limit = null
  }

  try {
    const raw = localStorage.getItem('theme')
    const parsed = raw ? JSON.parse(raw) : null
    state.theme = (parsed === 'dark' || parsed === 'light') ? parsed : 'light'
  } catch (e) {
    state.theme = 'light'
  }
}

function saveState() {
  try {
    localStorage.setItem('expenses', JSON.stringify(state.expenses))
  } catch (e) {
    if (e.name === 'QuotaExceededError') console.warn('localStorage quota exceeded saving expenses')
  }

  try {
    localStorage.setItem('limit', JSON.stringify(state.limit))
  } catch (e) {
    if (e.name === 'QuotaExceededError') console.warn('localStorage quota exceeded saving limit')
  }

  try {
    localStorage.setItem('theme', JSON.stringify(state.theme))
  } catch (e) {
    if (e.name === 'QuotaExceededError') console.warn('localStorage quota exceeded saving theme')
  }
}

// --- Mutations ---
function addExpense(data) {
  const result = validateExpense(data)
  if (!result.valid) return result
  const expense = { id: generateId(), ...data }
  state.expenses.push(expense)
  saveState()
  return result
}

function deleteExpense(id) {
  state.expenses = state.expenses.filter(e => e.id !== id)
  saveState()
}

function setLimit(value) {
  const result = validateLimit(value)
  if (!result.valid) return result
  state.limit = parseFloat(value)
  saveState()
  return result
}

function toggleTheme() {
  state.theme = state.theme === 'light' ? 'dark' : 'light'
  saveState()
  applyTheme()
}

// --- Validation ---
// Delegated to js/utils.js (validateExpense, validateLimit, CATEGORIES)

// --- Rendering ---
export function renderAll() {
  renderExpenseList()
  renderMonthlySummary()
  renderSpendingLimit()
  renderChart()
}
function renderExpenseList() {
  const container = document.getElementById('expense-list')
  if (!container) return

  if (state.expenses.length === 0) {
    container.innerHTML = '<p class="empty-message">No expenses recorded.</p>'
    return
  }

  const sorted = [...state.expenses].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))

  container.innerHTML = sorted.map(e => `
    <div class="expense-row" data-id="${e.id}">
      <span class="expense-description">${escapeHtml(e.description)}</span>
      <span class="expense-amount">${e.amount.toFixed(2)}</span>
      <span class="expense-category">${escapeHtml(e.category)}</span>
      <span class="expense-date">${escapeHtml(e.date)}</span>
      <button class="delete-btn" data-id="${e.id}" aria-label="Delete expense: ${escapeHtml(e.description)}">Delete</button>
    </div>
  `).join('')
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}
function monthKeyToLabel(key) {
  const [year, month] = key.split('-')
  const date = new Date(parseInt(year), parseInt(month) - 1, 1)
  return date.toLocaleString('default', { month: 'long', year: 'numeric' })
}

function renderMonthlySummary() {
  const selector = document.getElementById('month-selector')
  const content = document.getElementById('monthly-summary-content')
  if (!selector || !content) return

  // Get distinct month keys sorted descending
  const months = [...new Set(state.expenses.map(e => getMonthKey(e.date)))]
    .filter(Boolean)
    .sort((a, b) => (a < b ? 1 : a > b ? -1 : 0))

  if (months.length === 0) {
    selector.innerHTML = ''
    content.innerHTML = '<p class="empty-message">No expenses recorded for this period.</p>'
    return
  }

  // Preserve currently selected month if it still exists
  const prevSelected = selector.value
  selector.innerHTML = months
    .map(m => `<option value="${m}">${escapeHtml(monthKeyToLabel(m))}</option>`)
    .join('')

  if (prevSelected && months.includes(prevSelected)) {
    selector.value = prevSelected
  }

  const selectedMonth = selector.value
  const filtered = state.expenses.filter(e => getMonthKey(e.date) === selectedMonth)

  if (filtered.length === 0) {
    content.innerHTML = '<p class="empty-message">No expenses recorded for this period.</p>'
    return
  }

  const total = filtered.reduce((sum, e) => sum + e.amount, 0)

  // Per-category breakdown (only categories with expenses > 0)
  const byCategory = {}
  filtered.forEach(e => {
    byCategory[e.category] = (byCategory[e.category] || 0) + e.amount
  })

  const rows = Object.entries(byCategory)
    .map(([cat, amt]) => `
      <tr>
        <td>${escapeHtml(cat)}</td>
        <td>${amt.toFixed(2)}</td>
      </tr>`)
    .join('')

  content.innerHTML = `
    <p class="summary-total">Total: <strong>${total.toFixed(2)}</strong></p>
    <table class="summary-table" aria-label="Category breakdown">
      <thead><tr><th>Category</th><th>Amount</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  `
}
function renderSpendingLimit() {
  const input = document.getElementById('limit-input')
  const status = document.getElementById('limit-status')
  const section = document.getElementById('spending-limit-section')
  if (!input || !status || !section) return

  // Pre-fill input from state.limit (Req 4.1, 6.2)
  if (state.limit !== null) {
    input.value = state.limit
  }

  const total = getCurrentMonthTotal()

  if (state.limit === null) {
    // No limit set — just show current total
    section.classList.remove('limit-warning')
    status.innerHTML = `<span>Spent this month: <strong>$${total.toFixed(2)}</strong></span>`
  } else if (total >= state.limit) {
    // At or over limit — show warning (Req 4.3)
    section.classList.add('limit-warning')
    status.innerHTML = `<span class="warning-text">Warning: Spent <strong>$${total.toFixed(2)}</strong> of <strong>$${state.limit.toFixed(2)}</strong> limit — limit reached or exceeded!</span>`
  } else {
    // Under limit — show remaining budget (Req 4.4)
    section.classList.remove('limit-warning')
    const remaining = state.limit - total
    status.innerHTML = `<span>Spent: <strong>$${total.toFixed(2)}</strong> of <strong>$${state.limit.toFixed(2)}</strong> — Remaining: <strong>$${remaining.toFixed(2)}</strong></span>`
  }
}

export function renderChart() {
  const selector    = document.getElementById('chart-month-selector')
  const canvas      = document.getElementById('expense-chart')
  const emptyMsg    = document.getElementById('chart-empty-message')
  const summaryBody = document.getElementById('chart-summary-body')
  if (!selector || !canvas || !emptyMsg || !summaryBody) return

  // --- Task 3.1: Selector population and empty-state handling ---
  const months = [...new Set(state.expenses.map(e => getMonthKey(e.date)))]
    .filter(Boolean)
    .sort((a, b) => (a < b ? 1 : a > b ? -1 : 0))

  if (state.expenses.length === 0 || months.length === 0) {
    emptyMsg.textContent = 'No expenses to display'
    emptyMsg.removeAttribute('hidden')
    canvas.hidden = true
    summaryBody.innerHTML = ''
    selector.innerHTML = ''
    return
  }

  const prevSelected = selector.value
  selector.innerHTML = months
    .map(m => `<option value="${m}">${escapeHtml(monthKeyToLabel(m))}</option>`)
    .join('')

  if (prevSelected && months.includes(prevSelected)) {
    selector.value = prevSelected
  }

  const selectedMonth = selector.value

  // --- Task 3.2: Canvas sizing with HiDPI support ---
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  if (canvas.clientWidth === 0) return

  canvas.width  = canvas.clientWidth  * devicePixelRatio
  canvas.height = canvas.clientHeight * devicePixelRatio
  ctx.scale(devicePixelRatio, devicePixelRatio)

  const cssWidth  = canvas.clientWidth
  const cssHeight = canvas.clientHeight

  // --- Task 3.3: Per-category aggregation and no-data state ---
  const filtered = state.expenses.filter(e => getMonthKey(e.date) === selectedMonth)
  const totals = {}
  filtered.forEach(e => {
    totals[e.category] = (totals[e.category] || 0) + e.amount
  })
  const bars = Object.entries(totals).filter(([, v]) => v > 0)

  if (bars.length === 0) {
    canvas.hidden = false
    emptyMsg.hidden = true
    ctx.clearRect(0, 0, cssWidth, cssHeight)
    const textColor = getComputedStyle(document.documentElement).getPropertyValue('--color-text').trim()
    ctx.fillStyle    = textColor
    ctx.font         = '14px sans-serif'
    ctx.textAlign    = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('No data for this period', cssWidth / 2, cssHeight / 2)
    summaryBody.innerHTML = ''
    return
  }

  // --- Task 3.4: Bar drawing (baseline, bars, labels, values) ---
  canvas.hidden  = false
  emptyMsg.hidden = true

  const textColor    = getComputedStyle(document.documentElement).getPropertyValue('--color-text').trim()
  const surfaceColor = getComputedStyle(document.documentElement).getPropertyValue('--color-surface').trim()
  const borderColor  = getComputedStyle(document.documentElement).getPropertyValue('--color-border').trim()

  ctx.clearRect(0, 0, cssWidth, cssHeight)

  const chartWidth  = cssWidth  - CHART_PADDING.left - CHART_PADDING.right
  const chartHeight = cssHeight - CHART_PADDING.top  - CHART_PADDING.bottom
  const n           = bars.length
  const totalGapRatio = BAR_GAP_RATIO * (n - 1)
  const barWidth    = Math.max(MIN_BAR_WIDTH, chartWidth / (n + totalGapRatio))
  const gap         = barWidth * BAR_GAP_RATIO
  const maxBarHeight = chartHeight
  const baseline    = CHART_PADDING.top + chartHeight

  const maxTotal = Math.max(...bars.map(([, v]) => v))

  // Draw horizontal baseline
  ctx.strokeStyle = borderColor
  ctx.lineWidth   = 1
  ctx.beginPath()
  ctx.moveTo(CHART_PADDING.left, baseline)
  ctx.lineTo(cssWidth - CHART_PADDING.right, baseline)
  ctx.stroke()

  // Draw each bar
  bars.forEach(([category, total], i) => {
    const x         = CHART_PADDING.left + i * (barWidth + gap)
    const barHeight = (total / maxTotal) * maxBarHeight
    const y         = baseline - barHeight

    // Fill bar
    ctx.fillStyle = CHART_COLORS[category]
    ctx.fillRect(x, y, barWidth, barHeight)

    // Category label below bar
    ctx.fillStyle    = textColor
    ctx.font         = '11px sans-serif'
    ctx.textAlign    = 'center'
    ctx.textBaseline = 'top'
    ctx.fillText(category, x + barWidth / 2, baseline + 4)

    // Amount above bar
    ctx.fillStyle    = textColor
    ctx.font         = '11px sans-serif'
    ctx.textAlign    = 'center'
    ctx.textBaseline = 'bottom'
    ctx.fillText(total.toFixed(2), x + barWidth / 2, y - 2)
  })

  // Update aria-label
  canvas.setAttribute('aria-label', 'Bar chart of expenses by category for ' + monthKeyToLabel(selectedMonth))

  // Populate summary table
  summaryBody.innerHTML = bars
    .map(([cat, total]) => `<tr><td>${escapeHtml(cat)}</td><td>${total.toFixed(2)}</td></tr>`)
    .join('')
}

function applyTheme() {
  document.body.dataset.theme = state.theme
  const btn = document.getElementById('theme-toggle')
  if (btn) btn.setAttribute('aria-pressed', state.theme === 'dark' ? 'true' : 'false')
}

// --- Utilities ---
// generateId, getMonthKey imported from js/utils.js

function getCurrentMonthTotal() {
  const key = getMonthKey(new Date().toISOString().slice(0, 10))
  return state.expenses
    .filter(e => getMonthKey(e.date) === key)
    .reduce((sum, e) => sum + e.amount, 0)
}

// --- Events ---
function bindEvents() {
  // Form submission
  const form = document.getElementById('expense-form')
  if (form) {
    form.addEventListener('submit', e => {
      e.preventDefault()
      clearFormErrors()
      const data = {
        description: form.description.value.trim(),
        amount: parseFloat(form.amount.value),
        category: form.category.value,
        date: form.date.value
      }
      const result = addExpense(data)
      if (result.valid) {
        form.reset()
        renderAll()
      } else {
        renderFormErrors(result.errors)
      }
    })
  }

  // Month selector change
  const monthSelector = document.getElementById('month-selector')
  if (monthSelector) {
    monthSelector.addEventListener('change', () => renderMonthlySummary())
  }

  // Chart month selector change
  const chartSelector = document.getElementById('chart-month-selector')
  if (chartSelector) {
    chartSelector.addEventListener('change', () => renderChart())
  }

  // Limit save button
  const limitSave = document.getElementById('limit-save')
  if (limitSave) {
    limitSave.addEventListener('click', () => {
      const input = document.getElementById('limit-input')
      const errorEl = document.getElementById('limit-error')
      if (!input) return
      const result = setLimit(input.value)
      if (result.valid) {
        if (errorEl) errorEl.textContent = ''
        renderSpendingLimit()
      } else {
        if (errorEl) errorEl.textContent = result.error
      }
    })
  }

  // Theme toggle button
  const themeToggle = document.getElementById('theme-toggle')
  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      toggleTheme()
    })
  }

  // Delete (delegated)
  const list = document.getElementById('expense-list')
  if (list) {
    list.addEventListener('click', e => {
      const btn = e.target.closest('.delete-btn')
      if (btn) {
        deleteExpense(btn.dataset.id)
        renderAll()
      }
    })
  }
}

function clearFormErrors() {
  ['description', 'amount', 'category', 'date'].forEach(field => {
    const el = document.getElementById(`${field}-error`)
    if (el) el.textContent = ''
  })
}

function renderFormErrors(errors) {
  Object.entries(errors).forEach(([field, msg]) => {
    const el = document.getElementById(`${field}-error`)
    if (el) el.textContent = msg
  })
}

// --- Bootstrap ---
document.addEventListener('DOMContentLoaded', () => {
  loadState()
  applyTheme()
  renderAll()
  bindEvents()
})
