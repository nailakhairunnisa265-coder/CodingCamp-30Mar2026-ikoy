# Implementation Plan: Expense Chart Feature

## Overview

Add a Canvas-based bar chart to the expense tracker. The chart renders per-category spending for a selected month using the HTML5 Canvas 2D API only. It slots into the existing unidirectional data flow via a new `renderChart()` function called from `renderAll()`.

## Tasks

- [x] 1. Add Chart_Section markup to index.html
  - Insert the `<section id="chart-section">` block between `#monthly-summary-section` and `#spending-limit-section`
  - Include heading "Expense Chart", `#chart-month-selector` select, `#chart-container` with `#expense-chart` canvas and `#chart-empty-message`, and `#chart-summary-table` with class `sr-only`
  - Set `role="img"` and `aria-label="Bar chart of expenses by category"` on the canvas element
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 5.1, 5.2, 6.3_

- [x] 2. Add constants and chart styles
  - [x] 2.1 Add `CHART_COLORS` constant and canvas layout constants to js/app.js
    - Define `CHART_COLORS` map for Food, Transport, Entertainment, Health, Other with the fixed hex values from the design
    - Define `CHART_PADDING`, `MIN_BAR_WIDTH`, `BAR_GAP_RATIO` constants at module level
    - _Requirements: 4.4, 6.2_

  - [x] 2.2 Add chart styles to css/styles.css
    - Add `#chart-section` and `#chart-container` layout rules
    - Add `#expense-chart` with `width: 100%`, `height: 260px`, `display: block`
    - Add `.sr-only` utility class for visually hidden content
    - Add responsive block inside the existing `@media (max-width: 600px)` rule: `#expense-chart { height: 180px }`
    - _Requirements: 5.2, 5.3, 5.4, 6.4_

- [x] 3. Implement renderChart() in js/app.js
  - [x] 3.1 Implement selector population and empty-state handling
    - Derive distinct month keys from `state.expenses`, sort descending, populate `#chart-month-selector`, preserve previously selected value
    - When `state.expenses` is empty: show `#chart-empty-message` with "No expenses to display", hide canvas, clear `#chart-summary-body`, return early
    - _Requirements: 1.3, 1.5, 3.3, 6.5_

  - [x] 3.2 Implement canvas sizing with HiDPI support
    - Read `canvas.clientWidth` / `canvas.clientHeight`; if `clientWidth === 0` return early
    - Set `canvas.width = clientWidth * devicePixelRatio` and `canvas.height = clientHeight * devicePixelRatio`
    - Call `ctx.scale(devicePixelRatio, devicePixelRatio)` so all drawing uses CSS pixel coordinates
    - _Requirements: 5.3, 6.1_

  - [x] 3.3 Implement per-category aggregation and no-data state
    - Filter `state.expenses` by `getMonthKey(e.date) === selectedMonth`
    - Sum amounts per category; exclude categories with zero total
    - When no expenses match the selected month: clear canvas, draw "No data for this period" centred using `--color-text` from `getComputedStyle`
    - Clear `#chart-summary-body` in this case
    - _Requirements: 2.1, 2.5, 3.4, 6.5_

  - [x] 3.4 Implement bar drawing (baseline, bars, labels, values)
    - Read `--color-text`, `--color-surface`, `--color-border` from `getComputedStyle(document.documentElement)` at draw time
    - Compute `barWidth`, `gap`, `maxBarHeight`, `baseline` from `CHART_PADDING` and canvas CSS dimensions
    - Draw horizontal baseline at bottom of chart area
    - For each category bar: fill rect using `CHART_COLORS[category]`, draw category label below bar, draw `amount.toFixed(2)` above bar
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.6, 4.1, 4.2, 5.4, 6.1_

  - [ ]* 3.5 Write property test — Property 1: Selector options match data months
    - // Feature: expense-chart, Property 1: selector options equal distinct YYYY-MM keys in state.expenses
    - Use `fc.array(validExpenseArb)` with `{ numRuns: 100 }`
    - Assert that `#chart-month-selector` option values equal the set of distinct `getMonthKey` values from the input array
    - _Requirements: 1.3, 3.3_

  - [ ]* 3.6 Write property test — Property 3: Bar height scaling is proportional
    - // Feature: expense-chart, Property 3: bar for max total fills full available height; all others scale proportionally
    - Use `fc.array(fc.record({ category: fc.constantFrom(...CATEGORIES), total: fc.float({ min: 0.01, max: 1e6 }) }), { minLength: 1 })` with `{ numRuns: 100 }`
    - Assert `barHeight(max) / maxBarHeight === 1.0` and each other bar height equals `(total / maxTotal) * maxBarHeight`
    - _Requirements: 2.2_

- [ ] 4. Update renderAll() and bindEvents() in js/app.js
  - [ ] 4.1 Add `renderChart()` call to `renderAll()`
    - Append `renderChart()` as the last call inside `renderAll()`
    - _Requirements: 3.1, 3.2, 4.3_

  - [x] 4.2 Add chart month selector event listener in `bindEvents()`
    - Add listener for `'change'` on `#chart-month-selector` that calls `renderChart()`
    - _Requirements: 3.4_

  - [x] 4.3 Update accessibility: aria-label and summary table after render
    - After drawing, set `canvas.setAttribute('aria-label', 'Bar chart of expenses by category for ' + monthKeyToLabel(selectedMonth))`
    - Populate `#chart-summary-body` with one `<tr>` per rendered bar: `<td>category</td><td>amount.toFixed(2)</td>`
    - _Requirements: 5.1, 5.2_

  - [ ]* 4.4 Write property test — Property 2: Chart totals equal correct aggregation of state.expenses
    - // Feature: expense-chart, Property 2: per-category totals in summary table equal sum of matching expenses
    - Use `fc.array(validExpenseArb, { minLength: 1 })` + a sampled month key with `{ numRuns: 100 }`
    - Assert each `#chart-summary-body` row amount equals the arithmetic sum of `state.expenses` filtered by month and category
    - _Requirements: 2.1, 3.1, 3.2_

  - [ ]* 4.5 Write property test — Property 4: Amount labels formatted to two decimal places
    - // Feature: expense-chart, Property 4: amount.toFixed(2) produces exactly two decimal places for any positive float
    - Use `fc.float({ min: 0.01, max: 1e6 })` with `{ numRuns: 100 }`
    - Assert the label string matches `/^\d+\.\d{2}$/`
    - _Requirements: 2.4_

  - [ ]* 4.6 Write property test — Property 5: Category colours are distinct and theme-independent
    - // Feature: expense-chart, Property 5: all CHART_COLORS values are unique and unchanged by state.theme
    - Enumerate all pairs from CATEGORIES; assert no two categories share the same colour value
    - Assert colour values are identical before and after toggling `state.theme`
    - _Requirements: 4.4_

  - [ ]* 4.7 Write property test — Property 6: canvas aria-label is non-empty after render
    - // Feature: expense-chart, Property 6: aria-label on #expense-chart is non-empty and contains month name after renderChart()
    - Use `fc.array(validExpenseArb, { minLength: 1 })` with `{ numRuns: 100 }`
    - Assert `canvas.getAttribute('aria-label')` is a non-empty string containing the selected month label
    - _Requirements: 5.1_

  - [ ]* 4.8 Write property test — Property 7: Summary table data matches chart data
    - // Feature: expense-chart, Property 7: #chart-summary-body rows contain exactly the same (category, formatted-total) pairs as the rendered bars
    - Use `fc.array(validExpenseArb, { minLength: 1 })` + selected month with `{ numRuns: 100 }`
    - Assert the set of (category, amount) pairs in the table equals the set of bars that would be drawn
    - _Requirements: 2.3, 5.2_

- [ ] 5. Checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 6. Write unit tests in tests/unit/chart.test.js
  - [x] 6.1 Test DOM structure: chart-section exists and is positioned correctly
    - Assert `#chart-section` exists in the DOM
    - Assert it appears after `#monthly-summary-section` and before `#spending-limit-section`
    - _Requirements: 1.1_

  - [x] 6.2 Test chart section heading text
    - Assert the heading inside `#chart-section` has text content "Expense Chart"
    - _Requirements: 1.2_

  - [x] 6.3 Test canvas element exists inside chart-section
    - Assert `#expense-chart` is a descendant of `#chart-section`
    - _Requirements: 1.4_

  - [x] 6.4 Test empty expense list shows empty message and hides canvas
    - Set `state.expenses = []`, call `renderChart()`
    - Assert `#chart-empty-message` is visible (not hidden) and canvas is hidden
    - _Requirements: 1.5_

  - [x] 6.5 Test no-data month draws "No data for this period"
    - Set `state.expenses` to expenses for month A, select month B in `#chart-month-selector`, call `renderChart()`
    - Assert canvas is shown and `#chart-empty-message` is hidden
    - _Requirements: 2.5_

  - [x] 6.6 Test summary table has sr-only class
    - Assert `#chart-summary-table` has the class `sr-only`
    - _Requirements: 5.2_

- [x] 7. Final checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Property tests live in `tests/property/chart.property.test.js`; unit tests in `tests/unit/chart.test.js`
- Run tests with: `npx vitest --run`
- Canvas 2D API only — no charting libraries
- All theme colours read via `getComputedStyle` at draw time; `CHART_COLORS` are fixed regardless of theme
