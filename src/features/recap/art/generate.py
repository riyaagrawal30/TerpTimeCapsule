"""Draw the six original CapShell carapace illustrations. Requires Pillow."""
from PIL import Image, ImageDraw
from math import sin

S = 3
W, H = 360, 240

def points(coords):
    return [(round(x * S), round(y * S)) for x, y in coords]

def curve(a, b, c, d):
    return [tuple((1-t)**3*a[k] + 3*(1-t)**2*t*b[k] + 3*(1-t)*t*t*c[k] + t**3*d[k]
                  for k in (0, 1)) for t in (i/60 for i in range(61))]

dome = (curve((43, 151), (51, 91), (101, 37), (174, 33)) +
        curve((174, 33), (246, 32), (300, 83), (317, 150)) +
        curve((317, 150), (270, 189), (88, 193), (43, 151)))
rim = (curve((43, 149), (101, 184), (259, 192), (317, 149)) +
       curve((317, 149), (312, 181), (259, 201), (181, 202)) +
       curve((181, 202), (108, 201), (53, 181), (43, 149)))

# Vertebral scutes down the center, with broad costal scutes on each side.
plates = [
    [(145, 50), (174, 35), (210, 49), (220, 70), (181, 87), (139, 72)],
    [(139, 72), (181, 87), (220, 70), (235, 105), (185, 127), (126, 106)],
    [(126, 106), (185, 127), (235, 105), (251, 145), (190, 171), (112, 146)],
    [(145, 50), (139, 72), (102, 86), (86, 73), (112, 49)],
    [(139, 72), (126, 106), (81, 123), (65, 106), (102, 86)],
    [(126, 106), (112, 146), (72, 163), (44, 150), (81, 123)],
    [(210, 49), (239, 49), (266, 73), (250, 86), (220, 70)],
    [(220, 70), (250, 86), (295, 108), (277, 125), (235, 105)],
    [(235, 105), (277, 125), (315, 149), (287, 164), (251, 145)],
]
palette = [(218, 229, 208), (194, 220, 188), (158, 204, 170),
           (117, 182, 151), (76, 153, 129), (52, 128, 108)]

for level, base in enumerate(palette):
    im = Image.new('RGBA', (W*S, H*S))
    draw = ImageDraw.Draw(im)
    draw.ellipse((58*S, 194*S, 303*S, 213*S), fill=(43, 67, 52, 25))
    mask = Image.new('L', im.size)
    ImageDraw.Draw(mask).polygon(points(dome), fill=255)
    # Composite the translucent tints over the gradient.
    tint_layer = Image.new('RGBA', im.size)
    td = ImageDraw.Draw(tint_layer)
    for i, plate in enumerate(plates):
        td.polygon(points(plate), fill=(255, 244, 185, 27) if i % 3 == 0 else (35, 89, 72, 16))
    surface = Image.new('RGBA', im.size)
    sd = ImageDraw.Draw(surface)
    for y in range(H*S):
        t = max(0, min(1, (y/S-33)/145))
        rgb = tuple(max(0, min(255, round(v + 23*(1-t) - 13*t))) for v in palette[0])
        sd.line((0, y, W*S, y), fill=(*rgb, 255))
    if level:
        wave_y = 30 if level == 5 else 181 - level*28
        wave = [(x, wave_y + 3*sin(x/24)) for x in range(W+1)]
        fill_mask = Image.new('L', im.size)
        ImageDraw.Draw(fill_mask).polygon(points(wave + [(W, H), (0, H)]), fill=255)
        liquid = Image.new('RGBA', im.size)
        ld = ImageDraw.Draw(liquid)
        for y in range(H*S):
            t = max(0, min(1, (y/S-33)/145))
            rgb = tuple(max(0, min(255, round(v + 25*(1-t) - 12*t))) for v in palette[5])
            ld.line((0, y, W*S, y), fill=(*rgb, 255))
        surface.paste(liquid, (0, 0), fill_mask)
    surface.alpha_composite(tint_layer)
    sd = ImageDraw.Draw(surface)
    for plate in plates:
        sd.line(points(plate + [plate[0]]), fill=(42, 98, 75, 255), width=2*S, joint='curve')
        cx = sum(p[0] for p in plate)/len(plate)
        cy = sum(p[1] for p in plate)/len(plate)
        inset = [(cx + (x-cx)*.78, cy + (y-cy)*.72) for x, y in plate]
        sd.line(points(inset + [inset[0]]), fill=(230, 239, 190, 255), width=S, joint='curve')
    im.paste(surface, (0, 0), mask)
    draw = ImageDraw.Draw(im)
    draw.line(points(dome + [dome[0]]), fill=(42, 98, 75, 255), width=3*S, joint='curve')
    draw.polygon(points(rim), fill=(78, 139, 108, 255), outline=(42, 98, 75, 255), width=2*S)
    for x in range(67, 300, 22):
        t = (x-180)/137
        y = 176 - 25*t*t
        draw.line(points([(x, y), (x+3*t, y+12-5*abs(t))]), fill=(42, 98, 75, 255), width=2*S)
    draw.line(points(curve((70, 101), (90, 72), (116, 52), (145, 45))),
              fill=(255, 248, 214, 205), width=3*S)
    im.resize((W*2, H*2), Image.Resampling.LANCZOS).save(f'assets/capshell/shell-{level}.png', optimize=True)
