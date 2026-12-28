/* RED: dibuja con la tarjeta gráfica los nodos y los hilos de barrio.js. Quien llama no manda la luz en cada imagen: apunta en luz[tramo], por punto, cuándo se enciende y con cuánta fuerza
   (y lo que había antes, por si todavía no ha llegado), avisa de qué trozo ha tocado con toca(), y la gráfica la va apagando sola. */
// Las mismas cuentas que hace la gráfica, para saber cómo está un punto ahora mismo: [fuerza, si se une, color]
function luzAhora(h, m, t) { const una = (a, k, sube) => { const r = k % 8, x = t - a, s = Math.max(0, Math.min(1, x / .6)); return [r % 4 / 2 * (x < 0 ? 1 : (sube ? s * s * (3 - 2 * s) : 1) * Math.exp(-.5 * x)), r >= 4, k / 8 | 0]; }, a = una(h[m + 2], h[m + 3], false); if (t < h[m]) return a; const b = una(h[m], h[m + 1], true); return b[0] >= a[0] ? b : a; }
// Antes de apuntar una luz nueva, deja como «lo de antes» justo lo que se está viendo: así nunca hay un salto
function luzQueda(h, m, t) { if (h[m] > t) return; const [v, n, c] = luzAhora(h, m, t); h[m + 2] = t; h[m + 3] = c * 8 + (n ? 4 : 0) + Math.min(.999, v) * 2; }
function red(c, Q) {
  const luz = Q.map(q => new Float32Array(q.p.length)), sucio = Q.map(() => []); let g, pH, pN, capa, hazCapa;
  const COMUN = `#version 300 es
precision highp float; precision highp int; uniform highp sampler2D pos; uniform highp sampler2D luz; uniform highp float ahora; uniform vec3 tinta; uniform vec4 marco, nervio; uniform vec4 esq, corte; uniform vec3 modo; uniform vec2 marco2; uniform vec2 pant; uniform vec3 ojo, base; uniform vec4 gira; uniform float grupos, foco, t, brasa, late, d; uniform bool plano;
ivec2 tx(int i) { return ivec2(i % ${ANCHO}, i / ${ANCHO}); }
float flota(float w) { return w < 0. ? -w - 1. : w; }
// luz: (cuándo, qué, cuándo antes, qué antes); qué = color * 8 + 4 si se une + fuerza * 2. Devuelve fuerza, unión y color
vec3 tono(float k) { return k < .5 ? vec3(.804, .871, 1.) : k < 1.5 ? vec3(1., .698, .361) : k < 2.5 ? vec3(.471, .804, .843) : vec3(1., .329, .329); }
vec4 una(vec2 q, float sube) { float r = mod(q.y, 8.), n = step(4., r), v = (r - n * 4.) * .5, x = ahora - q.x; v *= x < 0. ? 1. : mix(1., smoothstep(0., .6, x), sube) * exp(-.5 * x); return vec4(tono(floor(q.y / 8.)), 0.) * v * v + vec4(0., 0., 0., v + n * 4.); }
// color, fuerza y unión; se enciende poco a poco sobre lo que ya había
vec3 mezcla(vec4 a, vec4 b) { vec3 s = a.rgb + b.rgb; return s / max(1e-6, max(s.r, max(s.g, s.b))); }
void encendido(int i, out vec3 c, out float f, out float u) { vec4 l = texelFetch(luz, tx(i), 0), a = una(l.zw, 0.), b = ahora < l.x ? vec4(0.) : una(l.xy, 1.); float na = step(4., a.w), nb = step(4., b.w); a.w -= na * 4.; b.w -= nb * 4.; c = mezcla(a, b); f = max(a.w, b.w); u = min(1., 1.5 * max(na * a.w, nb * b.w)); }
// Cuánto se ve desde donde está la cámara: la esquina o el hueco de la puerta tapan lo de otros tramos (modo.x), y en el cuerpo hay niebla (modo.y)
float seVe(int i, vec3 p) { if (plano) return 1.; float s = 1.;
  if (modo.x > .5) { vec2 a = p.xz - marco.xy, l = vec2(a.x * marco.z - a.y * marco.w, a.x * marco.w + a.y * marco.z); // esq: giro, ancho, límite, 1 si es el siguiente; corte: x y u de la cámara, borde y hueco
    if (esq.x == 0.) { float k = (corte.z - corte.y) / (l.y - corte.y); s = step(abs(corte.x + k * (l.x - corte.x)), corte.w); }
    else if (l.x * esq.x > esq.y && corte.x * esq.x < esq.y) { float k = (esq.x * esq.y - corte.x) / (l.x - corte.x), u = corte.y + k * (l.y - corte.y); s = esq.w > .5 ? step(esq.z, u) : step(u, esq.z); } }
  if (modo.y > .5) s *= float(i) >= modo.z ? nervio.w : clamp(1.6 - abs(dot(p.xz - nervio.xy, vec2(marco2.x, marco2.y)) - nervio.z) / 9., 0., 1.);
  return s; }
vec3 sitio(int i) { vec4 q = texelFetch(pos, tx(i), 0); q.w = flota(q.w); vec3 p = q.xyz + base; if (plano) return vec3((p.x - ojo.x) * gira.x + (p.z - ojo.z) * gira.y, (p.x - ojo.x) * gira.z + (p.z - ojo.z) * gira.w, 1.);
  p += q.w * vec3(sin(t * .6 + p.z * .5 + p.y * .7), sin(t * .47 + p.x * .6 + p.z * .3), sin(t * .53 + p.y * .5 + p.x * .4)); vec3 r = p - ojo; r += normalize(r + 1e-4) * late * q.w * 1.6;
  float z = r.x * gira.x + r.z * gira.y, x = r.x * gira.y - r.z * gira.x; return vec3(x, r.y * gira.w - z * gira.z, z * gira.w + r.y * gira.z); }
float niebla(vec3 p) { return plano ? 1. : 1. - smoothstep(9., 17., distance(p, ojo)) * .45; }
// color y unión de un punto, ya con lo que se ve
vec4 color(int i) { vec4 q = texelFetch(pos, tx(i), 0); q.w = flota(q.w); vec3 p = q.xyz + base; if (plano) return vec4(tinta, 0.); float s = seVe(i, p); if (s < .02) return vec4(0.); vec3 tinte; float fu, un; encendido(i, tinte, fu, un); vec3 rgb = fu < .004 ? vec3(0.) : tinte * s * fu * 1.5;
  if (brasa > 0. && q.w > 0.) { float n = .5 + .5 * sin(p.x * .55 + t * .35) * sin(p.y * .7 - t * .27 + p.z * .45); rgb += mix(vec3(1., .16, .2), vec3(.5, .24, 1.), n) * brasa * (.06 + .94 * un) * niebla(p) * (.55 + .45 * sin(p.z * 1.3 - t * 1.7)); } return vec4(rgb, un); }
vec2 aPant(vec3 p) { return p.xy * foco / p.z; }
`;
  const HILO_V = COMUN + `in uvec2 par; out vec3 col; out vec2 uv; flat out float azar; flat out float hasta;
float h1(float n) { return fract(sin(n) * 43758.5453); }
void main() { int a = int(par.x), b = int(par.y); gl_Position = vec4(2., 2., 2., 1.); vec4 ka = color(a), kb = color(b); vec3 ca = ka.rgb, cb = kb.rgb; float une = plano ? 1. : max(grupos, min(ka.a, kb.a)); if (une < .02 || dot(ca + cb, vec3(1.)) < .03) return; vec3 A = sitio(a), B = sitio(b); const float N = .12; if (max(A.z, B.z) < N) return;
  // ¿Unidos? Del todo por donde pasa el golpe del bastón; al irse apagando, por grupos, de repente y un momento. Sin golpe no hay hilos
  vec4 qa = texelFetch(pos, tx(a), 0); float cuerpo = step(.001, qa.w), cel = h1(dot(floor(qa.xyz / 1.5), vec3(12.99, 78.23, 37.72))), ciclo = mix(8., 5., cuerpo), q = t + cel * ciclo * 7., vez = floor(q / ciclo), x = q - vez * ciclo; float grupo = t > 0. && h1(cel * 91.7 + vez) > .3 ? smoothstep(0., .08, x) * (1. - smoothstep(1.3, 2.1, x)) : 0.;
  float golpe = smoothstep(.12, .4, une), junta = max(grupo * .85 * smoothstep(.02, .08, une), golpe); if (junta < .02) return; hasta = golpe > .05 ? 2. : x / .3;
  if (A.z < N) A = mix(B, A, (B.z - N) / (B.z - A.z)); if (B.z < N) B = mix(A, B, (A.z - N) / (A.z - B.z)); vec2 sa = aPant(A), sb = aPant(B), v = sb - sa; float L = length(v); if (L < .01) return; v /= L;
  float s = float(gl_VertexID & 1), l = float(gl_VertexID >> 1) * 2. - 1., z = mix(A.z, B.z, s), w = plano ? 1.1 * d : clamp(3.2 / z, .9, 3.2) * d; uv = vec2(s, l); col = mix(ca, cb, s) * (plano ? .8 : min(1., pow(7. / z, .75)) * smoothstep(.12, .9, z)) * junta * (plano ? 1. : .5); azar = fract(sin(float(a) * 12.9898 + float(b) * 78.233) * 43758.5453);
  gl_Position = vec4((mix(sa, sb, s) + vec2(-v.y, v.x) * l * w) / (pant * .5), 0., 1.); }`;
  const HILO_F = `#version 300 es
precision highp float; in vec3 col; in vec2 uv; flat in float azar; flat in float hasta; uniform float t; out vec4 o;
void main() { if (uv.x > hasta) discard; float k = exp(-uv.y * uv.y * 4.5) * .62; if (t > 0. && azar < .2) { float c = fract(t * (.35 + azar * 2.) + azar * 37.) * 1.6 - .3; k *= 1. + 3.2 * exp(-pow((uv.x - c) * 7., 2.)); } o = vec4(col * k, 1.); }`; // una de cada cinco lleva una chispa de punta a punta
  const NODO_V = COMUN + `out vec3 col; void main() { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 1.; col = color(gl_VertexID).rgb; if (dot(col, vec3(1.)) < .03) return; vec3 A = sitio(gl_VertexID); if (A.z < .2) return; bool fino = texelFetch(pos, tx(gl_VertexID), 0).w < 0.; col *= plano ? (fino ? .3 : .6) : min(1.5, pow(14. / A.z, .6)) * smoothstep(.2, 1., A.z) * (fino ? 1. : 1.15); gl_PointSize = plano ? (fino ? 1.6 : 2.2) * d : (fino ? clamp(13. / A.z, 2.3, 7.) : clamp(20. / A.z, 3., 13.)) * d; gl_Position = vec4(aPant(A) / (pant * .5), 0., 1.); }`;
  const NODO_F = `#version 300 es
precision highp float; in vec3 col; out vec4 o; void main() { float r = length(gl_PointCoord - .5) * 2.; o = vec4(col * (exp(-r * r * 14.) + .22 * max(0., 1. - r)), 1.); }`;
  function programa(v, f) { const p = g.createProgram(); for (const [k, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const x = g.createShader(k); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS) && !g.isContextLost()) throw Error(g.getShaderInfoLog(x)); g.attachShader(p, x); } g.bindAttribLocation(p, 0, 'par'); g.linkProgram(p); const u = {}; for (const n of ['pos', 'luz', 'pant', 'ojo', 'base', 'gira', 'foco', 't', 'brasa', 'late', 'd', 'plano', 'ahora', 'tinta', 'marco', 'marco2', 'nervio', 'esq', 'corte', 'modo', 'grupos']) u[n] = g.getUniformLocation(p, n); return { p, u }; }
  const textura = (f, h, dentro, tipo, datos) => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); for (const k of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, k, g.NEAREST); g.texImage2D(g.TEXTURE_2D, 0, dentro, ANCHO, h, 0, g.RGBA, tipo, datos); return t; };
  function inicia() {
    g = c.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!g) return; pH = programa(HILO_V, HILO_F); pN = programa(NODO_V, NODO_F); const vacio = g.createVertexArray();
    capa = Q.map(haz); function haz(q, i) { const h = q.p.length / 4 / ANCHO, v = g.createVertexArray(), b = g.createBuffer(); g.bindVertexArray(v); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, q.e, g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribIPointer(0, 2, g.UNSIGNED_INT, 0, 0); g.vertexAttribDivisor(0, 1); g.bindVertexArray(null); sucio[i].length = 0; return { h, v, b, vacio, pos: textura(0, h, g.RGBA32F, g.FLOAT, q.p), luz: textura(0, h, g.RGBA32F, g.FLOAT, luz[i]) }; } hazCapa = haz;
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); g.clearColor(0, 0, 0, 1);
  }
  inicia(); let ultima = null; c.addEventListener('webglcontextlost', e => e.preventDefault()); c.addEventListener('webglcontextrestored', () => { inicia(); if (ultima) dibuja(...ultima); });
  // v: { x, y, z, h, alza, f, d, t, late } para mirar desde dentro, o { plano: true, x, z, m: [a, b, c, d], f, d } para verlo desde arriba
  // cada capa: { i, bx, by, bz, brasa, grupos (hilos siempre a la vista, 0 a 1), puntos: [ini, fin, …], hilos: [ini, fin, …], ve } (sin puntos ni hilos, todos)
  const sube = (i, cual, datos, trozos) => { trozos.sort((a, b) => a[0] - b[0]); let a = -1, b = -1; const manda = () => { if (b > a) g.texSubImage2D(g.TEXTURE_2D, 0, 0, a, ANCHO, b - a, g.RGBA, g.FLOAT, datos, a * ANCHO * 4); }; for (const [x, y] of trozos) { const p = Math.floor(x / ANCHO), q = Math.ceil(y / ANCHO); if (p > b + 6 || a < 0) { manda(); a = p; b = q; } else b = Math.max(b, q); } manda(); };
  function dibuja(v, capas) {
    ultima = [v, capas]; if (!g || g.isContextLost()) return; g.viewport(0, 0, c.width, c.height); g.clear(g.COLOR_BUFFER_BIT); g.activeTexture(g.TEXTURE1);
    for (const { i } of capas) { if (sucio[i].length) { g.bindTexture(g.TEXTURE_2D, capa[i].luz); sube(i, 'luz', luz[i], sucio[i]); sucio[i].length = 0; } if (Q[i].movido) { g.bindTexture(g.TEXTURE_2D, capa[i].pos); sube(i, 'pos', Q[i].p, [Q[i].movido]); Q[i].movido = null; } }
    for (const { p, u } of [pH, pN]) {
      g.useProgram(p); g.uniform1i(u.pos, 0); g.uniform1i(u.luz, 1); g.uniform2f(u.pant, c.width, c.height); g.uniform3f(u.ojo, v.x, v.y || 0, v.z); g.uniform1f(u.foco, v.f); g.uniform1f(u.d, v.d); g.uniform1f(u.t, v.t || 0); g.uniform1f(u.ahora, v.ahora || 0); g.uniform1f(u.late, v.late || 0); g.uniform1i(u.plano, v.plano ? 1 : 0); if (v.plano) g.uniform4f(u.gira, ...v.m); else g.uniform4f(u.gira, Math.sin(v.h), Math.cos(v.h), Math.sin(v.alza), Math.cos(v.alza));
      for (const k of capas) { const q = capa[k.i], hilo = p === pH.p, l = hilo ? k.hilos || [0, Q[k.i].e.length / 2] : k.puntos || [0, Q[k.i].n], w = k.ve; if (!l.length) continue; g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, q.pos); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, q.luz); g.uniform3f(u.base, k.bx || 0, k.by || 0, k.bz || 0); g.uniform1f(u.brasa, k.brasa || 0); g.uniform1f(u.grupos, k.grupos || 0); if (k.tinta) g.uniform3f(u.tinta, ...k.tinta); if (w) { g.uniform3f(u.modo, ...w.modo); g.uniform4f(u.marco, ...w.marco); g.uniform2f(u.marco2, ...w.marco2); g.uniform4f(u.esq, ...w.esq); g.uniform4f(u.corte, ...w.corte); g.uniform4f(u.nervio, ...w.nervio); }
        if (hilo) { g.bindVertexArray(q.v); g.bindBuffer(g.ARRAY_BUFFER, q.b); for (let n = 0; n < l.length; n += 2) { g.vertexAttribIPointer(0, 2, g.UNSIGNED_INT, 0, l[n] * 8); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, l[n + 1] - l[n]); } } else { g.bindVertexArray(q.vacio); for (let n = 0; n < l.length; n += 2) g.drawArrays(g.POINTS, l[n], l[n + 1] - l[n]); } }
    }
  }
  const calienta = () => { if (g) dibuja({ x: 0, y: 0, z: 0, h: 0, alza: 0, f: 1, d: 1 }, [{ i: 0, puntos: [0, 1], hilos: [0, 1] }]); }; // que el primer golpe no se encuentre los programas sin preparar
  const suelta = i => { if (!g || !capa[i]) return; const k = capa[i]; g.deleteTexture(k.pos); g.deleteTexture(k.luz); g.deleteBuffer(k.b); g.deleteVertexArray(k.v); };
  const cambia = (i, q) => { suelta(i); Q[i] = q; luz[i] = new Float32Array(q.p.length); sucio[i] = []; if (g) capa[i] = hazCapa(q, i); }; // otra pieza en el mismo sitio (el título, al girar el móvil)
  return { luz, cambia, toca: (i, a, b) => sucio[i].push([a, b]), calienta, dibuja, get vale() { return !!g; } };
}
