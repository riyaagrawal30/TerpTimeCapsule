"""Create original illustrated preview postcards and a short motion clip.
Requires Pillow and imageio-ffmpeg. Run from the repository root.
"""
from PIL import Image, ImageDraw
from pathlib import Path
import imageio_ffmpeg
import subprocess

out = Path("assets/recap")
out.mkdir(parents=True, exist_ok=True)
W, H = 800, 600

def postcard(evening=False):
    image = Image.new("RGB", (W, H))
    d = ImageDraw.Draw(image)
    top = (103, 153, 185) if not evening else (112, 115, 173)
    low = (255, 221, 171) if not evening else (255, 185, 139)
    for y in range(H):
        t = min(1, y / 400)
        d.line((0, y, W, y), fill=tuple(round(a*(1-t)+b*t) for a,b in zip(top, low)))
    d.ellipse((535, 95, 627, 187), fill=(255, 234, 181))
    d.polygon([(0,335),(130,290),(285,317),(460,275),(650,307),(800,280),(800,600),(0,600)], fill=(91, 140, 124))
    # A campus hall, windows and roof.
    d.rectangle((195, 235, 578, 385), fill=(187, 116, 84))
    d.polygon([(178,235),(385,160),(597,235)], fill=(109, 79, 76))
    d.polygon([(333,224),(385,183),(440,224)], fill=(225, 171, 121))
    d.rectangle((190,232,584,244), fill=(235, 185, 135))
    for x in range(214, 565, 43):
        for y in (259, 315):
            d.rounded_rectangle((x,y,x+20,y+35), radius=6, fill=(250, 211, 153))
            d.line((x+10,y,x+10,y+35), fill=(124, 89, 77), width=2)
    d.rectangle((363,321,410,385), fill=(89, 75, 72))
    d.polygon([(0,390),(800,373),(800,600),(0,600)], fill=(109, 158, 111))
    d.polygon([(365,385),(408,385),(585,600),(201,600)], fill=(222, 191, 146))
    for x, y, size in [(45,345,1.4),(120,360,1),(660,348,1.3),(755,357,1.6)]:
        d.rectangle((x-5,y-38*size,x+5,y+45*size), fill=(104, 77, 64))
        for dx,dy,r in [(-15,-45,27),(15,-49,30),(0,-72,29)]:
            d.ellipse((x+(dx-r)*size,y+(dy-r)*size,x+(dx+r)*size,y+(dy+r)*size),
                      fill=(65, 117, 92) if dy == -45 else (80, 137, 100))
    for x,y in [(90,470),(155,510),(645,470),(720,520),(80,555),(650,555)]:
        d.line((x,y,x+12,y-4),fill=(164,190,119),width=3)
    return image

postcard().save(out / "campus-postcard.jpg", quality=90)
scene = postcard(True)
scene.save(out / "sunset-postcard.jpg", quality=90)
encoder = subprocess.Popen([
    imageio_ffmpeg.get_ffmpeg_exe(), "-loglevel", "error", "-y",
    "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "640x480", "-r", "24", "-i", "-",
    "-an", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
    str(out / "campus-evening.mp4"),
], stdin=subprocess.PIPE)
for frame in range(96):
    zoom = 1 + 0.10 * frame / 95
    w, h = int(W/zoom), int(H/zoom)
    crop = scene.crop(((W-w)//2, (H-h)//2, (W+w)//2, (H+h)//2))
    encoder.stdin.write(crop.resize((640,480), Image.Resampling.LANCZOS).tobytes())
encoder.stdin.close()
if encoder.wait() != 0:
    raise RuntimeError("Video encoding failed")
