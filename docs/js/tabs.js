/* ==========================================================================
   tabs.js — Pestañas principales (6 secciones sin recargar la página)
   · Transición suave entre secciones · pestaña activa resaltada
   · Navegación por teclado (flechas, Inicio/Fin) · enlaces con #hash
   ========================================================================== */
(function (B) {
  'use strict';

  const Tabs = (B.Tabs = {});
  let tabs = [], panels = [], ids = [], current = null, swapTimer = null, header = null;

  Tabs.ids = () => ids.slice();
  Tabs.current = () => current;
  Tabs.panelOf = (el) => el && el.closest ? el.closest('.panel') : null;

  /**
   * Muestra una sección.
   * @param {string} id  Identificador del panel.
   * @param {object} o   { push, scroll, focus, instant, after }
   */
  Tabs.show = function (id, o) {
    o = Object.assign({ push: true, scroll: true, focus: false, instant: false, after: null }, o || {});
    if (ids.indexOf(id) === -1) id = 'inicio';

    const next = B.$('#' + id);
    const prev = current ? B.$('#' + current) : null;
    const changed = id !== current;

    // Estado de las pestañas (aria + tabindex "roving")
    tabs.forEach((t) => {
      const on = t.dataset.tab === id;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
    });

    const finish = () => {
      panels.forEach((p) => p.classList.remove('active', 'leaving'));
      next.classList.add('active');
      current = id;
      if (o.push && changed) pushHash(id);
      if (o.scroll) {
        const top = header ? header.offsetHeight : 0;
        if (o.instant) window.scrollTo(0, top); else window.scrollTo({ top, behavior: B.scrollBehavior() });
      }
      if (o.focus) { const h = B.$('h2', next); (h || next).focus({ preventScroll: true }); }
      if (changed) B.emit('tabchange', { id, initial: !!o.initial });
      if (typeof o.after === 'function') o.after(next);
    };

    clearTimeout(swapTimer);
    if (changed && prev && !o.instant && !B.reduced()) {
      prev.classList.add('leaving');            // animación de salida
      swapTimer = setTimeout(finish, 170);
    } else { finish(); }
  };

  function pushHash(id) {
    try { history.pushState({ tab: id }, '', '#' + id); }
    catch (e) { try { location.hash = id; } catch (e2) { /* nada */ } }
  }

  function fromHash() {
    const id = decodeURIComponent((location.hash || '').replace('#', ''));
    return ids.indexOf(id) !== -1 ? id : null;
  }

  Tabs.init = function () {
    tabs = B.$$('.tab[role="tab"]');
    panels = B.$$('.panel');
    ids = tabs.map((t) => t.dataset.tab);
    header = B.$('header.hero');
    current = (B.$('.panel.active') || panels[0]).id;

    tabs.forEach((t, i) => {
      t.addEventListener('click', () => Tabs.show(t.dataset.tab));
      t.addEventListener('keydown', (e) => {
        let n = null;
        if (e.key === 'ArrowRight') n = (i + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') n = (i - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') n = 0;
        else if (e.key === 'End') n = tabs.length - 1;
        if (n !== null) { e.preventDefault(); tabs[n].focus(); Tabs.show(tabs[n].dataset.tab, { scroll: false }); }
      });
    });

    // Atajo Alt + 1…6 (mismo comportamiento que el borrador original)
    document.addEventListener('keydown', (e) => {
      if (e.altKey && e.key >= '1' && e.key <= '6') { e.preventDefault(); Tabs.show(ids[Number(e.key) - 1], { focus: true }); }
    });

    // Botones «atrás/adelante» del navegador y enlaces con #hash
    window.addEventListener('popstate', () => Tabs.show(fromHash() || 'inicio', { push: false }));
    window.addEventListener('hashchange', () => { const id = fromHash(); if (id && id !== current) Tabs.show(id, { push: false }); });

    // Carga inicial: respeta el #hash si existe
    const start = fromHash();
    if (start && start !== current) Tabs.show(start, { push: false, instant: true, scroll: true, initial: true });
    else B.emit('tabchange', { id: current, initial: true });
  };
})(window.Blog);
