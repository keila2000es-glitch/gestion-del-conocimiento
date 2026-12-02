/* ==========================================================================
   ui.js — Interacciones de interfaz
   · Aparición progresiva con IntersectionObserver · contadores y barras animadas
   · Acordeones · stepper de etapas · progreso de lectura · tiempo de lectura
   · Recorrido (secciones exploradas) · botón volver arriba
   ========================================================================== */
(function (B) {
  'use strict';

  const UI = (B.UI = {});

  /* ---------- Aparición al entrar en pantalla ---------- */
  function initReveal() {
    const items = B.$$('.reveal');
    if (!('IntersectionObserver' in window)) { items.forEach((el) => show(el)); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { show(en.target); io.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    items.forEach((el) => io.observe(el));
  }
  function show(el) {
    el.classList.add('in');
    B.$$('[data-count]', el).concat(el.matches('[data-count]') ? [el] : []).forEach(countUp);
  }

  /* ---------- Contador animado (decimales con coma) ---------- */
  function countUp(el) {
    if (el.dataset.done) return; el.dataset.done = '1';
    const target = parseFloat(el.dataset.count), dec = (el.dataset.count.split('.')[1] || '').length;
    const fmt = (v) => v.toFixed(dec).replace('.', ',');
    if (B.reduced()) { el.textContent = fmt(target); return; }
    const t0 = performance.now(), dur = 1100;
    (function tick(t) {
      const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(target * e);
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
  }

  /* ---------- Acordeones ---------- */
  function setAcc(acc, open) {
    acc.classList.toggle('open', open);
    const b = B.$('.acc-btn', acc); if (b) b.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  UI.openAccordion = function (id, o) {
    const acc = document.getElementById(id); if (!acc) return;
    setAcc(acc, true);
    if (o && o.scroll) setTimeout(() => {
      acc.scrollIntoView({ behavior: B.scrollBehavior(), block: 'start' });
      const b = B.$('.acc-btn', acc); if (b) b.focus({ preventScroll: true });
    }, B.reduced() ? 0 : 200);
  };
  function initAccordions() {
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('.acc-btn');
      if (btn) { const acc = btn.closest('.acc'); setAcc(acc, !acc.classList.contains('open')); return; }
      const all = e.target.closest('[data-acc-all]');
      if (all) {
        const scope = B.$(all.dataset.accScope) || document;
        B.$$('.acc', scope).forEach((a) => setAcc(a, all.dataset.accAll === 'open'));
      }
    });
  }

  /* ---------- Stepper (etapas del plan de acción) ---------- */
  function initSteppers() {
    B.$$('[data-stepper]').forEach((st) => {
      const tabs = B.$$('[role="tab"]', st), panes = B.$$('.step-pane', st);
      const go = (i, focus) => {
        tabs.forEach((t, k) => { t.setAttribute('aria-selected', k === i ? 'true' : 'false'); t.tabIndex = k === i ? 0 : -1; });
        panes.forEach((p, k) => p.classList.toggle('active', k === i));
        if (focus) tabs[i].focus();
      };
      tabs.forEach((t, i) => {
        t.addEventListener('click', () => go(i));
        t.addEventListener('keydown', (e) => {
          let n = null;
          if (e.key === 'ArrowRight') n = (i + 1) % tabs.length;
          if (e.key === 'ArrowLeft') n = (i - 1 + tabs.length) % tabs.length;
          if (n !== null) { e.preventDefault(); go(n, true); }
        });
      });
      B.$$('[data-step-next]', st).forEach((b, i) => b.addEventListener('click', () => go((i + 1) % tabs.length, true)));
    });
  }

  /* ---------- Tiempo estimado de lectura por sección ---------- */
  function initReadTime() {
    B.$$('.panel').forEach((p) => {
      const tag = B.$('[data-readtime]', p); if (!tag) return;
      const words = (p.textContent || '').trim().split(/\s+/).length;
      tag.textContent = '≈ ' + Math.max(1, Math.round(words / 200)) + ' min de lectura';
    });
  }

  /* ---------- Barra de progreso de lectura ---------- */
  function initProgress() {
    const bar = B.$('#progress span'), main = B.$('main'), top = B.$('#toTop');
    let ticking = false;
    const update = () => {
      ticking = false;
      const start = main.offsetTop, end = main.offsetTop + main.offsetHeight - window.innerHeight;
      const p = end <= start ? 0 : Math.min(1, Math.max(0, (window.scrollY - start) / (end - start)));
      bar.style.width = (p * 100).toFixed(1) + '%';
      top.classList.toggle('show', window.scrollY > 600);
    };
    window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener('resize', update);
    B.on('tabchange', () => setTimeout(update, 60));
    top.addEventListener('click', () => window.scrollTo({ top: 0, behavior: B.scrollBehavior() }));
    update();
  }

  /* ---------- Recorrido: secciones exploradas ---------- */
  function initRoute() {
    const sections = ['saberes', 'innovar', 'problemas', 'beneficios', 'cambios'];
    let seen = B.store.get('seen', []);
    const bar = B.$('#routeBar'), label = B.$('#routeLabel'), meter = B.$('[role="progressbar"]', B.$('#inicio'));
    const paint = () => {
      const n = sections.filter((s) => seen.indexOf(s) !== -1).length;
      bar.style.width = (n / sections.length * 100) + '%';
      label.textContent = n + ' de ' + sections.length + ' secciones exploradas' + (n === sections.length ? ' · ¡recorrido completo! 🎉' : '');
      if (meter) meter.setAttribute('aria-valuenow', n);
      sections.forEach((s) => {
        const done = seen.indexOf(s) !== -1;
        B.$$('[data-route="' + s + '"]').forEach((el) => el.classList.toggle('done', done));
        const t = B.$('.tab[data-tab="' + s + '"]'); if (t) t.classList.toggle('visited', done);
      });
    };
    B.on('tabchange', (d) => {
      if (sections.indexOf(d.id) !== -1 && seen.indexOf(d.id) === -1) { seen = seen.concat(d.id); B.store.set('seen', seen); }
      paint();
    });
    paint();
  }

  UI.init = function () {
    initReveal(); initAccordions(); initSteppers(); initReadTime(); initProgress(); initRoute();
  };
})(window.Blog);
