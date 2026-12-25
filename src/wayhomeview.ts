// The list of the Way home caves with their stars; any opened cave can be flown from here. Looks are in index.html (#wh).
import { t } from './i18n';
import { ICON } from './icons';
import { CAVES } from './wayhome-caves';
import { caveLog, currentCave, homeTargets, opened, starTotal, started } from './wayhome';
import { dareIn, loadWay, nameOf, newsLine, newsSeen, others, setOnWay, wayOn } from './way';
import { getName } from './net';

export function setupCaveList(play: (n: number, e: MouseEvent) => void, askName: (then: () => void) => void) {
  const root = document.getElementById('wh') as HTMLDivElement;
  const x = root.querySelector('.x') as HTMLButtonElement;
  const grid = root.querySelector('.grid') as HTMLDivElement;
  const news = root.querySelector('.news') as HTMLButtonElement;
  const crowd = root.querySelector('.crowd') as HTMLDivElement;
  const nameBtn = root.querySelector('.name') as HTMLButtonElement;
  let newsCave = 0;
  x.innerHTML = ICON.close;
  x.setAttribute('aria-label', t('Close'));
  const isOpen = () => root.classList.contains('open');
  const close = () => root.classList.remove('open');
  /** The others: who is furthest, small bats on the caves and their names. Filled when the server answers. */
  function showOthers() {
    const way = others();
    const bats = way?.bats ?? [];
    const far = way?.far;
    const mine = currentCave();
    const farEl = root.querySelector('.far') as HTMLElement;
    farEl.textContent = !far || (far.me && !bats.length) ? '' : far.me ? t('You are the furthest of all!') : t(far.home ? 'Furthest so far: {name}, home!' : 'Furthest so far: {name}, cave {n}', { name: nameOf(far.name), n: far.cave });
    Array.from(grid.children).forEach((b, i) => {
      const here = bats.filter((x) => x.cave === i + 1).length;
      const me = i + 1 === mine && !!bats.length;
      let row = b.querySelector('em');
      if (!row && (here || me)) b.append((row = document.createElement('em')));
      if (row) row.innerHTML = (me ? `<i class="me">${ICON.bat}</i>` : '') + bats.filter((x) => x.cave === i + 1).map((x) => `<i class="${x.friend ? 'fr' : ''}">${ICON.bat}</i>`).join('');
    });
    crowd.hidden = !bats.length;
    crowd.innerHTML = '';
    if (bats.length) {
      let was: boolean | null = null;
      for (const x of [...bats].sort((a, b) => Number(b.friend) - Number(a.friend))) {
        if (was && !x.friend) crowd.append(document.createElement('hr'));
        if (x.friend !== was) crowd.append(Object.assign(document.createElement('b'), { textContent: t(x.friend ? 'Friends' : 'Near you') }));
        was = x.friend;
        const chip = document.createElement('span');
        chip.className = x.friend ? 'friend' : '';
        chip.textContent = t('{name}: cave {n}', { name: nameOf(x.name), n: x.cave });
        crowd.append(chip);
      }
    }
    nameBtn.hidden = !wayOn || !!getName() || !started();
  }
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
      b.disabled = !opened(n) && !dareIn(n); // a friend's challenge can be flown early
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
    news.textContent = newsLine();
    news.hidden = !news.textContent;
    const n = others()?.news;
    newsCave = n?.kind === 'beat' ? n.cave : currentCave(); // somebody got ahead: my next cave
    nameBtn.textContent = t('Name your bat');
    showOthers();
    newsSeen();
    void loadWay();
    // Opened at the player's cave, in the middle of what fits.
    const at = grid.children[currentCave() - 1] as HTMLElement;
    grid.scrollTop = at.offsetTop - (grid.clientHeight - at.offsetHeight) / 2;
    x.focus({ preventScroll: true });
  }
  setOnWay(() => isOpen() && showOthers());
  news.addEventListener('click', (e) => {
    if (!newsCave || !opened(newsCave)) return;
    close();
    play(newsCave, e);
  });
  nameBtn.addEventListener('click', () => {
    close();
    askName(open);
  });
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
