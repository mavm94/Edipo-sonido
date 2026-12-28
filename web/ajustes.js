/* AJUSTES de cada sonido: los de recorrido.js y, encima, lo que se cambia en /admin.
   Con servidor (el contenedor) se guarda allí y lo oye todo el mundo. Sin servidor, solo en este navegador. */
window.Ajustes = (() => {
  const BASE = { vol: 1, reverb: 1, tono: 1, graves: 0, agudos: 0, dist: 0, rep: 0, filtro: 'ninguno', mudo: false }, CLAVE = 'edipo.ajustes';
  const oyen = new Set(), blobs = new Map(), hechos = new Map(), cola = new Map(); let mios = {}, base = null, servidor = false, estado = 'navegador';
  const original = id => { const s = SONIDOS[id] ??= {}; s.b0 ??= !!s.bucle; return { ...BASE, nombre: s.nombre || 'Sonido nuevo', bucle: s.b0, ...SITIOS[id], ...(AMBIENTE[id] && { zonas: AMBIENTE[id].zonas }) }; };
  const de = id => { let a = hechos.get(id); if (!a) { a = { ...original(id), ...mios[id] }; if (a.tramo >= TRAMOS.length) a.tramo = TRAMOS.length - 1; hechos.set(id, a); SONIDOS[id].bucle = a.bucle; } return a; };
  const situados = () => [...new Set([...Object.keys(SITIOS), ...Object.keys(mios)])].filter(id => { const a = de(id); return a.radio && !a.quitado && (SITIOS[id] || a.nuevo); });
  const contigo = () => [...Object.keys(AMBIENTE), ...Object.keys(mios).filter(id => { const a = de(id); return a.nuevo && a.contigo && !a.quitado; })], fondos = () => contigo().filter(id => !AMBIENTE[id]?.cuando);
  const avisa = (id, que) => oyen.forEach(f => f(id, que)), di = e => { if (estado !== e) { estado = e; avisa(null, 'estado'); } };
  // Todas las llamadas llevan la cabecera X-Edipo, que otra web no puede mandar en tu nombre
  const api = async (m, u, cuerpo, tipo) => { const r = await fetch('/api/' + u, { method: m, headers: { 'X-Edipo': '1', ...(cuerpo ? { 'Content-Type': tipo || 'application/json' } : {}) }, body: cuerpo && !tipo ? JSON.stringify(cuerpo) : cuerpo }); const j = await r.json().catch(() => ({})); if (!r.ok) { if (r.status === 401) di('sesion'); throw Object.assign(Error(j.error || 'El servidor no responde'), { status: r.status }); } return j; };
  // Se manda cuando se deja de mover el mando, y de uno en uno por sonido
  async function sube(id) { const q = cola.get(id); if (!q || q.va) return; q.va = true; const v = mios[id]; di('guardando'); try { await api('PUT', 'ajustes/' + id, v || {}); q.va = false; if (mios[id] !== v) return sube(id); cola.delete(id); if (!cola.size) di('guardado'); } catch (e) { q.va = false; if (estado !== 'sesion') di('error'); } }
  const pon = (id, v, que = 'mezcla') => {
    mios[id] = v; hechos.delete(id); de(id);
    if (servidor) { const q = cola.get(id) || {}; clearTimeout(q.t); q.t = setTimeout(() => sube(id), 500); cola.set(id, q); } else try { localStorage.setItem(CLAVE, JSON.stringify(mios)); } catch { di('error'); }
    avisa(id, que);
  };
  const almacen = () => base ||= new Promise((si, no) => { const r = indexedDB.open('edipo', 1); r.onupgradeneeded = () => r.result.createObjectStore('audio'); r.onsuccess = () => si(r.result); r.onerror = () => no(r.error); });
  const alm = async (modo, f) => { const b = await almacen(); return new Promise((si, no) => { const t = b.transaction('audio', modo), r = f(t.objectStore('audio')); t.oncomplete = () => si(r.result); t.onerror = t.onabort = () => no(t.error); }); };
  const listo = (async () => {
    try { const r = await fetch('/api/ajustes', { signal: AbortSignal.timeout(6000) }); const j = await r.json(); if (r.ok && j.sonidos) { mios = j.sonidos; servidor = true; estado = 'guardado'; hechos.clear(); return; } } catch { }
    try { mios = JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch { }
    try { const [k, v] = await Promise.all([alm('readonly', s => s.getAllKeys()), alm('readonly', s => s.getAll())]); k.forEach((id, i) => blobs.set(id, v[i])); } catch { } hechos.clear();
  })();
  const sinAudio = id => { const v = { ...mios[id] }; delete v.audio; return v; };
  const audioFuera = async id => { if (servidor) await api('DELETE', 'audio/' + id); else if (blobs.has(id)) await alm('readwrite', s => s.delete(id)); blobs.delete(id); mios[id] = sinAudio(id); };
  return {
    de, situados, contigo, fondos, listo, api, cambia: (id, c, que) => pon(id, { ...mios[id], ...c }, que), blob: id => blobs.get(id), tocado: id => Object.keys(mios[id] || {}).length > 0,
    ruta: id => servidor && de(id).audio ? '/audio/' + de(id).audio.f : '', get servidor() { return servidor; }, get estado() { return estado; }, reintenta: () => { di('guardado'); [...cola.keys()].forEach(sube); },
    async graba(id, f) { let audio = { nombre: f.name, tam: f.size }; if (servidor) audio = (await api('PUT', 'audio/' + id + '?nombre=' + encodeURIComponent(f.name), f, 'application/octet-stream')).audio; else { await alm('readwrite', s => s.put(f, id)); blobs.set(id, f); } pon(id, { ...mios[id], audio }, 'audio'); },
    async borraAudio(id) { await audioFuera(id); pon(id, sinAudio(id), 'audio'); }, async original(id) { await audioFuera(id); pon(id, {}, 'audio'); },
    anade(v) { let n = 1; while (mios['nuevo-' + n]) n++; const id = 'nuevo-' + n; pon(id, { nombre: 'Sonido nuevo ' + n, nuevo: true, bucle: true, color: LUNA, cada: [2, 5], ...v }, 'nuevo'); return id; },
    async quita(id) { await audioFuera(id); pon(id, { quitado: true }, 'quitado'); },
    escucha: f => oyen.add(f), pendiente: () => cola.size > 0,
  };
})();
