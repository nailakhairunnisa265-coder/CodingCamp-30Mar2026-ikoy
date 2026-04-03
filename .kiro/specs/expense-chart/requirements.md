# Requirements Document

## Introduction

An expense chart feature for the existing client-side expense tracker app. The chart visualises spending data already stored in `localStorage` — no new data model is needed. The chart renders inside the existing single-page layout using the HTML5 Canvas API (no external libraries), respects the app's dark/light theme, and updates automatically whenever expenses are added or deleted.

## Glossary

- **App**: The expense tracker web application running in the browser.
- **Chart**: An HTML5 Canvas-based bar chart rendered inside the expense tracker page.
- **Chart_Section**: The `<section>` element in the page that contains the Chart and its controls.
- **Expense**: A single spending record with a description, amount, category, and date (as defined in the existing app).
- **Expense_List**: The ordered collection of all Expense records stored in `localStorage`.
- **Category**: A user-selected label classifying an Expense — one of: Food, Transport, Entertainment, Health, Other.
- **Selected_Month**: The calendar month currently chosen in the Chart_Section's month selector.
- **Bar**: A single rectangular element in the Chart representing the total spending for one Category in the Selected_Month.
- **Canvas**: The HTML `<canvas>` element on which the Chart is drawn using the 2D rendering context.
- **Theme**: The visual color scheme of the App, either "light" or "dark".

---

## Requirements

### Requirement 1: Chart Section in the Page

**User Story:** As a user, I want to see a chart section on the expense tracker page, so that I can find the visualisation without navigating away.

#### Acceptance Criteria

1. THE App SHALL render a Chart_Section on the main page, positioned after the Monthly Summary section and before the Spending Limit section.
2. THE Chart_Section SHALL contain a heading labelled "Expense Chart".
3. THE Chart_Section SHALL contain a month/year selector that lists only the months for which at least one Expense exists in the Expense_List.
4. THE Chart_Section SHALL contain a Canvas element on which the Chart is drawn.
5. WHEN the Expense_List is empty, THE Chart_Section SHALL display a text message indicating there is no data to display and SHALL NOT render a Chart.

---

### Requirement 2: Bar Chart Rendering

**User Story:** As a user, I want to see a bar chart of my spending by category for a selected month, so that I can quickly compare where my money went.

#### Acceptance Criteria

1. WHEN a month is selected in the Chart_Section, THE Chart SHALL render one Bar per Category that has a total amount greater than zero for the Selected_Month.
2. THE Chart SHALL scale Bar heights proportionally so that the Category with the highest total spending for the Selected_Month corresponds to the tallest Bar, which fills the available chart height.
3. THE Chart SHALL render a category label below each Bar.
4. THE Chart SHALL render the numeric total (formatted to two decimal places) above each Bar.
5. WHEN no Expenses exist for the Selected_Month, THE Chart SHALL clear the Canvas and display a "No data for this period" message in the centre of the Canvas.
6. THE Chart SHALL render a horizontal baseline at the bottom of the chart area.

---

### Requirement 3: Chart Reflects Current Data

**User Story:** As a user, I want the chart to update automatically when I add or delete expenses, so that it always shows accurate data.

#### Acceptance Criteria

1. WHEN an Expense is added, THE Chart SHALL re-render to reflect the updated totals for the Selected_Month without requiring a page reload.
2. WHEN an Expense is deleted, THE Chart SHALL re-render to reflect the updated totals for the Selected_Month without requiring a page reload.
3. THE Chart_Section month selector SHALL include any newly created month after an Expense is added for a month not previously represented in the Expense_List.
4. WHEN the selected month in the Chart_Section selector is changed by the user, THE Chart SHALL re-render immediately to show data for the newly selected month.

---

### Requirement 4: Theme Compatibility

**User Story:** As a user, I want the chart to match the app's dark or light theme, so that it looks consistent with the rest of the interface.

#### Acceptance Criteria

1. WHEN the Theme is "light", THE Chart SHALL use colours consistent with the existing light theme palette (dark text, light background, coloured bars).
2. WHEN the Theme is "dark", THE Chart SHALL use colours consistent with the existing dark theme palette (light text, dark background, coloured bars).
3. WHEN the user toggles the Theme, THE Chart SHALL re-render immediately using the updated colour palette without a page reload.
4. THE Chart SHALL use a distinct fill colour for each Category, and those colours SHALL remain consistent regardless of the active Theme.

---

### Requirement 5: Accessibility and Responsiveness

**User Story:** As a user, I want the chart to be usable on different screen sizes and accessible to screen reader users, so that it works for everyone.

#### Acceptance Criteria

1. THE Canvas element SHALL have an `aria-label` attribute describing the chart content (e.g., "Bar chart of expenses by category for [month]").
2. THE Chart_Section SHALL include a visually hidden summary table containing the same category totals shown in the Chart, so that screen reader users can access the data.
3. WHEN the viewport width is 600px or less, THE Chart SHALL reduce its rendered height to fit within the mobile layout without horizontal scrolling.
4. THE Chart SHALL use the CSS custom properties defined in `css/styles.css` for background and text colours so that theme transitions apply consistently.

---

### Requirement 6: Implementation Constraints

**User Story:** As a developer, I want the chart to be implemented using only vanilla JavaScript and the HTML5 Canvas API, so that no new dependencies are introduced.

#### Acceptance Criteria

1. THE Chart SHALL be rendered using only the HTML5 Canvas 2D API — no third-party charting libraries SHALL be used.
2. THE App SHALL implement chart rendering in the existing `js/app.js` file, adding a `renderChart()` function consistent with the existing render function pattern.
3. THE App SHALL add the Chart_Section markup to the existing `index.html` file without introducing additional HTML files.
4. THE App SHALL add chart-specific styles to the existing `css/styles.css` file without introducing additional CSS files.
5. THE Chart SHALL read expense data from `state.expenses` — it SHALL NOT make any network requests or read directly from `localStorage`.
