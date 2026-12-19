#!/usr/bin/env python3
"""Calcule la stratégie de base du Spanish 21 (sabot infini de paquets espagnols de 48 cartes).

Règles : le croupier vérifie le blackjack ; le 21 du joueur gagne toujours ; blackjack payé 3 pour 2
et gagne toujours ; abandon tardif ; doubler sur n'importe quel nombre de cartes, après séparation aussi ;
bonus 21 à 5 cartes 3 pour 2, 6 cartes 2 pour 1, 7 cartes et plus 3 pour 1 (pas après un doublement).
Non modélisés (effet très faible) : bonus 6-7-8 / 7-7-7, sauvetage après doublement, re-séparations.
Sortie : src/s21/data.js
"""
import json, pathlib
from functools import lru_cache

P = {v: 1 / 12 for v in range(1, 10)}; P[10] = 3 / 12   # 1 = As ; 12 cartes de valeur 10 sur 48
CARDS = list(range(1, 11))
UPS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 1]

def add(t, soft, c):
    """Ajoute une carte : t = meilleur total, soft = un As compte pour 11."""
    if c == 1:
        if t + 11 <= 21: return t + 11, True
        return t + 1, soft
    t += c
    if t > 21 and soft: t -= 10; soft = False
    return t, soft

def dealer_dist(up, h17):
    res = {k: 0.0 for k in (17, 18, 19, 20, 21, 'bust')}
    def go(t, soft, p, ncards):
        if t > 21: res['bust'] += p; return
        if t > 17 or (t == 17 and not (soft and h17)): res[t] += p; return
        for c in CARDS:
            q = P[c]
            if ncards == 1:  # carte cachée : pas de blackjack (le croupier a vérifié)
                if (up == 10 and c == 1) or (up == 1 and c == 10): continue
                q = P[c] / (1 - P[1 if up == 10 else 10]) if up in (1, 10) else P[c]
            t2, s2 = add(t, soft, c); go(t2, s2, p * q, ncards + 1)
    t0, s0 = add(0, False, up); go(t0, s0, 1.0, 1)
    return res

def solve(h17):
    out = {}
    for up in UPS:
        D = dealer_dist(up, h17)
        def stand(t, n, mult):
            if t > 21: return -mult
            if t == 21:
                if mult == 2: return 2
                return 3 if n >= 7 else 2 if n == 6 else 1.5 if n == 5 else 1
            win = D['bust'] + sum(D[k] for k in (17, 18, 19, 20, 21) if k < t)
            lose = sum(D[k] for k in (17, 18, 19, 20, 21) if k > t)
            return mult * (win - lose)
        @lru_cache(None)
        def E(t, soft, n):
            """Meilleure espérance et action pour un total donné, n cartes (sans séparer ni abandonner)."""
            n = min(n, 7)
            if t > 21: return -1.0, 'S'
            opts = {'S': stand(t, n, 1)}
            if t < 21:
                h = d = 0.0
                for c in CARDS:
                    t2, s2 = add(t, soft, c)
                    h += P[c] * E(t2, s2, n + 1)[0]
                    d += P[c] * stand(t2, n + 1, 2)
                opts['H'] = h; opts['D'] = d
            a = max(opts, key=opts.get)
            return opts[a], a, opts
        def full(t, soft, n):
            r = E(t, soft, n); return r[2] if len(r) > 2 else {'S': r[0]}
        hard, softT, pair = {}, {}, {}
        for t in range(5, 22):
            hard[t] = {}
            for n in (2, 3, 4, 5, 6):
                if n == 2 and t < 5: continue
                o = dict(full(t, False, n))
                if n == 2 and t < 21: o['R'] = -0.5
                hard[t][n] = max(o, key=o.get)
        for t in range(13, 22):
            softT[t] = {}
            for n in (2, 3, 4, 5, 6):
                o = dict(full(t, True, n))
                if n == 2 and t < 21: o['R'] = -0.5
                softT[t][n] = max(o, key=o.get)
        for r in range(1, 11):
            t, s = add(0, False, r); t, s = add(t, s, r)
            o = dict(full(t, s, 2)); o['R'] = -0.5
            sp = 0.0
            for c in CARDS:
                t1, s1 = add(0, False, r); t2, s2 = add(t1, s1, c)
                sp += P[c] * (E(t2, s2, 2)[0])
            o['P'] = 2 * sp
            pair[r] = max(o, key=o.get)
        out[up] = {'hard': hard, 'soft': softT, 'pair': pair}
    return out

def edge(h17):
    """Espérance globale (contrôle) : main de 2 cartes, avec blackjack."""
    tot = 0.0
    for up in UPS:
        pu = P[up]
        D = dealer_dist(up, h17)
        pbj = P[10] if up == 1 else P[1] if up == 10 else 0
        ev = 0.0
        for a in CARDS:
            for b in CARDS:
                p = P[a] * P[b]
                t, s = add(0, False, a); t, s = add(t, s, b)
                if t == 21: ev += p * 1.5; continue
                ev += p * (-1 * pbj + (1 - pbj) * best2(a, b, up, h17))
        tot += pu * ev
    return tot

_cache = {}
def best2(a, b, up, h17):
    key = (h17,)
    if key not in _cache: _cache[key] = solve_ev(h17)
    return _cache[key][(up, min(a, b), max(a, b))]

def solve_ev(h17):
    res = {}
    for up in UPS:
        D = dealer_dist(up, h17)
        def stand(t, n, mult):
            if t > 21: return -mult
            if t == 21: return 2 if mult == 2 else (3 if n >= 7 else 2 if n == 6 else 1.5 if n == 5 else 1)
            return mult * (D['bust'] + sum(D[k] for k in (17, 18, 19, 20, 21) if k < t) - sum(D[k] for k in (17, 18, 19, 20, 21) if k > t))
        @lru_cache(None)
        def E(t, soft, n):
            n = min(n, 7)
            if t > 21: return -1.0
            best = stand(t, n, 1)
            if t < 21:
                h = sum(P[c] * E(*add(t, soft, c), n + 1) for c in CARDS)
                d = sum(P[c] * stand(add(t, soft, c)[0], n + 1, 2) for c in CARDS)
                best = max(best, h, d)
            return best
        for a in CARDS:
            for b in CARDS:
                if a > b: continue
                t, s = add(0, False, a); t, s = add(t, s, b)
                v = max(E(t, s, 2), -0.5)
                if a == b:
                    sp = sum(P[c] * E(*add(*add(0, False, a), c), 2) for c in CARDS)
                    v = max(v, 2 * sp)
                res[(up, a, b)] = v
    return res

if __name__ == '__main__':
    data = {'h17': solve(True), 's17': solve(False)}
    for k in ('h17', 's17'):
        print(k, 'espérance joueur : %.3f %%' % (edge(k == 'h17') * 100))
    js = '// Généré par tools/s21-strategy.py : ne pas modifier à la main.\n// [règle][carte du croupier : 2…10, 1 = As] → hard[total][nb de cartes], soft[total][nb], pair[valeur].\nexport const S21 = ' + json.dumps(data, separators=(',', ':')) + ';\n'
    out = pathlib.Path(__file__).resolve().parent.parent / 'src' / 's21' / 'data.js'
    out.write_text(js); print('écrit', out, len(js), 'octets')
    # aperçu lisible : 2 cartes, H17
    S = data['h17']
    print('dur (2 cartes) H17   ', ' '.join(f'{u:>2}' if u != 1 else ' A' for u in UPS))
    for t in range(8, 21): print(f'{t:>2}                  ', ' '.join(f'{S[u]["hard"][t][2]:>2}' for u in UPS))
    print('souple (2 cartes)')
    for t in range(13, 21): print(f'A{t-11:<2}                 ', ' '.join(f'{S[u]["soft"][t][2]:>2}' for u in UPS))
    print('paires')
    for r in range(1, 11): print(f'{r:>2},{r:<2}               ', ' '.join(f'{S[u]["pair"][r]:>2}' for u in UPS))
    print('dur selon le nb de cartes (12 à 17), H17 ; colonnes = cartes 2 3 4 5 6')
    for t in range(12, 18):
        print(t, '  '.join(f'{("A" if u == 1 else u)}:' + ''.join(S[u]['hard'][t][n] for n in (2, 3, 4, 5, 6)) for u in UPS))
