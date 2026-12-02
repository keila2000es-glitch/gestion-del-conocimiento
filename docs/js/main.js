/* ==========================================================================
   main.js — Arranque y delegación de clics
   Atributos data-* que activan comportamientos:
     data-modal="id"        abre <template id="id"> en un modal
     data-ref               abre la ficha bibliográfica del <li> contenedor
     data-goto="seccion"    cambia de pestaña (opcional: data-open-acc="idAcordeon")
     data-open-acc="id"     abre un acordeón (cambiando de pestaña si hace falta)
     data-scroll="#selector" desplaza suavemente hasta un elemento
   ========================================================================== */
(function (B) {
  'use strict';

  function scrollToEl(sel) {
    const el = B.$(sel); if (el) el.scrollIntoView({ behavior: B.scrollBehavior(), block: 'start' });
  }

  function onClick(e) {
    const t = e.target.closest('[data-modal],[data-ref],[data-goto],[data-open-acc],[data-scroll]');
    if (!t) return;

    if (t.dataset.modal) { e.preventDefault(); B.Modal.openTemplate(t.dataset.modal, t); return; }
    if (t.hasAttribute('data-ref')) { e.preventDefault(); B.Modal.openRef(t.closest('li'), t); return; }

    if (t.dataset.goto || t.dataset.openAcc) {
      e.preventDefault();
      if (B.Modal.isOpen()) B.Modal.close({ instant: true, restore: false });
      const acc = t.dataset.openAcc ? document.getElementById(t.dataset.openAcc) : null;
      const panel = t.dataset.goto || (acc && B.Tabs.panelOf(acc) && B.Tabs.panelOf(acc).id) || B.Tabs.current();
      const open = t.dataset.openAcc;
      const sel = t.dataset.scrollTo;
      B.Tabs.show(panel, {
        focus: !open && !sel,
        scroll: !open && !sel,
        after: () => { if (open) B.UI.openAccordion(open, { scroll: true }); else if (sel) setTimeout(() => scrollToEl(sel), 60); }
      });
      return;
    }
    if (t.dataset.scroll) { e.preventDefault(); scrollToEl(t.dataset.scroll); }
  }

  document.addEventListener('DOMContentLoaded', function () {
    B.Modal.init();
    B.UI.init();
    B.Kai.init();
    B.Tabs.init();            // al final: emite el primer «tabchange» cuando todo está listo
    document.addEventListener('click', onClick);
  });
})(window.Blog);
