#!/usr/bin/env python3
"""À lancer après chaque changement, depuis la racine du dépôt : python3 tools/build-sw.py
1. fabrique les traductions par langue ; 2. liste dans index.html les modules à charger d'avance ;
3. régénère la liste des fichiers mis en cache par sw.js et monte la version du cache."""
import os, re, subprocess
subprocess.run(['node', 'tools/build-i18n.mjs'], check=True)

# Modules chargés au démarrage : annoncés d'un coup au navigateur, au lieu d'être découverts un par un
seen = []
def walk(p):
    if p in seen: return
    seen.append(p)
    for m in re.findall(r"^\s*(?:import|export)\b[^;'\"]*?from '(\.[^']+)'|^\s*import '(\.[^']+)'", open(p).read(), re.M):
        walk(os.path.normpath(os.path.join(os.path.dirname(p), m[0] or m[1])))
walk('src/main.js')
h = open('index.html').read()
links = '\n'.join(f'<link rel="modulepreload" href="{p}">' for p in seen)
h = re.sub(r'<!-- modules -->.*?<!-- /modules -->', '<!-- modules -->\n' + links + '\n<!-- /modules -->', h, flags=re.S)
open('index.html', 'w').write(h)

# Seulement ce qui est dans git et utile à l'appli : un fichier absent du site ferait échouer tout le mode hors ligne
KEEP = ('src/', 'styles/', 'fonts/', 'logos/', 'icons/')
ROOT = {'index.html', 'privacy.html', 'icon.svg', 'manifest.webmanifest'}
git = subprocess.run(['git', 'ls-files', '-co', '--exclude-standard'], capture_output=True, text=True, check=True).stdout.split('\n')
files = sorted({f for f in git if f and os.path.exists(f) and (f in ROOT or f.startswith(KEEP)) and not re.match(r'src/i18n/[^/]+$', f)})
s = open('sw.js').read()
v = int(re.search(r"btc-v(\d+)", s).group(1)) + 1
s = re.sub(r"btc-v\d+", f"btc-v{v}", s)
s = re.sub(r"const FILES=\[.*?\];", "const FILES=['./'," + ",".join(f"'{f}'" for f in files) + "];", s, flags=re.S)
open('sw.js', 'w').write(s)
print(f"sw.js : cache btc-v{v}, {len(files)} fichiers ; {len(seen)} modules annoncés")
