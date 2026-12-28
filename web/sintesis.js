/* Bocetos de cada sonido, calculados muestra a muestra. Se sustituyen con "archivo" en sonidos.js. */
window.Sintesis = (() => {
  const SR = 32000, TAU = Math.PI * 2;
  let s = 7;
  const semilla = n => { s = n * 7919 + 13; };
  const R = (a = 0, b = 1) => { s = (s * 1664525 + 1013904223) >>> 0; return a + (b - a) * s / 4294967296; };
  const nuevo = d => new Float32Array(Math.round(d * SR));
  const ruido = (d, a = 1) => { const x = nuevo(d); for (let i = 0; i < x.length; i++) x[i] = R(-a, a); return x; };
  function bi(x, tipo, f, q = .7) {
    const w = TAU * Math.min(f, SR * .45) / SR, c = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al;
    let b0, b1, b2;
    if (tipo === 'lp') { b1 = 1 - c; b0 = b2 = b1 / 2; }
    else if (tipo === 'hp') { b1 = -(1 + c); b0 = b2 = -b1 / 2; }
    else { b0 = al; b1 = 0; b2 = -al; }
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < x.length; i++) {
      const v = x[i], y = (b0 * v + b1 * x1 + b2 * x2 + 2 * c * y1 - (1 - al) * y2) / a0;
      x2 = x1; x1 = v; y2 = y1; y1 = y; x[i] = y;
    }
    return x;
  }
  const lp = (x, f, q) => bi(x, 'lp', f, q), hp = (x, f, q) => bi(x, 'hp', f, q), bp = (x, f, q) => bi(x, 'bp', f, q);
  const suma = (a, b, g = 1, t = 0) => { const o = Math.round(t * SR); for (let i = Math.max(0, -o); i < b.length && i + o < a.length; i++) a[i + o] += b[i] * g; return a; };
  const env = (x, f) => { for (let i = 0; i < x.length; i++) x[i] *= f(i / SR); return x; };
  const satura = (x, g) => { for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * g); return x; };
  /* Golpe resonante: modos [frecuencia, amplitud, caída en segundos] */
  function golpe(x, t, modos, g = 1) {
    const o = Math.round(t * SR);
    for (const [f, a, d] of modos) {
      const n = Math.min(x.length - o, Math.round(d * 6 * SR)), w = TAU * f / SR, k = Math.exp(-1 / (d * SR));
      let e = a * g;
      for (let i = 0; i < n; i++) { x[o + i] += Math.sin(w * i) * e * Math.min(1, i / 24); e *= k; }
    }
  }
  function soplo(x, t, d, f, q, g) {
    const n = bp(ruido(d * 6), f, q); env(n, u => Math.exp(-u / d) * Math.min(1, u * 400)); suma(x, n, g, t);
  }
  /* Burbuja de agua: un tono corto que sube */
  function gota(x, t, f, g = 1, d = .03) {
    const o = Math.round(t * SR); let fase = 0;
    for (let i = 0; i < d * 7 * SR && o + i < x.length; i++) {
      const u = i / SR; fase += TAU * f * (1 + u * 9) / SR; x[o + i] += Math.sin(fase) * Math.exp(-u / d) * g * Math.min(1, i / 16);
    }
  }
  function tono(x, t, d, f, g, arm = [1]) {
    const o = Math.round(t * SR), n = Math.min(d * SR, x.length - o);
    for (let i = 0; i < n; i++) {
      const u = i / SR; let v = 0;
      for (let h = 0; h < arm.length; h++) v += arm[h] * Math.sin(TAU * f * (h + 1) * u);
      x[o + i] += v * g * Math.min(1, u * 150, (d - u) * 150);
    }
  }
  /* Un idioma que no existe: fuente glotal y tres formantes que se mueven */
  const VOC = [[730, 1190, 2540], [500, 1800, 2500], [290, 2250, 2950], [480, 900, 2450], [320, 800, 2250], [620, 1500, 2450]];
  function habla(d, f0 = 120, vel = 1, sem = 1) {
    semilla(sem);
    const x = nuevo(d), F = [500, 1500, 2500], T = [500, 1500, 2500], B = [80, 110, 160], G = [1, .55, .25];
    const c = [0, 0, 0], r2 = [0, 0, 0], g = [0, 0, 0], y1 = [0, 0, 0], y2 = [0, 0, 0];
    let fase = 0, i = 0, quedan = 5, tonoF = f0, amp = 0;
    while (i < x.length) {
      const pausa = quedan-- <= 0;
      if (pausa) quedan = Math.floor(R(4, 11));
      const n = Math.round((pausa ? R(.25, .7) : R(.1, .22)) / vel * SR), v = VOC[Math.floor(R(0, 6))];
      const cons = R(), obj = f0 * R(.82, 1.28), fin = Math.min(x.length, i + n), ini = i;
      for (let k = 0; k < 3; k++) T[k] = v[k];
      for (; i < fin; i++) {
        const u = (i - ini) / n;
        tonoF += (obj - tonoF) * .0006;
        const meta = pausa ? 0 : Math.min(1, u * 5) * Math.min(1, (1 - u) * 6 + .15);
        amp += (meta - amp) * .006;
        if (!(i & 31)) for (let k = 0; k < 3; k++) {
          F[k] += (T[k] - F[k]) * .05; const r = Math.exp(-Math.PI * B[k] / SR);
          c[k] = 2 * r * Math.cos(TAU * F[k] / SR); r2[k] = r * r; g[k] = (1 - r) * G[k] * 3;
        }
        fase += tonoF / SR; if (fase >= 1) fase -= 1;
        const e = (fase < .6 ? Math.sin(Math.PI * fase / .6) ** 2 - .3 : -.3) * amp + R(-.05, .05) * amp;
        let o = 0;
        for (let k = 0; k < 3; k++) { const y = g[k] * e + c[k] * y1[k] - r2[k] * y2[k]; y2[k] = y1[k]; y1[k] = y; o += y; }
        if (!pausa && cons < .45 && u < .3) o += R(-.12, .12) * (1 - u / .3);
        x[i] = o;
      }
    }
    return nivela(x, .2);
  }
  function nivela(x, rms = .12, pico = .9) {
    let e = 0, m = 0; for (const v of x) { e += v * v; m = Math.max(m, Math.abs(v)); }
    const g = Math.min(rms / (Math.sqrt(e / x.length) || 1), pico / (m || 1));
    for (let i = 0; i < x.length; i++) x[i] *= g; return x;
  }
  /* Funde la cola con el principio para que el bucle no tenga costura */
  function cose(x, f = .5) {
    const n = Math.round(f * SR), L = x.length - n, y = x.slice(0, L);
    for (let i = 0; i < n; i++) { const a = i / n; y[i] = x[i] * Math.sqrt(a) + x[L + i] * Math.sqrt(1 - a); }
    return y;
  }
  const METAL = [[412, .5, .05], [787, 1, .06], [1371, .8, .04], [2213, .5, .03], [3480, .3, .015]];
  const B = {
    lluvia() {
      const d = 8.5, x = bp(ruido(d, .5), 3200, .5), imp = nuevo(d);
      for (let i = 0; i < d * 260; i++) imp[Math.floor(R(0, imp.length))] += R() ** 3 * R(-9, 9);
      for (const [f, a] of METAL) suma(x, bp(imp.slice(), f, 14), a * 2.4);
      return nivela(cose(x), .1);
    },
    trafico() {
      const d = 12.5, x = lp(ruido(d, 6), 170), h = bp(ruido(d), 1300, .6);
      env(h, t => .15 + Math.exp(-((t - 3) ** 2) / 1.2) + .7 * Math.exp(-((t - 8.6) ** 2) / .7));
      return nivela(cose(suma(x, h, .9)), .12);
    },
    tren() {
      const d = 14, x = lp(ruido(d, 5), 220);
      for (let t = .2; t < d - .4; t += .74) for (const o of [0, .13]) golpe(x, t + o, [[92, 1.6, .06], [310, .6, .03], [1150, .25, .02]], .9);
      suma(x, bp(ruido(d), 2900, 9), .5);
      return nivela(env(x, t => .06 + Math.sin(Math.PI * t / d) ** 2), .14);
    },
    sirena() {
      const d = 10, x = nuevo(d); let f = 0;
      for (let i = 0; i < x.length; i++) { const t = i / SR; f += TAU * (780 + 330 * Math.sin(TAU * t / 5 - 1.5)) / SR; x[i] = (Math.sin(f) + .4 * Math.sin(2 * f)) * (.55 + .45 * Math.sin(TAU * t / d)); }
      return nivela(cose(suma(lp(x, 1000), lp(ruido(d), 400), .3)), .07);
    },
    megafonia() {
      const d = 9, v = nuevo(d); golpe(v, .1, [[660, .5, .35], [1320, .15, .2]]); golpe(v, .65, [[523, .5, .5], [1046, .15, .3]]);
      suma(v, habla(5.6, 185, .85, 31), 1.6, 1.8); const x = satura(bp(v, 1300, .9), 3), y = x.slice();
      for (let k = 1; k < 5; k++) suma(y, x, .5 ** k, .27 * k);
      return nivela(y, .11);
    },
    semaforo() { const x = nuevo(6); for (let t = 0; t < 2.9; t += .125) tono(x, t, .05, 1900, .5, [1, .2, .3]); for (let t = 3; t < 5.9; t += .75) tono(x, t, .06, 950, .4, [1, 0, .3]); return nivela(x, .06); },
    farola() {
      const x = nuevo(6); tono(x, 0, 6, 100, .5, [1, .7, .5, .35, .4, .2, .3, .1, .2]); env(x, t => .8 + .2 * Math.sin(TAU * t / 3));
      for (let i = 0; i < 26; i++) { const t = 2.2 + R(0, .8); soplo(x, t, .006, 4200, 1, R(1, 5)); } return nivela(x, .07);
    },
    obra() { const x = nuevo(8); for (const t of [.2, .85, 1.5, 2.15, 4.4, 5.05, 5.7]) { golpe(x, t + R(0, .03), [[523, .6, .16], [1410, .8, .2], [2730, .5, .12], [4100, .3, .06]], R(.7, 1)); soplo(x, t, .02, 900, .8, 1.4); golpe(x, t + .31, [[523, .6, .1], [1410, .8, .1]], .16); } return nivela(lp(x, 3800), .08); },
    perro() {
      const x = nuevo(1.9); for (const [t, k] of [[.02, 1], [.42, .9], [1.15, 1.1]]) {
        const n = nuevo(.24); let f = 0; for (let i = 0; i < n.length; i++) { const u = i / n.length; f += (430 * k - 210 * u) / SR; n[i] = ((f % 1) * 2 - 1 + R(-.7, .7)) * Math.sin(Math.PI * Math.min(1, u * 1.15 + .04)) ** 1.5; }
        suma(x, bp(n.slice(), 780 * k, 2.5), 1.6, t); suma(x, bp(n, 1500 * k, 3), .8, t);
      } return nivela(x, .16);
    },
    pisada() { const x = nuevo(.6); golpe(x, 0, [[85, .8, .03]]); soplo(x, .005, .035, 1500, .6, 2); soplo(x, .07, .06, 3300, .8, .8); for (let i = 0; i < 7; i++) gota(x, R(.03, .3), R(500, 1700), R(.05, .22), .015); return nivela(x, .13); },
    pasos() { const x = nuevo(5.2), p = B.pisada(), q = B.pisada(); for (let i = 0; i < 8; i++) suma(x, i % 2 ? p : q, R(.7, 1), i * .65 + R(0, .03)); return nivela(x, .1); },
    persiana() {
      const x = nuevo(3); let t = .02; while (t < 1.75) { golpe(x, t, METAL.map(([f, a, d]) => [f * R(.8, 1.25), a, d]), R(.3, .8)); soplo(x, t, .015, 2600, .7, 1.2); t += R(.025, .06); }
      golpe(x, 1.82, [[74, 3, .12], [205, 2, .14], [610, 1.4, .2], [1290, .8, .16]], 1.3); soplo(x, 1.82, .09, 1100, .5, 5); return nivela(x, .17);
    },
    lata() {
      const x = nuevo(2.8); let t = .01, g = 1, p = .34;
      while (t < 2.2 && g > .03) { const k = R(.93, 1.08); golpe(x, t, [[1130 * k, .8, .05], [2360 * k, 1, .07], [3890 * k, .7, .05], [6100 * k, .3, .02]], g); soplo(x, t, .008, 3000, .7, g * 1.5); t += p * R(.8, 1.15); p *= .86; g *= .84; } return nivela(x, .13);
    },
    timbre() { const x = nuevo(1.8); for (let t = 0; t < .95; t += .031) golpe(x, t, [[1960, .5, .16], [2440, .4, .12], [5230, .2, .05]], .5); return nivela(x, .13); },
    golpes() { const x = nuevo(2.2); for (const [t, g] of [[.02, .8], [.27, .9], [.5, 1], [1.2, 1.2]]) { golpe(x, t, [[96, 1.6, .06], [187, 1, .05], [420, .5, .025]], g); soplo(x, t, .012, 700, .6, 2 * g); } return nivela(x, .16); },
    llaves() { const x = nuevo(1.6); for (let i = 0; i < 26; i++) golpe(x, R(0, 1) ** 1.3, [[R(3300, 4300), .5, .05], [R(5600, 7600), .6, .04], [R(8500, 11500), .3, .03]], R(.2, 1)); return nivela(x, .1); },
    radio() {
      const d = 11.5, x = satura(bp(habla(d, 112, 1.15, 5), 1500, 1.1), 7), n = hp(ruido(d, .5), 1500); let q = 0;
      env(x, t => .35 + .65 * (Math.sin(t * 1.7) * Math.sin(t * .63 + 1) > -.15)); env(n, t => .16 + .25 * Math.abs(Math.sin(t * .9)) ** 6);
      suma(x, n, .9); for (let i = 0; i < x.length; i++) { q += TAU * (1500 + 700 * Math.sin(i / SR * .8)) / SR; x[i] += Math.sin(q) * .035; }
      return nivela(cose(x), .11);
    },
    emisora() { // el dial entre dos emisoras: una voz que va y viene, un trozo de canción, silbidos y ruido
      const d = 13.5, n = R(20, 900) | 0, f = R(98, 190), v = R(.9, 1.3), esc = [0, 2, 3, 7, 8, 12], raiz = R(210, 330), a = R(.5, .9), b = R(0, 6), x = bp(habla(d, f, v, n), 1300, 1), m = nuevo(d); for (let t = .2; t < d - .5; t += .29) if (R() > .25) golpe(m, t, [[raiz * 2 ** (esc[R(0, 6) | 0] / 12), .5, .16], [raiz * 2, .1, .06]], R(.4, 1));
      const dial = t => .5 + .5 * Math.sin(t * a + b); env(x, t => dial(t) ** 2); env(m, t => (1 - dial(t)) ** 2); suma(x, bp(m, 1200, .8), .55); satura(x, 5); const r = hp(ruido(d, .5), 1100); env(r, t => .12 + .55 * (4 * dial(t) * (1 - dial(t))) ** 4 + (R() < .0006 ? 3 : 0)); suma(x, r, .8); let q = 0; for (let i = 0; i < x.length; i++) { const t = i / SR; q += TAU * (900 + 2300 * dial(t * 1.7 + n)) / SR; x[i] += Math.sin(q) * .05 * (4 * dial(t) * (1 - dial(t))) ** 2; }
      return nivela(cose(lp(x, 3600)), .11);
    },
    avion() { const d = 17, x = lp(ruido(d, 6), 260), h = ruido(d), y = nuevo(d); suma(x, bp(h.slice(), 700, .6), .8); let q = 0; for (let i = 0; i < y.length; i++) { const t = i / SR, k = 1 / (1 + Math.exp((t - 8.5) * .9)); q += TAU * (620 + 420 * k) / SR; y[i] = Math.sin(q) * .12 + Math.sin(q * 1.51) * .06; } suma(x, y); suma(x, bp(ruido(d), 2100, .8), .35); return nivela(env(x, t => .05 + Math.exp(-((t - 8.5) ** 2) / 11)), .15); },
    zorro() { const x = nuevo(2.6); for (const [t, d] of [[.05, .55], [.85, .7], [1.8, .5]]) { const n = nuevo(d); let f = 0; for (let i = 0; i < n.length; i++) { const u = i / n.length; f += (690 + 330 * Math.sin(Math.PI * u) + 60 * Math.sin(u * 90)) / SR; n[i] = ((f % 1) * 2 - 1 + R(-.8, .8)) * Math.sin(Math.PI * Math.min(1, u * 1.2 + .02)); } suma(x, bp(n.slice(), 1500, 1.8), 1, t); suma(x, bp(n, 2900, 2.5), .6, t); } return nivela(x, .11); },
    tele() {
      const d = 12, x = habla(d, 205, 1.35, 9); suma(x, habla(d, 118, 1.1, 17), .7); env(x, t => t > 7.6 && t < 10.5 ? .12 : 1);
      [523, 659, 784, 1047, 784, 1047].forEach((f, i) => golpe(x, 7.8 + i * .17, [[f, .4, .3], [f * 2, .15, .2]]));
      const pub = bp(ruido(1.9), 1500, .5); env(pub, t => Math.sin(Math.PI * t / 1.9) * (.6 + .4 * Math.sin(t * 60))); suma(x, pub, .5, 9);
      return nivela(lp(x, 2600), .11);
    },
    voces() { const d = 11.5, x = habla(d, 105, .95, 21); suma(x, habla(d, 215, 1.2, 44), .9); suma(x, habla(d, 140, 1.05, 63), .5); return nivela(cose(lp(lp(x, 620), 900)), .13); },
    nevera() { const x = nuevo(6); tono(x, 0, 6, 50, .5, [1, .8, .35, .5, .1, .2]); suma(x, lp(ruido(6), 500), .5); env(x, t => .85 + .15 * Math.sin(TAU * t * 1.5)); return nivela(x, .09); },
    reloj() { const x = nuevo(4); for (let i = 0; i < 8; i++) { golpe(x, i * .5, [[i % 2 ? 2100 : 2750, .8, .012], [i % 2 ? 900 : 1150, .6, .018], [5200, .3, .006]]); soplo(x, i * .5, .004, 4000, .8, 1.5); } return nivela(x, .06); },
    gotera() { const x = nuevo(6.4); for (const t of [.1, 1.35, 2.5, 2.72, 4, 5.2]) { gota(x, t, R(620, 1100), .8, .035); golpe(x, t, [[1540, .25, .12], [2870, .2, .08]], .8); } return nivela(x, .07); },
    respiracion() {
      const d = 8.4, x = nuevo(d), a = bp(ruido(d), 1500, .9), b = bp(ruido(d), 620, .8), e = (t, i, f) => t > i && t < f ? Math.sin(Math.PI * (t - i) / (f - i)) ** 1.4 : 0;
      env(a, t => e(t % 4.2, .1, 1.6)); env(b, t => e(t % 4.2, 1.9, 3.9)); suma(x, a, .8); suma(x, b, 1.2); return nivela(x, .11);
    },
    latido() { const x = nuevo(3.6); for (let i = 0; i < 4; i++) { golpe(x, i * .9 + .02, [[52, 1.5, .07], [84, .8, .04], [130, .3, .025]]); golpe(x, i * .9 + .31, [[66, 1, .05], [104, .6, .03]], .75); } return nivela(x, .2); },
    zumbido() { const x = nuevo(6); tono(x, 0, 6, 5600, .1); tono(x, 0, 6, 5607, .08); suma(x, lp(ruido(6, 4), 90), .8); env(x, t => .7 + .3 * Math.sin(TAU * t / 6)); return nivela(x, .06); },
    estatica() { const d = 6.5, x = hp(ruido(d, .4), 700); for (let i = 0; i < 90; i++) soplo(x, R(0, d - .1), .003, R(1500, 6000), 1, R(1, 6)); env(x, t => .75 + .25 * Math.sin(t * 7) * Math.sin(t * 2.3)); return nivela(cose(x), .08); },
    baston() { const x = nuevo(.4); golpe(x, 0, [[1240, 1, .012], [2380, .7, .009], [410, .8, .02], [3900, .3, .005]]); soplo(x, 0, .005, 3000, .6, 3); return nivela(x, .16); },
    trueno() { const d = 6, x = lp(ruido(d, 6), 130); suma(x, lp(ruido(d, 3), 420), .5); return nivela(env(x, t => Math.min(1, t * 5) * Math.exp(-t / 1.5) * (.6 + .4 * Math.sin(t * 9 + Math.sin(t * 3) * 3))), .2); },
    // Una gota sobre cada material (versión "La chapa")
    g_chapa() { const x = nuevo(.7); golpe(x, 0, METAL.map(([f, a, d]) => [f * R(.9, 1.12), a, d * 1.9])); soplo(x, 0, .004, 3500, .7, 2); return nivela(x, .12); },
    g_charco() { const x = nuevo(.5); soplo(x, 0, .006, 2500, .6, .8); gota(x, .012, R(520, 900), 1, .035); gota(x, .07, R(900, 1500), .4, .02); return nivela(x, .11); },
    g_latas() { const x = nuevo(.8), k = R(.85, 1.2); golpe(x, 0, [[1130 * k, .7, .09], [2360 * k, 1, .13], [3890 * k, .6, .08], [6100 * k, .25, .03]]); return nivela(x, .1); },
    g_cristal() { const x = nuevo(1), k = R(.92, 1.1); golpe(x, 0, [[2090 * k, .8, .11], [3310 * k, .6, .09], [5480 * k, .4, .05]]); soplo(x, 0, .003, 6000, .8, 1.5); return nivela(x, .08); },
    g_lona() { const x = nuevo(.4); golpe(x, 0, [[R(130, 180), 1.5, .035], [R(290, 370), .8, .02]]); soplo(x, 0, .012, 1000, .6, 2.5); return nivela(x, .14); },
    g_madera() { const x = nuevo(.4), k = R(.88, 1.15); golpe(x, 0, [[365 * k, 1.2, .035], [810 * k, .8, .02], [1530 * k, .4, .01]]); return nivela(x, .13); },
  };
  return { SR, haz(id) { let h = 0; for (const c of id) h = h * 31 + c.charCodeAt(0) | 0; semilla(Math.abs(h) % 9973); return B[id.replace(/\d+$/, '')](); }, ids: Object.keys(B) };
})();
