"""버튼에 쓰는 붓자국 그림을 만든다: python3 scripts/make-brush.py  →  src/ui/brush/*.webp
모두 투명도만 있는 그림이고 색은 CSS가 입힌다(전투 버튼의 blot·ring만 색을 넣어 둔다)."""
import os
import numpy as np
from PIL import Image

OUT = os.path.join(os.path.dirname(__file__), '..', 'src', 'ui', 'brush')
os.makedirs(OUT, exist_ok=True)

def noise(x, y, seed):
    """부드러운 잡음 0~1"""
    r = np.random.default_rng(seed).random((256, 256))
    xi, yi = np.floor(x).astype(int), np.floor(y).astype(int)
    fx, fy = x - xi, y - yi
    fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
    g = lambda a, b: r[(yi + b) % 256, (xi + a) % 256]
    return (g(0, 0) * (1 - fx) + g(1, 0) * fx) * (1 - fy) + (g(0, 1) * (1 - fx) + g(1, 1) * fx) * fy

def smooth(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)

def grid(w, h):
    y, x = np.mgrid[0:h * 2, 0:w * 2]
    return (x + 0.5) / (w * 2), (y + 0.5) / (h * 2)

def save(name, a, color=None):
    a = np.clip(a, 0, 1)
    h, w = a.shape[0] // 2, a.shape[1] // 2
    a = a.reshape(h, 2, w, 2).mean((1, 3))
    rgb = np.zeros((h, w, 4), np.uint8)
    if color is not None: rgb[..., :3] = color
    rgb[..., 3] = (a * 255).astype(np.uint8)
    Image.fromarray(rgb).save(os.path.join(OUT, name + '.webp'), quality=70, alpha_quality=72, method=6)

def stroke(w, h, seed, tail=0.16, bow=0.05):
    """왼쪽에서 눌러 오른쪽으로 빠지는 한 획. 글자가 놓이는 가운데는 꽉 찬다."""
    x, y = grid(w, h)
    mid = 0.5 + bow * np.sin(x * 3.0 + seed) + 0.03 * (noise(x * 5, y * 0 + 3, seed) - 0.5)
    half = 0.40 * smooth(-0.02, 0.07, x + 0.03 * noise(y * 5, y * 0, seed + 1)) * (1 - 0.32 * smooth(0.7, 1.0, x))
    edge = 0.07 * (noise(x * 11, y * 3, seed + 2) - 0.5) + 0.035 * (noise(x * 46, y * 5, seed + 3) - 0.5)
    v = np.abs(y - mid) - half - edge
    a = 1 - smooth(-0.012, 0.012, v)
    # 붓털 결: 길이 방향으로 길고, 끝과 가장자리에서 갈라진다
    hair = noise(x * 5, y * 34, seed + 4) * 0.65 + noise(x * 9, y * 70, seed + 5) * 0.35
    end = 1 - tail * (0.45 + 1.1 * noise(y * 11, y * 0 + 5, seed + 6))
    dry = smooth(end - 0.10, end + 0.05, x) * 1.05 + 0.30 * smooth(-0.10, 0.0, v) * smooth(0.25, 0.8, x)
    a *= smooth(dry - 0.12, dry + 0.02, hair)
    return a * (1 - smooth(0.985, 1.0, x))

for i, (seed, tail, bow) in enumerate([(11, 0.15, 0.03), (29, 0.12, -0.035), (47, 0.18, 0.02)]):
    save(f'stroke{i + 1}', stroke(420, 110, seed, tail, bow))
save('swipe', stroke(520, 26, 71, 0.3, 0.09))

def patch(w, h, seed, rough):
    """글을 얹는 넓은 칠. 가장자리만 거칠다."""
    x, y = grid(w, h)
    px, py = x * w, y * h
    n = lambda a, b, s: (noise(a, b, s) - 0.5) * rough
    d = np.minimum.reduce([px - 5 + n(py / 13, py * 0, seed), w - px - 5 + n(py / 9, py * 0, seed + 1),
                           py - 5 + n(px / 30, px * 0, seed + 2) + n(px / 7, px * 0, seed + 3) * 0.4, h - py - 5 + n(px / 26, px * 0, seed + 4) + n(px / 6, px * 0, seed + 5) * 0.4])
    hair = noise(px / 60, py / 1.6, seed + 6)
    right = smooth(w - 26, w, px)
    return smooth(-0.8, 0.8, d) * smooth(right * 0.9 - 0.15, right * 0.9, hair)

save('patch', patch(480, 150, 83, 9))

# 왼쪽에 붙는 세로 판의 찢어진 듯한 오른쪽 가장자리
x, y = grid(60, 700)
e = 0.62 + 0.42 * (noise(y * 9, y * 0, 90) - 0.5) + 0.2 * (noise(y * 60, y * 0, 91) - 0.5)
hair = noise(x * 2.2, y * 260, 92)
save('edge', smooth(smooth(e - 0.5, e + 0.2, x) - 0.18, smooth(e - 0.5, e + 0.2, x), hair) * (x < 0.99))

# 뒤로 가기 화살표: 획 두 번
def seg(x, y, ax, ay, bx, by, r0, r1, seed):
    dx, dy = bx - ax, by - ay
    L = np.hypot(dx, dy)
    t = ((x - ax) * dx + (y - ay) * dy) / L ** 2
    side = ((x - ax) * dy - (y - ay) * dx) / L
    tt = np.clip(t, 0, 1)
    d = np.hypot(x - ax - tt * dx, y - ay - tt * dy) - (r0 + (r1 - r0) * tt) - 2.4 * (noise(t * 9 + 20, side * 0.25 + 20, seed) - 0.5)
    hair = noise(t * 3 + 9, side * 1.1 + 40, seed + 1)
    dry = smooth(0.55, 1.05, t)
    return (1 - smooth(-0.6, 0.6, d)) * smooth(dry * 0.8 - 0.14, dry * 0.8, hair)
x, y = grid(96, 64)
x, y = x * 96, y * 64
save('back', np.maximum.reduce([seg(x, y, 14, 33, 88, 29, 6.5, 4, 5), seg(x, y, 13, 33, 40, 9, 5.5, 3, 6), seg(x, y, 13, 33, 42, 56, 5.5, 3, 7)]))

# 전투 버튼: 먹물 방울과 붓으로 그린 원
x, y = grid(132, 132)
x, y = (x - 0.5) * 2, (y - 0.5) * 2
r, th = np.hypot(x, y), np.arctan2(y, x)
cx, cy = np.cos(th) * 3 + 20, np.sin(th) * 3 + 20
blot = 1 - smooth(-0.012, 0.012, r - 0.86 - 0.13 * (noise(cx, cy, 13) - 0.5) - 0.05 * (noise(cx * 4, cy * 4, 14) - 0.5))
INK, PAPER, GLOW, RUST = (21, 25, 28), (236, 234, 223), (47, 224, 200), (201, 80, 44)
save('blot-ink', blot * 0.86, INK)
save('blot-glow', blot, GLOW)
save('blot-rust', blot, RUST)
turn = ((th - 0.9) % (2 * np.pi)) / (2 * np.pi)
wide = 0.085 - 0.045 * turn + 0.02 * noise(turn * 12, turn * 0, 17)
off = np.abs(r - 0.88 + 0.03 * np.sin(th * 2 + 1) + 0.02 * turn) - wide
hair = noise(turn * 9, r * 58, 18)
dry = smooth(0.45, 1.0, turn)
ring = (1 - smooth(-0.012, 0.012, off)) * smooth(dry * 0.85 - 0.14, dry * 0.85, hair)
save('ring-glow', ring, GLOW)
save('ring-paper', ring, PAPER)
