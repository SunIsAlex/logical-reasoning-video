#!/usr/bin/env python3
'''Phase 1 pipeline: narration.txt -> TTS -> locked timeline -> stems -> audio.wav

  python3 scripts/build_audio.py             full build (TTS cached per beat)
  python3 scripts/build_audio.py --dry-run   validate narration.txt only
  python3 scripts/build_audio.py --no-mix    stop after timeline, voice and bgm

Writes beats.json, beats_data.js (window.__BEATS_DATA__), build/voice.wav,
build/bgm.wav and audio.wav.
'''
import argparse
import asyncio
import hashlib
import json
import subprocess
import sys
import unicodedata
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
BUILD = ROOT / 'build'
CACHE = BUILD / 'tts_cache'
SR = 48000
VOICE, RATE, PITCH = 'zh-CN-YunyangNeural', '-2%', '-2Hz'
LEAD_IN, GAP, OUTRO = 0.6, 0.45, 1.2
VOICE_EQ = ('highpass=f=80,equalizer=f=220:t=q:w=1.2:g=1.5,'
            'equalizer=f=3200:t=q:w=1.5:g=-1.4')
VOICE_PEAK = 0.72  # leaves headroom so voice + SFX never hits the mixer's clip point
MAX_ZH = 24
SFX_TYPES = {'whoosh', 'pop', 'chime', 'tick', 'shatter', 'sub_drop', 'pencil_scratch'}

ACTS = {
    1: '为什么聪明人也会翻车',
    2: '看清已知量',
    3: '像 Agent 一样步步落地',
    4: '在思考中实时发现错误',
    5: '三道闸门',
}

# Numbers the scene should draw. check_data() recomputes the derived ones.
DATA = {
    'bayes_dots': {'population': 1000, 'prevalence': 0.001, 'sensitivity': 0.99,
                   'specificity': 0.99, 'truePositives': 0.99,
                   'falsePositives': 9.99, 'posterior': 0.0902},
    'thunder_think': {'branching': 3, 'depth': 8, 'leaves': 6561},
    'nasa_mco': {'lbfToNewton': 4.44822, 'spacecraftCostUsd': 125000000},
    'price_backsub': {'values': [100, 120, 96], 'netChange': -0.04},
    'simpson': {'note': '示意数据 (illustrative)',
                'old': {'returning': {'n': 800, 'conv': 160}, 'new': {'n': 200, 'conv': 10}},
                'variant': {'returning': {'n': 200, 'conv': 44}, 'new': {'n': 800, 'conv': 48}}},
}


def run(cmd):
    return subprocess.run([str(c) for c in cmd], check=True, capture_output=True, text=True)


def probe_duration(path):
    out = run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration',
               '-of', 'default=nw=1:nk=1', path]).stdout
    return float(out.strip())


def zh_width(text):
    '''Width in CJK cells: wide glyphs count 1, Latin and digits count 0.5.'''
    return sum(1.0 if unicodedata.east_asian_width(c) in 'WFA' else 0.5 for c in text)


# ------------------------------------------------------------------ script
def parse_narration(path):
    beats = []
    for no, line in enumerate(path.read_text(encoding='utf-8').splitlines(), 1):
        line = line.strip()
        if not line or line.startswith('//'):
            continue
        if line.startswith('# '):
            bid, act, theme, title = [p.strip() for p in line[2:].split('|')]
            beats.append({'id': bid, 'act': int(act), 'theme': theme, 'title': title,
                          'segs': [], 'sfx': [], 'cues': []})
        elif line.startswith('sfx:'):
            for item in line[4:].split(';'):
                kind, phrase, gain = item.strip().split('@')
                beats[-1]['sfx'].append((kind, phrase, float(gain)))
        elif line.startswith('cue:'):
            for item in line[4:].split(';'):
                name, phrase = item.strip().split('@')
                beats[-1]['cues'].append((name, phrase))
        else:
            parts = [p.strip() for p in line.split('|')]
            if len(parts) != 3:
                sys.exit(f'narration.txt:{no}: expected 3 columns, got {len(parts)}')
            beats[-1]['segs'].append(tuple(parts))
    for b in beats:
        b['speech'] = ''.join(s[0] for s in b['segs'])
    return beats


def validate(beats):
    errs = []
    if len({b['id'] for b in beats}) != len(beats):
        errs.append('duplicate beat ids')
    for b in beats:
        if not 2 <= len(b['segs']) <= 4:
            errs.append(f"{b['id']}: {len(b['segs'])} subtitle segments")
        for _, zh, en in b['segs']:
            if zh_width(zh) > MAX_ZH:
                errs.append(f"{b['id']}: subtitle {zh_width(zh)} cells: {zh}")
            if len(en) > 56:
                errs.append(f"{b['id']}: English {len(en)} chars: {en}")
        for kind, phrase, _ in b['sfx']:
            if kind not in SFX_TYPES:
                errs.append(f"{b['id']}: unknown sfx {kind}")
            if phrase not in b['speech']:
                errs.append(f"{b['id']}: sfx anchor missing: {phrase}")
        for name, phrase in b['cues']:
            if phrase not in b['speech']:
                errs.append(f"{b['id']}: cue anchor missing: {name}@{phrase}")
    if errs:
        sys.exit('Script errors:' + ''.join(chr(10) + '  ' + e for e in errs))


def check_data():
    d = DATA['bayes_dots']
    tp = d['population'] * d['prevalence'] * d['sensitivity']
    fp = d['population'] * (1 - d['prevalence']) * (1 - d['specificity'])
    assert abs(tp - d['truePositives']) < 1e-6 and abs(fp - d['falsePositives']) < 1e-6
    assert abs(tp / (tp + fp) - d['posterior']) < 1e-4
    assert DATA['thunder_think']['leaves'] == 3 ** 8
    assert round(100 * 1.2 * 0.8, 6) == 96
    s = DATA['simpson']
    rate = lambda c: c['conv'] / c['n']
    total = lambda v: sum(c['conv'] for c in v.values()) / sum(c['n'] for c in v.values())
    assert all(rate(s['variant'][k]) > rate(s['old'][k]) for k in ('returning', 'new'))
    assert total(s['variant']) < total(s['old'])


# --------------------------------------------------------------------- tts
async def synth_beat(beat, sem):
    import edge_tts
    key = hashlib.sha1('|'.join([VOICE, RATE, PITCH, beat['speech']]).encode()).hexdigest()[:12]
    mp3 = CACHE / f"{beat['id']}_{key}.mp3"
    meta = mp3.with_suffix('.json')
    beat['mp3'], beat['meta'] = mp3, meta
    if mp3.exists() and meta.exists() and mp3.stat().st_size > 1000:
        return
    async with sem:
        for attempt in range(5):
            try:
                audio, words = bytearray(), []
                com = edge_tts.Communicate(beat['speech'], VOICE, rate=RATE, pitch=PITCH,
                                           boundary='WordBoundary')
                async for ch in com.stream():
                    if ch['type'] == 'audio':
                        audio += ch['data']
                    elif ch['type'] == 'WordBoundary':
                        words.append({'t': ch['offset'] / 1e7, 'd': ch['duration'] / 1e7,
                                      'w': ch['text']})
                if len(audio) < 1000:
                    raise RuntimeError('empty audio')
                mp3.write_bytes(audio)
                meta.write_text(json.dumps(words, ensure_ascii=False), encoding='utf-8')
                print(f"  synthesized {beat['id']}")
                return
            except Exception as exc:
                if attempt == 4:
                    raise
                print(f"  retry {beat['id']}: {exc}")
                await asyncio.sleep(1.5 * 2 ** attempt)


async def synth_all(beats):
    sem = asyncio.Semaphore(4)
    await asyncio.gather(*(synth_beat(b, sem) for b in beats))


def read_wav(path):
    with wave.open(str(path), 'rb') as wf:
        assert wf.getframerate() == SR and wf.getsampwidth() == 2
        ch = wf.getnchannels()
        pcm = np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16)
    return pcm.reshape(-1, ch).astype(np.float64) / 32768.0


def write_wav(path, x):
    x = x[:, None] if x.ndim == 1 else x
    with wave.open(str(path), 'wb') as wf:
        wf.setnchannels(x.shape[1])
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes((np.clip(x, -0.999, 0.999) * 32767).astype(np.int16).tobytes())


def trim_clip(beat):
    '''Strip the TTS head/tail silence so GAP is the pause actually heard.'''
    raw = beat['mp3'].with_suffix('.raw.wav')
    run(['ffmpeg', '-y', '-v', 'error', '-i', beat['mp3'], '-ar', SR, '-ac', 1,
         '-c:a', 'pcm_s16le', raw])
    x = read_wav(raw)[:, 0]
    raw.unlink()
    win = int(0.01 * SR)
    frames = x[: len(x) // win * win].reshape(-1, win)
    db = 20 * np.log10(np.sqrt((frames ** 2).mean(axis=1)) + 1e-9)
    loud = np.flatnonzero(db > db.max() - 42)
    a = max(0, int(loud[0] * win - 0.03 * SR))
    b = min(len(x), int((loud[-1] + 1) * win + 0.08 * SR))
    clip = x[a:b].copy()
    fade = int(0.008 * SR)
    clip[:fade] *= np.linspace(0, 1, fade)
    clip[-fade:] *= np.linspace(1, 0, fade)
    beat['wav'] = beat['mp3'].with_suffix('.trim.wav')
    write_wav(beat['wav'], clip)
    beat['trim'] = a / SR
    beat['dur'] = probe_duration(beat['wav'])


# ---------------------------------------------------------------- timeline
def char_times(beat):
    '''Time of every character in the speech, relative to the trimmed clip.

    Word boundaries give known points; characters in between are interpolated,
    which degrades to plain proportional mapping if no boundaries came back.
    '''
    speech, dur = beat['speech'], beat['dur']
    xs, ys, pos = [], [], 0
    hits = words = 0
    for w in json.loads(beat['meta'].read_text(encoding='utf-8')):
        words += 1
        i = speech.find(w['w'], pos)
        if i < 0:
            continue
        hits += 1
        pos = i + len(w['w'])
        t0 = w['t'] - beat['trim']
        xs += [i, pos - 0.01]
        ys += [t0, t0 + w['d']]
    beat['coverage'] = f'{hits}/{words}'
    if not xs or xs[0] > 0:
        xs, ys = [0] + xs, [0.0] + ys
    xs.append(len(speech))
    ys.append(dur)
    ys = np.maximum.accumulate(np.clip(ys, 0.0, dur))
    return np.interp(np.arange(len(speech) + 1), xs, ys)


def build_timeline(beats):
    t, out = LEAD_IN, []
    for idx, b in enumerate(beats):
        ct = char_times(b)
        at = lambda phrase: round(t + float(ct[b['speech'].index(phrase)]), 3)
        start, end = round(t, 3), round(t + b['dur'], 3)
        edges, pos = [start], 0
        for say, _, _ in b['segs'][:-1]:
            pos += len(say)
            edges.append(round(t + float(ct[pos]), 3))
        edges.append(end)
        subs = [{'start': edges[i], 'end': edges[i + 1], 'zh': zh, 'en': en}
                for i, (_, zh, en) in enumerate(b['segs'])]
        sfx = sorted(({'time': at(p), 'type': k, 'gain': g} for k, p, g in b['sfx']),
                     key=lambda s: s['time'])
        item = {'id': b['id'], 'index': idx, 'act': b['act'], 'actTitle': ACTS[b['act']],
                'title': b['title'], 'theme': b['theme'], 'start': start, 'end': end,
                'duration': round(b['dur'], 3), 'speech': b['speech'], 'subtitles': subs,
                'sfx': sfx, 'cues': {n: at(p) for n, p in b['cues']}}
        if b['id'] in DATA:
            item['data'] = DATA[b['id']]
        out.append(item)
        t += b['dur'] + GAP
    # Snap up to a whole 30 fps frame so audio and video end together.
    total = int(np.ceil((t - GAP + OUTRO) * 30 - 1e-6)) / 30
    acts = []
    for n, title in ACTS.items():
        inside = [b for b in out if b['act'] == n]
        acts.append({'act': n, 'title': title, 'start': inside[0]['start'],
                     'end': inside[-1]['end']})
    return {'title': '如何高效、准确地进行逻辑推导', 'width': 1920, 'height': 1080, 'fps': 30,
            'duration': round(total, 4), 'voice': VOICE, 'acts': acts, 'beats': out}


def check_timeline(tl):
    prev = 0.0
    for b in tl['beats']:
        assert b['start'] >= prev, f"{b['id']} overlaps the previous beat"
        cur = b['start']
        for s in b['subtitles']:
            assert s['start'] == cur and s['end'] - s['start'] > 0.6, (b['id'], s)
            cur = s['end']
        assert cur == b['end']
        for x in [s['time'] for s in b['sfx']] + list(b['cues'].values()):
            assert b['start'] <= x <= b['end'], (b['id'], x)
        prev = b['end']
    assert prev < tl['duration']


# ------------------------------------------------------------------- stems
def build_voice(beats, tl):
    n = int(round(tl['duration'] * SR))
    mono = np.zeros(n)
    for b, item in zip(beats, tl['beats']):
        clip = read_wav(b['wav'])[:, 0]
        i = int(round(item['start'] * SR))
        mono[i:i + len(clip)] += clip
    raw, eq = BUILD / 'voice_raw.wav', BUILD / 'voice_eq.wav'
    write_wav(raw, mono * 0.8)  # EQ can boost, so leave room before it
    run(['ffmpeg', '-y', '-v', 'error', '-i', raw, '-af', VOICE_EQ, '-ar', SR, '-ac', 1,
         '-c:a', 'pcm_s16le', eq])
    x = read_wav(eq)[:n, 0]
    x = np.pad(x, (0, n - len(x)))
    x *= VOICE_PEAK / np.abs(x).max()
    write_wav(BUILD / 'voice.wav', np.stack([x, x], axis=1))
    raw.unlink()
    eq.unlink()


def build_bgm(duration):
    '''Warm D-major pad: four slow voicings, detuned partials, long crossfades.'''
    n = int(round(duration * SR))
    hold, fade = 10.0, 4.0
    chords = [[38, 45, 54, 57, 64], [35, 42, 54, 57, 62],   # Dadd9, Bm7
              [31, 43, 54, 59, 62], [33, 45, 52, 59, 62]]   # Gmaj7, Asus
    left, right = np.zeros(n), np.zeros(n)
    k, t0 = 0, 0.0
    while t0 < duration:
        i, j = int(t0 * SR), min(n, int((t0 + hold + fade) * SR))
        t = np.arange(j - i) / SR
        env = np.clip(t / fade, 0, 1) * np.clip((hold + fade - t) / fade, 0, 1)
        env = np.sin(env * np.pi / 2)
        for v, midi in enumerate(chords[k % 4]):
            f = 440.0 * 2 ** ((midi - 69) / 12)
            amp = 0.30 / (1 + 0.45 * v)
            lfo = 1 + 0.12 * np.sin(2 * np.pi * (0.07 + 0.013 * v) * (t + t0) + v)
            for buf, cents in ((left, -4), (right, 4)):
                ph = 2 * np.pi * f * 2 ** (cents / 1200) * t + v * 0.9
                tone = np.sin(ph) + 0.28 * np.sin(2 * ph) + 0.09 * np.sin(3 * ph)
                buf[i:j] += tone * env * lfo * amp
        t0 += hold
        k += 1
    x = np.stack([left, right], axis=1)
    raw = BUILD / 'bgm_raw.wav'
    write_wav(raw, x * 0.6 / np.abs(x).max())
    af = (f'highpass=f=50,lowpass=f=1400,afade=t=in:st=0:d=1.5,'
          f'afade=t=out:st={duration - 2.5:.3f}:d=2.5')
    run(['ffmpeg', '-y', '-v', 'error', '-i', raw, '-af', af, '-ar', SR, '-ac', 2,
         '-c:a', 'pcm_s16le', BUILD / 'bgm.wav'])
    raw.unlink()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--dry-run', action='store_true')
    ap.add_argument('--no-mix', action='store_true')
    args = ap.parse_args()

    beats = parse_narration(ROOT / 'scripts' / 'narration.txt')
    validate(beats)
    check_data()
    print(f'{len(beats)} beats, script OK')
    if args.dry_run:
        return

    CACHE.mkdir(parents=True, exist_ok=True)
    asyncio.run(synth_all(beats))
    for b in beats:
        trim_clip(b)
    tl = build_timeline(beats)
    check_timeline(tl)
    for b in beats:
        print(f"  {b['id']:<17}{b['dur']:6.2f}s  words {b['coverage']}")
    print(f"total {tl['duration']}s")

    body = json.dumps(tl, ensure_ascii=False, indent=2)
    (ROOT / 'beats.json').write_text(body, encoding='utf-8')
    (ROOT / 'beats_data.js').write_text(f'window.__BEATS_DATA__ = {body};', encoding='utf-8')
    build_voice(beats, tl)
    build_bgm(tl['duration'])
    if args.no_mix:
        return
    subprocess.run([sys.executable, str(ROOT / 'scripts' / 'mix_audio.py'),
                    '--beats', str(ROOT / 'beats.json'), '--voice', str(BUILD / 'voice.wav'),
                    '--bgm', str(BUILD / 'bgm.wav'), '--bgm-gain', '0.16',
                    '--output', str(ROOT / 'audio.wav')], check=True)


if __name__ == '__main__':
    main()
