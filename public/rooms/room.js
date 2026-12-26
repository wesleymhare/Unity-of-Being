/* Keeps what is made in a room (src/rooms.ts) in this browser, apart for each world: the pages here hand over their state
   through window.claude.hot, and this file answers in its place. */
(() => {
  const at = new URLSearchParams(location.search), key = `uob-room-${location.pathname.split('/').slice(-2)[0]}-${at.get('world') || 'first'}`;
  let data, shot;
  try { data = JSON.parse(localStorage.getItem(key) || 'null') || undefined; } catch { /* Start fresh. */ }
  const save = () => { if (!shot) return; try { localStorage.setItem(key, JSON.stringify(shot())); } catch { /* Full or blocked: it lasts until the page is left. */ } };
  window.claude = { hot: { data, snapshot: (f) => { shot = f; }, ready: (f) => f(data) } };
  let soon = 0;
  for (const kind of ['click', 'change', 'pointerup', 'keyup']) addEventListener(kind, () => { clearTimeout(soon); soon = setTimeout(save, 500); });
  addEventListener('pagehide', save);
  document.documentElement.classList.add('room');
})();
