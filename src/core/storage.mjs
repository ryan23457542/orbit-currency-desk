const browserStorage = () => globalThis.localStorage;

export function readStoredValue(key, storage = browserStorage) {
  return storage().getItem(key);
}

export function writeStoredValue(key, value, storage = browserStorage) {
  storage().setItem(key, value);
}

export function readStoredJson(key, fallback, storage = browserStorage) {
  const raw = readStoredValue(key, storage);
  return raw === null || raw === "" ? fallback : JSON.parse(raw);
}

export function writeStoredJson(key, value, storage = browserStorage) {
  writeStoredValue(key, JSON.stringify(value), storage);
}
