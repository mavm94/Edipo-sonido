/* PORTADA: el título EDIPO / REY hecho de puntos e hilos en 3D, con el mismo motor de la calle (red.js). Flota delante de la calle apagada, con el hueco entre las dos palabras a la altura de los ojos:
   al entrar, las palabras se separan y la cámara pasa por en medio. calle.js mueve la cámara; aquí solo se hacen las letras y su luz. */
const Portada = (() => {
  const FIRMA = ['de Manu Velasquez,', 'exploración sonora.'], OJO = 1.6, Z = -4, LEJOS = 9, BRILLO = .8, K = 1e9, az = (a, b) => a + Math.random() * (b - a), ANCHOS = ['ultra-condensed', 'condensed', 'normal', 'expanded', 'extra-expanded'];
  const pinc = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const letrasListas = Promise.race([Promise.all(ANCHOS.flatMap(k => [500, 700].map(p => document.fonts.load(`${p} ${k} 100px Anybody`, 'EDIPOREY')))).catch(() => 0), new Promise(r => setTimeout(r, 2500))]);

  /* Un renglón que llena la caja [x0, y0, x1, y1] (metros), con el ancho de letra que menos se deforme */
  function renglon(txt, [x0, y0, x1, y1], peso, aire) {
    const S = 300, prop = (x1 - x0) / (y1 - y0); let mejor = null;
    for (const k of ANCHOS) { const f = `${peso} ${k} ${S}px Anybody, sans-serif`; pinc.font = f; const l = [...txt].map(c => { const m = pinc.measureText(c); return { c, w: m.width + S * aire, izq: m.actualBoundingBoxLeft, der: m.actualBoundingBoxRight }; }), alto = pinc.measureText('E').actualBoundingBoxAscent, w = l.reduce((a, q) => a + q.w, 0), d = Math.abs(Math.log(w / alto / prop)); if (!mejor || d < mejor.d) mejor = { f, l, alto, w, d }; }
    const { f, l, alto, w } = mejor, fin = l[l.length - 1], ini = -l[0].izq, ex = (x1 - x0) / (w - fin.w + fin.der - ini), ey = (y1 - y0) / alto; let p = 0; return l.map(q => { const o = { c: q.c, f, S, x: x0 + (p - ini) * ex, y: y0, ex, ey, an: q.w }; p += q.w; return o; });
  }
  /* Un renglón pequeño, con una letra sencilla y en su forma natural: ocupa de x0 a x1 y cuelga de y. Devuelve también dónde se apoya */
  function linea(txt, x0, x1, y) {
    const S = 110; pinc.font = `400 ${S}px "Helvetica Neue", Helvetica, Arial, sans-serif`; const f = pinc.font, l = [...txt].map(c => { const m = pinc.measureText(c); return { c, w: m.width + S * .05, izq: m.actualBoundingBoxLeft, der: m.actualBoundingBoxRight }; }), fin = l[l.length - 1], w = l.reduce((a, q) => a + q.w, 0), ini = -l[0].izq, e = (x1 - x0) / (w - fin.w + fin.der - ini), pie = y - pinc.measureText('d').actualBoundingBoxAscent * e; let p = 0;
    return { pie, alto: S * e, l: l.map(q => { const o = { c: q.c, f, S, x: x0 + (p - ini) * e, y: pie, ex: e, ey: e, an: q.w }; p += q.w; return o; }) };
  }
  /* De una letra a puntos: borde delante y detrás, malla por dentro y polvo. Con fondo 0 queda plana */
  function letra(o, G, { paso, fondo, malla, polvo }) {
    const m = 32, W = Math.ceil(o.an + m * 2 + 16), H = Math.ceil(o.S * 1.3), base = o.S; pinc.canvas.width = W; pinc.canvas.height = H; pinc.font = o.f; pinc.fillStyle = '#fff'; pinc.fillText(o.c, m, base); const im = pinc.getImageData(0, 0, W, H).data, en = (x, y) => im[(y * W + x) * 4 + 3] > 127;
    const borde = [], dentro = []; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (en(x, y)) (en(x - 1, y) && en(x + 1, y) && en(x, y - 1) && en(x, y + 1) ? dentro : borde).push([o.x + (x - m) * o.ex, o.y + (base - y) * o.ey]);
    const elige = (l, r) => { const R = new Map(), s = []; for (const [q] of l.map(q => [q, Math.random()]).sort((a, b) => a[1] - b[1])) { const a = Math.floor(q[0] / r), b = Math.floor(q[1] / r); let ok = true; for (let i = -1; i < 2 && ok; i++) for (let j = -1; j < 2 && ok; j++) for (const p of R.get(a + i + ',' + (b + j)) || []) if (Math.hypot(p[0] - q[0], p[1] - q[1]) < r) { ok = false; break; } if (!ok) continue; const k = a + ',' + b; R.has(k) ? R.get(k).push(q) : R.set(k, [q]); s.push(q); } return s; };
    const pon = (x, y, z, fino) => (G.P.push([x, y, z, fino, fondo ? 1 - .72 * z / fondo : 1]), G.P.length - 1);
    const cerca = (l, r, n) => { const s = new Map(); l.forEach((q, i) => { const c = []; l.forEach((p, j) => { const d = Math.hypot(q.x - p.x, q.y - p.y); if (j !== i && d < r) c.push([d, j]); }); c.sort((a, b) => a[0] - b[0]); for (const [, j] of c.slice(0, n)) s.set(Math.min(i, j) * 1e5 + Math.max(i, j), [Math.min(i, j), Math.max(i, j)]); }); return s.values(); };
    const B = elige(borde, paso), del = B.map(([x, y]) => ({ x, y, i: pon(x, y, 0) })), det = fondo ? B.map(([x, y]) => pon(x, y, fondo)) : null;
    for (const [a, b] of cerca(del, paso * 2.1, 2)) { G.E.push(del[a].i, del[b].i); if (det) G.E.push(det[a], det[b]); } if (det) for (let i = 0; i < B.length; i += 2) G.E.push(del[i].i, det[i]);
    for (const [x, y] of borde) { if (Math.random() < polvo) pon(x, y, 0, 1); if (fondo && Math.random() < polvo * .45) pon(x, y, fondo, 1); if (fondo && Math.random() < polvo * .12) pon(x, y, az(0, fondo), 1); }
    const M = elige(dentro, malla).map(([x, y]) => ({ x, y, i: pon(x, y, az(0, fondo * .5)) })), T = M.concat(del); for (const [a, b] of cerca(T, malla * 2, 3)) if (a < M.length || b < M.length) G.E.push(T[a].i, T[b].i); for (const [x, y] of dentro) if (Math.random() < polvo * .035) pon(x, y, az(0, fondo), 1);
  }
  /* El título para una pantalla en la que caben w × h metros */
  function haz(w, h) {
    const G = { P: [], E: [] }, vert = w < h * .9, H = h * (vert ? .42 : .64), a = Math.min(w * .46, H * 1.25), y = OJO - H / 2, m = H * .035, op = { paso: vert ? .08 : .12, fondo: vert ? .3 : .55, malla: vert ? .1 : .22, polvo: .5 }, peso = vert ? 500 : 700;
    renglon('EDIPO', [-a, OJO + m, a, y + H], peso, vert ? .05 : .1).forEach(o => letra(o, G, op)); const nP = G.P.length, nE = G.E.length / 2; renglon('REY', [-a, y, a, OJO - m], peso, .1).forEach(o => letra(o, G, op));
    let abajo = y - h * .035; for (const t of vert ? FIRMA : [FIRMA.join(' ')]) { const b = vert ? a : a * .8, r = linea(t, -b, b, abajo); r.l.forEach(o => letra(o, G, { paso: r.alto * .13, fondo: 0, malla: r.alto * .3, polvo: .45 })); abajo = r.pie - r.alto * .42; }
    const n = G.P.length, p = new Float32Array(Math.ceil(n / ANCHO) * ANCHO * 4); G.P.forEach(([x, y, z, fino], i) => p.set([x, y, z + Z, fino ? -1.012 : .022], i * 4));
    return { p, n, e: new Uint32Array(G.E), luz: G.P.map(q => q[4]), mitad: [nP, nE], a, abajo, prop: w / h };
  }
  // Luz fija: una hora de encendido que no llega nunca, así no se apaga
  const fijo = (q, i) => BRILLO * q.luz[i] * 2, enciende = (q, L) => { for (let i = 0; i < q.n; i++) L.set([K, 0, K, fijo(q, i)], i * 4); };
  // Una onda sale del hueco entre las palabras y enciende y une lo que toca
  const onda = (q, L, t) => { for (let i = 0, m = 0; i < q.n; i++, m += 4) { const D = Math.hypot(q.p[m], q.p[m + 1] - OJO, q.p[m + 2] - Z); luzQueda(L, m, t); L[m] = t + D / 8; L[m + 1] = 4 + Math.max(0, 1 - D / 15) * .98 * (.35 + .65 * q.luz[i]) * 2; } };
  // Lo que ya se ha apagado hasta su luz de siempre vuelve a ella
  const reposa = (q, L, t) => { let algo = false; for (let i = 0, m = 0; i < q.n; i++, m += 4) if (L[m] < t - .8 && L[m + 1] % 4 / 2 * Math.exp(-.5 * (t - L[m])) <= BRILLO * q.luz[i]) { L[m] = K; L[m + 1] = 0; L[m + 2] = K; L[m + 3] = fijo(q, i); algo = true; } return algo; };
  return { Z, LEJOS, listo: letrasListas, haz, enciende, onda, reposa };
})();
