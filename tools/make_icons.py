"""Erzeugt die App-Icons (weißes Λ auf dunkelgrünem Grund) als PNG-Dateien.

Nur reines Python, keine Zusatzpakete nötig. Aufruf im Projektordner:
    python3 tools/make_icons.py

Ergebnis: icons/icon-180.png (iPhone-Home-Bildschirm), icon-192.png, icon-512.png
"""

import os
import struct
import zlib

BACKGROUND = (0x1D, 0x5C, 0x3A)  # dunkelgrün
FOREGROUND = (0xFF, 0xFF, 0xFF)  # weiß
SIZES = [180, 192, 512]
SUPERSAMPLING = 3  # 3×3 Messpunkte je Pixel für glatte Kanten

# Das Λ in Koordinaten von 0 bis 1 (passt in die sichere Mitte eines runden Icons)
APEX = (0.5, 0.24)
LEFT = (0.23, 0.76)
RIGHT = (0.77, 0.76)
THICKNESS = 0.105  # Strichstärke der beiden Schenkel


def edge_distance(point, a, b):
    """Abstand des Punkts von der Geraden durch a und b."""
    (px, py), (ax, ay), (bx, by) = point, a, b
    dx, dy = bx - ax, by - ay
    return abs(dy * (px - ax) - dx * (py - ay)) / (dx * dx + dy * dy) ** 0.5


def inside_triangle(point, a, b, c):
    def side(p, q, r):
        return (p[0] - r[0]) * (q[1] - r[1]) - (q[0] - r[0]) * (p[1] - r[1])

    d1, d2, d3 = side(point, a, b), side(point, b, c), side(point, c, a)
    has_negative = d1 < 0 or d2 < 0 or d3 < 0
    has_positive = d1 > 0 or d2 > 0 or d3 > 0
    return not (has_negative and has_positive)


def is_lambda(point):
    """Liegt der Punkt auf einem der beiden Schenkel des Λ?"""
    if not inside_triangle(point, APEX, LEFT, RIGHT):
        return False
    return min(edge_distance(point, APEX, LEFT), edge_distance(point, APEX, RIGHT)) < THICKNESS


def render(size):
    rows = []
    n = SUPERSAMPLING
    for y in range(size):
        row = bytearray([0])  # PNG-Filtertyp 0 am Zeilenanfang
        for x in range(size):
            hits = 0
            for sy in range(n):
                for sx in range(n):
                    point = ((x + (sx + 0.5) / n) / size, (y + (sy + 0.5) / n) / size)
                    if is_lambda(point):
                        hits += 1
            share = hits / (n * n)
            for bg, fg in zip(BACKGROUND, FOREGROUND):
                row.append(round(bg + (fg - bg) * share))
        rows.append(bytes(row))
    return b"".join(rows)


def write_png(path, size, pixels):
    def chunk(kind, data):
        body = kind + data
        return struct.pack(">I", len(data)) + body + struct.pack(">I", zlib.crc32(body) & 0xFFFFFFFF)

    header = struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0)  # 8 Bit, RGB
    with open(path, "wb") as file:
        file.write(b"\x89PNG\r\n\x1a\n")
        file.write(chunk(b"IHDR", header))
        file.write(chunk(b"IDAT", zlib.compress(pixels, 9)))
        file.write(chunk(b"IEND", b""))


def main():
    out_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "icons")
    os.makedirs(out_dir, exist_ok=True)
    for size in SIZES:
        path = os.path.join(out_dir, f"icon-{size}.png")
        write_png(path, size, render(size))
        print("geschrieben:", path)


if __name__ == "__main__":
    main()
