// "?" on the title: how to play in three pictures, big and plain enough for any age (owner 2026-12-22, after his mom
// asked whether she has to press the lines). Markup and pictures are in index.html (#hp).
import { t } from './i18n';
import { ICON } from './icons';
import { escapeRule } from './escape';
import { todayUTC } from './stats';

export function setupHelp() {
  const btn = document.getElementById('help') as HTMLButtonElement;
  const root = document.getElementById('hp') as HTMLDivElement;
  const ok = root.querySelector('.ok') as HTMLButtonElement;
  const x = root.querySelector('.x') as HTMLButtonElement;
  x.innerHTML = ICON.close;
  btn.setAttribute('aria-label', t('How to play'));
  (btn.querySelector('.short') as HTMLElement).textContent = t('Help');
  (btn.querySelector('.long') as HTMLElement).textContent = t('How to play');
  // A cave with a way out: the goal goes first.
  if (escapeRule('daily', todayUTC())) (root.querySelector('.goal') as HTMLElement).textContent = t('Get out at 500 m.') + ' ';
  const isOpen = () => root.classList.contains('open');
  const close = () => {
    root.classList.remove('open');
    btn.focus({ preventScroll: true });
    btn.blur();
  };
  btn.addEventListener('pointerdown', (e) => e.stopPropagation());
  btn.addEventListener('click', () => {
    root.classList.add('open');
    ok.focus({ preventScroll: true });
  });
  root.addEventListener('pointerdown', (e) => e.stopPropagation());
  root.addEventListener('click', (e) => (e.target === root || (e.target as Element).closest('.ok, .x')) && close());
  addEventListener(
    'keydown',
    (e) => {
      if (!isOpen()) return;
      e.stopPropagation(); // the game never sees keys while this is open
      if (e.key === 'Escape') close();
    },
    true,
  );
  return { isOpen, btn };
}
