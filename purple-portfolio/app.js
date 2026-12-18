'use strict';

const $ = selector => document.querySelector(selector);
const portfolio = 'https://beyondcore1-alexseev-artem.github.io/BEYOND_CORE_Portfolio/';
const telegram = 'https://t.me/beyondcore_webdev_bot';
const cases = [
  { title: 'BC BROUNDY', category: 'catalog', label: 'КОФЕЙНАЯ ТОЧКА · РАБОЧИЙ САЙТ', path: 'bc-broundy', cover: 'broundy.jpg', phone: 'broundy-motion.mp4', laptop: 'broundy-desktop.mp4', tour: 'broundy-tour.mp4', featured: true, description: 'Меню, партнёрская акция и маршрут к кофейной точке в Алуште.' },
  { title: 'Филасова', category: 'landing', label: 'ПОРТФОЛИО · ДЕМО', path: 'filasova', cover: 'filasova-devices.webp', phone: 'filasova-phone.mp4', laptop: 'filasova-laptop.mp4', tour: 'filasova-tour.mp4', gallery: 'filasova-gallery.png', galleryLabel: 'Мобильные экраны', galleryClass: 'phone-collage', description: 'Сайт фотокреатора с галереей работ, услугами и контактами.' },
  { title: 'VERDANT', category: 'catalog', label: 'ЧАСЫ · ДЕМО', path: 'verdant-watch', cover: 'verdant-devices.webp', phone: 'verdant-phone.mp4', laptop: 'verdant-laptop.mp4', tour: 'verdant-tour.mp4', gallery: 'verdant-gallery.webp', description: 'Витрина бренда часов с коллекциями, карточками товаров и оптовой заявкой.' },
  { title: 'Линия улыбки', category: 'company', label: 'СТОМАТОЛОГИЯ · ДЕМО', path: 'liniya-ulybki', cover: 'clinic-devices.webp', phone: 'clinic-phone.mp4', laptop: 'clinic-laptop.mp4', description: 'Многостраничный сайт клиники с врачами, услугами и ценами.' },
  { title: 'Maison Noir', category: 'company', label: 'БАРБЕРШОП · ДЕМО', path: 'maison-noir', cover: 'maison-devices.webp', phone: 'maison-phone.mp4', laptop: 'maison-laptop.mp4', tour: 'maison-tour.mp4', description: 'Сайт барбершопа с услугами, галереей и сравнением до и после.' },
  { title: 'Утро в Чашке', category: 'catalog', label: 'КОФЕЙНЯ · ДЕМО', path: 'morning-cup', cover: 'morning-devices.webp', phone: 'morning-phone.mp4', laptop: 'morning-laptop.mp4', description: 'Меню кофейни, сезонные предложения, рецепты и доставка.' },
  { title: 'Контур места', category: 'landing', label: 'НЕДВИЖИМОСТЬ · ДЕМО', path: 'kontur-mesta', cover: 'kontur-devices.webp', phone: 'kontur-phone.mp4', laptop: 'kontur-laptop.mp4', tour: 'kontur-tour.mp4', gallery: 'kontur-gallery.webp', description: 'Презентация архитектурных проектов и объектов недвижимости.' },
];

const mediaDialog = $('#media-dialog');
const mediaContent = $('#media-content');
const caseViews = $('#case-views');
const briefDialog = $('#brief-dialog');
const briefMessage = $('#brief-message');

function clearCaseMedia() {
  mediaContent.querySelector('video')?.pause();
  mediaContent.replaceChildren();
}

function showCaseMedia(title, label, asset, className = '') {
  const isVideo = asset.endsWith('.mp4');
  const media = document.createElement(isVideo ? 'video' : 'img');
  media.src = 'media/' + asset;
  media.className = className;
  if (isVideo) {
    media.controls = true;
    media.playsInline = true;
    media.preload = 'metadata';
    media.poster = 'media/' + asset.replace(/\.mp4$/, '-poster.webp');
    media.setAttribute('aria-label', title + ' · ' + label);
  } else {
    media.alt = title + ' · ' + label;
  }
  clearCaseMedia();
  mediaContent.append(media);
}

function openCase(project) {
  const views = [
    ['Обзор', project.cover],
    ['Телефон', project.phone],
    ['Ноутбук', project.laptop],
    ['Скринкаст', project.tour],
    [project.galleryLabel || 'Галерея экранов', project.gallery, project.galleryClass],
  ].filter(([, asset]) => asset);

  $('#media-title').textContent = project.title;
  $('#case-description').textContent = project.description;
  $('#case-site').href = portfolio + project.path + '/';
  caseViews.replaceChildren();

  const tabs = views.map(([label, asset, className]) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'chip';
    button.textContent = label;
    button.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-controls', 'media-content');
    button.addEventListener('click', () => {
      for (const tab of tabs) tab.setAttribute('aria-pressed', String(tab === button));
      showCaseMedia(project.title, label, asset, className);
    });
    caseViews.append(button);
    return button;
  });
  tabs[0].click();
  mediaDialog.showModal();
}

for (const project of cases) {
  const card = document.createElement('article');
  card.className = 'case' + (project.featured ? ' case-feature' : '');
  card.dataset.category = project.category;
  card.innerHTML = `
    <button class="case-visual" type="button" aria-label="Смотреть кейс: ${project.title}">
      <img src="media/${project.cover}" loading="lazy" alt="${project.title} — макеты телефона и ноутбука">
    </button>
    <div class="case-content"><p class="eyebrow">${project.label}</p><h3>${project.title}</h3>
      <p>${project.description}</p><div class="card-actions">
      <button class="button secondary" type="button">Смотреть кейс</button>
      </div></div>`;
  for (const button of card.querySelectorAll('button')) {
    button.addEventListener('click', () => openCase(project));
  }
  $('#cases').append(card);
}

const filters = [...document.querySelectorAll('[data-filter]')];
for (const filter of filters) {
  filter.addEventListener('click', () => {
    for (const item of filters) item.setAttribute('aria-pressed', String(item === filter));
    for (const card of $('#cases').children) card.hidden = filter.dataset.filter !== 'all' && card.dataset.category !== filter.dataset.filter;
  });
}

const formats = {
  landing: { name: 'Лендинг', base: 15000, included: 8, rate: 1000, days: [10, 15], blocks: true },
  businessCard: { name: 'Сайт-визитка', base: 15000, included: 5, rate: 1000, days: [7, 12], blocks: true },
  company: { name: 'Корпоративный сайт', base: 30000, included: 5, rate: 2500, days: [15, 23] },
  shop: { name: 'Интернет-магазин', base: 45000, included: 8, rate: 3500, days: [24, 35] },
  catalog: { name: 'Сайт-каталог', base: 32000, included: 6, rate: 3000, days: [18, 27] },
  portfolio: { name: 'Сайт-портфолио', base: 16000, included: 4, rate: 1500, days: [8, 14] },
  school: { name: 'Онлайн-школа', base: 35000, included: 5, rate: 2600, days: [16, 24] },
  promo: { name: 'Промо-сайт', base: 15000, included: 7, rate: 1000, days: [8, 14], blocks: true },
  blog: { name: 'Блог', base: 18000, included: 4, rate: 1600, days: [10, 16] },
  info: { name: 'Информационный сайт', base: 22000, included: 4, rate: 2000, days: [12, 18] },
  quiz: { name: 'Квиз-сайт', base: 15000, included: 6, rate: 1000, days: [7, 12], blocks: true },
  portal: { name: 'Информационный портал', base: 45000, included: 7, rate: 3000, days: [20, 30] },
  forum: { name: 'Форум', base: 35000, included: 5, rate: 2400, days: [16, 25] },
  marketplace: { name: 'Маркетплейс', base: 75000, included: 8, rate: 4500, days: [26, 38] },
  classifieds: { name: 'Доска объявлений', base: 48000, included: 6, rate: 3200, days: [20, 30] },
  webService: { name: 'Веб-сервис', base: 45000, included: 5, rate: 3200, days: [18, 28] },
  social: { name: 'Социальная сеть', base: 85000, included: 8, rate: 4500, days: [28, 40] },
};
const extras = {
  crm: { name: 'CRM и заявки', price: 6000, days: 2 },
  bot: { name: 'Telegram-бот', price: 5000, days: 4 },
  locale: { name: 'Второй язык', price: 8000, days: 3 },
  text: { name: 'Подготовка текста', price: 2500, days: 2 },
};
const money = new Intl.NumberFormat('ru-RU');
const form = $('#estimate-form');
const volume = $('#volume');
const projectType = $('#project-type');
projectType.replaceChildren(...Object.entries(formats).map(([key, format]) => new Option(format.name, key)));

let selection;
let previousType = 'landing';

function estimate() {
  const formData = new FormData(form);
  const type = formData.get('type');
  const format = formats[type];
  const custom = formData.get('design') === 'custom';
  const options = formData.getAll('extra').map(key => extras[key]);
  $('#estimate-type').textContent = format.name;
  if (type !== previousType) {
    volume.value = format.included;
    previousType = type;
  }
  const count = Number(volume.value);
  const extraPages = Math.max(0, count - format.included);
  const base = format.base + extraPages * format.rate + (custom ? 12000 : 0) + options.reduce((total, item) => total + item.price, 0);
  const high = Math.ceil(base * 1.2 / 1000) * 1000;
  const adjustment = Math.ceil(extraPages / 2) + (custom ? 4 : 0) + options.reduce((total, item) => total + item.days, 0);
  const span = money.format(base) + '–' + money.format(high) + ' ₽';
  const days = format.days.map(day => day + adjustment).join('–') + ' рабочих дней';
  $('#volume-label').textContent = format.blocks ? 'Количество блоков' : 'Количество страниц';
  $('#volume-value').value = count;
  $('#volume-hint').textContent = 'В базу входит до ' + format.included + (format.blocks ? ' блоков' : ' страниц') + '. Дополнительно ' + money.format(format.rate) + (format.blocks ? ' ₽ за блок.' : ' ₽ за страницу.');
  $('#estimate-price').value = span;
  $('#estimate-time').textContent = 'Ориентир по сроку — ' + days;
  selection = { format, count, custom, options, span, days };
}

form.addEventListener('input', estimate);
form.addEventListener('reset', () => {
  previousType = 'landing';
  setTimeout(estimate, 0);
});
estimate();

for (const [key, format] of Object.entries(formats)) {
  const row = document.createElement('div');
  row.className = 'price-row';
  row.innerHTML = `<span>${format.name}</span><strong>от ${money.format(format.base)} ₽</strong><button class="button secondary" type="button" aria-label="Рассчитать: ${format.name}">Рассчитать</button>`;
  row.querySelector('button').addEventListener('click', () => {
    projectType.value = key;
    volume.value = format.included;
    estimate();
    $('#calculator').scrollIntoView();
    projectType.focus({ preventScroll: true });
  });
  $('#price-list').append(row);
}

const services = [
  { name: 'Разработка сайта под ключ', price: formats.landing.base, detail: 'Базовый лендинг: структура, дизайн, вёрстка и запуск.' },
  { name: 'Наполнение сайта', price: 1500, detail: 'Одна страница: разместим готовые тексты и изображения.' },
  { name: 'Настройка сайта', price: 2000, detail: 'Базовая настройка существующего сайта.' },
  { name: 'Настройка Яндекс Директа', price: 6000, detail: 'Настройка одной рекламной кампании. Рекламный бюджет оплачивается отдельно.' },
  { name: 'Редизайн сайта', price: 9000, detail: 'Обновление дизайна одной страницы.' },
  { name: 'Создание сайта на Tilda', price: 15000, detail: 'Одна страница на стандартных блоках. Тариф платформы оплачивается отдельно.' },
  { name: 'Вёрстка сайта', price: 7000, detail: 'Одна адаптивная страница по готовому макету.' },
  { name: 'Дизайн сайта в Figma', price: 7000, detail: 'Макет одной страницы для компьютера и телефона.' },
  { name: 'Доработка сайта', price: 1500, detail: 'Одна небольшая правка на готовом сайте.' },
  { name: 'Создание сайта на WordPress', price: 18000, detail: 'Базовый сайт на шаблоне с настройкой системы управления.' },
  { name: 'Создание магазина на Битрикс24', price: 39000, detail: 'Настройка базовой витрины на платформе. Тариф платформы оплачивается отдельно.' },
  { name: 'Подключение домена', price: 1000, detail: 'Подключение одного домена. Регистрация домена оплачивается отдельно.' },
  { name: 'Сопровождение сайта', price: 3000, detail: 'В месяц. Объём обновлений и правок согласуем заранее.' },
  { name: 'Создание скриптов', price: 3000, detail: 'Один простой скрипт для конкретной задачи на сайте.' },
  { name: 'Создание логотипа', price: 3500, detail: 'Базовый логотип для сайта.' },
  { name: 'Перенос сайта на домен', price: 2500, detail: 'Перенос одного сайта на новый домен.' },
  { ...extras.text, detail: 'Текст для одной страницы.' },
  { ...extras.bot, detail: 'Базовый сценарий и настройка бота.' },
];

for (const service of services) {
  const row = document.createElement('div');
  row.className = 'price-row';
  const price = 'от ' + money.format(service.price) + ' ₽';
  row.innerHTML = `<span>${service.name}<small class="service-detail">${service.detail}</small></span><strong>${price}</strong><button class="button secondary" type="button" aria-label="Обсудить услугу: ${service.name}">Обсудить</button>`;
  row.querySelector('button').addEventListener('click', () => openProjectBrief(service.name));
  $('#service-price-list').append(row);
}

const certificateTypes = [['Web', 'Веб-дизайнер'], ['UX-UI', 'UX/UI-дизайнер'], ['Interface', 'Дизайнер интерфейсов']];
for (const [code, label] of certificateTypes) {
  const link = document.createElement('a');
  link.href = 'media/certificates/BEYOND-CORE-' + code + '-Designer.pdf';
  link.target = '_blank';
  link.rel = 'noopener';
  link.innerHTML = `<img src="media/certificates/${code}.webp" loading="lazy" alt=""><span>${label} · PDF</span>`;
  $('#certificates').append(link);
}

function syncBriefLink() {
  $('#send-brief').href = telegram + '?text=' + encodeURIComponent(briefMessage.value);
}

$('#discuss-estimate').addEventListener('click', () => {
  const { format, count, custom, options, span, days } = selection;
  briefMessage.value = [
    'Здравствуйте! Хочу обсудить проект с BEYOND CORE.',
    'Формат: ' + format.name,
    'Объём: ' + count + (format.blocks ? ' (блоки)' : ' (страницы)'),
    'Дизайн: ' + (custom ? 'индивидуальный' : 'базовый'),
    'Опции: ' + (options.map(option => option.name).join(', ') || 'без дополнительных опций'),
    'Оценка: ' + span,
    'Срок: ' + days,
    'О проекте: ',
  ].join('\n');
  $('#brief-status').textContent = 'Проверь текст перед отправкой.';
  syncBriefLink();
  briefDialog.showModal();
});
function openProjectBrief(service) {
  briefMessage.value = [
    'Здравствуйте! Хочу обсудить проект с BEYOND CORE.',
    ...(service ? ['Услуга: ' + service] : []),
    'Что нужно сделать: ',
    'Цель сайта: ',
    'Примеры или действующий сайт: ',
    'Желаемый срок и бюджет: ',
    'Как со мной связаться: ',
  ].join('\n');
  $('#brief-status').textContent = 'Заполни нужные строки и отправь бриф в Telegram.';
  syncBriefLink();
  briefDialog.showModal();
}
$('#start-brief').addEventListener('click', () => openProjectBrief());
briefMessage.addEventListener('input', syncBriefLink);
$('#copy-brief').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(briefMessage.value);
    $('#brief-status').textContent = 'Текст скопирован.';
  } catch {
    briefMessage.select();
    $('#brief-status').textContent = 'Текст выделен. Скопируй его через меню устройства.';
  }
});

for (const dialog of [mediaDialog, briefDialog]) {
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
}
mediaDialog.addEventListener('close', () => {
  if (!mediaDialog.open) clearCaseMedia();
});

