/* ==========================================================================
   kai.js — KAI, el colibrí del conocimiento
   · Entrada con vuelo en el inicio · flotación continua
   · Mensajes breves (al hacer clic, al cambiar de sección y de vez en cuando)
   · Carga robusta de la imagen original (rutas alternativas + marcador)
   NO modifica la imagen de KAI: solo la muestra tal cual.
   ========================================================================== */
(function (B) {
  'use strict';

  const Kai = (B.Kai = {});

  /* ---------- Imagen: rutas alternativas por si el archivo tiene otro nombre ---------- */
  const SOURCES = [
    'assets/img/mascota_colibri.png',
    'assets/img/mascota_colibri.png.png',
    'assets/img/mascota_colibri.webp',
    'assets/img/mascota_colibri.jpg',
    'mascota_colibri.png',
    'mascota_colibri.png.png'
  ];
  let resolved = null;     // ruta que sí cargó
  let failed = false;      // ninguna ruta cargó → se usa un marcador "KAI"

  function placeholder(img) {
    const ph = document.createElement('span');
    ph.className = 'kai-placeholder kai-img';
    ph.textContent = 'KAI';
    if (img.alt) { ph.setAttribute('role', 'img'); ph.setAttribute('aria-label', img.alt); } else { ph.setAttribute('aria-hidden', 'true'); }
    img.replaceWith(ph);
  }
  function tryNext(img) {
    const i = Number(img.dataset.try || 0) + 1;
    if (resolved && img.getAttribute('src') !== resolved) { img.dataset.try = i; img.src = resolved; return; }
    if (i < SOURCES.length && !failed) { img.dataset.try = i; img.src = SOURCES[i]; return; }
    failed = true; placeholder(img);
  }
  Kai.bindImages = function (root) {
    B.$$('img[data-kai]', root || document).forEach((img) => {
      if (img.dataset.bound) return; img.dataset.bound = '1';
      if (failed) { placeholder(img); return; }
      if (resolved) img.src = resolved;
      img.addEventListener('load', () => { resolved = resolved || img.currentSrc || img.src; });
      img.addEventListener('error', () => tryNext(img));
      if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) tryNext(img);
    });
  };

  /* ---------- Mensajes ---------- */
  const TIPS = {
    general: [
      'Aprender, compartir y transformar.',
      'El conocimiento que se comparte se multiplica.',
      'Capturar, organizar, compartir y aplicar: un ciclo que nunca termina.',
      'No es solo tecnología, son personas.',
      'Cuando compartimos lo que sabemos, ganamos todos.',
      'Tu experiencia es el motor de este cambio.',
      '¿Sabías que gran parte del saber crítico vive en la experiencia de las personas? Se llama conocimiento tácito.'
    ],
    inicio: ['¡Hola! Soy KAI. Elige una sección y volemos juntos por el conocimiento de Univalle.', 'Toca las tarjetas, abre los términos subrayados y explora cada pestaña.'],
    saberes: ['Cuatro tipos de saber sostienen cada clase, laboratorio y proyecto comunitario.', 'Cuidar y compartir el conocimiento interno es la clave para un desarrollo más ágil.'],
    innovar: ['Innovar es convertir el conocimiento concentrado en pocas personas en servicios, procesos y proyectos nuevos.', 'Prueba el recorrido por etapas: de identificar a aplicar.'],
    problemas: ['Abre cada problema para ver su solución en cuatro pasos.', 'Las barras doradas muestran dónde hay más oportunidad de mejora.'],
    beneficios: ['Cuando compartimos lo que sabemos, crece nuestra Universidad.', 'Enseñar y aprender es tarea de todos.'],
    cambios: ['El valor del conocimiento está en compartirlo, aplicarlo y transformarlo.', 'El cambio se construye en equipo.']
  };

  let heroVisible = true, muted = false, idx = {}, hideTimer = null, announced = {};
  let widget, wBtn, wBubble, hBubble, hBtn, curTab = 'inicio';

  function nextTip(tab) {
    const pool = (TIPS[tab] || []).concat(TIPS.general);
    idx[tab] = ((idx[tab] === undefined ? -1 : idx[tab]) + 1) % pool.length;
    return pool[idx[tab]];
  }
  function showBubble(el, text) {
    B.$('.txt', el).textContent = text;
    el.classList.add('show');
    clearTimeout(hideTimer);
    hideTimer = setTimeout(hideAll, 9000);
  }
  function hideAll() { wBubble.classList.remove('show'); hBubble.classList.remove('show'); }

  /** KAI habla desde la mascota que esté visible (cabecera o flotante). */
  Kai.say = function (text) {
    hideAll();
    showBubble(heroVisible ? hBubble : wBubble, text);
  };

  function init() {
    widget = B.$('#kaiWidget'); wBtn = B.$('#kaiBtn'); wBubble = B.$('#kaiBubble');
    hBubble = B.$('#heroBubble'); hBtn = B.$('#kaiHero');
    muted = B.store.get('kaiMuted', false);
    const muteBtn = B.$('#kaiMute');
    const paintMute = () => { muteBtn.textContent = muted ? 'Activar consejos automáticos' : 'Silenciar consejos automáticos'; };
    paintMute();

    Kai.bindImages(document);

    // Clic en KAI → consejo (aunque estén silenciados los automáticos)
    [hBtn, wBtn].forEach((b) => b.addEventListener('click', () => Kai.say(nextTip(curTab))));
    B.$$('.x', document).forEach((x) => x.addEventListener('click', hideAll));
    muteBtn.addEventListener('click', () => { muted = !muted; B.store.set('kaiMuted', muted); paintMute(); if (muted) hideAll(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !B.Modal.isOpen()) hideAll(); });

    // Mascota flotante: aparece cuando la cabecera sale de pantalla
    const header = B.$('header.hero');
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((es) => {
        heroVisible = es[0].intersectionRatio > 0.35;
        widget.classList.toggle('is-hidden', heroVisible);
        if (heroVisible) wBubble.classList.remove('show'); else hBubble.classList.remove('show');
      }, { threshold: [0, 0.2, 0.35, 0.6] }).observe(header);
    } else { widget.classList.remove('is-hidden'); heroVisible = false; }

    // Mensaje según la sección (solo una vez por sección y sin interrumpir)
    B.on('tabchange', (d) => {
      curTab = d.id;
      if (d.initial || muted || announced[d.id] || B.Modal.isOpen()) return;
      announced[d.id] = true;
      setTimeout(() => { if (!B.Modal.isOpen()) Kai.say(nextTip(d.id)); }, 1400);
    });

    // Bienvenida tras el vuelo de entrada
    if (!muted && !B.reduced()) setTimeout(() => { if (heroVisible) Kai.say(TIPS.inicio[0]); }, 2400);

    // Consejo ocasional si la persona lleva un rato leyendo
    if (!B.reduced()) setInterval(() => {
      if (muted || document.hidden || B.Modal.isOpen() || heroVisible) return;
      Kai.say(nextTip(curTab));
    }, 45000);

    // Profundidad sutil: la mascota de la cabecera sigue ligeramente el cursor
    const stage = B.$('.kai-stage');
    if (stage && !B.reduced() && window.matchMedia('(pointer:fine)').matches) {
      header.addEventListener('mousemove', (e) => {
        const r = header.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        stage.style.transform = 'translate(' + (x * 14).toFixed(1) + 'px,' + (y * 10).toFixed(1) + 'px)';
      });
      header.addEventListener('mouseleave', () => { stage.style.transform = ''; });
      stage.style.transition = 'transform .4s ease-out';
    }
  }

  Kai.init = init;
})(window.Blog);
