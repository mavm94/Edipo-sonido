/* Reproduce, coloca en el espacio y mide los sonidos. */
window.Motor = (() => {
  let ctx, salida, sala, medidor, velo, tapa, fuera, mudo = false;
  const listos = {}, vivos = new Set();
  const envolvente = b => { // volumen del sonido 50 veces por segundo, para mover los dibujos
    const d = b.getChannelData(0), p = Math.round(b.sampleRate / 50), e = new Float32Array(Math.ceil(d.length / p)); let m = 1e-6;
    for (let i = 0; i < e.length; i++) { let v = 0; for (let j = i * p, f = Math.min(d.length, j + p), s = d.length > 2e6 ? 24 : 4; j < f; j += s) v = Math.max(v, Math.abs(d[j])); e[i] = v; m = Math.max(m, v); }
    return e.map(v => v / m);
  };
  // Los bocetos se calculan en otro hilo; si el navegador no deja, en este
  let obrero = null; const esperan = new Map(); try { obrero = new Worker('obrero.js'); obrero.onmessage = ({ data }) => { esperan.get(data.id)?.(data.x); esperan.delete(data.id); }; obrero.onerror = () => { obrero = null; esperan.forEach(f => f()); esperan.clear(); }; } catch { }
  const aparte = id => new Promise(si => { esperan.set(id, si); obrero.postMessage(id); }).then(x => listos[id] = boceto(id, x));
  function boceto(id, x) {
    x ||= Sintesis.ids.includes(id.replace(/\d+$/, '')) ? Sintesis.haz(id) : new Float32Array(Sintesis.SR), b = new AudioBuffer({ length: x.length, sampleRate: Sintesis.SR, numberOfChannels: 1 });
    b.copyToChannel(x, 0); return { b, e: envolvente(b) };
  }
  // Un audio subido suele venir mucho más fuerte que los bocetos, y varios juntos se rompían: esto dice por cuánto multiplicarlo para que tenga su mismo nivel medio (sin contar los silencios). Mira una muestra de cada once, para no congelar la imagen
  function ganancia(b, medio = .12, pico = .9) {
    const d = Array.from({ length: b.numberOfChannels }, (_, i) => b.getChannelData(i)), T = Math.round(b.sampleRate * .4), t = []; let m = 0;
    for (let i = 0; i < b.length; i += T) { let e = 0, n = 0; for (const x of d) for (let j = i, f = Math.min(b.length, i + T); j < f; j += 11) { const v = x[j]; e += v * v; n++; if (v > m) m = v; else if (-v > m) m = -v; } t.push(e / n); }
    const corte = Math.max(...t) * .01, l = t.filter(e => e >= corte), r = Math.sqrt(l.reduce((a, e) => a + e, 0) / l.length); return r ? Math.min(medio / r, pico / m, 6) : 1;
  }
  // Devuelve el sonido ya, o una promesa si es un archivo que aún se carga
  function carga(id) {
    if (listos[id]) return listos[id];
    const propio = window.Ajustes?.blob(id), ruta = propio ? propio.name : window.Ajustes?.ruta(id) || window.SONIDOS[id]?.archivo;
    if (!ruta) return listos[id] = obrero && Sintesis.ids.includes(id.replace(/\d+$/, '')) ? aparte(id) : boceto(id);
    return listos[id] = (propio ? propio.arrayBuffer() : fetch(ruta).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }))
      .then(a => new Promise((si, no) => new OfflineAudioContext(1, 1, 44100).decodeAudioData(a, si, no)))
      .then(b => listos[id] = { b, e: envolvente(b), g: ganancia(b) })
      .catch(err => { console.warn(`No se pudo abrir "${ruta}" (${err.message || err}). Suena el boceto.`); return listos[id] = boceto(id); });
  }
  function despierta() {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      salida = ctx.createGain(); const c = ctx.createDynamicsCompressor(); medidor = ctx.createAnalyser(); medidor.fftSize = 1024;
      c.threshold.value = -16; c.ratio.value = 5;
      // Al final, una red para que nada pase del máximo: un limitador y una curva que solo dobla los picos por encima de 0,8
      const li = ctx.createDynamicsCompressor(), baja = ctx.createGain(), red = ctx.createWaveShaper(), cu = new Float32Array(4097); li.threshold.value = -6; li.knee.value = 0; li.ratio.value = 20; li.attack.value = .001; li.release.value = .12; baja.gain.value = .25 * 10 ** (-3.42 / 20); // el compresor del navegador sube 3,42 dB por su cuenta
      for (let i = 0; i < 4097; i++) { const v = (i / 2048 - 1) * 4, a = Math.abs(v); cu[i] = a < .8 ? v : Math.sign(v) * (.8 + .18 * Math.tanh((a - .8) / .18)); } red.curve = cu;
      velo = ctx.createGain(); tapa = ctx.createBiquadFilter(); tapa.type = 'lowpass'; tapa.frequency.value = 20000; fuera = c; salida.connect(tapa).connect(velo).connect(c).connect(li).connect(baja).connect(red).connect(medidor).connect(ctx.destination);
      sala = ctx.createConvolver(); const n = ctx.sampleRate * 2.4, ir = ctx.createBuffer(2, n, ctx.sampleRate);
      for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let y = 0; for (let i = 0; i < n; i++) { const t = i / n, a = .75 - .65 * t; y += ((Math.random() * 2 - 1) - y) * a; d[i] = y * (1 - t) ** 3.5; } }
      sala.buffer = ir; sala.connect(salida); salida.gain.value = mudo ? 0 : 1;
    }
    ctx.resume();
  }
  /* La entrada a la calle: durante unos segundos todo crece desde el silencio y se abre de apagado a nítido, como al salir de debajo del agua. Lo que se pida con «directo» no pasa por aquí */
  function entrada(seg) {
    const t = ctx.currentTime, n = 97, v = new Float32Array(n), f = new Float32Array(n); for (let i = 0; i < n; i++) { const k = i / (n - 1); v[i] = k ** 1.25; f[i] = 420 * 47.6 ** k; }
    velo.gain.value = 0; tapa.frequency.value = 420; velo.gain.setValueCurveAtTime(v, t, seg); tapa.frequency.setValueCurveAtTime(f, t, seg);
  }
  function directo(sitio, eco) { const sl = ctx.createConvolver(), g = ctx.createGain(); g.gain.value = mudo ? 0 : 1; sl.buffer = sala.buffer; sitio.connect(g); eco.connect(sl).connect(g); g.connect(fuera); setTimeout(() => g.disconnect(), 4000); }
  const va = (p, v, t = .06) => p.setTargetAtTime(v, ctx.currentTime, t);
  /* EFECTOS de un sonido: filtro, graves, agudos (dB), distorsión, repeticiones (0 a 1) */
  const FILTROS = { ninguno: [10, 20000], telefono: [450, 2900], pared: [10, 420], megafono: [700, 4200], lejos: [250, 1600] }, curvas = {};
  const curva = v => { const k = Math.round(v * 20); if (!k) return null; if (!curvas[k]) { const c = new Float32Array(1024), g = 1 + k * 1.5; for (let i = 0; i < 1024; i++) c[i] = Math.tanh((i / 511.5 - 1) * g) / Math.tanh(g) * (1 - k * .02); curvas[k] = c; } return curvas[k]; };
  function efectos(entra, sale, fx) {
    const b = (t, f) => { const q = ctx.createBiquadFilter(); q.type = t; q.frequency.value = f; return q; }, hp = b('highpass', 10), lp = b('lowpass', 20000), gr = b('lowshelf', 220), ag = b('highshelf', 3200), sh = ctx.createWaveShaper(), de = ctx.createDelay(1), vu = ctx.createGain();
    de.delayTime.value = .34; vu.gain.value = 0; entra.connect(hp).connect(lp).connect(gr).connect(ag).connect(sh).connect(sale); sh.connect(de).connect(vu).connect(de); vu.connect(sale);
    const pon = x => { const [h, l] = FILTROS[x.filtro] || FILTROS.ninguno; va(hp.frequency, h); va(lp.frequency, l); va(gr.gain, x.graves || 0); va(ag.gain, x.agudos || 0); va(vu.gain, (x.rep || 0) * .75); const c = curva(x.dist || 0); if (sh.curve !== c && !(c === null && !sh.curve)) sh.curve = c; }; pon(fx); return pon;
  }
  /* suena(id, {vol, pan, pos:[x,y,z], paso:Hz, eco:0..1, tono, bucle, cada:[min,max], alGolpe}) */
  function suena(id, o = {}) {
    const bucle = o.bucle ?? false, continuo = window.SONIDOS[id]?.bucle ?? false;
    const f = ctx.createBiquadFilter(), g = ctx.createGain(), eco = ctx.createGain(); let sitio, fuente, reloj, ini = 0, dato, muerto = false;
    f.type = 'lowpass'; f.frequency.value = o.paso ?? 16000; g.gain.value = 0;
    if (o.pos) {
      sitio = ctx.createPanner(); sitio.panningModel = 'HRTF'; sitio.distanceModel = 'inverse'; sitio.refDistance = o.ref ?? 1.6; sitio.rolloffFactor = 1.5;
      if (sitio.positionX) { sitio.positionX.value = o.pos[0]; sitio.positionY.value = o.pos[1]; sitio.positionZ.value = o.pos[2]; } else sitio.setPosition(...o.pos);
    } else if (ctx.createStereoPanner) { sitio = ctx.createStereoPanner(); sitio.pan.value = o.pan ?? 0; } else sitio = ctx.createGain();
    if (o.pos) { sitio.channelCount = 1; sitio.channelCountMode = 'explicit'; } // en mono, para que el lado se oiga claro
    const ponFx = o.fx ? efectos(f, g, o.fx) : (f.connect(g), null); g.connect(sitio); sitio.connect(eco); if (o.directo) directo(sitio, eco); else { sitio.connect(salida); eco.connect(sala); } eco.gain.value = o.eco ?? .15;
    g.gain.setTargetAtTime(o.vol ?? 1, ctx.currentTime, bucle && continuo ? .25 : .001);
    const lanza = r => {
      if (muerto) return; dato = r; fuente = ctx.createBufferSource(); fuente.buffer = r.b; fuente.loop = bucle && continuo; fuente.playbackRate.value = o.tono ?? 1;
      if (r.g) { const n = ctx.createGain(); n.gain.value = r.g; fuente.connect(n).connect(f); } else fuente.connect(f); ini = ctx.currentTime; fuente.start(0, fuente.loop && !o.desdeCero ? Math.random() * r.b.duration : 0); o.alGolpe?.();
      if (!fuente.loop) fuente.onended = () => {
        if (muerto) return; if (!bucle) return h.parar(0);
        const [a, b] = o.cada ?? [1.5, 5]; reloj = setTimeout(() => lanza(dato), (a + Math.random() * (b - a)) * 1000);
      };
    };
    const h = {
      id, vol: (v, t) => va(g.gain, v, t), paso: v => va(f.frequency, v), eco: v => va(eco.gain, v, .2), pan: v => sitio.pan && va(sitio.pan, v), tono: v => fuente && va(fuente.playbackRate, v, .2),
      fx: x => ponFx?.(x), mueve(x, y, z) { if (sitio.positionX) { va(sitio.positionX, x); va(sitio.positionY, y); va(sitio.positionZ, z); } else sitio.setPosition?.(x, y, z); },
      nivel() { if (!dato || !fuente) return 0; const t = ctx.currentTime - ini, d = dato.b.duration; if (!fuente.loop && t > d) return 0; return dato.e[Math.floor((t % d) * 50)] || 0; },
      parar(t = .15) {
        if (muerto) return; muerto = true; vivos.delete(h); clearTimeout(reloj); va(g.gain, 0, t / 3 + .001);
        setTimeout(() => { try { fuente?.stop(); } catch { } sitio.disconnect(); eco.disconnect(); }, t * 1000 + 60);
      },
    };
    vivos.add(h); const r = carga(id); r.then ? r.then(lanza) : lanza(r); return h;
  }
  function oyente(x, y, z, fx, fz) {
    const l = ctx.listener;
    if (l.positionX) { l.positionX.value = x; l.positionY.value = y; l.positionZ.value = z; l.forwardX.value = fx; l.forwardY.value = 0; l.forwardZ.value = fz; l.upX.value = 0; l.upY.value = 1; l.upZ.value = 0; }
    else { l.setPosition(x, y, z); l.setOrientation(fx, 0, fz, 0, 1, 0); }
  }
  // Prepara todo poco a poco mientras se ve la portada
  function prepara(ids) { const q = [...ids]; (function uno() { const id = q.shift(); if (!id) return; carga(id); setTimeout(uno, 15); })(); }
  document.addEventListener('visibilitychange', () => ctx && (document.hidden ? ctx.suspend() : ctx.resume()));
  return {
    despierta, entrada, suena, olvida: id => { delete listos[id]; }, mide: id => Promise.resolve(carga(id)).then(r => r.b.duration), oyente, prepara, calla: () => [...vivos].forEach(h => h.parar(.4)),
    onda: a => medidor?.getFloatTimeDomainData ? medidor.getFloatTimeDomainData(a) : 0,
    get mudo() { return mudo; }, set mudo(v) { mudo = v; ctx && va(salida.gain, v ? 0 : 1); }, get vivos() { return vivos.size; },
  };
})();
