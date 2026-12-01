// Animación: el bucle retrógrado de un planeta explicado por tres modelos.
// Heliocéntrico (Copérnico, Kepler): la Tierra adelanta al planeta (o el planeta, si es
// interior, adelanta a la Tierra) en sus órbitas alrededor del Sol.
// Geocéntrico (Ptolomeo): el planeta gira en un epiciclo cuyo centro recorre un deferente
// alrededor de la Tierra. En los planetas exteriores el deferente lleva el ritmo del planeta
// y el epiciclo el del Sol; en Mercurio y Venus, al revés: el centro del epiciclo sigue la
// línea Tierra-Sol, como en el Almagesto.
// Plano (wiki de la Flat Earth Society): el Sol da vueltas sobre el centro del plano y el
// planeta gira alrededor del Sol.
// Con estas medidas, los tres producen el mismo recorrido aparente, que se dibuja abajo
// contra las estrellas. Órbitas circulares; la inclinación está exagerada para que el bucle
// se distinga.

import { ajustarLienzo, bucle, sinMovimiento, boton, barraControles, azar, escalaLetra } from './comun.js';

const INCLINACION = (5.5 * Math.PI) / 180; // las reales van de 0,8° a 7°; exagerada

// Periodo (años), radio medio de la órbita (UA) y fase del nodo, elegida para que se vea un bucle.
const PLANETAS = {
  mercurio: { nombre: 'Mercurio', T: 0.2408, R: 0.387, nodo: 1.1, color: '#b9b2a5', interior: true },
  venus: { nombre: 'Venus', T: 0.6152, R: 0.723, nodo: 1.1, color: '#ead9a6', interior: true },
  marte: { nombre: 'Marte', T: 1.881, R: 1.524, nodo: 1.1, color: '#d9714e' },
  jupiter: { nombre: 'Júpiter', T: 11.862, R: 5.203, nodo: 1.1, color: '#d8b48a' },
  saturno: { nombre: 'Saturno', T: 29.457, R: 9.537, nodo: 1.1, color: '#e2c98a' },
  urano: { nombre: 'Urano', T: 84.01, R: 19.19, nodo: 1.1, color: '#9fd6dc', telescopio: true },
  neptuno: { nombre: 'Neptuno', T: 164.8, R: 30.07, nodo: 1.1, color: '#6f93e8', telescopio: true },
};

const unitario = (a) => ({ x: Math.cos(a), y: Math.sin(a) });

export function retrogrado(contenedor) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('role', 'img');
  contenedor.append(canvas);

  let ctx, ancho, alto;
  let modelo = 'helio';
  let estela = false;
  // INICIO y FIN, en años desde la oposición (o la conjunción inferior); VEL, años por segundo
  let pl, INICIO, FIN, VEL, muestras, latMin, latMax, mitadFranja, estrellas, t;
  // Más allá de Marte, las distancias se comprimen (raíz cuadrada) para que quepa la órbita
  // de la Tierra; las direcciones, y por tanto el bucle de abajo, no cambian.
  let escala;

  // Posiciones reales (en UA) en el instante t, en años desde la oposición o la conjunción inferior
  function posiciones(s) {
    const at = 2 * Math.PI * s;
    const ap = (2 * Math.PI * s) / pl.T;
    const tierra = { x: Math.cos(at), y: Math.sin(at) };
    const planeta = {
      x: pl.R * Math.cos(ap), y: pl.R * Math.sin(ap),
      z: pl.R * Math.sin(ap - pl.nodo) * Math.sin(INCLINACION),
    };
    const dx = planeta.x - tierra.x, dy = planeta.y - tierra.y;
    const lat = Math.atan2(planeta.z, Math.hypot(dx, dy));
    // Altura en la franja: en los exteriores, respecto a la latitud que tendría visto desde el Sol,
    // para que el bucle no quede aplastado por la deriva lenta de toda la vuelta
    const alto = pl.interior ? lat : lat - Math.asin(planeta.z / pl.R);
    return { at, ap, lon: Math.atan2(dy, dx), lat, alto };
  }

  const envolver = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  // La franja de cielo de abajo se queda quieta mientras el planeta hace un bucle (alrededor de
  // cada oposición, o de cada conjunción inferior en Mercurio y Venus) y, entre un bucle y el
  // siguiente, se desliza hacia el este hasta el próximo. Así cada bucle se dibuja entero
  // contra unas estrellas quietas.
  let sinodico;
  const suave = (x) => x * x * (3 - 2 * x);
  function centroFranja(s) {
    // Bucle anterior (k) y fracción del camino hasta el siguiente (k + 1)
    const k = Math.floor(s / sinodico);
    const g = s / sinodico - k;
    const quieto = Math.min(0.45, Math.max(0.25, -INICIO / sinodico)); // tramo quieto a cada lado
    const lonA = posiciones(k * sinodico).lon, lonB = posiciones((k + 1) * sinodico).lon;
    const avance = (((lonB - lonA) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI); // siempre hacia el este
    const u = Math.min(1, Math.max(0, (g - quieto) / (1 - 2 * quieto)));
    return lonA + avance * suave(u);
  }

  // Puntos del dibujo de arriba, en unidades del dibujo, con el centro de la vista en (0, 0)
  function escena(p) {
    const rT = escala(1), rP = escala(pl.R);
    const uT = unitario(p.at), uP = unitario(p.ap);
    if (modelo === 'helio') {
      return { sol: { x: 0, y: 0 }, tierra: { x: rT * uT.x, y: rT * uT.y }, planeta: { x: rP * uP.x, y: rP * uP.y } };
    }
    const haciaSol = { x: -uT.x, y: -uT.y };
    if (modelo === 'geo') {
      // Deferente: el giro lento y grande; epiciclo: el otro
      const [rD, uD, rE, uE] = pl.interior ? [rT, haciaSol, rP, uP] : [rP, uP, rT, haciaSol];
      const centro = { x: rD * uD.x, y: rD * uD.y };
      const dSol = pl.interior ? (rT + rP) * 1.12 : rT;
      return {
        tierra: { x: 0, y: 0 }, centro, rD, rE,
        sol: { x: dSol * haciaSol.x, y: dSol * haciaSol.y },
        planeta: { x: centro.x + rE * uE.x, y: centro.y + rE * uE.y },
      };
    }
    const sol = { x: rT * haciaSol.x, y: rT * haciaSol.y };
    return { tierra: { x: 0, y: 0 }, sol, planeta: { x: sol.x + rP * uP.x, y: sol.y + rP * uP.y } };
  }

  function elegirPlaneta(clave) {
    pl = PLANETAS[clave];
    escala = pl.R > 2 ? (r) => Math.sqrt(r) : (r) => r;
    // Recorrido: al menos una vuelta entera del planeta alrededor del Sol, un año de la Tierra
    // y un periodo sinódico (de un bucle al siguiente). Empieza un poco antes del primer bucle.
    sinodico = 1 / Math.abs(1 - 1 / pl.T);
    let medio = 0;
    const paso = sinodico / 4000;
    for (let s = paso; s < sinodico / 2; s += paso) {
      if (envolver(posiciones(s).lon - posiciones(s - paso).lon) > 0) { medio = s; break; }
    }
    INICIO = -Math.min(medio * 3, sinodico * 0.35);
    FIN = INICIO + Math.max(1, pl.T, sinodico);
    // Unos seis segundos por bucle, sin que la vuelta entera pase de unos tres minutos
    VEL = Math.max(sinodico / 6, (FIN - INICIO) / 180);
    muestras = [];
    const dt = Math.min(sinodico, 1) / 90;
    for (let s = INICIO; s <= FIN + dt / 2; s += dt) muestras.push({ s, ...posiciones(s) });
    latMin = Math.min(...muestras.map((q) => q.alto));
    latMax = Math.max(...muestras.map((q) => q.alto));
    // Anchura: el bucle, con un margen a cada lado
    const lon0 = posiciones(0).lon;
    mitadFranja = 1.3 * Math.max(...muestras.filter((q) => q.s <= -INICIO).map((q) => Math.abs(envolver(q.lon - lon0))));
    // Estrellas repartidas por toda la vuelta del cielo, con la misma densidad en cualquier planeta
    const rnd = azar(5);
    estrellas = [];
    const n = Math.min(5000, Math.round((70 * Math.PI) / mitadFranja));
    for (let i = 0; i < n; i++) estrellas.push([rnd() * 2 * Math.PI, rnd(), 0.4 + rnd() * 1.1]);
    t = INICIO;
  }

  // Muestras del recorrido hasta el instante actual, terminadas en la posición exacta de ahora
  function hastaAhora() {
    const r = [];
    for (const q of muestras) { if (q.s > t) break; r.push(q); }
    r.push({ s: t, ...posiciones(t) });
    return r;
  }

  const fuente = () => `500 ${Math.round(12 * escalaLetra())}px "IBM Plex Sans", system-ui, sans-serif`;
  const punto = (P, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(P.x, P.y, r, 0, Math.PI * 2); ctx.fill(); };
  const circulo = (C, r, c) => { ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(C.x, C.y, r, 0, Math.PI * 2); ctx.stroke(); };

  function dibujar() {
    ctx.fillStyle = '#0f1930';
    ctx.fillRect(0, 0, ancho, alto);
    const altoArriba = alto * 0.58;
    const cx = ancho / 2, cy = altoArriba / 2 + 10;
    ctx.font = fuente();
    ctx.lineWidth = 1;
    ctx.textAlign = 'left';

    const rT = escala(1), rP = escala(pl.R);
    const extension = modelo === 'helio' ? Math.max(rT, rP)
      : modelo === 'geo' && pl.interior ? (rT + rP) * 1.12 : rT + rP;
    const k = Math.min(ancho * 0.42, altoArriba * 0.42) / extension;
    const aP = (q) => ({ x: cx + q.x * k, y: cy - q.y * k });
    const e = escena(posiciones(t));
    const S = aP(e.sol), T = aP(e.tierra), M = aP(e.planeta);
    const C = { x: cx, y: cy };

    // Órbitas y círculos de cada modelo
    ctx.setLineDash([3, 5]);
    if (modelo === 'helio') {
      circulo(C, rT * k, 'rgba(143,176,224,.4)');
      circulo(C, rP * k, 'rgba(143,176,224,.4)');
    } else if (modelo === 'geo') {
      circulo(C, e.rD * k, 'rgba(143,176,224,.4)');
      if (!pl.interior) circulo(C, rT * k, 'rgba(212,174,90,.35)');
      circulo(aP(e.centro), e.rE * k, colorTenue(.55));
    } else {
      ctx.fillStyle = 'rgba(29,58,95,.6)';
      ctx.beginPath(); ctx.arc(cx, cy, extension * k + 8, 0, Math.PI * 2); ctx.fill();
      circulo(C, rT * k, 'rgba(212,174,90,.5)');
      circulo(S, rP * k, colorTenue(.55));
    }
    ctx.setLineDash([]);

    if (estela) dibujarEstela(aP);

    // Línea de visión desde la Tierra (o desde el observador) hacia el planeta
    const ux = M.x - T.x, uy = M.y - T.y, n = Math.hypot(ux, uy) || 1, largo = Math.max(ancho, altoArriba);
    ctx.strokeStyle = 'rgba(212,174,90,.55)';
    ctx.beginPath(); ctx.moveTo(T.x, T.y); ctx.lineTo(T.x + (ux / n) * largo, T.y + (uy / n) * largo); ctx.stroke();
    if (modelo === 'geo') {
      ctx.strokeStyle = 'rgba(143,176,224,.6)';
      const D = aP(e.centro);
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(D.x, D.y); ctx.stroke();
      punto(D, 2.5, colorTenue(.7));
    }

    // Astros
    if (modelo === 'plano') punto(C, 4, '#ebe5d5');
    else punto(T, modelo === 'geo' ? 7 : 6, '#5b8fd6');
    punto(S, modelo === 'helio' ? 9 : 7.5, '#f2cf72');
    punto(M, 5, pl.color);

    // Rótulos: cada uno hacia fuera de su astro, para que no se monten aunque estén cerca
    const dirTS = { x: S.x - T.x, y: S.y - T.y };
    const perp = { x: uy / n, y: -ux / n };
    if (perp.y > 0) { perp.x *= -1; perp.y *= -1; }
    ctx.fillStyle = 'rgba(235,229,213,.85)';
    // El observador, lejos a la vez del Sol y del planeta
    const nS = Math.hypot(dirTS.x, dirTS.y) || 1;
    const lejos = { x: -(dirTS.x / nS + ux / n), y: -(dirTS.y / nS + uy / n) };
    if (Math.hypot(lejos.x, lejos.y) < 0.2) { lejos.x = perp.x; lejos.y = perp.y; }
    if (modelo === 'plano') {
      rotulo(C, lejos.x, lejos.y, 'Centro del plano', 9);
      rotulo(S, dirTS.x, dirTS.y, 'Sol', 11);
    } else {
      rotulo(T, lejos.x, lejos.y, 'Tierra', 10);
      rotulo(S, modelo === 'helio' ? -(T.x - S.x) : dirTS.x, modelo === 'helio' ? -(T.y - S.y) : dirTS.y, 'Sol', 12);
    }
    rotulo(M, perp.x, perp.y, pl.nombre, 8);
    if (modelo === 'geo') {
      const D = aP(e.centro);
      ctx.fillStyle = colorTenue(.9);
      // En el borde del epiciclo, de lado respecto al radio del deferente y hacia arriba
      let lx = -(D.y - cy), ly = D.x - cx;
      if (ly > 0) { lx = -lx; ly = -ly; }
      const nl = Math.hypot(lx, ly) || 1;
      rotulo({ x: D.x + (lx / nl) * e.rE * k, y: D.y + (ly / nl) * e.rE * k }, lx, ly, 'epiciclo', 4);
      ctx.fillStyle = 'rgba(143,176,224,.85)';
      ctx.fillText('deferente', cx + e.rD * k * 0.72 + 6, cy + e.rD * k * 0.72 + 4);
    }

    // Títulos y avisos
    ctx.fillStyle = 'rgba(235,229,213,.6)';
    const titulo = { helio: 'Modelo heliocéntrico (Copérnico, Kepler)', geo: 'Modelo geocéntrico (Ptolomeo)', plano: 'Modelo plano (Flat Earth Society)' }[modelo];
    ctx.fillText(titulo, 14, 20);
    ctx.textAlign = 'right';
    const años = (x) => x.toLocaleString('es-ES', { maximumFractionDigits: 1, minimumFractionDigits: 1 });
    ctx.fillText(`Año ${años(t - INICIO)} de ${años(FIN - INICIO)}`, ancho - 14, 38);
    ctx.textAlign = 'left';
    const avisos = [];
    if (pl.R > 2) avisos.push('Distancias comprimidas');
    if (pl.telescopio && modelo !== 'helio') avisos.push(`${pl.nombre}: solo con telescopio; ${modelo === 'geo' ? 'Ptolomeo no lo conocía' : 'misma disposición aplicada'}`);
    ctx.fillStyle = 'rgba(235,229,213,.45)';
    avisos.forEach((a, i) => ctx.fillText(a, 14, altoArriba - 4 - (avisos.length - 1 - i) * 15 * escalaLetra()));

    dibujarFranja(posiciones(t), altoArriba);
  }

  // Escribe un texto junto a P, desplazado en la dirección (dx, dy)
  function rotulo(P, dx, dy, texto, dist) {
    const n = Math.hypot(dx, dy) || 1;
    const ux = dx / n, uy = dy / n;
    const x = P.x + ux * dist, y = P.y + uy * dist;
    ctx.textAlign = ux > 0.35 ? 'left' : ux < -0.35 ? 'right' : 'center';
    ctx.textBaseline = uy > 0.35 ? 'top' : uy < -0.35 ? 'bottom' : 'middle';
    ctx.fillText(texto, x, y);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }

  function colorTenue(a) {
    const h = pl.color.slice(1);
    const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
    return `rgba(${r},${g},${b},${a})`;
  }

  // Estela: el camino que han dejado el planeta (y la Tierra, en el heliocéntrico) desde el
  // principio del recorrido
  function dibujarEstela(aP) {
    const camino = hastaAhora();
    const trazo = (clave, c) => {
      ctx.strokeStyle = c;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      camino.forEach((q, i) => {
        const P = aP(escena(q)[clave]);
        if (i === 0) ctx.moveTo(P.x, P.y); else ctx.lineTo(P.x, P.y);
      });
      ctx.stroke();
      ctx.lineWidth = 1;
    };
    if (modelo === 'helio') trazo('tierra', 'rgba(91,143,214,.7)');
    else trazo('sol', 'rgba(242,207,114,.45)');
    trazo('planeta', colorTenue(.8));
  }

  function dibujarFranja(p, altoArriba) {
    // --- Franja de cielo vista desde la Tierra, con el este a la izquierda ---
    const y0 = altoArriba + 10, hFranja = alto - y0 - 10;
    const c0 = centroFranja(t);
    const aPantalla = (lon, lat) => ({
      x: ancho / 2 - (envolver(lon - c0) / mitadFranja) * (ancho / 2 - 20),
      y: y0 + hFranja * (0.78 - ((lat - latMin) / (latMax - latMin || 1)) * 0.5),
    });
    ctx.fillStyle = '#0a1224';
    ctx.fillRect(10, y0, ancho - 20, hFranja);
    ctx.save();
    ctx.beginPath(); ctx.rect(10, y0, ancho - 20, hFranja); ctx.clip();
    ctx.fillStyle = 'rgba(243,236,216,.55)';
    for (const [lon, fy, fr] of estrellas) {
      if (Math.abs(envolver(lon - c0)) > mitadFranja * 1.05) continue;
      const P = aPantalla(lon, 0);
      ctx.beginPath(); ctx.arc(P.x, y0 + fy * hFranja, fr, 0, Math.PI * 2); ctx.fill();
    }
    // El Sol, cuando cae dentro de la franja (siempre, en Mercurio y Venus)
    const lonSol = p.at + Math.PI;
    if (Math.abs(envolver(lonSol - c0)) < mitadFranja * 1.05) {
      const P = aPantalla(lonSol, 0);
      punto(P, 7, '#f2cf72');
      ctx.fillStyle = 'rgba(235,229,213,.8)';
      ctx.textAlign = 'center';
      ctx.fillText('Sol', P.x, P.y - 12);
      ctx.textAlign = 'left';
    }
    // Camino del planeta: solo el tramo que cae dentro de la franja
    ctx.strokeStyle = colorTenue(.85);
    ctx.lineWidth = 2;
    ctx.beginPath();
    let dentro = false;
    for (const q of hastaAhora()) {
      if (Math.abs(envolver(q.lon - c0)) > mitadFranja * 1.1) { dentro = false; continue; }
      const P = aPantalla(q.lon, q.alto);
      if (dentro) ctx.lineTo(P.x, P.y); else ctx.moveTo(P.x, P.y);
      dentro = true;
    }
    ctx.stroke();
    ctx.lineWidth = 1;
    punto(aPantalla(p.lon, p.alto), 5, pl.color);
    ctx.restore();
    ctx.fillStyle = 'rgba(235,229,213,.7)';
    ctx.fillText('El cielo visto desde la Tierra', 18, y0 + 18);
    ctx.textAlign = 'right';
    ctx.fillText('Oeste', ancho - 18, y0 + hFranja - 8);
    ctx.textAlign = 'left';
    ctx.fillText('Este', 18, y0 + hFranja - 8);
  }

  function describir() {
    const n = pl.nombre;
    const quien = pl.interior ? `${n}, que va por dentro, adelanta a la Tierra` : `la Tierra adelanta a ${n}`;
    const d = {
      helio: `Animación, modelo heliocéntrico: ${quien} en sus órbitas alrededor del Sol; abajo, visto desde la Tierra, ${n} frena, retrocede y vuelve a avanzar entre las estrellas.`,
      geo: `Animación, modelo geocéntrico de Ptolomeo: ${n} gira en un epiciclo cuyo centro recorre un deferente alrededor de la Tierra; abajo, el mismo bucle visto contra las estrellas.`,
      plano: `Animación, modelo plano según la Flat Earth Society: el Sol da vueltas sobre el centro del plano y ${n} gira alrededor del Sol; abajo, el mismo bucle visto contra las estrellas.`,
    }[modelo];
    const años = Math.round((FIN - INICIO) * 10) / 10;
    canvas.setAttribute('aria-label', `${d} El recorrido dura ${String(años).replace('.', ',')} años, una vuelta entera.` + (estela ? ' Arriba se ve la estela del recorrido.' : ''));
  }

  function preparar() { ({ ctx, ancho, alto } = ajustarLienzo(canvas, 0.95)); }

  elegirPlaneta('marte');
  const anim = bucle(canvas, (dt) => {
    t += dt * VEL;
    if (t > FIN) t = INICIO;
    dibujar();
  });
  preparar();
  if (sinMovimiento()) { t = INICIO + (FIN - INICIO) / 2; anim.pausar(); }
  describir();
  dibujar();

  // --- Mandos ---
  const barra = barraControles(contenedor);
  const grupo = (titulo, botones) => {
    const g = document.createElement('div');
    g.className = 'grupo-botones';
    g.setAttribute('role', 'group');
    g.setAttribute('aria-label', titulo);
    const s = document.createElement('span');
    s.textContent = `${titulo}:`;
    g.append(s, ...botones);
    return g;
  };

  const bPlanetas = Object.entries(PLANETAS).map(([clave, p]) => {
    const b = boton(p.nombre, () => {
      elegirPlaneta(clave);
      bPlanetas.forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
      describir(); dibujar();
    }, { 'aria-pressed': String(clave === 'marte') });
    return b;
  });

  const bModelos = [
    ['helio', 'Heliocéntrico'], ['geo', 'Geocéntrico (Ptolomeo)'], ['plano', 'Plano (Flat Earth Society)'],
  ].map(([m, texto]) => {
    const b = boton(texto, () => {
      modelo = m;
      bModelos.forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
      describir(); dibujar();
    }, { 'aria-pressed': String(m === modelo) });
    return b;
  });

  const bEstela = boton('Dejar estela', () => {
    estela = !estela;
    bEstela.setAttribute('aria-pressed', String(estela));
    describir(); dibujar();
  }, { 'aria-pressed': 'false' });

  const bPausa = boton(anim.activo ? 'Pausar' : 'Reproducir', () => {
    if (anim.activo) anim.pausar(); else anim.reanudar();
    bPausa.textContent = anim.activo ? 'Pausar' : 'Reproducir';
  });

  barra.append(
    grupo('Planeta', bPlanetas),
    grupo('Modelo', bModelos),
    bEstela, bPausa,
    boton('Empezar de nuevo', () => { t = INICIO; dibujar(); }),
  );

  const ro = new ResizeObserver(() => { if (Math.abs(canvas.clientWidth - ancho) > 2) { preparar(); dibujar(); } });
  ro.observe(contenedor);

  const alCambiarLetra = () => dibujar();
  window.addEventListener('cambio-letra', alCambiarLetra);
  return { destruir() { anim.destruir(); ro.disconnect(); window.removeEventListener('cambio-letra', alCambiarLetra); } };
}
