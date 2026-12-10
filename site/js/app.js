// Логика и данные сайта: тексты курсов, прайс, работы.
class Component extends DCLogic {
  constructor(props) {
    super(props);
    this.state = { menu: false, menuClosing: false, idx: 0, fmt: null, flipped: false, drag: 0, dragging: false, open: null, more: false, sp: null, zs: 1, zx: 0, zy: 0, za: 0 };
    this._op = {}; this._top = 0; this._ptr = {}; this._lastTap = 0;
    this.blockPageZoom();
  }
  reduce() {
    try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; }
  }
  // Любой сдвиг просмотрщика (открыть, закрыть, листать) сбрасывает зум фото
  setState(patch) {
    if (patch && ('open' in patch || 'sp' in patch) && !('zs' in patch)) patch = { ...patch, zs: 1, zx: 0, zy: 0 };
    super.setState(patch);
  }
  // Листание фото в просмотрщике: dir = +1 / -1 (по кругу)
  viewerStep(dir, zx) {
    const st = this.state, z = { zs: 1, zx: zx || 0, zy: 0 };
    if (st.open !== null) this.setState({ open: (st.open + dir + this._nWorks) % this._nWorks, ...z });
    else if (st.sp !== null) { const c = this._nSlide[st.sp.f]; this.setState({ sp: { f: st.sp.f, j: (st.sp.j + dir + c) % c }, ...z }); }
  }
  // Плавное листание: текущее фото уезжает, новое выезжает с другой стороны
  viewerGo(dir) {
    if (this._busy) return;
    if (this.reduce()) { this.viewerStep(dir); return; }
    const f = this._frame && document.body.contains(this._frame) ? this._frame : document.querySelector('.zm-vf');
    const W = f ? f.getBoundingClientRect().width : 360;
    this._busy = true;
    this.setState({ zs: 1, zx: -dir * W, zy: 0, za: 1 });
    setTimeout(() => {
      this.viewerStep(dir, dir * W * 0.6); // новое фото ставим за краем, без анимации
      this.setState({ za: 0 });
      requestAnimationFrame(() => requestAnimationFrame(() => {
        this.setState({ zx: 0, za: 1 });
        setTimeout(() => { this.setState({ za: 0 }); this._busy = false; }, 260);
      }));
    }, 235);
  }
  // Лёгкий свайп: фото плавно возвращается на место
  springBack() {
    this.setState({ zx: 0, zy: 0, za: 1 });
    setTimeout(() => { if (!this._busy) this.setState({ za: 0 }); }, 240);
  }
  viewerOpen() { return this.state.open !== null || this.state.sp !== null; }
  // Запрет зума страницы: щипок на тачпаде, Ctrl/Cmd + колесо, Ctrl/Cmd + «+»/«−»/«0», жесты Safari
  blockPageZoom() {
    const opt = { passive: false };
    document.addEventListener('wheel', e => {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      const f = this._frame && this.viewerOpen() && document.body.contains(this._frame) ? this._frame : null;
      if (f) { const r = f.getBoundingClientRect(); this.zoomAt(Math.exp(-e.deltaY * 0.01), e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2, r); }
    }, opt);
    document.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && ['+', '=', '-', '_', '0'].indexOf(e.key) >= 0) e.preventDefault();
    });
    ['gesturestart', 'gesturechange', 'gestureend'].forEach(t => document.addEventListener(t, e => e.preventDefault(), opt));
  }
  clampZoom(s, x, y, r) {
    s = Math.max(1, Math.min(5, s));
    const mx = (s - 1) * r.width / 2, my = (s - 1) * r.height / 2;
    return { zs: s, zx: s === 1 ? 0 : Math.max(-mx, Math.min(mx, x)), zy: s === 1 ? 0 : Math.max(-my, Math.min(my, y)) };
  }
  // Зум к точке (px, py — от центра рамки): точка под пальцем остаётся на месте
  zoomAt(k, px, py, r) {
    const st = this.state, s2 = Math.max(1, Math.min(5, st.zs * k)), q = s2 / st.zs;
    this.setState(this.clampZoom(s2, px - q * (px - st.zx), py - q * (py - st.zy), r));
  }
  applyLayers() {
    const els = Array.prototype.slice.call(document.querySelectorAll('[data-zm-layer]'));
    if (!els.length) return;
    const lv = e => +e.getAttribute('data-zm-layer');
    const top = Math.max.apply(null, els.map(lv));
    els.forEach(e => { e.inert = lv(e) < top; });
    if (top > this._top) {
      this._op[top] = document.activeElement;
      const box = els.filter(e => lv(e) === top).pop();
      const f = box && (box.querySelector('[data-zm-focus="1"]') || box.querySelector('button, a[href]'));
      if (f) f.focus({ preventScroll: true });
    } else if (top < this._top) {
      const keys = Object.keys(this._op).map(Number).filter(k => k > top).sort((a, b) => a - b);
      const o = keys.length ? this._op[keys[0]] : null;
      keys.forEach(k => { delete this._op[k]; });
      if (o && o.isConnected && !o.closest('[inert]')) o.focus({ preventScroll: true });
    }
    this._top = top;
  }
  stopAnim() {
    if (this._anim) { cancelAnimationFrame(this._anim); this._anim = null; const sc = document.querySelector('.zm-scroll'); if (sc) { sc.style.scrollSnapType = ''; sc.style.scrollBehavior = ''; } }
  }
  go(i) {
    const sc = document.querySelector('.zm-scroll');
    if (!sc) return;
    this.stopAnim();
    const from = sc.scrollTop, to = i * sc.clientHeight, dist = Math.abs(to - from);
    if (dist < 2) return;
    if (this.reduce()) { sc.style.scrollSnapType = 'none'; sc.scrollTop = to; requestAnimationFrame(() => { sc.style.scrollSnapType = ''; }); return; }
    this.setState({ idx: i }); // индекс меняем один раз заранее, пока идёт анимация, перерисовок нет
    const dur = Math.min(1500, 650 + (dist / Math.max(1, sc.clientHeight)) * 170);
    const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    sc.style.scrollSnapType = 'none'; sc.style.scrollBehavior = 'auto';
    const t0 = performance.now();
    const step = now => {
      const t = Math.min(1, (now - t0) / dur);
      sc.scrollTop = from + (to - from) * ease(t);
      if (t < 1) this._anim = requestAnimationFrame(step);
      else { this._anim = null; sc.scrollTop = to; sc.style.scrollSnapType = ''; sc.style.scrollBehavior = ''; }
    };
    this._anim = requestAnimationFrame(step);
  }
  closeMenu(then) {
    if (this.state.menuClosing) return;
    this.setState({ menuClosing: true });
    setTimeout(() => {
      this.setState({ menu: false, menuClosing: false });
      // прокрутка стартует после того, как меню убрано и страница перерисована, а не поверх анимации закрытия
      if (then) requestAnimationFrame(() => requestAnimationFrame(then));
    }, 540);
  }
  renderVals() {
    const s = this.state;
    const rm = this.reduce();
    setTimeout(() => this.applyLayers(), 0);
    const names = ['Главный экран', 'Прайс-лист', 'Мои работы', 'Обучение и форматы', 'Связаться'];
    const dots = names.map((n, i) => ({ label: n, pick: () => this.go(i), bg: s.idx === i ? '#FF7A1F' : '#8C7B84', h: s.idx === i ? '26px' : '10px' }));
    const prices = [
      { name: 'Нюд / вечерний / свадебный макияж', note: '1,5–2 часа', price: '5 500 ₽' },
      { name: 'Креатив: яркий цветной макияж, графика и т. п.', note: '2,5–3 часа, в зависимости от референса', price: '7 000 ₽' },
      { name: 'Полный образ', note: 'Макияж + укладка', price: '10 000 ₽' }
    ];
    const extras = [
      { name: 'Запись до 9:00/после 20:00', price: '+1 000 ₽ за каждый час' },
      { name: 'Выезд по СПб',note: 'Выезд по ЛО обсуждается лично', price: '+4 500 ₽' }
    ];
    // Фото курсов: img/courses/<папка>/1..N.jpg. Для индивидуального урока фото нет, блоки с фото не показываем
    const gal = (dir, n) => Array.from({ length: n }, (_, k) => 'img/courses/' + dir + '/' + (k + 1) + '.jpg');
    const GAL = [gal('base-course', 4), gal('level-up', 4), [], gal('online', 3)];
    const formats = [
      { n: '01', tag: 'Курс', title: 'Базовый курс визажиста с нуля', text: '5 дней один на один: все основные техники, форма лица и глаз, работа с косметикой и кистями.', price: '60 000 ₽', tagBg: '#FFFFFF' },
      { n: '02', tag: 'Индивидуально', title: 'Индивидуальное повышение квалификации', text: 'Программа под ваш запрос: закрываем пробелы и усиливаем нужные навыки.', price: 'от 15 000 ₽', tagBg: '#FFFFFF' },
      { n: '03', tag: 'Для себя', title: 'Индивидуальный урок макияжа для себя', text: 'Персональный урок под черты вашего лица, уровень и желаемый результат.', price: '12 000 ₽', tagBg: '#FFFFFF' },
      { n: '04', tag: 'Онлайн', title: 'Онлайн-курс по креативному макияжу', text: '3 урока для визажистов: цвет, заклеивание бровей, стразы. Доступ навсегда.', price: '3 900 ₽', tagBg: '#FFFFFF' }
    ].map((f, i) => ({ ...f, img: GAL[i][0] || '', hasImg: GAL[i].length > 0, hasWorks: GAL[i].length > 0,
      // фото на лицевой стороне карточки; у индивидуального урока своего фото нет, ставим фото с баннера
      cardImg: GAL[i][0] || 'img/photo.jpg' }));
    const fmtOpenFns = formats.map((f, i) => ({ ...f, open: () => { if (rm) { this.setState({ fmt: i, flipped: true, drag: 0 }); return; } this.setState({ fmt: i, flipped: false, drag: 0 }); setTimeout(() => this.setState({ flipped: true }), 90); } }));
    const P = (h, p) => ({ h, p, hasP: true, items: [], hasItems: false });
    const L = (h, list, p) => ({ h, p: p || '', hasP: !!p, hasItems: true, items: list.map(x => typeof x === 'string'
      ? { m: '—', mc: '#FF7A1F', t: x, d: '', hasD: false, w: 400 }
      : { m: x.m, mc: '#2BB3F0', t: x.t, d: x.d || '', hasD: !!x.d, w: 600 }) });
    const slidesData = [
      { long: 'Обучение один на один, поэтому всё моё внимание на протяжении курса будет только на вас. За 5 дней разберём все основные техники, научимся понимать форму лица и глаз, правильно работать с косметикой и кистями и заложим крепкую практическую базу для дальнейшей работы.', time: '5 дней · 5–7 ч в день', btn: 'Записаться',
        sections: [
          P('О курсе', 'Обучение проходит один на один, поэтому всё моё внимание на протяжении курса будет только на вас. За 5 дней мы разберём все основные техники, научимся понимать форму лица и глаз, правильно работать с косметикой и кистями и заложим крепкую практическую базу для дальнейшей работы.'),
          L('Программа', [
            { m: '01', t: 'Теория + нюдовый макияж', d: 'Разбираем основы работы визажиста: косметику, кисти, подготовку кожи, анатомию и последовательность нанесения продуктов. Затем отрабатываем нюдовый макияж на модели, чтобы понять, как работать с лицом, как держать кисти и что куда наносить.' },
            { m: '02', t: 'Смоки', d: 'Учимся создавать красивую форму, работать с насыщенностью цвета и делать чистые растушёвки.' },
            { m: '03', t: 'Стрелки', d: 'Учимся строить красивые и аккуратные стрелки с учётом формы глаз.' },
            { m: '04', t: 'Растушёванные стрелки', d: 'Одна из самых популярных техник в работе визажиста. Учимся создавать мягкие переходы.' },
            { m: '05', t: 'Креативный макияж', d: 'Учимся работать с цветом, чтобы он смотрелся ярко и насыщенно.' }
          ]),
          L('В стоимость входит', ['Все модели для отработок', 'Косметика и кисти на время обучения', 'Помощь в создании контента и фото для портфолио', 'Сертификат о прохождении обучения 💕']),
          P('Занятость', 'Один день обучения в среднем занимает 5–7 часов. Даты начала обсуждаются индивидуально и подбираются вместе.')
        ] },
      { long: 'Программа всегда составляется индивидуально под ваш запрос: работа с цветом, современные техники, коммерческие образы, чистые растушёвки и многое другое. Если есть пробелы в знаниях или навыки, которые хочется усилить, сделаем акцент именно на них.', time: '1–3 дня · 5–7 ч в день', btn: 'Записаться',
        sections: [
          P('О формате', 'Программа всегда составляется индивидуально и зависит от вашего запроса. На повышении квалификации можно разобрать любые интересующие вас темы: работу с цветом, современные техники макияжа, коммерческие образы, чистые растушёвки и многое другое. Если есть пробелы в знаниях или навыки, которые хочется усилить, сделаем акцент именно на них.'),
          L('Стоимость', [{ m: '1', t: '1 день — 15 000 ₽' }, { m: '2', t: '2 дня — 28 000 ₽' }, { m: '3', t: '3 дня — 40 000 ₽' }]),
          L('В стоимость входит', ['Модель для отработки', 'Кисти и косметика на время обучения', 'Помощь в создании красивых фото для портфолио', 'Сертификат о прохождении обучения 💕']),
          P('Занятость', 'Один день обучения в среднем занимает 5–7 часов, в зависимости от запроса.')
        ] },
      { long: 'Персональное обучение, полностью адаптированное под черты вашего лица, уровень подготовки и желаемый результат. Разберём вашу косметичку и отработаем именно тот макияж, который вы хотите научиться делать.', time: '1 занятие · 4–6 ч', btn: 'Записаться',
        sections: [
          P('Об уроке', 'Индивидуальный урок макияжа — это персональное обучение, полностью адаптированное под черты вашего лица, уровень подготовки и желаемый результат.'),
          L('Что входит в урок', ['Занятие один на один, всё моё внимание только на вас', 'Разбор вашей косметички: что подходит для макияжа, который будем отрабатывать, чем можно пользоваться, а что стоит заменить', 'Моя косметика и кисти на время урока', 'Полный разбор лица, кожи и анатомии, чтобы понять, какие техники подходят именно вам']),
          P('Какой макияж мы делаем', 'Программа строится под ваш запрос: кто-то хочет научиться стрелкам, смоки или цветному макияжу. Обычно ученики приносят референс макияжа, который хотели бы отработать. Мы отталкиваемся от вашей цели и прорабатываем именно те навыки, которые вам нужны.'),
          P('Длительность', 'В среднем 4–6 часов, в зависимости от сложности выбранного макияжа.')
        ] },
      { long: 'Курс для визажистов, которые хотят выйти за рамки привычных коммерческих образов, прокачать навыки и начать создавать по-настоящему запоминающийся креатив.', time: '3 урока · доступ навсегда', btn: 'Купить курс',
        sections: [
          P('О курсе', 'Курс для визажистов, которые хотят выйти за рамки привычных коммерческих образов, прокачать навыки и начать создавать по-настоящему запоминающийся креатив.'),
          L('Темы курса', [
            { m: '01', t: 'Синие и фиолетовые оттенки', d: 'Чистые цветовые сочетания без эффекта «грязи» и синяков.' },
            { m: '02', t: 'Заклеивание бровей', d: 'Техника, которая даёт полную свободу для любых образов.' },
            { m: '03', t: 'Работа со стразами', d: 'Быстрая и надёжная фиксация, стильные схемы выкладки.' },
            { m: '04', t: 'Работа с цветом', d: 'Подложки, растушёвка, сочетание оттенков и насыщенный результат.' }
          ]),
          P('Результат', 'После курса вы перестанете бояться ярких цветов и сложных техник и научитесь создавать рабочие креативные образы. Если давно хотелось выйти из зоны комфорта, вдохновиться новым направлением и вывести свои работы на новый уровень, этот курс для вас.'),
          P('Формат', 'Уроки в закрытом Telegram-канале, доступ навсегда.')
        ] }
    ].map((d, i) => ({ ...formats[i], ...d,
      works: GAL[i].map((src, j, a) => ({ src, label: 'Фото ' + (j + 1) + ' из ' + a.length + ': открыть', open: () => this.setState({ sp: { f: i, j } }) })) }));
    const nf = formats.length;
    const fi = s.fmt === null ? 0 : s.fmt;
    const mNames = ['Главная', 'Прайс-лист', 'Мои работы', 'Обучение', 'Контакты'];
    const menuItems = mNames.map((name, i) => ({ name, n: '0' + (i + 1), delay: (0.25 + i * 0.07) + 's', color: s.idx === i ? '#FF7A1F' : '#FFFFFF', numColor: '#2BB3F0', fm: s.idx === i ? '1' : '0', pick: () => this.closeMenu(() => this.go(i)) }));
    const goF = j => this.setState({ fmt: Math.max(0, Math.min(nf - 1, j)) });
    const cards = slidesData.map((d, i) => ({ ...d, rot: (i === fi && s.flipped) ? 180 : 0, scale: (i === fi || rm) ? 1 : 0.86, fm: i === fi ? '1' : '0', op: i === fi ? 1 : 0.5, pick: () => { if (this._moved) return; if (i !== fi) goF(i); } }));
    const cw = 'min(78vw,360px)';
    const trX = 'translateX(calc(-0.5 * ' + cw + ' - ' + fi + ' * (' + cw + ' + 20px) + ' + s.drag + 'px))';
    const trTr = (s.dragging || rm) ? 'none' : 'transform .55s cubic-bezier(.2,.7,.2,1)';
    const fmtDots = slidesData.map((d, i) => ({ label: d.title, pick: () => goF(i), w: fi === i ? '40px' : '20px', bg: fi === i ? '#FF7A1F' : 'rgba(255,255,255,0.5)' }));
    // Портфолио: img/my-works/1..8.jpg
    const works = Array.from({ length: 8 }, (_, k) => ({ id: k, src: 'img/my-works/' + (k + 1) + '.jpg', bg: '#1B1318', photo: true }))
      .map((w, k, a) => ({ ...w, label: 'Работа ' + (k + 1) + ' из ' + a.length + ': открыть', open: () => this.setState({ open: w.id }) }));
    const n = works.length;
    this._nWorks = n; this._nSlide = slidesData.map(d => d.works.length);
    const lbw = s.open === null ? works[0] : works[s.open];
    const lb = { ...lbw, noPhoto: !lbw.photo };
    return {
      dots, prices, extras, formats: fmtOpenFns, slides: slidesData, fmtDots, works, lb,
      menuOpen: s.menu, menuItems,
      menuClass: s.menuClosing ? 'zm-menu zm-menu-out' : 'zm-menu',
      menuLabel: (s.menu && !s.menuClosing) ? 'Закрыть меню' : 'Открыть меню',
      b1: (s.menu && !s.menuClosing) ? 'translateY(0) rotate(45deg)' : 'translateY(-6px)',
      b2: (s.menu && !s.menuClosing) ? '0' : '1',
      b3: (s.menu && !s.menuClosing) ? 'translateY(0) rotate(-45deg)' : 'translateY(6px)',
      stopAnim: () => this.stopAnim(),
      menuToggle: () => { if (s.menu) this.closeMenu(); else { this.stopAnim(); this.setState({ menu: true, fmt: null, flipped: false, more: false, sp: null, open: null }); } },
      onKey: e => {
        if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && this.viewerOpen()) { this.viewerGo(e.key === 'ArrowRight' ? 1 : -1); e.preventDefault(); return; }
        if (e.key !== 'Escape') return;
        const st = this.state;
        if (st.sp !== null) this.setState({ sp: null });
        else if (st.open !== null) this.setState({ open: null });
        else if (st.more && st.fmt !== null) this.setState({ more: false });
        else if (st.fmt !== null) this.setState({ fmt: null, flipped: false, more: false });
        else if (st.menu) this.closeMenu();
        else return;
        e.preventDefault();
      },
      fmtBackdrop: e => { if (e.target === e.currentTarget && !this._moved) this.setState({ fmt: null, flipped: false, more: false }); },
      spBackdrop: e => { if (e.target === e.currentTarget) this.setState({ sp: null }); },
      lbBackdrop: e => { if (e.target === e.currentTarget) this.setState({ open: null }); },
      menuBook: () => this.closeMenu(() => this.go(4)),
      fmtOpen: s.fmt !== null,
      moreOpen: s.more && s.fmt !== null,
      ex: slidesData[fi],
      openMore: () => this.setState({ more: true }),
      closeMore: () => this.setState({ more: false }),
      spOpen: s.sp !== null,
      sp: s.sp === null ? { src: '' } : { src: slidesData[s.sp.f].works[s.sp.j].src },
      spClose: () => this.setState({ sp: null }),
      spNext: () => this.viewerGo(1),
      spPrev: () => this.viewerGo(-1),
      cards, trX, trTr,
      stopDrag: e => { e.stopPropagation(); },
      fmtClose: () => this.setState({ fmt: null, flipped: false, more: false }),
      fmtBook: () => { this.setState({ fmt: null, flipped: false, more: false }); this.go(4); },
      dragDown: e => { this._sx = e.clientX; this._moved = false; this._cap = false; this.setState({ dragging: true, drag: 0 }); },
      dragMove: e => {
        if (!this.state.dragging) return;
        const dx = e.clientX - this._sx;
        if (Math.abs(dx) > 8) { this._moved = true; if (!this._cap) { try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) {} this._cap = true; } }
        this.setState({ drag: this._moved ? dx : 0 });
      },
      dragUp: e => {
        if (!this.state.dragging) return;
        const dx = this.state.drag; let j = fi;
        if (dx < -60) j = fi + 1; else if (dx > 60) j = fi - 1;
        j = Math.max(0, Math.min(nf - 1, j));
        this.setState({ dragging: false, drag: 0, fmt: j });
        setTimeout(() => { this._moved = false; }, 0);
      },
      notHero: s.idx > 0,
      goTop: () => this.go(0), goNext: () => this.go(1), goContact: () => this.go(4),
      onScroll: e => { if (this._anim) return; const t = e.target; const i = Math.round(t.scrollTop / Math.max(1, t.clientHeight)); if (i !== this.state.idx) this.setState({ idx: i }); },
      zt: 'translate(' + s.zx + 'px,' + s.zy + 'px) scale(' + s.zs + ')',
      ztr: s.za ? 'transform .24s cubic-bezier(.22,.8,.3,1)' : 'none',
      zcur: s.zs > 1 ? 'grab' : 'zoom-in',
      zmDown: e => {
        if (this._busy) return;
        this._frame = e.currentTarget;
        try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) {}
        this._ptr[e.pointerId] = { x: e.clientX, y: e.clientY };
        const ids = Object.keys(this._ptr), st = this.state, r = e.currentTarget.getBoundingClientRect();
        this._r = r;
        if (ids.length === 1) this._g = { type: 'pan', x: e.clientX, y: e.clientY, zx: st.zx, zy: st.zy, moved: false, t: Date.now() };
        else if (ids.length === 2) {
          const a = this._ptr[ids[0]], b = this._ptr[ids[1]];
          this._g = { type: 'pinch', d: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2 - r.left - r.width / 2, my: (a.y + b.y) / 2 - r.top - r.height / 2, zs: st.zs, zx: st.zx, zy: st.zy };
        }
      },
      zmMove: e => {
        const p = this._ptr[e.pointerId], g = this._g, r = this._r;
        if (!p || !g) return;
        p.x = e.clientX; p.y = e.clientY;
        if (g.type === 'pan') {
          const dx = e.clientX - g.x, dy = e.clientY - g.y;
          if (Math.abs(dx) + Math.abs(dy) > 6) g.moved = true;
          if (g.moved && this.state.zs > 1) this.setState(this.clampZoom(this.state.zs, g.zx + dx, g.zy + dy, r));
          else if (g.moved && !this._busy && Math.abs(dx) > Math.abs(dy)) this.setState({ zx: dx * 0.6, za: 0 }); // фото едет за пальцем
        } else {
          const ids = Object.keys(this._ptr); if (ids.length < 2) return;
          const a = this._ptr[ids[0]], b = this._ptr[ids[1]];
          const s2 = Math.max(1, Math.min(5, g.zs * Math.hypot(a.x - b.x, a.y - b.y) / g.d)), q = s2 / g.zs;
          const cx = (a.x + b.x) / 2 - r.left - r.width / 2, cy = (a.y + b.y) / 2 - r.top - r.height / 2;
          this.setState(this.clampZoom(s2, cx - q * (g.mx - g.zx), cy - q * (g.my - g.zy), r));
        }
      },
      zmUp: e => {
        const g = this._g, wasPan = g && g.type === 'pan';
        delete this._ptr[e.pointerId];
        const left = Object.keys(this._ptr).length;
        if (left === 1) { const id = Object.keys(this._ptr)[0], st = this.state; this._g = { type: 'pan', x: this._ptr[id].x, y: this._ptr[id].y, zx: st.zx, zy: st.zy, moved: true, t: 0 }; return; }
        this._g = null;
        // свайп влево/вправо при обычном масштабе: следующее / предыдущее фото
        if (wasPan && g.moved && this.state.zs === 1 && e.type === 'pointerup') {
          const dx = e.clientX - g.x, dy = e.clientY - g.y;
          if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) { this.viewerGo(dx < 0 ? 1 : -1); return; }
          this.springBack();
        } else if (wasPan && g.moved && this.state.zs === 1) this.springBack();
        // двойной тап / двойной клик: приблизить или вернуть
        if (wasPan && !g.moved && e.type === 'pointerup') {
          const now = Date.now(), r = this._r;
          if (now - this._lastTap < 320) {
            this._lastTap = 0;
            if (this.state.zs > 1) this.setState({ zs: 1, zx: 0, zy: 0 });
            else this.zoomAt(2.5, e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2, r);
          } else this._lastTap = now;
        }
      },
      zmWheel: e => {
        if (e.ctrlKey || e.metaKey) return; // это щипок/Ctrl+колесо: обрабатывает глобальный слушатель
        const r = e.currentTarget.getBoundingClientRect();
        this._frame = e.currentTarget;
        this.zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2, r);
      },
      lightboxOpen: s.open !== null,
      lbClose: () => this.setState({ open: null }),
      lbNext: () => this.viewerGo(1),
      lbPrev: () => this.viewerGo(-1)
    };
  }
}

DCMini.mount(Component, document.getElementById('app'), document.getElementById('tpl'));
