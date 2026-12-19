#!/usr/bin/env python3
"""Génère les logos des jeux (logos/*.svg). Dessins originaux, aucune marque reprise."""
import pathlib
OUT = pathlib.Path(__file__).resolve().parent.parent / 'logos'
SUIT = {
 's': 'M0-9C-2.5-5.5-7-3.5-7 .5a3.5 3.5 0 0 0 6 2.3V5l-1.8 3h5.6L1 5V2.8A3.5 3.5 0 0 0 7 .5C7-3.5 2.5-5.5 0-9z',
 'h': 'M0 8s-7-4.6-7-9.6a4 4 0 0 1 7-2.5 4 4 0 0 1 7 2.5C7 3.4 0 8 0 8z',
 'd': 'M0-9l6.3 9L0 9l-6.3-9z',
 'c': 'M0-8.5a3.1 3.1 0 0 1 2.9 4.2A3.1 3.1 0 1 1 1 1.5V4l1.7 3.8h-5.4L-1 4V1.5a3.1 3.1 0 1 1-1.9-5.8A3.1 3.1 0 0 1 0-8.5z',
}
RED = '#d8352a'; INK = '#1b1b1b'

def card(x, y, rot, rank, suit, w=34, h=48, big=True):
    col = RED if suit in 'hd' else INK
    s = f'<g transform="translate({x} {y}) rotate({rot})">'
    s += f'<rect x="{-w/2}" y="{-h/2}" width="{w}" height="{h}" rx="5" fill="#fbfaf6" stroke="rgba(0,0,0,.18)"/>'
    s += f'<text x="{-w/2+4}" y="{-h/2+12}" font-family="Outfit,Arial,sans-serif" font-weight="700" font-size="11" fill="{col}">{rank}</text>'
    if big: s += f'<path d="{SUIT[suit]}" fill="{col}" transform="translate(0 4) scale(1.15)"/>'
    return s + '</g>'

def tile(id, c1, c2, body):
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{c1}"/><stop offset="1" stop-color="{c2}"/></linearGradient>
<clipPath id="c"><rect width="96" height="96" rx="22"/></clipPath>
<filter id="sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="2" stdDeviation="2" flood-opacity=".35"/></filter></defs>
<rect width="96" height="96" rx="22" fill="url(#g)"/>
<rect x="1.5" y="1.5" width="93" height="93" rx="20.5" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1.5"/>
<g clip-path="url(#c)"><g filter="url(#sh)">{body}</g></g></svg>'''
    (OUT / f'{id}.svg').write_text(svg)

GOLD = '#f2c14e'
# Blackjack : As et Roi en éventail, jeton doré
tile('blackjack', '#1d6b47', '#0b2e1f', card(38, 50, -12, 'A', 's') + card(58, 48, 10, 'K', 'h') +
     f'<circle cx="70" cy="72" r="12" fill="{GOLD}"/><circle cx="70" cy="72" r="7.5" fill="none" stroke="#10221a" stroke-width="1.6" stroke-dasharray="3 2.2"/><text x="70" y="75.5" text-anchor="middle" font-family="Outfit,Arial,sans-serif" font-weight="800" font-size="10" fill="#10221a">21</text>')
# Video Poker : écran avec 5 cartes et une barre HOLD
vp = '<rect x="14" y="20" width="68" height="46" rx="7" fill="#0c1730" stroke="#5aaaf2" stroke-width="2"/>'
for i, (r, s) in enumerate([('A', 's'), ('K', 's'), ('Q', 's'), ('J', 's'), ('10', 's')]):
    x = 21 + i * 13.5
    vp += f'<rect x="{x}" y="28" width="11" height="16" rx="2" fill="#fbfaf6"/><path d="{SUIT["s"]}" fill="{INK}" transform="translate({x+5.5} 36.5) scale(.48)"/>'
vp += f'<rect x="21" y="49" width="54" height="8" rx="2" fill="{GOLD}"/><text x="48" y="55.6" text-anchor="middle" font-family="Outfit,Arial,sans-serif" font-weight="800" font-size="7" letter-spacing="1.5" fill="#10221a">HOLD</text>'
vp += '<rect x="30" y="70" width="36" height="8" rx="4" fill="#5aaaf2"/>'
tile('videopoker', '#1f4f8a', '#0b1a33', vp)
# Texas Hold'em : deux cartes cachées et une étoile
star = 'M0-11l3.2 6.6 7.3 1.1-5.3 5.1 1.3 7.2L0 5.6-6.5 9l1.3-7.2-5.3-5.1 7.3-1.1z'
tile('holdem', '#a3262c', '#4a0d12', card(40, 52, -10, 'A', 'c') + card(58, 52, 8, 'A', 'd') + f'<path d="{star}" fill="{GOLD}" transform="translate(48 20) scale(1.05)"/>')
# Ultimate Texas Hold'em : deux cartes et le bouton du croupier
tile('uth', '#5b3aa8', '#1e1240', card(38, 48, -10, 'K', 's') + card(56, 48, 8, 'Q', 'h') +
     '<circle cx="70" cy="72" r="12" fill="#fbfaf6"/><circle cx="70" cy="72" r="12" fill="none" stroke="#10221a" stroke-opacity=".25"/><text x="70" y="76.5" text-anchor="middle" font-family="Outfit,Arial,sans-serif" font-weight="800" font-size="13" fill="#10221a">D</text>')
# Three Card Poker : trois cartes en éventail
tile('threecard', '#127a78', '#06302f', card(30, 54, -18, 'Q', 'h') + card(48, 48, 0, 'K', 'c') + card(66, 54, 18, 'A', 'd'))
# Spanish 21 : carte « 21 » sur des rayons de soleil
rays = ''.join(f'<path d="M48 48 L{48+60*__import__("math").cos(a*0.3927):.1f} {48+60*__import__("math").sin(a*0.3927):.1f} L{48+60*__import__("math").cos((a+.5)*0.3927):.1f} {48+60*__import__("math").sin((a+.5)*0.3927):.1f}z" fill="rgba(255,215,90,.18)"/>' for a in range(0, 16))
sp = rays + '<rect x="30" y="22" width="36" height="52" rx="6" fill="#fbfaf6"/>' + \
     f'<text x="48" y="57" text-anchor="middle" font-family="Outfit,Arial,sans-serif" font-weight="800" font-size="25" fill="{RED}">21</text>' + \
     f'<path d="{SUIT["h"]}" fill="{RED}" transform="translate(37 31) scale(.42)"/><path d="{SUIT["h"]}" fill="{RED}" transform="translate(59 65) scale(.42) rotate(180)"/>'
tile('spanish21', '#d4512b', '#6e1510', sp)
# Mises (roulette et craps) : roue et dé
wheel = '<circle cx="42" cy="44" r="24" fill="#10221a" stroke="#f2c14e" stroke-width="2.5"/>'
import math
for i in range(12):
    a0, a1 = i * math.pi / 6, (i + 1) * math.pi / 6
    col = '#c62f2f' if i % 2 else '#1b1b1b'
    if i == 0: col = '#1d8a4f'
    wheel += f'<path d="M42 44 L{42+20*math.cos(a0):.2f} {44+20*math.sin(a0):.2f} A20 20 0 0 1 {42+20*math.cos(a1):.2f} {44+20*math.sin(a1):.2f}z" fill="{col}"/>'
wheel += '<circle cx="42" cy="44" r="9" fill="#f2c14e"/><circle cx="42" cy="44" r="3" fill="#10221a"/>'
die = '<g transform="translate(66 66) rotate(14)"><rect x="-14" y="-14" width="28" height="28" rx="6" fill="#fbfaf6"/>' + ''.join(f'<circle cx="{x}" cy="{y}" r="2.8" fill="#c62f2f"/>' for x, y in [(-7, -7), (0, 0), (7, 7)]) + '</g>'
tile('bets', '#2c6e5a', '#0d2a22', wheel + die)
print('logos :', sorted(p.name for p in OUT.glob('*.svg')))
