# Vídeo do MajuChef (9:16, 30 fps, 41 s)

Feito com HyperFrames. Nada aqui é usado pelo app.

- `src/` são as cenas (`s1`–`s9`) e as peças compartilhadas (`lib.mjs`). `build-text.mjs` gera as frases `t1`–`t9`.
- `node build.mjs` gera `compositions/`.
- `./norm.sh` gera a trilha (`music.py`) e normaliza para −14 LUFS em `assets/music.m4a`.
- Para renderizar, use o launcher do HyperFrames: `node <hyperframes>/skills/hyperframes/scripts/plugin-cli.mjs render -q looks -o renders/majuchef.mp4`.
- Depois comprima: `ffmpeg -i renders/majuchef.mp4 -c:v libx264 -preset slow -crf 22 -c:a copy -movflags +faststart majuchef-video.mp4`.
- `python3 medir.py majuchef-video.mp4` mede a fluidez. Nenhum quadro pode mudar mais de 3× do que os vizinhos.
