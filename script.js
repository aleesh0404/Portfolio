'use strict';

const menu = document.querySelector('#menu');
const toggle = document.querySelector('#toggle');

function setMenu(open) {
  menu.classList.toggle('open', open);
  toggle.setAttribute('aria-expanded', String(open));
}

toggle.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
document.addEventListener('click', event => {
  if (!toggle.contains(event.target)) setMenu(false);
});
document.addEventListener('focusin', event => {
  if (!event.target.closest('.site-header')) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.classList.contains('open')) {
    setMenu(false);
    toggle.focus();
  }
});
matchMedia('(min-width: 901px)').addEventListener('change', () => setMenu(false));

const links = Array.from(menu.querySelectorAll('a'));
const sections = links.map(link => document.querySelector(link.hash));
function updateLocation() {
  const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
  const index = atBottom ? sections.length - 1 : sections.findLastIndex(section =>
    section.getBoundingClientRect().top <= window.innerHeight * 0.33);
  links.forEach((link, i) => {
    if (i === index) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', updateLocation, { passive: true });
window.addEventListener('resize', updateLocation);
updateLocation();

const email = document.querySelector('#email');
const statusText = document.querySelector('#copied');
let copyTimer;
document.querySelector('#copy').addEventListener('click', async () => {
  clearTimeout(copyTimer);
  try {
    await navigator.clipboard.writeText(email.textContent);
    statusText.textContent = 'Email copied';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(email);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    statusText.textContent = 'Email selected. Copy to save it.';
  }
  copyTimer = setTimeout(() => { statusText.textContent = ''; }, 2500);
});

const time = document.querySelector('#clock');
const localTime = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kathmandu', hour: '2-digit', minute: '2-digit',
});
function updateTime() {
  time.textContent = localTime.format(new Date()) + ' NPT';
}
updateTime();
setInterval(updateTime, 15000);

// Keep the ordinary PDF links usable if JavaScript is unavailable.
const gallery = document.querySelector('#certificates');
const filters = gallery.querySelector('.filters');
const cards = Array.from(gallery.querySelectorAll('.certificate'));
const preview = document.querySelector('#cert-preview');
filters.hidden = false;
filters.addEventListener('click', event => {
  const chosen = event.target.closest('button');
  if (!chosen) return;
  for (const button of filters.children) {
    button.setAttribute('aria-pressed', String(button === chosen));
  }
  for (const card of cards) {
    card.hidden = chosen.textContent !== 'All' && card.dataset.group !== chosen.textContent;
  }
  const count = cards.filter(card => !card.hidden).length;
  gallery.querySelector('#cert-count').textContent = count + ' of ' + cards.length;
});

gallery.addEventListener('click', event => {
  const link = event.target.closest('.cert-view');
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const title = link.closest('article').querySelector('h3').textContent;
  const image = link.querySelector('img').cloneNode(false);
  image.loading = 'eager';
  preview.querySelector('#preview-title').textContent = title;
  preview.querySelector('#preview-image').replaceChildren(image);
  preview.querySelector('#open-pdf').href = link.href;
  preview.querySelector('#save-pdf').href = link.href;
  preview.showModal();
});
preview.querySelector('#dismiss').addEventListener('click', () => preview.close());
preview.addEventListener('click', event => {
  if (event.target === preview) preview.close();
});
