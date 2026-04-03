# Requirements Document

## Introduction

A client-side expense tracker web application built with HTML, CSS, and Vanilla JavaScript. All data is persisted in the browser's Local Storage. The app provides expense entry, a monthly summary view, a configurable spending limit with visual alerts, and a dark/light mode toggle. No backend server or build tooling is required.

## Glossary

- **App**: The expense tracker web application running in the browser.
- **Expense**: A single spending record consisting of a description, amount, category, and date.
- **Expense_List**: The ordered collection of all Expense records stored in Local Storage.
- **Monthly_Summary**: An aggregated view of total spending and per-category breakdown for a selected calendar month.
- **Spending_Limit**: A user-defined numeric threshold (in the user's currency) against which total monthly spending is compared.
- **Theme**: The visual color scheme of the App, either "light" or "dark".
- **Local_Storage**: The browser's `localStorage` API used as the sole persistence layer.
- **Category**: A user-selected label classifying an Expense (e.g., Food, Transport, Entertainment, Health, Other).

---

## Requirements

### Requirement 1: Add and Store Expenses

**User Story:** As a user, I want to add expense records with a description, amount, category, and date, so that I can track where my money goes.

#### Acceptance Criteria

1. THE App SHALL provide an input form containing fields for description (text), amount (positive number), category (selection from a predefined list), and date.
2. WHEN the user submits the form with all valid fields, THE App SHALL append the new Expense to the Expense_List and persist the updated Expense_List to Local_Storage.
3. IF the user submits the form with a missing or invalid field, THEN THE App SHALL display an inline validation error identifying the invalid field and SHALL NOT save the Expense.
4. IF the amount field contains a non-positive number or non-numeric value, THEN THE App SHALL display a validation error stating the amount must be a positive number.
5. WHEN an Expense is successfully saved, THE App SHALL clear the input form fields and display the new Expense in the expense list without requiring a page reload.

---

### Requirement 2: View and Delete Expenses

**User Story:** As a user, I want to view all my recorded expenses and delete individual ones, so that I can review and correct my records.

#### Acceptance Criteria

1. THE App SHALL display all Expense records from the Expense_List in reverse-chronological order (most recent first).
2. THE App SHALL render each Expense entry showing its description, amount, category, and date.
3. WHEN the user activates the delete control on an Expense entry, THE App SHALL remove that Expense from the Expense_List, persist the updated list to Local_Storage, and remove the entry from the displayed list without a page reload.
4. WHILE the Expense_List is empty, THE App SHALL display a message indicating no expenses have been recorded.

---

### Requirement 3: Monthly Summary View

**User Story:** As a user, I want to see a spending summary for a selected month, so that I can understand my total and per-category spending over time.

#### Acceptance Criteria

1. THE App SHALL provide a Monthly_Summary view accessible from the main interface.
2. THE Monthly_Summary SHALL include a month/year selector allowing the user to choose any month for which data exists.
3. WHEN the user selects a month, THE Monthly_Summary SHALL display the total amount spent in that month.
4. WHEN the user selects a month, THE Monthly_Summary SHALL display a per-category breakdown showing each Category name and its total amount for that month.
5. WHILE no Expense records exist for the selected month, THE Monthly_Summary SHALL display a message indicating no expenses were recorded for that period.
6. WHEN an Expense is added or deleted, THE Monthly_Summary SHALL reflect the updated totals if the affected month is currently selected.

---

### Requirement 4: Spending Limit and Highlight

**User Story:** As a user, I want to set a monthly spending limit and be alerted when I exceed it, so that I can stay within my budget.

#### Acceptance Criteria

1. THE App SHALL provide an input field where the user can set a Spending_Limit as a positive numeric value.
2. WHEN the user saves a Spending_Limit, THE App SHALL persist the value to Local_Storage.
3. WHILE the total spending for the current calendar month equals or exceeds the Spending_Limit, THE App SHALL display a visible warning indicator informing the user the limit has been reached or exceeded.
4. WHILE the total spending for the current calendar month is below the Spending_Limit, THE App SHALL display the current total and remaining budget without a warning indicator.
5. IF the Spending_Limit field contains a non-positive number or non-numeric value, THEN THE App SHALL display a validation error and SHALL NOT save the new limit.
6. WHEN an Expense is added or deleted, THE App SHALL immediately re-evaluate the spending total against the Spending_Limit and update the warning indicator accordingly.

---

### Requirement 5: Dark/Light Mode Toggle

**User Story:** As a user, I want to switch between dark and light visual themes, so that I can use the app comfortably in different lighting conditions.

#### Acceptance Criteria

1. THE App SHALL provide a toggle control that switches the Theme between "light" and "dark".
2. WHEN the user activates the toggle, THE App SHALL apply the selected Theme to all visible UI elements without a page reload.
3. WHEN the user activates the toggle, THE App SHALL persist the selected Theme value to Local_Storage.
4. WHEN the App loads, THE App SHALL read the persisted Theme from Local_Storage and apply it before rendering content, preventing a flash of the wrong theme.
5. IF no persisted Theme exists in Local_Storage, THEN THE App SHALL apply the "light" Theme as the default.

---

### Requirement 6: Data Persistence and Recovery

**User Story:** As a user, I want my expenses, spending limit, and theme preference to survive page refreshes, so that I don't lose my data between sessions.

#### Acceptance Criteria

1. WHEN the App loads, THE App SHALL read the Expense_List from Local_Storage and render all stored Expense records.
2. WHEN the App loads, THE App SHALL read the Spending_Limit from Local_Storage and display the stored value in the limit input field.
3. IF Local_Storage data for the Expense_List is missing or unparseable, THEN THE App SHALL initialise the Expense_List to an empty collection and continue normal operation.
4. IF Local_Storage data for the Spending_Limit is missing or unparseable, THEN THE App SHALL initialise the Spending_Limit to an unset state and continue normal operation.

---

### Requirement 7: Performance and Compatibility

**User Story:** As a user, I want the app to load quickly and work in any modern browser, so that I can use it without friction.

#### Acceptance Criteria

1. THE App SHALL load and become interactive within 3 seconds on a standard broadband connection.
2. THE App SHALL function correctly in the current stable releases of Chrome, Firefox, Edge, and Safari.
3. THE App SHALL use only a single CSS file located in `css/` and a single JavaScript file located in `js/`.
4. THE App SHALL operate without a backend server, relying solely on static files and Local_Storage.
5. WHEN the user interacts with any UI control, THE App SHALL respond visually within 100 milliseconds.
