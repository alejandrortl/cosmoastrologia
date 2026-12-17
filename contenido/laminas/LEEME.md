# Láminas del curso

Fuente editable de las siete láminas «Láminas de nuestros cursos» (lienzo de diseño de Claude, diciembre de 2026). Cada archivo `.dc.html` es una página de 1123 × 1587 px con el texto y el dibujo en SVG.

Las imágenes PNG se sacaron con Chromium a escala 1,5 (1685 × 2381 px, por debajo del límite de 2400 px del visor), con las fuentes Marcellus, Alegreya Sans, Frank Ruhl Libre y Noto Sans Symbols de google/fonts.

| Lámina | Dónde va |
|---|---|
| `camino-del-sol.dc.html` | Módulo 7, «El camino del Sol a lo largo del año» → `img/modulo-7/camino-del-sol.png` |
| `cuatro-rios.dc.html` | Módulo 7, «Los cuatro ríos del Edén y los sólidos de Platón» → `img/modulo-7/cuatro-rios.png` |
| `arbol-de-la-vida.dc.html`, `decanos.dc.html`, `dignidades.dc.html`, `hombre-zodiacal.dc.html` | Curso de Cábala hermética → `contenido/para-cabala-hermetica/img/` |
| `gran-arbol-de-la-vida.dc.html` (1587 × 2245 px, sacada a 2381 × 3368 por el texto pequeño) | Curso de Cábala hermética → `contenido/para-cabala-hermetica/img/lamina-gran-arbol-de-la-vida.png` |

## Láminas comparativas (Canva)

Cuatro láminas que ponen dos modelos uno al lado del otro, del nivel básico al avanzado. Están en el diseño de Canva «Cosmoastrología · Láminas comparativas» (cuenta de Alex). `canva-comparativas.js` es el código con el que se dibujaron (macros del editor de Canva); después se separó un poco el texto de la lámina 2 y se movió la etiqueta del foco en la lámina 3.

| Página de Canva | Dónde va |
|---|---|
| 1 · ¿Qué forma tiene la Tierra? (globo y plano) | Módulo 1, «Dos preguntas, cuatro respuestas» → `img/modulo-1/lamina-globo-plano.png` |
| 2 · ¿Qué está quieto en el centro? (geocentrismo y heliocentrismo) | Módulo 1, «Dos preguntas, cuatro respuestas» → `img/modulo-1/lamina-geo-helio.png` |
| 3 · Día, noche y estaciones (globo y plano) | Módulo 1, «El Sol, las estaciones y la eclíptica», explicación terraplanista → `img/modulo-1/lamina-dia-estaciones.png` |
| 4 · ¿Por qué retroceden los planetas? (Ptolomeo y Copérnico) | Módulo 1, «Los planetas», explicación moderna → `img/modulo-1/lamina-retrogrado.png` |

Se exportaron en PNG a tamaño normal (1200 × 1500 px).

### Estilo común (para portadas e infografías)

- Página 1200 × 1500, fondo `#14203a`. Colores del curso: tinta `#ebe5d5`, tinta suave `#a9b2c4`, oro `#d4ae5a`, lapislázuli `#8fb0e0`, superficie `#22355a`; extra: Marte `#d9826b`, raya `#3a4a6a`.
- Letras: Literata para los títulos (58 px) y los nombres de los modelos (38 px); IBM Plex Sans para el resto (25 px el subtítulo, 22 px las afirmaciones, 17 px el pie).
- Arriba a la izquierda, la píldora «ESQUEMA» con borde dorado; a la derecha, «Cosmoastrología · Lámina N de 4 · Nivel».
- Dos columnas de 510 px (x = 60 y x = 630) con una barra de color arriba: izquierda lapislázuli, derecha oro. El color marca la columna, no da la razón a ningún modelo.
- Cada columna: nombre del modelo, «Lo sostiene:», dibujo y afirmaciones «Tema. texto». Abajo, «Lo que los dos modelos deben explicar:» y un pie con las atribuciones y «no a escala».
- En Canva las formas no admiten relleno transparente: los círculos sin relleno se dibujan como anillos (dos elipses en sentidos opuestos en el mismo trazado).
