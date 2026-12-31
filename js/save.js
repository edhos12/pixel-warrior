// Penyimpanan progres di browser pemain.
const SAVE_KEY = 'pixelWarriorSave';
const OLD_SAVE_KEY = 'pixelLegendsCEO';

export function loadSave() {
  try {
    return JSON.parse(localStorage.getItem(SAVE_KEY) || localStorage.getItem(OLD_SAVE_KEY) || '{}');
  } catch {
    return {};
  }
}

export function saveGame(data) {
  const text = JSON.stringify(data);
  localStorage.setItem(SAVE_KEY, text);
  localStorage.setItem(OLD_SAVE_KEY, text);
}
