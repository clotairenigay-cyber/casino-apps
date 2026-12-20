#!/usr/bin/env bash
# Appelé par le workflow Android après « npx cap add android » :
# remplace les icônes Capacitor par celles de Beat the Casino, ajoute l'icône de notification,
# et retire la permission « alarme exacte » (inutile ici, et soumise à une règle spéciale de Google Play).
set -euo pipefail
RES=android/app/src/main/res
SRC=icons/icon-512.png
sizes=(mdpi:48:108 hdpi:72:162 xhdpi:96:216 xxhdpi:144:324 xxxhdpi:192:432)
for e in "${sizes[@]}"; do
  IFS=: read -r d l f <<<"$e"
  convert "$SRC" -resize "${l}x${l}" "$RES/mipmap-$d/ic_launcher.png"
  convert "$SRC" -resize "${l}x${l}" \( +clone -alpha extract -fill black -colorize 100 -fill white -draw "circle $((l/2)),$((l/2)) $((l/2)),0" \) -alpha off -compose CopyOpacity -composite "$RES/mipmap-$d/ic_launcher_round.png"
  # icône adaptative : l'icône entière en pleine page (le masque Android en rogne les bords)
  convert -size "${f}x${f}" xc:'#0b2e1f' \( "$SRC" -resize "${f}x${f}" \) -gravity center -composite "$RES/mipmap-$d/ic_launcher_foreground.png"
done
sed -i 's/#FFFFFF/#0b2e1f/' "$RES/values/ic_launcher_background.xml"
mkdir -p "$RES/drawable"
cp store/android/ic_stat_icon.xml "$RES/drawable/ic_stat_icon.xml"
M=android/app/src/main/AndroidManifest.xml
python3 - "$M" <<'PY'
import sys
p = sys.argv[1]; s = open(p).read()
if 'xmlns:tools' not in s:
    s = s.replace('<manifest ', '<manifest xmlns:tools="http://schemas.android.com/tools" ', 1)
if 'SCHEDULE_EXACT_ALARM' not in s:
    s = s.replace('</manifest>', '    <uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" tools:node="remove" />\n</manifest>')
open(p, 'w').write(s)
PY
echo "Icônes et manifeste Android prêts."
