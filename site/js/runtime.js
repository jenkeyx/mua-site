/*
 * Мини-движок шаблонов для сайта ZlataMua.
 * Рисует разметку из <template id="tpl"> по данным Component.renderVals():
 *   {{ name }} и {{ a.b }}  — подстановка значений;
 *   <sc-for list="{{ items }}" as="x"> — повтор блока для каждого элемента;
 *   <sc-if value="{{ flag }}">         — блок показывается, если значение истинно;
 *   onClick="{{ fn }}" и другие on*    — обработчики событий.
 * Обновление страницы идёт через morphdom: меняются только изменившиеся узлы,
 * поэтому анимации, прокрутка и фокус не сбрасываются.
 */
(function () {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var HOLE_ONLY = /^\s*\{\{\s*([\w$.]+)\s*\}\}\s*$/;
  var HOLE = /\{\{\s*([\w$.]+)\s*\}\}/g;
  var EVENTS = ['click', 'keydown', 'pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'wheel', 'touchstart', 'scroll'];

  function DCLogic(props) {
    this.props = props || {};
    this.state = {};
  }
  DCLogic.prototype.setState = function (patch) {
    var next = typeof patch === 'function' ? patch(this.state) : patch;
    Object.assign(this.state, next);
    if (this.__schedule) this.__schedule();
  };
  window.DCLogic = DCLogic;

  function lookup(scope, path) {
    var parts = path.split('.');
    var v = scope;
    for (var i = 0; i < parts.length; i++) {
      if (v === null || v === undefined) return undefined;
      v = v[parts[i]];
    }
    return v;
  }

  function raw(str, scope) {
    var m = HOLE_ONLY.exec(str);
    return m ? lookup(scope, m[1]) : undefined;
  }

  function text(str, scope) {
    if (str.indexOf('{{') < 0) return str;
    var m = HOLE_ONLY.exec(str);
    if (m) {
      var v = lookup(scope, m[1]);
      return v === null || v === undefined ? '' : String(v);
    }
    return str.replace(HOLE, function (_, p) {
      var v = lookup(scope, p);
      return v === null || v === undefined ? '' : String(v);
    });
  }

  function mount(Component, root, tpl) {
    var comp = new Component({});
    var handlers = [];
    var rendered = new WeakMap(); // элемент -> стиль, который мы рисовали в прошлый раз
    var queued = false;
    var ids = new WeakMap(), nextId = 0; // у каждого узла шаблона свой номер: по нему morphdom узнаёт элементы
    function tid(n) { var v = ids.get(n); if (v === undefined) { v = ++nextId; ids.set(n, v); } return v; }

    function renderChildren(src, scope, out, svg, path) {
      for (var n = src.firstChild; n; n = n.nextSibling) renderNode(n, scope, out, svg, path);
    }

    function renderNode(n, scope, out, svg, path) {
      if (n.nodeType === 3) { out.appendChild(document.createTextNode(text(n.nodeValue, scope))); return; }
      if (n.nodeType !== 1) return;
      var tag = n.tagName.toLowerCase();
      if (tag === 'sc-for') {
        var list = raw(n.getAttribute('list') || '', scope) || [];
        var as = n.getAttribute('as') || 'item';
        for (var i = 0; i < list.length; i++) {
          var s = Object.create(scope);
          s[as] = list[i];
          renderChildren(n, s, out, svg, path + '.' + i);
        }
        return;
      }
      if (tag === 'sc-if') {
        if (raw(n.getAttribute('value') || '', scope)) renderChildren(n, scope, out, svg, path);
        return;
      }
      var isSvg = svg || tag === 'svg';
      var el = isSvg ? document.createElementNS(SVG_NS, n.tagName) : document.createElement(tag);
      el.__k = 'k' + tid(n) + path;
      for (var a = 0; a < n.attributes.length; a++) {
        var name = n.attributes[a].name, val = n.attributes[a].value;
        if (name.indexOf('hint-') === 0) continue;
        if (name.length > 2 && name.indexOf('on') === 0 && val.indexOf('{{') >= 0) {
          var fn = raw(val, scope);
          if (typeof fn === 'function') el.setAttribute('data-on-' + name.slice(2), String(handlers.push(fn) - 1));
          continue;
        }
        el.setAttribute(name, text(val, scope));
      }
      var src = tag === 'template' ? n.content : n;
      renderChildren(src, scope, el, isSvg && tag !== 'foreignobject', path);
      out.appendChild(el);
    }

    function remember(el) {
      if (el.nodeType !== 1) return;
      rendered.set(el, el.getAttribute('style'));
      for (var c = el.firstElementChild; c; c = c.nextElementSibling) remember(c);
    }

    function render() {
      queued = false;
      handlers = [];
      var vals = comp.renderVals();
      var next = document.createElement('div');
      renderChildren(tpl.content, vals, next, false, '');
      morphdom(root, next, {
        childrenOnly: true,
        getNodeKey: function (node) { return node.__k || (node.id || undefined); },
        onNodeAdded: function (node) { remember(node); return node; },
        onBeforeElUpdated: function (from, to) {
          // Стиль, который код поменял напрямую (например, во время плавной прокрутки),
          // не трогаем, пока шаблон не изменил его сам.
          var mine = rendered.get(from);
          var want = to.getAttribute('style');
          if (mine !== undefined && want === mine) {
            var live = from.getAttribute('style');
            if (live === null) to.removeAttribute('style'); else to.setAttribute('style', live);
          } else {
            rendered.set(from, want);
          }
          if (from.hasAttribute('inert')) to.setAttribute('inert', '');
          return !from.isEqualNode(to);
        }
      });
    }

    comp.__schedule = function () {
      if (queued) return;
      queued = true;
      Promise.resolve().then(render);
    };

    function dispatch(e, start) {
      var key = 'data-on-' + e.type;
      var stopped = false;
      var call = function (el) {
        var fn = handlers[+el.getAttribute(key)];
        if (!fn) return;
        var ev = new Proxy(e, {
          get: function (t, k) {
            if (k === 'currentTarget') return el;
            if (k === 'stopPropagation') return function () { stopped = true; t.stopPropagation(); };
            var v = t[k];
            return typeof v === 'function' ? v.bind(t) : v;
          }
        });
        fn(ev);
      };
      var el = start || e.target;
      if (e.type === 'scroll') { // scroll не всплывает: только сам элемент
        if (el && el.nodeType === 1 && el.hasAttribute(key)) call(el);
        return;
      }
      while (el && el !== root.parentNode) {
        if (el.nodeType === 1 && el.hasAttribute(key)) { call(el); if (stopped) return; }
        el = el.parentNode;
      }
    }

    EVENTS.forEach(function (type) {
      var passive = type === 'wheel' || type === 'touchstart';
      root.addEventListener(type, function (e) { e.__zmDone = true; dispatch(e); }, { capture: type === 'scroll', passive: passive });
    });
    // Esc, когда фокус ни на чём (на body)
    document.addEventListener('keydown', function (e) {
      if (!e.__zmDone && !root.contains(e.target) && root.firstElementChild) dispatch(e, root.firstElementChild);
    });

    render();
    return comp;
  }

  window.DCMini = { mount: mount };
})();
