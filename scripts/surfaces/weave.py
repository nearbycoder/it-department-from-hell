"""Draws the office's own materials: carpet, ceiling tile and partition cloth. All are original.

python3 scripts/surfaces/weave.py    writes web/surfaces/{carpet,tile,cloth}.webp

Every picture repeats at its edges, and shows one carpet tile (57 cm), one ceiling tile (61 cm) or 40 cm of cloth.
"""
import pathlib
import numpy as np
from PIL import Image

out = pathlib.Path(__file__).resolve().parents[2] / "web" / "surfaces"
out.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(1997)


def noise(n, cells, seed):
    """Smooth value noise that repeats."""
    g = np.random.default_rng(seed).random((cells, cells))
    t = np.arange(n) / n * cells
    i = np.floor(t).astype(int)
    f = t - i
    f = f * f * (3 - 2 * f)
    a, b = i % cells, (i + 1) % cells
    top = g[np.ix_(a, a)] * (1 - f)[None, :] + g[np.ix_(a, b)] * f[None, :]
    low = g[np.ix_(b, a)] * (1 - f)[None, :] + g[np.ix_(b, b)] * f[None, :]
    return top * (1 - f)[:, None] + low * f[:, None]


def save(name, rgb, quality):
    Image.fromarray((np.clip(rgb, 0, 1) * 255 + 0.5).astype(np.uint8)).save(out / f"{name}.webp", quality=quality, method=6)
    print(name, (out / f"{name}.webp").stat().st_size // 1024, "KB")


def hexed(*codes):
    return np.array([[(c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255] for c in codes])


# Loop pile. Rows of tufts, each a small dome of yarn; the colour changes along a row in short runs.
N, ROW, LOOP = 1024, 8, 10.24
rows, loops = N // ROW, 100
yarn = hexed(0x4B4F55, 0x3E4349, 0x565B60, 0x35393F, 0x3F6B70, 0x8A5A3C)
run = np.zeros((rows, loops), int)
for r in range(rows):
    k = 0
    while k < loops:
        long = int(rng.integers(2, 9))
        run[r, k : k + long] = rng.choice(6, p=[0.33, 0.27, 0.17, 0.155, 0.055, 0.02])
        k += long
shade = 0.80 + 0.36 * rng.random((rows, loops))
y, x = np.mgrid[0:N, 0:N]
r = y // ROW
along = (x / N * loops + (r % 2) * 0.5) % loops
l = along.astype(int)
u, v = along - l - 0.5, (y % ROW + 0.5) / ROW - 0.5
lean = (rng.random((rows, loops)) - 0.5) * 0.35
dome = np.clip(1 - ((u + v * lean[r, l]) / 0.56) ** 2 - (v / 0.60) ** 2, 0, 1) ** 0.5
fibre = 0.90 + 0.20 * noise(N, 512, 5)
rgb = yarn[run[r, l]] * (shade[r, l] * (0.22 + 0.90 * dome) * (1.0 - 0.18 * v) * fibre)[..., None]
rgb *= (0.90 + 0.20 * noise(N, 6, 9))[..., None]
edge = np.minimum(np.minimum(x, N - 1 - x), np.minimum(y, N - 1 - y))
rgb *= (0.45 + 0.55 * np.clip(edge / 5, 0, 1))[..., None]
save("carpet", rgb, 84)

# Mineral fibre: a rolled white face with fissures and pinholes, cut back round the edge to sit in its grid.
face = 0.835 + 0.05 * (noise(N, 90, 11) - 0.5) + 0.07 * (noise(N, 256, 12) - 0.5) + 0.03 * (noise(N, 9, 13) - 0.5)
dark = np.zeros((N, N))
for _ in range(1500):  # fissures
    px, py, a = rng.random() * N, rng.random() * N, rng.normal(0.35, 0.5)
    long, wide = rng.integers(5, 26), rng.uniform(0.9, 2.6)
    for s in range(long):
        px += np.cos(a) * 1.4
        py += np.sin(a) * 1.4
        a += rng.normal(0, 0.30)
        w = wide * np.sin((s + 0.5) / long * np.pi)
        k = int(np.ceil(w)) + 1
        yy, xx = np.mgrid[-k : k + 1, -k : k + 1]
        spot = np.clip(w + 0.6 - np.hypot(xx, yy), 0, 1)
        at = np.ix_((int(py) + np.arange(-k, k + 1)) % N, (int(px) + np.arange(-k, k + 1)) % N)
        dark[at] = np.maximum(dark[at], spot)
for _ in range(5200):  # pinholes
    px, py, w = rng.integers(0, N), rng.integers(0, N), rng.uniform(0.5, 1.5)
    yy, xx = np.mgrid[-2:3, -2:3]
    at = np.ix_((py + np.arange(-2, 3)) % N, (px + np.arange(-2, 3)) % N)
    dark[at] = np.maximum(dark[at], np.clip(w + 0.4 - np.hypot(xx, yy), 0, 1) * 0.8)
lit = np.roll(dark, (-1, -1), (0, 1)) - np.roll(dark, (1, 1), (0, 1))
grey = face * (1 - 0.62 * dark) + 0.10 * lit
step = np.clip((edge - 22) / 9, 0, 1)
grey *= 0.70 + 0.30 * step
grey[edge < 22] *= 0.93
save("tile", grey[..., None] * np.array([1.0, 0.988, 0.955]), 82)

# Cloth: two threads up, two across, in a mixture of greys with a green one through it.
M, T = 512, 4
cells = M // T
y, x = np.mgrid[0:M, 0:M]
i, j = x // T, y // T
over = ((i // 2 + j // 2) % 2).astype(float)
u, v = (x % T + 0.5) / T - 0.5, (y % T + 0.5) / T - 0.5
round_ = np.where(over > 0, 1 - (u / 0.62) ** 2, 1 - (v / 0.62) ** 2)
thread = hexed(0x7C8785, 0x6A7675, 0x8E9793, 0x5B6A66)
warp, weft = rng.integers(0, 4, cells), rng.integers(0, 4, cells)
rgb = np.where(over[..., None] > 0, thread[warp[i]], thread[weft[j]])
tone = 0.86 + 0.28 * rng.random((cells, cells))
rgb = rgb * (tone[j, i] * (0.40 + 0.66 * round_) * (0.93 + 0.14 * noise(M, 128, 3)))[..., None]
save("cloth", rgb, 84)
