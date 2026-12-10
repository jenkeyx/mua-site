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

1. **Ссылки на мессенджеры**: Instagram и Telegram уже прописаны в `site/index.html` (меню, контакты, кнопки «Записаться» и «Купить курс»). Чтобы сменить, замените `https://t.me/zlatamuaa` и `https://www.instagram.com/zlatamua_/` во всём файле.
2. **Оплата курса**: кнопка «Купить курс» ведёт в Telegram; при появлении ссылки на оплату подставьте её.
3. **Фото главного экрана**: пока стоит заглушка `site/img/photo.jpg`; замените файлом с тем же именем (JPG, 1200–1600 px, до 300–400 КБ). Фото работ лежат в `site/img/my-works/`, фото курсов в `site/img/courses/`.

Цены, прайс и тексты курсов лежат в `site/js/app.js` (`prices`, `extras`, `formats`, `slidesData`).

## Лицензии

Код и материалы сайта (тексты, фото) закрыты: все права защищены, см. [LICENSE](LICENSE).
Сторонние компоненты: шрифты — SIL OFL, morphdom — MIT (файлы лицензий лежат рядом с ними).
