// Portadas de los módulos de Cosmoastrología.
//
// Dibuja una portada de 1600 × 900 px por módulo con el estilo común de las láminas
// comparativas (fondo #14203a, Literata + IBM Plex Sans, píldora «ESQUEMA» dorada,
// lapislázuli y oro) y la guarda en WebP en img/portadas/: <slug>.webp a tamaño
// completo y <slug>-pequena.webp a 640 × 360 para el temario.
//
// Uso:  node contenido/portadas/generar-portadas.mjs CARPETA_DE_FUENTES
// La carpeta debe tener Literata[opsz,wght].ttf e IBMPlexSans[wdth,wght].ttf
// (de github.com/google/fonts, carpetas ofl/literata y ofl/ibmplexsans).
// Necesita Playwright con Chromium.

import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SALIDA = join(RAIZ, 'img', 'portadas');
const FUENTES = process.argv[2];
if (!FUENTES) { console.error('Falta la carpeta de fuentes'); process.exit(1); }

const C = {
  fondo: '#14203a', sup: '#22355a', tinta: '#ebe5d5', suave: '#a9b2c4', oro: '#d4ae5a',
  lapis: '#8fb0e0', marte: '#d9826b', raya: '#3a4a6a', suelo: '#0b1326', cielo: '#0f1930',
};

// ---------- utilidades de dibujo (caja de 800 × 760) ----------

const r1 = (v) => Math.round(v * 10) / 10;
function azar(semilla) { let s = semilla; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }
function circ(cx, cy, r, { relleno = 'none', trazo = 'none', g = 2, op = 1, guion = '' } = {}) {
  return `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(r)}" fill="${relleno}" stroke="${trazo}" stroke-width="${g}" opacity="${op}"${guion ? ` stroke-dasharray="${guion}"` : ''}/>`;
}
function elip(cx, cy, rx, ry, { relleno = 'none', trazo = 'none', g = 2, op = 1, guion = '' } = {}) {
  return `<ellipse cx="${r1(cx)}" cy="${r1(cy)}" rx="${r1(rx)}" ry="${r1(ry)}" fill="${relleno}" stroke="${trazo}" stroke-width="${g}" opacity="${op}"${guion ? ` stroke-dasharray="${guion}"` : ''}/>`;
}
function linea(x1, y1, x2, y2, color, g = 2, op = 1, guion = '') {
  return `<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}" stroke="${color}" stroke-width="${g}" opacity="${op}" stroke-linecap="round"${guion ? ` stroke-dasharray="${guion}"` : ''}/>`;
}
function ruta(d, { relleno = 'none', trazo = 'none', g = 2, op = 1, guion = '' } = {}) {
  return `<path d="${d}" fill="${relleno}" stroke="${trazo}" stroke-width="${g}" opacity="${op}" stroke-linecap="round" stroke-linejoin="round"${guion ? ` stroke-dasharray="${guion}"` : ''}/>`;
}
function texto(x, y, t, { tam = 22, color = C.suave, ancla = 'middle', peso = 400, serif = false, op = 1 } = {}) {
  const fam = serif ? 'Literata' : 'IBM Plex Sans';
  return `<text x="${r1(x)}" y="${r1(y)}" font-family="${fam}" font-size="${tam}" font-weight="${peso}" fill="${color}" text-anchor="${ancla}" opacity="${op}">${t}</text>`;
}
function arco(cx, cy, r, a0, a1) { // ángulos en grados, 0 = este, sentido horario en pantalla
  const p = (a) => [cx + r * Math.cos(a * Math.PI / 180), cy + r * Math.sin(a * Math.PI / 180)];
  const [x0, y0] = p(a0), [x1, y1] = p(a1);
  return `M ${r1(x0)} ${r1(y0)} A ${r1(r)} ${r1(r)} 0 ${Math.abs(a1 - a0) > 180 ? 1 : 0} 1 ${r1(x1)} ${r1(y1)}`;
}
function estrellas(n, semilla, caja, color = C.tinta) {
  const az = azar(semilla); const [x0, y0, x1, y1] = caja; let s = '';
  for (let i = 0; i < n; i++) s += circ(x0 + az() * (x1 - x0), y0 + az() * (y1 - y0), 0.8 + az() * 1.8, { relleno: color, op: 0.25 + az() * 0.6 });
  return s;
}
// Globo con ecuador y meridianos
function globo(cx, cy, r, color = C.lapis) {
  let s = circ(cx, cy, r, { relleno: C.sup, trazo: color, g: 2.5 });
  s += elip(cx, cy, r, r * 0.28, { trazo: color, g: 1.5, op: 0.8 });
  s += elip(cx, cy, r * 0.45, r, { trazo: color, g: 1.2, op: 0.55 });
  s += linea(cx, cy - r, cx, cy + r, color, 1.2, 0.55);
  return s;
}
// Disco plano visto en perspectiva, con el polo en el centro y anillo de hielo
function discoPlano(cx, cy, rx, ry, color = C.lapis) {
  let s = elip(cx, cy + ry * 0.18, rx, ry, { relleno: C.suelo, op: 0.9 });
  s += elip(cx, cy, rx, ry, { relleno: C.sup, trazo: color, g: 2.5 });
  s += elip(cx, cy, rx * 0.93, ry * 0.93, { trazo: C.tinta, g: 5, op: 0.5 });
  for (const k of [0.66, 0.4]) s += elip(cx, cy, rx * k, ry * k, { trazo: color, g: 1.2, op: 0.6 });
  for (let a = 0; a < 180; a += 30) {
    const c = Math.cos(a * Math.PI / 180), si = Math.sin(a * Math.PI / 180);
    s += linea(cx - rx * 0.88 * c, cy - ry * 0.88 * si, cx + rx * 0.88 * c, cy + ry * 0.88 * si, color, 1, 0.4);
  }
  s += circ(cx, cy, 4, { relleno: C.tinta });
  return s;
}
function sol(cx, cy, r) {
  let s = '';
  for (let a = 0; a < 360; a += 30) {
    const c = Math.cos(a * Math.PI / 180), si = Math.sin(a * Math.PI / 180);
    s += linea(cx + c * r * 1.3, cy + si * r * 1.3, cx + c * r * 1.65, cy + si * r * 1.65, C.oro, 2.5, 0.85);
  }
  return s + circ(cx, cy, r, { relleno: C.oro });
}
function etiquetaCaja(x, y, lineas, opc = {}) {
  return lineas.map((t, i) => texto(x, y + i * (opc.tam || 21) * 1.3, t, opc)).join('');
}

// ---------- emblemas ----------

const EMBLEMAS = {
  // 0. Introducción: un mismo cielo y cuatro maneras de explicarlo
  introduccion() {
    let s = '';
    const cx = 400, hz = 470;
    s += `<clipPath id="cupula"><rect x="0" y="0" width="800" height="${hz}"/></clipPath>`;
    s += ruta(`M ${cx - 210} ${hz} A 210 210 0 0 1 ${cx + 210} ${hz} Z`, { relleno: C.cielo, trazo: C.oro, g: 2.5 });
    s += `<g clip-path="url(#cupula)">${estrellas(60, 7, [200, 270, 600, hz - 10])}</g>`;
    s += linea(150, hz, 650, hz, C.tinta, 2.5, 0.8);
    // observador
    s += circ(cx, hz - 44, 9, { relleno: C.tinta }) + linea(cx, hz - 34, cx, hz - 12, C.tinta, 4) +
      linea(cx, hz - 12, cx - 9, hz, C.tinta, 4) + linea(cx, hz - 12, cx + 9, hz, C.tinta, 4) +
      linea(cx, hz - 28, cx + 22, hz - 46, C.tinta, 3.5);
    s += texto(cx, hz + 44, 'Lo que se observa', { tam: 22, color: C.oro, peso: 600 });
    // cuatro maneras de explicarlo
    const m = [
      [120, 120, 'globo', 'Tierra esférica'], [680, 120, 'plano', 'Tierra plana'],
      [120, 650, 'geo', 'Tierra en el centro'], [680, 650, 'helio', 'Sol en el centro'],
    ];
    for (const [x, y, tipo, nombre] of m) {
      s += linea(x, y, cx + (x < cx ? -150 : 150), y < 400 ? hz - 150 : hz + 10, C.raya, 1.5, 1, '4 6');
      s += circ(x, y, 74, { relleno: C.fondo, trazo: C.raya, g: 1.5 });
      if (tipo === 'globo') s += globo(x, y, 46);
      if (tipo === 'plano') s += discoPlano(x, y + 4, 56, 24);
      if (tipo === 'geo') { s += circ(x, y, 52, { trazo: C.suave, g: 1, op: 0.6 }) + circ(x, y, 32, { trazo: C.suave, g: 1, op: 0.6 }) + circ(x, y, 13, { relleno: C.lapis }) + circ(x + 32, y, 7, { relleno: C.oro }); }
      if (tipo === 'helio') { s += circ(x, y, 52, { trazo: C.suave, g: 1, op: 0.6 }) + circ(x, y, 32, { trazo: C.suave, g: 1, op: 0.6 }) + sol(x, y, 10) + circ(x - 52, y, 7, { relleno: C.lapis }); }
      s += texto(x, y + 104, nombre, { tam: 20, color: C.tinta });
    }
    return { svg: s, pie: 'Un mismo cielo y varias explicaciones: el curso las presenta en pie de igualdad.' };
  },

  // 1. Mirar el cielo: el giro de las estrellas alrededor de Polaris
  'mirar-el-cielo'() {
    let s = '';
    const px = 430, py = 270, hz = 600;
    const az = azar(11);
    s += `<clipPath id="sobreHorizonte"><rect x="0" y="0" width="800" height="${hz}"/></clipPath><g mask="url(#borde)"><g clip-path="url(#sobreHorizonte)">`;
    for (let r = 28; r < 560; r += 22 + az() * 14) {
      const a0 = az() * 360, largo = 50 + az() * 70;
      const dorada = az() < 0.12;
      s += ruta(arco(px, py, r, a0, a0 + largo), { trazo: dorada ? C.oro : C.tinta, g: dorada ? 2.4 : 1.6, op: dorada ? 0.95 : 0.35 + az() * 0.45 });
    }
    s += '</g>';
    s += circ(px, py, 6, { relleno: C.oro }) + circ(px, py, 14, { trazo: C.oro, g: 1.5, op: 0.6 });
    s += texto(px + 24, py - 18, 'Polaris', { tam: 22, color: C.oro, ancla: 'start', peso: 600 });
    s += `<rect x="0" y="${hz}" width="800" height="160" fill="${C.suelo}"/>`;
    s += ruta(`M 0 ${hz} Q 120 ${hz - 26} 230 ${hz - 6} T 470 ${hz - 14} T 800 ${hz - 4} L 800 ${hz + 4} L 0 ${hz + 4} Z`, { relleno: C.suelo });
    s += '</g>';
    // observador mirando al norte
    const ox = 200, oy = hz - 8;
    s += circ(ox, oy - 52, 9, { relleno: C.tinta, op: 0.9 }) + linea(ox, oy - 42, ox, oy - 16, C.tinta, 4, 0.9) +
      linea(ox, oy - 16, ox - 9, oy, C.tinta, 4, 0.9) + linea(ox, oy - 16, ox + 9, oy, C.tinta, 4, 0.9) +
      linea(ox, oy - 36, ox + 22, oy - 54, C.tinta, 3.5, 0.9);
    s += linea(ox + 24, oy - 58, px - 18, py + 14, C.oro, 1.5, 0.5, '3 7');
    s += texto(px, hz + 44, 'Norte', { tam: 20, color: C.suave });
    return { svg: s, pie: 'Las estrellas trazan arcos alrededor de Polaris a lo largo de la noche: un hecho que cualquiera puede observar.' };
  },

  // 2. La visión moderna: el Sol en el centro y los planetas en órbitas
  'la-vision-moderna'() {
    let s = estrellas(70, 21, [20, 20, 780, 740]);
    const cx = 400, cy = 380;
    const orbitas = [70, 110, 155, 205, 275, 340];
    const az = azar(5);
    orbitas.forEach((r, i) => {
      s += elip(cx, cy, r, r * 0.92, { trazo: i === 2 ? C.lapis : C.suave, g: i === 2 ? 2 : 1.2, op: i === 2 ? 0.9 : 0.45 });
      const a = az() * Math.PI * 2;
      const x = cx + r * Math.cos(a), y = cy + r * 0.92 * Math.sin(a);
      const tam = [5, 7, 8, 6, 15, 12][i];
      s += circ(x, y, tam, { relleno: i === 2 ? C.lapis : [C.suave, C.tinta, C.lapis, C.marte, C.oro, C.tinta][i], op: i === 2 ? 1 : 0.85 });
      if (i === 2) { s += circ(x, y, 18, { trazo: C.suave, g: 1, op: 0.6 }) + circ(x + 18, y, 3, { relleno: C.tinta }); s += texto(x + 26, y + 34, 'Tierra', { tam: 20, color: C.lapis, ancla: 'start' }); }
      if (i === 5) s += elip(x, y, 24, 7, { trazo: C.tinta, g: 1.5, op: 0.7 });
    });
    s += sol(cx, cy, 26);
    s += texto(cx, cy + 74, 'Sol', { tam: 20, color: C.oro });
    return { svg: s, pie: 'Lo sostiene la astronomía moderna: el Sol en el centro del sistema solar y la Tierra como un planeta más.' };
  },

  // 3. Cosmologías antiguas: Mesopotamia, Egipto y Grecia
  'cosmologias-antiguas'() {
    let s = '';
    // Mesopotamia: el mapa babilónico del mundo
    let x = 200, y = 195;
    for (let k = 0; k < 8; k++) {
      const a = (k * 45 + 22) * Math.PI / 180;
      const p = (rr, da) => [x + rr * Math.cos(a + da), y + rr * Math.sin(a + da)];
      const [ax, ay] = p(128, -0.16), [bx, by] = p(128, 0.16), [tx, ty] = p(172, 0);
      s += ruta(`M ${r1(ax)} ${r1(ay)} L ${r1(tx)} ${r1(ty)} L ${r1(bx)} ${r1(by)}`, { trazo: C.suave, g: 1.5, op: 0.7 });
    }
    s += circ(x, y, 128, { relleno: C.sup, trazo: C.lapis, g: 2.5 }) + circ(x, y, 98, { relleno: C.fondo, trazo: C.lapis, g: 2 });
    s += ruta(`M ${x - 30} ${y - 96} C ${x - 10} ${y - 30} ${x + 10} ${y + 30} ${x + 20} ${y + 96}`, { trazo: C.lapis, g: 1.5, op: 0.6 });
    s += circ(x, y, 14, { trazo: C.oro, g: 2 });
    s += etiquetaCaja(x, 405, ['Mesopotamia', 'la tierra, un disco rodeado de agua'], { tam: 19, color: C.tinta });
    // Egipto: Nut arqueada sobre Geb
    x = 600; y = 250;
    s += ruta(`M ${x - 150} ${y + 70} L ${x - 150} ${y - 40} Q ${x - 150} ${y - 140} ${x - 50} ${y - 140} L ${x + 50} ${y - 140} Q ${x + 150} ${y - 140} ${x + 150} ${y - 40} L ${x + 150} ${y + 70} L ${x + 118} ${y + 70} L ${x + 118} ${y - 40} Q ${x + 118} ${y - 108} ${x + 50} ${y - 108} L ${x - 50} ${y - 108} Q ${x - 118} ${y - 108} ${x - 118} ${y - 40} L ${x - 118} ${y + 70} Z`, { relleno: C.cielo, trazo: C.oro, g: 2 });
    s += estrellas(16, 3, [x - 112, y - 136, x + 112, y - 114], C.oro);
    s += linea(x - 170, y + 70, x + 170, y + 70, C.tinta, 3, 0.8);
    s += sol(x + 70, y - 60, 12);
    s += linea(x, y - 104, x, y + 66, C.suave, 1.5, 0.5, '4 6');
    s += etiquetaCaja(x, 405, ['Egipto', 'Nut, el cielo, sobre Geb, la tierra'], { tam: 19, color: C.tinta });
    // Grecia y Roma: esferas alrededor de la Tierra
    x = 400; y = 575;
    for (const r of [110, 92, 75, 60, 46]) s += circ(x, y, r, { trazo: C.suave, g: 1.3, op: 0.55 });
    s += circ(x, y, 110, { trazo: C.oro, g: 2 });
    s += globo(x, y, 24);
    s += circ(x + 46, y, 5, { relleno: C.tinta }) + circ(x - 62 * 0.7, y - 62 * 0.7, 6, { relleno: C.oro });
    s += etiquetaCaja(x, y + 150, ['Grecia y Roma', 'esferas alrededor de la Tierra'], { tam: 19, color: C.tinta });
    return { svg: s, pie: 'Mapa babilónico del mundo (s. VI a. C.), el cielo egipcio de Nut y Geb y las esferas de Aristóteles y Ptolomeo, simplificados.' };
  },

  // 4. Otras tradiciones: China, mayas e India védica
  'otras-tradiciones'() {
    let s = '';
    // China: el cielo redondo sobre la tierra cuadrada (gaitian)
    let x = 200, y = 175;
    s += ruta(`M ${x - 140} ${y + 10} A 140 110 0 0 1 ${x + 140} ${y + 10}`, { relleno: C.cielo, trazo: C.oro, g: 2.5 });
    s += estrellas(14, 9, [x - 110, y - 80, x + 110, y - 5], C.oro);
    s += `<rect x="${x - 85}" y="${y + 30}" width="170" height="90" fill="${C.sup}" stroke="${C.lapis}" stroke-width="2.5"/>`;
    s += linea(x, y + 30, x, y + 120, C.lapis, 1.2, 0.5) + linea(x - 85, y + 75, x + 85, y + 75, C.lapis, 1.2, 0.5);
    s += etiquetaCaja(x, 345, ['China', 'cielo redondo, tierra cuadrada'], { tam: 19, color: C.tinta });
    // India védica: Dyaus y Prithvi, dos mitades
    x = 600; y = 175;
    s += ruta(`M ${x - 140} ${y - 4} A 140 110 0 0 1 ${x + 140} ${y - 4} Z`, { relleno: C.cielo, trazo: C.oro, g: 2.5 });
    s += estrellas(12, 4, [x - 100, y - 80, x + 100, y - 20], C.oro);
    s += ruta(`M ${x - 140} ${y + 14} A 140 100 0 0 0 ${x + 140} ${y + 14} Z`, { relleno: C.sup, trazo: C.lapis, g: 2.5 });
    s += sol(x, y + 5, 7);
    s += etiquetaCaja(x, 345, ['India védica', 'el cielo y la tierra, dos mitades'], { tam: 19, color: C.tinta });
    // Mayas: la ceiba entre trece cielos y nueve inframundos
    x = 400; y = 555;
    for (let k = 0; k < 13; k++) s += linea(x - 70 - k * 6, y - 40 - k * 9, x + 70 + k * 6, y - 40 - k * 9, C.oro, 1.2, 0.25 + k * 0.03);
    for (let k = 0; k < 9; k++) s += linea(x - 70 - k * 6, y + 40 + k * 9, x + 70 + k * 6, y + 40 + k * 9, C.lapis, 1.2, 0.25 + k * 0.04);
    s += linea(x - 170, y + 22, x + 170, y + 22, C.tinta, 3, 0.8);
    s += ruta(`M ${x} ${y + 22} L ${x} ${y - 70} M ${x} ${y - 40} L ${x - 50} ${y - 95} M ${x} ${y - 50} L ${x + 55} ${y - 105} M ${x} ${y - 70} L ${x - 15} ${y - 125} M ${x} ${y - 70} L ${x + 20} ${y - 130}`, { trazo: C.tinta, g: 5 });
    s += ruta(`M ${x} ${y + 22} L ${x - 30} ${y + 60} M ${x} ${y + 22} L ${x + 34} ${y + 58}`, { trazo: C.tinta, g: 3.5, op: 0.8 });
    s += etiquetaCaja(x, 728, ['Mayas', 'trece cielos, nueve inframundos y la ceiba'], { tam: 19, color: C.tinta });
    return { svg: s, pie: 'Según el Zhoubi suanjing (China), el Rigveda (India) y las inscripciones y códices mayas. Esquemas simplificados.' };
  },

  // 5. Tierra plana y modelos geocéntricos: dos columnas, como en las láminas
  'tierra-plana-y-geocentrismo'() {
    let s = '';
    s += `<rect x="20" y="20" width="360" height="6" fill="${C.lapis}"/><rect x="420" y="20" width="360" height="6" fill="${C.oro}"/>`;
    s += texto(20, 72, 'Tierra plana', { tam: 34, color: C.lapis, ancla: 'start', serif: true });
    s += texto(420, 72, 'Tierra esférica', { tam: 34, color: C.oro, ancla: 'start', serif: true });
    s += linea(400, 40, 400, 700, C.raya, 1.5);
    // plano: disco bajo la bóveda
    let x = 200, y = 470;
    s += ruta(`M ${x - 170} ${y} A 170 220 0 0 1 ${x + 170} ${y}`, { relleno: C.cielo, trazo: C.lapis, g: 2, op: 0.95 });
    s += estrellas(26, 12, [x - 120, y - 200, x + 120, y - 60]);
    s += discoPlano(x, y, 170, 52);
    s += elip(x, y - 120, 70, 20, { trazo: C.oro, g: 1.5, op: 0.6, guion: '5 6' });
    s += sol(x + 64, y - 126, 9);
    s += etiquetaCaja(x, y + 140, ['Lo sostiene: Samuel Rowbotham,', 'el mapa de Gleason (1892)', 'y el movimiento actual'], { tam: 19, color: C.suave });
    // geocéntrico esférico
    x = 600; y = 380;
    for (const r of [165, 140, 116, 94, 74, 56, 40]) s += circ(x, y, r, { trazo: C.suave, g: 1.2, op: 0.5 });
    s += circ(x, y, 165, { trazo: C.oro, g: 2 });
    s += estrellas(30, 8, [x - 110, y - 160, x + 110, y - 140], C.oro);
    s += globo(x, y, 22);
    s += circ(x + 40, y, 5, { relleno: C.tinta }) + circ(x - 74 * 0.6, y + 74 * 0.8, 9, { relleno: C.oro });
    s += etiquetaCaja(x, 600, ['Lo sostiene: Aristóteles,', 'Ptolomeo, la Edad Media', 'y los geocentristas actuales'], { tam: 19, color: C.suave });
    return { svg: s, pie: 'Dos modelos con la Tierra inmóvil en el centro. El color marca la columna, no da la razón a ninguno.' };
  },

  // 6. Comparativa: dos preguntas, cuatro respuestas
  comparativa() {
    let s = '';
    const x0 = 190, y0 = 110, w = 290, h = 290;
    s += texto(x0 + w / 2, y0 - 34, 'Tierra plana', { tam: 22, color: C.lapis, peso: 600 });
    s += texto(x0 + w * 1.5, y0 - 34, 'Tierra esférica', { tam: 22, color: C.oro, peso: 600 });
    s += `<text transform="translate(${x0 - 34} ${y0 + h / 2}) rotate(-90)" font-family="IBM Plex Sans" font-size="22" font-weight="600" fill="${C.tinta}" text-anchor="middle">Tierra en el centro</text>`;
    s += `<text transform="translate(${x0 - 34} ${y0 + h * 1.5}) rotate(-90)" font-family="IBM Plex Sans" font-size="22" font-weight="600" fill="${C.tinta}" text-anchor="middle">Sol en el centro</text>`;
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      const vacia = i === 0 && j === 1;
      s += `<rect x="${x0 + i * w + 8}" y="${y0 + j * h + 8}" width="${w - 16}" height="${h - 16}" rx="18" fill="${vacia ? C.fondo : C.sup}" stroke="${vacia ? C.raya : (i ? C.oro : C.lapis)}" stroke-width="2"${vacia ? ' stroke-dasharray="8 8"' : ''}/>`;
    }
    let cx = x0 + w / 2, cy = y0 + h / 2;
    s += ruta(`M ${cx - 100} ${cy + 30} A 100 130 0 0 1 ${cx + 100} ${cy + 30}`, { trazo: C.lapis, g: 1.5, op: 0.7 });
    s += discoPlano(cx, cy + 30, 100, 32);
    s += sol(cx + 40, cy - 50, 8);
    s += texto(cx, cy + 118, 'Antigüedad y movimiento actual', { tam: 17, color: C.suave });
    cx = x0 + w * 1.5;
    for (const r of [100, 76, 54]) s += circ(cx, cy - 6, r, { trazo: C.suave, g: 1.2, op: 0.55 });
    s += globo(cx, cy - 6, 22) + sol(cx + 54, cy - 6, 8);
    s += texto(cx, cy + 118, 'Aristóteles, Ptolomeo, Tycho', { tam: 17, color: C.suave });
    cy = y0 + h * 1.5;
    s += texto(x0 + w / 2, cy - 6, 'Ninguna tradición', { tam: 20, color: C.suave });
    s += texto(x0 + w / 2, cy + 22, 'conocida', { tam: 20, color: C.suave });
    for (const r of [100, 76, 50]) s += circ(cx, cy - 6, r, { trazo: C.suave, g: 1.2, op: 0.55 });
    s += sol(cx, cy - 6, 14) + globo(cx - 76, cy - 6, 14);
    s += texto(cx, cy + 118, 'Aristarco, Copérnico, hoy', { tam: 17, color: C.suave });
    return { svg: s, pie: 'Las dos preguntas que responde cada modelo, combinadas: qué forma tiene la Tierra y qué está quieto en el centro.' };
  },

  // 7. Astronomía esotérica: el Árbol de la Vida sobre los siete cielos
  esoterismo() {
    let s = '';
    const cx = 400, cy = 380;
    for (let k = 0; k < 7; k++) s += circ(cx, cy, 120 + k * 36, { trazo: k === 6 ? C.oro : C.suave, g: k === 6 ? 2 : 1.1, op: k === 6 ? 0.8 : 0.3 });
    const u = 62, top = cy - 2.7 * u * 1.08;
    const P = [[0, 0], [1, 0.6], [-1, 0.6], [1, 1.8], [-1, 1.8], [0, 2.4], [1, 3.6], [-1, 3.6], [0, 4.2], [0, 5.4]]
      .map(([a, b]) => [cx + a * u * 1.35, top + b * u * 1.08]);
    const sendas = [[0, 1], [0, 2], [0, 5], [1, 2], [1, 5], [1, 3], [2, 5], [2, 4], [3, 4], [3, 5], [3, 6], [4, 5], [4, 7], [5, 6], [5, 8], [5, 7], [6, 7], [6, 8], [6, 9], [7, 8], [7, 9], [8, 9]];
    for (const [a, b] of sendas) s += linea(P[a][0], P[a][1], P[b][0], P[b][1], C.lapis, 2.2, 0.75);
    P.forEach(([x, y], i) => { s += circ(x, y, 22, { relleno: C.sup, trazo: i === 0 || i === 9 ? C.oro : C.lapis, g: 2.5 }); });
    s += circ(P[0][0], P[0][1], 7, { relleno: C.oro });
    return { svg: s, pie: 'El Árbol de la Vida de la cábala sobre los siete cielos: un esquema simbólico, no un mapa del cosmos físico.' };
  },

  // 8. Cronologías en disputa: dos líneas del tiempo
  'cronologias-en-disputa'() {
    let s = '';
    const x0 = 60, x1 = 740;
    const anioX = (a) => x0 + (a + 3000) / 5000 * (x1 - x0);
    const yA = 250, yB = 480;
    s += texto(x0, 112, 'Cronología académica', { tam: 30, color: C.lapis, ancla: 'start', serif: true });
    s += texto(x0, 146, 'Lo sostiene: la historiografía y la arqueología académicas', { tam: 18, color: C.suave, ancla: 'start' });
    s += texto(x0, yB + 104, 'Nueva Cronología', { tam: 30, color: C.oro, ancla: 'start', serif: true });
    s += texto(x0, yB + 138, 'Lo sostiene: Anatoli Fomenko y Gleb Nosovski', { tam: 18, color: C.suave, ancla: 'start' });
    s += `<rect x="${x0}" y="${yA - 4}" width="${x1 - x0}" height="8" rx="4" fill="${C.lapis}"/>`;
    s += `<rect x="${x0}" y="${yB - 4}" width="${x1 - x0}" height="8" rx="4" fill="${C.oro}"/>`;
    for (let a = -3000; a <= 2000; a += 1000) {
      const x = anioX(a); const t = a < 0 ? `${-a} a. C.` : a === 0 ? '0' : `${a}`;
      s += linea(x, yA - 12, x, yA + 12, C.lapis, 2) + texto(x, yA + 40, t, { tam: 17, color: C.suave });
      s += linea(x, yB - 12, x, yB + 12, C.oro, 2) + texto(x, yB + 40, t, { tam: 17, color: C.suave });
    }
    // las mismas épocas en cada línea (esquema: Fomenko las sitúa en la Edad Media)
    const ep = [[-2700, 1000, 'Egipto', 'middle'], [-500, 1250, 'Grecia', 'end'], [-100, 1450, 'Roma', 'start']];
    for (const [a, b, n, ancla] of ep) {
      const xa = anioX(a), xb = anioX(b);
      s += ruta(`M ${r1(xa)} ${yA + 12} C ${r1(xa)} ${yA + 120} ${r1(xb)} ${yB - 120} ${r1(xb)} ${yB - 12}`, { trazo: C.tinta, g: 1.5, op: 0.45, guion: '5 7' });
      s += circ(xa, yA, 10, { relleno: C.tinta }) + circ(xb, yB, 9, { relleno: C.tinta });
      const dx = ancla === 'end' ? -6 : ancla === 'start' ? 6 : 0;
      s += texto(xa + dx, yA - 22, n, { tam: 19, color: C.tinta, ancla, peso: 600 });
    }
    s += texto(400, 700, 'Las mismas épocas, fechadas de dos maneras', { tam: 20, color: C.tinta });
    return { svg: s, pie: 'Esquema simplificado. La Nueva Cronología sitúa buena parte de la historia antigua en la Edad Media; la historiografía académica la rechaza.' };
  },

};

const MODULOS = [
  [0, 'introduccion', 'Introducción y principios del curso', 'De qué trata el curso y los criterios que guían todos los módulos'],
  [1, 'mirar-el-cielo', 'Mirar el cielo', 'Lo que cualquiera ve a simple vista, explicado desde cada cosmovisión'],
  [2, 'la-vision-moderna', 'La visión moderna', 'El modelo de la NASA y la física del cosmos'],
  [3, 'cosmologias-antiguas', 'Cosmologías antiguas', 'Sumerios, Babilonia, Egipto, Grecia y Roma'],
  [4, 'otras-tradiciones', 'Otras tradiciones', 'China, Mesoamérica (maya) y la India védica'],
  [5, 'tierra-plana-y-geocentrismo', 'Tierra plana y modelos geocéntricos', 'Qué proponían y por qué'],
  [6, 'comparativa', 'Comparativa', 'Las diferencias clave entre todas las visiones'],
  [7, 'esoterismo', 'Astronomía esotérica', 'Los símbolos del cielo en la masonería, la mística cristiana y la cábala'],
  [8, 'cronologias-en-disputa', 'Cronologías en disputa', 'La cronología académica y la Nueva Cronología de Fomenko'],
];

function pagina([num, slug, titulo, sub]) {
  const { svg, pie } = EMBLEMAS[slug]();
  // Las fuentes van incrustadas: una página cargada con setContent no puede leer file://
  const fuente = (f) => `data:font/ttf;base64,${readFileSync(join(FUENTES, f)).toString('base64')}`;
  const marca = num === 0 ? 'Antes de empezar' : `Módulo ${num}`;
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><style>
@font-face { font-family: 'Literata'; src: url('${fuente('Literata[opsz,wght].ttf')}'); font-weight: 200 900; }
@font-face { font-family: 'IBM Plex Sans'; src: url('${fuente('IBMPlexSans[wdth,wght].ttf')}'); font-weight: 100 700; }
html, body { margin: 0; width: 1600px; height: 900px; background: ${C.fondo}; overflow: hidden; }
.p { position: relative; width: 1600px; height: 900px; font-family: 'IBM Plex Sans'; color: ${C.tinta}; }
.barra { position: absolute; top: 0; left: 0; right: 0; height: 8px; background: linear-gradient(90deg, ${C.lapis} 0 50%, ${C.oro} 50% 100%); }
.pildora { position: absolute; top: 64px; left: 80px; border: 2px solid ${C.oro}; color: ${C.oro}; border-radius: 22px;
  padding: 7px 22px; font-size: 20px; font-weight: 600; letter-spacing: .12em; }
.curso { position: absolute; top: 72px; right: 80px; font-size: 21px; color: ${C.suave}; }
.texto { position: absolute; left: 80px; top: 0; bottom: 0; width: 640px; display: flex; flex-direction: column; justify-content: center; }
.marca { font-size: 30px; font-weight: 600; color: ${C.oro}; letter-spacing: .04em; margin: 0 0 18px; }
h1 { font-family: 'Literata'; font-weight: 300; font-size: ${titulo.length > 26 ? 76 : 92}px; line-height: 1.04; letter-spacing: -.015em; margin: 0 0 26px; text-wrap: balance; }
.sub { font-size: 30px; line-height: 1.35; color: ${C.suave}; margin: 0; text-wrap: balance; }
.raya { width: 120px; height: 3px; background: ${C.oro}; margin: 0 0 26px; }
.pie { position: absolute; left: 80px; right: 80px; bottom: 46px; border-top: 1px solid ${C.raya}; padding-top: 16px;
  display: flex; justify-content: space-between; gap: 40px; font-size: 18px; color: ${C.suave}; line-height: 1.35; }
.pie span:last-child { text-align: right; max-width: 760px; }
svg { position: absolute; left: 800px; top: 125px; }
</style></head><body><div class="p">
<div class="barra"></div>
<div class="pildora">ESQUEMA</div>
<div class="curso">Cosmoastrología · Portada del módulo</div>
<div class="texto"><p class="marca">${marca}</p><div class="raya"></div><h1>${titulo}</h1><p class="sub">${sub}</p></div>
<svg width="720" height="640" viewBox="0 0 800 760" preserveAspectRatio="xMidYMid meet"><defs><radialGradient id="desvanece" cx="50%" cy="50%" r="50%"><stop offset="78%" stop-color="#fff"/><stop offset="100%" stop-color="#000"/></radialGradient><mask id="borde"><rect x="0" y="0" width="800" height="760" fill="url(#desvanece)"/></mask></defs>${svg}</svg>
<div class="pie"><span>Esquema del curso, dibujado con formas · no a escala</span><span>${pie}</span></div>
</div></body></html>`;
}

mkdirSync(SALIDA, { recursive: true });
const navegador = await chromium.launch();
const hoja = await navegador.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
const conv = await navegador.newPage();
const soloUno = process.argv[3];
for (const m of MODULOS) {
  if (soloUno && m[1] !== soloUno) continue;
  await hoja.setContent(pagina(m), { waitUntil: 'load' });
  await hoja.evaluate(() => document.fonts.ready);
  const png = await hoja.screenshot({ type: 'png' });
  if (process.env.PNG) writeFileSync(join(process.env.PNG, `${m[1]}.png`), png);
  // Chromium codifica WebP desde un lienzo: tamaño completo y miniatura para el temario
  const [grande, pequena] = await conv.evaluate(async (b64) => {
    const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode();
    const a = (w, h, q) => { const c = document.createElement('canvas'); c.width = w; c.height = h;
      const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, w, h); return c.toDataURL('image/webp', q).split(',')[1]; };
    return [a(1600, 900, 0.86), a(640, 360, 0.82)];
  }, png.toString('base64'));
  writeFileSync(join(SALIDA, `${m[1]}.webp`), Buffer.from(grande, 'base64'));
  writeFileSync(join(SALIDA, `${m[1]}-pequena.webp`), Buffer.from(pequena, 'base64'));
  console.log(m[1]);
}
await navegador.close();
