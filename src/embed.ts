/**
 * Street and Text, layer test (owner, 23 Dec 2026): Third Place and Invisible Hand in Moorpark, shown inside
 * the site as they are. One game in one frame: Street is its day side, Text its Invisible Hand side. It runs
 * from the Third-Place-moorpark worktree's server, so this works on the owner's PC only; nothing of theirs
 * is copied into this repository (docs/MODES.md, "Layer test").
 */
import './embed.css';
import type { Mode } from './modes.ts';

const HOME = 'http://localhost:4238/';
const SIDES: Partial<Record<Mode, string>> = { street: 'Third Place', text: 'Invisible Hand' };

export function initEmbed(): { show(mode: Mode): void } {
  const box = document.createElement('section');
  box.id = 'embed'; box.hidden = true;
  const note = document.createElement('p');
  note.setAttribute('role', 'status');
  box.append(note);
  document.body.append(box);
  // Made on first use and kept, so switching modes does not restart the town.
  let frame: HTMLIFrameElement | null = null;
  let shown: Mode = 'learn';
  const tell = (): void => { if (SIDES[shown]) frame?.contentWindow?.postMessage({ side: shown }, HOME); };

  async function load(mode: Mode, title: string): Promise<void> {
    const local = ['localhost', '127.0.0.1'].includes(location.hostname);
    const up = local && await fetch(HOME, { mode: 'no-cors' }).then(() => true, () => false);
    if (shown !== mode) return;
    if (!up) {
      note.hidden = false;
      note.textContent = local
        ? `${title} is not running. Run start.ps1 in the Third-Place-moorpark folder, then press this mode again.`
        : `${title} is a local test for now and is not on the published site.`;
      return;
    }
    note.hidden = true;
    if (frame) tell();
    else {
      frame = document.createElement('iframe');
      frame.addEventListener('load', tell);
      frame.src = mode === 'text' ? `${HOME}?side=text` : HOME;
      box.append(frame);
    }
    frame.title = title;
    frame.hidden = false;
  }

  return {
    show(mode: Mode): void {
      shown = mode;
      const title = SIDES[mode];
      box.hidden = !title;
      if (!title) return;
      box.style.top = `${document.getElementById('topbar')!.offsetHeight}px`;
      note.hidden = true;
      if (frame) frame.hidden = true;
      void load(mode, title);
    },
  };
}
