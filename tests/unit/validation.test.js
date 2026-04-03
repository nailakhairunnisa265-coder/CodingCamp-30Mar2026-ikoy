// tests/unit/validation.test.js
// Unit tests for validateExpense() and validateLimit()

import { describe, it, expect, beforeEach } from 'vitest'
import { validateExpense, validateLimit, CATEGORIES } from '../../js/utils.js'

describe('validateExpense', () => {
  const validExpense = {
    description: 'Lunch',
    amount: 12.5,
    category: 'Food',
    date: '2025-07-15'
  }

  it('accepts a fully valid expense', () => {
    const result = validateExpense(validExpense)
    expect(result.valid).toBe(true)
    expect(result.errors).toEqual({})
  })

  it('rejects empty description', () => {
    const result = validateExpense({ ...validExpense, description: '' })
    expect(result.valid).toBe(false)
    expect(result.errors.description).toBeDefined()
  })

  it('rejects whitespace-only description', () => {
    const result = validateExpense({ ...validExpense, description: '   ' })
    expect(result.valid).toBe(false)
    expect(result.errors.description).toBeDefined()
  })

  it('rejects amount of 0', () => {
    const result = validateExpense({ ...validExpense, amount: 0 })
    expect(result.valid).toBe(false)
    expect(result.errors.amount).toBeDefined()
  })

  it('rejects negative amount', () => {
    const result = validateExpense({ ...validExpense, amount: -5 })
    expect(result.valid).toBe(false)
    expect(result.errors.amount).toBeDefined()
  })

  it('rejects non-numeric amount string', () => {
    const result = validateExpense({ ...validExpense, amount: 'abc' })
    expect(result.valid).toBe(false)
    expect(result.errors.amount).toBeDefined()
  })

  it('rejects unknown category', () => {
    const result = validateExpense({ ...validExpense, category: 'Luxury' })
    expect(result.valid).toBe(false)
    expect(result.errors.category).toBeDefined()
  })

  it('accepts all predefined categories', () => {
    for (const cat of CATEGORIES) {
      const result = validateExpense({ ...validExpense, category: cat })
      expect(result.valid).toBe(true)
    }
  })

  it('rejects invalid date string', () => {
    const result = validateExpense({ ...validExpense, date: 'not-a-date' })
    expect(result.valid).toBe(false)
    expect(result.errors.date).toBeDefined()
  })

  it('rejects impossible date like 2025-02-30', () => {
    const result = validateExpense({ ...validExpense, date: '2025-02-30' })
    expect(result.valid).toBe(false)
    expect(result.errors.date).toBeDefined()
  })

  it('rejects missing date', () => {
    const result = validateExpense({ ...validExpense, date: '' })
    expect(result.valid).toBe(false)
    expect(result.errors.date).toBeDefined()
  })

  it('reports all errors when multiple fields are invalid', () => {
    const result = validateExpense({ description: '', amount: -1, category: 'Bad', date: 'bad' })
    expect(result.valid).toBe(false)
    expect(Object.keys(result.errors).length).toBeGreaterThan(1)
  })
})

describe('validateLimit', () => {
  it('accepts a positive number', () => {
    const result = validateLimit(100)
    expect(result.valid).toBe(true)
    expect(result.error).toBe('')
  })

  it('accepts a positive numeric string', () => {
    const result = validateLimit('250.50')
    expect(result.valid).toBe(true)
  })

  it('rejects 0', () => {
    const result = validateLimit(0)
    expect(result.valid).toBe(false)
    expect(result.error).toBeTruthy()
  })

  it('rejects negative number', () => {
    const result = validateLimit(-10)
    expect(result.valid).toBe(false)
    expect(result.error).toBeTruthy()
  })

  it('rejects non-numeric string', () => {
    const result = validateLimit('abc')
    expect(result.valid).toBe(false)
    expect(result.error).toBeTruthy()
  })

  it('rejects empty string', () => {
    const result = validateLimit('')
    expect(result.valid).toBe(false)
    expect(result.error).toBeTruthy()
  })
})
