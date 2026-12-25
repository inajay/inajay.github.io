// Theme toggle, mobile menu, the Cards / List switch and the pause button for the home page breathing circle.
const root = document.documentElement;
root.classList.add('js');

const themeBtn = document.getElementById('theme-toggle');
const labelTheme = () => { themeBtn.textContent = root.dataset.theme === 'dark' ? 'Light mode' : 'Dark mode'; };
labelTheme();
themeBtn.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('theme', root.dataset.theme); } catch {}
  labelTheme();
});

const menuBtn = document.getElementById('menu-toggle');
const nav = document.getElementById('site-nav');
const setMenu = open => { nav.classList.toggle('open', open); menuBtn.setAttribute('aria-expanded', String(open)); };
menuBtn.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menuBtn.focus(); }
});

const breathBtn = document.getElementById('breath-toggle');
breathBtn?.addEventListener('click', () => {
  const paused = document.querySelector('.breath').classList.toggle('paused');
  breathBtn.textContent = paused ? 'Resume circle' : 'Pause circle';
});

const viewBtns = document.querySelectorAll('[data-set-view]');
const labelView = () => viewBtns.forEach(b =>
  b.setAttribute('aria-pressed', String(b.dataset.setView === (root.dataset.view || 'cards'))));
labelView();
viewBtns.forEach(b => b.addEventListener('click', () => {
  root.dataset.view = b.dataset.setView;
  try { localStorage.setItem('view', b.dataset.setView); } catch {}
  labelView();
}));
