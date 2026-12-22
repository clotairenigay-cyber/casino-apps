#!/usr/bin/env python3
"""Génère les logos des jeux (logos/*.svg). Dessins originaux, aucune marque reprise.

Pensés pour rester nets en petit (56 px) sur téléphone :
- aucun filtre SVG (iOS les dessine en basse résolution, d'où le flou) : les ombres sont des formes pleines décalées ;
- peu de détails, des formes grandes et franches, du texte seulement en gros.
"""
import math, pathlib
OUT = pathlib.Path(__file__).resolve().parent.parent / 'logos'
SUIT = {
 's': 'M0-9C-2.5-5.5-7-3.5-7 .5a3.5 3.5 0 0 0 6 2.3V5l-1.8 3h5.6L1 5V2.8A3.5 3.5 0 0 0 7 .5C7-3.5 2.5-5.5 0-9z',
 'h': 'M0 8s-7-4.6-7-9.6a4 4 0 0 1 7-2.5 4 4 0 0 1 7 2.5C7 3.4 0 8 0 8z',
 'd': 'M0-9l6.3 9L0 9l-6.3-9z',
 'c': 'M0-8.5a3.1 3.1 0 0 1 2.9 4.2A3.1 3.1 0 1 1 1 1.5V4l1.7 3.8h-5.4L-1 4V1.5a3.1 3.1 0 1 1-1.9-5.8A3.1 3.1 0 0 1 0-8.5z',
}
RED = '#d8352a'; INK = '#17181a'; PAPER = '#fdfcf8'; GOLD = '#f5c54f'; GOLD2 = '#c9952a'
FONT = 'font-family="Arial Black,Arial,Helvetica,sans-serif" font-weight="900"'
SH = 'fill="#000" fill-opacity=".28"'  # ombre nette


def card(x, y, rot, rank, suit, w=36, h=50, sx=2):
    """Carte avec ombre portée nette, grand symbole et rang lisible."""
    col = RED if suit in 'hd' else INK
    s = f'<g transform="translate({x} {y}) rotate({rot})">'
    s += f'<rect x="{-w/2+1}" y="{-h/2+3}" width="{w}" height="{h}" rx="6" {SH}/>'
    s += f'<rect x="{-w/2}" y="{-h/2}" width="{w}" height="{h}" rx="6" fill="{PAPER}"/>'
    s += f'<text x="{-w/2+5}" y="{-h/2+15}" {FONT} font-size="14" fill="{col}">{rank}</text>'
    s += f'<path d="{SUIT[suit]}" fill="{col}" transform="translate({sx} 6) scale(1.45)"/>'
    return s + '</g>'


def chip(cx, cy, r, face, edge, label='', lc=INK):
    s = f'<circle cx="{cx+1}" cy="{cy+3}" r="{r}" {SH}/><circle cx="{cx}" cy="{cy}" r="{r}" fill="{face}"/>'
    for i in range(6):  # encoches du jeton
        a = i * math.pi / 3
        s += f'<rect x="{cx-2.2:.1f}" y="{cy-r:.1f}" width="4.4" height="{r*0.32:.1f}" rx="1" fill="{edge}" transform="rotate({math.degrees(a):.0f} {cx} {cy})"/>'
    s += f'<circle cx="{cx}" cy="{cy}" r="{r*0.6:.1f}" fill="none" stroke="{edge}" stroke-width="1.6"/>'
    if label:
        s += f'<text x="{cx}" y="{cy+r*0.3:.1f}" text-anchor="middle" {FONT} font-size="{r*0.82:.1f}" fill="{lc}">{label}</text>'
    return s


def tile(id, c1, c2, body):
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{c1}"/><stop offset="1" stop-color="{c2}"/></linearGradient>
<clipPath id="c"><rect width="96" height="96" rx="22"/></clipPath></defs>
<rect width="96" height="96" rx="22" fill="url(#g)"/>
<g clip-path="url(#c)">{body}<path d="M0 0h96v34C70 42 30 42 0 30z" fill="#fff" fill-opacity=".07"/></g>
<rect x="1" y="1" width="94" height="94" rx="21" fill="none" stroke="#fff" stroke-opacity=".18" stroke-width="2"/></svg>'''
    (OUT / f'{id}.svg').write_text(svg)


# Blackjack : As et Roi en éventail, jeton doré
tile('blackjack', '#22804f', '#0b3322',
     card(33, 46, -14, 'A', 's', sx=-3) + card(61, 46, 12, 'K', 'h') + chip(70, 73, 13, GOLD, GOLD2, '21'))

# Video Poker : écran de machine, trois cartes, la carte gardée surlignée
vp = '<rect x="13" y="17" width="70" height="56" rx="9" fill="#000" fill-opacity=".3"/>'
vp += '<rect x="12" y="14" width="72" height="56" rx="9" fill="#0a1530" stroke="#63b3ff" stroke-width="2.5"/>'
for i, (r, su) in enumerate([('A', 's'), ('A', 'h'), ('A', 'd')]):
    x = 21 + i * 19
    col = RED if su in 'hd' else INK
    vp += f'<rect x="{x}" y="22" width="16" height="24" rx="3" fill="{PAPER}"/><path d="{SUIT[su]}" fill="{col}" transform="translate({x+8} 34) scale(.75)"/>'
vp += f'<rect x="20" y="52" width="56" height="10" rx="3" fill="{GOLD}"/>'
vp += f'<rect x="30" y="78" width="36" height="7" rx="3.5" fill="#63b3ff"/>'
tile('videopoker', '#2563b0', '#0c1d3d', vp)

# Texas Hold'em : paire d'As
tile('holdem', '#c22f37', '#560f15', card(34, 54, -12, 'A', 'c', sx=-3) + card(61, 54, 10, 'A', 'd') +
     f'<path d="M0-11l3.2 6.6 7.3 1.1-5.3 5.1 1.3 7.2L0 5.6-6.5 9l1.3-7.2-5.3-5.1 7.3-1.1z" fill="{GOLD}" transform="translate(48 19) scale(.9)"/>')

# Ultimate Texas Hold'em : deux cartes et le bouton du croupier
tile('uth', '#6d47c9', '#21134a', card(33, 46, -12, 'K', 's', sx=-3) + card(60, 46, 10, 'Q', 'h') +
     f'<circle cx="71" cy="76" r="13" {SH}/><circle cx="70" cy="73" r="13" fill="{PAPER}"/><text x="70" y="78.5" text-anchor="middle" {FONT} font-size="15" fill="{INK}">D</text>')

# Three Card Poker : trois cartes en éventail
tile('threecard', '#159591', '#073635', card(27, 55, -20, 'Q', 'h', sx=-4) + card(69, 55, 20, 'A', 'd', sx=6) + card(48, 47, 0, 'K', 'c'))

# Spanish 21 : grande carte « 21 » sur fond rayonnant
rays = ''.join(
    f'<path d="M48 48L{48+80*math.cos(a*math.pi/8):.1f} {48+80*math.sin(a*math.pi/8):.1f}L{48+80*math.cos((a+.5)*math.pi/8):.1f} {48+80*math.sin((a+.5)*math.pi/8):.1f}z" fill="#ffd75a" fill-opacity=".16"/>'
    for a in range(16))
sp = rays + f'<rect x="28" y="22" width="40" height="56" rx="7" {SH}/><rect x="27" y="19" width="40" height="56" rx="7" fill="{PAPER}"/>'
sp += f'<text x="47" y="57" text-anchor="middle" {FONT} font-size="24" fill="{RED}">21</text>'
sp += f'<path d="{SUIT["h"]}" fill="{RED}" transform="translate(35 29) scale(.55)"/><path d="{SUIT["h"]}" fill="{RED}" transform="translate(59 66) scale(.55) rotate(180)"/>'
tile('spanish21', '#e2602f', '#761a10', sp)

# Mises (roulette, craps, baccarat) : roue et dé
wheel = f'<circle cx="43" cy="45" r="27" {SH}/><circle cx="42" cy="42" r="27" fill="#3a2410"/><circle cx="42" cy="42" r="27" fill="none" stroke="{GOLD}" stroke-width="3"/>'
for i in range(12):
    a0, a1 = i * math.pi / 6, (i + 1) * math.pi / 6
    col = '#1d9a57' if i == 0 else ('#d1312f' if i % 2 else INK)
    wheel += f'<path d="M42 42L{42+22*math.cos(a0):.2f} {42+22*math.sin(a0):.2f}A22 22 0 0 1 {42+22*math.cos(a1):.2f} {42+22*math.sin(a1):.2f}z" fill="{col}"/>'
wheel += f'<circle cx="42" cy="42" r="9" fill="{GOLD}"/><circle cx="42" cy="42" r="3.5" fill="#3a2410"/>'
die = f'<g transform="translate(68 69) rotate(14)"><rect x="-14" y="-12" width="30" height="30" rx="7" {SH}/><rect x="-15" y="-15" width="30" height="30" rx="7" fill="{PAPER}"/>' + \
      ''.join(f'<circle cx="{x}" cy="{y}" r="3.3" fill="#d1312f"/>' for x, y in [(-7.5, -7.5), (0, 0), (7.5, 7.5)]) + '</g>'
tile('bets', '#2f8a6e', '#0c2c23', wheel + die)

# Comptage : deux cartes et le +1 du Hi-Lo
tile('counting', '#3f7a2a', '#16330f',
     card(33, 46, -14, '5', 's') + card(61, 46, 12, '6', 'h') + chip(68, 72, 15, GOLD, GOLD2, '+1'))

print('logos :', sorted(p.name for p in OUT.glob('*.svg')))
