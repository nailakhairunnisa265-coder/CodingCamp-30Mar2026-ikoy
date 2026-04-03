// js/utils.js
// Pure utility and validation functions — importable by both app.js and tests.

export const CATEGORIES = ['Food', 'Transport', 'Entertainment', 'Health', 'Other']

// --- Utilities ---

export function generateId() {
  return (typeof crypto !== 'undefined' && crypto.randomUUID)
    ? crypto.randomUUID()
    : String(Date.now())
}

export function getMonthKey(dateStr) {
  // Returns "YYYY-MM" from a date string
  return dateStr ? dateStr.slice(0, 7) : ''
}

export function getCurrentMonthTotal(expenses) {
  const key = getMonthKey(new Date().toISOString().slice(0, 10))
  return expenses
    .filter(e => getMonthKey(e.date) === key)
    .reduce((sum, e) => sum + e.amount, 0)
}

// --- Validation ---

export function validateExpense(data) {
  const errors = {}

  if (!data.description || !String(data.description).trim()) {
    errors.description = 'Description is required.'
  }

  const amount = Number(data.amount)
  if (!isFinite(amount) || amount <= 0) {
    errors.amount = 'Amount must be a positive number.'
  }

  if (!CATEGORIES.includes(data.category)) {
    errors.category = 'Category must be one of: ' + CATEGORIES.join(', ') + '.'
  }

  // Validate ISO 8601 YYYY-MM-DD date — parse as UTC to avoid timezone shifts
  const dateStr = data.date ? String(data.date) : ''
  const dateMatch = /^\d{4}-\d{2}-\d{2}$/.test(dateStr)
  const dateObj = dateMatch ? new Date(dateStr + 'T00:00:00Z') : null
  if (!dateMatch || !dateObj || isNaN(dateObj.getTime()) || dateObj.toISOString().slice(0, 10) !== dateStr) {
    errors.date = 'Date must be a valid date in YYYY-MM-DD format.'
  }

  return { valid: Object.keys(errors).length === 0, errors }
}

export function validateLimit(value) {
  const num = Number(value)
  if (!isFinite(num) || num <= 0) {
    return { valid: false, error: 'Spending limit must be a positive number.' }
  }
  return { valid: true, error: '' }
}
