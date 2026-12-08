'use strict';

const viewer = document.querySelector('.poster-dialog');
const posterTitles = { price: 'Прайс-лист кофе', promo: 'Условия акции' };

if (viewer && typeof viewer.showModal === 'function') {
  const title = viewer.querySelector('#poster-title');
  const poster = viewer.querySelector('[data-full-poster]');
  const download = viewer.querySelector('[data-download]');

  for (const link of document.querySelectorAll('[data-poster]')) {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || viewer.open) return;
      event.preventDefault();
      title.textContent = posterTitles[link.dataset.poster];
      poster.alt = title.textContent;
      poster.src = link.href;
      download.href = link.href;
      viewer.showModal();
    });
  }

  viewer.querySelector('[data-close]').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', event => {
    if (event.target !== viewer) return;
    const rect = viewer.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) viewer.close();
  });
}

const mapButton = document.querySelector('[data-load-map]');
if (mapButton) {
  mapButton.hidden = false;
  mapButton.addEventListener('click', () => {
    const frame = document.createElement('iframe');
    const map = mapButton.closest('[data-map]');
    frame.title = 'Яндекс Карты — Bc Liquids & Fly To Sky, Алушта';
    frame.src = map.dataset.mapUrl;
    frame.referrerPolicy = 'no-referrer';
    map.replaceChildren(frame);
    frame.focus();
  });
}
