#!/usr/bin/env python3
"""Convert measurements from a screenshot to 1x values at 375 width.

Usage:
  python3 scripts/to_1x_375.py 1170 48 32 80
  python3 scripts/to_1x_375.py --image references/day01/041-4658222472.png 48 32
"""
from __future__ import annotations

import argparse
from pathlib import Path

from PIL import Image


def main() -> None:
    p = argparse.ArgumentParser(description="Scale screenshot px → 1x@375")
    p.add_argument("--image", type=Path, help="Screenshot to read native width from")
    p.add_argument("values", nargs="+", type=float, help="Native width OR measurements")
    args = p.parse_args()

    if args.image:
        w, h = Image.open(args.image).size
        measures = args.values
    else:
        if len(args.values) < 2:
            raise SystemExit("Need: native_width measure [measure…]  OR --image path measures")
        w = args.values[0]
        h = None
        measures = args.values[1:]

    s = 375.0 / float(w)
    print(f"native_w={w}" + (f" native_h={h}" if h else "") + f" scale={s:.6f}")
    print("1x@375:")
    for m in measures:
        print(f"  {m:g} → {round(m * s)}")


if __name__ == "__main__":
    main()
