/* ==========================================================
   Sáamex · script.js
   Vanilla JS + rAF. anime.js (opcional) solo para contadores.
   ========================================================== */

// Número de WhatsApp (único lugar). Si queda vacío, el envío y el botón flotante se ocultan.
const WHATSAPP_NUMERO = "526644332378";

(() => {
  'use strict';

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const html = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fino = window.matchMedia('(pointer: fine)').matches;
  const vh = () => window.innerHeight || html.clientHeight;

  /* ---------- WhatsApp ---------- */
  const hayWA = Boolean(WHATSAPP_NUMERO && String(WHATSAPP_NUMERO).trim());
  if (!hayWA) html.classList.add('sin-wa');
  const urlWA = (msg) => `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(msg)}`;
  $$('[data-wa]').forEach((a) => {
    if (!hayWA) return; // sin número: el enlace conserva su ancla a #contacto
    a.href = urlWA(a.getAttribute('data-wa'));
    a.target = '_blank';
    a.rel = 'noopener';
  });

  /* ---------- Cargador ---------- */
  const carg = $('#cargador');
  if (carg) {
    html.classList.add('cargando');
    const pct = $('#cargPct');
    const t0 = performance.now();
    const dur = reduced ? 300 : 1200;
    const cuenta = (t) => {
      const p = clamp((t - t0) / dur);
      if (pct) pct.textContent = String(Math.round(p * 100)).padStart(3, '0') + '%';
      if (p < 1) requestAnimationFrame(cuenta);
    };
    requestAnimationFrame(cuenta);
    const fin = () => { carg.remove(); html.classList.remove('cargando'); };
    if (reduced) { setTimeout(fin, 400); }
    else {
      setTimeout(() => carg.classList.add('abre'), 1250);
      setTimeout(fin, 2200);
    }
    setTimeout(() => html.classList.remove('cargando'), 2600); // respaldo
  }

  /* ---------- Header, menú, barra de progreso ---------- */
  const cab = $('#cab');
  const burger = $('#burger');
  const menu = $('#menu');
  const setMenu = (abrir) => {
    if (!menu || !burger) return;
    menu.classList.toggle('abierto', abrir);
    burger.setAttribute('aria-expanded', String(abrir));
    burger.setAttribute('aria-label', abrir ? 'Cerrar menú' : 'Abrir menú');
    menu.setAttribute('aria-hidden', String(!abrir));
    html.classList.toggle('menu-abierto', abrir);
    document.body.style.overflow = abrir ? 'hidden' : '';
  };
  if (burger) {
    burger.addEventListener('click', () => setMenu(!menu.classList.contains('abierto')));
    $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
  }
  let lastY = window.scrollY;
  const barra = document.documentElement;

  /* ---------- Scrub: --p por sección ---------- */
  const pie = $('.pie');
  if (pie) pie.setAttribute('data-scrub', '');
  let scrubs = [];
  const hooks = {};
  const colectar = () => { scrubs = $$('[data-scrub]').map((el) => ({ el, last: -1, sticky: el.getAttribute('data-scrub') === 'sticky' })); };

  const actualizarScrub = () => {
    if (reduced) return;
    const H = vh();
    for (const s of scrubs) {
      const r = s.el.getBoundingClientRect();
      if (r.bottom < -H * 1.5 && s.last >= 0.999) continue;
      if (r.top > H * 2.5 && s.last >= 0 && s.last <= 0.001) continue;
      let p;
      if (s.sticky) {
        const rango = r.height - H;
        p = rango > 1 ? clamp(-r.top / rango) : clamp((H - r.top) / (H + r.height));
      } else {
        p = clamp((H - r.top) / (H + r.height));
      }
      if (Math.abs(p - s.last) < 0.0006) continue;
      s.last = p;
      s.el.style.setProperty('--p', p.toFixed(4));
      const h = hooks[s.el.id];
      if (h) h(p, s.el);
    }
  };

  let ticking = false;
  const alScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const y = window.scrollY;
      const total = Math.max(1, html.scrollHeight - vh());
      barra.style.setProperty('--prog', clamp(y / total).toFixed(4));
      if (cab && !(menu && menu.classList.contains('abierto'))) {
        if (y > 220 && y > lastY + 6) cab.classList.add('oculto');
        else if (y < lastY - 6 || y < 120) cab.classList.remove('oculto');
      }
      lastY = y;
      actualizarScrub();
      barrido();
    });
  };
  document.querySelector('.progreso i').style.transform = 'scaleX(var(--prog,0))';

  /* ---------- Revelados con respaldo por geometría ---------- */
  const rvs = $$('.rv');
  const mostrar = (el) => { if (!el.classList.contains('visto')) el.classList.add('visto'); };
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((ents) => {
      ents.forEach((e) => { if (e.isIntersecting) { mostrar(e.target); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    rvs.forEach((el) => io.observe(el));
  } else { rvs.forEach(mostrar); }
  function barrido() {
    const H = vh();
    for (const el of rvs) {
      if (el.classList.contains('visto')) continue;
      const r = el.getBoundingClientRect();
      if (r.height === 0 && r.width === 0) continue;
      if (r.top < H * 0.95 && r.bottom > 0) mostrar(el);
    }
  }
  setTimeout(barrido, 2000);
  setTimeout(barrido, 3500);

  /* ---------- Manifiesto: palabra por palabra ---------- */
  const manif = $('[data-palabras]');
  let palabras = [];
  if (manif) {
    const texto = manif.textContent.trim().split(/\s+/);
    manif.textContent = '';
    texto.forEach((w, i) => {
      const sp = document.createElement('span');
      sp.className = 'pal';
      sp.textContent = w;
      manif.appendChild(sp);
      if (i < texto.length - 1) manif.appendChild(document.createTextNode(' '));
      palabras.push(sp);
    });
    if (reduced) palabras.forEach((p) => p.classList.add('on'));
    hooks['nosotros'] = (p) => {
      const q = clamp((p - 0.12) / 0.38);
      const n = Math.round(q * palabras.length);
      palabras.forEach((w, i) => w.classList.toggle('on', i < n));
    };
  }

  /* ---------- Contadores ---------- */
  const contadores = $$('[data-cuenta]');
  const pintar = (el, v) => { el.textContent = (el.dataset.pre || '') + Math.round(v) + (el.dataset.suf || ''); };
  const contar = (el) => {
    if (el.dataset.hecho) return;
    el.dataset.hecho = '1';
    const meta = parseFloat(el.dataset.cuenta);
    if (reduced || meta === 0) { pintar(el, meta); return; }
    if (window.anime) {
      const o = { v: 0 };
      window.anime({ targets: o, v: meta, duration: 1800, easing: 'easeOutExpo', update: () => pintar(el, o.v) });
    } else {
      const t0 = performance.now();
      const paso = (t) => {
        const p = clamp((t - t0) / 1600);
        pintar(el, meta * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(paso);
      };
      requestAnimationFrame(paso);
    }
  };
  if ('IntersectionObserver' in window) {
    const ioC = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { contar(e.target); ioC.unobserve(e.target); } }), { threshold: 0.4 });
    contadores.forEach((c) => ioC.observe(c));
  }
  setTimeout(() => contadores.forEach((c) => { const r = c.getBoundingClientRect(); if (r.top < vh() && r.bottom > 0) contar(c); }), 2200);

  /* ---------- Hero: puerta en bucle ---------- */
  const marco = $('#heroPuerta');
  if (marco && !reduced) {
    const est = $('#heroEstado');
    const chip = $('.estado', marco);
    const btn = $('#heroRemoto');
    let pos = 0, target = 1, espera = 2400, last = performance.now(), visible = true, txt = '';
    const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
    const frame = (now) => {
      const dt = Math.min(64, now - last);
      last = now;
      if (visible && !document.hidden) {
        if (espera > 0) espera -= dt;
        else {
          pos += (target ? 1 : -1) * dt / 2800;
          if (pos >= 1) { pos = 1; espera = 2400; target = 0; }
          else if (pos <= 0) { pos = 0; espera = 2200; target = 1; }
        }
        marco.style.setProperty('--p', ease(pos).toFixed(4));
        const t = espera > 0 ? (pos >= 1 ? 'Abierta' : 'Cerrada') : (target ? 'Abriendo…' : 'Cerrando…');
        if (t !== txt) {
          txt = t;
          est.textContent = t;
          chip.classList.toggle('mueve', t.endsWith('…'));
          chip.classList.toggle('abierta', t === 'Abierta');
        }
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    if ('IntersectionObserver' in window) new IntersectionObserver((e) => { visible = e[0].isIntersecting; }).observe(marco);
    btn.addEventListener('click', () => { if (espera > 0) espera = 0; else target = target ? 0 : 1; });
  }

  /* ---------- Hero: red de señal (canvas) ---------- */
  const cv = $('#red');
  if (cv && cv.getContext) {
    const ctx = cv.getContext('2d');
    const hero = $('#inicio');
    let W = 0, Hh = 0, dpr = 1, nodos = [], vivo = true;
    const mouse = { x: -999, y: -999 };
    const crear = () => {
      const r = cv.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = r.width; Hh = r.height;
      cv.width = W * dpr; cv.height = Hh * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = W < 700 ? 28 : 70;
      nodos = Array.from({ length: n }, () => ({
        x: Math.random() * W, y: Math.random() * Hh,
        vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35,
        r: Math.random() * 1.6 + 1
      }));
    };
    const dibujar = (mover) => {
      ctx.clearRect(0, 0, W, Hh);
      for (const a of nodos) {
        if (mover) {
          const dx = mouse.x - a.x, dy = mouse.y - a.y, d = Math.hypot(dx, dy);
          if (d < 200 && d > 1) { a.vx += (dx / d) * 0.012; a.vy += (dy / d) * 0.012; }
          a.vx *= 0.995; a.vy *= 0.995;
          const v = Math.hypot(a.vx, a.vy);
          if (v > 0.8) { a.vx = (a.vx / v) * 0.8; a.vy = (a.vy / v) * 0.8; }
          if (v < 0.08) { a.vx += (Math.random() - 0.5) * 0.04; a.vy += (Math.random() - 0.5) * 0.04; }
          a.x += a.vx; a.y += a.vy;
          if (a.x < -10) a.x = W + 10; else if (a.x > W + 10) a.x = -10;
          if (a.y < -10) a.y = Hh + 10; else if (a.y > Hh + 10) a.y = -10;
        }
      }
      for (let i = 0; i < nodos.length; i++) {
        const a = nodos[i];
        ctx.fillStyle = 'rgba(92,225,255,.5)';
        ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, 6.2832); ctx.fill();
        for (let j = i + 1; j < nodos.length; j++) {
          const b = nodos[j], d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 130) {
            ctx.strokeStyle = `rgba(92,225,255,${(1 - d / 130) * 0.28})`;
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
      }
    };
    crear();
    if (reduced) { dibujar(false); }
    else {
      const loop = () => { if (vivo && !document.hidden) dibujar(true); requestAnimationFrame(loop); };
      requestAnimationFrame(loop);
      if ('IntersectionObserver' in window) new IntersectionObserver((e) => { vivo = e[0].isIntersecting; }).observe(hero);
      hero.addEventListener('pointermove', (e) => { const r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
      hero.addEventListener('pointerleave', () => { mouse.x = mouse.y = -999; });
    }
    let rt;
    window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { crear(); if (reduced) dibujar(false); }, 200); });
  }

  /* ---------- Anatomía: pasos ---------- */
  const anat = $('#anatomia');
  if (anat) {
    const pasos = $$('.paso', anat);
    hooks['anatomia'] = (p) => {
      const i = Math.min(3, Math.floor(p * 4));
      if (anat.dataset.paso !== String(i)) {
        anat.dataset.paso = String(i);
        pasos.forEach((el, k) => el.classList.toggle('activo', k === i));
      }
      anat.classList.toggle('fin', p > 0.92);
    };
  }

  /* ---------- Comparador de tonos ---------- */
  const cmp = $('#cmp');
  const rango = $('#cmpRango');
  if (cmp && rango) {
    let tocado = false, visibleC = true;
    const poner = (v) => cmp.style.setProperty('--x', v + '%');
    rango.addEventListener('input', () => { tocado = true; poner(rango.value); });
    ['pointerdown', 'focus', 'touchstart'].forEach((ev) => rango.addEventListener(ev, () => { tocado = true; }, { passive: true }));
    if (!reduced) {
      if ('IntersectionObserver' in window) new IntersectionObserver((e) => { visibleC = e[0].isIntersecting; }).observe(cmp);
      const t0 = performance.now();
      const osc = (t) => {
        if (!tocado) {
          if (visibleC) {
            const v = 50 + 30 * Math.sin(((t - t0) / 6000) * Math.PI * 2);
            poner(v.toFixed(2));
            rango.value = Math.round(v);
          }
          requestAnimationFrame(osc);
        }
      };
      requestAnimationFrame(osc);
    }
  }

  /* ---------- Obras: galería horizontal anclada ---------- */
  const obras = $('#obras');
  const configObras = () => {
    if (!obras || reduced) return;
    const track = $('.obras__track', obras);
    const vista = $('.obras__vista', obras);
    obras.classList.remove('obras--pin');
    obras.style.height = '';
    obras.removeAttribute('data-scrub');
    vista.scrollLeft = 0;
    if (window.innerWidth < 360) { colectar(); return; }
    obras.classList.add('obras--pin');
    const gx = parseFloat(getComputedStyle(track).paddingLeft) || 20;
    const rec = Math.max(0, track.scrollWidth + gx - vista.clientWidth);
    if (rec < 40) {
      obras.classList.remove('obras--pin');
    } else {
      obras.style.setProperty('--recorrido', rec + 'px');
      obras.style.height = `calc(100svh + ${rec}px)`;
      obras.setAttribute('data-scrub', 'sticky');
    }
    colectar();
    actualizarScrub();
  };

  /* ---------- Servicios: foco + inclinación ---------- */
  $$('.sv').forEach((c) => {
    c.addEventListener('pointermove', (e) => {
      const r = c.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      c.style.setProperty('--mx', x + 'px');
      c.style.setProperty('--my', y + 'px');
      if (fino && !reduced) {
        c.style.transition = 'transform .15s linear, box-shadow .4s';
        c.style.transitionDelay = '0ms';
        c.style.transform = `perspective(900px) rotateX(${((0.5 - y / r.height) * 8).toFixed(2)}deg) rotateY(${((x / r.width - 0.5) * 8).toFixed(2)}deg)`;
      }
    });
    c.addEventListener('pointerleave', () => { c.style.transform = ''; c.style.transition = ''; });
  });

  /* ---------- Cursor ---------- */
  const cur = $('.cursor');
  if (cur && fino && !reduced) {
    let cx = 0, cy = 0, tx = 0, ty = 0;
    window.addEventListener('pointermove', (e) => { tx = e.clientX; ty = e.clientY; cur.classList.add('vivo'); }, { passive: true });
    document.addEventListener('pointerleave', () => cur.classList.remove('vivo'));
    document.addEventListener('pointerover', (e) => { cur.classList.toggle('grande', Boolean(e.target.closest && e.target.closest('a,button,input,select,textarea,label'))); });
    const mover = () => {
      cx += (tx - cx) * 0.18; cy += (ty - cy) * 0.18;
      cur.style.transform = `translate(${cx.toFixed(1)}px,${cy.toFixed(1)}px)`;
      requestAnimationFrame(mover);
    };
    requestAnimationFrame(mover);
  }

  /* ---------- Formulario → WhatsApp ---------- */
  const form = $('#form');
  if (form) {
    const nota = $('#formNota');
    const ok = $('#formOk');
    if (!hayWA && nota) nota.hidden = false;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const nombreEl = $('#f-nombre');
      const campo = nombreEl.closest('.campo');
      const err = $('.err', campo);
      const nombre = nombreEl.value.trim();
      if (!nombre) {
        campo.classList.add('mal');
        err.hidden = false;
        nombreEl.focus();
        return;
      }
      campo.classList.remove('mal');
      err.hidden = true;
      if (!hayWA) { if (nota) nota.hidden = false; return; }
      const ciudad = $('#f-ciudad').value;
      const interes = $('#f-interes').value;
      const msg = $('#f-msg').value.trim();
      const texto = `Hola, soy ${nombre} de ${ciudad}. Me interesa: ${interes}. ${msg ? msg + ' ' : ''}Vi su página y quiero mi presupuesto gratis.`;
      window.open(urlWA(texto), '_blank', 'noopener');
      if (ok) ok.hidden = false;
    });
    $('#f-nombre').addEventListener('input', (e) => {
      if (e.target.value.trim()) { e.target.closest('.campo').classList.remove('mal'); $('.err', e.target.closest('.campo')).hidden = true; }
    });
  }

  /* ---------- Burbuja de WhatsApp ---------- */
  const bur = $('#waBurbuja');
  if (bur && hayWA) {
    let visto = false;
    try { visto = sessionStorage.getItem('saamex-wa') === '1'; } catch (e) { /* sin storage */ }
    if (!visto) setTimeout(() => { bur.hidden = false; }, 6000);
    $('#waCerrar').addEventListener('click', () => {
      bur.hidden = true;
      try { sessionStorage.setItem('saamex-wa', '1'); } catch (e) { /* sin storage */ }
    });
  }

  /* ---------- Arranque ---------- */
  window.addEventListener('scroll', alScroll, { passive: true });
  window.addEventListener('resize', () => {
    configObras();
    alScroll();
    barrido();
  });
  configObras();
  if (!obras || reduced) colectar();
  actualizarScrub();
  alScroll();
  barrido();
  window.addEventListener('load', () => { configObras(); alScroll(); setTimeout(barrido, 300); });
})();
