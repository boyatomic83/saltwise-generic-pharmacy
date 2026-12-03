/** Validation rules shared by the browser (instant feedback) and the server (enforcement). */

export const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_MAX_LENGTH = 128;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^[6-9]\d{9}$/;

export function validateEmail(email: string): string | null {
  const value = email.trim();
  if (!value) return "Enter your email address";
  if (value.length > 254 || !EMAIL_RE.test(value)) return "Enter a valid email address";
  return null;
}

export function validateName(name: string): string | null {
  const value = name.trim();
  if (value.length < 2) return "Enter your full name";
  if (value.length > 80) return "Name is too long";
  return null;
}

export function validatePassword(password: string): string | null {
  if (password.length < PASSWORD_MIN_LENGTH) return `Use at least ${PASSWORD_MIN_LENGTH} characters`;
  if (password.length > PASSWORD_MAX_LENGTH) return "Password is too long";
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return "Include at least one letter and one number";
  return null;
}

export function validatePhone(phone: string): string | null {
  return PHONE_RE.test(phone) ? null : "Enter a valid 10-digit mobile number";
}

export function validateAddress(address: string): string | null {
  const value = address.trim();
  if (value.length < 8) return "Enter your full delivery address";
  if (value.length > 300) return "Address is too long";
  return null;
}

/** Only allow same-site relative redirects ("/foo"), never "//evil.com" or absolute URLs. */
export function safeRedirectPath(value: unknown, fallback = "/"): string {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return fallback;
  }
  return value;
}
