/* EL RECORRIDO, común al paseo y al plano de /admin. Coordenadas de cada tramo: x (metros a la derecha del centro), y (altura), u (metros andados dentro del tramo). */
const LUNA = 0, SODIO = 1, AGUA = 2, SANGRE = 3;
const LUGAR = { // media anchura, paso (m/s), eco del bastón, lluvia [volumen, filtro], radio del giro
  calle:    { nombre: 'Calle', a: 4.6, v: 1.5, eco: .8, ll: [.36, 16000], r: 2.4 },
  callejon: { nombre: 'Callejón', a: 1.6, v: 1.65, eco: .5, ll: [.3, 6000], r: 1.1 },
  pasillo:  { nombre: 'Pasillo', a: 1.1, v: 1.75, eco: .16, ll: [.2, 420], r: .8 },
  cuerpo:   { nombre: 'Cuerpo', a: .95, v: 1.75, eco: .4, ll: [.2, 420], r: .8 },
};
// Lugar, metros y giro al final (1 derecha, -1 izquierda). Los giros tienen que sumar 0. El último acaba en la puerta.
const TRAMOS = [['calle', 30, 1], ['calle', 24, -1], ['calle', 22, -1], ['callejon', 16, 1], ['callejon', 18, -1], ['pasillo', 12, 1], ['pasillo', 10, 0], ['cuerpo', 30, 0]];
const LARGO_NERVIO = 16; // el cuerpo no tiene esquinas: 16 metros de nervio y 14 de ojo, todo en curva
// Dónde está cada sonido al empezar. radio: a cuántos metros empieza a oírse. cada: segundos entre repeticiones, si va a golpes. Lo que se cambie en /admin manda sobre esto.
const SITIOS = Object.fromEntries([
  ['emisora1', 0, -5, 1.1, 9.2, SODIO, 1.3, 10], ['emisora2', 1, 5, 1.1, 7.3, SODIO, 1.3, 10], ['emisora3', 2, -5, 1.1, 7.2, SODIO, 1.3, 10],
  ['avion', 1, 0, 14, 12, LUNA, 1.2, 30], ['zorro', 2, 3.6, .3, 5.4, SODIO, .8, 12, [6, 12]],
  ['farola', 0, -2.1, 4.8, 9, SODIO, .7, 9], ['lata', 0, 3, .3, 15, SODIO, 1, 14, [5, 9]], ['trafico', 0, -2, 1, 27, LUNA, 1.1, 18],
  ['perro', 1, 4, .8, 11, SODIO, 1, 16, [4, 9]], ['semaforo', 1, -3, 2.2, 19, SODIO, .8, 12], ['sirena', 1, 4.5, 4, 22, LUNA, .7, 20],
  ['megafonia', 2, 3, 4.8, 8, SODIO, .9, 15], ['tren', 2, 0, 6.5, 19, LUNA, 1.1, 20],
  ['persiana', 3, 1.6, 1.2, 8, SODIO, 1.1, 12, [5, 9]], ['gotera', 3, -1.3, .9, 14, AGUA, 1.3, 9], ['obra', 4, 1.6, 2.6, 5, SODIO, 1, 12], ['voces', 4, -1.6, 1.8, 10, SODIO, 1.4, 12], ['llaves', 4, 1.2, 1.1, 16, LUNA, 1.1, 8, [2, 4]],
  ['timbre', 5, -1.05, 1.5, 3, LUNA, .8, 8, [4, 7]], ['tele', 5, 1.1, 1, 8, LUNA, 1.2, 9], ['reloj', 6, 1.05, 1.8, 4, SODIO, 1.6, 7], ['golpes', 6, -1.1, 1.2, 8, SODIO, 1.2, 8, [2, 4]],
  ['radio', 7, 0, 1.3, 30, SODIO, 1.2, 22],
].map(([id, tramo, x, y, u, color, vol, radio, cada]) => [id, { tramo, x, y, u, color, vol, radio, cada: cada || [2, 5], puerta: id === 'radio' }]));
// Sonidos que no están en un punto: van contigo. zonas: en qué lugares suenan al empezar (se cambia en /admin). cuando: los que no suenan de fondo, sino con algo que haces. En /admin se pueden añadir más
const AMBIENTE = {
  lluvia: { zonas: ['calle', 'callejon', 'pasillo'] }, latido: { zonas: ['cuerpo'] }, respiracion: { zonas: ['cuerpo'] },
  pisada: { zonas: ['calle', 'callejon'], cuando: 'Cada paso' }, baston2: { zonas: ['pasillo', 'cuerpo'], cuando: 'Cada paso' }, baston: { zonas: ['calle', 'callejon', 'pasillo', 'cuerpo'], cuando: 'Cada golpe en el suelo' },
  g_charco: { zonas: ['calle', 'callejon'], cuando: 'Cada golpe en un charco' }, g_latas: { zonas: ['calle'], cuando: 'Cada golpe en una pared' }, g_madera: { zonas: ['callejon', 'pasillo', 'cuerpo'], cuando: 'Cada golpe en una pared' },
};
const PASOS = { pisada: [.34, .85], baston2: [.12, .4] }; // volumen y tono de los sonidos de cada paso
const suenaEn = (a, lugar) => (a.zonas || []).includes(lugar);
// Los que suenan de fondo: [volumen, filtro] en cada lugar
const FONDO = { lluvia: t => t.ll, latido: () => [1.5, 20000], respiracion: () => [1.1, 20000] }, fondoDe = (id, a, t) => { const [v, f] = FONDO[id] ? FONDO[id](t) : [.6, 20000]; return [suenaEn(a, t.lugar) ? v : 0, f]; };

const Recorrido = (() => {
  // El eje del cuerpo: a u metros de profundidad, cuánto se aparta del centro y hacia dónde mira. Sale recto del pasillo y llega recto a la puerta
  const suave = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); }, desvio = u => 2.7 * suave(u / 5) * (1 - Math.max(0, Math.min(1, (u - 15) / 13.5)) ** 2) ** 2 * Math.sin(u / 15 * 2 * Math.PI), curva = u => ({ x: desvio(u), h: Math.atan((desvio(u + .01) - desvio(u - .01)) / .02) });
  const ARCO = [0]; { const L = TRAMOS[TRAMOS.length - 1][1]; for (let i = 1; i <= L * 50; i++) ARCO.push(ARCO[i - 1] + Math.hypot(.02, desvio(i * .02) - desvio(i * .02 - .02))); }
  const NT = TRAMOS.length, G90 = Math.PI / 2, mod = (a, n) => ((a % n) + n) % n, TR = [];
  { let X = 0, Z = 0, g = 0, s = 0; TRAMOS.forEach(([lugar, len, giro], i) => { const l = LUGAR[lugar]; TR.push({ i, lugar, ...l, len, giro, g: g * G90, X, Z, s, antes: TRAMOS[mod(i - 1, NT)][2], aAntes: LUGAR[TRAMOS[mod(i - 1, NT)][0]].a, aLuego: LUGAR[TRAMOS[(i + 1) % NT][0]].a, c: Math.round(Math.cos(g * G90)), sn: Math.round(Math.sin(g * G90)) }); X += Math.sin(g * G90) * len; Z += Math.cos(g * G90) * len; g += giro; s += lugar === 'cuerpo' ? ARCO[ARCO.length - 1] : len; }); TR.X = X; TR.Z = Z; TR.largo = s; }
  const LARGO = TR.largo;
  // J numera los tramos sin fin: J = vuelta * NT + tramo
  const T = J => TR[mod(J, NT)], ox = J => Math.floor(J / NT) * TR.X, oz = J => Math.floor(J / NT) * TR.Z;
  const mundo = (J, x, u) => { const t = T(J); return [ox(J) + t.X + x * t.c + u * t.sn, oz(J) + t.Z - x * t.sn + u * t.c]; };
  const local = (J, X, Z) => { const t = T(J), a = X - ox(J) - t.X, b = Z - oz(J) - t.Z; return [a * t.c - b * t.sn, a * t.sn + b * t.c]; };
  function camino(s) { // punto y rumbo a los s metros; en las esquinas gira 90 grados en muy poco espacio
    const n = Math.floor(s / LARGO), q = s - n * LARGO; let i = NT - 1; while (TR[i].s > q) i--; const t = TR[i], J = n * NT + i, u = q - t.s; if (t.lugar === 'cuerpo') { let a = 0, b = ARCO.length - 1; while (b - a > 1) { const m = a + b >> 1; ARCO[m] > u ? b = m : a = m; } const e = (a + Math.min(1, (u - ARCO[a]) / (ARCO[b] - ARCO[a]))) * .02, c = curva(e), [X, Z] = mundo(J, c.x, e); return { J, X, Z, h: t.g + c.h }; } let k = -1, Je = J, R = 0;
    if (t.giro) { R = Math.min(t.r, T(J + 1).r); if (u > t.len - R) k = (u - t.len + R) / (2 * R); } if (k < 0 && t.antes) { const r = Math.min(t.r, T(J - 1).r); if (u < r) { R = r; k = .5 + u / (2 * r); Je = J - 1; } }
    if (k < 0) { const [X, Z] = mundo(J, 0, u); return { J, X, Z, h: t.g }; }
    const e = T(Je), a = k * G90, [X, Z] = mundo(Je, e.giro * R * (1 - Math.cos(a)), e.len - R + R * Math.sin(a)), z = k * k * (3 - 2 * k); return { J, X, Z, h: e.g + e.giro * z * G90 };
  }
  const ritmo = (falta, v) => falta < 9 ? Math.max(.42, v * (falta - 2.6) / 6.4) : v; // más despacio al llegar a la puerta
  const CORTE = 3.2; // a estos metros de la puerta se corta todo
  return { NT, TR, LARGO, T, ox, oz, mundo, local, camino, curva, ritmo, mod, CORTE };
})();
/* CÓMO SUENA algo a d metros y con tantas esquinas por medio: en el borde del círculo, apagado y con eco; de cerca, nítido y seco. */
function comoSuena(a, d, esquinas) {
  const R = a.radio, c = Math.max(0, Math.min(1, 1 - (d - R * .2) / (R * .8))), n = c ** 3 * .52 ** esquinas, borde = Math.max(0, Math.min(1, (R - d) / (R * .12)));
  return { nitido: n, vol: a.mudo ? 0 : a.vol * 1.6 * (.45 + .75 * c) * .7 ** esquinas * borde, paso: 240 + 15000 * n * n + 1500 * n, eco: (.12 + .9 * (1 - c)) * a.reverb };
}
