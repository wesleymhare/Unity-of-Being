import { parseYearInput } from './history-eras';

export function initYearEntry(getYear: () => number, go: (year: number) => void, min: number, max: number): { sync: (year: number) => void } {
  const field = document.getElementById('year-entry') as HTMLInputElement;
  const yellow = document.getElementById('year-label') as HTMLButtonElement;
  const editor = document.getElementById('year-label-edit') as HTMLInputElement;
  function closeEditor(): void { editor.hidden = true; yellow.hidden = false; }
  function commit(input: HTMLInputElement): boolean {
    const year = parseYearInput(input.value, min, max);
    if (year === null) {
      input.setCustomValidity(`Enter a year from ${Math.abs(min)} BCE to ${max} CE, such as 150, -500 or 500 BCE. There is no year zero.`);
      return false;
    }
    input.setCustomValidity(''); input.value = String(year); go(year);
    if (input === editor) closeEditor();
    return true;
  }
  for (const input of [field, editor]) {
    input.addEventListener('input', () => input.setCustomValidity(''));
    input.addEventListener('focus', () => input.select());
    input.addEventListener('blur', () => { if (input.value.trim()) commit(input); else { input.value = String(getYear()); if (input === editor) closeEditor(); } });
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') { event.preventDefault(); if (commit(input)) input.blur(); else input.reportValidity(); }
      if (event.key === 'Escape') { event.preventDefault(); input.setCustomValidity(''); input.value = String(getYear()); if (input === editor) { closeEditor(); yellow.focus(); } else input.blur(); }
    });
  }
  yellow.addEventListener('click', () => { editor.value = String(getYear()); yellow.hidden = true; editor.hidden = false; editor.focus(); editor.select(); });
  function sync(year: number): void {
    for (const input of [field, editor]) if (document.activeElement !== input) { input.value = String(year); input.setCustomValidity(''); }
  }
  sync(getYear());
  return { sync };
}
