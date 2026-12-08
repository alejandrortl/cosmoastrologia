"""Genera img/modulo-7/diez-cielos-esquema.svg: los diez cielos de Ptolomeo con su sefirá. Uso: python3 contenido/laminas/diez-cielos-esquema.py"""
import math
W,H=1200,1400
cx,cy=600,700
rings=[("Kéter","Primer Móvil","1 día"),("Jojmá","Estrellas fijas","25.800 años"),("Biná","Saturno","29,5 años"),
("Jésed","Júpiter","11,9 años"),("Guevurá","Marte","1,9 años"),("Tiféret","Sol","1 año"),("Nétzaj","Venus","1 año"),
("Hod","Mercurio","1 año"),("Yesod","Luna","27,3 días")]
o=[f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" font-family="Alegreya Sans, Segoe UI, Helvetica, Arial, sans-serif">',
f'<rect width="{W}" height="{H}" fill="#EEF3F6"/>',
'<text x="60" y="78" font-size="40" fill="#14284B" font-family="Marcellus, Georgia, serif">Los diez cielos y las diez sefirot</text>',
'<text x="60" y="118" font-size="22" fill="#3F5878">El cosmos geocéntrico de Ptolomeo, con la sefirá que la tradición hermética asocia a cada cielo</text>']
R0=530; step=52
for i,(s,c,t) in enumerate(rings):
    r=R0-i*step
    fill="#F6D9C8" if i in (0,5,8) else ("#DCE6EE" if i%2 else "#E9F0F5")
    o.append(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{fill}" stroke="#14284B" stroke-width="1.6"/>')
for i,(s,c,t) in enumerate(rings):
    r=R0-i*step; y=cy-r+33
    fill2="#F6D9C8" if i in (0,5,8) else ("#DCE6EE" if i%2 else "#E9F0F5")
    o.append(f'<text x="{cx}" y="{y}" text-anchor="middle" font-size="21" fill="#14284B" stroke="{fill2}" stroke-width="8" stroke-linejoin="round" paint-order="stroke"><tspan font-weight="700">{s}</tspan> · {c} · <tspan fill="#B8431A">{t}</tspan></text>')
rT=R0-9*step
o.append(f'<circle cx="{cx}" cy="{cy}" r="{rT}" fill="#8FB08A" stroke="#14284B" stroke-width="1.6"/>')
o.append(f'<text x="{cx}" y="{cy-8}" text-anchor="middle" font-size="22" font-weight="700" fill="#14284B">Maljut</text>')
o.append(f'<text x="{cx}" y="{cy+18}" text-anchor="middle" font-size="17" fill="#14284B">Tierra y</text>')
o.append(f'<text x="{cx}" y="{cy+38}" text-anchor="middle" font-size="17" fill="#14284B">elementos</text>')
y0=cy+R0+50
o.append(f'<text x="60" y="{y0}" font-size="20" fill="#3F5878">En rojo, el tiempo que cada cielo tarda en dar la vuelta al zodiaco, visto desde la Tierra. Más lejos, más lento.</text>')
o.append(f'<text x="60" y="{y0+30}" font-size="20" fill="#3F5878">En crema, Kéter, Tiféret y Yesod, del pilar central del árbol; Maljut, en el centro, también es de ese pilar.</text>')
o.append(f'<text x="60" y="{y0+60}" font-size="20" fill="#3F5878">Orden de los planetas según Ptolomeo. Esquema simplificado, no a escala.</text>')
o.append('</svg>')
open(__import__('pathlib').Path(__file__).resolve().parents[2]/'img/modulo-7/diez-cielos-esquema.svg','w').write("\n".join(o))
