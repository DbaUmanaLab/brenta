# Converte il "Generic passenger car pack" (Sketchfab, CC-BY 4.0) in un GLB compatto per il gioco.
# Uso: python scripts/carpack.py <cartella estratta dallo zip> game/public/models/carpack [modelli da girare, separati da virgola]
# Richiede numpy e Pillow (con supporto WebP).
import json, sys, struct, io, os
import numpy as np
from PIL import Image, ImageFilter
SRC, OUT, FLIP = sys.argv[1], sys.argv[2], set(sys.argv[3].split(',')) if len(sys.argv) > 3 and sys.argv[3] else set()
g = json.load(open(os.path.join(SRC, 'scene.gltf')))
bin0 = open(os.path.join(SRC, g['buffers'][0]['uri']), 'rb').read()
CT = {5126: 'f4', 5125: 'u4', 5123: 'u2', 5121: 'u1'}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
def acc(i):
    a = g['accessors'][i]; bv = g['bufferViews'][a['bufferView']]
    n, c, dt = a['count'], NC[a['type']], np.dtype('<' + CT[a['componentType']])
    off = bv.get('byteOffset', 0) + a.get('byteOffset', 0); st = bv.get('byteStride', 0) or c * dt.itemsize
    raw = np.frombuffer(bin0, dtype=np.uint8, count=st * (n - 1) + c * dt.itemsize, offset=off)
    if st == c * dt.itemsize: return np.frombuffer(raw.tobytes(), dtype=dt).reshape(n, c) if c > 1 else np.frombuffer(raw.tobytes(), dtype=dt)
    return np.stack([np.frombuffer(raw[k * st:k * st + c * dt.itemsize].tobytes(), dtype=dt) for k in range(n)])
def mat(n):
    if 'matrix' in n: return np.array(n['matrix']).reshape(4, 4).T
    M = np.eye(4)
    if 'scale' in n: M = np.diag(list(n['scale']) + [1]) @ M
    if 'rotation' in n:
        x, y, z, w = n['rotation']; R = np.eye(4)
        R[:3, :3] = [[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)], [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)], [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]]
        M = R @ M
    if 'translation' in n: T = np.eye(4); T[:3, 3] = n['translation']; M = T @ M
    return M
parts = []  # (nodeName, W, primitive)
def walk(i, P):
    n = g['nodes'][i]; W = P @ mat(n)
    if 'mesh' in n:
        for p in g['meshes'][n['mesh']]['primitives']: parts.append((n.get('name', ''), W, p))
    for c in n.get('children', []): walk(c, W)
for r in g['scenes'][0]['nodes']: walk(r, np.eye(4))
def world(W, p):
    P = acc(p['attributes']['POSITION']).astype(np.float64); N = acc(p['attributes']['NORMAL']).astype(np.float64)
    Pw = (W[:3, :3] @ P.T).T + W[:3, 3]; Nw = (np.linalg.inv(W[:3, :3]).T @ N.T).T
    Nw /= np.linalg.norm(Nw, axis=1, keepdims=True) + 1e-12
    return Pw, Nw
KEYS = {'Compact': 'compact', 'Coupe': 'coupe', 'Hatchback': 'hatchback', 'minivan': 'minivan', 'Offroad': 'offroad', 'Pickup': 'pickup', 'Sedan': 'sedan', 'Sport': 'sport', 'SUV': 'suv', 'Wagon': 'wagon'}
cars = {}
for name, W, p in parts:
    if name.startswith('Cylinder'): continue
    for k, v in KEYS.items():
        if name.startswith(k + ' ') or name.startswith(k + ' body') : cars.setdefault(v, {'body': [], 'wheels': []})['body'].append((W, p))
wheels = []
for name, W, p in parts:
    if name.startswith('Wheel'):
        Pw, _ = world(W, p); wheels.append((name.split('_')[0] + '_' + name.split('_')[1], W, p, Pw.mean(0) * 0 + (Pw.min(0) + Pw.max(0)) / 2))
for v, c in cars.items():
    P = np.concatenate([world(W, p)[0] for W, p in c['body']]); c['lo'], c['hi'] = P.min(0), P.max(0)
# ruote (e coppe ruota) → auto il cui bbox xz contiene il centro della ruota; i pezzi con lo stesso nome nodo restano insieme
for nm, W, p, ctr in wheels:
    best = min(cars, key=lambda v: np.linalg.norm(((cars[v]['lo'] + cars[v]['hi']) / 2 - ctr)[[0, 2]]))
    cars[best]['wheels'].append((nm, W, p, ctr))
# ---------- materiali e texture
os.makedirs(OUT + '_tex', exist_ok=True)
def paint_tex(path, out):
    im = Image.open(path); gray = im.mode == 'L'
    im = im.convert('RGB').resize((1024, 1024), Image.LANCZOS)
    a = np.asarray(im).astype(np.float32) / 255
    mx, mn = a.max(2), a.min(2); s = (mx - mn) / (mx + 1e-6)
    if gray:
        mask = np.zeros(mx.shape, np.float32)
    else:
        r, gg, b = a[..., 0], a[..., 1], a[..., 2]
        h = np.where(mx == r, ((gg - b) / (mx - mn + 1e-6)) % 6, np.where(mx == gg, (b - r) / (mx - mn + 1e-6) + 2, (r - gg) / (mx - mn + 1e-6) + 4)) / 6
        sel = (s > 0.35) & (mx > 0.12)
        hist, edges = np.histogram(h[sel], bins=72, range=(0, 1)); h0 = (edges[hist.argmax()] + edges[hist.argmax() + 1]) / 2
        dh = np.abs(h - h0); dh = np.minimum(dh, 1 - dh)
        mask = np.clip((0.13 - dh) / 0.05, 0, 1) * np.maximum(np.clip((s - 0.2) / 0.15, 0, 1), np.clip((s - 0.07) / 0.08, 0, 1) * np.clip((mx - 0.45) / 0.15, 0, 1))  # anche le parti chiare e poco sature (tetti)
        v0 = np.median(mx[mask > 0.5]) if (mask > 0.5).any() else 1
        grey = np.clip(mx / v0 * 0.82, 0, 1)[..., None].repeat(3, 2)
        a = a * (1 - mask[..., None]) + grey * mask[..., None]
    m8 = Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1))
    rgba = Image.fromarray((a * 255).astype(np.uint8)).convert('RGBA'); rgba.putalpha(m8)
    rgba.save(out, 'WEBP', quality=86, method=6)
    return float(mask.mean())
def plain_tex(path, out, size):
    Image.open(path).convert('RGB').resize((size, size), Image.LANCZOS).save(out, 'WEBP', quality=84, method=6)
texmap = {}
def tex_for(mi):
    m = g['materials'][mi]; pb = m.get('pbrMetallicRoughness', {}); bt = pb.get('baseColorTexture')
    if not bt: return None
    uri = g['images'][g['textures'][bt['index']]['source']]['uri']
    if uri in texmap: return texmap[uri]
    base = os.path.splitext(os.path.basename(uri))[0].replace('_baseColor', '').lower() + '.webp'
    dst = os.path.join(OUT + '_tex', base)
    if m['name'].startswith('Body'): print(base, 'paint frac %.3f' % paint_tex(os.path.join(SRC, uri), dst))
    else: plain_tex(os.path.join(SRC, uri), dst, 512)
    texmap[uri] = base; return base
# ---------- scrittura GLB
B = bytearray(); views = []; accs = []; meshes = []; nodes = []; mats = []; matidx = {}; images = []; imgidx = {}
def push(arr, target, kind):
    arr = np.ascontiguousarray(arr)
    while len(B) % 4: B.append(0)
    views.append({'buffer': 0, 'byteOffset': len(B), 'byteLength': arr.nbytes, **({'target': target} if target else {})}); B.extend(arr.tobytes())
    ct = {np.dtype('float32'): 5126, np.dtype('uint32'): 5125, np.dtype('uint16'): 5123}[arr.dtype]
    a = {'bufferView': len(views) - 1, 'componentType': ct, 'count': arr.shape[0], 'type': kind}
    if kind == 'VEC3' and arr.dtype == np.float32: a['min'] = arr.min(0).tolist(); a['max'] = arr.max(0).tolist()
    accs.append(a); return len(accs) - 1
def material(mi):
    if mi in matidx: return matidx[mi]
    m = g['materials'][mi]; nm = m['name']; t = tex_for(mi); out = {'name': nm}
    pb = {}
    if t:
        if t not in imgidx: images.append({'uri': 'carpack_tex/' + t}); imgidx[t] = len(images) - 1
        pb['baseColorTexture'] = {'index': imgidx[t]}
    if nm.startswith('Glass'): pb.update(baseColorFactor=[0.05, 0.06, 0.07, 0.75], metallicFactor=0.6, roughnessFactor=0.08); out['alphaMode'] = 'BLEND'
    elif nm.startswith('Body'): pb.update(metallicFactor=0.3, roughnessFactor=0.55)
    elif nm.startswith('Optics'): pb.update(metallicFactor=0.2, roughnessFactor=0.3)
    else: pb.update(metallicFactor=0.1, roughnessFactor=0.8)
    out['pbrMetallicRoughness'] = pb
    mats.append(out); matidx[mi] = len(mats) - 1; return matidx[mi]
def prim(W, p, R, origin):
    P, N = world(W, p)
    P = (R @ (P - origin).T).T; N = (R @ N.T).T
    idx = acc(p['indices']).astype(np.uint32)
    if np.linalg.det(R) < 0: idx = idx.reshape(-1, 3)[:, ::-1].reshape(-1)
    a = {'POSITION': push(P.astype(np.float32), 34962, 'VEC3'), 'NORMAL': push(N.astype(np.float32), 34962, 'VEC3')}
    if 'TEXCOORD_0' in p['attributes']: a['TEXCOORD_0'] = push(acc(p['attributes']['TEXCOORD_0']).astype(np.float32), 34962, 'VEC2')
    return {'attributes': a, 'indices': push(idx.astype(np.uint16 if idx.max() < 65535 else np.uint32), 34963, 'SCALAR'), 'material': material(p['material'])}
root = []; info = {}
for v, c in sorted(cars.items()):
    byname = {}
    for nm, W, p, ctr in c['wheels']: byname.setdefault(nm + '@%.1f,%.1f' % (ctr[0], ctr[2]) if not p['material'] or True else nm, []).append((W, p, ctr))
    # raggruppa per centro ruota (le coppe del SUV condividono il centro con la gomma)
    groups = []
    for nm, W, p, ctr in c['wheels']:
        for gr in groups:
            if np.linalg.norm((gr['c'] - ctr)[[0, 2]]) < 0.35: gr['parts'].append((W, p)); break
        else: groups.append({'c': ctr, 'parts': [(W, p)]})
    wc = np.array([gr['c'] for gr in groups])
    assert len(groups) == 4, (v, len(groups))
    ctr = wc.mean(0); d = wc[:, [0, 2]] - ctr[[0, 2]]
    ev = np.linalg.eigh(d.T @ d)[1][:, -1]  # asse lungo
    fz = np.array([ev[0], 0, ev[1]])
    if v in FLIP: fz = -fz
    fx = np.cross([0, 1, 0], fz); R = np.stack([fx, [0, 1, 0], fz])  # righe: assi locali
    origin = np.array([ctr[0], 0, ctr[2]])
    cnode = {'name': v, 'children': []}
    bodyM = {'name': v + '_body', 'primitives': [prim(W, p, R, origin) for W, p in c['body']]}
    meshes.append(bodyM); nodes.append({'name': v + '_body', 'mesh': len(meshes) - 1}); cnode['children'].append(len(nodes) - 1)
    wl = []
    for k, gr in enumerate(groups):
        lc = R @ (gr['c'] - origin)
        # il centro del mozzo: metà altezza della gomma
        Wm = {'name': '%s_wheel%d' % (v, k), 'primitives': [prim(W, p, R, origin + R.T @ lc) for W, p in gr['parts']]}
        meshes.append(Wm); nodes.append({'name': Wm['name'], 'mesh': len(meshes) - 1, 'translation': lc.tolist()}); cnode['children'].append(len(nodes) - 1)
        wl.append(lc.round(3).tolist())
    lo = np.full(3, 1e9); hi = -lo
    for pr in bodyM['primitives']: a = accs[pr['attributes']['POSITION']]; lo = np.minimum(lo, a['min']); hi = np.maximum(hi, a['max'])
    nodes.append(cnode); root.append(len(nodes) - 1)
    info[v] = {'size': (hi - lo).round(2).tolist(), 'lo': lo.round(2).tolist(), 'hi': hi.round(2).tolist(), 'wheels': wl}
    print(v, info[v])
while len(B) % 4: B.append(0)
G = {'asset': {'version': '2.0', 'generator': 'carpack.py', 'copyright': 'Generic passenger car pack by Comrade1280 (Sketchfab), CC-BY-4.0'},
     'scene': 0, 'scenes': [{'nodes': root}], 'nodes': nodes, 'meshes': meshes, 'materials': mats,
     'textures': [{'source': i, 'sampler': 0} for i in range(len(images))], 'images': images,
     'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 10497, 'wrapT': 10497}],
     'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': len(B)}]}
# gli indici delle texture nei materiali puntano all'immagine con lo stesso indice
J = json.dumps(G, separators=(',', ':')).encode(); J += b' ' * (-len(J) % 4)
with open(OUT + '.glb', 'wb') as f:
    f.write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(J) + 8 + len(B)))
    f.write(struct.pack('<II', len(J), 0x4E4F534A)); f.write(J)
    f.write(struct.pack('<II', len(B), 0x004E4942)); f.write(B)
json.dump(info, open(OUT + '_info.json', 'w'), indent=1)
print('glb', os.path.getsize(OUT + '.glb'))
