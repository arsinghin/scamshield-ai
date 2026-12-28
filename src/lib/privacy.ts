import type { RedactionItem, RedactionResult } from '../types/index.js';

function incrementCount(
  counts: Map<RedactionItem['type'], number>,
  type: RedactionItem['type']
): void {
  counts.set(type, (counts.get(type) ?? 0) + 1);
}

/** Validates payment card digit sequences using the Luhn checksum to avoid masking normal numbers. */
function passesLuhnCheck(digits: string): boolean {
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let doubleDigit = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    const ch = digits[i];
    if (ch === undefined) return false;
    let digit = Number(ch);
    if (Number.isNaN(digit)) return false;
    if (doubleDigit) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    doubleDigit = !doubleDigit;
  }
  return sum % 10 === 0;
}

/**
 * Strips non-printable control characters (preserving tabs and newlines) so
 * server prompts and local rule matching never process malformed control bytes.
 */
export function sanitizeUserText(input: string): string {
  // eslint-disable-next-line no-control-regex
  return input.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
}

/**
 * Detects and masks personally identifiable information (card numbers, SSNs,
 * Aadhaar-like 12-digit numbers, PANs, OTPs, email local-parts, and phone numbers)
 * before content is transmitted to the server. Email domains remain intact so
 * domain-spoofing heuristics remain effective.
 */
export function redactSensitiveData(input: string): RedactionResult {
  if (!input) {
    return { redactedText: '', totalMasked: 0, items: [] };
  }

  const counts = new Map<RedactionItem['type'], number>();
  let text = input;

  text = text.replace(/\b\d(?:[ -]?\d){12,18}\b/g, (match) => {
    const digits = match.replace(/[^\d]/g, '');
    if (digits.length >= 13 && digits.length <= 19 && (passesLuhnCheck(digits) || digits.length === 16)) {
      incrementCount(counts, 'card');
      return `[CARD-REDACTED-${digits.slice(-4)}]`;
    }
    return match;
  });

  text = text.replace(/\b\d{3}-\d{2}-\d{4}\b/g, () => {
    incrementCount(counts, 'ssn');
    return '[SSN-REDACTED]';
  });

  text = text.replace(/\b[2-9]\d{3}[\s-]\d{4}[\s-]\d{4}\b/g, () => {
    incrementCount(counts, 'aadhaar');
    return '[ID-12DIGIT-REDACTED]';
  });

  text = text.replace(/\b[A-Z]{5}\d{4}[A-Z]\b/g, () => {
    incrementCount(counts, 'pan');
    return '[PAN-REDACTED]';
  });

  text = text.replace(
    /(\b(?:otp|one[- ]time[- ]password|verification code|security code|pin|passcode|mpin)\b(?:\s+is|\s*[:=-])?[^0-9]{0,20})(\b\d{4,8}\b)/gi,
    (_full, prefix: string) => {
      incrementCount(counts, 'otp');
      return `${prefix}[OTP-REDACTED]`;
    }
  );

  text = text.replace(
    /\b([a-zA-Z0-9._%+-]{1,64})@([a-zA-Z0-9](?:[a-zA-Z0-9.-]{0,251}[a-zA-Z0-9])?)\b/g,
    (full, _local: string, rawDomain: string) => {
      const domain = rawDomain.toLowerCase();
      if (domain.length > 253 || domain.includes('..')) return full;
      const labels = domain.split('.');
      if (labels.length < 2) return full;
      const tld = labels[labels.length - 1] ?? '';
      if (!/^[a-z]{2,63}$/.test(tld)) return full;
      const allValid = labels.every(
        (label) => label.length >= 1 && label.length <= 63 && /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(label)
      );
      if (!allValid) return full;
      incrementCount(counts, 'email');
      return `[EMAIL-USER]@${domain}`;
    }
  );

  text = text.replace(
    /(?<!\w)(?:\+\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)[\s.-]?\d{3,5}[\s.-]?\d{3,5}|\d{5}[\s.-]\d{5}|\d{3,4}[\s.-]\d{3,4}[\s.-]\d{3,4}|\d{10,12})(?!\w)/g,
    (match) => {
      const digits = match.replace(/[^\d]/g, '');
      if (digits.length < 10 || digits.length > 13) return match;
      if (/^\d{4}-\d{2}-\d{2}$/.test(match.trim())) return match;
      incrementCount(counts, 'phone');
      return '[PHONE-REDACTED]';
    }
  );

  const items: RedactionItem[] = Array.from(counts.entries()).map(([type, count]) => ({
    type,
    count,
  }));
  const totalMasked = items.reduce((acc, item) => acc + item.count, 0);

  return { redactedText: text, totalMasked, items };
}
