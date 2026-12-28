/* Calcula los bocetos de sonido aparte, para que el paseo no se pare mientras. */
self.window = self; importScripts('sintesis.js');
onmessage = ({ data: id }) => { try { const x = Sintesis.haz(id); postMessage({ id, x }, [x.buffer]); } catch { postMessage({ id }); } };
