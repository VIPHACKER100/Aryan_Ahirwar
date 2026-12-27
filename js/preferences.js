// Preferences are optional when storage is restricted or full.
export function readPreference(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function savePreference(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // The active controller still keeps the preference for this session.
  }
}
