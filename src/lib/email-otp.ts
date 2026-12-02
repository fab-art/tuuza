export function normalizeOtp(value: string): string {
  return value.trim().replace(/\s+/g, '')
}

export function validateEmailOtp(value: string): string | null {
  return /^\d{6}$/.test(normalizeOtp(value))
    ? null
    : 'Enter the six-digit code from your email.'
}
