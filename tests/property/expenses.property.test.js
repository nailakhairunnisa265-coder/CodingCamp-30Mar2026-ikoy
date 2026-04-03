// tests/property/expenses.property.test.js
// Property-based tests for expense validation and limit validation.

import { describe, it, expect } from 'vitest'
import * as fc from 'fast-check'
import { validateExpense, validateLimit, CATEGORIES } from '../../js/utils.js'

// Shared arbitraries
const validDateArb = fc.date({ min: new Date('2000-01-01'), max: new Date('2099-12-31') })
  .map(d => d.toISOString().slice(0, 10))

const validExpenseArb = fc.record({
  description: fc.string({ minLength: 1 }).map(s => s.trim()).filter(s => s.length > 0),
  amount: fc.float({ min: Math.fround(0.01), max: Math.fround(1_000_000), noNaN: true }),
  category: fc.constantFrom(...CATEGORIES),
  date: validDateArb
})

// Feature: expense-tracker-app, Property 2: Invalid expense is rejected
describe('Property 2: Invalid expense is rejected', () => {
  // Validates: Requirements 1.3, 1.4

  it('rejects expenses with empty description', () => {
    fc.assert(
      fc.property(
        validExpenseArb,
        fc.constantFrom('', '   ', '\t', '\n'),
        (base, badDesc) => {
          const result = validateExpense({ ...base, description: badDesc })
          expect(result.valid).toBe(false)
          expect(result.errors.description).toBeDefined()
        }
      ),
      { numRuns: 100 }
    )
  })

  it('rejects expenses with non-positive amount', () => {
    fc.assert(
      fc.property(
        validExpenseArb,
        fc.oneof(
          fc.constant(0),
          fc.float({ max: Math.fround(-0.001), noNaN: true }),
          fc.constant(-Infinity)
        ),
        (base, badAmount) => {
          const result = validateExpense({ ...base, amount: badAmount })
          expect(result.valid).toBe(false)
          expect(result.errors.amount).toBeDefined()
        }
      ),
      { numRuns: 100 }
    )
  })

  it('rejects expenses with non-numeric amount string', () => {
    fc.assert(
      fc.property(
        validExpenseArb,
        fc.string().filter(s => isNaN(Number(s)) || s.trim() === ''),
        (base, badAmount) => {
          const result = validateExpense({ ...base, amount: badAmount })
          expect(result.valid).toBe(false)
          expect(result.errors.amount).toBeDefined()
        }
      ),
      { numRuns: 100 }
    )
  })

  it('rejects expenses with invalid category', () => {
    fc.assert(
      fc.property(
        validExpenseArb,
        fc.string().filter(s => !CATEGORIES.includes(s)),
        (base, badCategory) => {
          const result = validateExpense({ ...base, category: badCategory })
          expect(result.valid).toBe(false)
          expect(result.errors.category).toBeDefined()
        }
      ),
      { numRuns: 100 }
    )
  })

  it('rejects expenses with invalid date', () => {
    fc.assert(
      fc.property(
        validExpenseArb,
        fc.string().filter(s => !/^\d{4}-\d{2}-\d{2}$/.test(s)),
        (base, badDate) => {
          const result = validateExpense({ ...base, date: badDate })
          expect(result.valid).toBe(false)
          expect(result.errors.date).toBeDefined()
        }
      ),
      { numRuns: 100 }
    )
  })
})

// Feature: expense-tracker-app, Property 9: Invalid spending limit is rejected
describe('Property 9: Invalid spending limit is rejected', () => {
  // Validates: Requirements 4.5

  it('rejects non-positive or non-numeric limit values', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          fc.constant(0),
          fc.float({ max: Math.fround(-0.001), noNaN: true }),
          fc.constant(-Infinity),
          fc.string().filter(s => isNaN(Number(s)) || s.trim() === ''),
          fc.constant(''),
          fc.constant('abc')
        ),
        (badValue) => {
          const result = validateLimit(badValue)
          expect(result.valid).toBe(false)
          expect(result.error).toBeTruthy()
        }
      ),
      { numRuns: 100 }
    )
  })

  it('accepts any positive finite number as limit', () => {
    fc.assert(
      fc.property(
        fc.float({ min: Math.fround(0.001), max: Math.fround(1_000_000), noNaN: true }),
        (value) => {
          const result = validateLimit(value)
          expect(result.valid).toBe(true)
          expect(result.error).toBe('')
        }
      ),
      { numRuns: 100 }
    )
  })
})
