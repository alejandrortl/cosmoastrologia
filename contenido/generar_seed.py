"""Genera el SQL que carga el plan del curso y el contenido de los módulos en Supabase.

Uso: python3 contenido/generar_seed.py > contenido/seed.sql
     python3 contenido/generar_seed.py --json > contenido/bloques.json
Cada <h2> del HTML de un módulo es una sección; cada <h3> dentro de ella, un bloque de texto.
Las fotos, animaciones e interactivos se insertan después del bloque cuyo título se indica en EXTRAS.
"""
import json
import re
import sys
import unicodedata
from pathlib import Path

AQUI = Path(__file__).parent

MODULOS = [
    (0, "introduccion", "Introducción y principios del curso",
     "De qué trata el curso, cómo está organizado y los criterios que guían todos los módulos.", True),
    (1, "mirar-el-cielo", "Mirar el cielo",
     "Qué vemos realmente a simple vista: estrellas, Sol, Luna, eclipses, planetas y zodiaco, explicados desde cada cosmovisión.", True),
    (2, "la-vision-moderna", "La visión moderna",
     "El modelo de la NASA y la física del cosmos.", False),
    (3, "cosmologias-antiguas", "Cosmologías antiguas",
     "La cosmogonía sumeria (el Enuma Elish y los mitos de creación más antiguos documentados), Babilonia, Egipto, Grecia y Roma.", False),
    (4, "otras-tradiciones", "Otras tradiciones",
     "China, Mesoamérica (maya) y la India védica.", False),
    (5, "tierra-plana-y-geocentrismo", "Tierra plana y modelos geocéntricos",
     "Qué proponían y por qué.", False),
    (6, "comparativa", "Comparativa",
     "Las diferencias clave entre todas las visiones.", False),
    (7, "esoterismo", "Astronomía esotérica",
     "La masonería y su simbolismo astral, el misticismo cristiano y el calendario sagrado. La cábala (el Árbol de la Vida y las correspondencias planetarias) se resume aquí; la cábala y la astrología se estudian a fondo en el curso de Cábala hermética.", False),
    (8, "cronologias-en-disputa", "Cronologías en disputa",
     "La cronología estándar académica frente a la «Nueva Cronología» de Anatoli Fomenko, atribuida a él y contrastada. Ninguna se da por sentada.", False),
]

ARCHIVOS = {0: "modulo-00-introduccion.html", 1: "modulo-01-mirar-el-cielo.html",
            # Borradores: se cargan en la base de datos, pero el módulo sigue sin publicar
            3: "modulo-03-cosmologias-antiguas.html", 5: "modulo-05-tierra-plana-y-geocentrismo.html",
            7: "modulo-07-esoterismo.html"}

# Versiones para el visor guardadas en el almacén propio, limitadas a 2400 px de lado mayor
# (3600 en el mapa de Gleason) para que el móvil no se quede sin memoria al ampliarlas.
GRANDE = "https://gjkvcdkidjxenhfgxvkc.supabase.co/storage/v1/object/public/medios/modulo-1/grande/"

# Fotos y obras de archivo libre. Las de Wikimedia Commons se enlazan por su nombre de archivo.
def commons(nombre, ancho=1280):
    """Devuelve (url para la página, enlace a la ficha, url grande para el visor con zoom)."""
    from urllib.parse import quote
    n = quote(nombre.replace(' ', '_'))
    base = f"https://commons.wikimedia.org/wiki/Special:FilePath/{n}"
    return (f"{base}?width={ancho}", f"https://commons.wikimedia.org/wiki/File:{n}", f"{base}?width=2400")


def imagen(tipo, url, enlace, pie, credito, licencia, fecha=None, alt=None, grande=None, iiif=None, tam=None):
    c = {"tipo": tipo, "url": url, "enlace": enlace, "pie": pie, "credito": credito, "licencia": licencia}
    if grande:
        c["grande"] = grande
    if iiif:
        c["iiif"] = iiif  # servidor de teselas: el visor permite zoom profundo
    if tam:
        c["tam"] = tam    # ancho y alto en píxeles del original, por si no se puede leer su ficha
    if fecha:
        c["fecha"] = fecha
    if alt:
        c["alt"] = alt
    return ("imagen", c)


def widget(tipo, componente, etiqueta, modelo, pie):
    return (tipo, {"componente": componente, "etiqueta": etiqueta, "modelo": modelo, "pie": pie})


FOTO_NORTE = imagen(
    "foto", "https://noirlab.edu/public/media/archives/images/screen/iotw2033a.jpg",
    "https://kpno.noirlab.edu/images/iotw2033a/",
    "Hemisferio norte: fotografía de larga exposición en el observatorio de Kitt Peak (Arizona). Las estrellas trazan arcos en torno a Polaris.",
    "KPNO/NOIRLab/NSF/AURA", "CC BY 4.0",
    grande=GRANDE + "kitt-peak-arcos.jpg")
FOTO_SUR = imagen(
    "foto", "https://cdn.eso.org/images/screen/171109-cc.jpg",
    "https://www.eso.org/public/images/171109-cc/",
    "Hemisferio sur: fotografía de larga exposición con objetivo de ojo de pez en el observatorio Paranal (Chile). Los arcos giran en torno a otro punto del cielo, sin estrella brillante en el centro.",
    "ESO/A. Santerne", "CC BY 4.0", grande=GRANDE + "paranal-arcos.jpg")
FOTO_TIERRA = imagen(
    "foto", "https://images-assets.nasa.gov/image/as17-148-22727/as17-148-22727~medium.jpg",
    "https://images.nasa.gov/details/as17-148-22727",
    "La NASA la publica como una fotografía tomada por la tripulación del Apolo 17 en 1972, de camino a la Luna. El modelo moderno la presenta entre sus pruebas; los defensores de la Tierra plana cuestionan la autenticidad de este tipo de imágenes.",
    "NASA", "Dominio público", fecha="1972",
    grande=GRANDE + "apolo17-as17-148-22727.jpg")
_lev = "https://iiif.digitalcommonwealth.org/iiif/2/commonwealth:7h149v867"
# Copias en el almacén propio (medios/modulo-1/) para no depender del servidor externo,
# sacadas de su servidor IIIF (_lev). El zoom profundo desde ese servidor fallaba en el móvil.
_medios = "https://gjkvcdkidjxenhfgxvkc.supabase.co/storage/v1/object/public/medios/modulo-1"
MAPA_GLEASON = imagen(
    "obra", _medios + "/gleason-1892-1400.jpg", "https://collections.leventhalmap.org/search/commonwealth:7h149v85z",
    "Mapa del mundo de Alexander Gleason (1892), con el polo norte en el centro y el borde del sur alrededor. Es la disposición que suele usarse para representar el modelo plano de un solo centro. Amplíalo para leer sus anotaciones.",
    "Alexander Gleason, 1892. Leventhal Map & Education Center (Biblioteca Pública de Boston)",
    "Sin restricciones de uso conocidas", fecha="1892", grande=GRANDE + "gleason-1892.jpg")
# Explicación que va justo debajo de la foto del Apolo 17
TEXTO_FOTO_TIERRA = ("texto", {"html": (
    "<h3>Fotografía directa frente a composición: cómo leer una imagen de la Tierra</h3>\n"
    "<p>No todas las imágenes famosas de la Tierra vistas desde el espacio son fotografías en el mismo sentido. "
    "Conviene distinguir tres tipos: la <strong>fotografía directa</strong> (una sola toma de cámara), "
    "la <strong>composición de datos</strong> (muchas observaciones unidas por ordenador) y la "
    "<strong>ilustración o render</strong> (una recreación).</p>\n"
    "<p><strong>La foto del Apolo 17 (1972).</strong> Fue tomada el 7 de diciembre de 1972 por Ron Evans o Harrison Schmitt "
    "durante el viaje a la Luna, a unos 29.400 km de la superficie, con una cámara Hasselblad de 70 mm y objetivo de 80 mm. "
    "Su nombre oficial en el archivo de NASA es AS17-148-22727, y es la tercera de una serie de tomas casi idénticas hechas justo antes. "
    "Es una fotografía de una sola vez. Pero la versión que todos conocemos no es exactamente el original: se distribuyó recortada, "
    "girada para poner el sur abajo y con el color ajustado. En el fotograma original el polo sur aparece arriba, y la imagen abarca "
    "desde el Mediterráneo hasta la Antártida.</p>\n"
    "<p><strong>La «Blue Marble» de 2002.</strong> Pese al nombre, es otra cosa. Según la propia NASA, científicos y visualizadores "
    "unieron meses de observaciones de tierra, océanos, hielo marino y nubes en un mosaico continuo. La superficie procede de "
    "observaciones sin nubes tomadas entre junio y septiembre de 2001, el relieve se sombreó con datos de elevación del Servicio "
    "Geológico de EE. UU. y las nubes son una composición de dos días de imágenes. Su autor, Robert Simmon, explicó que renderizó "
    "por separado tierra y océano, brillos, nubes, máscaras de día y noche y la neblina atmosférica. Es decir: está hecha con datos "
    "reales, pero la imagen final es una construcción por ordenador, no una vista que alguien pudiera haber fotografiado.</p>\n"
    "<p><strong>Por qué importa.</strong> Llamar «foto real» a una composición es una afirmación sin matizar. La regla del curso es "
    "atribuir cada imagen a quien la produjo y decir cómo se hizo: quién, con qué instrumento, y si es una toma única, un montaje o "
    "una recreación.</p>\n"
    "<p class=\"fuentes\">Fuentes: <a href=\"https://en.wikipedia.org/wiki/The_Blue_Marble\" target=\"_blank\" rel=\"noopener\">Wikipedia, «The Blue Marble»</a> · "
    "<a href=\"https://earthobservatory.nasa.gov/Features/BlueMarble/BlueMarble_2002.php\" target=\"_blank\" rel=\"noopener\">NASA Earth Observatory, Blue Marble 2002</a> · "
    "<a href=\"https://svs.gsfc.nasa.gov/30614\" target=\"_blank\" rel=\"noopener\">NASA SVS, Blue Marble 2002</a> · "
    "<a href=\"https://earthobservatory.nasa.gov/blogs/elegantfigures/2011/10/\" target=\"_blank\" rel=\"noopener\">Robert Simmon, «Crafting the Blue Marble»</a></p>"
)})
_u, _e, _g = commons("Flammarion.jpg")
GRABADO_FLAMMARION = imagen(
    "obra", _u, _e,
    "Grabado publicado por Camille Flammarion en «L'atmosphère» (París, 1888): un viajero asoma la cabeza más allá de la bóveda del cielo. Aunque a menudo se presenta como medieval, es del siglo XIX.",
    "Autor desconocido, en C. Flammarion, 1888", "Dominio público", fecha="1888", grande=GRANDE + "flammarion.jpg")
_u, _e, _g = commons("Cellarius Harmonia Macrocosmica - Scenographia Systematis mundani Ptolemaici.jpg")
CELLARIUS_PTOLOMEO = imagen(
    "obra", _u, _e,
    "El sistema de Ptolomeo en el atlas «Harmonia Macrocosmica» de Andreas Cellarius (1660): la Tierra en el centro, rodeada por las esferas de los astros.",
    "Andreas Cellarius", "Dominio público", fecha="1660", grande=GRANDE + "cellarius-ptolomeo.jpg")
_u, _e, _g = commons("WorldMapCosmasIndicopleustes.jpg")
MAPA_COSMAS = imagen(
    "obra", _u, _e,
    "Mapa del mundo de la «Topografía cristiana» de Cosmas Indicopleustes (siglo VI), tal como se conserva en copias manuscritas: la tierra habitada rodeada por el océano.",
    "Cosmas Indicopleustes (copia manuscrita)", "Dominio público", fecha="Siglo VI", grande=GRANDE + "cosmas.jpg")
_u, _e, _g = commons("Cellarius Harmonia Macrocosmica - Solis circa Orbem Terrarum Spiralis Revolutio.jpg")
CELLARIUS_ESPIRAL = imagen(
    "obra", _u, _e,
    "Cellarius (1660): el recorrido en espiral del Sol alrededor de la Tierra a lo largo del año, según el modelo geocéntrico.",
    "Andreas Cellarius", "Dominio público", fecha="1660", grande=GRANDE + "cellarius-espiral.jpg")
FOTO_LUNA = imagen(
    "foto", "https://cdn.eso.org/images/screen/eso1210a.jpg",
    "https://www.eso.org/public/images/eso1210a/",
    "Luna creciente sobre el observatorio Paranal (Chile), el 27 de octubre de 2011. La parte oscura brilla débilmente: es la llamada luz cenicienta.",
    "ESO/B. Tafreshi (twanight.org)", "CC BY 4.0", fecha="2011", grande=GRANDE + "paranal-luna.jpg")
FOTO_CORONA = imagen(
    "foto", "https://www.nasa.gov/wp-content/uploads/2023/03/36329608000_2e0f627e4b_o.jpg",
    "https://www.nasa.gov/image-article/suns-corona-seen-during-2017-solar-eclipse/",
    "Eclipse total de Sol del 21 de agosto de 2017, fotografiado desde un avión sobre Oregón (Estados Unidos): durante la totalidad se ve la corona.",
    "NASA/Carla Thomas", "Dominio público", fecha="2017")
FOTO_LUNA_ROJA = imagen(
    "foto", "https://cdn.eso.org/images/screen/potw2221a.jpg",
    "https://www.eso.org/public/images/potw2221a/",
    "Eclipse total de Luna del 15 de mayo de 2022, visto desde el observatorio Paranal (Chile): durante la totalidad la Luna toma un tono rojizo.",
    "F. Aedo, F. Durán/ESO", "CC BY 4.0", fecha="2022", grande=GRANDE + "paranal-eclipse-luna.jpg")
_u, _e, _g = commons("Description of Egypt. 2nd edition. 1822. Vol. 4. Pl. 21 (Dendera Circular Zodiac).jpg")
DENDERA = imagen(
    "obra", _u, _e,
    "El zodiaco circular de Dendera dibujado para la «Description de l'Égypte» (edición de 1822). El original, un relieve de época ptolemaica, se conserva hoy en el Museo del Louvre.",
    "Description de l'Égypte", "Dominio público", fecha="1822", grande=GRANDE + "dendera.jpg")

# Imágenes del documento «Osiris, la Luna y los eclipses», guardadas en img/ del repositorio
# (desde la sesión en la nube no se llega al almacén «medios»; se pueden mover allí más adelante).
_IGN = "https://astronomia.ign.es/es/eclipses-de-sol-y-luna/eclipse-total-sol-de-12-de-agosto-2026"
_IGN_CRED = "Instituto Geográfico Nacional, con cálculos del Observatorio Astronómico Nacional"
MAPA_IGN_2026 = imagen(
    "esquema", "/img/modulo-1/ign-eclipse-2026.jpg", _IGN,
    "Mapa del eclipse total del 12 de agosto de 2026: la franja de totalidad cruza en diagonal el norte de la península, de Galicia a Valencia y Baleares, y las líneas marcan la duración y el porcentaje del Sol tapado fuera de ella. Es un mapa calculado, no una foto.",
    _IGN_CRED, "CC BY 4.0", fecha="2026")
MAPA_IGN_2027 = imagen(
    "esquema", "/img/modulo-1/ign-eclipse-2027.jpg", _IGN,
    "Mapa del eclipse total del 2 de agosto de 2027: la totalidad pasa por el extremo sur, por Cádiz, el Estrecho, Málaga, Ceuta y Melilla. Mapa calculado.",
    _IGN_CRED, "CC BY 4.0", fecha="2026")
MAPA_IGN_2028 = imagen(
    "esquema", "/img/modulo-1/ign-eclipse-2028.jpg", _IGN,
    "Mapa del eclipse anular del 26 de enero de 2028: la franja del anillo va de suroeste a noreste, de Andalucía a Valencia y Cataluña, con el Sol poniéndose eclipsado. Mapa calculado.",
    _IGN_CRED, "CC BY 4.0", fecha="2026")
APEP = imagen(
    "obra", "/img/modulo-3/apep-tumba.jpg", "https://en.wikipedia.org/wiki/Apep",
    "La serpiente Apep enroscada, en una pintura mural de una tumba egipcia, con un personaje que la sujeta junto a textos jeroglíficos.",
    "Pintura mural egipcia (autor anónimo); fotografía tomada del material de origen", "Obra en dominio público",
    alt="Pintura mural egipcia de la serpiente Apep enroscada")
MEDIA_ESTACION_IA = imagen(
    "ia", "/img/modulo-7/dias-media-estacion-ia.jpg", "https://en.wikipedia.org/wiki/Quarter_days",
    "Esquema generado con IA de los días de media estación. Tiene dos errores: redondea todos los intervalos a 40 días (compáralo con la tabla) y sus grados no siguen la convención astrológica, que pone el 0° de Aries en el equinoccio de marzo. Se deja como ejercicio de corrección.",
    "Imagen generada por IA (autor desconocido)", "Uso educativo")
KIRCHER_254 = imagen(
    "obra", "/img/modulo-7/kircher-tabla-254.jpg", "https://www.hab.de/",
    "La tabla de correspondencias de dioses de Athanasius Kircher (siglo XVII), en la página 254 del libro III, «Mystagogia», según la copia digital de la Herzog August Bibliothek de Wolfenbüttel.",
    "Athanasius Kircher. Herzog August Bibliothek Wolfenbüttel", "Obra en dominio público", fecha="Siglo XVII")
TETRAMORFOS = imagen(
    "esquema", "/img/modulo-7/tetramorfos-timpano.jpg", "https://en.wikipedia.org/wiki/Tetramorph",
    "Dibujo de un tímpano románico con Cristo dentro de la mandorla (marcada en rojo) y los cuatro seres del tetramorfos: el ángel y el águila arriba, el león y el toro abajo.",
    "Dibujo de un tímpano románico, con anotación añadida; tomado del material de origen", "Obra en dominio público")

ESQUEMA_DIEZ_CIELOS = imagen(
    "esquema", "/img/modulo-7/diez-cielos-esquema.svg", "https://es.wikipedia.org/wiki/Sistema_ptolemaico",
    "Esquema del curso: los cielos del cosmos geocéntrico de Ptolomeo, de la Tierra al Primer Móvil, con la sefirá del árbol de la vida que la tradición hermética asocia a cada uno y el tiempo que tarda cada cielo en dar la vuelta al zodiaco visto desde la Tierra. Simplificado y no a escala.",
    "Esquema del curso", "Uso educativo",
    alt="Nueve anillos concéntricos alrededor de la Tierra, cada uno con su sefirá, su astro y su periodo")
LAMINA_CAMINO_SOL = imagen(
    "esquema", "/img/modulo-7/camino-del-sol.png", "https://es.wikipedia.org/wiki/Solsticio",
    "Lámina del curso: la altura del Sol a mediodía a lo largo del año, vista desde el hemisferio norte, con los equinoccios, los solsticios, los días de media estación y las fiestas que la tradición sitúa en ellos. Los signos son doce tramos iguales del año contados desde el equinoccio de marzo, no las constelaciones. Es un dibujo hecho por el curso, no una medición.",
    "Esquema del curso", "Uso educativo",
    alt="Onda que baja por la página de marzo a marzo, con los doce signos a la izquierda y los solsticios y equinoccios marcados")
LAMINA_CUATRO_RIOS = imagen(
    "esquema", "/img/modulo-7/cuatro-rios.png", "https://universaltruthschool.com/offers/four-rivers/",
    "Lámina del curso: el Edén visto desde arriba, con los cuatro ríos del Génesis (2:10-14) y los sólidos que Platón asigna a los elementos en el «Timeo», con el dodecaedro en el centro. Unir cada río con un elemento es la interpretación de Santos Bonacci; la Biblia no lo dice, y el reparto de los cuadrantes es del dibujo.",
    "Esquema del curso, a partir de la lámina de Santos Bonacci", "Uso educativo",
    alt="Círculo partido en cuatro por ríos ondulados, con un tetraedro, un octaedro, un cubo y un icosaedro en los cuadrantes y un dodecaedro en el centro")

LOUGHCREW_C16 = imagen(
    "esquema", "/img/modulo-1/loughcrew-c16-esquema.svg", "https://knowth.com/loughcrew-cairnl.htm",
    "Dibujo simplificado de los grabados de la piedra C16 del Cairn L, en Loughcrew (Irlanda), hecho por el curso a partir de fotografías publicadas. Paul Griffin leyó los círculos solapados como un eclipse de Sol; otros investigadores los consideran motivos habituales del arte neolítico irlandés.",
    "Esquema del curso. Descripción de la piedra: Frank Prendergast", "Uso educativo", fecha="Hacia 3300 a. C. (la piedra)",
    alt="Dibujo de círculos concéntricos, arcos anidados que se solapan y una columna de rombos")
LOUGHCREW_SOL = imagen(
    "esquema", "/img/modulo-1/loughcrew-salida-sol-esquema.svg", "https://knowth.com/loughcrew-cairnl.htm",
    "Por dónde sale el Sol en Loughcrew en los solsticios, los equinoccios y a principios de noviembre y de febrero. La línea roja marca la dirección de la luz que, según las medidas de Frank Prendergast, llega a la cámara 6 hacia el 7 de noviembre y el 4 de febrero. Ángulos calculados por el curso para 53,7° N con el horizonte llano; el horizonte real cambia algo los valores.",
    "Esquema del curso. Alineaciones: Frank Prendergast", "Uso educativo",
    alt="Vista desde arriba del Cairn L con cuatro direcciones de salida del Sol a lo largo del año")
LOUGHCREW_IA = imagen(
    "ia", "/img/modulo-1/loughcrew-infografia-ia.jpg", "https://www.atlasobscura.com/articles/oldest-eclipse-art-loughcrew-ireland",
    "Infografía generada con IA (Gemini) sobre la lectura del eclipse. Tiene errores, y se deja como ejercicio de corrección: mezcla inglés y español («SUN», «MOON») y tiene erratas («EERTH», «saolar») y texto repetido; habla del solsticio de verano, cuando las alineaciones del Cairn L que se citan son de principios de noviembre y de febrero; y presenta la corona solar «visible desde el túnel de la tumba», una idea que no aparece en las fuentes consultadas. La foto de la parte de arriba también está retocada por la IA.",
    "Imagen generada por IA con Gemini", "Uso educativo",
    alt="Infografía con la piedra de Loughcrew, un esquema de eclipse y la luz del amanecer entrando en una tumba")

# Láminas comparativas hechas en Canva (diseño «Cosmoastrología · Láminas comparativas»); ver contenido/laminas/LEEME.md
PIE_CANVA = " Lámina del curso hecha en Canva con formas dibujadas, sin fotos ni imágenes de IA; no a escala."
LAMINA_GLOBO_PLANO = imagen(
    "esquema", "/img/modulo-1/lamina-globo-plano.png", "https://es.wikipedia.org/wiki/Tierra_plana",
    "Lámina comparativa, nivel básico: qué forma tiene la Tierra según el modelo del globo y según el plano, con lo que afirma cada uno y quién lo sostiene, y lo que los dos tienen que explicar." + PIE_CANVA,
    "Esquema del curso", "Uso educativo",
    alt="Dos columnas: a la izquierda una esfera con ecuador y meridianos; a la derecha un disco bajo una bóveda, con el Polo Norte en el centro y un anillo de hielo en el borde")
LAMINA_GEO_HELIO = imagen(
    "esquema", "/img/modulo-1/lamina-geo-helio.png", "https://es.wikipedia.org/wiki/Heliocentrismo",
    "Lámina comparativa, nivel básico: la Tierra en el centro (Aristóteles, Ptolomeo) frente al Sol en el centro (Aristarco, Copérnico, Kepler, Galileo), con el orden de los astros de cada modelo y lo que explica cada uno del día y del año." + PIE_CANVA,
    "Esquema del curso", "Uso educativo",
    alt="Dos sistemas de anillos concéntricos: a la izquierda con la Tierra en el centro y el Sol en el cuarto anillo; a la derecha con el Sol en el centro y la Tierra en el tercero")
LAMINA_DIA_ESTACIONES = imagen(
    "esquema", "/img/modulo-1/lamina-dia-estaciones.png", "https://es.wikipedia.org/wiki/Estaci%C3%B3n_del_a%C3%B1o",
    "Lámina comparativa, nivel intermedio: el día, la noche y las estaciones según el globo (eje inclinado 23,4°) y según el plano (el Sol como un foco que gira entre los trópicos), con las medidas del Sol que da cada uno y quién las da." + PIE_CANVA,
    "Esquema del curso", "Uso educativo",
    alt="A la izquierda, el Sol ilumina media Tierra con el eje inclinado; a la derecha, un disco visto desde arriba con los trópicos y un foco de luz sobre el de Cáncer")
LAMINA_RETROGRADO = imagen(
    "esquema", "/img/modulo-1/lamina-retrogrado.png", "https://es.wikipedia.org/wiki/Movimiento_retr%C3%B3grado",
    "Lámina comparativa, nivel avanzado: por qué Marte parece retroceder según Ptolomeo (epiciclo y deferente) y según Copérnico (la Tierra adelanta a Marte por el carril interior), con la tercera vía de Tycho Brahe." + PIE_CANVA,
    "Esquema del curso", "Uso educativo",
    alt="A la izquierda, Marte en un círculo pequeño cuyo centro gira alrededor de la Tierra; a la derecha, la Tierra y Marte en órbitas alrededor del Sol, alineados en oposición")

SEC_POLARIS = "El movimiento de las estrellas y el misterio de Polaris"
SEC_SOL = "El Sol, las estaciones y la eclíptica"
SEC_LUNA = "La Luna y sus fases"
SEC_ECLIPSES = "Los eclipses"
SEC_PLANETAS = "Los planetas: los astros errantes"
SEC_ZODIACO = "El zodiaco y las constelaciones"
SEC_FIGURAS = "Reconocer las figuras del cielo"
SEC_QUIEN = "Quién decide en qué zodiaco y en qué era estamos"
OBS = "Lo que se observa"
MOD = "La explicación moderna"
PLANO = "La explicación terraplanista"
OTRAS = "Cómo lo entendían otras cosmovisiones"

# (módulo, sección h2, h3 tras el que van) -> bloques que se insertan después
SEC_PALABRAS = "Las palabras básicas para mirar el cielo"
SEC_MODELOS = "Los grandes modelos del mundo y quién los usó"
SEC_ORIENTARSE = "Orientarse en el cielo"
SEC_PRACTICAR = "Practicar bajo el cielo: calendario y misiones"

EXTRAS = {
    (1, SEC_ORIENTARSE, "El cielo de esta noche"): [
        widget("interactivo", "cielo-esta-noche", "Interactivo", "Observación: el cielo de cualquier noche",
               "El cielo calculado para la fecha, la hora y el lugar elegidos. Estrellas y constelaciones: d3-celestial de Olaf Frohn (catálogo Hipparcos). Sol, Luna y planetas: método de cálculo de Paul Schlyter.")],
    (1, SEC_ORIENTARSE, "Saltos de estrella: de una estrella conocida a otra"): [
        widget("interactivo", "saltos-estrella", "Interactivo", "Observación",
               "Elige una ruta y avanza paso a paso. El mapa tiene el norte arriba y el este a la izquierda, como el cielo al mirar hacia arriba.")],
    (1, SEC_ORIENTARSE, "Practica la regla de la mano"): [
        widget("interactivo", "medir-mano", "Interactivo", "Observación",
               "Elige cuánto crees que hay entre las dos estrellas y compruébalo. Las distancias se calculan con las posiciones del catálogo Hipparcos (d3-celestial).")],
    (1, SEC_ORIENTARSE, "Las constelaciones de cada estación"): [
        widget("interactivo", "cielo-estaciones", "Interactivo", "Observación",
               "El cielo hacia las 22:00 de mediados de cada mes, desde 40° N o 34° S, con las figuras de la estación resaltadas. Estrellas y constelaciones: d3-celestial de Olaf Frohn (catálogo Hipparcos).")],
    (1, SEC_PRACTICAR, "Calendario del cielo"): [
        widget("interactivo", "calendario-cielo", "Interactivo", "Observación",
               "Calculado en tu dispositivo para los doce meses siguientes. Sol, Luna y planetas: método de Paul Schlyter. Eclipses: NASA (Fred Espenak). Lluvias de estrellas: Organización Internacional de Meteoros.")],
    (1, SEC_PRACTICAR, "Misiones de observación"): [
        widget("interactivo", "misiones", "Interactivo", "Tu cuaderno de observación",
               "Marca las misiones que vayas haciendo y apunta tus notas. Se guardan solo en este navegador.")],
    (1, SEC_ORIENTARSE, "Encontrar los puntos cardinales sin brújula"): [
        widget("interactivo", "sombra-palo", "Interactivo", "Observación",
               "Un palo visto desde arriba y el recorrido de la punta de su sombra a lo largo del día. Mueve la hora de la primera marca y cambia de lugar y de estación.")],
    (1, SEC_PALABRAS, "Lo que ves desde donde estás: horizonte, cenit y puntos cardinales"): [
        widget("interactivo", "cielo-local", "Interactivo", "Observación",
               "Mueve la altura del astro y mira cuántos puños hay desde el horizonte.")],
    (1, SEC_PALABRAS, "Hemisferios, ecuador, latitud y longitud"): [
        widget("interactivo", "mapa-dos-modelos", "Interactivo", "Dos modelos: globo y plano",
               "El mismo mundo dibujado por los dos modelos. Elige un lugar o mueve la latitud y la longitud: en dorado, su paralelo y su meridiano. Continentes: Natural Earth, simplificados.")],
    (1, SEC_PALABRAS, "El cielo como una cúpula: polos celestes y ecuador celeste"): [
        widget("interactivo", "donde-apuntar", "Interactivo", "Observación y dos modelos: globo y plano",
               "Arriba, lo que ves y hacia dónde apuntar la cámara según la latitud. Abajo, cómo dibuja esa misma situación cada modelo. Esquemas, no a escala.")],
    (1, SEC_MODELOS, "Dos preguntas, cuatro respuestas"): [
        widget("interactivo", "cuatro-modelos", "Interactivo", "Los cuatro modelos",
               "Las dos preguntas combinadas. Toca un modelo para ver qué culturas lo usaron."),
        widget("interactivo", "linea-tiempo", "Interactivo", "Línea del tiempo",
               "Qué modelo usó cada cultura, de la más antigua a hoy. Dos franjas en una barra: convivieron dos modelos o su lectura se debate. El detalle está en el texto que sigue."),
        LAMINA_GLOBO_PLANO, LAMINA_GEO_HELIO],
    (1, SEC_POLARIS, OBS): [
        widget("animacion", "arcos-polaris", "Animación", "Observación",
               "Una noche mirando al polo celeste, en el hemisferio norte y en el sur: las estrellas dejan arcos en torno a cada polo. Cambia de hemisferio con los botones."),
        FOTO_NORTE, FOTO_SUR],
    (1, SEC_POLARIS, "Hacia dónde gira el cielo en el norte y en el sur"): [
        widget("animacion", "sentido-giro", "Animación", "Observación",
               "El mismo giro de este a oeste visto de cara a cada polo: antihorario mirando al norte y horario mirando al sur. Esquema, no a escala; estrellas guía en posiciones aproximadas.")],
    (1, SEC_POLARIS, "El ecuador celeste: el círculo más grande, alrededor del que no gira nada"): [
        widget("interactivo", "ecuador-celeste", "Interactivo", "Observación y dos modelos: globo y plano",
               "Arriba, la cúpula del cielo vista desde fuera, con los círculos diarios de las estrellas para la latitud elegida. Abajo, el ecuador celeste en el modelo del globo y en el plano de un solo centro. Esquemas, no a escala.")],
    (1, SEC_POLARIS, "¿Gira todo el cielo? El Sol, la Luna, los planetas y los demás astros"): [
        widget("interactivo", "movimientos-propios", "Interactivo", "Observación",
               "Lo que avanza cada astro hacia el este frente a las constelaciones del zodiaco, con sus velocidades medias. El este queda a la izquierda, como al mirar al sur desde el hemisferio norte. Esquema, no a escala.")],
    (1, SEC_POLARIS, "Qué buscar en el cielo: las estrellas que señalan los polos y el ecuador"): [
        widget("interactivo", "encontrar-polos", "Interactivo", "Observación",
               "Las estrellas guía de cada polo y del ecuador celeste. Los mapas de los polos están dibujados de cara a cada polo y giran con la noche; el del ecuador, mirando al sur desde el hemisferio norte. Posiciones: catálogo Hipparcos.")],
    (1, SEC_POLARIS, MOD): [FOTO_TIERRA, TEXTO_FOTO_TIERRA],
    (1, SEC_POLARIS, PLANO): [
        widget("interactivo", "sur-plano", "Interactivo", "Según el modelo plano: tres propuestas",
               "Las tres propuestas que recoge la wiki de la Flat Earth Society para el giro del cielo del sur. Esquemas simplificados."),
        MAPA_GLEASON],
    (1, SEC_POLARIS, "Quién gira y por qué se retrasan los astros, según cada modelo"): [
        widget("animacion", "quien-gira", "Animación", "Cuatro modelos comparados: heliocéntrico y geocéntricos, globo y plano",
               "Qué gira cada día según Copérnico y la astronomía moderna, Ptolomeo, Tycho Brahe y la wiki de la Flat Earth Society, vistos desde encima del polo norte. Esquemas simplificados, no a escala; el retraso de cada astro sigue sus periodos medios.")],
    (1, SEC_POLARIS, "Un dato que cambia todo: la estrella polar no siempre fue Polaris"): [
        widget("interactivo", "precesion", "Interactivo", "Observación, con el cálculo moderno de la precesión",
               "Mueve el año y observa cómo el polo celeste pasa de Thuban a Polaris y a Vega.")],
    (1, SEC_POLARIS, OTRAS): [CELLARIUS_PTOLOMEO, GRABADO_FLAMMARION, MAPA_COSMAS],
    (1, SEC_SOL, PLANO): [
        widget("interactivo", "sol-dos-modelos", "Interactivo", "Dos modelos: moderno y plano",
               "El mismo año explicado por los dos modelos. Arriba, la Tierra inclinada alrededor del Sol; abajo, el Sol girando sobre el plano entre los trópicos. Esquemas, no a escala."),
        LAMINA_DIA_ESTACIONES],
    (1, SEC_SOL, OTRAS): [
        CELLARIUS_ESPIRAL,
        widget("interactivo", "puertas-enoc", "Interactivo", "Según el Libro de Enoc",
               "Libro de Enoc, cap. 72: el Sol sale cada mes por una de las seis puertas del este.")],
    (1, SEC_LUNA, OBS): [
        widget("interactivo", "fases-luna", "Interactivo", "Observación",
               "Arrastra para recorrer un mes lunar de unos 29,5 días. El botón muestra, además, el esquema con el que lo explica el modelo moderno."),
        FOTO_LUNA],
    (1, SEC_ECLIPSES, "Los tipos de eclipse"): [
        widget("interactivo", "tipos-eclipse", "Interactivo", "Observación",
               "Cómo se ve cada tipo de eclipse desde el suelo. Esquema, no a escala."),
        FOTO_CORONA, FOTO_LUNA_ROJA],
    (1, SEC_ECLIPSES, "El eclipse híbrido según la astronomía moderna"): [
        widget("interactivo", "eclipse-hibrido", "Interactivo", "Dos modelos: globo y plano",
               "Mueve el recorrido del eclipse del amanecer al atardecer. Arriba, el modelo del globo: la punta de la sombra de la Luna llega al suelo en el centro y se queda corta en los extremos. Abajo, la disposición plana con la Luna delante del Sol. Esquemas exagerados, no a escala.")],
    (1, SEC_ECLIPSES, "La selenelion según la astronomía moderna: la refracción"): [
        widget("interactivo", "selenelion", "Interactivo", "Dos modelos: globo y plano",
               "Arriba, el modelo del globo con y sin aire. En medio, lo que vería un observador hacia el este y hacia el oeste, calculado con los valores medios de refracción (34′) y paralaje lunar (57′), con la Luna en el centro de la sombra y el Sol subiendo 0,2° por minuto. Abajo, las dos propuestas planas para el eclipse de Luna. Esquemas, no a escala.")],
    (1, SEC_ECLIPSES, "Por qué hay temporadas de eclipses: la sicigia y los nodos"): [
        widget("interactivo", "temporadas-eclipse", "Interactivo", "Observación y dos modelos: globo y plano",
               "Mueve la fecha o salta de eclipse en eclipse. Arriba, el cielo desenrollado: el camino de la Luna cruza el del Sol en dos nodos. En medio, el modelo del globo con la órbita inclinada de la Luna. Abajo, la disposición plana de la wiki de la Flat Earth Society. Al final, cada luna nueva y llena de 2026 y 2027; en color, las que quedan cerca de un nodo. Posiciones medias del Sol y la Luna (Jean Meeus), que pueden diferir un día de las fechas reales; se cuentan también los eclipses penumbrales de Luna. Esquemas, no a escala.")],
    (1, SEC_ECLIPSES, "Loughcrew: ¿un eclipse grabado en piedra hace más de 5.000 años?"): [LOUGHCREW_C16, LOUGHCREW_SOL, LOUGHCREW_IA],
    (1, SEC_ECLIPSES, "España: dos tríos de eclipses en algo más de un siglo"): [MAPA_IGN_2026, MAPA_IGN_2027, MAPA_IGN_2028],
    (3, "Egipto: Osiris, la Luna y los eclipses", "Apep, la serpiente que ataca al Sol"): [APEP],
    (7, "El calendario sagrado y el cielo", "Los días de media estación"): [MEDIA_ESTACION_IA],
    (7, "Dioses y planetas", "La tabla de Athanasius Kircher"): [KIRCHER_254],
    (7, "Dioses y planetas", "El tetramorfos"): [TETRAMORFOS],
    (7, "El calendario sagrado y el cielo", "El camino del Sol a lo largo del año"): [LAMINA_CAMINO_SOL],
    (7, "Dioses y planetas", "El árbol de la vida como mapa del cielo"): [ESQUEMA_DIEZ_CIELOS],
    (7, "Elementos, ciclos y edades del mundo", "Los cuatro ríos del Edén y los sólidos de Platón"): [LAMINA_CUATRO_RIOS],
    (1, SEC_PLANETAS, MOD): [
        widget("animacion", "retrogrado", "Animación", "Tres modelos comparados",
               "Un mismo bucle de Marte con tres disposiciones: la heliocéntrica de Copérnico y Kepler, la geocéntrica de Ptolomeo con epiciclos y la de la Flat Earth Society, con los planetas girando alrededor de un Sol que da vueltas sobre el centro del plano. Esquemas simplificados."),
        LAMINA_RETROGRADO],
    (1, SEC_FIGURAS, "Las figuras que conviene aprender primero"): [
        widget("interactivo", "figuras-cielo", "Interactivo", "Observación",
               "Elige una figura y mírala primero solo con sus estrellas, como en el cielo; o ponte a prueba. El mapa tiene el norte arriba y el este a la izquierda, como el cielo al mirar hacia arriba. Estrellas y líneas: d3-celestial de Olaf Frohn (catálogo Hipparcos).")],
    (1, SEC_FIGURAS, "¿Están juntas las estrellas de una figura?"): [
        widget("interactivo", "profundidad-orion", "Esquema", "Dos respuestas: astronomía moderna frente a bóveda (modelo plano y esferas antiguas)",
               "Orión como se ve y, debajo, de lado según cada modelo. Distancias aproximadas de la astronomía moderna, a escala entre sí; los ángulos están exagerados. Esquema, no a escala real.")],
    (1, SEC_ZODIACO, "Cómo se divide el cielo, paso a paso"): [
        widget("interactivo", "zodiaco-paso-a-paso", "Interactivo", "Cómo se divide el cielo: zodiaco tropical y sideral de Lahiri",
               "La rueda se construye en seis pasos, como en el texto. Se dibuja como en las cartas astrológicas: el punto vernal a la izquierda y los signos en sentido antihorario, que es el sentido en que avanza el Sol. Posición del Sol: método de Paul Schlyter. Esquema, no a escala.")],
    (1, SEC_ZODIACO, "¿Estrellas, puntos fijos o zonas que giran? Las cuatro cosas que se llaman zodiaco"): [
        widget("interactivo", "capas-zodiaco", "Interactivo", "Cuatro sentidos de «zodiaco»: franja común, constelaciones de la UAI, signos siderales de Lahiri y signos tropicales",
               "Fuera, las estrellas reales de la franja y las constelaciones de la UAI; después, los signos siderales; dentro, los tropicales, que la precesión desliza. Estrellas: d3-celestial de Olaf Frohn (catálogo Hipparcos). Precesión: 50,3″ al año. Esquema, no a escala.")],
    (1, SEC_ZODIACO, "¿Son estrellas los signos? Constelaciones frente a signos"): [
        widget("interactivo", "tres-zodiacos", "Interactivo", "Tres sistemas: zodiaco tropical, zodiaco sideral y constelaciones de la UAI",
               "Elige una fecha: la franja del camino del Sol centrada en él, con el este a la izquierda. Posición del Sol: método de Paul Schlyter. Ayanamsa de Lahiri en aproximación lineal; fronteras de la UAI aproximadas.")],
    (1, SEC_ZODIACO, "Por qué el Sol pasa por delante de las constelaciones, según cada modelo"): [
        widget("interactivo", "sol-entre-estrellas", "Interactivo", "Tres modelos comparados: heliocéntrico, geocéntrico y plano",
               "El mismo día del año en los tres modelos, vistos desde encima del polo norte. En el plano, la bóveda se dibuja quieta para que se vea cómo se retrasa el Sol respecto a ella. Esquemas simplificados, no a escala.")],
    (1, SEC_QUIEN, "Cómo explica cada modelo la precesión"): [
        widget("animacion", "precesion-modelos", "Animación", "Dos modelos comparados: heliocéntrico (eje de la Tierra) y geocéntrico (esfera de las estrellas)",
               "Mueve el año o deja pasar los siglos. Arriba, el cono que describe el eje de la Tierra según la astronomía moderna; abajo, la esfera de Ptolomeo deslizándose respecto al equinoccio. Esquemas, no a escala.")],
    (1, SEC_QUIEN, "La Era de Acuario: por qué nadie se pone de acuerdo"): [
        widget("interactivo", "era-acuario", "Esquema", "Fechas según cada criterio",
               "Barras: propuestas por siglo recogidas por Nicholas Campion en «The Book of World Horoscopes» (1999). Fechas: Jean Meeus (UAI), los autores citados y cálculos aproximados de este curso para los signos siderales.")],
    (1, SEC_ZODIACO, MOD): [
        widget("interactivo", "zodiaco", "Interactivo", "Constelaciones y signos",
               "Fuera, las constelaciones por las que pasa el Sol; dentro, los doce signos del zodiaco tropical, que empiezan en el equinoccio. Mueve el año para ver cómo se separan.")],
    (1, SEC_ZODIACO, OTRAS): [DENDERA],
}


def slugify(texto):
    t = unicodedata.normalize("NFKD", texto).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", t.lower()).strip("-")


def q(s):
    return "'" + s.replace("'", "''") + "'"


def secciones(html):
    partes = re.split(r"<h2[^>]*>(.*?)</h2>", html)
    for i in range(1, len(partes), 2):
        yield partes[i].strip(), partes[i + 1].strip()


def bloques_de_texto(cuerpo):
    """Divide una sección en bloques por <h3>, devolviendo (titulo_h3 o None, html)."""
    trozos = re.split(r"(?=<h3)", cuerpo)
    for trozo in trozos:
        trozo = trozo.strip()
        if not trozo:
            continue
        m = re.match(r"<h3[^>]*>(.*?)</h3>", trozo)
        yield (m.group(1).strip() if m else None), trozo


def bloques_json():
    """Lista plana de bloques, para que la base de datos la lea con pg_net desde GitHub."""
    filas = []
    for num, *_ in MODULOS:
        archivo = ARCHIVOS.get(num)
        if not archivo:
            continue
        html = (AQUI / archivo).read_text(encoding="utf-8")
        for orden_s, (tit_s, cuerpo) in enumerate(secciones(html), start=1):
            orden_b = 0
            for tit_h3, trozo in bloques_de_texto(cuerpo):
                for tipo, contenido in [("texto", {"html": trozo})] + EXTRAS.get((num, tit_s, tit_h3), []):
                    orden_b += 1
                    filas.append({"modulo": num, "seccion": orden_s, "orden": orden_b, "tipo": tipo, "contenido": contenido})
    return filas


def main():
    if "--json" in sys.argv:
        print(json.dumps(bloques_json(), ensure_ascii=False, indent=1))
        return
    out = ["begin;", "delete from public.bloques; delete from public.secciones; delete from public.modulos;"]
    for num, slug, titulo, resumen, publicado in MODULOS:
        out.append(
            f"insert into public.modulos (numero, slug, titulo, resumen, publicado) values "
            f"({num}, {q(slug)}, {q(titulo)}, {q(resumen)}, {str(publicado).lower()});")
        archivo = ARCHIVOS.get(num)
        if not archivo:
            continue
        html = (AQUI / archivo).read_text(encoding="utf-8")
        for orden_s, (tit_s, cuerpo) in enumerate(secciones(html), start=1):
            out.append(
                f"insert into public.secciones (modulo_id, orden, slug, titulo) select id, {orden_s}, "
                f"{q(slugify(tit_s))}, {q(tit_s)} from public.modulos where numero = {num};")
            orden_b = 0
            for tit_h3, trozo in bloques_de_texto(cuerpo):
                lista = [("texto", {"html": trozo})] + EXTRAS.get((num, tit_s, tit_h3), [])
                for tipo, contenido in lista:
                    orden_b += 1
                    out.append(
                        f"insert into public.bloques (seccion_id, orden, tipo, contenido) select s.id, {orden_b}, "
                        f"'{tipo}', {q(json.dumps(contenido, ensure_ascii=False))}::jsonb from public.secciones s "
                        f"join public.modulos m on m.id = s.modulo_id where m.numero = {num} and s.orden = {orden_s};")
    # Comprobar que todos los extras encontraron su sitio
    usados = "\n".join(out)
    for clave, bloques in EXTRAS.items():
        for _, c in bloques:
            marca = c.get("componente") or c.get("enlace")
            if json.dumps(marca)[1:-1] not in usados:
                sys.exit(f"Bloque sin colocar: {clave}")
    out.append("commit;")
    print("\n".join(out))


if __name__ == "__main__":
    main()
