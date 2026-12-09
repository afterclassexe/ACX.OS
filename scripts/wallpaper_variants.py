"""Render the two local Settings alternatives using Pillow."""
from math import sin, cos, pi
from pathlib import Path
from PIL import Image, ImageDraw

target = Path(__file__).resolve().parents[1] / "public" / "wallpapers"
width, height = 1800, 1050
for theme in ("tidal-atlas", "lunar-trace"):
    canvas = Image.new("RGB", (width, height), (7, 12, 19))
    draw = ImageDraw.Draw(canvas)
    if theme == "tidal-atlas":
        for row in range(148):
            points = []
            for x in range(0, width + 6, 6):
                t = x / width
                y = 440 + row * 4.8 + (95*sin(7*t+row*.022) + 62*cos(11*t-row*.013))*t
                points.append((x,y))
            strength = .5 + .36*sin(row*.044)
            draw.line(points, fill=tuple(int(c*strength) for c in (42,122,124)), width=2)
    else:
        for ring in range(150):
            radius = 88 + ring*4.1
            points = []
            for step in range(400):
                angle = 2*pi*step/399
                x = cos(angle)*radius
                y = sin(angle)*radius*.49
                points.append((1270+x*.9+y*.45,566-x*.45+y*.9+14*sin(angle*3+ring*.022)))
            strength=.54+.3*cos(ring*.12)
            draw.line(points,fill=tuple(int(c*strength) for c in (108,123,173)),width=2)
    canvas.save(target / (theme+".webp"), quality=87, method=6)
