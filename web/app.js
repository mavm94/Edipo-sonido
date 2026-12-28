{
  const $ = i => document.getElementById(i), pista = $('pista'); let dentro = false, paseo = null, anda = true, lento = true;
  $('entrar').onclick = () => {
    if (dentro || !paseo) return; dentro = true; Motor.despierta(); $('entrar').classList.add('ido'); setTimeout(() => $('entrar').hidden = true, 900); paseo.empieza(); paseo.foco();
  };
  const tactil = matchMedia('(pointer: coarse)').matches, pasos = tactil ? { golpe: 'Toca para golpear con el bastón', mira: 'Arrastra el dedo para mirar' } : { golpe: 'Haz clic para golpear con el bastón', mira: 'Mueve el ratón para mirar' };
  // Dos instrucciones, una detrás de otra; cada una se va cuando la persona ya lo ha hecho.
  const hechos = {}; let actual = ''; const pon = () => { actual = ['golpe', 'mira'].find(k => !hechos[k]) || ''; if (actual) { pista.textContent = pasos[actual]; pista.hidden = false; } pista.classList.toggle('fuera', !actual); };
  const hecho = k => {
    if (k === 'ciega' || k === 've') { if (actual === 'golpe') return; if (k === 'ciega') { pista.textContent = tactil ? 'Toca para golpear y seguir' : 'Haz clic para golpear y seguir'; pista.hidden = false; pista.classList.remove('fuera'); } else { pista.classList.add('fuera'); setTimeout(pon, 1300); } return; } // parado a oscuras
    if (hechos[k]) return; hechos[k] = true;
    if (k === 'dentro') { $('mandos').hidden = false; vidrio($('paso')); vidrio($('anda')); vidrio($('mudo')); setTimeout(pon, 900); } // ya en la calle
    else if (k === actual) { pista.classList.add('fuera'); setTimeout(pon, 1300); }
  };
  const abre = () => { paseo = monta($('calle'), hecho, p => { const e = $('entrar'); for (const k in p) e.style.setProperty('--' + k, p[k] + 'px'); }); $('entrar').classList.add(paseo ? 'lista' : 'sin'); if (!paseo) $('toca').textContent = 'Este navegador no puede dibujar la calle. Prueba con Safari, Chrome o Firefox al día.'; };
  $('paso').onclick = e => { if (!paseo) return; lento = !lento; paseo.marcha(lento ? .45 : 1); $('paso').textContent = lento ? 'Paso normal' : 'Reducir el paso'; if (e.detail) paseo.foco(); };
  $('anda').onclick = e => { if (!paseo) return; anda = !anda; paseo.anda(anda); $('anda').textContent = anda ? 'Parar de andar' : 'Seguir andando'; if (e.detail) paseo.foco(); };
  $('mudo').onclick = () => { Motor.mudo = !Motor.mudo; $('mudo').textContent = Motor.mudo ? 'Oír' : 'Silenciar'; $('mudo').setAttribute('aria-pressed', Motor.mudo); };
  const admin = /\/admin\/?$/.test(location.pathname) || location.hash === '#admin'; addEventListener('hashchange', () => location.reload());
  if (admin) { document.title = 'Plano de sonidos'; $('entrar').hidden = true; Ajustes.listo.then(() => montaAdmin($('admin'))); } else Promise.all([Ajustes.listo, Portada.listo]).then(abre);
  Ajustes.listo.then(() => Motor.prepara([...Object.keys(AMBIENTE), ...Ajustes.situados()]));
}
