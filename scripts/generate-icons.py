#!/usr/bin/env python3
"""Write simple Lakeshore Sparkle PNG icons without third-party libraries."""
import struct
import zlib
from pathlib import Path

PINK = (236, 72, 153, 255)
WHITE = (255, 255, 255, 255)
DARK = (17, 17, 17, 255)


def chunk(tag: bytes, data: bytes) -> bytes:
    return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)


def write_png(path: Path, size: int) -> None:
    rows = []
    cx = cy = size / 2
    radius = size * 0.46
    bottle_w = size * 0.22
    bottle_h = size * 0.42
    neck_w = size * 0.10
    neck_h = size * 0.10
    for y in range(size):
        row = bytearray([0])
        for x in range(size):
            dx = x + 0.5 - cx
            dy = y + 0.5 - cy
            inside = dx * dx + dy * dy <= radius * radius
            color = PINK if inside else (0, 0, 0, 0)
            # spray bottle body
            bx0 = cx - bottle_w / 2
            bx1 = cx + bottle_w / 2
            by0 = cy - bottle_h / 2 + size * 0.06
            by1 = cy + bottle_h / 2
            nx0 = cx - neck_w / 2
            nx1 = cx + neck_w / 2
            ny0 = by0 - neck_h
            ny1 = by0 + 1
            in_body = bx0 <= x <= bx1 and by0 <= y <= by1
            in_neck = nx0 <= x <= nx1 and ny0 <= y <= ny1
            spark = abs(dx) + abs(dy) * 0.7 < size * 0.08 and y < cy - size * 0.18
            if inside and (in_body or in_neck or spark):
                color = WHITE
            if inside and in_body and y > by0 + bottle_h * 0.55:
                color = (255, 214, 236, 255)
            row.extend(color)
        rows.append(bytes(row))
    raw = b"".join(rows)
    ihdr = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")
    path.write_bytes(png)


def main() -> None:
    public = Path(__file__).resolve().parents[1] / "public"
    public.mkdir(exist_ok=True)
    write_png(public / "apple-touch-icon.png", 180)
    write_png(public / "icon-192.png", 192)
    write_png(public / "icon-512.png", 512)
    write_png(public / "favicon-32.png", 32)


if __name__ == "__main__":
    main()
