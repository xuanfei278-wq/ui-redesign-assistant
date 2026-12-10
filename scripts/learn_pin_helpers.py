#!/usr/bin/env python3
"""Decode browser-fetched images from CDP JSON dumps."""
import json, base64, sys
from pathlib import Path
from PIL import Image

ROOT = Path('/Users/mark/ui-redesign-assistant')
REF = ROOT / 'references' / 'day01'
REF.mkdir(parents=True, exist_ok=True)

def save_b64_json(cdp_json_path: str, out_stem: str):
    data = json.loads(Path(cdp_json_path).read_text())
    val = data
    for key in ('result', 'value'):
        if isinstance(val, dict) and key in val:
            val = val[key]
    if isinstance(val, dict) and 'result' in val:
        val = val['result']
    if isinstance(val, dict) and 'value' in val:
        val = val['value']
    if isinstance(val, str):
        val = json.loads(val)
    b64 = val['b64']
    typ = val.get('type') or ''
    ext = 'webp' if 'webp' in typ else 'jpg'
    raw = base64.b64decode(b64)
    out = REF / f'{out_stem}.{ext}'
    out.write_bytes(raw)
    im = Image.open(out).convert('RGB')
    png = REF / f'{out_stem}.png'
    im.save(png)
    print(json.dumps({'png': str(png), 'w': im.size[0], 'h': im.size[1], 'bytes': len(raw)}))

if __name__ == '__main__':
    save_b64_json(sys.argv[1], sys.argv[2])
