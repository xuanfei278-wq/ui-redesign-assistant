#!/usr/bin/env python3
"""Download Huaban modalImg URL (with Referer) → references/day01/NNN-PIN.png"""
import sys, io, urllib.request
from pathlib import Path
from PIL import Image

def main(nnn: str, pin: str, url: str):
    req = urllib.request.Request(url, headers={
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Referer": "https://huaban.com/",
        "Origin": "https://huaban.com",
        "Accept": "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
    })
    with urllib.request.urlopen(req, timeout=60) as r:
        data = r.read()
        ctype = r.headers.get_content_type()
    im = Image.open(io.BytesIO(data)).convert("RGB")
    out = Path(f"/Users/mark/ui-redesign-assistant/references/day01/{nnn}-{pin}.png")
    out.parent.mkdir(parents=True, exist_ok=True)
    im.save(out, "PNG")
    w, h = im.size
    print({"ok": True, "pin": pin, "mime": ctype, "bytes": len(data), "saved": str(out),
           "png_w": w, "png_h": h, "s": round(375 / w, 4), "logic_h": round(h * 375 / w, 1)})

if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2], sys.argv[3])
