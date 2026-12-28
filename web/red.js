/* RED: dibuja con la tarjeta gráfica los nodos y los hilos de barrio.js. La luz de cada nodo se la da quien llama, en luz[tramo] (rojo, verde, azul y si se ve). */
function red(c, Q) {
  const luz = Q.map(q => new Uint8Array(q.p.length)); let g, pH, pN, capa;
  const COMUN = `#version 300 es
precision highp float; precision highp int; uniform highp sampler2D pos; uniform sampler2D luz; uniform vec2 pant; uniform vec3 ojo, base; uniform vec4 gira; uniform float foco, t, brasa, late, d; uniform bool plano;
ivec2 tx(int i) { return ivec2(i % ${ANCHO}, i / ${ANCHO}); }
float flota(float w) { return w < 0. ? -w - 1. : w; }
float nexo(int i) { return max(0., texelFetch(luz, tx(i), 0).a * 255. - 1.) / 254.; }
vec3 sitio(int i) { vec4 q = texelFetch(pos, tx(i), 0); q.w = flota(q.w); vec3 p = q.xyz + base; if (plano) return vec3((p.x - ojo.x) * gira.x + (p.z - ojo.z) * gira.y, (p.x - ojo.x) * gira.z + (p.z - ojo.z) * gira.w, 1.);
  p += q.w * vec3(sin(t * .6 + p.z * .5 + p.y * .7), sin(t * .47 + p.x * .6 + p.z * .3), sin(t * .53 + p.y * .5 + p.x * .4)); vec3 r = p - ojo; r += normalize(r + 1e-4) * late * q.w * 1.6;
  float z = r.x * gira.x + r.z * gira.y, x = r.x * gira.y - r.z * gira.x; return vec3(x, r.y * gira.w - z * gira.z, z * gira.w + r.y * gira.z); }
float niebla(vec3 p) { return plano ? 1. : 1. - smoothstep(9., 17., distance(p, ojo)) * .45; }
vec3 color(int i) { vec4 l = texelFetch(luz, tx(i), 0); vec4 q = texelFetch(pos, tx(i), 0); q.w = flota(q.w); vec3 p = q.xyz + base; float n = .5 + .5 * sin(p.x * .55 + t * .35) * sin(p.y * .7 - t * .27 + p.z * .45); return l.rgb + mix(vec3(1., .16, .2), vec3(.5, .24, 1.), n) * brasa * (plano ? 1. : .06 + .94 * nexo(i)) * step(.001, q.w) * step(.002, l.a) * niebla(q.xyz + base) * (.55 + .45 * sin(p.z * 1.3 - t * 1.7)); }
vec2 aPant(vec3 p) { return p.xy * foco / p.z; }
`;
  const HILO_V = COMUN + `in uvec2 par; out vec3 col; out vec2 uv; flat out float azar; flat out float hasta;
float h1(float n) { return fract(sin(n) * 43758.5453); }
void main() { int a = int(par.x), b = int(par.y); vec3 A = sitio(a), B = sitio(b), ca = color(a), cb = color(b); const float N = .12; gl_Position = vec4(2., 2., 2., 1.); if (max(A.z, B.z) < N || dot(ca + cb, vec3(1.)) < .03) return;
  // ¿Unidos? Del todo por donde pasa el golpe del bastón; al irse apagando, por grupos, de repente y un momento. Sin golpe no hay hilos
  vec4 qa = texelFetch(pos, tx(a), 0); float cuerpo = step(.001, qa.w), cel = h1(dot(floor(qa.xyz / 1.5), vec3(12.99, 78.23, 37.72))), ciclo = mix(8., 5., cuerpo), q = t + cel * ciclo * 7., vez = floor(q / ciclo), x = q - vez * ciclo; float grupo = t > 0. && h1(cel * 91.7 + vez) > .3 ? smoothstep(0., .08, x) * (1. - smoothstep(1.3, 2.1, x)) : 0.;
  float golpe = smoothstep(.12, .4, min(nexo(a), nexo(b))), junta = max(grupo * .85 * smoothstep(.02, .08, min(nexo(a), nexo(b))), golpe); if (junta < .02) return; hasta = golpe > .05 ? 2. : x / .3;
  if (A.z < N) A = mix(B, A, (B.z - N) / (B.z - A.z)); if (B.z < N) B = mix(A, B, (A.z - N) / (A.z - B.z)); vec2 sa = aPant(A), sb = aPant(B), v = sb - sa; float L = length(v); if (L < .01) return; v /= L;
  float s = float(gl_VertexID & 1), l = float(gl_VertexID >> 1) * 2. - 1., z = mix(A.z, B.z, s), w = plano ? 1.1 * d : clamp(3.2 / z, .9, 3.2) * d; uv = vec2(s, l); col = mix(ca, cb, s) * (plano ? .8 : min(1., pow(7. / z, .75)) * smoothstep(.12, .9, z)) * junta * (plano ? 1. : .5); azar = fract(sin(float(a) * 12.9898 + float(b) * 78.233) * 43758.5453);
  gl_Position = vec4((mix(sa, sb, s) + vec2(-v.y, v.x) * l * w) / (pant * .5), 0., 1.); }`;
  const HILO_F = `#version 300 es
precision highp float; in vec3 col; in vec2 uv; flat in float azar; flat in float hasta; uniform float t; out vec4 o;
void main() { if (uv.x > hasta) discard; float k = exp(-uv.y * uv.y * 4.5) * .62; if (t > 0. && azar < .2) { float c = fract(t * (.35 + azar * 2.) + azar * 37.) * 1.6 - .3; k *= 1. + 3.2 * exp(-pow((uv.x - c) * 7., 2.)); } o = vec4(col * k, 1.); }`; // una de cada cinco lleva una chispa de punta a punta
  const NODO_V = COMUN + `out vec3 col; void main() { vec3 A = sitio(gl_VertexID); col = color(gl_VertexID); gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 1.; if (A.z < .2 || dot(col, vec3(1.)) < .03) return; bool fino = texelFetch(pos, tx(gl_VertexID), 0).w < 0.; col *= plano ? (fino ? .3 : .6) : min(1.5, pow(14. / A.z, .6)) * smoothstep(.2, 1., A.z) * (fino ? 1. : 1.15); gl_PointSize = plano ? (fino ? 1.6 : 2.2) * d : (fino ? clamp(13. / A.z, 2.3, 7.) : clamp(20. / A.z, 3., 13.)) * d; gl_Position = vec4(aPant(A) / (pant * .5), 0., 1.); }`;
  const NODO_F = `#version 300 es
precision highp float; in vec3 col; out vec4 o; void main() { float r = length(gl_PointCoord - .5) * 2.; o = vec4(col * (exp(-r * r * 14.) + .22 * max(0., 1. - r)), 1.); }`;
  function programa(v, f) { const p = g.createProgram(); for (const [k, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const x = g.createShader(k); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS) && !g.isContextLost()) throw Error(g.getShaderInfoLog(x)); g.attachShader(p, x); } g.bindAttribLocation(p, 0, 'par'); g.linkProgram(p); const u = {}; for (const n of ['pos', 'luz', 'pant', 'ojo', 'base', 'gira', 'foco', 't', 'brasa', 'late', 'd', 'plano']) u[n] = g.getUniformLocation(p, n); return { p, u }; }
  const textura = (f, h, dentro, tipo, datos) => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); for (const k of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, k, g.NEAREST); g.texImage2D(g.TEXTURE_2D, 0, dentro, ANCHO, h, 0, g.RGBA, tipo, datos); return t; };
  function inicia() {
    g = c.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!g) return; pH = programa(HILO_V, HILO_F); pN = programa(NODO_V, NODO_F); const vacio = g.createVertexArray();
    capa = Q.map((q, i) => { const h = q.p.length / 4 / ANCHO, v = g.createVertexArray(), b = g.createBuffer(); g.bindVertexArray(v); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, q.e, g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribIPointer(0, 2, g.UNSIGNED_INT, 0, 0); g.vertexAttribDivisor(0, 1); g.bindVertexArray(null); return { h, v, vacio, pos: textura(0, h, g.RGBA32F, g.FLOAT, q.p), luz: textura(0, h, g.RGBA8, g.UNSIGNED_BYTE, luz[i]) }; });
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); g.clearColor(0, 0, 0, 1);
  }
  inicia(); let ultima = null; c.addEventListener('webglcontextlost', e => e.preventDefault()); c.addEventListener('webglcontextrestored', () => { inicia(); if (ultima) dibuja(...ultima); });
  // v: { x, y, z, h, alza, f, d, t, late } para mirar desde dentro, o { plano: true, x, z, m: [a, b, c, d], f, d } para verlo desde arriba
  function dibuja(v, capas) {
    ultima = [v, capas]; if (!g || g.isContextLost()) return; g.viewport(0, 0, c.width, c.height); g.clear(g.COLOR_BUFFER_BIT);
    for (const k of capas) { const q = capa[k.i]; g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, q.luz); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, ANCHO, q.h, g.RGBA, g.UNSIGNED_BYTE, luz[k.i]); if (Q[k.i].movido) { Q[k.i].movido = false; g.bindTexture(g.TEXTURE_2D, q.pos); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, ANCHO, q.h, g.RGBA, g.FLOAT, Q[k.i].p); } }
    for (const { p, u } of [pH, pN]) {
      g.useProgram(p); g.uniform1i(u.pos, 0); g.uniform1i(u.luz, 1); g.uniform2f(u.pant, c.width, c.height); g.uniform3f(u.ojo, v.x, v.y || 0, v.z); g.uniform1f(u.foco, v.f); g.uniform1f(u.d, v.d); g.uniform1f(u.t, v.t || 0); g.uniform1f(u.late, v.late || 0); g.uniform1i(u.plano, v.plano ? 1 : 0); if (v.plano) g.uniform4f(u.gira, ...v.m); else g.uniform4f(u.gira, Math.sin(v.h), Math.cos(v.h), Math.sin(v.alza), Math.cos(v.alza));
      for (const k of capas) { const q = capa[k.i]; g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, q.pos); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, q.luz); g.uniform3f(u.base, k.bx || 0, 0, k.bz || 0); g.uniform1f(u.brasa, k.brasa || 0); if (p === pH.p) { g.bindVertexArray(q.v); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, Q[k.i].e.length / 2); } else { g.bindVertexArray(q.vacio); g.drawArrays(g.POINTS, 0, Q[k.i].n); } }
    }
  }
  return { luz, dibuja, get vale() { return !!g; } };
}
