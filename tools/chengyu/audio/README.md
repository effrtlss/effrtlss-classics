# Chengyu recordings

`plan.json` lists every chengyu (`items`: characters, pinyin and `say`, the text the voice was given), the 25 recordings of about 30 each (`batches`), and `redo`, the chengyu that were recorded again on their own.

How a recording was made:

1. Send the batch to ElevenLabs text to speech, voice Jenny (`VwnQHodRyUyS7HFKSDK7`), model `eleven_multilingual_v2`, as each `say` followed by `。<break time="1.0s" />`.
2. Transcribe the result (free) and note the start time of each chengyu's first character.
3. In a scratch folder: `get.sh BATCH DOWNLOAD_URL "start1,start2,..."`. It downloads the recording and `split.py` cuts it into one mp3 per chengyu (trimmed, evened to -18 LUFS, mono 48 kbps). It prints any clip whose length looks wrong; redo those singly.
4. Copy the clips into `chengyu/audio/`, named by their characters.

For one chengyu, run `split.py -1 RAW.mp3 OUTDIR "0" "<characters>"`.

Needs ffmpeg and numpy.
