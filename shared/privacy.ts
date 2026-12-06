import type { RedactionItem, RedactionResult } from './types.ts';

function trackCount(counts: Map<RedactionItem['type'], number>, type: RedactionItem['type']) {
  counts.set(type, (counts.get(type) ?? 0) + 1);
}

function luhnCheck(digits: string): boolean {
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let digit = Number(digits[i]);
    if (Number.isNaN(digit)) return false;
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

/**
 * Automatically detects and masks sensitive PII (card numbers, Aadhaar-like IDs,
 * SSN-like IDs, PAN numbers, OTPs, emails, phone numbers) before sending text to AI.
 */
export function redactSensitiveData(input: string): RedactionResult {
  if (!input) {
    return { redactedText: '', totalMasked: 0, items: [] };
  }

  const counts = new Map<RedactionItem['type'], number>();
  let text = input;

  // 1. Payment card numbers (13-19 digits, spaced or hyphenated)
  text = text.replace(/\b(?:\d[ -]*?){13,19}\b/g, (match) => {
    const digits = match.replace(/[^\d]/g, '');
    if (digits.length >= 13 && digits.length <= 19 && (luhnCheck(digits) || digits.length === 16)) {
      trackCount(counts, 'card');
      return `[CARD-REDACTED-${digits.slice(-4)}]`;
    }
    return match;
  });

  // 2. US SSN-like patterns (XXX-XX-XXXX)
  text = text.replace(/\b\d{3}-\d{2}-\d{4}\b/g, () => {
    trackCount(counts, 'ssn');
    return '[SSN-REDACTED]';
  });

  // 3. Aadhaar-like 12-digit numbers (XXXX XXXX XXXX or XXXX-XXXX-XXXX)
  text = text.replace(/\b[2-9]\d{3}[\s-]\d{4}[\s-]\d{4}\b/g, () => {
    trackCount(counts, 'aadhaar');
    return '[ID-12DIGIT-REDACTED]';
  });

  // 4. Indian PAN format (ABCDE1234F)
  text = text.replace(/\b[A-Z]{5}\d{4}[A-Z]\b/g, () => {
    trackCount(counts, 'pan');
    return '[PAN-REDACTED]';
  });

  // 5. OTP / verification codes near OTP/PIN/code keywords
  text = text.replace(
    /(\b(?:otp|one[- ]time[- ]password|verification code|security code|pin|passcode|mpin)\b[^0-9\n]{0,18})(\b\d{4,8}\b)/gi,
    (_full, prefix: string) => {
      trackCount(counts, 'otp');
      return `${prefix}[OTP-REDACTED]`;
    }
  );

  // 6. Email addresses (preserve domain so phishing domain analysis still works!)
  text = text.replace(
    /\b([a-zA-Z0-9._%+-]{1,64})@([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})\b/g,
    (_full, _local: string, domain: string) => {
      trackCount(counts, 'email');
      return `[EMAIL-USER]@${domain}`;
    }
  );

  // 7. Phone numbers (+91 / +1 / international / 10-digit Indian mobile numbers like +91 98765 43210)
  text = text.replace(
    /(?<!\w)(?:\+\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)[\s.-]?\d{3,5}[\s.-]?\d{3,5}|\d{5}[\s.-]\d{5}|\d{3,4}[\s.-]\d{3,4}[\s.-]\d{3,4}|\d{10,12})(?!\w)/g,
    (match) => {
      const digits = match.replace(/[^\d]/g, '');
      if (digits.length < 10 || digits.length > 13) return match;
      if (/^\d{4}-\d{2}-\d{2}$/.test(match.trim())) return match;
      trackCount(counts, 'phone');
      return '[PHONE-REDACTED]';
    }
  );

  const items: RedactionItem[] = Array.from(counts.entries()).map(([type, count]) => ({
    type,
    count,
  }));
  const totalMasked = items.reduce((acc, item) => acc + item.count, 0);

  return {
    redactedText: text,
    totalMasked,
    items,
  };
}
