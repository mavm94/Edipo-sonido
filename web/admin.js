/* /admin: plano visto desde arriba. Cada círculo es desde dónde se oye un sonido; el color, por qué lado llega. */
function montaAdmin(raiz) {
  const { TR, NT, LARGO, mundo, local, camino, ritmo, CORTE } = Recorrido, A = Ajustes.de, IZQ = '#5aa2ff', DER = '#ff8b3d', CEN = '#e9eefb', GRIS = '#7d8599';
  const lim = (v, a, b) => Math.max(a, Math.min(b, v)), esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), num = (v, d = 1) => (+v).toFixed(d).replace('.', ',').replace(/,0+$/, ''), hora = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
  raiz.hidden = false; document.body.classList.add('en-admin');
  raiz.innerHTML = `<div class="plano"><canvas></canvas><svg aria-label="Plano del recorrido"><g class="suelo"></g><g class="aros"></g><g class="ruta"></g><g class="quien"></g><g class="nombres"></g></svg>
    <div class="arriba"><h1>Plano de sonidos</h1><p class="leyenda"><i style="background:${IZQ}"></i><span>Izquierda</span> <i style="background:${CEN}"></i><span>Centro</span> <i style="background:${DER}"></i><span>Derecha</span></p></div>
    <div class="zoom"><button type="button" class="vidrio" data-z="lista">Sonidos</button><button type="button" class="vidrio" data-z="0">Ver todo</button><button type="button" class="vidrio signo" data-z="1.35" aria-label="Acercar">+</button><button type="button" class="vidrio signo" data-z=".74" aria-label="Alejar">−</button></div>
    <figure class="radar vidrio"><svg viewBox="-110 -110 220 220" aria-label="Lo que se oye alrededor en este momento"></svg></figure></div>
    <aside class="panel vidrio" role="dialog" aria-label="Sonido" hidden></aside>
    <footer class="vidrio"><button type="button" class="anda">Andar y escuchar</button><input type="range" id="momento" min="0" max="${LARGO - .1}" step=".1" value="1" aria-label="Momento del recorrido"><output for="momento"></output></footer>`;
  const $ = s => raiz.querySelector(s), svg = $('.plano svg'), G = Object.fromEntries(['suelo', 'aros', 'ruta', 'quien', 'nombres'].map(k => [k, $('.' + k)])), radar = $('.radar svg'), lona = $('.plano canvas'), nets = barrio().Q, R3 = red(lona, nets), panel = $('.panel'), mando = $('#momento');
  let sel = null, s = 1, va = false, vista = null, W = 0, H = 0, sesion = !Ajustes.servidor, fallo = '', previa = null, pasoD = 0, abierto = false;
  const TINTA = { calle: [62, 84, 140], callejon: [40, 104, 112], pasillo: [150, 98, 38], cuerpo: [150, 34, 58] }; nets.forEach((q, i) => { const t = TINTA[TR[i].lugar]; for (let n = 0; n < q.n; n++) R3.luz[i].set([...t, 255], n * 4); });
  const puede = () => sesion;

  /* ---------- El tiempo y el lado ---------- */
  const PASO = .25, RUTA = []; { let t = 0; for (let q = 0; q < LARGO - CORTE; q += PASO) { const c = camino(q); RUTA.push({ s: q, t, ...c }); t += PASO / ritmo(LARGO - q, TR[c.J].v); } }
  const tiempo = q => RUTA[Math.min(RUTA.length - 1, Math.round(q / PASO))].t;
  const desde = (c, X, Z) => { const dx = X - c.X, dz = Z - c.Z; return { d: Math.hypot(dx, dz), a: Math.atan2(dx * Math.cos(c.h) - dz * Math.sin(c.h), dx * Math.sin(c.h) + dz * Math.cos(c.h)) }; }; // a: 0 delante, + derecha
  const color = o => o.d < .4 || Math.abs(Math.sin(o.a)) < .3 ? CEN : o.a > 0 ? DER : IZQ;
  const lado = o => { if (o.d < .4) return 'encima'; const g = Math.abs(o.a) * 180 / Math.PI, l = o.a > 0 ? 'derecha' : 'izquierda'; return g < 18 ? 'delante' : g < 65 ? 'delante, a la ' + l : g < 115 ? 'a la ' + l : g < 162 ? 'detrás, a la ' + l : 'detrás'; };
  function analiza(id) { // ratos en los que se oye, y dónde pasa más cerca
    const a = A(id), [X, Z] = mundo(a.tramo, a.x, a.u), ratos = []; let r = null, cerca = null; for (const c of RUTA) { const o = desde(c, X, Z), p = { ...c, ...o }; if (!cerca || o.d < cerca.d) cerca = p; if (o.d < a.radio) { if (!r) ratos.push(r = { ini: p, pts: [] }); r.pts.push(p); r.fin = p; } else r = null; } return { X, Z, ratos, cerca };
  }
  const datos = new Map(), dato = id => { if (!datos.has(id)) datos.set(id, analiza(id)); return datos.get(id); };

  /* ---------- El plano ---------- */
  const pr = (X, Z) => vista.v ? [W / 2 + (X - vista.x) * vista.k, H / 2 - (Z - vista.z) * vista.k] : [W / 2 + (Z - vista.z) * vista.k, H / 2 + (X - vista.x) * vista.k];
  const inv = (px, py) => vista.v ? [vista.x + (px - W / 2) / vista.k, vista.z - (py - H / 2) / vista.k] : [vista.x + (py - H / 2) / vista.k, vista.z + (px - W / 2) / vista.k];
  const encaja = () => { const v = H > W, Xs = RUTA.map(c => c.X), Zs = RUTA.map(c => c.Z), x0 = Math.min(...Xs) - 9, x1 = Math.max(...Xs) + 9, z0 = Math.min(...Zs) - 4, z1 = Math.max(...Zs) + 7, k = v ? Math.min(W / (x1 - x0), (H - 190) / (z1 - z0)) : Math.min(W / (z1 - z0), (H - 140) / (x1 - x0)); vista = { v, x: (x0 + x1) / 2 + (v ? 0 : 4 / k), z: (z0 + z1) / 2 + (v ? -10 / k : 0), k }; };
  const poli = l => 'M' + l.map(p => pr(...p).map(n => n.toFixed(1)).join(' ')).join('L');
  function dibujaSuelo() {
    const d = Math.min(2, devicePixelRatio || 1); if (lona.width !== Math.round(W * d) || lona.height !== Math.round(H * d)) { lona.width = Math.round(W * d); lona.height = Math.round(H * d); }
    R3.dibuja({ plano: true, x: vista.x, z: vista.z, m: vista.v ? [1, 0, 0, 1] : [0, 1, -1, 0], f: vista.k * d, d }, nets.map((_, i) => ({ i }))); let textos = '';
    const [px, py] = pr(...mundo(NT - 1, 0, TR[NT - 1].len)); textos += `<path class="puerta" d="${poli([mundo(NT - 1, -1, TR[NT - 1].len), mundo(NT - 1, 1, TR[NT - 1].len)])}"/><text x="${vista.v ? px + 14 : Math.min(px + 8, W - 58)}" y="${py + (vista.v ? -14 : 36)}">Puerta</text>`; const [ix, iy] = pr(0, 0); textos += `<text x="${ix}" y="${iy + (vista.v ? 26 : 26)}" text-anchor="middle">Inicio</text>`;
    G.suelo.innerHTML = textos;
  }
  function dibuja() {
    if (!vista) return; dibujaSuelo(); const ids = Ajustes.situados(); let aros = '', ruta = `<path class="linea" d="${poli(RUTA.map(c => [c.X, c.Z]))}"/>`, pies = [];
    for (let t = 10; t < RUTA.at(-1).t; t += 10) { const c = RUTA.find(q => q.t >= t), [x, y] = pr(c.X, c.Z); ruta += `<circle class="seg" cx="${x}" cy="${y}" r="2.5"/>`; if (vista.k > 9 && t % 20 === 0) ruta += `<text class="t" x="${x + 6}" y="${y - 6}">${hora(t)}</text>`; }
    for (const id of ids) {
      const a = A(id), q = dato(id), [x, y] = pr(q.X, q.Z), c = a.mudo ? GRIS : color(q.cerca), on = id === sel, [cx, cy] = pr(q.cerca.X, q.cerca.Z);
      aros += `<circle class="aro${on ? ' on' : ''}" cx="${x}" cy="${y}" r="${a.radio * vista.k}" fill="${c}" stroke="${c}"/><path class="tira" stroke="${c}" d="M${x} ${y}L${cx} ${cy}"/><circle cx="${x}" cy="${y}" r="4" fill="${c}"/>`; const an = a.nombre.length * 3.65 + 18, mini = vista.k < 6 && !on; pies.push({ id, x: !mini && x > 0 && x < W ? lim(x, an, W - an) : x, y, x0: x, y0: y, c, w: a.nombre.length * 7.3 + 20, on, mini: vista.k < 6 && !on });
      if (on) { for (const r of q.ratos) { for (let i = 1; i < r.pts.length; i++) { const p = r.pts[i - 1], n = r.pts[i]; ruta += `<path class="oye" stroke="${color(p)}" d="${poli([[p.X, p.Z], [n.X, n.Z]])}"/>`; } const [ix, iy] = pr(r.ini.X, r.ini.Z); ruta += `<circle class="entra" cx="${ix}" cy="${iy}" r="7" stroke="${color(r.ini)}"/><text class="t fuerte" x="${ix + 11}" y="${iy - 9}">Empieza ${hora(r.ini.t)}</text>`; }
        if (puede()) { const g = vista.v ? 0 : Math.PI / 2, hx = x + Math.cos(g - Math.PI / 2) * a.radio * vista.k, hy = y + Math.sin(g - Math.PI / 2) * a.radio * vista.k; aros += `<circle class="asa" data-asa="${id}" cx="${lim(hx, 16, W - 16)}" cy="${lim(hy, 16, H - 16)}" r="11" fill="${c}"/>`; } }
    }
    for (let n = 0; n < 40; n++) for (let i = 0; i < pies.length; i++) for (let j = 0; j < i; j++) { const a = pies[i], b = pies[j]; if (a.mini || b.mini) continue; const ox = (a.w + b.w) / 2 + 4 - Math.abs(a.x - b.x), oy = 31 - Math.abs(a.y - b.y); if (ox > 0 && oy > 0) { const e = (a.y >= b.y ? 1 : -1) * oy / 2; a.y += e; b.y -= e; } } // que los nombres no se pisen
    pies.sort((a, b) => a.on - b.on);
    G.aros.innerHTML = aros; G.ruta.innerHTML = ruta; G.nombres.innerHTML = pies.map(p => p.mini ? `<g class="nombre" data-id="${p.id}" tabindex="0" role="button" aria-label="${esc(A(p.id).nombre)}" transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})" style="--c:${p.c}"><circle r="16" fill="transparent"/><circle r="8" fill="${p.c}" stroke="#fff" stroke-width="2"/></g>` : `<g class="nombre${p.on ? ' on' : ''}" data-id="${p.id}" tabindex="0" role="button" transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})" style="--c:${p.c}">${Math.abs(p.y - p.y0) > 15 || Math.abs(p.x - p.x0) > 15 ? `<path d="M0 0L${p.x0 - p.x} ${p.y0 - p.y}" stroke="${p.c}"/>` : ''}<rect x="${-p.w / 2}" y="-14" width="${p.w}" height="28" rx="14"/><text y="4.5" text-anchor="middle">${esc(A(p.id).nombre)}</text></g>`).join(''); quien();
  }
  function quien() {
    const c = camino(s), [x, y] = pr(c.X, c.Z), g = (vista.v ? c.h : c.h + Math.PI / 2 - 0) * 180 / Math.PI, giro = vista.v ? g : 90 - (90 - c.h * 180 / Math.PI) ; G.quien.innerHTML = `<g transform="translate(${x} ${y}) rotate(${vista.v ? giro : 90 + giro})"><path class="cono" d="M0 0L-26 -52A58 58 0 0 1 26 -52Z"/><circle r="9"/><path d="M-5 -8L0 -16L5 -8Z"/></g>`;
    mando.value = s; $('footer output').textContent = `${hora(tiempo(s))}, ${LUGAR[TR[c.J].lugar].nombre.toLowerCase()}`;
    // el radar: tú en el centro mirando hacia arriba
    let r = '<circle r="92"/><circle r="50"/><path d="M-92 0H92M0 -92V92"/><text y="-96" text-anchor="middle">Delante</text><text y="106" text-anchor="middle">Detrás</text><path class="cabeza" d="M-9 5A9 9 0 1 0 9 5A9 9 0 1 0 -9 5M-5 -3L0 -13L5 -3Z"/>';
    if (LARGO - s > CORTE) for (const id of Ajustes.situados()) { const a = A(id), q = dato(id), o = desde(c, q.X, q.Z); if (o.d >= a.radio || a.mudo) continue; const m = comoSuena(a, o.d, Math.abs(a.tramo - c.J)), k = 16 + 56 * o.d / a.radio, px = Math.sin(o.a) * k, py = -Math.cos(o.a) * k; r += `<circle class="son" cx="${px}" cy="${py}" r="${4 + Math.min(8, m.vol * 3.4)}" fill="${color(o)}"/><text class="son" x="${px}" y="${py - 11}" text-anchor="middle">${esc(a.nombre)}</text>`; }
    else r += '<text y="40" text-anchor="middle">Silencio</text>'; radar.innerHTML = r;
  }

  /* ---------- El panel ---------- */
  const barra = (k, t, a, min, max, paso, f) => `<label class="barra"><span>${t}</span><output>${f(a[k])}</output><input type="range" data-k="${k}" min="${min}" max="${max}" step="${paso}" value="${a[k]}"></label>`;
  const pct = v => Math.round(v * 100) + ' %', db = v => (v > 0 ? '+' : '') + num(v) + ' dB', mts = v => num(v) + ' m', FORMATO = { vol: pct, reverb: pct, dist: pct, rep: pct, graves: db, agudos: db, tono: v => Math.round(v * 100) + ' %', radio: mts, y: mts };
  const estado = () => fallo || ({ guardado: 'Guardado en el servidor', guardando: 'Guardando…', navegador: 'Guardado solo en este navegador', sesion: 'La sesión ha caducado', error: 'No se ha podido guardar' })[Ajustes.estado];
  const pie = () => `<p class="estado" role="status">${esc(estado())}${Ajustes.estado === 'error' ? ' <button type="button" data-h="reintenta">Reintentar</button>' : ''}</p>`;
  function cuando(id) { const q = dato(id); if (!q.ratos.length) return '<p class="cuando">El recorrido no entra en su círculo: no se oye nunca.</p>'; const c = q.cerca; return `<ul class="cuando">${q.ratos.map(r => `<li><b style="color:${color(r.ini)}">${hora(r.ini.t)}</b> empieza, ${lado(r.ini)}</li>${r.pts.includes(r.pts.find(p => p.s === c.s)) ? `<li><b style="color:${color(c)}">${hora(c.t)}</b> más cerca, ${lado(c)}, a ${num(c.d)} m</li>` : ''}<li><b style="color:${color(r.fin)}">${hora(r.fin.t)}</b> ${LARGO - r.fin.s < CORTE + .5 ? 'se corta en seco' : 'deja de oírse, ' + lado(r.fin)}</li>`).join('')}</ul>`; }
  const estrecho = () => W <= 820;
  function coloca() { // el pop-up se abre al lado del nombre, sin taparlo; en el móvil, abajo
    if (estrecho() || !sel || !A(sel).radio || !puede()) { panel.style.cssText = ''; return; } const q = dato(sel), [x, y] = pr(q.X, q.Z), an = 350, m = A(sel).nombre.length * 3.7 + 36, izq = x + m + an < W - 14 ? x + m : x - m - an, alto = H - 190; panel.style.cssText = `left:${lim(izq, 14, W - an - 14)}px;right:auto;top:${lim(y - 130, 78, Math.max(78, H - 100 - Math.min(alto, 620)))}px`;
  }
  function pinta() {
    panel.hidden = !abierto; if (!abierto) return; panel.classList.toggle('entrada', !puede());
    if (!puede()) { panel.innerHTML = `<form class="entra"><h2>Entrar</h2><label>Contraseña<input type="password" id="clave" autocomplete="current-password" required></label><button type="submit" class="pri">Entrar</button><p class="estado" role="alert">${esc(fallo)}</p></form>`; return; }
    if (!sel) {
      const l = Ajustes.situados().map(id => ({ id, q: dato(id) })).sort((a, b) => (a.q.ratos[0]?.ini.t ?? 999) - (b.q.ratos[0]?.ini.t ?? 999));
      panel.innerHTML = `<button type="button" class="cierra" data-h="cierra" aria-label="Cerrar">×</button><h2>En el recorrido</h2><div class="lista">${l.map(({ id, q }) => `<button type="button" data-sel="${id}"><time>${q.ratos[0] ? hora(q.ratos[0].ini.t) : '–'}</time><span>${esc(A(id).nombre)}</span><i style="background:${A(id).mudo ? GRIS : color(q.cerca)}"></i></button>`).join('')}</div><button type="button" class="pri" data-h="anade">Añadir un sonido aquí</button><h2>Van contigo</h2><div class="lista">${Object.keys(AMBIENTE).map(id => `<button type="button" data-sel="${id}"><span>${esc(A(id).nombre)}<small>${AMBIENTE[id]}</small></span></button>`).join('')}</div>${pie()}${Ajustes.servidor ? '<button type="button" data-h="salir">Cerrar sesión</button>' : ''}`; return;
    }
    const a = A(sel), sitio = !!a.radio, bl = Ajustes.blob(sel), hay = a.audio && (Ajustes.servidor || bl);
    panel.innerHTML = `<button type="button" class="cierra" data-h="cierra" aria-label="Cerrar">×</button><button type="button" class="volver" data-h="lista">Todos los sonidos</button><input type="text" id="nombre" maxlength="40" value="${esc(a.nombre)}" aria-label="Nombre">${sitio ? '<div class="cu">' + cuando(sel) + '</div>' : `<p class="cuando">${AMBIENTE[sel]}</p>`}
      <h3>Audio</h3><p class="audio">${hay ? `${esc(a.audio.nombre)}, ${num(a.audio.tam / 1048576)} MB` : a.nuevo ? 'Todavía no tiene audio' : 'Boceto generado por ordenador'}</p><div class="fila"><label class="pri sube">${hay || !a.nuevo ? 'Cambiar audio' : 'Subir audio'}<input type="file" id="fichero" accept="audio/*,.mp3,.wav,.ogg,.m4a,.aac,.flac"></label><button type="button" data-h="oye">${previa ? 'Parar' : 'Escuchar'}</button>${hay ? '<button type="button" data-h="sinaudio">Quitar audio</button>' : ''}</div>
      ${sitio ? `<label class="elige">Cómo suena<select data-k="bucle"><option value="1"${a.bucle ? ' selected' : ''}>Sin parar</option><option value=""${a.bucle ? '' : ' selected'}>De vez en cuando</option></select></label>${a.bucle ? '' : `<p class="cada">Se repite cada <input type="number" data-c="0" min="0" max="120" step=".5" value="${a.cada[0]}" aria-label="Segundos como poco"> a <input type="number" data-c="1" min="0" max="120" step=".5" value="${a.cada[1]}" aria-label="Segundos como mucho"> segundos</p>`}` : ''}
      <h3>Mezcla</h3>${barra('vol', 'Volumen', a, 0, 3, .05, pct)}${barra('reverb', 'Reverb', a, 0, 2.5, .05, pct)}${sitio ? barra('radio', 'Se oye desde', a, 2, 50, .5, mts) + barra('y', 'Altura', a, 0, 8, .1, mts) : ''}
      <h3>Efectos</h3><label class="elige">Filtro<select data-k="filtro">${Object.entries({ ninguno: 'Ninguno', telefono: 'Teléfono', megafono: 'Megáfono', pared: 'Detrás de una pared', lejos: 'Radio vieja' }).map(([k, t]) => `<option value="${k}"${a.filtro === k ? ' selected' : ''}>${t}</option>`).join('')}</select></label>${barra('graves', 'Graves', a, -24, 18, 1, db)}${barra('agudos', 'Agudos', a, -24, 18, 1, db)}${barra('tono', 'Velocidad y tono', a, .25, 2, .01, FORMATO.tono)}${barra('dist', 'Distorsión', a, 0, 1, .05, pct)}${barra('rep', 'Repeticiones', a, 0, 1, .05, pct)}
      <label class="marca"><input type="checkbox" data-k="mudo"${a.mudo ? ' checked' : ''}> Silenciar en la obra</label><div class="fila">${a.nuevo ? '<button type="button" class="mal" data-h="quita">Eliminar sonido</button>' : Ajustes.tocado(sel) ? '<button type="button" class="mal" data-h="original">Volver al original</button>' : ''}</div>${pie()}`;
  }
  const elige = id => { calla(); sel = id; fallo = ''; abierto = true; if (id && estrecho() && A(id).radio) { const q = dato(id), [X, Z] = inv(W / 2, H * .26); vista.x += q.X - X; vista.z += q.Z - Z; } pinta(); coloca(); panel.scrollTop = 0; dibuja(); };
  const cierra = () => { if (!puede()) return; calla(); sel = null; abierto = false; pinta(); dibuja(); };
  const cambia = (id, c, que) => { fallo = ''; Ajustes.cambia(id, c, que); };
  let armado = '';
  const HACE = {
    lista: () => elige(null), cierra, reintenta: () => Ajustes.reintenta(), oye: () => { previa ? calla() : prueba(); pinta(); },
    anade() { const c = camino(s), [x, u] = local(c.J, c.X, c.Z); elige(Ajustes.anade({ tramo: TR[c.J].i, x: lim(x + 2, -4, 4), y: 1.5, u, radio: 10 })); },
    async salir() { await Ajustes.api('POST', 'salir').catch(() => { }); sesion = false; para(); elige(null); },
    sinaudio: () => Ajustes.borraAudio(sel), original: () => Ajustes.original(sel), async quita() { const id = sel; sel = null; await Ajustes.quita(id); },
  };
  panel.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return; if (b.dataset.sel) return elige(b.dataset.sel); const h = b.dataset.h; if (!h) return;
    if (['sinaudio', 'original', 'quita'].includes(h) && armado !== h + sel) { armado = h + sel; b.textContent = { sinaudio: 'Sí, quitar el audio', original: 'Sí, perder los cambios', quita: 'Sí, eliminar' }[h]; return; } armado = ''; // se confirma en el propio botón
    try { await HACE[h](); } catch (x) { fallo = x.message; pinta(); }
  };
  panel.oninput = e => {
    const t = e.target, k = t.dataset.k; if (t.id === 'nombre') { if (t.value.trim()) { cambia(sel, { nombre: t.value.trim() }); } return; }
    if (t.dataset.c) { const c = [...A(sel).cada]; c[t.dataset.c] = lim(+t.value || 0, 0, 120); if (c[1] < c[0]) c[t.dataset.c === '0' ? 1 : 0] = c[t.dataset.c]; return cambia(sel, { cada: c }, 'ritmo'); }
    if (!k) return; if (t.type === 'range') { t.previousElementSibling.textContent = FORMATO[k](+t.value); cambia(sel, { [k]: +t.value }, k === 'radio' || k === 'y' ? 'sitio' : 'mezcla'); } else if (k === 'bucle') { cambia(sel, { bucle: !!t.value }, 'ritmo'); pinta(); } else cambia(sel, { [k]: t.type === 'checkbox' ? t.checked : t.value }, k === 'mudo' ? 'sitio' : 'mezcla');
  };
  async function sube(f) {
    if (!f || !sel) return; const id = sel, bot = panel.querySelector('.sube'); if (f.size > 80 * 1048576) { fallo = 'El audio pasa de 80 MB. Conviértelo a MP3.'; return pinta(); } if (bot) bot.firstChild.textContent = 'Subiendo…';
    try { await new OfflineAudioContext(1, 1, 44100).decodeAudioData(await f.arrayBuffer()); } catch { fallo = `No se puede abrir «${f.name}». Prueba con MP3 o WAV.`; return pinta(); } try { fallo = ''; await Ajustes.graba(id, f); } catch (x) { fallo = x.message; pinta(); }
  }
  panel.onchange = e => { if (e.target.id === 'fichero') sube(e.target.files[0]); };
  raiz.ondragover = e => e.preventDefault(); raiz.ondrop = e => { e.preventDefault(); if (puede()) sube(e.dataTransfer.files[0]); };
  panel.onsubmit = async e => { e.preventDefault(); try { await Ajustes.api('POST', 'entrar', { clave: $('#clave').value }); sesion = true; fallo = ''; abierto = false; Ajustes.reintenta(); } catch (x) { fallo = x.message; } pinta(); dibuja(); };
  Ajustes.escucha((id, que) => {
    if (id) { datos.delete(id); if (que === 'audio') Motor.olvida(id); if (que === 'audio' || que === 'ritmo') { vivos.get(id)?.parar(.1); vivos.delete(id); fondos.get(id)?.parar(.1); fondos.delete(id); if (previa?.id === id) calla(); } for (const h of [vivos.get(id), fondos.get(id), previa?.id === id && previa]) if (h) { h.fx(A(id)); h.tono(A(id).tono); } if (previa?.id === id) previa.vol(A(id).vol); dibuja(); if (que === 'audio' || que === 'quitado') pinta(); else { const c = panel.querySelector('.cu'); if (c) c.innerHTML = cuando(id); } }
    if (que === 'estado') { if (Ajustes.estado === 'sesion') { sesion = false; abierto = true; pinta(); } else { const p = panel.querySelector('.estado'); if (p && puede()) p.outerHTML = pie(); } }
  });
  addEventListener('beforeunload', e => { if (Ajustes.pendiente()) e.preventDefault(); });

  /* ---------- Sonido: el mismo cálculo que en el paseo ---------- */
  const vivos = new Map(), fondos = new Map(), FON = { lluvia: t => t.ll, latido: t => [t.lugar === 'cuerpo' ? 1.5 : 0, 20000], respiracion: t => [t.lugar === 'cuerpo' ? 1.1 : 0, 20000] };
  function calla() { previa?.parar(.1); previa = null; }
  function prueba() { para(); Motor.despierta(); const a = A(sel); if (a.radio) { const { X, Z, cerca: c } = dato(sel); Motor.oyente(c.X, 1.6, -c.Z, Math.sin(c.h), -Math.cos(c.h)); previa = Motor.suena(sel, { bucle: true, vol: a.vol * 1.6, tono: a.tono, fx: a, eco: .12 * a.reverb, cada: [1, 1], pos: [X, a.y, -Z] }); } else previa = Motor.suena(sel, { bucle: true, vol: a.vol, tono: a.tono, fx: a, eco: .3 * a.reverb, cada: [.8, .8] }); }
  function para() { va = false; $('.anda').textContent = 'Andar y escuchar'; for (const m of [vivos, fondos]) { m.forEach(h => h.parar(.2)); m.clear(); } }
  function suena(dt) {
    const c = camino(s), t = TR[c.J], corta = LARGO - s < CORTE; Motor.oyente(c.X, 1.6, -c.Z, Math.sin(c.h), -Math.cos(c.h));
    for (const id of Ajustes.situados()) { const a = A(id), q = dato(id), d = Math.hypot(q.X - c.X, q.Z - c.Z); let h = vivos.get(id); if (corta || d >= a.radio) { if (h) { h.parar(corta ? .005 : .5); vivos.delete(id); } continue; } if (!h) vivos.set(id, h = Motor.suena(id, { bucle: true, vol: 0, paso: 240, tono: a.tono, fx: a, cada: a.cada, pos: [q.X, a.y, -q.Z] })); const m = comoSuena(a, d, Math.abs(a.tramo - c.J)); h.paso(m.paso); h.vol(m.vol, .15); h.eco(m.eco); h.mueve(q.X, a.y, -q.Z); }
    for (const id in FON) { const a = A(id), [v, f] = FON[id](t); let h = fondos.get(id); if (!h) fondos.set(id, h = Motor.suena(id, { bucle: true, vol: 0, tono: a.tono, fx: a, eco: 0 })); h.paso(f); h.vol(corta || a.mudo ? 0 : v * a.vol, corta ? .003 : .5); }
    if (!corta && (pasoD += t.v * dt) > .78 && (pasoD = 0, t.lugar === 'calle' || t.lugar === 'callejon') && !A('pisada').mudo) { const a = A('pisada'); Motor.suena('pisada', { vol: .34 * a.vol, eco: t.eco * .5 * a.reverb, tono: a.tono, fx: a, pos: [c.X, 0, -c.Z] }); }
  }
  $('.anda').onclick = () => { if (va) return para(); calla(); Motor.despierta(); va = true; $('.anda').textContent = 'Parar'; };
  mando.oninput = () => { s = +mando.value; quien(); };
  let antes = performance.now(); (function paso(t) { requestAnimationFrame(paso); const dt = lim((t - antes) / 1000, 0, .1); antes = t; if (!va || !vista) return; s += ritmo(LARGO - s, TR[camino(s).J].v) * dt; if (s >= LARGO - .2) s = 0; suena(dt); quien(); })(antes);

  /* ---------- Mover con el ratón o el dedo ---------- */
  const zoom = (f, px = W / 2, py = H / 2) => { const [X, Z] = inv(px, py); vista.k = lim(vista.k * f, 3, 80); const [x2, z2] = inv(px, py); vista.x += X - x2; vista.z += Z - z2; dibuja(); };
  $('.zoom').onclick = e => { const z = e.target.dataset.z; if (z === 'lista') abierto && !sel ? cierra() : elige(null); else if (z === '0') { encaja(); dibuja(); } else if (z) zoom(+z); };
  svg.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * .0015), e.offsetX, e.offsetY); }, { passive: false });
  const dedos = new Map(); let agarre = null, pellizco = 0; const pos = e => { const r = svg.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  svg.onpointerdown = e => { const p = pos(e); dedos.set(e.pointerId, p); svg.setPointerCapture(e.pointerId); if (dedos.size === 2) { agarre = null; const [a, b] = [...dedos.values()]; pellizco = Math.hypot(a[0] - b[0], a[1] - b[1]); return; } const n = e.target.closest('[data-id]'), a = e.target.closest('[data-asa]'), q = e.target.closest('.quien'); agarre = { que: a ? 'asa' : n ? 'son' : q ? 'yo' : 'mapa', id: n?.dataset.id || a?.dataset.asa, p, p0: p, m: 0 }; if (agarre.que === 'son') { const d = dato(agarre.id), c = pr(d.X, d.Z); agarre.o = [c[0] - p[0], c[1] - p[1]]; } };
  svg.onpointermove = e => {
    if (!dedos.has(e.pointerId)) return; const p = pos(e); dedos.set(e.pointerId, p); if (dedos.size === 2) { const [a, b] = [...dedos.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); zoom(d / pellizco, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pellizco = d; return; }
    const g = agarre; if (!g) return; g.m = Math.max(g.m, Math.hypot(p[0] - g.p0[0], p[1] - g.p0[1])); if (g.m < 5) return;
    if (g.que === 'mapa') { const a = inv(...g.p), b = inv(...p); vista.x += a[0] - b[0]; vista.z += a[1] - b[1]; dibuja(); }
    else if (g.que === 'yo') { const [X, Z] = inv(...p); s = RUTA.reduce((m, c) => Math.hypot(c.X - X, c.Z - Z) < Math.hypot(m.X - X, m.Z - Z) ? c : m).s; quien(); }
    else if (puede() && g.que === 'asa') { const [X, Z] = inv(...p), d = dato(g.id), r = Math.round(lim(Math.hypot(X - d.X, Z - d.Z), 2, 50) * 2) / 2; cambia(g.id, { radio: r }, 'sitio'); const b = panel.querySelector('[data-k=radio]'); if (b) { b.value = r; b.previousElementSibling.textContent = mts(r); } }
    else if (puede() && g.que === 'son' && !A(g.id).puerta) { if (sel !== g.id) elige(g.id); const [X, Z] = inv(p[0] + g.o[0], p[1] + g.o[1]); let m = null; for (const t of TR) { const [x, u] = local(t.i, X, Z), f = Math.hypot(x, Math.max(-u, 0, u - t.len)); if (!m || f < m.f) m = { f, tramo: t.i, x: Math.round(x * 10) / 10, u: Math.round(u * 10) / 10 }; } cambia(g.id, { tramo: m.tramo, x: m.x, u: m.u }, 'sitio'); }
    g.p = p;
  };
  svg.onpointerup = svg.onpointercancel = e => { dedos.delete(e.pointerId); const g = agarre; agarre = null; if (g && g.m < 5 && e.type === 'pointerup' && g.que === 'son') elige(g.id); else if (g && g.m < 5 && e.type === 'pointerup' && g.que === 'mapa') cierra(); };
  addEventListener('keydown', e => { if (e.key === 'Escape') cierra(); }); raiz.querySelectorAll('.vidrio').forEach(vidrio);
  svg.onkeydown = e => { const n = e.target.closest('[data-id]'); if (n && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); elige(n.dataset.id); } };
  const mide = new ResizeObserver(() => { const r = $('.plano').getBoundingClientRect(), antesV = vista?.v; if (!r.width) return; const nuevo = !vista || Math.abs(r.width - W) > 2 || Math.abs(r.height - H) > 2; W = r.width; H = r.height; if (nuevo || antesV !== H > W) encaja(); dibuja(); }); mide.observe($('.plano'));
  if (Ajustes.servidor) Ajustes.api('GET', 'yo').then(r => { sesion = r.dentro; fallo = r.clave ? '' : 'Falta la contraseña del contenedor: añade la variable CLAVE_ADMIN en Unraid.'; }).catch(x => fallo = x.message).finally(() => { abierto = !sesion; pinta(); dibuja(); }); pinta();
}
