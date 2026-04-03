# Design Document: Expense Chart Feature

## Overview

This feature adds a bar chart to the existing expense tracker app, visualising per-category spending for a selected month. It is implemented entirely with the HTML5 Canvas 2D API — no charting libraries. The chart lives in a new `Chart_Section` inserted between the Monthly Summary and Spending Limit sections.

The implementation follows the existing patterns in `js/app.js` exactly:
- A new `renderChart()` function is added alongside the existing render functions
- `renderAll()` is updated to call `renderChart()`
- Chart markup is added to `index.html`
- Chart styles are added to `css/styles.css`
- All data is read from `state.expenses` (never directly from `localStorage`)

Theme support is achieved by reading CSS custom property values at draw time via `getComputedStyle`, so the chart automatically inherits both light and dark palettes without any extra JS branching.

---

## Architecture

The chart feature slots into the existing unidirectional data flow without changing it:

```
User Action → State Mutation → saveState() → renderAll() → renderChart()
```

`renderChart()` is a pure rendering function: it reads `state.expenses` and the current DOM theme, then draws to the canvas. It has no side effects beyond canvas drawing.

```mermaid
flowchart TD
    A[renderAll called] --> B[renderExpenseList]
    A --> C[renderMonthlySummary]
    A --> D[renderSpendingLimit]
    A --> E[renderChart]

    E --> F{state.expenses empty?}
    F -->|yes| G[Show empty message, clear canvas]
    F -->|no| H[Populate chart month selector]
    H --> I{expenses for selected month?}
    I -->|no| J[Draw no-data message on canvas]
    I -->|yes| K[Aggregate totals by category]
    K --> L[Compute bar dimensions]
    L --> M[Draw baseline + bars + labels + values]
    M --> N[Update aria-label on canvas]
    N --> O[Update visually-hidden summary table]
```

The chart month selector is independent of the monthly summary selector — each tracks its own selected value. Both are populated from the same set of distinct months derived from `state.expenses`.

---

## Components and Interfaces

### Chart_Section (HTML)

A `<section>` element inserted in `index.html` between `#monthly-summary-section` and `#spending-limit-section`:

```html
<section id="chart-section" aria-labelledby="chart-heading">
  <h2 id="chart-heading">Expense Chart</h2>
  <div class="form-group">
    <label for="chart-month-selector">Select Month</label>
    <select id="chart-month-selector" aria-label="Select month for chart"></select>
  </div>
  <div id="chart-container">
    <canvas id="expense-chart"
            aria-label="Bar chart of expenses by category"
            role="img">
    </canvas>
    <p id="chart-empty-message" class="empty-message" hidden></p>
  </div>
  <!-- Visually hidden summary table for screen readers (Req 5.2) -->
  <table id="chart-summary-table" class="sr-only" aria-label="Chart data summary">
    <thead><tr><th>Category</th><th>Amount</th></tr></thead>
    <tbody id="chart-summary-body"></tbody>
  </table>
</section>
```

### `renderChart()` function

Added to `js/app.js` in the `// --- Rendering ---` section:

```js
function renderChart() {
  const selector = document.getElementById('chart-month-selector')
  const canvas   = document.getElementById('expense-chart')
  const emptyMsg = document.getElementById('chart-empty-message')
  const summaryBody = document.getElementById('chart-summary-body')
  if (!selector || !canvas || !emptyMsg || !summaryBody) return

  // ... (see Data Models and implementation notes below)
}
```

`renderAll()` is updated to include `renderChart()`:

```js
function renderAll() {
  renderExpenseList()
  renderMonthlySummary()
  renderSpendingLimit()
  renderChart()
}
```

A `'change'` event listener on `#chart-month-selector` is added in `bindEvents()`:

```js
const chartSelector = document.getElementById('chart-month-selector')
if (chartSelector) {
  chartSelector.addEventListener('change', () => renderChart())
}
```

### Canvas Drawing Sub-steps (inside `renderChart`)

1. **Populate selector** — derive distinct month keys from `state.expenses`, sort descending, populate `<select>`, preserve previously selected value if still valid.
2. **Filter expenses** — filter `state.expenses` by `getMonthKey(e.date) === selectedMonth`.
3. **Aggregate** — sum amounts per category for the filtered set; skip categories with zero total.
4. **Empty states** — if no expenses at all: show `#chart-empty-message`, hide canvas. If expenses exist but none for selected month: draw "No data for this period" centred on canvas.
5. **Layout** — compute `barWidth`, `gap`, `maxBarHeight`, `baseline` from `canvas.width` / `canvas.height`.
6. **Draw** — clear canvas, draw baseline, then for each category bar: fill rect, draw label below, draw amount above.
7. **Theme colours** — read `--color-text`, `--color-surface`, `--color-border` from `getComputedStyle(document.documentElement)` at draw time.
8. **Accessibility** — update `canvas.setAttribute('aria-label', ...)` with month name; update `#chart-summary-body` rows.

### Responsive Canvas Sizing

Canvas dimensions are set in CSS, not as HTML attributes, to allow responsive sizing. A `ResizeObserver` (or a recalculation inside `renderChart`) reads `canvas.clientWidth` and sets `canvas.width` / `canvas.height` before drawing to avoid blurry output on high-DPI screens.

At `≤600px` viewport, CSS sets `#expense-chart { height: 180px }` (vs `260px` default), keeping the chart within the mobile layout.

---

## Data Models

No new data model is introduced. The chart reads directly from the existing `state.expenses` array.

### Derived: Category Totals for Selected Month

```js
// Computed inside renderChart(), not stored in state
const totals = {}   // { [category: string]: number }
filtered.forEach(e => {
  totals[e.category] = (totals[e.category] || 0) + e.amount
})
// Only categories with total > 0 are rendered as bars
const bars = Object.entries(totals).filter(([, v]) => v > 0)
```

### Category Colour Map

A fixed colour map is defined as a module-level constant in `js/app.js`. Colours are chosen to be visually distinct and work on both light and dark backgrounds:

```js
const CHART_COLORS = {
  Food:          '#f59e0b',
  Transport:     '#3b82f6',
  Entertainment: '#8b5cf6',
  Health:        '#10b981',
  Other:         '#6b7280',
}
```

These colours are fixed regardless of theme (Req 4.4).

### Canvas Layout Constants

```js
const CHART_PADDING   = { top: 32, right: 16, bottom: 48, left: 16 }
const MIN_BAR_WIDTH   = 32   // px
const BAR_GAP_RATIO   = 0.3  // gap = barWidth * BAR_GAP_RATIO
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Selector options match data months

*For any* collection of expenses (including the empty collection), the options rendered in `#chart-month-selector` should be exactly the set of distinct `YYYY-MM` month keys present in `state.expenses` — no more, no fewer.

**Validates: Requirements 1.3, 3.3**

---

### Property 2: Chart totals are the correct aggregation of state.expenses

*For any* collection of expenses and any selected month key, the per-category totals used to draw the chart (and mirrored in the summary table) should equal the arithmetic sum of `amount` for all expenses in `state.expenses` whose `getMonthKey(date)` equals the selected month, grouped by `category`. Categories with a zero total should not appear as bars.

**Validates: Requirements 2.1, 3.1, 3.2**

---

### Property 3: Bar height scaling is proportional

*For any* set of category totals where at least one total is greater than zero, the computed bar height for each category should be proportional to its total relative to the maximum total, and the bar for the maximum total should fill the full available chart height (i.e., `barHeight(max) / maxBarHeight === 1.0`).

**Validates: Requirements 2.2**

---

### Property 4: Amount labels are formatted to two decimal places

*For any* positive numeric amount, the label string produced for display above a bar should be formatted to exactly two decimal places (e.g., `12` → `"12.00"`, `7.5` → `"7.50"`, `0.1 + 0.2` → `"0.30"`).

**Validates: Requirements 2.4**

---

### Property 5: Category colours are distinct and theme-independent

*For any* two distinct categories from the set `{Food, Transport, Entertainment, Health, Other}`, their assigned fill colours in `CHART_COLORS` should be different values, and the colour map should return the same value regardless of the current value of `state.theme`.

**Validates: Requirements 4.4**

---

### Property 6: Canvas aria-label is non-empty after render

*For any* non-empty collection of expenses, after `renderChart()` is called, the `aria-label` attribute on `#expense-chart` should be a non-empty string that includes the name of the selected month.

**Validates: Requirements 5.1**

---

### Property 7: Summary table data matches chart data

*For any* collection of expenses and any selected month, the rows in `#chart-summary-body` should contain exactly the same set of (category, formatted-total) pairs that would be drawn as bars on the canvas — same categories, same two-decimal-place amounts, no extra or missing rows.

**Validates: Requirements 2.3, 5.2**

---

## Error Handling

### Empty Expense List

When `state.expenses` is empty, `renderChart()` hides the canvas element, shows `#chart-empty-message` with the text "No expenses to display", and clears `#chart-summary-body`. The month selector is emptied.

### No Data for Selected Month

When expenses exist but none fall in the selected month, the canvas is shown but cleared, and a "No data for this period" message is drawn centred on the canvas using the current theme text colour. The summary table body is cleared.

### Canvas Context Unavailable

If `canvas.getContext('2d')` returns `null` (e.g., in a test environment or unsupported browser), `renderChart()` returns early without throwing. The summary table is still populated so screen reader users retain access to the data.

### Malformed Expense Dates

Expenses with dates that produce a falsy `getMonthKey` result are silently excluded from chart aggregation (consistent with how `renderMonthlySummary` handles them).

### Canvas Resize / DPR

Before drawing, `renderChart()` reads `canvas.clientWidth` and `canvas.clientHeight` and sets `canvas.width` / `canvas.height` to match (multiplied by `devicePixelRatio` for crisp rendering on HiDPI screens). If `clientWidth` is 0 (e.g., hidden element), the function returns early.

---

## Testing Strategy

### Dual Testing Approach

Both unit tests and property-based tests are required and complementary:
- Unit tests cover specific examples, DOM structure checks, and edge cases
- Property-based tests verify universal correctness across randomised inputs

### Property-Based Testing

**Library**: [fast-check](https://github.com/dubzzz/fast-check) — already used in the project (`tests/property/`).

Each property test must run a minimum of **100 iterations** (fast-check default is 100; set explicitly with `{ numRuns: 100 }`).

Each test must include a comment tag:
`// Feature: expense-chart, Property N: <property_text>`

| Property | Test Description | Arbitraries |
|---|---|---|
| P1 | Selector options = distinct months in state.expenses | `fc.array(validExpenseArb)` |
| P2 | Chart totals = correct aggregation | `fc.array(validExpenseArb, {minLength:1})` + `fc.string()` month key |
| P3 | Bar height scaling is proportional | `fc.record({ category: fc.constantFrom(...), total: fc.float({min:0.01}) })` array |
| P4 | Amount labels formatted to 2dp | `fc.float({min:0.01, max:1e6})` |
| P5 | Category colours are distinct | Enumerate all pairs from CATEGORIES |
| P6 | aria-label non-empty after render | `fc.array(validExpenseArb, {minLength:1})` |
| P7 | Summary table matches chart data | `fc.array(validExpenseArb, {minLength:1})` + selected month |

### Unit Tests (Examples and Edge Cases)

- `#chart-section` exists in DOM and is positioned after `#monthly-summary-section` and before `#spending-limit-section` (Req 1.1)
- Chart section heading text is "Expense Chart" (Req 1.2)
- `#expense-chart` canvas element exists inside `#chart-section` (Req 1.4)
- Empty expense list shows `#chart-empty-message` and hides canvas (Req 1.5)
- Selected month with no expenses draws "No data for this period" (Req 2.5)
- `#chart-summary-table` has class `sr-only` (Req 5.2)

### Test File Location

New property test file added alongside existing ones:

```
tests/
  property/
    chart.property.test.js   ← new
  unit/
    chart.test.js            ← new
```

Run with: `npx vitest --run`
