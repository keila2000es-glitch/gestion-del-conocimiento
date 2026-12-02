/* ==========================================================================
   modal.js — Ventanas modales accesibles
   · Fondo semitransparente · animación de apertura/cierre · botón de cierre
   · Cierre con clic fuera y con Escape · foco atrapado y restaurado
   · Contenido desde <template id="..."> o ficha bibliográfica generada
   ========================================================================== */
(function (B) {
  'use strict';

  const Modal = (B.Modal = {});
  let root, dialog, body, lastFocus = null, closeTimer = null, isOpen = false, downOnBackdrop = false;
  const BACKGROUND = 'header.hero, nav.tabs, main, footer, .kai-widget, .to-top, .skip';

  function build() {
    root = document.createElement('div');
    root.className = 'modal-backdrop';
    root.hidden = true;
    root.innerHTML =
      '<div class="modal" role="dialog" aria-modal="true" tabindex="-1">' +
      '<button class="modal-close" type="button" aria-label="Cerrar ventana">×</button>' +
      '<div class="modal-body"></div></div>';
    document.body.appendChild(root);
    dialog = B.$('.modal', root);
    body = B.$('.modal-body', root);

    B.$('.modal-close', root).addEventListener('click', () => Modal.close());
    // Cierre al hacer clic fuera (se exige que el clic empiece y termine en el fondo)
    root.addEventListener('mousedown', (e) => { downOnBackdrop = e.target === root; });
    root.addEventListener('click', (e) => { if (e.target === root && downOnBackdrop) Modal.close(); });
    // Escape y trampa de foco
    document.addEventListener('keydown', (e) => {
      if (!isOpen) return;
      if (e.key === 'Escape') { e.preventDefault(); Modal.close(); return; }
      if (e.key === 'Tab') {
        const f = B.$$('a[href],button:not([disabled]),[tabindex]:not([tabindex="-1"])', dialog).filter((n) => n.offsetParent !== null);
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === dialog)) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  function setBackgroundInert(on) {
    B.$$(BACKGROUND).forEach((el) => { if (on) el.setAttribute('inert', ''); else el.removeAttribute('inert'); });
  }

  /** Abre el modal con un fragmento de DOM. */
  Modal.show = function (fragment, trigger) {
    clearTimeout(closeTimer);
    if (!isOpen) lastFocus = trigger || document.activeElement;
    body.replaceChildren(fragment);
    const title = B.$('.modal-title', body);
    if (title) { title.id = 'modal-title'; dialog.setAttribute('aria-labelledby', 'modal-title'); }
    if (B.Kai) B.Kai.bindImages(body);

    const sw = window.innerWidth - document.documentElement.clientWidth;   // evita saltos al ocultar la barra de scroll
    if (!isOpen && sw > 0) document.body.style.paddingRight = sw + 'px';
    document.body.classList.add('modal-open');
    setBackgroundInert(true);
    root.hidden = false;
    dialog.scrollTop = 0;
    void root.offsetWidth;                      // fuerza reflujo para animar la entrada
    root.classList.add('open');
    isOpen = true;
    B.$('.modal-close', root).focus({ preventScroll: true });
    B.emit('modalopen', {});
  };

  /** Abre un modal a partir de <template id="...">. */
  Modal.openTemplate = function (id, trigger) {
    const tpl = document.getElementById(id);
    if (!tpl) return;
    Modal.show(tpl.content.cloneNode(true), trigger);
  };

  /** Ficha bibliográfica generada a partir de un <li> de referencias. */
  Modal.openRef = function (li, trigger) {
    const text = B.$('.ref-text', li);
    const cite = text.textContent.replace(/\s+/g, ' ').trim();
    const title = (B.$('em', text) || { textContent: cite }).textContent.trim();
    const link = B.$('a', text);
    const wrap = document.createElement('div');
    wrap.innerHTML =
      '<span class="tag">Referencia bibliográfica</span>' +
      '<h3 class="modal-title">' + B.esc(title) + '</h3>' +
      '<blockquote>' + B.esc(cite) + '</blockquote>' +
      '<dl><dt>Tipo</dt><dd>' + B.esc(li.dataset.type || '—') + '</dd>' +
      '<dt>Autoría</dt><dd>' + B.esc(li.dataset.author || '—') + '</dd>' +
      '<dt>Año</dt><dd>' + B.esc(li.dataset.year || '—') + '</dd></dl>' +
      '<div class="modal-actions"></div>';
    const actions = B.$('.modal-actions', wrap);
    const copy = document.createElement('button');
    copy.type = 'button'; copy.className = 'btn small'; copy.textContent = 'Copiar cita';
    copy.addEventListener('click', () => B.copy(cite));
    actions.appendChild(copy);
    if (link) {
      const a = document.createElement('a');
      a.className = 'btn small outline'; a.href = link.href; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Abrir recurso ↗';
      actions.appendChild(a);
    }
    Modal.show(wrap, trigger);
  };

  /** Cierra con animación. opts.restore=false evita devolver el foco al disparador. */
  Modal.close = function (opts) {
    if (!isOpen) return;
    opts = opts || {};
    isOpen = false;
    root.classList.remove('open');
    const finish = () => {
      root.hidden = true; body.replaceChildren();
      document.body.classList.remove('modal-open'); document.body.style.paddingRight = '';
      setBackgroundInert(false);
      if (opts.restore !== false && lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
      lastFocus = null;
    };
    if (B.reduced() || opts.instant) finish(); else closeTimer = setTimeout(finish, 300);
    if (opts.instant) { clearTimeout(closeTimer); }
  };
  Modal.isOpen = () => isOpen;

  Modal.init = build;
})(window.Blog);
