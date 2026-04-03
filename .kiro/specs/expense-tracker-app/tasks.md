# Implementation Plan: Expense Tracker App

## Overview

Implement a single-page expense tracker using HTML, CSS, and Vanilla JavaScript. All logic lives in `js/app.js` organized as State → Storage → Mutations → Validation → Rendering → Utilities → Bootstrap. Persistence is via `localStorage`. Tests use Vitest + fast-check loaded as dev dependencies (no bundling required for the app itself).

## Tasks

- [x] 1. Create project structure and HTML skeleton
  - Create `index.html` with semantic sections: expense form, expense list, monthly summary, spending limit widget, theme toggle
  - Link `css/styles.css` and `js/app.js`
  - Add `aria-describedby` hooks on form fields for inline error messages
  - Add `data-theme="light"` attribute on `<body>`
  - _Requirements: 1.1, 2.1, 3.1, 4.1, 5.1, 7.3_

- [x] 2. Implement State, Storage, and Bootstrap
  - [x] 2.1 Write the `state` object, `loadState()`, and `saveState()` functions
    - `state = { expenses: [], limit: null, theme: 'light' }`
    - `loadState()` reads all three `localStorage` keys with try/catch fallbacks
    - `saveState()` writes all three keys, wrapping `setItem` in try/catch for `QuotaExceededError`
    - Wire `DOMContentLoaded` bootstrap: `loadState()` → `applyTheme()` → `renderAll()` → `bindEvents()`
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 5.4_

  - [ ]* 2.2 Write property test for state hydration round-trip (Property 11)
    - **Property 11: State hydration round-trip**
    - **Validates: Requirements 5.4, 6.1, 6.2**
    - File: `tests/property/theme.property.test.js`

  - [ ]* 2.3 Write unit tests for storage error recovery
    - Corrupt `expenses` JSON → defaults to `[]` (Req 6.3)
    - Corrupt `limit` JSON → defaults to `null` (Req 6.4)
    - File: `tests/unit/storage.test.js`

- [x] 3. Implement Utilities and Validation
  - [x] 3.1 Write utility functions: `generateId()`, `getMonthKey(dateStr)`, `getCurrentMonthTotal()`
    - `generateId()`: use `crypto.randomUUID()` with `Date.now()` string fallback
    - `getMonthKey(dateStr)`: returns `"YYYY-MM"` slice from ISO date string
    - `getCurrentMonthTotal()`: sums `amount` for expenses in the current calendar month
    - _Requirements: 1.2, 4.3_

  - [x] 3.2 Write `validateExpense(data)` and `validateLimit(value)`
    - `validateExpense`: checks description non-empty, amount > 0 and finite, category in predefined list, date is valid ISO string; returns `{ valid, errors }`
    - `validateLimit`: checks value parses as finite number > 0; returns `{ valid, error }`
    - _Requirements: 1.3, 1.4, 4.5_

  - [ ]* 3.3 Write property test for invalid expense rejection (Property 2)
    - **Property 2: Invalid expense is rejected**
    - **Validates: Requirements 1.3, 1.4**
    - File: `tests/property/expenses.property.test.js`

  - [ ]* 3.4 Write property test for invalid limit rejection (Property 9)
    - **Property 9: Invalid spending limit is rejected**
    - **Validates: Requirements 4.5**
    - File: `tests/property/expenses.property.test.js`

  - [ ]* 3.5 Write unit tests for validation edge cases
    - Whitespace-only description is invalid
    - Amount of 0 is invalid; negative amount is invalid
    - Unknown category string is invalid
    - File: `tests/unit/validation.test.js`

- [x] 4. Implement Mutations
  - [x] 4.1 Write `addExpense(data)`, `deleteExpense(id)`, `setLimit(value)`, `toggleTheme()`
    - `addExpense`: calls `validateExpense`, on valid appends `{ id, ...data }` to `state.expenses`, calls `saveState()`
    - `deleteExpense`: filters `state.expenses` by id, calls `saveState()`
    - `setLimit`: calls `validateLimit`, on valid sets `state.limit`, calls `saveState()`
    - `toggleTheme`: flips `state.theme` between `'light'`/`'dark'`, calls `saveState()`, calls `applyTheme()`
    - _Requirements: 1.2, 1.3, 2.3, 4.2, 5.2, 5.3_

  - [ ]* 4.2 Write property test for valid expense addition round-trip (Property 1)
    - **Property 1: Valid expense addition round-trip**
    - **Validates: Requirements 1.2, 6.1**
    - File: `tests/property/expenses.property.test.js`

  - [ ]* 4.3 Write property test for delete removes from state and storage (Property 5)
    - **Property 5: Deleting an expense removes it from state and storage**
    - **Validates: Requirements 2.3**
    - File: `tests/property/expenses.property.test.js`

  - [ ]* 4.4 Write property test for theme toggle applies and persists (Property 10)
    - **Property 10: Theme toggle applies and persists**
    - **Validates: Requirements 5.2, 5.3**
    - File: `tests/property/theme.property.test.js`

- [x] 5. Checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 6. Implement Rendering — Expense List and Form
  - [x] 6.1 Write `renderExpenseList()`
    - Sort `state.expenses` descending by date
    - Render each row: description, amount, category, date, delete button
    - Render "No expenses recorded" when list is empty
    - _Requirements: 2.1, 2.2, 2.4_

  - [x] 6.2 Write form submission handler and `renderForm()` inline error display
    - On submit: collect field values, call `addExpense()`, on success reset form and call `renderAll()`
    - On validation failure: render inline error messages using `aria-describedby` targets
    - _Requirements: 1.1, 1.3, 1.4, 1.5_

  - [ ]* 6.3 Write property test for expense list rendered in reverse-chronological order (Property 3)
    - **Property 3: Expense list is rendered in reverse-chronological order**
    - **Validates: Requirements 2.1**
    - File: `tests/property/expenses.property.test.js`

  - [ ]* 6.4 Write property test for every expense entry renders all required fields (Property 4)
    - **Property 4: Every expense entry renders all required fields**
    - **Validates: Requirements 2.2**
    - File: `tests/property/expenses.property.test.js`

  - [ ]* 6.5 Write unit tests for expense list rendering
    - Empty list shows "no expenses" message (Req 2.4)
    - Form renders all four required input fields (Req 1.1)
    - File: `tests/unit/rendering.test.js`

- [x] 7. Implement Rendering — Monthly Summary
  - [x] 7.1 Write `renderMonthlySummary()`
    - Populate month/year `<select>` from distinct months in `state.expenses`
    - On month change: filter expenses, compute total and per-category breakdown
    - Render total and category table; render "No expenses recorded for this period" when empty
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6_

  - [ ]* 7.2 Write property test for monthly summary selector options match data months (Property 6)
    - **Property 6: Monthly summary selector options match data months**
    - **Validates: Requirements 3.2**
    - File: `tests/property/summary.property.test.js`

  - [ ]* 7.3 Write property test for monthly aggregation correctness (Property 7)
    - **Property 7: Monthly aggregation is correct**
    - **Validates: Requirements 3.3, 3.4**
    - File: `tests/property/summary.property.test.js`

  - [ ]* 7.4 Write unit tests for monthly summary rendering
    - Monthly summary section is present in DOM (Req 3.1)
    - Empty month shows "no expenses for this period" message (Req 3.5)
    - File: `tests/unit/rendering.test.js`

- [x] 8. Implement Rendering — Spending Limit Widget and Theme
  - [x] 8.1 Write `renderSpendingLimit()`
    - Pre-fill limit input from `state.limit`
    - Display current month total vs limit
    - Toggle warning CSS class when `getCurrentMonthTotal() >= state.limit`
    - Show remaining budget when under limit
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.6_

  - [x] 8.2 Write `applyTheme()`
    - Set `document.body.dataset.theme` to `state.theme`
    - _Requirements: 5.2, 5.4, 5.5_

  - [ ]* 8.3 Write property test for spending limit indicator invariant (Property 8)
    - **Property 8: Spending limit indicator invariant**
    - **Validates: Requirements 4.3, 4.4**
    - File: `tests/property/expenses.property.test.js`

  - [ ]* 8.4 Write unit tests for spending limit and theme
    - Spending limit input field is present (Req 4.1)
    - Theme toggle control is present (Req 5.1)
    - Default theme is "light" when no localStorage entry exists (Req 5.5)
    - File: `tests/unit/rendering.test.js`

- [x] 9. Write `renderAll()` and `bindEvents()`, wire everything together
  - `renderAll()` calls `renderExpenseList()`, `renderMonthlySummary()`, `renderSpendingLimit()`
  - `bindEvents()` attaches all event listeners: form submit, delete buttons (delegated), month selector change, limit save, theme toggle
  - Verify add → list updates, summary updates, limit widget updates without page reload
  - Verify delete → same sections update
  - _Requirements: 1.5, 2.3, 3.6, 4.6, 7.5_

- [x] 10. Write `css/styles.css`
  - Base layout and typography for all five sections
  - `[data-theme="dark"]` overrides for dark mode colors
  - Warning indicator styles (e.g., `.limit-warning` class)
  - Inline validation error styles
  - Include respomsive design for mobile device
  - _Requirements: 5.2, 7.2_

- [ ] 11. Set up test infrastructure
  - Create `package.json` with `vitest` and `fast-check` as dev dependencies
  - Create `tests/unit/` and `tests/property/` directories with placeholder test files
  - Confirm `npx vitest --run` executes all test files
  - _Requirements: NFR-1 (no test setup required for the app itself; tests are separate)_

- [x] 12. Final checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- Property tests use fast-check with a minimum of 100 iterations per property
- Each property test must include the comment tag: `// Feature: expense-tracker-app, Property N: <property_text>`
- The app itself requires no build step; tests run via `npx vitest --run`
