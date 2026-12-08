#!/bin/sh
# Gera a trilha e normaliza em dois passos (loudnorm linear, I=-14, TP=-1,5).
set -e
cd "$(dirname "$0")"
RAW=${TMPDIR:-/tmp}/majuchef_music_raw.wav
python3 music.py "$RAW"
MI=$(ffmpeg -hide_banner -i "$RAW" -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p' |
  python3 -c "import json,sys;d=json.load(sys.stdin);print(f\"measured_I={d['input_i']}:measured_TP={d['input_tp']}:measured_LRA={d['input_lra']}:measured_thresh={d['input_thresh']}:offset={d['target_offset']}\")")
ffmpeg -loglevel error -y -i "$RAW" -af "loudnorm=I=-14:TP=-1.5:LRA=11:$MI:linear=true,aresample=44100" -c:a aac -b:a 192k assets/music.m4a
ffmpeg -hide_banner -i assets/music.m4a -af ebur128=peak=true -f null - 2>&1 | grep -E "^ +(I|Peak):"
