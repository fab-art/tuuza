import { describe, expect, it } from 'vitest'
import { normalizeOtp, validateEmailOtp } from './email-otp'

describe('email confirmation OTP', () => {
  it('normalizes whitespace around a code', () => {
    expect(normalizeOtp(' 123456 ')).toBe('123456')
  })

  it('accepts exactly six numeric digits', () => {
    expect(validateEmailOtp('123456')).toBeNull()
  })

  it('rejects incomplete, non-numeric and overlong codes', () => {
    expect(validateEmailOtp('12345')).toMatch(/six-digit/)
    expect(validateEmailOtp('12a456')).toMatch(/six-digit/)
    expect(validateEmailOtp('1234567')).toMatch(/six-digit/)
  })
})
