/** Splits `digits` into groups of the given sizes, and drops what does not fit. */
function group(digits: string, sizes: number[]) {
  const parts: string[] = [];
  let start = 0;
  for (const size of sizes) {
    if (start >= digits.length) break;
    parts.push(digits.slice(start, start + size));
    start += size;
  }
  return parts.join(' ');
}

/**
 * Spaces a Vietnamese phone number while it is typed:
 * `0912 345 678`, `024 3734 5549`, `0203 382 5111`, `1900 123 456`, `+84 912 345 678`.
 * Numbers of other countries keep their digits unspaced.
 */
export function formatPhoneNumber(value: string) {
  const digits = value.replace(/\D/g, '');

  if (value.trimStart().startsWith('+')) {
    if (!digits.startsWith('84')) return `+${digits.slice(0, 15)}`;

    const national = digits.slice(2);
    // Hanoi and Ho Chi Minh City have a shorter area code than the other provinces.
    const sizes = /^2[48]/.test(national)
      ? [2, 4, 4]
      : national.startsWith('2')
        ? [3, 3, 4]
        : [3, 3, 3];
    return national ? `+84 ${group(national, sizes)}` : '+84';
  }

  if (/^02[48]/.test(digits)) return group(digits, [3, 4, 4]);
  if (digits.startsWith('02')) return group(digits, [4, 3, 4]);
  if (digits.startsWith('0') || digits.startsWith('1')) return group(digits, [4, 3, 3]);
  return digits.slice(0, 15);
}

/** How many characters of `text` survive formatting. */
function countKept(text: string) {
  return text.replace(/[^\d+]/g, '').length;
}

/**
 * Formats the text of a phone input in place and returns it. The caret stays after the same
 * digit, so editing in the middle of a number does not jump to its end.
 */
export function formatPhoneInput(input: HTMLInputElement) {
  const { value, selectionStart } = input;
  const formatted = formatPhoneNumber(value);
  if (formatted === value) return value;

  let remaining = countKept(value.slice(0, selectionStart ?? value.length));
  let caret = 0;
  while (caret < formatted.length && remaining > 0) {
    if (formatted[caret] !== ' ') remaining -= 1;
    caret += 1;
  }

  input.value = formatted;
  input.setSelectionRange(caret, caret);
  return formatted;
}
