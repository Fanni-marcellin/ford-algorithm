// localStorage sécurisé : ne lève jamais d'exception (navigation privée, quota, stockage bloqué…).
export function loadJSON(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}
export function saveJSON(key, value) {
  try { window.localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
}
export function loadString(key, fallback) {
  try { return window.localStorage.getItem(key) ?? fallback; } catch { return fallback; }
}
export function saveString(key, value) {
  try { window.localStorage.setItem(key, value); } catch { /* ignoré */ }
}
