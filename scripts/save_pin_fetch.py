#!/usr/bin/env python3
"""Decode CDP fetch JSON pointer/file -> references/day01/NNN-pin.png (RGB PNG)."""
import json, base64, io, sys
from pathlib import Path
from PIL import Image

def find(o):
    if isinstance(o, dict):
        if o.get("ok") and "b64" in o:
            return o
        for v in o.values():
            r = find(v)
            if r:
                return r
    elif isinstance(o, list):
        for v in o:
            r = find(v)
            if r:
                return r
    return None

def main(nnn: str, agent_tools_txt: str):
    raw = Path(agent_tools_txt).read_text()
    if "File: " in raw:
        data = json.loads(Path(raw.split("File: ", 1)[1].strip()).read_text())
    else:
        data = json.loads(raw)
    obj = find(data)
    if not obj or not obj.get("ok"):
        raise SystemExit(f"bad fetch: {obj}")
    pin = obj.get("pin") or "unknown"
    im = Image.open(io.BytesIO(base64.b64decode(obj["b64"]))).convert("RGB")
    out = Path(f"/Users/mark/ui-redesign-assistant/references/day01/{nnn}-{pin}.png")
    out.parent.mkdir(parents=True, exist_ok=True)
    im.save(out, "PNG")
    w, h = im.size
    meta = {k: obj[k] for k in obj if k != "b64"}
    meta.update({"saved": str(out), "png_w": w, "png_h": h, "s": round(375 / w, 4), "logic_h": round(h * 375 / w, 1)})
    print(json.dumps(meta, ensure_ascii=False))

if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
