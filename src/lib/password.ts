// Same rules as the backend's `IsPassword`. The upper limit is in bytes (bcrypt).
// Built from strings: the compile target has no `\p` in regex literals.
const UPPERCASE = new RegExp('\\p{Lu}', 'u');
const SPECIAL = new RegExp('[^\\p{L}\\p{M}\\p{N}\\s]', 'u');

export function isValidPassword(value: string) {
  return (
    value.length >= 6 &&
    new TextEncoder().encode(value).length <= 72 &&
    UPPERCASE.test(value) &&
    SPECIAL.test(value)
  );
}
