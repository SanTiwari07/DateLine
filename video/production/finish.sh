#!/usr/bin/env bash
# Two-pass loudness and final mux. Usage: finish.sh <workdir> <out.mp4>
set -euo pipefail
W="$1"; T="I=-15:TP=-1.5:LRA=9"
m=$(ffmpeg -hide_banner -nostats -i "$W/mix.wav" -af "loudnorm=$T:print_format=json" -f null - 2>&1 | tr -d ' "\r\t,')
g(){ echo "$m" | sed -n "s/^$1://p"; }
ffmpeg -v error -y -i "$W/picture.mp4" -i "$W/mix.wav" -map 0:v -map 1:a -c:v copy -af "loudnorm=$T:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true,aresample=48000" -c:a aac -b:a 256k -movflags +faststart -shortest "$2"
