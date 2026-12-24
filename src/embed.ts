/**
 * Street and Text, layer test (owner, 23 Dec 2026): Third Place and Invisible Hand shown inside the site as
 * they are. They run from the Third-Place repository's own server, so this works on the owner's PC only;
 * nothing of theirs is copied into this repository (docs/MODES.md, "Layer test").
 */
import './embed.css';
import type { Mode } from './modes.ts';

const HOME = 'http://localhost:4228/';
const PAGES: Partial<Record<Mode, { path: string; title: string }>> = {
  street: { path: '', title: 'Third Place' },
  text: { path: 'burner/index.html', title: 'Invisible Hand' },
};

export function initEmbed(): { show(mode: Mode): void } {
  const box = document.createElement('section');
  box.id = 'embed'; box.hidden = true;
  const note = document.createElement('p');
  note.setAttribute('role', 'status');
  box.append(note);
  document.body.append(box);
  // One frame per mode, made on first use and kept, so switching modes does not restart either game.
  const frames = new Map<Mode, HTMLIFrameElement>();
  let shown: Mode = 'learn';

  async function load(mode: Mode, path: string, title: string): Promise<void> {
    const local = ['localhost', '127.0.0.1'].includes(location.hostname);
    const up = local && await fetch(HOME, { mode: 'no-cors' }).then(() => true, () => false);
    if (shown !== mode) return;
    if (!up) {
      note.hidden = false;
      note.textContent = local
        ? `${title} is not running. In the Third-Place folder run: node server.cjs, then press this mode again.`
        : `${title} is a local test for now and is not on the published site.`;
      return;
    }
    note.hidden = true;
    let frame = frames.get(mode);
    if (!frame) {
      frame = document.createElement('iframe');
      frame.title = title; frame.src = HOME + path;
      frames.set(mode, frame); box.append(frame);
    }
    for (const [its, other] of frames) other.hidden = its !== mode;
  }

  return {
    show(mode: Mode): void {
      shown = mode;
      const page = PAGES[mode];
      box.hidden = !page;
      if (!page) return;
      box.style.top = `${document.getElementById('topbar')!.offsetHeight}px`;
      note.hidden = true;
      for (const frame of frames.values()) frame.hidden = true;
      void load(mode, page.path, page.title);
    },
  };
}
