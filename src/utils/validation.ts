export function normalizeMobile(input: string): string {
  const digits = input.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  return digits;
}

export function validateName(name: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) return 'Full name is required.';
  if (trimmed.length < 2) return 'Please enter at least 2 characters.';
  if (trimmed.length > 60) return 'Name must be 60 characters or fewer.';
  return null;
}

export function validateMobile(mobile: string): string | null {
  const cleaned = normalizeMobile(mobile);
  if (!cleaned) return 'Mobile number is required.';
  if (!/^\d{10}$/.test(cleaned)) return 'Enter a valid 10-digit mobile number.';
  return null;
}

export function validateEmail(email: string, required = false): string | null {
  const trimmed = email.trim();
  if (!trimmed) return required ? 'Email address is required.' : null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return 'Enter a valid email address.';
  }
  return null;
}

export function validatePassword(password: string, isRegistration = false): string | null {
  if (!password) return 'Password is required.';
  if (isRegistration && password.length < 6) {
    return 'Password must be at least 6 characters.';
  }
  return null;
}

export function validateAddress(address: string): string | null {
  const trimmed = address.trim();
  if (!trimmed) return 'Doorstep service address is required.';
  if (trimmed.length < 10) {
    return 'Please include flat/house no., street, and landmark (min 10 chars).';
  }
  return null;
}

export function validatePrice(value: string, label: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return `${label} price is required.`;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return `${label} price must be a positive amount.`;
  }
  if (parsed > 50000) {
    return `${label} price looks too high.`;
  }
  return null;
}

export function validateDuration(value: string): string | null {
  const parsed = Number(value.trim());
  if (!Number.isInteger(parsed) || parsed < 5 || parsed > 360) {
    return 'Duration must be a whole number between 5 and 360 minutes.';
  }
  return null;
}
