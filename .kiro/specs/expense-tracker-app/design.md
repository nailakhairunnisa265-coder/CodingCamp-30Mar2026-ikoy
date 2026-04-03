# Design Document: Expense Tracker App

## Overview

A fully client-side expense tracking web application built with HTML, CSS, and Vanilla JavaScript. No frameworks, no build tooling, no backend. All state is persisted in `localStorage`. The app runs as a single HTML page with one CSS file (`css/styles.css`) and one JS file (`js/app.js`).

The three core feature areas are:
- Expense entry, display, and deletion
- Monthly summary view with per-category breakdown
- Spending limit with visual warning
- Dark/light theme toggle with persistence

The architecture is deliberately simple: a single-page layout with distinct UI sections, a thin data layer over `localStorage`, and a render loop that re-draws affected sections on every state mutation.

---

## Architecture

The app follows a unidirectional data flow pattern without a framework:

```
User Action → State Mutation → localStorage.setItem → re-render affected UI section
```

On page load:
```
localStorage.getItem → hydrate state → apply theme → render all sections
```

All state lives in a single in-memory `state` object that mirrors what is in `localStorage`. Every write goes to both simultaneously. There is no async I/O.

```mermaid
flowchart TD
    A[Page Load] --> B[Read localStorage]
    B --> C[Hydrate state object]
    C --> D[Apply theme class to body]
    D --> E[Render expense list]
    E --> F[Render monthly summary]
    F --> G[Render spending limit widget]

    H[User submits expense form] --> I[Validate inputs]
    I -->|valid| J[Append to state.expenses]
    J --> K[Persist to localStorage]
    K --> L[Re-render list + summary + limit widget]
    I -->|invalid| M[Show inline error]

    N[User deletes expense] --> O[Remove from state.expenses]
    O --> K

    P[User sets spending limit] --> Q[Validate limit]
    Q -->|valid| R[Update state.limit]
    R --> K
    Q -->|invalid| S[Show limit error]

    T[User toggles theme] --> U[Flip state.theme]
    U --> K
    U --> V[Toggle body class]
```

---

## Components and Interfaces

The single HTML page is divided into these logical sections, each managed by a corresponding JS function:

### 1. Expense Form (`renderForm`)
- Fields: description (text), amount (number), category (select), date (date input)
- On submit: calls `addExpense(formData)` → validates → mutates state → calls `renderAll()`
- Inline error messages rendered adjacent to each invalid field
- On success: resets form fields

### 2. Expense List (`renderExpenseList`)
- Reads `state.expenses`, sorts descending by date
- Each row: description, amount, category, date, delete button
- Empty state: renders a "No expenses recorded" message
- Delete button calls `deleteExpense(id)` → mutates state → calls `renderAll()`

### 3. Monthly Summary (`renderMonthlySummary`)
- Month/year `<select>` populated from distinct months present in `state.expenses`
- On month change: filters expenses for that month, aggregates totals
- Displays: total for month, per-category breakdown table
- Empty state: "No expenses recorded for this period"
- Automatically updates when `renderAll()` is called after add/delete

### 4. Spending Limit Widget (`renderSpendingLimit`)
- Input field pre-filled from `state.limit`
- Save button: calls `setLimit(value)` → validates → persists
- Displays current month total vs limit
- Warning indicator (CSS class toggle) when `currentMonthTotal >= state.limit`
- Remaining budget shown when under limit

### 5. Theme Toggle (`applyTheme`)
- Single button/checkbox toggle
- Calls `toggleTheme()` → flips `state.theme` → persists → toggles `data-theme` attribute on `<body>`
- CSS uses `[data-theme="dark"]` selector for dark mode overrides

### JS Module Structure (single file `js/app.js`)

```
// --- State ---
let state = { expenses: [], limit: null, theme: 'light' }

// --- Storage ---
function loadState() { ... }
function saveState() { ... }

// --- Mutations ---
function addExpense(data) { ... }
function deleteExpense(id) { ... }
function setLimit(value) { ... }
function toggleTheme() { ... }

// --- Validation ---
function validateExpense(data) { ... }   // returns { valid, errors }
function validateLimit(value) { ... }    // returns { valid, error }

// --- Rendering ---
function renderAll() { ... }
function renderExpenseList() { ... }
function renderMonthlySummary() { ... }
function renderSpendingLimit() { ... }
function applyTheme() { ... }

// --- Utilities ---
function generateId() { ... }           // crypto.randomUUID or Date.now fallback
function getMonthKey(dateStr) { ... }   // "YYYY-MM"
function getCurrentMonthTotal() { ... }

// --- Bootstrap ---
document.addEventListener('DOMContentLoaded', () => {
  loadState()
  applyTheme()
  renderAll()
  bindEvents()
})
```

---

## Data Models

All data is stored in `localStorage` under three keys:

### `expenses` key
Stores a JSON array of Expense objects:

```json
[
  {
    "id": "uuid-or-timestamp",
    "description": "Lunch",
    "amount": 12.50,
    "category": "Food",
    "date": "2025-07-15"
  }
]
```

| Field | Type | Constraints |
|---|---|---|
| `id` | string | unique, non-empty |
| `description` | string | non-empty |
| `amount` | number | > 0 |
| `category` | string | one of: Food, Transport, Entertainment, Health, Other |
| `date` | string | ISO 8601 date (YYYY-MM-DD) |

### `limit` key
Stores a single numeric value as a JSON number, or is absent/null when unset.

```json
250.00
```

### `theme` key
Stores a string, either `"light"` or `"dark"`.

```json
"dark"
```

### In-memory `state` object

```js
{
  expenses: Expense[],   // hydrated from localStorage on load
  limit: number | null,  // null = unset
  theme: 'light' | 'dark'
}
```

### Validation Rules

- `description`: must be non-empty after trimming whitespace
- `amount`: must parse as a finite number greater than 0
- `category`: must be one of the predefined values
- `date`: must be a valid calendar date string
- `limit`: must parse as a finite number greater than 0

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Valid expense addition round-trip

*For any* valid expense object (non-empty description, positive amount, valid category, valid date), calling `addExpense()` should result in the expense appearing in `state.expenses` and in the JSON stored under the `expenses` key in `localStorage`, with all fields preserved exactly.

**Validates: Requirements 1.2, 6.1**

---

### Property 2: Invalid expense is rejected

*For any* expense input where at least one field is invalid (empty description, non-positive or non-numeric amount, missing category, or missing date), calling `validateExpense()` should return `valid: false` and `state.expenses` should remain unchanged.

**Validates: Requirements 1.3, 1.4**

---

### Property 3: Expense list is rendered in reverse-chronological order

*For any* non-empty collection of expenses with varying dates, the order of expense entries rendered in the DOM should be descending by date (most recent first).

**Validates: Requirements 2.1**

---

### Property 4: Every expense entry renders all required fields

*For any* expense object in `state.expenses`, the rendered HTML row for that expense should contain the expense's description, amount, category, and date as visible text.

**Validates: Requirements 2.2**

---

### Property 5: Deleting an expense removes it from state and storage

*For any* expense list containing at least one expense, calling `deleteExpense(id)` for a valid id should result in that expense no longer appearing in `state.expenses` and no longer present in the `expenses` array in `localStorage`.

**Validates: Requirements 2.3**

---

### Property 6: Monthly summary selector options match data months

*For any* collection of expenses spanning one or more distinct calendar months, the options in the month/year selector should contain exactly the set of months represented in the expense data — no more, no fewer.

**Validates: Requirements 3.2**

---

### Property 7: Monthly aggregation is correct

*For any* collection of expenses and any selected month, the displayed monthly total should equal the arithmetic sum of `amount` for all expenses whose date falls in that month, and each category's displayed subtotal should equal the sum of `amount` for expenses in that month with that category.

**Validates: Requirements 3.3, 3.4**

---

### Property 8: Spending limit indicator invariant

*For any* state where a `Spending_Limit` is set: if the current month's total spending is greater than or equal to the limit, the warning indicator element should be present/visible in the DOM; if the total is strictly less than the limit, the warning indicator should be absent/hidden and the remaining budget displayed should equal `limit - total`.

**Validates: Requirements 4.3, 4.4**

---

### Property 9: Invalid spending limit is rejected

*For any* limit input that is non-positive, zero, or non-numeric, calling `validateLimit()` should return `valid: false` and `state.limit` should remain unchanged.

**Validates: Requirements 4.5**

---

### Property 10: Theme toggle applies and persists

*For any* current theme value, activating the theme toggle should flip `state.theme` to the opposite value, update the `data-theme` attribute on `<body>` to match, and write the new theme value to `localStorage`.

**Validates: Requirements 5.2, 5.3**

---

### Property 11: State hydration round-trip

*For any* combination of expenses array, limit value, and theme value written to `localStorage`, calling `loadState()` followed by `applyTheme()` and `renderAll()` should produce a `state` object whose `expenses`, `limit`, and `theme` fields are equal to the values that were written, and the UI should reflect those values.

**Validates: Requirements 5.4, 6.1, 6.2**

---

## Error Handling

### localStorage Parse Errors

`loadState()` wraps all `JSON.parse` calls in try/catch blocks:
- If `expenses` key is missing or unparseable → `state.expenses = []`
- If `limit` key is missing or unparseable → `state.limit = null`
- If `theme` key is missing or invalid → `state.theme = 'light'`

No error is surfaced to the user for these cases; the app silently defaults and continues.

### Form Validation Errors

`validateExpense(data)` returns `{ valid: boolean, errors: { field: string } }`. The form submission handler checks this result and, if invalid, renders inline error messages next to each offending field using `aria-describedby` for accessibility. The form is not cleared and no state mutation occurs.

`validateLimit(value)` returns `{ valid: boolean, error: string }`. The limit save handler renders the error message adjacent to the input field.

### localStorage Write Errors

`localStorage.setItem` can throw a `QuotaExceededError` in some browsers. `saveState()` wraps writes in try/catch and logs a console warning. No user-facing error is shown for this edge case (out of scope for MVP).

### Unknown Category Values

If a stored expense contains an unrecognised category (e.g., from a future version), it is rendered as-is and grouped under its raw string value in the summary. No data is discarded.

---

## Testing Strategy

### Dual Testing Approach

Both unit tests and property-based tests are required. They are complementary:
- Unit tests cover specific examples, edge cases, and error conditions
- Property-based tests verify universal correctness across randomised inputs

### Property-Based Testing

**Library**: [fast-check](https://github.com/dubzzz/fast-check) (JavaScript, no build tooling required — can be loaded via CDN in a test HTML file, or run with Node.js + a test runner like Vitest with `--run`).

Each property test must run a minimum of **100 iterations**.

Each test must include a comment tag in the format:
`// Feature: expense-tracker-app, Property N: <property_text>`

| Property | Test Description | Arbitraries |
|---|---|---|
| P1 | Valid expense round-trip | `fc.record({ description: fc.string({minLength:1}), amount: fc.float({min:0.01}), category: fc.constantFrom(...categories), date: fc.date() })` |
| P2 | Invalid expense rejected | Generate expenses with one field deliberately invalid |
| P3 | List rendered in reverse-chronological order | `fc.array(validExpenseArb, {minLength:2})` |
| P4 | All fields present in rendered row | `fc.array(validExpenseArb, {minLength:1})` |
| P5 | Delete removes from state and storage | `fc.array(validExpenseArb, {minLength:1})` + pick random index |
| P6 | Selector options match data months | `fc.array(validExpenseArb, {minLength:1})` |
| P7 | Monthly aggregation correct | `fc.array(validExpenseArb, {minLength:1})` + `fc.string()` month key |
| P8 | Spending limit indicator invariant | `fc.float({min:0.01})` for limit + `fc.array(validExpenseArb)` |
| P9 | Invalid limit rejected | `fc.oneof(fc.constant(0), fc.float({max:0}), fc.string())` |
| P10 | Theme toggle applies and persists | `fc.constantFrom('light', 'dark')` as initial theme |
| P11 | State hydration round-trip | Combine P1 arb + limit arb + theme arb |

### Unit Tests (Examples and Edge Cases)

- Form renders all four required input fields (Req 1.1)
- Empty expense list shows "no expenses" message (Req 2.4)
- Monthly summary section is present in DOM (Req 3.1)
- Empty month shows "no expenses for this period" message (Req 3.5)
- Spending limit input field is present (Req 4.1)
- Theme toggle control is present (Req 5.1)
- Default theme is "light" when no localStorage entry exists (Req 5.5)
- Corrupt `expenses` JSON in localStorage → defaults to empty array (Req 6.3)
- Corrupt `limit` JSON in localStorage → defaults to null (Req 6.4)

### Test File Location

Since there is no build tooling, tests are run with Node.js + Vitest (installed as a dev dependency, not bundled into the app):

```
tests/
  unit/
    validation.test.js
    storage.test.js
    rendering.test.js
  property/
    expenses.property.test.js
    summary.property.test.js
    theme.property.test.js
```

Run with: `npx vitest --run`
