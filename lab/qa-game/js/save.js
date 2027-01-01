// Browser storage for the bug collection, plus export and import.
const SAVE_KEY = 'something-weird-save-v1';
const ONBOARD_KEY = 'something-weird-onboarding-v1';
const MAX_IMPORT = 100000;

// Parse a save file. Anything unknown rejects the whole file.
export function parseSave(text, validIds) {
  if (typeof text !== 'string' || text.length > MAX_IMPORT) throw new Error('too large');
  const data = JSON.parse(text);
  if (!data || data.version !== 1 || !Array.isArray(data.found)) throw new Error('unsupported');
  if (!data.found.every((id) => typeof id === 'string' && validIds.has(id))) throw new Error('unknown id');
  return [...new Set(data.found)];
}

export const serialize = (found) => JSON.stringify({ version: 1, found: [...found].sort() });

export function openSave(validIds, storage) {
  const save = { found: new Set(), onboarded: false, failed: false };
  try {
    save.onboarded = storage().getItem(ONBOARD_KEY) === 'done';
    const text = storage().getItem(SAVE_KEY);
    if (text) save.found = new Set(parseSave(text, validIds));
  } catch { save.failed = true; }

  const write = (key, value) => {
    try { storage().setItem(key, value); save.failed = false; } catch { save.failed = true; }
  };
  save.add = (ids) => {
    const fresh = ids.filter((id) => !save.found.has(id));
    fresh.forEach((id) => save.found.add(id));
    if (fresh.length) write(SAVE_KEY, serialize(save.found));
    return fresh;
  };
  save.finishOnboarding = () => { save.onboarded = true; write(ONBOARD_KEY, 'done'); };
  return save;
}
