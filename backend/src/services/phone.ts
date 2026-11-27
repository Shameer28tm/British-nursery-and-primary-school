export interface PhoneValidationResult {
  valid: boolean;
  normalized: string;
  error?: string;
}

/**
 * Normalizes and validates Indian mobile numbers (10 digits starting with 6-9,
 * optionally prefixed with +91, 91, or 0) as well as international E.164 numbers
 * (+ followed by 8-15 digits).
 */
export function normalizeAndValidatePhone(rawPhone: string): PhoneValidationResult {
  const cleaned = rawPhone.replace(/[\s\-().]/g, '').trim();

  if (!cleaned) {
    return { valid: false, normalized: '', error: 'Phone number is required.' };
  }

  // Indian 10-digit mobile
  if (/^[6-9]\d{9}$/.test(cleaned)) {
    return { valid: true, normalized: `+91${cleaned}` };
  }

  // Indian 0-prefixed 11-digit mobile
  if (/^0[6-9]\d{9}$/.test(cleaned)) {
    return { valid: true, normalized: `+91${cleaned.slice(1)}` };
  }

  // Indian 91-prefixed 12-digit mobile
  if (/^91[6-9]\d{9}$/.test(cleaned)) {
    return { valid: true, normalized: `+${cleaned}` };
  }

  // +91 Indian mobile
  if (/^\+91[6-9]\d{9}$/.test(cleaned)) {
    return { valid: true, normalized: cleaned };
  }

  // International E.164 (non-India): + followed by country code 1-9 and 7 to 14 digits
  if (/^\+[1-9]\d{7,14}$/.test(cleaned) && !cleaned.startsWith('+91')) {
    return { valid: true, normalized: cleaned };
  }

  return {
    valid: false,
    normalized: cleaned,
    error:
      'Enter a valid 10-digit Indian mobile number (starting with 6-9) or an international number with country code (e.g. +919876543210).',
  };
}
