# ZlataMua — сайт-визитка визажиста

Одностраничный статический сайт: HTML, CSS и JS без сборки, фреймворков и сервера.
Внешних подключений нет, всё (шрифты, скрипты, фото) лежит в папке `site/`.

## Структура

```
site/                    сам сайт: эту папку и публикуют
  index.html             разметка страницы и все тексты разделов
  css/style.css          стили и шрифты
  js/app.js              данные: прайс, курсы обучения, работы
  js/runtime.js          движок шаблонов (менять только при необходимости)
  js/morphdom.min.js     библиотека обновления DOM (MIT)
  fonts/                 Unbounded и Manrope (SIL OFL, лицензии рядом)
  img/                   фото-заглушка и favicon
nginx.conf               пример настройки для своего сервера
start.sh / start.bat     быстрый локальный запуск
.github/workflows/       автодеплой на GitHub Pages
CLAUDE.md                описание проекта и правил для работы с кодом
```

## Запуск локально

Откройте `site/index.html` в браузере или поднимите сервер (нужен Python 3):

```bash
./start.sh        # Mac / Linux
```

На Windows — двойной клик по `start.bat`. Сайт будет на http://localhost:8080.

## Публикация

**GitHub Pages.** В репозитории: Settings → Pages → Source: **GitHub Actions**.
После каждого push в `main` workflow `.github/workflows/pages.yml` публикует содержимое `site/`.

**Свой сервер с nginx:**

```bash
scp -r site/* user@SERVER:/var/www/zlatamua/
```

Положите `nginx.conf` в `/etc/nginx/sites-available/zlatamua`, впишите домен в `server_name`,
включите сайт и выпустите сертификат через `certbot --nginx`.

## Что заменить перед публикацией

1. **Город**: в `site/index.html` найдите `[Город]`.
2. **Ссылки на мессенджеры**: в `site/index.html` найдите `https://t.me/` и `https://instagram.com/`
   (каждая встречается дважды: в меню и в контактах).
3. **Кнопки «Записаться» и «Купить курс»** сейчас ведут к контактам; при появлении ссылки на оплату подставьте её.
4. **Фото**: везде стоит одно `site/img/photo.jpg` с разным кадрированием. Замените реальными (JPG, 1200–1600 px, до 300–400 КБ).

Цены, прайс и тексты курсов лежат в `site/js/app.js` (`prices`, `extras`, `formats`, `slidesData`).

## Лицензии

Код и материалы сайта (тексты, фото) закрыты: все права защищены, см. [LICENSE](LICENSE).
Сторонние компоненты: шрифты — SIL OFL, morphdom — MIT (файлы лицензий лежат рядом с ними).
