export type FieldErrors<T extends string = string> = Partial<Record<T, string>>;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+\d][\d\s-]{6,14}$/;

export function validateRequiredText(
  value: string,
  label: string,
  minLength = 1,
  maxLength?: number
): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) {
    return `${label} is required`;
  }
  if (trimmed.length < minLength) {
    return `${label} must be at least ${minLength} characters`;
  }
  if (maxLength !== undefined && trimmed.length > maxLength) {
    return `${label} must be at most ${maxLength} characters`;
  }
  return undefined;
}

export function validateEmail(value: string, label = "Email"): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return `${label} is required`;
  if (!EMAIL_REGEX.test(trimmed)) return `Enter a valid ${label.toLowerCase()}`;
  return undefined;
}

export function validatePhone(value: string, label = "Phone number"): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return `${label} is required`;
  if (!PHONE_REGEX.test(trimmed)) {
    return `Enter a valid ${label.toLowerCase()} (7-15 digits)`;
  }
  return undefined;
}

export function validatePositiveNumber(
  value: number | string,
  label: string,
  { allowZero = false, integer = true, min, max }: { allowZero?: boolean; integer?: boolean; min?: number; max?: number } = {}
): string | undefined {
  if (value === "" || value === null || value === undefined) {
    return `${label} is required`;
  }
  const num = Number(value);
  if (!Number.isFinite(num)) {
    return `${label} must be a valid number`;
  }
  if (integer && !Number.isInteger(num)) {
    return `${label} must be a whole number`;
  }
  if (!allowZero && num <= 0) {
    return `${label} must be greater than 0`;
  }
  if (allowZero && num < 0) {
    return `${label} cannot be negative`;
  }
  if (min !== undefined && num < min) {
    return `${label} must be at least ${min}`;
  }
  if (max !== undefined && num > max) {
    return `${label} must be at most ${max}`;
  }
  return undefined;
}

export function toDateTimeLocalValue(date: Date): string {
  const offsetMs = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

export function hasErrors<T extends string>(errors: FieldErrors<T>): boolean {
  return Object.values(errors).some(Boolean);
}
