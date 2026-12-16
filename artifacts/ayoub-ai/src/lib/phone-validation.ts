import { parsePhoneNumberFromString, type CountryCode } from 'libphonenumber-js';

export type ContactPhoneCountry = 'JO' | 'QA' | 'SA';

const arabicDigits: Record<string, string> = {
  '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4',
  '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9',
  '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4',
  '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9',
};

function normalizeDigits(value: string): string {
  return value.replace(/[٠-٩۰-۹]/g, (digit) => arabicDigits[digit] || digit);
}

/** Validate a national or international phone number against the selected country and return E.164. */
export function normalizeContactPhone(country: ContactPhoneCountry, value: string): string | null {
  const input = normalizeDigits(value).trim();
  if (!input || /(?:ext\.?|extension|x|#)\s*\d+$/i.test(input)) return null;
  const phone = parsePhoneNumberFromString(input, country as CountryCode);
  if (!phone || phone.country !== country || !phone.isValid()) return null;
  return phone.number;
}
