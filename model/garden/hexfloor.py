"""把密铺设计室修好图里左边的地面换成只用正六边形铺满。hexfloor.py <原图 webp> <输出 webp>"""
import sys, math
from PIL import Image, ImageDraw, ImageFilter
src, dst = sys.argv[1:]; S = 4; im = Image.open(src).convert('RGB'); X0, Y0, X1, Y1 = 60, 400, 620, 940
Q = [(138, 419), (572, 419), (588, 918), (85, 918)]; W, H = 5.0, 6.1  # 地面四个角；地面按长宽比摊平后的尺寸
(x0, y0), (x1, y1), (x2, y2), (x3, y3) = Q; a1, b1, a2, b2, sx, sy = x1 - x2, y1 - y2, x3 - x2, y3 - y2, x0 - x1 + x2 - x3, y0 - y1 + y2 - y3
D = a1 * b2 - a2 * b1; g = (sx * b2 - a2 * sy) / D; k = (a1 * sy - sx * b1) / D  # 方格到四边形的透视
def P(u, v): u, v = u / W, v / H; w = g * u + k * v + 1; return (((x1 - x0 + g * x1) * u + (x3 - x0 + k * x3) * v + x0) / w - X0) * S, (((y1 - y0 + g * y1) * u + (y3 - y0 + k * y3) * v + y0) / w - Y0) * S
lay = Image.new('RGB', ((X1 - X0) * S, (Y1 - Y0) * S), (150, 96, 60)); d = ImageDraw.Draw(lay); R = .62; dx, dy = R * math.sqrt(3), R * 1.5
hexa = lambda cx, cy, r, oy=0: [P(cx + r * math.cos(math.radians(60 * t - 90)), cy + oy + r * math.sin(math.radians(60 * t - 90))) for t in range(6)]
TONE = [(8, 186, 184), (252, 206, 26), (238, 106, 72)]
for j in range(-1, 9):
    for i in range(-1, 7):
        cx, cy = (i + (j % 2) / 2) * dx + .1, j * dy + .16; c = TONE[(i + 2 * (j % 2) + 30) % 3]
        d.polygon(hexa(cx, cy, R * .985), fill=tuple(int(v * .72) for v in c)); d.polygon(hexa(cx, cy, R * .95, -.012), fill=tuple(min(255, int(v * 1.06 + 8)) for v in c)); d.polygon(hexa(cx, cy, R * .905), fill=c)
mask = Image.new('L', lay.size, 0); m = ImageDraw.Draw(mask); q = [((x - X0) * S, (y - Y0) * S) for x, y in Q]; m.polygon(q, fill=255)
mask = mask.filter(ImageFilter.GaussianBlur(9 * S)).point(lambda v: 255 if v > 127 else 0)  # 圆角
edge = mask.filter(ImageFilter.GaussianBlur(5 * S)); shade = Image.eval(edge, lambda v: 150 + int(105 * min(1, max(0, (v - 128) / 110)))); lay = Image.composite(lay, Image.new('RGB', lay.size, (90, 60, 40)), shade)
size = (X1 - X0, Y1 - Y0); im.paste(lay.resize(size, Image.LANCZOS), (X0, Y0), mask.resize(size, Image.LANCZOS)); im.save(dst, quality=90, method=6)
