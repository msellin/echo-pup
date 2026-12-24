// The list of the Way home caves with their stars; any opened cave can be flown from here. Looks are in index.html (#wh).
import { t } from './i18n';
import { ICON } from './icons';
import { CAVES } from './wayhome-caves';
import { caveLog, currentCave, homeTargets, opened, starTotal } from './wayhome';

export function setupCaveList(play: (n: number, e: MouseEvent) => void) {
  const root = document.getElementById('wh') as HTMLDivElement;
  const x = root.querySelector('.x') as HTMLButtonElement;
  const grid = root.querySelector('.grid') as HTMLDivElement;
  x.innerHTML = ICON.close;
  x.setAttribute('aria-label', t('Close'));
  const isOpen = () => root.classList.contains('open');
  const close = () => root.classList.remove('open');
  function open() {
    root.querySelector('h2')!.textContent = t('Way home');
    root.querySelector('.sum')!.textContent = t('{s} of {t} stars', { s: starTotal(), t: CAVES.length * 3 });
    const dark: number[] = [];
    grid.innerHTML = '';
    CAVES.forEach((c, i) => {
      const n = i + 1;
      const log = caveLog(n);
      const isDark = log.skipped && !log.out;
      if (isDark) dark.push(n);
      const b = document.createElement('button');
      b.type = 'button';
      b.disabled = !opened(n);
      b.className = isDark ? 'dark' : log.out ? 'out' : opened(n) ? 'now' : '';
      const crown = log.out && log.score >= homeTargets(c)[3];
      const stars = [0, 1, 2].map((k) => `<i class="${k < log.stars ? 'on' : ''}">${ICON.star}</i>`).join('');
      b.innerHTML = `<b>${n}</b><span>${b.disabled ? ICON.lock : isDark ? t('skipped') : stars}</span>${crown ? ICON.crown : ''}`;
      b.setAttribute('aria-label', b.disabled ? t('Cave {n}: locked', { n }) : isDark ? t('Cave {n}: skipped', { n }) : t('Cave {n}: {s} of 3 stars', { n, s: log.stars }));
      b.addEventListener('click', (e) => {
        close();
        play(n, e);
      });
      grid.appendChild(b);
    });
    root.querySelector('.note')!.textContent = dark.length ? t('You skipped cave {n}. Finish it to get home.', { n: dark[0] }) : '';
    root.classList.add('open');
    // Opened at the player's cave, in the middle of what fits.
    const at = grid.children[currentCave() - 1] as HTMLElement;
    grid.scrollTop = at.offsetTop - (grid.clientHeight - at.offsetHeight) / 2;
    x.focus({ preventScroll: true });
  }
  root.addEventListener('pointerdown', (e) => e.stopPropagation());
  root.addEventListener('click', (e) => (e.target === root || (e.target as Element).closest('.x')) && close());
  addEventListener(
    'keydown',
    (e) => {
      if (!isOpen()) return;
      e.stopPropagation(); // the game never sees keys while this is open
      if (e.key === 'Escape') close();
    },
    true,
  );
  return { isOpen, open };
}
