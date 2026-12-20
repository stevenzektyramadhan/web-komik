// Setup global untuk unit test (Vitest + Testing Library).
// Import matcher tambahan (toHaveClass, toBeInTheDocument, dll).
import '@testing-library/jest-dom/vitest';

// Fallback in-memory localStorage untuk Node 25 yang mematikan webstorage
// eksperimental tanpa --localstorage-file.
if (typeof window !== 'undefined' && typeof window.localStorage?.clear !== 'function') {
  const store = new Map();
  const memoryStorage = {
    get length() {
      return store.size;
    },
    key(index) {
      return Array.from(store.keys())[index] ?? null;
    },
    getItem(key) {
      const k = String(key);
      return store.has(k) ? store.get(k) : null;
    },
    setItem(key, value) {
      store.set(String(key), String(value));
    },
    removeItem(key) {
      store.delete(String(key));
    },
    clear() {
      store.clear();
    },
  };
  Object.defineProperty(window, 'localStorage', {
    value: memoryStorage,
    configurable: true,
  });
}
