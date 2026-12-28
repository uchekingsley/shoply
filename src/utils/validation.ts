/**
 * Shared validation and input-sanitization helpers for email, Nigerian phone numbers, and OTP codes.
 */

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function isValidNigerianPhone(value: string): boolean {
  const cleaned = value.replace(/[\s\-()]/g, '');
  return /^(\+?234|0)(70|80|81|90|91)\d{8}$/.test(cleaned);
}

export function isValidEmailOrNigerianPhone(value: string): boolean {
  const trimmed = value.trim();
  return isValidEmail(trimmed) || isValidNigerianPhone(trimmed);
}

export function sanitizePhoneInput(value: string): string {
  // Allow digits, spaces, hyphens, parentheses, and a single leading '+'
  const hasLeadingPlus = value.trimStart().startsWith('+');
  const body = value.replace(/[^\d\s\-()]/g, '');
  return hasLeadingPlus ? `+${body}` : body;
}

export function sanitizeOtpInput(value: string): string {
  return value.replace(/\D/g, '').slice(0, 6);
}

export function isValidOtp(value: string): boolean {
  return /^\d{6}$/.test(value.trim());
}
