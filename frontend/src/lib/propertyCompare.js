const STORAGE_KEY = 'estatehub-compare';
const COMPARE_LIMIT = 3;

export function getComparedPropertyIds() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(stored) ? stored.filter(id => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function toggleComparedProperty(id) {
  const current = getComparedPropertyIds();
  if (current.includes(id)) {
    const next = current.filter(currentId => currentId !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event('estatehub:compare-updated'));
    return next;
  }
  if (current.length >= COMPARE_LIMIT) throw new Error(`Compare up to ${COMPARE_LIMIT} properties at a time.`);
  const next = [...current, id];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event('estatehub:compare-updated'));
  return next;
}

export function clearComparedProperties() {
  localStorage.removeItem(STORAGE_KEY);
  window.dispatchEvent(new Event('estatehub:compare-updated'));
}
