"""Mode karikatur (gaya kepala besar): Gemini menulis naskah sesuai niche -> cartoon/engine.py merender -> Telegram.

Env: GEMINI_API_KEY, TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID, VIDEOS (default dari channel.json),
CF_ACCOUNT_ID + CF_API_TOKEN (opsional, tapi disarankan: latar kartun AI yang sesuai cerita), MOCK=1 untuk uji tanpa Gemini/suara.
"""
import datetime
import importlib.util
import json
import os
import random
import re
import time

import requests

ROOT = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location('cartoon_engine', os.path.join(ROOT, 'cartoon', 'engine.py'))
engine = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(engine)

try:
    CH = json.load(open(os.path.join(ROOT, 'channel.json'), encoding='utf-8'))
except Exception:
    CH = {}
BRAND = (os.environ.get('CHANNEL_NAME') or CH.get('brand') or 'My Channel').strip()
NICHE = str(CH.get('niche') or 'relatable everyday life').strip()
CATS = [str(c) for c in (CH.get('categories') or [NICHE])]
VOICE = str(CH.get('voice') or 'am_puck')
N = int(os.environ.get('VIDEOS') or CH.get('videos_per_day') or 2)
KEY = os.environ.get('GEMINI_API_KEY', '').strip()
TG = os.environ.get('TELEGRAM_BOT_TOKEN', '').strip()
MOCK = os.environ.get('MOCK') == '1'
OUT = os.path.join(ROOT, 'out')
CONF_DIR = os.path.join(ROOT, 'configs')
DONE = os.path.join(ROOT, 'cartoon_done.txt')
SECRETS = [s for s in (KEY, TG, os.environ.get('CF_API_TOKEN', '').strip()) if s]


def scrub(t):
    t = str(t)
    for s in SECRETS:
        t = t.replace(s, '***')
    return t


def log(*a):
    print(scrub(' '.join(str(x) for x in a)), flush=True)


def err(e):
    r = getattr(e, 'response', None)
    if r is not None:
        return scrub(f'HTTP {r.status_code}: {r.text[:200]}')
    return scrub(f'{type(e).__name__}: {str(e)[:200]}')


PROMPT = """You write daily YouTube Shorts / Instagram Reels for "{BRAND}", a channel about: {NICHE}.
The ONLY character is one cartoon guy with a huge head (the host). Global English audience.
He can speak in first person ("me") when the moment is relatable, or talk to the viewer ("you") when he explains something.

Write {N} NEW videos. Video number k MUST be about the k-th category below (inside the niche), each a different topic.
Categories: {CATS}
Avoid these past titles: {AVOID}

Rules for every video:
- 5 to 7 scenes, total narration 70 to 95 words (about 30 seconds). First scene = the hook: an instantly interesting or relatable moment.
- Last scene is a punchline or twist that makes people comment or share ("tag someone who...", or a question to the viewer).
- Every scene teaches or shows ONE concrete, accurate thing from the niche, told with humor. Facts must be correct; say "could" or "might" when unsure.
- "say": casual, short sentences, funny. No profanity, no real people, brands or copyrighted characters.
- "caption": 2-6 word meme caption shown on screen (different wording from the narration).
- "expression": one of happy, shock, panic, sleepy, angry, sad, smug, cry, love, confused.
- "action": what he physically does (ACT it out, vary it every scene): one of idle, talk, sit, walk, run, jump, fall,
  facepalm, shrug, point, dance, sleep, shiver, type, celebrate. "sit" = sitting on an office chair (work, class, cafe, waiting): use it in 1-2 scenes.
- "other": second character in the scene or none: one of none, boss, friend, mom, cat. Use it in 2-3 scenes for conflict/reaction.
  "other_expression": their face (same list as expression).
- "fx": one of none, impact (big shock moment), speed, sparkle, rain (sad), idea, hearts, stars, fire (stress).
- "prop": one of none, alarm, phone, wallet, coffee, laptop, food, money, clock, bed.
  phone/coffee/wallet/money are held in his hand; laptop sits on a desk (pair with action "type"); food is a plate on a table;
  alarm stands on a nightstand; clock hangs on the wall; bed + action "sleep" = he lies in bed under a blanket.
- "sign": OPTIONAL, 1-4 words printed on a paper/note he holds up when a document tells the joke or fact (e.g. "BILL: $900", "8 HOURS"); only with prop none. Otherwise "".
- "setting": short description of an EMPTY cartoon background place (no people) that fits the scene and the niche,
  e.g. "messy bedroom at night with window". Keep the same text for consecutive scenes in the same place.
- "title": under 60 chars, curiosity + relatable.
- "description": 1-2 sentences + a question for the comments.
- "hashtags": 6-8 hashtags including #shorts.

Return ONLY JSON: {"videos": [{"title": "...", "description": "...", "hashtags": "...",
"scenes": [{"setting": "...", "expression": "...", "action": "...", "other": "...", "other_expression": "...",
"fx": "...", "prop": "...", "sign": "", "caption": "...", "say": "..."}]}]}"""


def done_titles():
    if not os.path.exists(DONE):
        return []
    return [l.strip() for l in open(DONE, encoding='utf-8') if l.strip()][-200:]


def pick_models():
    r = requests.get('https://generativelanguage.googleapis.com/v1beta/models', headers={'x-goog-api-key': KEY}, timeout=30)
    r.raise_for_status()
    names = [m['name'] for m in r.json().get('models', []) if 'generateContent' in m.get('supportedGenerationMethods', [])]
    bad = ('image', 'tts', 'audio', 'embedding', 'live', 'thinking', 'robotics', 'computer', 'gemma', 'learnlm', 'vision')
    good = [n for n in names if 'flash' in n and not any(b in n for b in bad)]

    def score(n):
        v = re.search(r'gemini-(\d+(?:\.\d+)?)', n)
        return (float(v.group(1)) if v else 0, 'lite' not in n, 'preview' not in n and 'exp' not in n)
    good.sort(key=score, reverse=True)
    return good[:8] or ['models/gemini-2.5-flash']


def valid(v):
    sc = v.get('scenes') if isinstance(v, dict) else None
    if not v.get('title') or not isinstance(sc, list) or not 3 <= len(sc) <= 9:
        return False
    for s in sc:
        if not isinstance(s, dict) or not str(s.get('say', '')).strip():
            return False
        if str(s.get('expression', '')).lower() not in engine.EXPRESSIONS:
            s['expression'] = 'happy'
        if str(s.get('prop', '')).lower() not in engine.PROPS:
            s['prop'] = 'none'
        if str(s.get('action', '')).lower() not in engine.ACTIONS:
            s['action'] = 'talk'
        s['sign'] = str(s.get('sign') or '').strip()[:40] if s.get('prop', 'none') == 'none' else ''
    return True


def ask_gemini(n, avoid):
    cats = random.sample(CATS, min(n, len(CATS)))
    while len(cats) < n:
        cats.append(random.choice(CATS))
    prompt = (PROMPT.replace('{BRAND}', BRAND).replace('{NICHE}', NICHE).replace('{N}', str(n))
              .replace('{CATS}', '; '.join(f'{i + 1}) {c}' for i, c in enumerate(cats)))
              .replace('{AVOID}', '; '.join(avoid[-60:]) or 'none'))
    last = None
    models = pick_models()
    log('Gemini models to try:', models[:4])
    for model in models + models[:3]:
        for attempt in range(3):
            try:
                r = requests.post(f'https://generativelanguage.googleapis.com/v1beta/{model}:generateContent',
                                  headers={'x-goog-api-key': KEY}, timeout=180,
                                  json={'contents': [{'parts': [{'text': prompt}]}],
                                        'generationConfig': {'temperature': 1.0, 'responseMimeType': 'application/json'}})
                r.raise_for_status()
                txt = r.json()['candidates'][0]['content']['parts'][0]['text']
                vids = [v for v in json.loads(re.search(r'\{.*\}', txt, re.S).group(0)).get('videos', []) if valid(v)]
                if vids:
                    log(f'{model}: {len(vids)} videos')
                    return vids[:n]
                last = 'no valid videos in answer'
            except Exception as e:
                last = err(e)
                log(f'{model} attempt {attempt + 1}:', last)
                if ' 429' in last or 'quota' in last.lower() or ' 404' in last:
                    break
                time.sleep(15 * (attempt + 1))
    raise RuntimeError(f'Gemini failed: {last}')


def chat_id():
    cid = os.environ.get('TELEGRAM_CHAT_ID', '').strip()
    f = os.path.join(ROOT, 'telegram_chat_id.txt')
    if not cid and os.path.exists(f):
        cid = open(f).read().strip()
    return cid


def tg_text(cid, text):
    if TG and cid:
        requests.post(f'https://api.telegram.org/bot{TG}/sendMessage', timeout=30,
                      data={'chat_id': cid, 'text': scrub(text)[:4000], 'disable_web_page_preview': 'true'})


def tg_video(cid, path, caption):
    if not (TG and cid):
        return
    try:
        with open(path, 'rb') as f:
            requests.post(f'https://api.telegram.org/bot{TG}/sendVideo', timeout=300,
                          data={'chat_id': cid, 'caption': scrub(caption)[:1000], 'supports_streaming': 'true'},
                          files={'video': f}).raise_for_status()
    except Exception as e:
        log('telegram video failed:', err(e))
        tg_text(cid, caption)


def fake_tts(txt, voice, speed):
    """Suara tiruan untuk uji MOCK (bukan suara asli)."""
    import numpy as np
    n = int(24000 * max(0.8, len(txt) * 0.065 / speed))
    t = np.arange(n) / 24000
    return (0.2 * np.sin(2 * np.pi * 140 * t) * (0.6 + 0.4 * np.sin(2 * np.pi * 4 * t))).astype(np.float32)


def main():
    cid = chat_id()
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(CONF_DIR, exist_ok=True)
    today = (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=7)).strftime('%Y-%m-%d')
    if MOCK:
        vids = [json.load(open(os.path.join(ROOT, 'cartoon', 'sample.json'), encoding='utf-8'))]
    else:
        vids = ask_gemini(N, done_titles())
    for i, v in enumerate(vids, 1):
        v['voice'] = VOICE
        log(f'--- Video {i}/{len(vids)}: {v["title"]}')
        path = engine.build(v, OUT, log=log, tts=fake_tts if MOCK else None)
        cap = f"🎬 {BRAND} {i}/{len(vids)}\n\n{v['title']}\n\n{v.get('description', '')}\n{v.get('hashtags', '')}"
        tg_video(cid, path, cap)
        if not MOCK:
            clean = {k: val for k, val in v.items() if not k.startswith('_')}
            clean['scenes'] = [{k: val for k, val in s.items() if not k.startswith('_')} for s in v['scenes']]
            json.dump(clean, open(os.path.join(CONF_DIR, f'{today}_c{i}.json'), 'w'), indent=1, ensure_ascii=False)
            with open(DONE, 'a', encoding='utf-8') as f:
                f.write(v['title'].strip() + '\n')


if __name__ == '__main__':
    try:
        main()
    except Exception as e:
        log('FAILED:', err(e))
        tg_text(chat_id(), f'❌ {BRAND} gagal: {err(e)}')
        raise
