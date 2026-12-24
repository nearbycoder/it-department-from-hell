"""Takes triangles out of a mesh where nobody would miss them.

A vertex only ever slides onto a neighbour, so everything that belongs to the vertices that stay (their
place in a picture, their bones, what they do when the face moves) is still right."""
import heapq
import numpy as np

def thin(P, tri, goal, care=None, cos=.30):
    """Returns the triangles left when about `goal` of them are. `care` makes a vertex dearer."""
    n = len(P); care = np.ones(n) if care is None else care
    key = {}; same = [key.setdefault(tuple(np.round(p * 5e4).astype(int)), i) for i, p in enumerate(P)]
    twins = {}
    for i, k in enumerate(same): twins.setdefault(k, []).append(i)
    fixed = np.array([len(twins[same[i]]) > 1 for i in range(n)])
    tris = [tuple(map(int, t)) for t in tri]; live = [True] * len(tris); at = [set() for _ in range(n)]; edges = {}
    for i, t in enumerate(tris):
        for k in range(3): at[t[k]].add(i); e = tuple(sorted((t[k], t[(k + 1) % 3]))); edges[e] = edges.get(e, 0) + 1
    for (a, b), c in edges.items():
        if c != 2: fixed[a] = fixed[b] = True
    Q = np.zeros((n, 4, 4))
    def plane(t):
        a, b, c = P[t[0]], P[t[1]], P[t[2]]; m = np.cross(b - a, c - a); l = np.linalg.norm(m); return m / l if l > 1e-14 else np.zeros(3), l * .5
    for t in tris:
        m, area = plane(t); q = np.append(m, -m.dot(P[t[0]]))
        for k in t: Q[k] += np.outer(q, q) * area
    stamp = [0] * n; heap = []
    def cost(u, v): h = np.append(P[v], 1); return float(h @ (Q[u] + Q[v]) @ h) * care[u] + 1e-10 * float(((P[u] - P[v]) ** 2).sum()) * 1e2 * care[u]
    def near(u): return {x for i in at[u] for x in tris[i]} - {u}
    def offer(u):
        if fixed[u]: return
        for v in near(u): heapq.heappush(heap, (cost(u, v), u, v, stamp[u], stamp[v]))
    for u in range(n): offer(u)
    left = len(tris)
    while left > goal and heap:
        c, u, v, su, sv = heapq.heappop(heap)
        if su != stamp[u] or sv != stamp[v] or v not in near(u): continue
        if len(near(u) & near(v)) != 2: continue
        ok = True; change = []
        for i in at[u]:
            t = tris[i]
            if v in t: continue
            w = tuple(v if x == u else x for x in t); a, b = plane(t), plane(w)
            if b[1] < 1e-10 or a[0].dot(b[0]) < cos: ok = False; break
            change.append((i, w))
        if not ok: continue
        for i in list(at[u]):
            if v in tris[i]:
                live[i] = False; left -= 1
                for x in tris[i]: at[x].discard(i)
        for i, w in change: tris[i] = w; at[v].add(i)
        around = near(v); at[u].clear(); Q[v] += Q[u]; stamp[u] += 1; stamp[v] += 1; offer(v)
        for x in around:
            if not fixed[x]: heapq.heappush(heap, (cost(x, v), x, v, stamp[x], stamp[v]))
    return np.array([t for t, l in zip(tris, live) if l], int)
