# Portadas de los módulos

Una portada por módulo, de 1600 × 900 px, con el estilo común de las láminas comparativas (ver `contenido/laminas/LEEME.md`): fondo `#14203a`, Literata para el título, IBM Plex Sans para el resto, píldora «ESQUEMA» dorada y los colores lapislázuli y oro.

- **Tipo de imagen:** esquema. Todo está dibujado con formas; no hay fotos ni imágenes de IA. Cada portada lleva «no a escala» y, en el pie, quién sostiene lo que se dibuja.
- **Dónde se ven:** en la cabecera de cada módulo (`img/portadas/<slug>.webp`) y, en pequeño, en el temario de la página de inicio (`img/portadas/<slug>-pequena.webp`, 640 × 360). Si falta una portada, la web muestra el número y el título como texto, igual que antes.
- **Nombre:** el `slug` del módulo en la base de datos. Si cambia el slug o el título de un módulo, hay que cambiarlo también en la lista `MODULOS` del generador y volver a generar.

| Módulo | Dibujo |
|---|---|
| 0 · Introducción | Lo que se observa bajo la cúpula del cielo y cuatro maneras de explicarlo (globo, plano, Tierra en el centro, Sol en el centro) |
| 1 · Mirar el cielo | Las estrellas girando alrededor de Polaris sobre el horizonte |
| 2 · La visión moderna | El Sol en el centro y las órbitas de los planetas |
| 3 · Cosmologías antiguas | El mapa babilónico del mundo, Nut sobre Geb y las esferas griegas |
| 4 · Otras tradiciones | El cielo redondo y la tierra cuadrada de China, las dos mitades del Rigveda y la ceiba maya |
| 5 · Tierra plana y geocentrismo | Dos columnas, como en las láminas: disco bajo la bóveda y esferas alrededor de la Tierra |
| 6 · Comparativa | Las dos preguntas combinadas en una cuadrícula de cuatro casillas |
| 7 · Astronomía esotérica | El Árbol de la Vida sobre los siete cielos, como símbolo |
| 8 · Cronologías en disputa | Las mismas épocas en la cronología académica y en la Nueva Cronología |

## Cómo se generan

```
node contenido/portadas/generar-portadas.mjs CARPETA_DE_FUENTES [slug]
```

`CARPETA_DE_FUENTES` debe tener `Literata[opsz,wght].ttf` e `IBMPlexSans[wdth,wght].ttf`, de github.com/google/fonts (`ofl/literata` y `ofl/ibmplexsans`). Necesita Playwright con Chromium. Con un `slug`, genera solo esa portada; con la variable `PNG=carpeta`, guarda también el PNG sin comprimir.
