"""Mode animasi 3D (halus atau low-poly): naskah sama dengan mode karikatur (daily_cartoon.py), suara Kokoro,
gerak mulut dari amplitudo suara, render lewat cartoon3d/render3d.cjs (three.js + Chrome tanpa layar) -> Telegram.

Env: sama dengan daily_cartoon.py. MOCK=1 memakai naskah contoh dan suara tiruan. STYLE3D=smooth|lowpoly (default dari channel.json "visual").
"""
import datetime
import hashlib
import json
import os
import re
import subprocess

import numpy as np

import daily_cartoon as dc

E = dc.engine
ROOT = dc.ROOT
STYLE = {'3d-smooth': 'smooth', '3d-lowpoly': 'lowpoly'}.get(str(dc.CH.get('visual')), os.environ.get('STYLE3D', 'smooth'))
W3, H3, FPS = int(os.environ.get('W3D', 720)), int(os.environ.get('H3D', 1280)), 30
HEX = re.compile(r'^#[0-9a-fA-F]{6}$')


def _hex(v, default):
    if isinstance(v, str) and v.lower() in E.SKIN_TONES:
        r, g, b = E.SKIN_TONES[v.lower()]
        return '#%02x%02x%02x' % (round(r * 255), round(g * 255), round(b * 255))
    return v if isinstance(v, str) and HEX.match(v) else default


def hero_cfg():
    ch = dc.CH.get('character') if isinstance(dc.CH.get('character'), dict) else {}
    hair = str(ch.get('hair', 'spiky')).lower()
    hc = _hex(ch.get('hair_color'), '#3b2a20')
    return {'skin': _hex(ch.get('skin'), '#f1c9a5'), 'shirt': _hex(ch.get('shirt'), '#2fa7a0'), 'pants': _hex(ch.get('pants'), '#33415c'),
            'hair': hair if hair in E.HAIR_STYLES else 'spiky', 'hair_color': hc, 'beard_color': _hex(ch.get('beard_color'), hc),
            'glasses': bool(ch.get('glasses')), 'beard': bool(ch.get('beard'))}


def make_tts():
    from kokoro_onnx import Kokoro
    k = Kokoro(os.path.join(E.MODEL_DIR, 'kokoro-v1.0.onnx'), os.path.join(E.MODEL_DIR, 'voices-v1.0.bin'))

    def tts(txt, v, spd):
        a, _ = k.create(txt, voice=v, speed=spd, lang='en-gb' if v.startswith('b') else 'en-us')
        return np.asarray(a, dtype=np.float32)
    return tts


def build3d(v, out_dir, tts, log=print):
    os.makedirs(out_dir, exist_ok=True)
    name = E.slug(v.get('title', 'video3d'))
    work = os.path.join(out_dir, 'v3d_work_' + name)
    os.makedirs(work, exist_ok=True)
    scenes = [s for s in v.get('scenes', []) if isinstance(s, dict) and str(s.get('say', '')).strip()]
    if not scenes:
        raise ValueError('naskah tidak punya adegan')
    E.prepare(scenes)
    voice, speed = str(v.get('voice') or 'am_puck'), float(v.get('speed') or 1.05)
    log(f'Adegan: {len(scenes)} -> suara ({voice}), gaya 3D: {STYLE}')
    segs, tl = [], []
    for sc in scenes:
        a = E.trim_silence(tts(str(sc['say']).strip(), voice, speed))
        lead, tail = 0.25, 0.35
        a = np.concatenate([np.zeros(int(E.SR * lead)), a, np.zeros(int(E.SR * tail))]).astype(np.float32)
        sc['_dur'] = len(a) / E.SR
        wt = E.word_times(sc['say'], lead, sc['_dur'] - tail)
        groups = [[round(g[0][1], 3), round(g[-1][2], 3), ' '.join(w for w, _, _ in g)] for g in E.word_groups(wt)]
        hop = E.SR // FPS
        n = len(a) // hop + 1
        rms = np.array([np.sqrt(np.mean(a[i * hop:(i + 1) * hop] ** 2)) if i * hop < len(a) else 0 for i in range(n)])
        ref = np.percentile(rms[rms > 0], 90) if np.any(rms > 0) else 1
        env = np.clip(rms / (ref + 1e-9), 0, 1)
        segs.append(a)
        tl.append({'dur': round(sc['_dur'], 3), 'expression': sc['expression'], 'action': sc['action'], 'other': sc['other'],
                   'other_expression': sc['other_expression'], 'fx': sc['fx'], 'prop': sc['prop'], 'sign': str(sc.get('sign') or ''),
                   'caption': str(sc.get('caption') or ''), 'setting': str(sc.get('setting') or ''), 'env': [round(float(x), 3) for x in env], 'groups': groups})
    voice_track = np.concatenate(segs)
    total = len(voice_track) / E.SR
    log(f'Durasi {total:.1f} dtk')

    n = len(voice_track)
    mix = voice_track.copy()
    bgm = E.music(total + 0.5, seed=int(hashlib.md5(name.encode()).hexdigest()[:4], 16))
    mix += np.pad(bgm, (0, max(0, n - len(bgm))))[:n] * 0.6
    c = 0.0
    for sc in scenes:
        try:
            for st, kind in E.sfx_events(sc):
                fx_ = E.sfx(kind)
                i0 = int((c + st) * E.SR)
                if i0 < n:
                    mix[i0:i0 + len(fx_)] += fx_[:n - i0]
        except Exception as e:  # efek suara hanya pemanis
            log('sfx dilewati:', dc.err(e))
        c += sc['_dur']
    mix = np.clip(mix / max(1.0, np.max(np.abs(mix)) / 0.95), -1, 1)
    import soundfile as sf
    wav = os.path.join(work, 'audio.wav')
    sf.write(wav, mix, E.SR)

    tlp = os.path.join(work, 'timeline.json')
    json.dump({'brand': dc.BRAND, 'cfg': hero_cfg(), 'scenes': tl}, open(tlp, 'w'), ensure_ascii=False)
    out = os.path.join(out_dir, name + '.mp4')
    cmd = ['node', os.path.join(ROOT, 'cartoon3d', 'render3d.cjs'), tlp, out, wav, STYLE, str(W3), str(H3), str(FPS)]
    log('Render 3D:', ' '.join(cmd[2:3]), f'{W3}x{H3}@{FPS}')
    r = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, timeout=60 * 90)
    for ln in (r.stdout or '').splitlines()[-4:]:
        log(ln)
    if r.returncode != 0 or not os.path.exists(out):
        raise RuntimeError('render 3D gagal: ' + dc.scrub((r.stderr or r.stdout or '')[-400:]))
    return out


def main():
    cid = dc.chat_id()
    os.makedirs(dc.OUT, exist_ok=True)
    os.makedirs(dc.CONF_DIR, exist_ok=True)
    today = (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=7)).strftime('%Y-%m-%d')
    if dc.MOCK:
        vids = [json.load(open(os.path.join(ROOT, 'cartoon', 'sample.json'), encoding='utf-8'))]
        tts = dc.fake_tts
    else:
        vids = dc.ask_gemini(dc.N, dc.done_titles())
        tts = dc.pick_tts() or make_tts()
    for i, v in enumerate(vids, 1):
        v['voice'] = dc.VOICE
        dc.log(f'--- Video 3D {i}/{len(vids)}: {v["title"]}')
        path = build3d(v, dc.OUT, tts, log=dc.log)
        yt = dc.yt_status(path, v, i)
        cap = f"🎬 {dc.BRAND} {i}/{len(vids)}\n" + (yt + "\n" if yt else "") + f"\n{v['title']}\n\n{v.get('description', '')}\n{v.get('hashtags', '')}"
        dc.tg_video(cid, path, cap)
        if not dc.MOCK:
            clean = {k: val for k, val in v.items() if not k.startswith('_')}
            clean['scenes'] = [{k: val for k, val in s.items() if not k.startswith('_')} for s in v['scenes']]
            json.dump(clean, open(os.path.join(dc.CONF_DIR, f'{today}_c{i}.json'), 'w'), indent=1, ensure_ascii=False)
            with open(dc.DONE, 'a', encoding='utf-8') as f:
                f.write(v['title'].strip() + '\n')


if __name__ == '__main__':
    try:
        main()
    except Exception as e:
        dc.log('FAILED:', dc.err(e))
        dc.tg_text(dc.chat_id(), f'❌ {dc.BRAND} gagal: {dc.err(e)}')
        raise
