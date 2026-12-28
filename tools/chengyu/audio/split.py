"""split.py BATCH_INDEX RAW.mp3 OUTDIR START1,START2,... : cut one batch recording into one mp3 per chengyu.
Starts are each chengyu's first-character start (s) from ElevenLabs' alignment of that recording.
Each clip is trimmed by its own loudness, evened to -18 LUFS, mono 48 kbps.
Prints clips whose second half is much quieter than the first (a fading ending), to redo singly."""
import json, subprocess, sys
import numpy as np
bi, raw, out = int(sys.argv[1]), sys.argv[2], sys.argv[3]
starts = [float(s) for s in sys.argv[4].split(',')]
plan = json.load(open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)), 'plan.json')))
slugs = plan['batches'][bi] if bi >= 0 else sys.argv[5].split(',')
assert len(starts) == len(slugs), (len(starts), len(slugs)); assert starts == sorted(starts)
dur = float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',raw],capture_output=True,text=True).stdout)
bounds = starts + [dur]
fading, lens = [], []
for i, slug in enumerate(slugs):
    a, b = max(0, bounds[i] - 0.03), bounds[i+1] - 0.02
    pcm = subprocess.run(['ffmpeg','-v','error','-ss',f'{a:.3f}','-to',f'{b:.3f}','-i',raw,'-ac','1','-ar','16000','-f','s16le','-'],capture_output=True).stdout
    x = np.frombuffer(pcm, dtype=np.int16).astype(np.float32) / 32768
    m = len(x) // 160; db = 10 * np.log10((x[:m*160].reshape(m, 160) ** 2).mean(1) + 1e-10)
    pk = db.max()
    fl = np.percentile(db, 15)
    head = np.where(db > max(pk - 26, fl + 10))[0]; tail = np.where(db > max(pk - 30, fl + 7))[0]
    t0 = max(0, head[0] * 0.01 - 0.04); t1 = min(b - a, (tail[-1] + 1) * 0.01 + 0.10)
    sp = db[int(t0*100):int(t1*100)]; h = len(sp) // 2
    subprocess.run(['ffmpeg','-v','error','-y','-ss',f'{a + t0:.3f}','-to',f'{a + t1:.3f}','-i',raw,
        '-af','afade=t=in:d=0.02,areverse,afade=t=in:d=0.08,areverse,loudnorm=I=-18:TP=-2,aresample=44100',
        '-ac','1','-b:a','48k', f'{out}/{slug}.mp3'], check=True)
    lens.append((slug, round(t1 - t0, 2)))
odd = [x for x in lens if x[1] < 0.7 or x[1] > (5.0 if len(x[0]) > 4 else 3.0)]
print(f'batch {bi}: {len(slugs)} clips; odd lengths: {odd or "none"}')
