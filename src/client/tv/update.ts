import type { TvState } from '../../shared/protocol.ts';
import { h } from '../lib/dom.ts';

const STEPS: Record<string, string> = {
  starting: 'Starting the update...',
  downloading: 'Downloading...',
  installing: 'Installing...',
  restarting: 'Restarting...',
};

/** The lobby's corner: the installed version, and a button when there's a newer one. */
export function updatePanel(install: () => void) {
  const title = h('b');
  const button = h('button', { onclick: install });
  const panel = h('div.update', {}, title, button);
  const version = h('div.version');
  const root = h('div.update-corner', {}, panel, version);
  return {
    root,
    render(state: TvState) {
      const { update } = state;
      root.classList.toggle('show', state.game === 'lobby');
      version.textContent = state.version === 'dev' ? '' : `Version ${state.version}`;
      panel.classList.toggle('show', Boolean(update));
      if (!update) return;
      const working = update.state === 'working';
      panel.classList.toggle('working', working);
      title.textContent = working
        ? STEPS[update.step ?? ''] ?? 'Updating...'
        : update.state === 'failed'
          ? `Version ${update.version} didn't install`
          : `Version ${update.version} is out`;
      button.textContent = update.state === 'failed' ? 'Try again' : 'Update now';
    },
  };
}
