(() => {
  const script = document.currentScript;
  const site = script.dataset.site;
  const data = {
    filasova: {keys: [], description: 'Бриф работает в текущей вкладке. Его ответы не сохраняются после перезагрузки.'},
    'maison-noir': {keys: ['maison-noir-demo-booking'], description: 'Демонстрационная запись сохраняется на этом устройстве.'},
    'kontur-mesta': {keys: ['aurel-favorites', 'aurel-request'], description: 'Избранное и демонстрационные пожелания сохраняются на этом устройстве.'}
  }[site];
  if (!data) return;
  const noticeKey = 'bc-privacy-notice-v1-' + site;
  const validity = 180 * 24 * 60 * 60 * 1000;
  let storage;
  try { storage = window.localStorage; } catch {}
  const previous = (() => {
    try { return Number(storage?.getItem(noticeKey)) || 0; } catch { return 0; }
  })();
  const bar = document.createElement('aside');
  bar.className = 'privacy-notice';
  bar.setAttribute('aria-label', 'Уведомление о хранении данных');
  bar.innerHTML = '<div><strong>Cookie и данные в браузере</strong><p>Сайт не использует рекламные или аналитические cookie. Некоторые настройки хранятся на вашем устройстве.</p><a href="privacy.html">Политика конфиденциальности</a></div><div class="privacy-actions"><button type="button" class="privacy-options">Настроить</button><button type="button" class="privacy-confirm">Понятно</button></div>';
  bar.hidden = previous > 0 && Date.now() - previous < validity;
  if (script.dataset.showNotice === 'false') bar.hidden = true;
  document.body.append(bar);

  const dialog = document.createElement('dialog');
  dialog.className = 'privacy-dialog';
  dialog.setAttribute('aria-labelledby', 'privacy-browser-title');
  dialog.innerHTML = '<h2 id="privacy-browser-title">Данные в браузере</h2><p></p><p>Запись об ознакомлении хранится до 180 дней. Аналитика и реклама на сайте не подключены.</p><p><a href="privacy.html">Политика конфиденциальности</a></p><div class="privacy-actions"><button type="button" class="privacy-clear">Очистить данные этого сайта</button><button type="button" class="privacy-confirm">Готово</button></div><p role="status" class="privacy-status"></p>';
  dialog.querySelector('p').textContent = data.description;
  document.body.append(dialog);
  const status = dialog.querySelector('.privacy-status');

  function remember() {
    try { storage?.setItem(noticeKey, String(Date.now())); } catch {}
    bar.hidden = true;
  }

  function showSettings() {
    if (!dialog.open) dialog.showModal();
  }

  bar.querySelector('.privacy-options').addEventListener('click', showSettings);
  bar.querySelector('.privacy-confirm').addEventListener('click', remember);
  document.querySelectorAll('[data-privacy-settings]').forEach(button => button.addEventListener('click', showSettings));
  dialog.querySelector('.privacy-confirm').addEventListener('click', () => {
    if (!status.textContent) remember();
    dialog.close();
  });
  dialog.querySelector('.privacy-clear').addEventListener('click', () => {
    try {
      if (!storage) throw new Error('Storage unavailable');
      for (const key of [noticeKey, ...data.keys]) storage.removeItem(key);
      status.textContent = 'Данные удалены. Обновите страницу, чтобы сбросить их отображение.';
      bar.hidden = true;
    } catch {
      status.textContent = 'Очистите данные сайта в настройках браузера.';
    }
  });
  dialog.addEventListener('close', () => { status.textContent = ''; });
})();
