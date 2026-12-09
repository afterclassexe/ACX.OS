"""Rebuild the original Copper Ridge wallpaper with Pillow (development only)."""
import math
import random
from pathlib import Path
from PIL import Image, ImageDraw

random.seed(14)
w, h = 2200, 1250
scene = Image.new("RGB", (w, h), (7, 10, 15))
draw = ImageDraw.Draw(scene)
cx, cy, radius = 1460, 484, 152
# Low, broad atmospheric light behind the copper engraving.
for r in range(890, 0, -3):
    v = (1 - r / 890) ** 2
    color = (int(7+36*v), int(10+13*v), int(15+3*v))
    draw.ellipse((cx-r,cy-r,cx+r,cy+r), fill=color)
for _ in range(1500):
    x,y=random.randrange(w),random.randrange(h)
    ink=random.randint(26,72)
    draw.point((x,y),fill=(ink,ink-2,ink-4))
# Horizontal engraving opens up towards the base of the sun.
for dy in range(-radius,radius+1):
    f=(dy+radius)/(2*radius)
    extent=math.sqrt(max(0,radius**2-dy**2))
    if dy % 7 < 1 + int(f*2):
        continue
    draw.line((cx-extent,cy+dy,cx+extent,cy+dy),fill=(int(238-50*f),int(125-55*f),int(65-35*f)))
def point(x, depth):
    d=depth/115
    base=602 + 670*d**1.32
    env=math.exp(-((x-1360)/865)**4)
    wave=(math.sin(x/167+3*d)+.60*math.sin(x/97-4*d)+.33*math.sin(x/46+5*d)+.12*math.sin(x/24-6*d))
    hills=125*math.exp(-((x-1250-245*math.sin(6*d))/310)**2)+105*math.exp(-((x-1800+200*d)/265)**2)
    return (x,round(base-env*(hills+wave*(45+25*d))+28*math.sin(d*12+x/218)))
for row in range(116):
    d=row/115
    pts=[point(x,row) for x in range(-10,w+12,9)]
    # Opaque ridges hide contour lines on the far side of each fold.
    draw.polygon(pts+[(w+8,h+500),(-10,h+500)],fill=(int(18-9*d),int(17-5*d),int(19-4*d)))
    for a,b in zip(pts,pts[1:]):
        light=math.exp(-((a[0]-1450)/820)**4)*(.68+.32*math.sin(a[0]/180+d*3))*(1-.55*d)
        draw.line([a,b],fill=(int(26+148*light),int(29+58*light),int(33+19*light)),width=2)
# Fade to the same cool canvas behind desktop typography.
veil=Image.new("L",(w,1))
veil.putdata([round(245*(1-min(1,x/1100))**1.5) for x in range(w)])
scene=Image.composite(Image.new("RGB",scene.size,(7,10,15)),scene,veil.resize(scene.size))
target=Path(__file__).resolve().parents[1]/"public/wallpapers/copper-ridge.webp"
target.parent.mkdir(parents=True,exist_ok=True)
scene.save(target,quality=88,method=6)
