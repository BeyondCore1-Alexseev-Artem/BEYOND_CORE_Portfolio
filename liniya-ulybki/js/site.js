'use strict';

const header = document.querySelector('.header-inner');
const burger = document.querySelector('.burger');
const nav = document.querySelector('#primary-nav');

function setMenu(open) {
  burger.setAttribute('aria-expanded', String(open));
  nav.toggleAttribute('data-open', open);
}

header.classList.add('menu-ready');
burger.addEventListener('click', () => setMenu(!nav.hasAttribute('data-open')));
nav.addEventListener('click', event => {
  if (event.target.closest('a')) setMenu(false);
});
document.addEventListener('click', event => {
  if (!header.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.hasAttribute('data-open')) {
    setMenu(false);
    burger.focus();
  }
});

const clinicTime = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Moscow', year: 'numeric', month: '2-digit',
  day: '2-digit', hour: '2-digit', hourCycle: 'h23'
});

function clockFields() {
  return Object.fromEntries(clinicTime.formatToParts().map(part => [part.type, part.value]));
}

function updateDates() {
  const { year, month, day } = clockFields();
  for (const date of document.querySelectorAll('[data-date]')) {
    date.min = [year, month, day].join('-');
  }
}

function updateHours() {
  const hour = Number(clockFields().hour);
  const open = hour >= 9 && hour < 21;
  for (const text of document.querySelectorAll('[data-hours]')) {
    text.textContent = open ? 'Сейчас открыто · до 21:00' : 'Сейчас закрыто · открытие в 09:00';
    text.toggleAttribute('data-closed', !open);
  }
}
updateDates();
updateHours();
window.setInterval(updateHours, 30000);

function openDialog(dialog) {
  if (!(dialog instanceof HTMLDialogElement) || dialog.open) return;
  const form = dialog.querySelector('form');
  if (form) form.querySelector('[role="status"]').hidden = true;
  dialog.showModal();
}

const booking = document.querySelector('#booking');
for (const trigger of document.querySelectorAll('[data-book]')) {
  trigger.addEventListener('click', () => {
    updateDates();
    booking.querySelector('form').elements.namedItem('service').value = trigger.dataset.service || '';
    booking.querySelector('form').elements.namedItem('clinic').value = trigger.dataset.clinic || '';
    openDialog(booking);
  });
}
for (const trigger of document.querySelectorAll('[data-open]')) {
  trigger.addEventListener('click', () => openDialog(document.getElementById(trigger.dataset.open)));
}
for (const button of document.querySelectorAll('[data-close]')) {
  button.addEventListener('click', () => button.closest('dialog').close());
}

function phoneDigits(value) {
  let digits = value.replace(/\D/g, '');
  if (value.startsWith('+7')) digits = digits.slice(1);
  if (digits.length === 11 && /^[78]/.test(digits)) digits = digits.slice(1);
  return digits;
}

function formatPhone(digits) {
  const chunks = [digits.slice(0, 3), digits.slice(3, 6), digits.slice(6, 8), digits.slice(8, 10)];
  const [area, block, first, last] = chunks;
  return '+7' + (area ? ' (' + area : '') + (block ? ') ' + block : '') +
    (first ? '-' + first : '') + (last ? '-' + last : '');
}

for (const phone of document.querySelectorAll('[data-phone]')) {
  phone.addEventListener('focus', () => {
    if (!phone.value) phone.value = '+7';
  });
  phone.addEventListener('blur', () => {
    if (phone.value === '+7') phone.value = '';
  });
  phone.addEventListener('input', () => {
    const before = phone.value.slice(0, phone.selectionStart);
    const count = phoneDigits(before).length;
    const digits = phoneDigits(phone.value).slice(0, 10);
    phone.value = phone.value ? formatPhone(digits) : '';
    if (count < digits.length) {
      let position = 2;
      while (position < phone.value.length && phoneDigits(phone.value.slice(0, position)).length < count) {
        position += 1;
      }
      phone.setSelectionRange(position, position);
    }
    phone.setCustomValidity('');
  });
}

for (const form of document.querySelectorAll('[data-demo-form]')) {
  const result = form.querySelector('[role="status"]');
  form.addEventListener('input', event => {
    if (event.target.setCustomValidity) event.target.setCustomValidity('');
    result.hidden = true;
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    updateDates();
    const phone = form.querySelector('[data-phone]');
    const name = form.elements.namedItem('name');
    const message = form.elements.namedItem('message');
    if (phone) phone.setCustomValidity(phoneDigits(phone.value).length === 10 ? '' : 'Введите 10 цифр после +7.');
    if (name) name.setCustomValidity(name.value.trim().length >= 2 ? '' : 'Укажите имя минимум из двух символов.');
    if (message) message.setCustomValidity(message.value.trim().length >= message.minLength ? '' : 'Добавьте немного подробностей.');
    if (!form.reportValidity()) return;
    form.reset();
    result.textContent = form.dataset.success;
    result.hidden = false;
  });
}

const search = document.querySelector('[data-price-search]');
const category = document.querySelector('[data-price-category]');
if (search && category) {
  const rows = [...document.querySelectorAll('.prices tbody tr')];
  const empty = document.querySelector('[data-price-empty]');
  function filterPrices() {
    const query = search.value.trim().toLocaleLowerCase('ru');
    for (const row of rows) {
      const match = row.textContent.toLocaleLowerCase('ru').includes(query);
      row.hidden = !match || Boolean(category.value && row.dataset.category !== category.value);
    }
    empty.hidden = rows.some(row => !row.hidden);
  }
  search.addEventListener('input', filterPrices);
  category.addEventListener('change', filterPrices);
}

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
for (const slider of document.querySelectorAll('[data-slider]')) {
  const track = slider.querySelector('.slides');
  const label = slider.querySelector('[data-slide-index]');
  const cards = [...track.children];
  const previous = slider.querySelector('[data-step="-1"]');
  const next = slider.querySelector('[data-step="1"]');
  const cardPosition = card => card.getBoundingClientRect().left - cards[0].getBoundingClientRect().left;
  function activeIndex() {
    const distance = card => Math.abs(cardPosition(card) - track.scrollLeft);
    return cards.reduce((best, card, index) => distance(card) < distance(cards[best]) ? index : best, 0);
  }
  function updateSlider() {
    previous.disabled = track.scrollLeft <= 2;
    next.disabled = track.scrollLeft >= track.scrollWidth - track.clientWidth - 2;
    const first = activeIndex() + 1;
    const visible = Math.round(track.clientWidth / cards[0].getBoundingClientRect().width) || 1;
    const last = Math.min(cards.length, first + visible - 1);
    label.textContent = (first === last ? first : first + '–' + last) + ' / ' + cards.length;
  }
  for (const button of [previous, next]) {
    button.addEventListener('click', () => {
      const index = Math.max(0, Math.min(cards.length - 1, activeIndex() + Number(button.dataset.step)));
      track.scrollTo({ left: cardPosition(cards[index]), behavior: reduced.matches ? 'auto' : 'smooth' });
    });
  }
  track.addEventListener('scroll', updateSlider, { passive: true });
  window.addEventListener('resize', updateSlider);
  updateSlider();
}

const mapWrapper = document.querySelector('[data-map]');
if (mapWrapper) {
  function loadMap(src, name) {
    const map = mapWrapper.querySelector('iframe') || document.createElement('iframe');
    map.title = 'Яндекс Карта. ' + name;
    map.referrerPolicy = 'no-referrer';
    map.src = src;
    if (!map.isConnected) mapWrapper.replaceChildren(map);
    map.focus({ preventScroll: true });
  }
  mapWrapper.querySelector('[data-load-map]').addEventListener('click', () => {
    loadMap(mapWrapper.dataset.mapUrl, 'Демонстрационная область Москвы');
  });
  for (const link of document.querySelectorAll('[data-map-choice]')) {
    link.addEventListener('click', () => {
      loadMap(link.dataset.mapChoice, 'Район станции метро ' + link.dataset.mapName);
    });
  }
}

if ('IntersectionObserver' in window && !reduced.matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  }, { threshold: .12 });
  for (const section of document.querySelectorAll('[data-reveal]')) {
    section.classList.add('reveal-ready');
    observer.observe(section);
  }
}

const up = document.querySelector('.up');
function updateUp() { up.hidden = window.scrollY < 450; }
window.addEventListener('scroll', updateUp, { passive: true });
updateUp();
up.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduced.matches ? 'instant' : 'smooth' }));
