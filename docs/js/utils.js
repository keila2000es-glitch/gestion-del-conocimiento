/* ==========================================================================
   utils.js — Utilidades compartidas (espacio de nombres global: window.Blog)
   Se usan scripts clásicos (no módulos ES) para que el sitio funcione al abrir
   index.html directamente desde el disco, sin servidor local.
   ========================================================================== */
(function (B) {
  'use strict';

  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');

  B.$  = (sel, ctx) => (ctx || document).querySelector(sel);
  B.$$ = (sel, ctx) => Array.from((ctx || document).querySelectorAll(sel));

  /** ¿La persona prefiere menos movimiento? */
  B.reduced = () => mq.matches;
  B.scrollBehavior = () => (B.reduced() ? 'auto' : 'smooth');

  /** Almacenamiento de sesión tolerante a fallos (modo privado, bloqueos, etc.). */
  B.store = {
    get(key, fallback) {
      try { const v = sessionStorage.getItem('univalle:' + key); return v === null ? fallback : JSON.parse(v); }
      catch (e) { return fallback; }
    },
    set(key, value) {
      try { sessionStorage.setItem('univalle:' + key, JSON.stringify(value)); } catch (e) { /* sin persistencia */ }
    }
  };

  /** Eventos propios del blog (desacoplan los módulos entre sí). */
  B.emit = (name, detail) => document.dispatchEvent(new CustomEvent('blog:' + name, { detail }));
  B.on   = (name, fn)     => document.addEventListener('blog:' + name, (e) => fn(e.detail));

  /** Mensaje breve tipo «toast». */
  let toastTimer;
  B.toast = function (msg) {
    const el = B.$('#toast'); if (!el) return;
    el.textContent = msg; el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  };

  /** Copia texto al portapapeles (con alternativa para file://). */
  B.copy = function (text) {
    const done = () => B.toast('Cita copiada al portapapeles');
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, () => fallback());
    } else { fallback(); }
    function fallback() {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0;top:0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { B.toast('No se pudo copiar'); }
      ta.remove();
    }
  };

  /** Escapa texto para insertarlo como HTML. */
  B.esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
})(window.Blog = window.Blog || {});
