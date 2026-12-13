const ops = [];
const BG = "#14203a", SUP2 = "#22355a", TINTA = "#ebe5d5", SUAVE = "#a9b2c4", ORO = "#d4ae5a", LAPIS = "#8fb0e0", MARTE = "#d9826b", RAYA = "#3a4a6a", DIA = "#3f5f94";
const fs1 = search_fonts("Literata");
const fs2 = search_fonts("IBM Plex Sans");
const SERIF = fs1 ? fs1.fontRef : undefined;
const SANS = fs2 ? fs2.fontRef : undefined;
const CL = 60, CR = 630, CW = 510;
function cabecera(P, num, nivel, titulo, sub) {
  ops.push(add_shape({ page_id: P, top: 50, left: 60, width: 160, height: 44, shape: "rectangle", color: BG, stroke_color: ORO, stroke_weight: 2, corner_rounding: 22, text: "ESQUEMA", text_color: ORO, font_size: 20, font_ref: SANS }));
  ops.push(add_text({ page_id: P, text: "Cosmoastrología · Lámina " + num + " de 4 · " + nivel, top: 58, left: 520, width: 620, font_size: 20, color: SUAVE, font_ref: SANS, text_align: "end" }));
  const t = add_text({ page_id: P, text: titulo, top: 128, left: 60, width: 1080, font_size: 58, color: TINTA, font_ref: SERIF, line_height: 1.1 });
  ops.push(t);
  const s = add_text({ page_id: P, text: sub, top: t.bottom + 14, left: 60, width: 1080, font_size: 25, color: SUAVE, font_ref: SANS, line_height: 1.35 });
  ops.push(s);
  return s.bottom;
}
function columna(P, x, top, color, nombre, quien) {
  ops.push(add_shape({ page_id: P, top: top, left: x, width: CW, height: 6, shape: "rectangle", color: color }));
  const n = add_text({ page_id: P, text: nombre, top: top + 22, left: x, width: CW, font_size: 38, color: color, font_ref: SERIF });
  ops.push(n);
  const q = add_text({ page_id: P, spans: [{ text: "Lo sostiene: ", font_weight: "bold", color: TINTA }, { text: quien }], top: n.bottom + 6, left: x, width: CW, font_size: 20, color: SUAVE, font_ref: SANS, line_height: 1.35 });
  ops.push(q);
  return q.bottom;
}
function afirmaciones(P, x, top, color, lista) {
  let y = top;
  for (const [tema, texto] of lista) {
    const a = add_text({ page_id: P, spans: [{ text: tema + ". ", font_weight: "bold", color: color }, { text: texto }], top: y, left: x, width: CW, font_size: 22, color: TINTA, font_ref: SANS, line_height: 1.4 });
    ops.push(a);
    y = a.bottom + 16;
  }
  return y;
}
function comun(P, top, titulo, texto) {
  ops.push(add_line({ page_id: P, start_top: top, start_left: 60, end_top: top, end_left: 1140, weight: 2, color: RAYA }));
  const c = add_text({ page_id: P, spans: [{ text: titulo + " ", font_weight: "bold", color: TINTA }, { text: texto }], top: top + 18, left: 60, width: 1080, font_size: 21, color: SUAVE, font_ref: SANS, line_height: 1.4 });
  ops.push(c);
  return c.bottom;
}
function pie(P, texto) {
  ops.push(add_line({ page_id: P, start_top: 1392, start_left: 60, end_top: 1392, end_left: 1140, weight: 1, color: RAYA }));
  ops.push(add_text({ page_id: P, text: texto, top: 1406, left: 60, width: 1080, font_size: 17, color: SUAVE, font_ref: SANS, line_height: 1.4 }));
}
function divisor(P, top, bottom) {
  ops.push(add_line({ page_id: P, start_top: top, start_left: 600, end_top: bottom, end_left: 600, weight: 1, color: RAYA }));
}
function lbl(P, texto, top, left, width, color, size, align) {
  ops.push(add_text({ page_id: P, text: texto, top: top, left: left, width: width, font_size: size || 18, color: color || SUAVE, font_ref: SANS, text_align: align || "center", line_height: 1.25 }));
}
// Trazados en coordenadas locales de una caja de dibujo
function n2(v) { return Math.round(v * 10) / 10; }
function elipse(cx, cy, rx, ry, inv) {
  const s = inv ? 0 : 1;
  return `M ${n2(cx - rx)} ${n2(cy)} A ${n2(rx)} ${n2(ry)} 0 1 ${s} ${n2(cx + rx)} ${n2(cy)} A ${n2(rx)} ${n2(ry)} 0 1 ${s} ${n2(cx - rx)} ${n2(cy)} Z `;
}
function anillo(cx, cy, rx, ry, t) { return elipse(cx, cy, rx, ry) + elipse(cx, cy, rx - t, ry - t, true); }
function disco(cx, cy, r) { return elipse(cx, cy, r, r); }
function arcoSup(cx, cy, rx, ry, t) {
  return `M ${n2(cx - rx)} ${n2(cy)} A ${n2(rx)} ${n2(ry)} 0 0 1 ${n2(cx + rx)} ${n2(cy)} L ${n2(cx + rx - t)} ${n2(cy)} A ${n2(rx - t)} ${n2(ry - t)} 0 0 0 ${n2(cx - rx + t)} ${n2(cy)} Z `;
}
function rect(x, y, w, h) { return `M ${n2(x)} ${n2(y)} H ${n2(x + w)} V ${n2(y + h)} H ${n2(x)} Z `; }
function dibujo(P, left, top, w, h, d, color, op) {
  const o = { page_id: P, top: top, left: left, width: w, height: h, path: d.trim(), view_box_width: w, view_box_height: h, color: color };
  if (op) o.opacity = op;
  ops.push(add_shape(o));
}
{
const P = "PBt67mXRPsYsJ3x5";
const sb = cabecera(P, 1, "Nivel básico", "¿Qué forma tiene la Tierra?", "Dos respuestas a la misma pregunta: el globo y el plano. Cada afirmación lleva el nombre de quien la sostiene; el curso no da ninguna por verdadera.");
const T = sb + 34;
const qa = columna(P, CL, T, LAPIS, "El globo", "la astronomía moderna (NASA, Unión Astronómica Internacional); antes, Aristóteles, Eratóstenes y Ptolomeo.");
const qb = columna(P, CR, T, ORO, "El plano", "la Flat Earth Society y el movimiento actual de la Tierra plana; antes, muchas culturas antiguas.");
const D = Math.max(qa, qb) + 24, DW = 510, DH = 420;
dibujo(P, CL, D, DW, DH, disco(255, 210, 160), SUP2);
dibujo(P, CL, D, DW, DH,
  anillo(255, 210, 160, 160, 3) + anillo(255, 210, 160, 36, 2) + anillo(255, 210, 70, 160, 1.5) +
  anillo(255, 120, 132.3, 26, 1.5) + anillo(255, 300, 132.3, 26, 1.5) + rect(254, 18, 2, 384), LAPIS);
lbl(P, "Polo Norte", D - 4, CL + 266, 160, TINTA, 18, "start");
lbl(P, "Polo Sur", D + 398, CL + 266, 160, TINTA, 18, "start");
lbl(P, "ecuador", D + 198, CL + 420, 90, LAPIS, 18, "start");
dibujo(P, CR, D, DW, DH, arcoSup(255, 300, 238, 262, 2), ORO, 0.8);
dibujo(P, CR, D, DW, DH, elipse(255, 300, 242, 80), SUP2);
dibujo(P, CR, D, DW, DH, anillo(255, 300, 242, 80, 3) + anillo(255, 300, 160, 52, 1.5) + anillo(255, 300, 90, 29, 1.5) + disco(255, 300, 6), ORO);
dibujo(P, CR, D, DW, DH, anillo(255, 300, 229, 73, 8), TINTA, 0.9);
lbl(P, "bóveda del cielo", D + 4, CR + 155, 200, ORO, 18);
lbl(P, "Polo Norte en el centro · Antártida: anillo de hielo en el borde", D + 396, CR, DW, TINTA, 18);
const C = D + DH + 40;
const fa = afirmaciones(P, CL, C, LAPIS, [
  ["Forma", "una esfera de unos 12.700 km de diámetro, algo achatada en los polos."],
  ["Polos", "el norte y el sur son los dos extremos del eje sobre el que la Tierra gira cada día."],
  ["Horizonte", "los barcos que se alejan se ocultan empezando por el casco porque la superficie del mar se curva."]]);
const fb = afirmaciones(P, CR, C, ORO, [
  ["Forma", "un disco con el Polo Norte en el centro, como en el mapa de Gleason (1892)."],
  ["Polos", "el sur no es un punto: la Antártida sería un anillo de hielo que rodea el borde."],
  ["Horizonte", "muchos defensores lo atribuyen a la perspectiva y a la refracción, y afirman que con zoom el barco vuelve a verse entero."]]);
const F = Math.max(fa, fb) + 14;
divisor(P, T, F - 24);
comun(P, F, "Lo que los dos modelos deben explicar:", "a simple vista el horizonte se ve plano; los barcos que se alejan parecen ocultarse empezando por el casco; la estrella Polar baja en el cielo al viajar hacia el sur.");
pie(P, "Esquema del curso, no a escala. Atribuciones: NASA y UAI (globo); wiki de la Flat Earth Society y mapa de A. J. Gleason, 1892 (plano). Más detalle en el módulo 1, «Mirar el cielo».");
}
{
const P = "PBtjncVRDQNxxtgv";
const sb = cabecera(P, 2, "Nivel básico", "¿Qué está quieto en el centro?", "Geocentrismo y heliocentrismo: dos maneras de ordenar el Sol, la Luna y los planetas.");
const T = sb + 34;
const qa = columna(P, CL, T, LAPIS, "La Tierra en el centro", "Aristóteles y Ptolomeo («Almagesto», hacia 150 d. C.); la astronomía medieval cristiana, judía e islámica; hoy, los geocentristas. El modelo plano también deja la Tierra quieta.");
const qb = columna(P, CR, T, ORO, "El Sol en el centro", "Aristarco de Samos (siglo III a. C.), Copérnico (1543), Kepler y Galileo; hoy, la astronomía moderna (NASA, UAI).");
const D = Math.max(qa, qb) + 24, DW = 510, DH = 390;
const cx = 255, cy = 195;
// Geocéntrico: Luna, Mercurio, Venus, Sol, Marte, Júpiter, Saturno, estrellas fijas
const rg = [40, 61, 82, 103, 124, 145, 166, 187];
let fino = "";
for (let i = 0; i < 8; i++) if (i !== 3 && i !== 7) fino += anillo(cx, cy, rg[i], rg[i], 1.5);
dibujo(P, CL, D, DW, DH, fino, SUAVE, 0.7);
dibujo(P, CL, D, DW, DH, anillo(cx, cy, rg[7], rg[7], 3), TINTA, 0.5);
dibujo(P, CL, D, DW, DH, anillo(cx, cy, rg[3], rg[3], 2.5), ORO);
dibujo(P, CL, D, DW, DH, disco(cx, cy, 20), LAPIS);
const ang = [200, 320, 140, 30, 250, 100, 290];
const rad = Math.PI / 180;
let pts = "";
for (const i of [1, 2, 5, 6]) pts += disco(cx + rg[i] * Math.cos(ang[i] * rad), cy + rg[i] * Math.sin(ang[i] * rad), 6);
dibujo(P, CL, D, DW, DH, pts, SUAVE);
dibujo(P, CL, D, DW, DH, disco(cx + rg[0] * Math.cos(ang[0] * rad), cy + rg[0] * Math.sin(ang[0] * rad), 6), TINTA);
dibujo(P, CL, D, DW, DH, disco(cx + rg[3] * Math.cos(ang[3] * rad), cy + rg[3] * Math.sin(ang[3] * rad), 11), ORO);
dibujo(P, CL, D, DW, DH, disco(cx + rg[4] * Math.cos(ang[4] * rad), cy + rg[4] * Math.sin(ang[4] * rad), 7), MARTE);
// Heliocéntrico: Mercurio, Venus, Tierra, Marte, Júpiter, Saturno
const rh = [48, 76, 104, 132, 160, 188];
let finoh = "";
for (let i = 0; i < 6; i++) if (i !== 2) finoh += anillo(cx, cy, rh[i], rh[i], 1.5);
dibujo(P, CR, D, DW, DH, finoh, SUAVE, 0.7);
dibujo(P, CR, D, DW, DH, anillo(cx, cy, rh[2], rh[2], 2.5), LAPIS);
dibujo(P, CR, D, DW, DH, disco(cx, cy, 22), ORO);
const angh = [210, 330, 40, 250, 120, 300];
let ptsh = "";
for (const i of [0, 1, 4, 5]) ptsh += disco(cx + rh[i] * Math.cos(angh[i] * rad), cy + rh[i] * Math.sin(angh[i] * rad), 6);
dibujo(P, CR, D, DW, DH, ptsh, SUAVE);
const tx = cx + rh[2] * Math.cos(angh[2] * rad), ty = cy + rh[2] * Math.sin(angh[2] * rad);
dibujo(P, CR, D, DW, DH, disco(tx, ty, 8), LAPIS);
dibujo(P, CR, D, DW, DH, anillo(tx, ty, 17, 17, 1), TINTA, 0.8);
dibujo(P, CR, D, DW, DH, disco(cx + rh[3] * Math.cos(angh[3] * rad), cy + rh[3] * Math.sin(angh[3] * rad), 7), MARTE);
const L = D + DH + 8;
lbl(P, "Centro: la Tierra. De dentro afuera: Luna, Mercurio, Venus, Sol (en oro), Marte, Júpiter, Saturno y la esfera de las estrellas fijas.", L, CL, CW, SUAVE, 18, "start");
lbl(P, "Centro: el Sol. De dentro afuera: Mercurio, Venus, la Tierra (en azul) con la Luna, Marte, Júpiter y Saturno. Las estrellas, mucho más lejos.", L, CR, CW, SUAVE, 18, "start");
const C = L + 72;
const fa = afirmaciones(P, CL, C, LAPIS, [
  ["Cada día", "toda la esfera del cielo gira de este a oeste alrededor de la Tierra y arrastra al Sol, la Luna y las estrellas."],
  ["Cada año", "el Sol recorre despacio su propio círculo entre las estrellas, la eclíptica."]]);
const fb = afirmaciones(P, CR, C, ORO, [
  ["Cada día", "la Tierra gira sobre su eje de oeste a este; el giro del cielo es aparente."],
  ["Cada año", "la Tierra da una vuelta al Sol, y desde ella el Sol parece avanzar entre las estrellas. Para la astronomía moderna, el Sol es el centro del sistema solar, no del universo."]]);
const F = Math.max(fa, fb) + 14;
divisor(P, T, F - 24);
comun(P, F, "Lo que los dos modelos deben explicar:", "cada día el cielo entero parece girar de este a oeste; a lo largo del año el Sol avanza entre las estrellas; los planetas a veces se paran y retroceden (lámina 4).");
pie(P, "Esquema del curso, no a escala: las distancias reales no caben en una lámina. Órdenes de los astros: Ptolomeo, «Almagesto»; Copérnico, «Sobre los giros de las esferas celestes» (1543). Más detalle en el módulo 1, «Los grandes modelos del mundo».");
}
{
const P = "PB9XmtM9fTm3mQzL";
const sb = cabecera(P, 3, "Nivel intermedio", "Día, noche y estaciones", "El mismo año contado por los dos modelos de la lámina 1: el globo y el plano.");
const T = sb + 34;
const qa = columna(P, CL, T, LAPIS, "El globo", "la astronomía moderna (NASA, Unión Astronómica Internacional).");
const qb = columna(P, CR, T, ORO, "El plano", "la Flat Earth Society y otros defensores del plano; las medidas del Sol, de los autores que se citan.");
const D = Math.max(qa, qb) + 24, DW = 510, DH = 360;
// Globo en junio: Sol a la izquierda, mitad iluminada, eje inclinado hacia el Sol
dibujo(P, CL, D, DW, DH, disco(46, 180, 34), ORO);
dibujo(P, CL, D, DW, DH, rect(92, 130, 60, 3) + rect(92, 179, 60, 3) + rect(92, 228, 60, 3), ORO, 0.7);
dibujo(P, CL, D, DW, DH, disco(340, 180, 145), SUP2);
dibujo(P, CL, D, DW, DH, `M 340 35 A 145 145 0 0 0 340 325 Z`, DIA);
dibujo(P, CL, D, DW, DH, anillo(340, 180, 145, 145, 3), LAPIS);
const s = Math.sin(23.4 * Math.PI / 180), c = Math.cos(23.4 * Math.PI / 180);
ops.push(add_line({ page_id: P, start_top: D + 180 - 172 * c, start_left: CL + 340 - 172 * s, end_top: D + 180 + 172 * c, end_left: CL + 340 + 172 * s, weight: 2, color: TINTA }));
lbl(P, "Sol", D + 222, CL + 6, 80, ORO, 18);
lbl(P, "día", D + 168, CL + 230, 70, TINTA, 20);
lbl(P, "noche", D + 168, CL + 380, 80, SUAVE, 20);
lbl(P, "eje inclinado 23,4°", D - 4, CL + 300, 210, TINTA, 18, "start");
lbl(P, "En junio, el hemisferio norte se inclina hacia el Sol: verano en el norte, invierno en el sur.", D + DH - 6, CL, CW, SUAVE, 18, "start");
// Plano visto desde arriba: trópicos y el Sol como un foco
const px = 255, py = 180;
dibujo(P, CR, D, DW, DH, disco(px, py, 175), SUP2);
dibujo(P, CR, D, DW, DH, anillo(px, py, 175, 175, 3) + anillo(px, py, 155, 155, 1.5) + anillo(px, py, 72, 72, 1.5) + disco(px, py, 5), ORO);
dibujo(P, CR, D, DW, DH, anillo(px, py, 114, 114, 1.5), SUAVE, 0.7);
const sx = px + 72 * Math.cos(-45 * Math.PI / 180), sy = py + 72 * Math.sin(-45 * Math.PI / 180);
dibujo(P, CR, D, DW, DH, disco(sx, sy, 92), ORO, 0.22);
dibujo(P, CR, D, DW, DH, disco(sx, sy, 12), ORO);
lbl(P, "foco de luz del Sol", D + 30, CR + 330, 180, ORO, 18, "start");
lbl(P, "Junio: el Sol gira sobre el trópico de Cáncer (círculo interior). Diciembre: sobre el de Capricornio (exterior).", D + DH - 6, CR, CW, SUAVE, 18, "start");
const C = D + DH + 62;
const fa = afirmaciones(P, CL, C, LAPIS, [
  ["Día y noche", "la Tierra gira sobre sí misma cada 24 horas; siempre hay una mitad iluminada y otra a oscuras."],
  ["Estaciones", "el eje está inclinado unos 23,4°; durante medio año un hemisferio recibe la luz más directa, y el otro medio año, el otro."],
  ["El Sol", "una estrella de 1,39 millones de km de diámetro, a unos 150 millones de km."]]);
const fb = afirmaciones(P, CR, C, ORO, [
  ["Día y noche", "el Sol, pequeño y cercano, da una vuelta sobre el plano cada 24 horas e ilumina como un foco solo una parte."],
  ["Estaciones", "el círculo del Sol se estrecha y se ensancha: en junio va sobre el trópico de Cáncer y en diciembre sobre el de Capricornio."],
  ["El Sol", "Charles K. Johnson, de la Flat Earth Society, le daba unos 51 km de diámetro; Samuel Rowbotham lo situaba a unos 4.800 km de altura."]]);
const F = Math.max(fa, fb) + 14;
divisor(P, T, F - 24);
comun(P, F, "Lo que los dos modelos deben explicar:", "en verano los días son más largos y el Sol de mediodía sube más; cuando en España es verano, en Argentina es invierno.");
pie(P, "Esquema del curso, no a escala. Atribuciones: NASA y UAI (globo); Flat Earth Society; C. K. Johnson, «Flat Earth News» (1978); S. Rowbotham, «Zetetic Astronomy» (siglo XIX) (plano). Más detalle en el módulo 1, «El Sol, las estaciones y la eclíptica».");
}
{
const P = "PBpPkZg51QSXW69g";
const sb = cabecera(P, 4, "Nivel avanzado", "¿Por qué retroceden los planetas?", "El bucle de Marte explicado con la Tierra en el centro (Ptolomeo) y con el Sol en el centro (Copérnico).");
const T = sb + 34;
const qa = columna(P, CL, T, LAPIS, "Ptolomeo: epiciclos", "Claudio Ptolomeo, «Almagesto» (hacia 150 d. C.), a partir de Apolonio e Hiparco. Fue el modelo de referencia hasta el siglo XVII.");
const qb = columna(P, CR, T, ORO, "Copérnico: órbitas", "Nicolás Copérnico (1543); Kepler cambió los círculos por elipses (1609). Es el modelo de la astronomía moderna.");
const D = Math.max(qa, qb) + 24, DW = 510, DH = 330;
// Ptolomeo
const ex = 190, ey = 190, R = 140, ea = -40 * Math.PI / 180;
const ecx = ex + R * Math.cos(ea), ecy = ey + R * Math.sin(ea);
const ux = (ex - ecx) / R, uy = (ey - ecy) / R;
const mx = ecx + 52 * ux, my = ecy + 52 * uy;
dibujo(P, CL, D, DW, DH, anillo(ex, ey, R, R, 2), SUAVE, 0.8);
dibujo(P, CL, D, DW, DH, anillo(ecx, ecy, 52, 52, 2) + disco(ecx, ecy, 3), ORO);
dibujo(P, CL, D, DW, DH, disco(ex, ey, 13), LAPIS);
dibujo(P, CL, D, DW, DH, disco(mx, my, 8), MARTE);
ops.push(add_line({ page_id: P, start_top: D + ey, start_left: CL + ex, end_top: D + ey + (my - ey) * 2.3, end_left: CL + ex + (mx - ex) * 2.3, weight: 1.5, color: TINTA, opacity: 0.6 }));
lbl(P, "Tierra", D + ey + 16, CL + ex - 40, 80, LAPIS, 18);
lbl(P, "Marte", D + my + 4, CL + mx + 10, 80, MARTE, 18, "start");
lbl(P, "epiciclo", D + ecy - 22, CL + ecx + 58, 110, ORO, 18, "start");
lbl(P, "deferente", D + ey + 112, CL + 0, 110, SUAVE, 18, "start");
lbl(P, "línea de visión", D + 4, CL + 330, 170, TINTA, 16, "start");
// Copérnico
const sx = 215, sy = 190;
dibujo(P, CR, D, DW, DH, anillo(sx, sy, 80, 80, 2), LAPIS);
dibujo(P, CR, D, DW, DH, anillo(sx, sy, 150, 150, 2), MARTE, 0.8);
dibujo(P, CR, D, DW, DH, disco(sx, sy, 18), ORO);
dibujo(P, CR, D, DW, DH, disco(sx + 80, sy, 8), LAPIS);
dibujo(P, CR, D, DW, DH, disco(sx + 150, sy, 8), MARTE);
ops.push(add_line({ page_id: P, start_top: D + sy, start_left: CR + sx + 88, end_top: D + sy, end_left: CR + DW, weight: 1.5, color: TINTA, opacity: 0.6 }));
lbl(P, "Sol", D + sy + 22, CR + sx - 40, 80, ORO, 18);
lbl(P, "Tierra", D + sy + 14, CR + sx + 50, 70, LAPIS, 18);
lbl(P, "Marte", D + sy + 14, CR + sx + 126, 70, MARTE, 18);
lbl(P, "oposición: la Tierra, por el carril interior, adelanta a Marte", D + 4, CR, CW, TINTA, 16);
const C = D + DH + 20;
const fa = afirmaciones(P, CL, C, LAPIS, [
  ["El movimiento", "Marte gira en un círculo pequeño, el epiciclo, cuyo centro recorre otro grande, el deferente, alrededor de la Tierra."],
  ["El bucle", "en la parte del epiciclo más cercana a la Tierra, los dos giros se oponen y Marte parece retroceder; por eso brilla más entonces."],
  ["Los ajustes", "Ptolomeo descentró el deferente (la excéntrica) y midió la velocidad desde otro punto (el ecuante)."]]);
const fb = afirmaciones(P, CR, C, ORO, [
  ["El movimiento", "Marte gira alrededor del Sol más lejos y más despacio que la Tierra: 687 días por vuelta, frente a 365."],
  ["El bucle", "cuando la Tierra adelanta a Marte por el carril interior, Marte parece ir hacia atrás contra el fondo de estrellas."],
  ["Cuándo", "cerca de la oposición, con la Tierra entre el Sol y Marte, cada unos 26 meses; entonces Marte está más cerca y brilla más."]]);
const F = Math.max(fa, fb) + 14;
divisor(P, T, F - 24);
comun(P, F, "Lo que los dos modelos deben explicar:", "Marte avanza hacia el este entre las estrellas, se para, retrocede hacia el oeste unos dos meses y vuelve a avanzar. Tycho Brahe (1588) propuso una tercera vía: los planetas giran alrededor del Sol y el Sol alrededor de la Tierra.");
pie(P, "Esquema del curso, no a escala. Atribuciones: Ptolomeo, «Almagesto»; Copérnico (1543); Kepler, «Astronomia nova» (1609). La Flat Earth Society usa una disposición parecida a la de Tycho sobre el plano. Animación de los tres modelos en el módulo 1.");
}
return ops;
