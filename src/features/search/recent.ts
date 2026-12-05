// The latest searches of this browser. Storage can be unavailable: then nothing is remembered.
const KEY = 'vsta-recent-searches';
const MAX = 5;

export function readRecentSearches(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(value)
      ? value.filter((item) => typeof item === 'string').slice(0, MAX)
      : [];
  } catch {
    return [];
  }
}

export function rememberSearch(search: string) {
  const others = readRecentSearches().filter((item) => item !== search);
  try {
    localStorage.setItem(KEY, JSON.stringify([search, ...others].slice(0, MAX)));
  } catch {
    // Private browsing or a full storage.
  }
}
