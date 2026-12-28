#!/bin/bash
# get.sh BATCH URL STARTS : download one batch recording into ./raw and cut it into ./clips at the alignment starts
# Run it from a scratch folder outside the repository; copy the finished clips to chengyu/audio/.
set -e
here="$(cd "$(dirname "$0")" && pwd)"
b=$(printf "%02d" $1)
mkdir -p raw clips
[ -s raw/b$b.mp3 ] || curl -sS -o raw/b$b.mp3 -w "dl %{http_code} %{size_download}\n" "$2"
python3 -I "$here/split.py" $1 raw/b$b.mp3 clips "$3"
