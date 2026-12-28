/* Lienzo a pantalla completa que se ajusta solo. Si el equipo no llega a unas 40 imágenes por segundo, baja la resolución poco a poco; si bajarla no ayuda (ahorro de batería, por ejemplo), la deja como estaba. */
function lienzo(raiz, dibuja, maxDpr = 2) {
  const c = document.createElement('canvas'); raiz.append(c); let vivo = true, antes = performance.now(), w, h, d, tope = maxDpr, suma = 0, n = 0, previa = 0, fija = false;
  const mide = () => { d = Math.min(tope, devicePixelRatio || 1); w = raiz.clientWidth; h = raiz.clientHeight; c.width = w * d; c.height = h * d; L.w = w; L.h = h; L.d = d; };
  const L = { c, w: 0, h: 0, d: 1, fin() { vivo = false; ro.disconnect(); } }, ro = new ResizeObserver(() => cambia = true); let cambia = false; ro.observe(raiz); mide();
  const paso0 = (function paso(t) { if (!vivo) return; const real = t - antes, dt = Math.min(.05, Math.max(0, real / 1000)); antes = t; if (L.vuelo) suma = n = 0; else if (real < 400) { suma += real; if (++n === 60) { const m = suma / n; if (previa) { if (m > previa.m * .92) { tope = previa.d; fija = true; mide(); } previa = 0; } if (!fija && m > 25 && d > .85) { previa = { m, d }; tope = Math.max(.8, d * .8); mide(); } suma = n = 0; } } if (cambia) { cambia = false; mide(); } if (L.w && L.h) dibuja(L, dt, t / 1000); requestAnimationFrame(paso); }); requestAnimationFrame(paso0);
  return L;
}
