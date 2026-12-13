const KEY = 'shifrat-aldad-v1';
export const defaultSave = () => ({ name: '', done: [], letters: [], pos: null, zone: 'city', started: false, finished: false, muted: false });
export function loadSave() { try { const s = JSON.parse(localStorage.getItem(KEY)); return s ? { ...defaultSave(), ...s } : defaultSave(); } catch (e) { return defaultSave(); } }
export function writeSave(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { } }
export function clearSave() { try { localStorage.removeItem(KEY); } catch (e) { } }
