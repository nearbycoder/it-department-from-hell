"""Builds the people who work here from the CC0 MakeHuman base mesh, shapes, skins, hair and clothes.

    blender -b --factory-startup --python scripts/people/build.py -- SOURCES OUT [ids...] [--sheet picture.png]

SOURCES holds `assets` (the makehuman_system_assets pack), `data` (mpfb2's src/mpfb/data) and `pylib`
(Pillow for Blender's Python). See README.md here for where to get them. For everyone it writes
NN.bin (a mesh, its skeleton, weights and thirteen expressions) and NN.webp (everything they wear).
"""
import glob, gzip, json, math, os, struct, sys
args = sys.argv[sys.argv.index('--') + 1:]
HERE = os.path.dirname(os.path.abspath(__file__))
SRC, OUT = args[0], args[1]
sys.path[:0] = [os.path.join(SRC, 'pylib'), HERE]
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from mathutils.bvhtree import BVHTree
from mathutils import Vector
from cast import CAST, rgb
from thin import thin

ATLAS = (2048, 1024)
DATA, ASSETS = os.path.join(SRC, 'data'), os.path.join(SRC, 'assets')

# ── The base mesh, its shapes and its weights ─────────────────────────────────────────────────────

def read_obj(path):
    V, T, F, G, g = [], [], [], [], ''
    for line in open(path):
        p = line.split()
        if not p: continue
        if p[0] == 'v': V.append([float(x) for x in p[1:4]])
        elif p[0] == 'vt': T.append([float(x) for x in p[1:3]])
        elif p[0] == 'g': g = p[1] if len(p) > 1 else ''
        elif p[0] == 'f':
            c = [[int(y) if y else 1 for y in x.split('/')[:2]] for x in p[1:]]
            F.append([(a[0] - 1, (a[1] if len(a) > 1 else 1) - 1) for a in c]); G.append(g)
    return np.array(V), np.array(T if T else [[0, 0]]), F, G

BASE, BASE_UV, BASE_F, BASE_G = read_obj(os.path.join(DATA, '3dobjs/base.obj'))
JOINT = {}
for f, g in zip(BASE_F, BASE_G):
    if g.startswith('joint-'): JOINT.setdefault(g, set()).update(a for a, _ in f)
JOINT = {k: np.array(sorted(v)) for k, v in JOINT.items()}

_targets = {}
def target(name):
    if name not in _targets:
        rows = [l.split() for l in gzip.open(os.path.join(DATA, 'targets', name + '.target.gz'), 'rt') if l.strip() and l[0] != '#']
        _targets[name] = (np.array([int(r[0]) for r in rows], int), np.array([[float(x) for x in r[1:4]] for r in rows], float).reshape(-1, 3))
    return _targets[name]
def add(V, name, much):
    names = [name]
    if name[0] == '+':
        d, n = name[1:].split('/'); names = [d + '/l-' + n, d + '/r-' + n]
    for n in names:
        i, d = target(n); V[i] += d * much
def moved(name):
    """How far a shape moves every vertex, as a mask from 0 to 1."""
    V = np.zeros_like(BASE); add(V, name, 1.0); m = np.linalg.norm(V, axis=1); return m / m.max()

def body(p):
    V = BASE.copy()
    sex = 'male' if p['male'] else 'female'
    old = max(0.0, (p['age'] - .5) * 2); ages = [('young', 1 - old), ('old', old)] if p['age'] >= .5 else [('young', 1 - (0.5 - p['age']) * .7), ('child', (0.5 - p['age']) * .7)]
    def part(x, names): return [(names[0], 1 - x * 2), (names[1], x * 2)] if x < .5 else [(names[1], 2 - x * 2), (names[2], x * 2 - 1)]
    for age, a in ages:
        for race, r in p['race'].items():
            if a * r > 0: add(V, 'macrodetails/%s-%s-%s' % (race, sex, age), a * r)
        for m, mw in part(p['muscle'], ['minmuscle', 'averagemuscle', 'maxmuscle']):
            for w, ww in part(p['weight'], ['minweight', 'averageweight', 'maxweight']):
                if a * mw * ww > 0: add(V, 'macrodetails/universal-%s-%s-%s-%s' % (sex, age, m, w), a * mw * ww)
    for name, much in p['shape'].items(): add(V, name, much * 1.35)
    return V

FACES = [  # What a face can do. Every one is a sum of small muscles.
    ('blink', {'eye-left-closure': 1, 'eye-right-closure': 1}),
    ('wide', {'eye-left-opened-up': 1, 'eye-right-opened-up': 1}),
    ('brow_up', {'eyebrows-left-up': .9, 'eyebrows-right-up': .9, 'eyebrows-left-extern-up': .5, 'eyebrows-right-extern-up': .5}),
    ('brow_down', {'eyebrows-left-down': 1.2, 'eyebrows-right-down': 1.2, 'nose-compression': .5}),
    ('worry', {'eyebrows-left-inner-up': 1.2, 'eyebrows-right-inner-up': 1.2}),
    ('smile', {'mouth-corner-puller': 1.0, 'mouth-elevation': .5}),
    ('frown', {'mouth-depression': .9, 'mouth-depression-retraction': .5}),
    ('open', {'mouth-open': 1}),
    ('teeth', {'mouth-upward-retraction': .8, 'mouth-parling': .9}),
    ('oo', {'mouth-pursing': .9, 'mouth-protusion': .6}),
    ('ee', {'mouth-retraction': .9, 'mouth-part-later': .5}),
    ('sneer', {'nose-left-elevation': 1, 'nose-right-elevation': 1, 'nose-left-dilatation': .8, 'nose-right-dilatation': .8}),
    ('squint', {'eye-left-slit': 1, 'eye-right-slit': 1}),
]

FINGERS = ['index', 'middle', 'ring', 'pinky', 'thumb']
SIDE = ['clavicle', 'upperarm', 'lowerarm', 'hand'] + ['%s_%02d' % (f, i) for f in FINGERS for i in (1, 2, 3)]
BONES = ['hip', 'chest', 'neck', 'head', 'eye_l', 'eye_r'] + [b + '_' + s for s in 'lr' for b in SIDE]
HEADS = {'hip': 'joint-spine-4', 'chest': 'joint-spine-3', 'neck': 'joint-neck', 'head': 'joint-head', 'eye_l': 'joint-l-eye', 'eye_r': 'joint-r-eye'}
for s in 'lr':
    HEADS.update({'clavicle_' + s: 'joint-%s-clavicle' % s, 'upperarm_' + s: 'joint-%s-shoulder' % s, 'lowerarm_' + s: 'joint-%s-elbow' % s, 'hand_' + s: 'joint-%s-hand' % s})
    for f, n in zip(FINGERS, (2, 3, 4, 5, 1)):
        for i in (1, 2, 3): HEADS['%s_%02d_%s' % (f, i, s)] = 'joint-%s-finger-%d-%d' % (s, n, i)
INTO = {'Root': 'hip', 'pelvis': 'hip', 'spine_01': 'hip', 'spine_02': 'chest', 'spine_03': 'chest', 'neck_01': 'neck'}
WEIGHT = np.zeros((len(BASE), len(BONES)))
for name, rows in json.load(open(os.path.join(DATA, 'rigs/standard/weights.game_engine.json')))['weights'].items():
    b = INTO.get(name, name if name in BONES else 'hip'); r = np.array(rows)
    if len(r): np.add.at(WEIGHT[:, BONES.index(b)], r[:, 0].astype(int), r[:, 1])
# The helpers that clothes hang on have weights of their own only in part. Borrow the nearest skin's.
bare = np.where(WEIGHT.sum(1) < .01)[0]
skin_v = np.array(sorted({a for f, g in zip(BASE_F, BASE_G) if g == 'body' for a, _ in f}))
for chunk in np.array_split(bare, 40):
    if len(chunk): WEIGHT[chunk] = WEIGHT[skin_v[((BASE[chunk][:, None] - BASE[skin_v][None]) ** 2).sum(2).argmin(1)]]
WEIGHT /= np.maximum(WEIGHT.sum(1, keepdims=True), 1e-6)

# ── Pieces: anything that is fitted to a body ─────────────────────────────────────────────────────

class Piece:
    """Vertices that hang on three vertices of the body each, with triangles, a picture and a layer."""
    def __init__(s, name, idx, w, off, uv, tri, image, hair=False, scale=1.0, bone=None, normals=None, masks=False, shrink=1.0):
        s.name, s.idx, s.w, s.off, s.uv, s.tri, s.image, s.hair, s.scale, s.bone, s.normals, s.masks = name, idx, w, off, uv, tri, image, hair, scale, bone, normals, masks
    def at(s, V): return (V[s.idx] * s.w[:, :, None]).sum(1) + s.off

def split(faces, keep=None):
    """Triangles over (place, picture) pairs."""
    seen, pairs, tris = {}, [], []
    for f in faces:
        ids = []
        for c in f:
            if c not in seen: seen[c] = len(pairs); pairs.append(c)
            ids.append(seen[c])
        for k in range(1, len(ids) - 1): tris.append((ids[0], ids[k], ids[k + 1]))
    return np.array(pairs, int).reshape(-1, 2), np.array(tris, int).reshape(-1, 3)

def read_clo(folder):
    path = glob.glob(os.path.join(folder, '*.mhclo'))[0]
    rows, gone, scale, mode = [], set(), {}, ''
    for line in open(path):
        p = line.split()
        if not p or p[0][0] == '#': continue
        if p[0] in ('x_scale', 'y_scale', 'z_scale'): scale[p[0][0]] = (int(p[1]), int(p[2]), float(p[3]))
        elif p[0] == 'verts': mode = 'v'
        elif p[0] == 'delete_verts': mode = 'd'
        elif p[0] == 'obj_file': obj = p[1]
        elif mode == 'v' and (p[0].isdigit()):
            if len(p) == 1: rows.append((int(p[0]),) * 3 + (1, 0, 0, 0, 0, 0))
            else: rows.append(tuple(int(x) for x in p[:3]) + tuple(float(x) for x in p[3:9]))
        elif mode == 'd':
            t = line.split(); i = 0
            while i < len(t):
                if i + 2 < len(t) and t[i + 1] == '-': gone.update(range(int(t[i]), int(t[i + 2]) + 1)); i += 3
                else: gone.add(int(t[i])); i += 1
    r = np.array(rows)
    return r[:, :3].astype(int), r[:, 3:6], r[:, 6:9], scale, gone, read_obj(os.path.join(folder, obj))

def fitted(folder, V, keep=None, **more):
    idx, w, off, scale, gone, (OV, OT, OF, _) = read_clo(folder)
    s = np.array([abs(V[scale[a][0]][k] - V[scale[a][1]][k]) / scale[a][2] if a in scale else 1 for k, a in enumerate('xyz')])
    off = off * s
    P = (V[idx] * w[:, :, None]).sum(1) + off
    pairs, tri = split([f for f in OF if keep is None or all(keep(P[a]) for a, _ in f)])
    a = pairs[:, 0]
    return Piece(os.path.basename(folder), idx[a], w[a], off[a], OT[pairs[:, 1]], tri, None, **more), gone

def loose(V, P, tri, uv, hang=None, **more):
    """A thing with places of its own, hung on the nearest vertices of the body so that it follows them."""
    P = np.asarray(P, float); near = hang if hang is not None else np.array([skin_v[((V[skin_v] - q) ** 2).sum(1).argmin()] for q in P])
    idx = np.stack([near] * 3, 1); w = np.zeros((len(P), 3)); w[:, 0] = 1
    return Piece(more.pop('name', 'thing'), idx, w, P - V[near], np.asarray(uv, float), np.asarray(tri, int).reshape(-1, 3), more.pop('image', None), **more)

class Model:
    """Little hard things: frames, beads, headsets. Everything takes one flat colour from a swatch."""
    def __init__(s): s.P, s.T, s.U = [], [], []
    def add(s, P, T, c):
        n = len(s.P); s.P += [tuple(p) for p in P]; s.T += [tuple(i + n for i in t) for t in T]; s.U += [c] * len(P)
    def tube(s, path, r, c, closed=False, sides=6, flat=1.0, up=(0, 1, 0)):
        path = np.asarray(path, float); n = len(path); P, T = [], []
        for i in range(n):
            a, b = path[(i - 1) % n] if closed or i else path[0], path[(i + 1) % n] if closed or i < n - 1 else path[-1]
            t = b - a; t /= np.linalg.norm(t) + 1e-9
            u = np.array(up, float); u -= t * u.dot(t); u /= np.linalg.norm(u) + 1e-9; v = np.cross(t, u)
            rr = r[i] if hasattr(r, '__len__') else r
            for k in range(sides):
                q = k / sides * math.tau; P.append(path[i] + (u * math.cos(q) + v * math.sin(q) * flat) * rr)
        for i in range(n if closed else n - 1):
            for k in range(sides):
                a, b, d, e = i * sides + k, i * sides + (k + 1) % sides, (i + 1) % n * sides + k, (i + 1) % n * sides + (k + 1) % sides
                T += [(a, b, e), (a, e, d)]
        if not closed:
            for ring, turn in ((0, 1), ((n - 1) * sides, -1)):
                for k in range(1, sides - 1): T.append((ring, ring + k + 1, ring + k)[::turn] if turn > 0 else (ring, ring + k, ring + k + 1))
        s.add(P, T, c)
    def ball(s, at, r, c, n=8, m=6):
        at = np.asarray(at, float); r = np.broadcast_to(r, 3); P, T = [], []
        for j in range(m + 1):
            for i in range(n):
                a, b = i / n * math.tau, j / m * math.pi
                P.append(at + r * [math.sin(b) * math.cos(a), math.cos(b), math.sin(b) * math.sin(a)])
        for j in range(m):
            for i in range(n):
                a, b, d, e = j * n + i, j * n + (i + 1) % n, (j + 1) * n + i, (j + 1) * n + (i + 1) % n
                T += [(a, b, e), (a, e, d)]
        s.add(P, T, c)
    def plate(s, loop, c):
        loop = [np.asarray(p, float) for p in loop]; mid = sum(loop) / len(loop)
        s.add([mid] + loop, [(0, i + 1, (i + 1) % len(loop) + 1) for i in range(len(loop))], c)

def ramp(image, dark, light, gamma=1.0):
    """Takes a picture's own light and shade and gives it another colour."""
    a = np.asarray(image.convert('RGBA'), float) / 255; l = a[..., :3].mean(2); m = a[..., 3] > .3
    lo, hi = np.percentile(l[m], [4, 97]) if m.any() else (0, 1); t = np.clip((l - lo) / max(hi - lo, .02), 0, 1) ** gamma
    d, h = np.array(rgb(dark)), np.array(rgb(light)); a[..., :3] = d + (h - d) * t[..., None]
    return Image.fromarray((a * 255).round().astype('uint8'), 'RGBA')

def strands(seed, dark, light, curl, w=256, h=256, n=120, thick=2.2):
    """Our own painted lock of hair: root at the top, thinning out to the tip."""
    r = np.random.RandomState(seed); S = 2; im = Image.new('RGBA', (w * S, h * S), rgb_byte(dark) + (0,)); d = ImageDraw.Draw(im)
    D, L = np.array(rgb(dark)), np.array(rgb(light))
    for i in range(n):
        x = w * (.12 + .76 * r.rand()); end = h * (.55 + .45 * r.rand()); ph, am, fr = r.rand() * 6.28, curl * (3 + r.rand() * 13), 1.5 + r.rand() * 3.5; lean = (r.rand() - .5) * w * .22
        shade = r.rand() ** 1.3; pts = []
        for k in range(26):
            t = k / 25; pts.append(((x + (w / 2 - x) * t * t * .35 + lean * t * t + am * math.sin(ph + fr * t * 6.28) * t ** .5) * S, end * t * S))
        for k in range(25):
            t = k / 25; c = D + (L - D) * min(1, shade * (.45 + .75 * t)); d.line(pts[k:k + 2], fill=tuple(int(255 * q) for q in c) + (255,), width=max(1, round(thick * S * (1 - t * .75))))
    return im.resize((w, h), Image.LANCZOS)
def rgb_byte(h): return (h >> 16 & 255, h >> 8 & 255, h & 255)

def cards(V, N, roots, flow, long, wide, seed, image, name, lift=.0, curve=.35, rows=3, jitter=.25, **more):
    """Little curved ribbons of hair planted on the skin."""
    r = np.random.RandomState(seed); P, T, U, H, M = [], [], [], [], []
    for i in roots:
        n = N[i]; d = np.array(flow(V[i], n), float) + (r.rand(3) - .5) * jitter * 2; d -= n * d.dot(n) * .9; d /= np.linalg.norm(d) + 1e-9
        s = np.cross(n, d); L, W = long * (.7 + .6 * r.rand()), wide * (.7 + .6 * r.rand()); base = len(P); spin = r.rand() * 1.2 - .6
        s = s * math.cos(spin) + n * math.sin(spin) * .5
        c0 = r.randint(0, 2) * .5; flip = r.rand() < .5
        for k in range(rows + 1):
            t = k / rows; c = V[i] + n * (lift + L * curve * math.sin(t * 2.2)) + d * L * t
            for e in (-1, 1):
                P.append(c + s * e * W * .5 * (1 - .3 * t)); U.append((c0 + .5 * ((e > 0) != flip) * .98 + .005, 1 - t * .98 - .01)); H.append(i); M.append(n * .75 + d * .1 + s * e * .3)
        for k in range(rows):
            a = base + k * 2; T += [(a, a + 1, a + 3), (a, a + 3, a + 2)]
    M = np.array(M); M /= np.linalg.norm(M, axis=1, keepdims=True)
    return loose(V, P, T, U, np.array(H), name=name, image=image, hair=True, bone='head', normals=M, **more)

# ── Colour ────────────────────────────────────────────────────────────────────────────────────────

def picture(folder, name=None):
    return Image.open(sorted(glob.glob(os.path.join(ASSETS, folder, name or '*diffuse*.png')))[0])
def paint(image, gain):
    a = np.asarray(image.convert('RGB'), float) / 255
    if isinstance(gain, tuple): a = np.clip(a * np.array(gain), 0, 1)
    else:
        l = a.mean(2, keepdims=True); mid = np.median(l[l > .02]); a = np.clip(np.array(rgb(gain)) * (l / mid) ** .9, 0, 1)
    return Image.fromarray((a * 255).astype('uint8'), 'RGB')

# ── One person ────────────────────────────────────────────────────────────────────────────────────

def normals(P, tri):
    n = np.cross(P[tri[:, 1]] - P[tri[:, 0]], P[tri[:, 2]] - P[tri[:, 0]]); out = np.zeros_like(P)
    for k in range(3): np.add.at(out, tri[:, k], n)
    return out / np.maximum(np.linalg.norm(out, axis=1, keepdims=True), 1e-12)

def person(p):
    V = body(p) * .1
    ground = V[skin_v][:, 1].min(); V[:, 1] -= ground
    race = max(p['race'], key=p['race'].get)
    shapes = []
    for _, parts in FACES:
        M = np.zeros_like(V)
        for n, much in parts.items(): add(M, 'expression/units/%s/%s' % (race, n), much * .1)
        shapes.append(M)
    J = np.array([V[JOINT[HEADS[b]]].mean(0) for b in BONES])
    waist = J[0][1] - .06
    tri_all = np.array([(f[0][0], f[k][0], f[k + 1][0]) for f, g in zip(BASE_F, BASE_G) if g == 'body' for k in range(1, len(f) - 1)])
    N = normals(V, tri_all)
    eye = (J[4] + J[5]) / 2; head = J[3]; half = abs(J[4][0] - J[5][0]) / 2
    pieces, hidden = [], set()

    # Clothes, cut off below the table.
    wear, gone = fitted(os.path.join(ASSETS, 'clothes', p['wear']), V, lambda q: q[1] > waist, scale=.34)
    hidden |= gone; img = picture('clothes/' + p['wear']).convert('RGB')
    if p.get('plain'):  # Without the print on the chest.
        a = np.asarray(img, float); l = a.mean(2); mid = np.median(l[(l > 30)]); blur = np.asarray(img.convert('L').filter(ImageFilter.GaussianBlur(9)), float)
        flat = np.clip(l, mid * .72, mid * 1.12); img = Image.fromarray(np.repeat(np.clip(flat, 0, 255)[..., None], 3, 2).astype('uint8'))
    wear.image = paint(img, p['cloth'])
    if p.get('tie'):
        a = np.asarray(img, float) / 255; h = a[..., 2] - a[..., 0]; l = a.mean(2); W = np.asarray(wear.image, float).copy()
        yy, xx = np.mgrid[:a.shape[0], :a.shape[1]]; s = a.shape[0] / 2048
        near = (xx < 1020 * s) & (xx > 690 * s) & (yy < 400 * s) & (xx < 850 * s) & (yy > 120 * s) & (l < .62)
        t = near & (h > .012); t = np.asarray(Image.fromarray((t * 255).astype('uint8')).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1.5)), float) / 255
        W = W * (1 - t[..., None]) + np.array(rgb(p['tie'])) * 255 * (.55 + l * 1.6)[..., None] * t[..., None]; white = (l > .55)[..., None]
        W = np.where(white, a * 255 * .93, W); wear.image = Image.fromarray(np.clip(W, 0, 255).astype('uint8'))
    pieces.append(wear)

    # Skin.
    keep = [f for f, g in zip(BASE_F, BASE_G) if g == 'body' and not all(a in hidden for a, _ in f) and all(V[a][1] > waist for a, _ in f)]
    pairs, tri = split(keep); i = pairs[:, 0]
    skin = Piece('skin', np.stack([i] * 3, 1), np.tile([1., 0, 0], (len(i), 1)), np.zeros((len(i), 3)), BASE_UV[pairs[:, 1]], tri, None, masks=True)
    img = picture('skins/' + p['skin']).convert('RGB'); a = np.asarray(img, float) / 255
    face = a[int(.42 * 2048):int(.60 * 2048), int(.79 * 2048):int(.86 * 2048)]; mean = np.median(face.reshape(-1, 3), 0)
    a = np.clip(a ** 1.06 * (np.array(rgb(p['tone'])) / mean ** 1.06), 0, 1); skin.image = Image.fromarray((a * 255).astype('uint8')); pieces.append(skin)

    lens = fitted(os.path.join(ASSETS, 'eyes/high-poly'), V, scale=.13)[0]; lens.name = 'eyes'
    P = lens.at(V); front = np.array([P[t][:, 2].mean() > (J[4] if P[t][:, 0].mean() > 0 else J[5])[2] + .001 for t in lens.tri]); lens.tri = lens.tri[front & ~((lens.uv[lens.tri][:, :, 0].min(1) > .86) & (lens.uv[lens.tri][:, :, 1].max(1) < .14))]
    lens.image = Image.open(os.path.join(ASSETS, 'eyes/materials', p['eyes'] + '_eye.png')).convert('RGB'); lens.bone = 'eyes'; pieces.append(lens)
    teeth = fitted(os.path.join(ASSETS, 'teeth/teeth_base'), V, scale=.10)[0]; teeth.bone = 'head'
    n = normals(teeth.at(V), teeth.tri); P = teeth.at(V); mid_y = (P[:, 1].min() + P[:, 1].max()) / 2; out_n = np.where((n * (P - P.mean(0))).sum(1, keepdims=True) < 0, -n, n); teeth.tri = np.array([t for t in teeth.tri if abs(n[t][:, 2].mean()) > .2 and P[t][:, 2].mean() > P[:, 2].max() - .024])
    img = picture('teeth/teeth_base', 'teeth.png').convert('RGB')
    if p.get('goldteeth'):
        a = np.asarray(img, float) / 255; white = np.clip((a[..., 1] - .42) * 5, 0, 1)[..., None]; g = np.array([.86, .60, .18]) * (a.mean(2, keepdims=True) ** 1.3 * 1.35); img = Image.fromarray((np.clip(a * (1 - white) + g * white, 0, 1) * 255).astype('uint8'))
    teeth.image = Image.fromarray((np.clip(np.asarray(img, float) / 255 * 1.22, 0, 1) * 255).astype('uint8')); pieces.append(teeth)
    tongue = fitted(os.path.join(ASSETS, 'tongue/tongue01'), V, scale=.08)[0]; tongue.bone = 'head'; tongue.off = tongue.off + [0, -.0045, -.004]; tongue.image = picture('tongue/tongue01', '*.png').convert('RGB'); pieces.append(tongue)


    Q = teeth.at(V); down = teeth.at(V + shapes[7]) - Q; teeth.off = teeth.off + np.where((np.abs(down[:, 1:2]) < .003), [0, -.0062, .0012], [0, -.0016, .001])
    teeth.tri = np.array([t for t in teeth.tri if np.abs(Q[t][:, 0]).max() < .0235])
    # Hair.
    hc = p.get('haircolor') or p.get('fringe') or p.get('beard')
    if p.get('hair'):
        crown = J[3] + [0, .07, 0]
        cut = (lambda q: q[2] > J[3][2] - .125 and q[1] > J[2][1] + .035) if p.get('nobraid') else (lambda q: q[1] > J[1][1])
        hair = fitted(os.path.join(ASSETS, 'hair', p['hair']), V, cut, scale=.27, hair=True)[0]; hair.bone = 'head'
        q = hair.at(V); big = p.get('hairsize', 1); hair.off = hair.off + (q - crown) * (big - 1) + [0, p.get('hairlift', 0), 0]
        if p.get('sweep'):
            q = hair.at(V); ahead = np.clip((q[:, 2] - (eye[2] - .035)) / .02, 0, 1) * np.clip((eye[1] + .062 - q[:, 1]) / .045, 0, 1); side = np.where(q[:, 0] < half * 1.1, -1, 1); wide = half * p['sweep']
            x = side * np.maximum(q[:, 0] * side, wide + (q[:, 0] * side + half * 1.1) * .16); hair.off[:, 0] += (x - q[:, 0]) * ahead; hair.off[:, 2] -= ahead * np.maximum(0, wide - q[:, 0] * side) * .38
        hair.image = ramp(picture('hair/' + p['hair']), *hc, gamma=.85); pieces.append(hair)
        q = hair.at(V); out = q - (J[3] + [0, .05, -.01]); out /= np.linalg.norm(out, axis=1, keepdims=True); n = normals(q, hair.tri); n = np.where((n * out).sum(1, keepdims=True) < 0, -n, n); n = n * .45 + out * .55; hair.normals = n / np.linalg.norm(n, axis=1, keepdims=True)
    lock = strands(p['id'], *(hc or (0, 0)), 1.0 if p.get('fringe') else .55)
    curly = strands(p['id'] + 40, *(hc or (0, 0)), 1.5)
    pair = Image.new('RGBA', (512, 256)); pair.paste(lock, (0, 0)); pair.paste(curly, (256, 0))
    r = np.random.RandomState(p['id'])
    if p.get('bun'):
        big, up, back = p['bun']; m = J[3] + [0, up + .055, back - .035]; P, T, U, M = [], [], [], []
        for s in range(3):  # Three turns of hair wound round each other.
            for i in range(37):
                a = i / 36 * math.tau; tilt = [.35, -.5, .1][s]; ring = big * [.62, .5, .3][s]; rr = big * [.46, .42, .44][s]
                c = np.array([math.cos(a) * ring, math.sin(a) * ring * math.sin(tilt) + [0, .012, .03][s] * big / .06, math.sin(a) * ring]); o = np.array([math.cos(a), 0, math.sin(a)])
                for k in range(10):
                    b = k / 9 * math.tau; n = o * math.cos(b) + np.array([0, 1, 0]) * math.sin(b); P.append(m + c + n * rr); M.append(n); U.append((.02 + .20 * k / 9 + .02, .30 + .22 * (i % 12) / 12 if (i // 12) % 2 == 0 else .52 - .22 * (i % 12) / 12))
            for i in range(36):
                for k in range(9): a = s * 370 + i * 10 + k; T += [(a, a + 1, a + 11), (a, a + 11, a + 10)]
        im = strands(p['id'] + 9, *hc, .12, n=420, thick=2.0); b = Image.new('RGBA', im.size, rgb_byte(hc[0]) + (255,)); b.alpha_composite(im); b = b.crop((64, 20, 192, 148)).rotate(90)
        pieces.append(loose(V, P, T, [((u - .02) / .22, v) for u, v in U], np.full(len(P), skin_v[((V[skin_v] - m) ** 2).sum(1).argmin()]), name='bun', image=b, hair=True, bone='head', normals=np.array(M), scale=1.0))
    ears = V[skin_v][abs(V[skin_v][:, 0]) > np.abs(V[skin_v][(V[skin_v][:, 1] > eye[1] - .05) & (V[skin_v][:, 1] < eye[1] + .03)][:, 0]).max() - .012]; ears = ears[(ears[:, 1] > eye[1] - .09) & (ears[:, 1] < eye[1] + .05)]
    earx, eary, earz = np.abs(ears[:, 0]).max(), ears[:, 1].mean(), ears[:, 2].mean()
    lobe = lambda s: min((q for q in V[skin_v] if q[0] * s > earx * .80 and abs(q[1] - eary) < .06), key=lambda q: q[1])
    if p.get('flyaway'):
        sel = [i for i in skin_v if V[i][1] > eye[1] + .035 and V[i][2] < eye[2] + .0 and N[i][1] > -.2]
        pieces.append(cards(V, N, r.choice(sel, p['flyaway']), lambda q, n: n * .6 + np.array([q[0] * 4, .6, -.3]), .085, .013, 5, lock.resize((512, 256)), 'wisps', lift=.006, curve=.85, jitter=.8, scale=.4))
    if p.get('fringe'):
        def side(i):
            q = V[i]; return eary + .002 < q[1] + .02 < eary + .085 - max(0, (q[2] - earz)) * .7 and q[2] < earz + .028 and N[i][1] < .72 and not (abs(q[0]) > earx * .84 and abs(q[1] - eary) < .032 and abs(q[2] - earz) < .03)
        sel = [i for i in skin_v if V[i][1] > eary - .05 and side(i)]; sel += [i for i in skin_v if eary - .055 < V[i][1] <= eary + .02 and V[i][2] < earz - .03]
        pieces.append(cards(V, N, r.choice(sel, 330), lambda q, n: np.array([n[0] * .5, -.55, -.75]), .046, .030, 3, pair, 'fringe', lift=.002, curve=.40, jitter=.5, scale=.5))
        pieces.append(cards(V, N, r.choice([i for i in skin_v if N[i][1] > .75 and V[i][1] > eye[1] + .07 and V[i][2] < eye[2] - .02], 16), lambda q, n: np.array([.9, .1, -.5]), .085, .02, 6, pair, 'last few', lift=.003, curve=.22, jitter=.4, scale=.5))
    lips = np.clip(moved('mouth/mouth-lowerlip-volume-incr') + moved('mouth/mouth-upperlip-volume-incr') , 0, 1)
    mouth = V[skin_v][lips[skin_v] > .5].mean(0); mw = np.abs(V[skin_v][lips[skin_v] > .5][:, 0]).max()
    lips = lips * np.exp(-((V[:, 1] - mouth[1]) / .0135) ** 4)
    nose = V[skin_v][(np.abs(V[skin_v][:, 0]) < .006) & (V[skin_v][:, 1] > mouth[1] + .012) & (V[skin_v][:, 1] < eye[1])]; nose = nose[nose[:, 2].argmax()]
    def jaw(q):  # Where a beard grows.
        x, y, z = abs(q[0]), q[1], q[2]
        if y > eye[1] - .028 or z < earz + .012 or y < J[3][1] - .045: return 0
        line = nose[1] - .018 + max(0, x - mw * .9) * .42; s = np.clip((line - y) / .010, 0, 1)
        return float(s)
    beard = np.array([jaw(q) for q in V]) * np.clip(1 - (lips - .40) * 5, 0, 1) * (N[:, 2] > -.35)
    if p.get('beard'):
        down = pair.copy(); sel = [i for i in skin_v if beard[i] > .75]
        flow = lambda q, n: np.array([q[0] * 2.5, -1.0 if q[1] > mouth[1] - .02 else -.7, .35])
        pieces.append(cards(V, N, r.choice(sel, 520), flow, .034, .024, 3, down, 'beard', lift=.001, curve=.42, jitter=.35, scale=.5))
        low = [i for i in sel if V[i][1] < mouth[1] - .014 and N[i][2] > -.2] or sel
        pieces.append(cards(V, N, r.choice(low, 170), flow, .052, .028, 4, down, 'beard2', lift=.004, curve=.38, jitter=.3, scale=.5))
    if p.get('moustache'):
        sel = [i for i in skin_v if mouth[1] + .006 < V[i][1] < nose[1] - .006 and abs(V[i][0]) < mw * 1.0 and V[i][2] > mouth[2] - .02 and lips[i] < .75]
        pieces.append(cards(V, N, r.choice(sel, 210), lambda q, n: np.array([np.sign(q[0] + 1e-5) * (.35 + abs(q[0]) * 16), -.8, .25]), .030, .020, 3, pair, 'moustache', lift=.002, curve=.45, jitter=.25, scale=.5))
    brow = fitted(os.path.join(ASSETS, 'eyebrows', p['brow']), V, scale=.34, hair=True, bone='head')[0]; c = p['browcolor']; brow.image = ramp(picture('eyebrows/' + p['brow'], '*.png'), c, c); brow.off = brow.off + [0, 0, .0006]; pieces.append(brow)
    lash = fitted(os.path.join(ASSETS, 'eyelashes', 'eyelashes01' if p['male'] else 'eyelashes02'), V, scale=.30, hair=True, bone='head')[0]; lash.image = ramp(picture('eyelashes/' + lash.name, '*.png'), 0x0c0909, 0x0c0909); pieces.append(lash)

    # Hard things.
    swatches, k = [], Model()
    def c(h):
        if h not in swatches: swatches.append(h)
        return swatches.index(h)
    if p.get('glasses'):
        kind, color, big = p['glasses']; col = c(color); fz = max(q[2] for q in V[skin_v] if abs(q[1] - eye[1]) < .016 and .4 * half < abs(q[0]) < 1.9 * half) + .007
        fz = max(fz, eye[2] + .016); w, h, y0 = half * .82 * big, .0205 * big, -.004
        rims = []
        for s in (1, -1):
            loop = []
            for i in range(28):
                a = i / 28 * math.tau; x, y = math.cos(a), math.sin(a)
                if kind == 'round': x, y = x * .96, y * 1.16
                elif kind == 'rect': f = lambda t: math.copysign(abs(t) ** .42, t); x, y = f(x), f(y) * .86
                elif kind == 'cat': f = lambda t: math.copysign(abs(t) ** .62, t); x, y = f(x), f(y) * .78; y += (.62 if y > 0 else .25) * max(0, x) ** 2.2; x *= 1.08
                elif kind == 'aviator': x = x * (1.10 + .12 * min(0, y)); y = y * .92 if y > 0 else y * 1.34
                loop.append((s * (half * 1.03 + x * w), eye[1] + y0 + y * h, fz - (half + x * w) ** 2 * 2.2 + (.0 if y > 0 else -.002)))
            rims.append(loop); thick = {'aviator': .0011, 'round': .0015 if color != 0x121317 else .0022, 'rect': .0027, 'cat': .0028}[kind]
            k.tube(loop, thick, col, True, 6, up=(0, 0, 1))
            if kind == 'aviator': k.plate(loop if s > 0 else loop[::-1], c(0x10151c))
            hinge = max(loop, key=lambda q: q[0] * s + q[1] * .4); ex = earx * .97
            k.tube([hinge, (s * (hinge[0] * s + .004), hinge[1], hinge[2] - .012), (s * ex * .97, eary + .030, earz + .02), (s * ex * .955, eary + .022, earz - .010), (s * ex * .95, eary - .002, earz - .022)], thick * .95, col, up=(1, 0, 0))
        a, b = [min(l, key=lambda q: abs(q[0]) - q[1] * .3) for l in rims]; k.tube([a, ((a[0] + b[0]) / 2, a[1] + .003, a[2] + .002), b], thick, col)
        if kind == 'aviator': k.tube([(a[0] * 1.6, a[1] + .012, a[2]), (b[0] * 1.6, b[1] + .012, b[2])], thick, col)
    if p.get('headset'):
        top = max([q[1] for q in V[skin_v]] + [q[1] for x in pieces if x.name == p.get('hair') and p['hair'] != 'afro01' for q in x.at(V) if abs(q[0]) < .03 and abs(q[2] - earz) < .03]) + .008; mid = (0, eary, earz + .004); wide = earx * 1.03; blk = c(0x15171b)
        arc = [(math.sin(a) * wide * (1.05 if abs(math.sin(a)) < .98 else 1), eary + max(0, math.cos(a)) * (top - eary), earz + .004) for a in np.linspace(-1.571, 1.571, 25)]
        k.tube(arc, .0065, blk, sides=6, flat=.35, up=(0, 0, 1))
        for s in ((1, -1) if p['headset'] == 2 or 1 else (1,)):
            k.ball((s * (earx + .008), eary, earz + .004), (.017, .038, .034), blk, 14, 8); k.ball((s * (earx + .021), eary, earz + .004), (.007, .024, .022), c(0x3a3e45), 12, 6)
        if p['headset'] == 1: k.tube([(-(earx + .014), eary - .02, earz + .02), (-(earx * .98), mouth[1] - .012, earz + .055), (-mw * 1.5, mouth[1] - .018, mouth[2] + .004)], .0021, blk); k.ball((-mw * 1.35, mouth[1] - .018, mouth[2] + .006), (.010, .0065, .0065), c(0x08090a))
    for s in (1, -1):
        q = lobe(s)
        if p.get('hoops'): R = p['hoops']; k.tube([(q[0] + s * .002, q[1] - R + math.cos(a) * R, q[2] + math.sin(a) * R) for a in np.linspace(0, math.tau, 24, endpoint=False)], .0017, c(0xd0a040), True, up=(1, 0, 0))
        if p.get('pearls'): k.ball((q[0] + s * .003, q[1] - .004, q[2] + .004), .0085, c(0xece4d6), 12, 8)
    if p.get('nosering'): q = nose + [.0, -.012, -.004]; k.tube([(q[0] + math.sin(a) * .0055, q[1] + math.cos(a) * .0055, q[2]) for a in np.linspace(.5, 5.8, 16)], .0008, c(0xc8ccd0), up=(0, 0, 1))
    if p.get('pencil'): a, b = np.array([-(earx - .004), eary + .030, earz + .055]), np.array([-(earx + .016), eary + .058, earz - .085]); k.tube([a, a + (b - a) * .92], .0036, c(0xd09a28)); k.tube([a + (b - a) * .92, b], .0037, c(0xc06a62)); k.tube([a + (a - b) * .06, a], [.0004, .0035], c(0xd9b98a))
    solid = lambda: BVHTree.FromPolygons([Vector(q) for x in pieces if not x.hair for q in x.at(V)], [tuple(int(i) + n for i in t) for x, n in zip([x for x in pieces if not x.hair], np.cumsum([0] + [len(x.idx) for x in pieces if not x.hair])) for t in x.tri])
    tree = solid()
    def front(x, y, out=.001):
        hit = tree.ray_cast(Vector((x, y, .6)), Vector((0, 0, -1))); return np.array(hit[0]) + [0, 0, out] if hit[0] else np.array([x, y, .1])
    if p.get('pearls'):
        n0 = J[2] + [0, .012, .012]
        for i in range(27):
            a = (i / 26 - .5) * 4.4; d = np.array([math.sin(a), -.30 * (math.cos(a) + .25), math.cos(a)]); d /= np.linalg.norm(d); hit = tree.ray_cast(Vector(n0 + d * .3), Vector(-d)); at = np.array(hit[0]) if hit[0] else n0 + d * .07; k.ball(at + d * .003, .0062, c(0xece4d6), 9, 6)
    if p.get('badge'):
        q = front(.085, J[1][1] + .145, .003); k.ball(q, (.024, .030, .004), c(0xc79a45), 7, 4); k.ball(q + [0, .002, .003], (.013, .015, .003), c(0x8d6a24), 10, 4)
        q = front(-.10, J[1][1] + .19, .016); k.ball(q, (.026, .038, .016), c(0x101216), 10, 6); k.tube([q + [.01, -.035, 0], q + [.03, -.11, .012], q + [-.02, -.20, -.01]], .0035, c(0x101216))
    # Everybody wears the badge.
    if not p.get('badge') and p['id'] not in (0, 8):
        y = J[1][1] + .045; q = front(0, y, .006); ny = J[2][1] + .010; blue = c(0x7a1f1c)
        for s in (1, -1):
            path = []
            for t in np.linspace(0, 1, 9): x, yy = s * (.004 + .058 * t ** .8), y + .055 + (ny - y - .075) * t; q2 = front(x, yy, .0025); path += [q2] if not path or q2[2] > path[-1][2] - .03 else []
            k.tube(path, .0042, blue, flat=.25, up=(1, 0, 0))
        card = [q + [sx * .029, sy * .044, .001 + .004 * (sy < 0)] for sx, sy in ((-1, 1), (1, 1), (1, -1), (-1, -1))]
        pieces.append(loose(V, card + [z - [0, 0, .003] for z in card], [(0, 3, 2), (0, 2, 1)], [(0, 1), (1, 1), (1, 0), (0, 0)] * 2, name='badge', image=badge(p), scale=1.0))
    if p.get('turtleneck'):
        n0, col = J[2], c(0x17181c); rings = []
        for h, out in ((-.030, .012), (-.010, .007), (.012, .0055), (.034, .0055), (.040, .0075), (.036, .010), (.010, .0105), (-.020, .013)):
            ring = []
            for i in range(24):
                a = i / 24 * math.tau; d = np.array([math.sin(a), 0, math.cos(a)]); o = n0 + [0, h + .012 * math.cos(a) * -1, .008]; hit = tree.ray_cast(Vector(o + d * .16), Vector(-d)); R = min(np.linalg.norm(np.array(hit[0]) - o) if hit[0] else .06, .078); ring.append(o + d * (R + out))
            rings.append(ring)
        P = [q for r_ in rings[4:] for q in r_]; T = [(j * 24 + i, j * 24 + (i + 1) % 24, (j + 1) * 24 + (i + 1) % 24) for j in range(3) for i in range(24)] + [(j * 24 + i, (j + 1) * 24 + (i + 1) % 24, (j + 1) * 24 + i) for j in range(3) for i in range(24)]
        k.add(P, [t[::-1] for t in T], col); k.plate([front(x, y, .004) for x, y in ((-.045, n0[1] - .015), (-.02, J[1][1] + .10), (0, J[1][1] + .05), (.02, J[1][1] + .10), (.045, n0[1] - .015))], col)
    if k.P:
        n = max(len(swatches), 1); im = Image.new('RGB', (n * 8, 8)); [im.paste(rgb_byte(h), (i * 8, 0, i * 8 + 8, 8)) for i, h in enumerate(swatches)]
        hard = loose(V, k.P, k.T, [((i + .5) / n, .5) for i in k.U], name='hard', image=im, scale=1.0)
        hard.bone = np.array([BONES.index('head') if q[1] > J[2][1] + .035 else -1 for q in hard.at(V)]); pieces.append(hard)

    # ── Fewer triangles ──
    act = np.zeros(len(V))
    for M in shapes: act = np.maximum(act, np.linalg.norm(M, axis=1))
    for x in pieces:
        q = x.at(V)
        if x is wear: goal = 3600
        elif x is skin:
            hand = WEIGHT[x.idx[:, 0]][:, 9:25].sum(1) + WEIGHT[x.idx[:, 0]][:, 28:].sum(1) > .5; care = 1 + 14 * np.clip(act[x.idx[:, 0]] / .004, 0, 1); care[(q[:, 2] < earz - .02) & ~hand] = .15
            face = ~hand[x.tri].any(1); a, b = thin(q, x.tri[face], 4600, care), thin(q, x.tri[~face], 2100); x.tri = np.concatenate([a, b]); continue
        elif x.name in ('eyes', 'teeth_base', 'tongue01', 'hard', p.get('hair')): goal = {'eyes': 420, 'teeth_base': 700, 'tongue01': 130, 'hard': 2600, 'afro01': 1700}.get(x.name, 2600)
        else: continue
        if len(x.tri) > goal: x.tri = thin(q, x.tri, goal)

    # ── Together ──
    solidP = [x for x in pieces if not x.hair] + [x for x in pieces if x.hair]
    # Leave out vertices that nothing uses any more.
    for x in solidP:
        used = np.unique(x.tri); back = np.full(len(x.idx), -1); back[used] = np.arange(len(used))
        x.idx, x.w, x.off, x.uv, x.tri = x.idx[used], x.w[used], x.off[used], x.uv[used], back[x.tri]
        if x.normals is not None: x.normals = x.normals[used]
        if isinstance(x.bone, np.ndarray): x.bone = x.bone[used]
    P = np.concatenate([x.at(V) for x in solidP]); start = np.cumsum([0] + [len(x.idx) for x in solidP])
    tri = np.concatenate([x.tri + s for x, s in zip(solidP, start)]); soft = next(s for x, s in zip(solidP, start) if x.hair)
    def shaped(W):
        # Over the seams of the picture as if there were none.
        out = []
        for x in solidP:
            if x.normals is not None: out.append(x.normals); continue
            q = x.at(W)
            if x.name == 'skin': out.append(normals(W, tri_all)[x.idx[:, 0]]); continue
            key = {}; same = np.array([key.setdefault(tuple(np.round(a * 4e4).astype(int)), i) for i, a in enumerate(x.at(V))]); n = normals(q, same[x.tri]); out.append(n[same])
        return np.concatenate(out)
    NN = shaped(V)
    bones = []
    for x in solidP:
        w = np.clip((WEIGHT[x.idx] * np.abs(x.w)[:, :, None]).sum(1), 0, None)
        if isinstance(x.bone, np.ndarray): hit = x.bone >= 0; w[hit] = 0; w[hit, x.bone[hit]] = 1
        elif x.bone == 'head': w[:] = 0; w[:, 3] = 1
        elif x.bone == 'eyes': w[:] = 0; s = x.at(V)[:, 0] > 0; w[s, 4] = 1; w[~s, 5] = 1
        bones.append(w)
    W = np.concatenate(bones); order = np.argsort(-W, 1)[:, :4]; much = np.take_along_axis(W, order, 1); much[much < .03] = 0; much /= much.sum(1, keepdims=True)
    morphs = []
    for M in shapes:
        fall = np.zeros(3) if M is not shapes[7] else (teeth.at(V + M) - teeth.at(V)).min(0)
        dP = np.concatenate([np.tile(fall, (len(x.idx), 1)) if x is tongue else x.at(V + M) - x.at(V) if x.name not in ('eyes', 'hard', 'badge', 'bun') and x is not wear and not (x.hair and x.name in ('wisps', 'fringe', p.get('hair'))) else np.zeros((len(x.idx), 3)) for x in solidP])
        hit = np.where(np.linalg.norm(dP, axis=1) > .00008)[0]; dN = shaped(V + M)[hit] - NN[hit]; morphs.append((hit, dP[hit], dN))

    # How much of the room every point can see.
    tree = BVHTree.FromPolygons([Vector(q) for q in P], [tuple(map(int, t)) for t in tri]); g = (1 + 5 ** .5) / 2; ao = np.ones(len(P)); rays = 40
    dirs = np.array([(math.cos(i / g * math.tau) * math.sqrt(1 - ((i + .5) / rays)), math.sin(i / g * math.tau) * math.sqrt(1 - ((i + .5) / rays)), math.sqrt((i + .5) / rays)) for i in range(rays)])
    for i in range(len(P)):
        if i >= soft and not any(s <= i < s + len(x.idx) for x, s in zip(solidP, start) if x.name in ('bun', p.get('hair'))): continue
        x = next(x for x, s in zip(reversed(solidP), reversed(start[:-1])) if i >= s)
        if x.name == 'eyes': ao[i] = .58 + .40 * np.clip((J[4][1] + .0035 - P[i][1]) / .006, 0, 1); continue
        if x.name in ('teeth_base', 'tongue01'): ao[i] = .55 + .40 * np.clip((P[i][2] - mouth[2] + .030) / .016, 0, 1); continue
        n = NN[i]; t = np.cross(n, [0, 1, 0] if abs(n[1]) < .9 else [1, 0, 0]); t /= np.linalg.norm(t); b = np.cross(n, t); o = P[i] + n * .0022; hits = 0.0
        for d in dirs:
            h = tree.ray_cast(Vector(o), Vector(t * d[0] + b * d[1] + n * d[2]), .16)
            if h[0]: hits += 1 - (h[3] / .16) ** .7 * .8
        ao[i] = 1 - hits / rays

    # Marks on the skin, by what lies under it.
    s = skin.idx[:, 0]; at = V[s]
    cheeks = np.exp(-(((np.abs(at[:, 0]) - half * 1.25) / .021) ** 2 + ((at[:, 1] - (nose[1] + .004)) / .019) ** 2)) * (at[:, 2] > earz + .03)
    tip = np.exp(-(((at - nose) / .013) ** 2).sum(1)); earm = (np.abs(at[:, 0]) > earx * .86) * (np.abs(at[:, 1] - eary) < .04) * 1.0
    lid = np.clip(moved('expression/units/%s/eye-left-closure' % race) + moved('expression/units/%s/eye-right-closure' % race), 0, 1)[s]
    scalp = np.maximum(np.clip((at[:, 1] - (eye[1] + .040)) / .02, 0, 1), np.clip((at[:, 1] - (eye[1] - .062)) / .01, 0, 1) * np.clip((np.abs(at[:, 0]) - half * 1.62) / .008, 0, 1)) * (at[:, 1] > eye[1] - .07) * (1 - np.clip((np.abs(at[:, 0]) - earx * .86) / .004, 0, 1) * (at[:, 1] < eary + .035))
    marks = dict(ao=ao[start[[x.name for x in solidP].index('skin')]:][:len(s)], flush=np.clip(cheeks + tip * .9 + earm * .7, 0, 1), lips=np.clip((lips[s] - .38) * 3, 0, 1), lids=np.clip(lid * 1.4 - .25, 0, 1) * (at[:, 1] > eye[1] + .002), beard=beard[s], scalp=scalp, brow=np.maximum(np.clip((at[:, 1] - (eye[1] + .019)) / .008, 0, 1), scalp), under=np.maximum(np.clip((at[:, 1] - (eye[1] + .080)) / .015, 0, 1), np.clip((earz - .004 - at[:, 2]) / .01, 0, 1) * (at[:, 1] > eary - .05)) * (np.abs(at[:, 0]) < earx * .9))

    atlas, places = pack(solidP)
    uv = np.concatenate([x.uv2 for x in solidP]); size = np.array(ATLAS)
    def spread(values, piece, fill):
        out = np.full((ATLAS[1], ATLAS[0]), fill, float); raster(out, piece.uv2 * size, piece.tri, values); return out
    art = np.asarray(atlas, float) / 255
    for x, a0 in zip(solidP, start):
        if x.hair and x.name not in ('bun', p.get('hair')): continue
        m = spread(ao[a0:a0 + len(x.idx)], x, np.nan); ok = ~np.isnan(m); f = np.where(ok, m, 1)
        dark = np.array([.30, .20, .18]) if x.name == 'skin' else np.array([.62, .60, .60]) if x.hair else np.array([.22, .22, .24]); f = np.clip(f * 1.12, 0, 1)[..., None]; art[..., :3] *= np.where(ok[..., None], dark + (1 - dark) * f, 1)
    def mark(name): m = spread(marks[name], skin, 0.0); return np.clip(m, 0, 1)[..., None]
    noise = np.random.RandomState(p['id']).rand(*art.shape[:2])
    def over(m, color, keep=.0): art[..., :3] = art[..., :3] * (1 - m) + m * (np.array(rgb(color)) * (1 - keep) + keep * art[..., :3])
    # The skins come shaved. Nobody here is.
    tone = np.array(rgb(p['tone'])); level = np.asarray(Image.fromarray(np.uint8(np.clip(art[..., :3].mean(2), 0, 1) * 255)).filter(ImageFilter.GaussianBlur(5)), float)[..., None] / 255
    # What is painted out takes the colour of the forehead next to it, or of the face where hair was painted over that too.
    def lit_half(zone):
        q = art[spread(zone, skin, 0.0) > .5][:, :3]; l = q.mean(1); return np.median(q[l >= np.median(l)], 0)
    fore = lit_half(np.exp(-(((at[:, 1] - eye[1] - .036) / .006) ** 2 + (at[:, 0] / (half * .9)) ** 2)) * (at[:, 2] > eye[2] - .01))
    face = lit_half(1.0 * (at[:, 2] > earz + .035) * (at[:, 1] > mouth[1] - .005) * (at[:, 1] < eye[1] + .018) * (np.abs(at[:, 0]) < half * 1.9))
    tone = fore if fore.mean() > face.mean() * .90 else face
    clean = tone * (.97 + .04 * noise[..., None]) * np.clip(level / tone.mean(), .96, 1.03)
    m = mark('scalp') if p.get('bald') else mark('brow') * np.clip((tone.mean() * .99 - level) / .13, 0, 1); art[..., :3] = art[..., :3] * (1 - m) + clean * m
    if p.get('hair'): over(mark('under') * .72, hc[0], .1)
    m = mark('flush') * p['flush'] * .42; art[..., :3] *= 1 - m * np.array([.02, .46, .44])
    if p.get('freckles'):
        im = Image.new('L', ATLAS, 0); d = ImageDraw.Draw(im); q = r.rand(9000, 3)
        for x, y, z in q: x, y, z = x * ATLAS[0], y * ATLAS[1], .7 + z * 1.6; d.ellipse((x - z, y - z, x + z, y + z), fill=int(70 + 110 * (z % 1)))
        zone = np.clip(spread(np.exp(-((at[:, 1] - nose[1] - .006) / .030) ** 2) * (at[:, 2] > earz + .02), skin, 0.0), 0, 1); over((np.asarray(im.filter(ImageFilter.GaussianBlur(.5)), float) / 255 * zone * .62)[..., None], 0x9a4a20)
    if p.get('lips'): over(mark('lips') * .62, p['lips'], .25)
    if p.get('lids'): over(mark('lids') * .5, p['lids'], .3)
    if p.get('stubble') or p.get('beard') or p.get('moustache'):
        grit = np.asarray(Image.fromarray((noise * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(.7)), float) / 255; grit = np.clip((grit - .36) * 4, 0, 1)[..., None]
        over(mark('beard') * p.get('stubble', .35) * (.30 + .45 * grit), p['browcolor'], .12)
    if p.get('vest'):
        pass
    # Alpha is spare on whatever is not hair. It says what a thing is made of: 1 cloth, .78 skin, .5 wet or polished.
    for x, a0 in zip(solidP, start):
        kind = .78 if x.name == 'skin' else .5 if x.name in ('eyes', 'teeth_base', 'tongue01', 'hard') else None
        if kind is None or x.hair: continue
        art[..., 3] = np.where(np.isnan(spread(np.ones(len(x.idx)), x, np.nan)), art[..., 3], kind)
    if 'lips' in marks: art[..., 3] -= mark('lips')[..., 0] * .10
    rgb8 = np.clip(art * 255, 0, 255).round().astype('uint8'); atlas = Image.fromarray(rgb8, 'RGBA')

    write(p, P, NN, uv, order, much, tri, soft, morphs, J)
    atlas.save(os.path.join(OUT, '%02d.webp' % p['id']), quality=84, method=6, exact=True)
    print('PERSON', p['name'], len(P), 'verts', len(tri), 'tris', 'hair from', soft, {x.name: len(x.tri) for x in solidP}, os.path.getsize(os.path.join(OUT, '%02d.bin' % p['id'])) // 1024, 'KB', os.path.getsize(os.path.join(OUT, '%02d.webp' % p['id'])) // 1024, 'KB', flush=True)
    return P, NN, uv, tri, soft, morphs, atlas, J

def badge(p):
    im = Image.new('RGB', (116, 176), (226, 222, 212)); d = ImageDraw.Draw(im); d.rectangle((0, 0, 116, 26), fill=(150, 34, 28)); d.rectangle((44, 6, 72, 12), fill=(30, 30, 34))
    face = Image.open(os.path.join(HERE, '../../assets/art/staff.png')).convert('RGB'); s = face.size[0] // 4; i = p['id']; im.paste(face.crop((i % 4 * s + 8, i // 4 * s + 8, i % 4 * s + s - 8, i // 4 * s + s - 8)).resize((92, 92), Image.LANCZOS), (12, 34))
    d.rectangle((18, 136, 98, 144), fill=(40, 42, 48))
    for y in (152, 160): d.rectangle((26, y, 90, y + 3), fill=(120, 118, 112))
    return im

def islands(x):
    """Groups of triangles that are joined up in the picture."""
    up = list(range(len(x.uv)))
    def root(a):
        while up[a] != a: up[a] = up[up[a]]; a = up[a]
        return a
    for a, b, c in x.tri: up[root(a)] = root(b); up[root(b)] = root(c)
    out = {}
    for t in x.tri: out.setdefault(root(t[0]), []).append(t)
    return [np.unique(v) for v in out.values()]

def pack(pieces):
    boxes = []
    for x in pieces:
        x.uv = np.stack([x.uv[:, 0], 1 - x.uv[:, 1]], 1); x.uv2 = np.zeros_like(x.uv); iw, ih = x.image.size; groups = islands(x)
        rects = []
        for g in groups: q = x.uv[g] * [iw, ih]; lo, hi = q.min(0), q.max(0); lo, hi = np.where(hi - lo < 1, lo - 1.5, lo), np.where(hi - lo < 1, hi + 1.5, hi); rects.append([*lo, *hi, [g]])
        merged = True  # Overlapping parts share their place.
        while merged:
            merged = False; out = []
            for r in rects:
                for o in out:
                    if r[0] < o[2] + 2 and o[0] < r[2] + 2 and r[1] < o[3] + 2 and o[1] < r[3] + 2: o[0], o[1], o[2], o[3] = min(o[0], r[0]), min(o[1], r[1]), max(o[2], r[2]), max(o[3], r[3]); o[4] += r[4]; merged = True; break
                else: out.append(r)
            rects = out
        for r in rects: boxes.append((x, r))
    k = 1.0
    while True:
        shelf, items = [], []
        for x, r in boxes:
            iw, ih = x.image.size; face = x.name == 'skin' and (r[3] - r[1]) > ih * .45 and r[0] > iw * .5
            s = .80 if face else .30 if x.name == 'skin' else x.scale if x.image.size[0] >= 512 or x.name not in ('hard', 'badge') else 1.0
            if not face and x.name not in ('hard', 'badge'): s *= k
            w, h = max(4, math.ceil((r[2] - r[0]) * s)), max(4, math.ceil((r[3] - r[1]) * s)); turn = h > w; items.append((x, r, w, h, turn, h if turn else w, w if turn else h))
        items.sort(key=lambda q: -q[6]); pad = 5; y, bad, places = pad, False, []; free = []
        rows = []
        for it in items:
            W, H = it[5], it[6]
            for row in rows:
                if row[2] >= H and row[0] + W + pad <= ATLAS[0]: places.append((it, row[0], row[1])); row[0] += W + pad; break
            else:
                if y + H + pad > ATLAS[1]: bad = True; break
                rows.append([pad + W + pad, y, H]); places.append((it, pad, y)); y += H + pad
        if not bad: break
        k *= .95
    out = Image.new('RGBA', ATLAS, (0, 0, 0, 255)); ImageDraw.Draw(out)
    for (x, r, w, h, turn, W, H), px, py in places:
        if not hasattr(x, 'art'): x.art = bleed(x.image.convert('RGBA')) if x.hair else x.image.convert('RGBA')
        im = x.art; iw, ih = im.size; m = 3; sx, sy = (r[2] - r[0]) / w, (r[3] - r[1]) / h
        cut = im.transform((w + 2 * m, h + 2 * m), Image.EXTENT, (r[0] - m * sx, r[1] - m * sy, r[2] + m * sx, r[3] + m * sy), Image.BICUBIC) if max(sx, sy) < 1.05 else crop(im, (r[0] - m * sx, r[1] - m * sy, r[2] + m * sx, r[3] + m * sy), (w + 2 * m, h + 2 * m))
        if turn: cut = cut.transpose(Image.ROTATE_90)
        if not x.hair: cut.putalpha(255)
        out.paste(cut, (px - m, py - m))
        g = np.concatenate(r[4]); q = (x.uv[g] * [iw, ih] - [r[0], r[1]]) / [sx, sy]
        if turn: q = np.stack([q[:, 1], w - q[:, 0]], 1)
        x.uv2[g] = (q + [px, py]) / ATLAS
    return out, places
def crop(im, box, size):
    a = Image.new('RGBA', (int(box[2] - box[0]) + 4, int(box[3] - box[1]) + 4)); a = im.crop((int(math.floor(box[0])), int(math.floor(box[1])), int(math.ceil(box[2])), int(math.ceil(box[3])))); return a.resize(size, Image.LANCZOS)
def bleed(im):
    """Colour under what cannot be seen, so that no edge fades to black."""
    a = np.asarray(im, float); al = a[..., 3:] / 255; c = a[..., :3] * al; w = al.copy(); out = a[..., :3].copy(); done = al[..., 0] > .5
    small = im.size; mean = c.sum((0, 1)) / max(w.sum(), 1); f = np.where(done[..., None], a[..., :3], 0)
    for r in (2, 6, 16):
        b = Image.fromarray(np.uint8(np.clip(c, 0, 255))).filter(ImageFilter.GaussianBlur(r)); v = Image.fromarray(np.uint8(al[..., 0] * 255)).filter(ImageFilter.GaussianBlur(r)); vv = np.asarray(v, float)[..., None] / 255; est = np.asarray(b, float) / np.maximum(vv, .02)
        new = (~done) & (vv[..., 0] > .03); f[new] = np.clip(est[new], 0, 255); done |= new
    f[~done] = mean; return Image.fromarray(np.uint8(np.concatenate([f, a[..., 3:]], 2)), 'RGBA')

def raster(out, q, tri, values):
    """Paints a number from every vertex over the triangles of the picture, a little past their edges."""
    H, W = out.shape
    for t in tri:
        a, b, c = q[t]; x0, y0 = np.floor(np.minimum(np.minimum(a, b), c)).astype(int) - 1; x1, y1 = np.ceil(np.maximum(np.maximum(a, b), c)).astype(int) + 1
        x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, W - 1), min(y1, H - 1); d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(d) < 1e-6 or x1 < x0 or y1 < y0: continue
        X, Y = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5); u = ((X - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (Y - a[1])) / d; v = ((b[0] - a[0]) * (Y - a[1]) - (X - a[0]) * (b[1] - a[1])) / d
        e = 1.2 / max(math.sqrt(abs(d)), 1); hit = (u > -e) & (v > -e) & (u + v < 1 + e)
        z = values[t[0]] * (1 - u - v) + values[t[1]] * u + values[t[2]] * v; part = out[y0:y1 + 1, x0:x1 + 1]; part[hit] = np.clip(z[hit], values[t].min(), values[t].max())

def write(p, P, N, uv, order, much, tri, soft, morphs, J):
    """Little-endian. Lengths first; places are tenths of a millimetre, directions 1/127."""
    split_at = int((tri.max(1) < soft).sum()); assert (tri[:split_at].max(1) < soft).all() and (tri[split_at:].min(1) >= soft).all()
    head = struct.pack('<8I', 0x4b4c4f46, len(P), len(tri) * 3, soft, split_at * 3, len(BONES), len(morphs), 0)
    b = [head, J.astype('<f4').tobytes(), struct.pack('<%dI' % len(morphs), *[len(m[0]) for m in morphs])]
    pad = lambda x: x + b'\0' * (-len(x) % 4); i16 = lambda a: pad(np.clip(np.round(a * 10000), -32767, 32767).astype('<i2').tobytes()); i8 = lambda a: pad(np.clip(np.round(a * 127), -127, 127).astype('i1').tobytes())
    b += [i16(P), i8(N), pad(np.clip(np.round(uv * 65535), 0, 65535).astype('<u2').tobytes()), pad(order.astype('u1').tobytes()), pad(np.round(much * 255).astype('u1').tobytes()), pad(tri.astype('<u2').tobytes())]
    for hit, dP, dN in morphs: b += [pad(hit.astype('<u2').tobytes()), i16(dP), i8(dN / 2)]
    open(os.path.join(OUT, '%02d.bin' % p['id']), 'wb').write(b''.join(b))

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); sheet = args[args.index('--sheet') + 1] if '--sheet' in args else None
    ids = [int(a) for a in args[2:] if a.isdigit()] or [p['id'] for p in CAST]; made = {i: person(CAST[i]) for i in ids}
    if sheet: import sheet as look; look.render(made, sheet, FACES)
