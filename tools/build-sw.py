#!/usr/bin/env python3
"""Régénère la liste des fichiers mis en cache par sw.js et monte la version du cache.
Lancer depuis la racine du dépôt : python3 tools/build-sw.py"""
import os, re
skip = {'sw.js', 'CLAUDE.md', 'ROADMAP.md', 'package.json', 'package-lock.json', 'capacitor.config.json'}
# Dossiers de travail : jamais en ligne ni dans le cache hors ligne
SKIPDIRS = {'tools', 'tests', 'store', 'out', 'www', 'android', 'ios', 'node_modules', 'vendor'}
files = []
for d, dirs, fs in os.walk('.'):
    dirs[:] = [x for x in dirs if not x.startswith('.') and not (d == '.' and x in SKIPDIRS)]
    for f in fs:
        p = os.path.relpath(os.path.join(d, f), '.')
        if f not in skip and not f.startswith('.'):
            files.append(p)
files.sort()
s = open('sw.js').read()
v = int(re.search(r"btc-v(\d+)", s).group(1)) + 1
s = re.sub(r"btc-v\d+", f"btc-v{v}", s)
s = re.sub(r"const FILES=\[.*?\];", "const FILES=['./'," + ",".join(f"'{f}'" for f in files) + "];", s, flags=re.S)
open('sw.js', 'w').write(s)
print(f"sw.js : cache btc-v{v}, {len(files)} fichiers")
