"""English and Indonesian .srt (one cue per voice line) from voice/lines.json + events.json."""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
L = {l['id']: l for l in json.load(open(os.path.join(HERE, 'voice', 'lines.json')))}
EV = [e for e in json.load(open(os.path.join(HERE, 'events.json')))['ev'] if e['type'] == 'vo']
ts = lambda s: f"{int(s // 3600):02d}:{int(s % 3600 // 60):02d}:{int(s % 60):02d},{int(round((s % 1) * 1000)):03d}"
for lang, key in (('en', 'sub_en'), ('id', 'sub_id')):
    out = []
    for i, e in enumerate(EV, 1):
        who = {'s': 'SONNY: ', 'w': 'WINNIE: '}.get(e['id'][0], '')
        out.append(f"{i}\n{ts(e['t'])} --> {ts(e['t'] + max(1.2, e['d'] + 0.3))}\n{who}{L[e['id']].get(key) or L[e['id']]['text']}\n")
    open(os.path.join(HERE, f'subtitles_{lang}.srt'), 'w').write('\n'.join(out))
print('srt ok', len(EV))
