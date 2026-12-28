/* El barrio a oscuras. Se anda solo y no se acaba: calles de las afueras de Londres (tiendas cerradas, bloques, basura), callejón trasero, pasillo, cuerpo, puerta, y otra vez la calle.
   Todo es una red de nodos e hilos (barrio.js) y solo se ve lo que toca una onda de sonido. Las esquinas tapan de verdad: ni se ve ni se oye bien lo que hay detrás.
   Coordenadas de cada tramo: x (metros a la derecha del centro), y (altura), u (metros andados dentro del tramo). */
const QUIETO = matchMedia('(prefers-reduced-motion: reduce)').matches;
function monta(raiz, hecho) {
  const { NT, TR, LARGO, T, ox, oz, mundo, local, camino, ritmo, mod, CORTE } = Recorrido, G90 = Math.PI / 2, tope1 = (v, a, b) => Math.max(a, Math.min(b, v));
  // Lo que va con quien camina, con el volumen, la reverb y los efectos de /admin
  const A = Ajustes.de, suelto = (id, o) => { const a = A(id); return Motor.suena(id, { ...o, vol: a.mudo ? 0 : (o.vol ?? 1) * a.vol, eco: (o.eco ?? .15) * a.reverb, tono: (o.tono ?? 1) * a.tono, fx: a }); }, fondo = (h, v, t) => h.vol(A(h.id).mudo ? 0 : v * A(h.id).vol, t);

  const { Q, charcos, nMira, nOjo, giraHoja } = barrio(), ojo = J => mod(J, NT) === NT - 1;

  /* ---------- Estado ---------- */
  let pos = 1, x = 0, giro = 0, alza = -.04, oGiro = 0, oAlza = -.04, andado = 0, pie = 1, muda = false, abre = 0, vuelta = 0, quieto = 9, dedo = false, vel = 0, latia = 0, tecla = 0, anda = true, marcha = 1, brasa = 0, reloj = 0, cam = { X: 0, Z: 0, h: 0, x: 0, u: 0 };
  const cerrada = J => mod(J, NT) === NT - 1 && !(abre > 0 && Math.floor(J / NT) === vuelta); // la puerta al final del tramo J
  // Desde (x0,u0) en el tramo J, ¿se llega en línea recta al punto (X,Z) del tramo J2, o lo tapa la esquina?
  function llega(J, x0, u0, J2, X, Z) {
    if (J === J2) return true; const t = T(J), ida = J2 === J + 1; if (!ida && J2 !== J - 1) return false; const [px, pu] = local(J, X, Z), g = ida ? t.giro : t.antes;
    if (!g) { const borde = ida ? t.len : 0, hueco = mod(Math.min(J, J2), NT) === NT - 1 ? .55 : 1.15, k = (borde - u0) / (pu - u0); return Math.abs(x0 + k * (px - x0)) < hueco; }
    if (px * g <= t.a || x0 * g >= t.a) return true; const k = (g * t.a - x0) / (px - x0), cu = u0 + k * (pu - u0); return ida ? cu >= t.len - t.aLuego : cu <= t.aAntes;
  }
  const paso = (J, J2) => { if (J === J2) return true; const a = Math.min(J, J2); return Math.abs(J - J2) === 1 && !cerrada(a); };
  const sitios = Ajustes.situados();
  const ondas = [], TENUE = .07, onda = (J, ox_, y, u, alcance, fuerza, c, propia, tap = propia) => { if (!tap) fuerza *= TENUE; /* sin golpe de bastón, apenas un rastro */ const [X, Z] = mundo(J, ox_, u); ondas.push({ J, x: ox_, u, X, y, Z, r: 0, alcance, fuerza, c, propia, tap, toca: new Set(), vistas: new Set() }); };
  const vivos = new Map(), lluvia = suelto('lluvia', { bucle: true, vol: .36 }), pecho = ['latido', 'respiracion'].map(id => suelto(id, { bucle: true, vol: 0, eco: 0 })); let radio = null, lugar = '';
  const define = (h, a, d, esquinas) => { const q = comoSuena(a, d, esquinas); h.paso(q.paso); h.vol(q.vol, .15); h.eco(q.eco); return q.nitido; };
  const foco = () => Math.max(L.c.width * .55, L.c.height * .72), raton = { x: 0, y: 0 };
  function golpea() {
    const t = T(cam.J), f = foco(), xc = raton.x / f, yc = -raton.y / f, h = cam.h + giro - t.g, s = Math.sin(h), c = Math.cos(h), sp = Math.sin(alza), cp = Math.cos(alza), zc = cp - yc * sp;
    const dx = zc * s + xc * c, dy = sp + yc * cp, du = zc * c - xc * s, n = Math.hypot(dx, dy, du); let k = 1e9, que = 'suelo'; if (dy < 0) k = 1.6 / -dy;
    if (dx && t.lugar !== 'cuerpo') { const l = Math.sign(dx), q = (l * t.a - cam.x) / dx, u = cam.u + du * q; if (q > 0 && q < k && u > l * t.antes * t.aAntes && u < t.len - l * t.giro * t.aLuego) { k = q; que = 'pared'; } }
    const fondo = t.giro ? t.len + t.aLuego : cerrada(cam.J) ? t.len : 1e9; if (du > 0 && (fondo - cam.u) / du < k) { k = (fondo - cam.u) / du; que = t.giro ? 'pared' : 'puerta'; }
    if (k * n > 4.8) { k = 2.2 / n; que = 'suelo'; } const libre = t.lugar === 'cuerpo' ? 99 : t.a, X = tope1(cam.x + dx * k, -libre, libre), Y = que === 'suelo' ? .05 : Math.max(.05, 1.6 + dy * k), U = cam.u + du * k, [mx, mz] = mundo(cam.J, X, U);
    const mojado = que === 'suelo' && charcos.some(([i, a, b, r]) => i === t.i && Math.hypot(a - X, b - U) < r), id = mojado ? 'g_charco' : que === 'pared' ? t.pared : que === 'puerta' ? 'g_madera' : 'baston';
    suelto(id, { vol: 1.3, pos: [mx, Y, -mz], eco: t.eco, tono: .9 + Math.random() * .2, ref: 2.4 }); if (id !== 'baston') suelto('baston', { vol: .4, pos: [mx, Y, -mz], eco: t.eco, ref: 2.4 });
    onda(cam.J, X, Y, U, 19, 1, mojado ? AGUA : LUNA, true); hecho('golpe');
  }
  /* La luz de un punto se apunta una sola vez, cuando la onda va a llegarle; la gráfica la enciende a su hora y la apaga sola (red.js). */
  let fuerza = 0, une = 0, tono = 0; const lee = (h, m, t) => { let a = h[m], k = h[m + 1]; if (t < a) { a = h[m + 2]; k = h[m + 3]; } const r = k % 8, e = Math.exp(-.5 * Math.max(0, t - a)); fuerza = r % 4 / 2 * e; une = r >= 4 ? Math.min(1, .35 + r % 4 / 2) * e : 0; tono = k / 8 | 0; };
  const pon = (h, m, t, v, c, n) => { if (h[m] <= reloj) { h[m + 2] = h[m]; h[m + 3] = h[m + 1]; } h[m] = t; h[m + 1] = c * 8 + (n ? 4 : 0) + Math.min(.999, v) * 2; };
  function llegaOnda(o, dt) { // celdas a las que llega la onda en esta imagen
    const r0 = o.r, v = o.propia ? 11 : 7; o.r += dt * v;
    for (let j = o.J - 1; j <= o.J + 1; j++) {
      if (j < 0 || Math.abs(j - cam.J) > 1 || !paso(o.J, j)) continue; const i0 = mod(j, NT), q = Q[i0], p = q.p, h = R3.luz[i0], X = o.X - ox(j), Z = o.Z - oz(j), bx = ox(j), bz = oz(j);
      for (const c of q.celdas) { const l = Math.hypot(c.x - X, c.z - Z) - c.r; if (l > o.r || l > o.alcance || o.vistas.has(c)) continue; o.vistas.add(c); let algo = false;
        for (let i = c.ini, m = i * 4; i < c.fin; i++, m += 4) { const dx = p[m] - X, dy = p[m + 1] - o.y, dz = p[m + 2] - Z, d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d >= o.alcance) continue; const w = o.fuerza * (1 - d / o.alcance), t = reloj + Math.max(0, d - r0) / v; lee(h, m, t); if (o.tap || w > fuerza && une < .05) { if (j !== o.J && !llega(o.J, o.x, o.u, j, p[m] + bx, p[m + 2] + bz)) continue; pon(h, m, t, Math.max(w, fuerza), w > fuerza ? o.c : tono, o.tap); algo = true; } }
        if (algo) { R3.toca(i0, c.ini, c.fin); const w = o.fuerza * (1 - Math.max(0, l) / o.alcance), fin = reloj + .5 + 2 * Math.log(Math.max(1.1, w * 160)); c.hasta = Math.max(c.hasta, fin); if (o.tap) c.hilos = Math.max(c.hilos, reloj + 8.5); } }
    }
  }
  // De un tramo, qué trozos hay que dibujar: los encendidos (o todos, en el cuerpo) que caen delante de la cámara
  function trozos(j, todo, h) {
    const q = Q[mod(j, NT)], X = cam.X - ox(j), Z = cam.Z - oz(j), s = Math.sin(h), c = Math.cos(h), sa = Math.abs(Math.sin(alza)), tg = L.c.width / 2 / foco(), sec = Math.hypot(1, tg), puntos = [], hilos = [];
    for (const k of q.celdas) { const vivo = todo || k.hasta > reloj, une = k.hilos > reloj; if (!vivo && !une) continue; const dx = k.x - X, dz = k.z - Z, z = dx * s + dz * c, x = Math.abs(dx * c - dz * s), r = k.r + .9, alto = Math.max(Math.abs(k.y0 - 1.6), Math.abs(k.y1 - 1.6)) * sa; if (z + r + alto < 0 || x > tg * (z + alto) + r * sec) continue;
      if (vivo) { const n = puntos.length; if (n && k.ini - puntos[n - 1] < 500) puntos[n - 1] = k.fin; else puntos.push(k.ini, k.fin); } if (une && k.e1 > k.e0) { const n = hilos.length; if (n && k.e0 - hilos[n - 1] < 250) hilos[n - 1] = k.e1; else hilos.push(k.e0, k.e1); } }
    return { puntos, hilos };
  }
  let ticS = 0, ticM = 0, ticR = 0;
  const L = lienzo(raiz, (L, dt) => {
    reloj += dt;
    // mirar
    quieto += dt; if (tecla) oGiro = tope1(oGiro + tecla * dt * 1.6, -1.9, 1.9); if (dedo && quieto > 2.5) { oGiro *= Math.exp(-dt * .7); oAlza += (-.04 - oAlza) * dt * .7; }
    const sigue = 1 - Math.exp(-dt * 7); giro += (oGiro - giro) * sigue; alza += (oAlza - alza) * sigue;
    // andar: siempre; cada lugar más deprisa, y más despacio al llegar a la puerta
    const fin = LARGO * (vuelta + 1), falta = fin - pos, c0 = camino(pos), t = T(c0.J), meta = anda ? ritmo(falta, t.v) * marcha : 0; vel += (meta - vel) * Math.min(1, dt * (anda ? 1.6 : 4)); if (!anda && vel < .01) vel = 0; pos += vel * dt; andado += vel * dt;
    const c1 = camino(pos), recto = (t.lugar === 'cuerpo' || Math.abs(c1.h - T(c1.J).g) < .01) && falta > 5 ? 1 : 0; x += (Math.sin(giro) * Math.min(.9, t.a - .6) * recto - x) * dt * .8;
    cam = { J: c1.J, h: c1.h, X: c1.X + x * Math.cos(c1.h), Z: c1.Z - x * Math.sin(c1.h) }; [cam.x, cam.u] = local(cam.J, cam.X, cam.Z); const J = cam.J, h = cam.h + giro, por = (a, b) => mundo(J, a, b);
    if (t.lugar !== lugar && !muda) { lugar = t.lugar; fondo(lluvia, t.ll[0], 1); lluvia.paso(t.ll[1]); const d = lugar === 'cuerpo'; fondo(pecho[0], d ? 1.5 : 0, d ? 1.6 : .3); fondo(pecho[1], d ? 1.1 : 0, d ? 1.6 : .3); }
    if (andado > .78) { andado = 0; pie = -pie; if (!muda) { const bajo = t.lugar === 'pasillo' || t.lugar === 'cuerpo'; suelto(bajo ? 'baston' : 'pisada', { vol: bajo ? .12 : .34, pos: [cam.X + pie * .2 * Math.cos(cam.h), 0, -cam.Z + pie * .2 * Math.sin(cam.h)], eco: t.eco * .5, tono: (bajo ? .4 : .85) + Math.random() * .2 }); onda(J, cam.x, 0, cam.u, 3.4, .5, t.lugar === 'cuerpo' ? SANGRE : AGUA); } }
    // la puerta: la radio se corta en seco, silencio, se abre y es otra vez la calle
    const JP = vuelta * NT + NT - 1, [pX, pZ] = mundo(JP, 0, T(JP).len), dP = Math.hypot(pX - cam.X, pZ - cam.Z);
    if (dP < A('radio').radio && !radio && !muda) radio = Motor.suena('radio', { bucle: true, vol: 0, paso: 240, tono: A('radio').tono, fx: A('radio'), cada: A('radio').cada, pos: [pX, A('radio').y, -pZ], eco: .1 }); if (radio && (ticR -= dt) < 0) { ticR = .07; define(radio, A('radio'), dP, JP - J); }
    if (falta < CORTE && !muda) { muda = true; for (const q of [radio, lluvia, ...pecho]) q?.vol(0, .003); radio?.parar(.02); radio = null; vivos.forEach(q => q.parar(.01)); vivos.clear(); ondas.length = 0; }
    if (falta < 1.25 && muda && !abre) { abre = .001; suelto('g_madera', { vol: .7, pos: [pX, 1, -pZ], tono: .6 }); fondo(lluvia, .36, 1.5); lluvia.paso(16000); lugar = 'calle'; }
    if (abre > 0) { abre = Math.min(1, abre + dt * .55); giraHoja((1 - (1 - abre) ** 2) * 1.75); }
    if (pos > fin + 4) { vuelta++; muda = false; abre = 0; giraHoja(0); }
    Motor.oyente(cam.X, 1.6, -cam.Z, Math.sin(h), -Math.cos(h));
    // sonidos del recorrido
    ticS += dt; if (ticS > .07 || muda) { const pasa = ticS, abiertos = new Set(); ticS = 0; if (!muda || abre > 0) for (let j = J - 4; j <= J + 4; j++) { if (j < 0) continue; let libre = true; for (let q = Math.min(j, J); q < Math.max(j, J); q++) if (cerrada(q)) libre = false; if (!libre) continue; sitios.forEach(id => {
      const a = A(id); if (a.puerta || a.tramo !== mod(j, NT)) return; const [X, Z] = mundo(j, a.x, a.u), d = Math.hypot(X - cam.X, Z - cam.Z); if (d > a.radio) return; const k = j + id; abiertos.add(k); let q = vivos.get(k);
      if (!q) { q = Motor.suena(id, { bucle: true, vol: 0, paso: 240, tono: a.tono, fx: a, pos: [X, a.y, -Z], cada: a.cada, alGolpe: a.bucle ? null : () => onda(j, a.x, a.y, a.u, 6.5, .95, a.color) }); Object.assign(q, { j, a, X, Z, prox: Math.random() }); vivos.set(k, q); }
      q.nitido = define(q, a, d, Math.abs(j - J)); if (a.bucle && !a.mudo && (q.prox -= pasa) < 0) { const e = q.nivel(); q.prox = .5 + Math.random() * .5; if (e > .1) onda(j, a.x, a.y, a.u, 2 + e * 4.5, .35 + e * .6, a.color); }
    }); } vivos.forEach((q, k) => { if (!abiertos.has(k)) { q.parar(1); vivos.delete(k); } }); }
    const qP = Q[NT - 1]; if (radio && (radio.prox = (radio.prox ?? 0) - dt) < 0) { radio.prox = .45; onda(JP, 0, 1.4, T(JP).len - .1, 2.4 + radio.nivel() * 6, 1, SODIO); }
    if (t.lugar === 'cuerpo' && !muda) { const n = pecho[0].nivel(); if (n > .5 && latia <= .5) onda(J, cam.x, 1.25, cam.u, 17, .95, SANGRE); latia = n; }
    const veo = []; for (let j = J - 1; j <= J + 1; j++) if (j >= 0 && paso(J, j)) veo.push(j);
    if ((ticM -= dt) < 0) { ticM = .12; const h = R3.luz[NT - 1], on = radio && !muda, w = on ? .1 + radio.nivel() * .08 : 0, k = qP.celdas[qP.celdas.length - 1]; if (on || muda && !abre) { for (let i = nMira, m = i * 4; i < qP.n; i++, m += 4) { lee(h, m, reloj); if (!on) h[m + 1] = h[m + 3] = 0; else if (fuerza < w) pon(h, m, reloj, w, SODIO, false); } R3.toca(NT - 1, nMira, qP.n); k.hasta = Math.max(k.hasta, reloj + 2); } }
    // las ondas encienden lo que tocan
    for (let k = ondas.length - 1; k >= 0; k--) {
      const o = ondas[k]; llegaOnda(o, dt);
      if (o.propia) vivos.forEach((q, n) => { if (o.toca.has(n)) return; const d = Math.hypot(q.X - o.X, q.Z - o.Z); if (d < o.r && d < 8) { o.toca.add(n); const a = q.a; if (!a.bucle) define(Motor.suena(q.id, { vol: 0, tono: a.tono, fx: a, pos: [q.X, a.y, -q.Z] }), a, d, Math.abs(q.j - J)); onda(q.j, a.x, a.y, a.u, 6, 1, a.color, false, true); } });
      if (o.r > o.alcance) ondas.splice(k, 1);
    }
    // dibujar
    // brasa: el cuerpo nunca está del todo a oscuras, late; se apaga con el silencio de antes de la puerta
    const late = pecho[0].nivel(); brasa += ((t.lugar === 'cuerpo' && !muda ? .75 + Math.min(1, late) * .6 : 0) - brasa) * Math.min(1, dt * (muda ? 5 : 3));
    const tc = T(J), asoma = tope1((cam.u - 7) / 7, 0, 1), capas = veo.map(j => {
      const i = mod(j, NT), tj = T(j), vivo = tj.lugar === 'cuerpo', niebla = vivo && j >= J, ida = j > J, g = ida ? tc.giro : tc.antes, uCam = ida ? cam.u - tc.len : cam.u;
      return { i, bx: ox(j), bz: oz(j), brasa: vivo ? brasa : 0, ...trozos(j, vivo && brasa > .01, h), ve: { modo: [j === J ? 0 : 1, niebla ? 1 : 0, nOjo], marco: [ox(J) + tc.X, oz(J) + tc.Z, tc.c, tc.sn], esq: [g, tc.a, ida ? tc.len - tc.aLuego : tc.aAntes, ida ? 1 : 0], corte: [cam.x, cam.u, ida ? tc.len : 0, mod(Math.min(J, j), NT) === NT - 1 ? .55 : 1.15], marco2: [tj.sn, tj.c], nervio: [ox(j) + tj.X, oz(j) + tj.Z, uCam, j === J ? asoma : 0] } };
    });
    R3.dibuja({ x: cam.X, y: 1.6 + (QUIETO ? 0 : Math.sin(andado / .78 * Math.PI) * .025), z: cam.Z, h, alza, f: foco(), d: L.d, t: QUIETO ? 0 : reloj, ahora: reloj, late: QUIETO ? 0 : Math.min(1, late) * brasa * 2 }, capas);
  }, 2), R3 = red(L.c, Q); R3.calienta();
  // Ratón: basta con moverlo. Dedo: arrastrar mira, tocar golpea.
  const C = L.c; C.tabIndex = 0; C.setAttribute('role', 'application'); C.setAttribute('aria-label', 'Barrio a oscuras. Se anda solo. Las flechas izquierda y derecha miran a los lados y la barra espaciadora golpea con el bastón.'); C.focus();
  let p = null, recorrido = 0; const apunta = e => { raton.x = (e.clientX - L.w / 2) * L.d; raton.y = (e.clientY - L.h / 2) * L.d; };
  C.onpointermove = e => {
    if (e.pointerType === 'mouse') { apunta(e); const u = e.clientX / L.w * 2 - 1, v = e.clientY / L.h * 2 - 1; oGiro = Math.sign(u) * Math.abs(u) ** 1.3 * 1.9; oAlza = -v * .5; recorrido += Math.abs(e.movementX) + Math.abs(e.movementY); if (recorrido > 200) hecho('mira'); return; }
    if (!p || p.id !== e.pointerId) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.m += Math.hypot(dx, dy); p.x = e.clientX; p.y = e.clientY; if (p.m > 10) { oGiro = tope1(oGiro - dx * .007, -1.9, 1.9); oAlza = tope1(oAlza + dy * .004, -.6, .6); quieto = 0; if (p.m > 60) hecho('mira'); }
  };
  C.onpointerdown = e => { if (e.pointerType === 'mouse') { if (e.button === 0) { apunta(e); golpea(); } return; } if (p) return; dedo = true; C.setPointerCapture(e.pointerId); p = { id: e.pointerId, x: e.clientX, y: e.clientY, m: 0 }; };
  C.onpointerup = e => { if (!p || p.id !== e.pointerId) return; if (p.m <= 10) { apunta(e); golpea(); } p = null; quieto = 0; }; C.onpointercancel = () => p = null; C.oncontextmenu = e => e.preventDefault();
  addEventListener('keydown', e => { if (e.target.closest?.('button')) return; if (e.key === ' ') { e.preventDefault(); if (!e.repeat) { raton.x = 0; raton.y = L.c.height * .2; golpea(); } } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); tecla = e.key === 'ArrowLeft' ? -1 : 1; hecho('mira'); } }); addEventListener('keyup', e => { if (e.key.startsWith('Arrow')) tecla = 0; });
  setTimeout(() => onda(0, 0, .05, 2, 19, 1, LUNA), 500); // un primer eco para situarse
  window.CALLE = { largo: LARGO, camino, get pos() { return pos; }, set pos(v) { pos = v; }, get anda() { return anda; }, get vel() { return vel; }, get giro() { return giro; }, get cam() { return cam; }, get puntos() { return Q.reduce((a, q) => a + q.n, 0); }, get sonidos() { return [...vivos.values()].map(q => [q.id, q.nitido]); } }; // para probar: CALLE.pos = 145 salta cerca de la puerta
  return { anda: v => anda = v, marcha: v => marcha = v, foco: () => C.focus() };
}
