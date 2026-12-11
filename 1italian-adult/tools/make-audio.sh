#!/bin/bash
# Озвучка всех фраз курса голосом macOS в mp3 (нужны say и ffmpeg: brew install ffmpeg).
# Запуск из папки платформы: tools/make-audio.sh [Голос]
# Пишет au/*.mp3 и app/audio.js (window.AUDIO['фраза'] = 'имя файла').
set -euo pipefail
cd "$(dirname "$0")/.."
BCP=$(node -e "global.window=global;require('./app/lang.js');console.log(CFG.bcp)")
VOICE=${1:-$(say -v '?' | awk -v l="${BCP/-/_}" '$0 ~ l {print $1; exit}')}
[ -n "$VOICE" ] || { echo "Нет голоса для $BCP: Системные настройки → Универсальный доступ → Устный контент"; exit 1; }
echo "Голос: $VOICE"
mkdir -p au
node -e "
global.window=global; const fs=require('fs');
require('./app/lang.js'); fs.readdirSync('app/content').forEach(f=>require('./app/content/'+f));
const set=new Set(); const add=s=>{ if(typeof s==='string' && s.trim()) set.add(s.replace(/\[([^|\]]+)\|[^\]]+\]/g,'\$1').trim()); };
const walk=o=>{ if(!o||typeof o!=='object') return; for(const [k,v] of Object.entries(o)){ if(['w','say','t','ex'].includes(k)&&typeof v==='string') add(v); else if(k==='ex'&&v&&v.w) add(v.w); else walk(v);} };
Object.values(CONTENT).forEach(L=>{ (L.cards||[]).forEach(c=>{add(c.w); if(c.ex) add(c.ex.w||c.ex.t);}); (L.dialog||[]).forEach(d=>add(d.t)); (L.tasks||[]).forEach(t=>{add(t.say); add(t.w);}); });
fs.writeFileSync('/tmp/phrases.txt',[...set].join('\n'));
"
: > /tmp/audio_map.txt; n=0
while IFS= read -r p; do
  n=$((n+1)); f=$(printf 'p%04d' $n)
  say -v "$VOICE" -r 160 -o "/tmp/$f.aiff" -- "$p"
  ffmpeg -loglevel error -y -i "/tmp/$f.aiff" -ac 1 -ar 24000 -b:a 48k "au/$f.mp3"; rm "/tmp/$f.aiff"
  printf '%s\t%s\n' "$p" "$f" >> /tmp/audio_map.txt
done < /tmp/phrases.txt
node -e "
const m={}; require('fs').readFileSync('/tmp/audio_map.txt','utf8').split('\n').filter(Boolean).forEach(l=>{const [p,f]=l.split('\t'); m[p]=f;});
require('fs').writeFileSync('app/audio.js','/* Создано tools/make-audio.sh. */\nwindow.AUDIO = '+JSON.stringify(m,null,0)+';\n');
"
echo "Готово: $n фраз в au/. Обновите VERSION в sw.js, чтобы телефоны подтянули звук."
