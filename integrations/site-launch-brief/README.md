# Автоматическая доставка брифа

В `site-launch-brief/questions.js` поле `endpoint` принимает адрес HTTPS-обработчика. Обработчик получает POST JSON с полями `name`, `date`, `text`. После подтверждения доставки он возвращает HTTP 2xx и JSON `{"ok":true}`. Без endpoint сайт копирует бриф и открывает @beyondcore_webdev_bot. После первого запуска бота клиент вставляет и отправляет текст.

Файл `telegram-relay.mjs` можно разместить как модуль Cloudflare Worker. В настройках Worker укажите:

- `TELEGRAM_BOT_TOKEN` как секрет существующего @beyondcore_webdev_bot.
- `TELEGRAM_CHAT_ID` как числовой ID личного чата Артёма с ботом. Артём должен сначала открыть и запустить бота в этом чате.
- `BRIEF_ORIGIN` как origin страницы, для GitHub Pages это `https://beyondcore1-alexseev-artem.github.io`, без завершающего слеша и пути.
- `BRIEF_RATE_LIMIT` как привязку Cloudflare Workers Rate Limiting. Для начала подойдут 5 заявок в минуту с одного IP.

Существующие параметры входящих сообщений бота менять не требуется. После развёртывания впишите HTTPS-адрес Worker в `endpoint` и проверьте доставку тестового брифа в целевом чате. Подключать токен и ID следует на стороне сервера.
