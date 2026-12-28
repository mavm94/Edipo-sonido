/* Lienzo a pantalla completa que se ajusta solo. Si el equipo no llega a unas 40 imágenes por segundo, baja la resolución poco a poco. */
function lienzo(raiz, dibuja, maxDpr = 2) {
  const c = document.createElement('canvas'); raiz.append(c); let vivo = true, antes = performance.now(), w, h, d, tope = maxDpr, suma = 0, n = 0;
  const mide = () => { d = Math.min(tope, devicePixelRatio || 1); w = raiz.clientWidth; h = raiz.clientHeight; c.width = w * d; c.height = h * d; L.w = w; L.h = h; L.d = d; };
  const L = { c, w: 0, h: 0, d: 1, fin() { vivo = false; ro.disconnect(); } }, ro = new ResizeObserver(mide); ro.observe(raiz); mide();
  const paso0 = (function paso(t) { if (!vivo) return; const real = t - antes, dt = Math.min(.05, Math.max(0, real / 1000)); antes = t; if (real < 400) { suma += real; if (++n === 50) { if (suma / n > 25 && d > .65) { tope = Math.max(.6, d * .8); mide(); } suma = n = 0; } } if (L.w && L.h) dibuja(L, dt, t / 1000); requestAnimationFrame(paso); }); requestAnimationFrame(paso0);
  return L;
}
