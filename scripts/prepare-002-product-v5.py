"""Build ERSTE002's product GLB from original V5 STL and existing hardware.

Requires NumPy. Existing hardware mesh/accessor payloads are passed through.
The battery is a reference envelope positioned below the V5 rear support.
"""
import argparse
import hashlib
import json
from pathlib import Path
import struct
import subprocess
from zipfile import ZipFile

import numpy as np

REPO = Path(__file__).resolve().parents[1]
MODEL = 'public/cases/erste002/assets/shell-full.glb'
EVIDENCE = REPO / 'docs/erste002-engineering-visual-evidence'
STL_TRIANGLE = np.dtype([('normal', '<f4', (3,)), ('points', '<f4', (3, 3)), ('attribute', '<u2')])
# The old GLB is the V4 shell in metres, centred on the shell bounding box.
# Retain that exact datum for V5 so the wheel/PCB and authored cameras stay aligned.
DATUM = np.array([0, 0.172738, -17.579932])
# Position inferred from the V5 rear support in source coordinates; not supplied
# as an assembly transform. +Z is up; the shell's lower datum is at Z=-3.
BATTERY_CENTER = np.array([0., 30.5, 0.30])

def sha(data):
    return hashlib.sha256(data).hexdigest()

def open_glb(data):
    assert data[:8] == b'glTF\x02\0\0\0'
    size = struct.unpack_from('<I', data, 12)[0]
    return json.loads(data[20:20+size]), memoryview(data)[28+size:]

def write_glb(asset, payload):
    text = json.dumps(asset, ensure_ascii=False, separators=(',', ':')).encode()
    text += b' ' * (-len(text) % 4)
    assert len(payload) % 4 == 0
    return struct.pack('<4sII', b'glTF', 2, 28 + len(text) + len(payload)) + struct.pack('<I4s', len(text), b'JSON') + text + struct.pack('<I4s', len(payload), b'BIN\0') + payload

def members(version, folder):
    audit = json.loads((EVIDENCE / 'route-stl-audit.json').read_text(encoding='utf-8'))
    pack = next(item for item in audit['packages'] if item['version'] == version)
    path = folder / Path(pack['source']).name
    def checked(member, raw):
        assert sha(raw) == member['sha256'], member['file']
        faces = np.frombuffer(raw, dtype=STL_TRIANGLE, offset=84)['points']
        assert len(faces) == member['triangles']
        return member, faces

    if pack.get('sourceKind') == 'directory':
        for member in pack['members']:
            yield checked(member, (path / member['file']).read_bytes())
    else:
        assert sha(path.read_bytes()) == pack['sha256'], f'Unexpected STL archive {path.name}'
        with ZipFile(path) as archive:
            for member in pack['members']:
                yield checked(member, archive.read(member['file']))

def section_clearance(triangles, lo, hi):
    """Minimum shell Z over an XY rectangle, clipping each overlapping triangle."""
    def clip(poly, axis, limit, sign):
        result = []
        for a, b in zip(poly, poly[1:]+poly[:1]):
            da, db = sign*(a[axis]-limit), sign*(b[axis]-limit)
            if da >= 0:
                result.append(a)
            if da < 0 < db or db < 0 < da:
                result.append(a+(b-a)*da/(da-db))
        return result
    xy = triangles[:, :, :2]
    hits = ((xy.min(1) <= hi[:2]) & (xy.max(1) >= lo[:2])).all(1) & (triangles[:, :, 2].min(1) < hi[2]+1)
    result = hi[2]+1
    for face in triangles[hits].astype('float64'):
        poly = list(face)
        for axis in [0, 1]:
            poly = clip(poly, axis, lo[axis], 1)
            poly = clip(poly, axis, hi[axis], -1)
        if poly:
            result = min(result, min(point[2] for point in poly))
    return float(result-hi[2])

def build(stl_dir, base, output):
    original = base.read_bytes() if base else subprocess.check_output(['git', 'show', 'bcd97dd:'+MODEL], cwd=REPO)
    asset, old_bin = open_glb(original)
    assert len(asset['accessors']) == len(asset['bufferViews']) and not asset.get('extensionsUsed')
    views, accessors, chunks = [], [], []
    offset = 0
    remap = {}
    proof = {'baseSha256': sha(original), 'stlToGlb': {'offsetBeforeScale': DATUM.tolist(), 'scale': 0.001}, 'replacements': [], 'retainedMeshes': []}

    def append(accessor, view, data):
        nonlocal offset
        idx = len(views)
        accessors.append({**accessor, 'bufferView':idx})
        views.append({**view, 'buffer':0, 'byteOffset':offset, 'byteLength':len(data)})
        chunk = data + b'\0' * (-len(data) % 4)
        chunks.append(chunk)
        offset += len(chunk)
        return idx

    def retain(i):
        a = asset['accessors'][i]
        v = asset['bufferViews'][a['bufferView']]
        data = bytes(old_bin[v.get('byteOffset', 0):][:v['byteLength']])
        if i not in remap:
            remap[i] = append(a, v, data)
        return remap[i], sha(data)

    def add_array(data, kind, count, component, target, **bounds):
        return append(dict(type=kind,count=count,componentType=component,**bounds),
                      dict(target=target),data.tobytes())

    incoming = {('Shell' if row['file'].split('/')[-1].startswith('上盖') else 'Buttons'): (row,faces)
                for row,faces in members('V5', stl_dir)}
    assert incoming.keys() == {'Shell','Buttons'}
    battery = next(node for node in asset['nodes'] if node['name']=='Battery_300mAh')
    assert not any(battery.get('translation', [0,0,0]))
    get_bounds = lambda name: next(a for mesh in asset['meshes'] if mesh['name']==name
                                  for a in [asset['accessors'][mesh['primitives'][0]['attributes']['POSITION']]])
    battery_bounds = get_bounds('LiPo_300mAh_envelope')
    lo, hi = np.array([battery_bounds['min'],battery_bounds['max']]) * 1000 - DATUM
    delta = BATTERY_CENTER - (lo+hi)/2
    lo += delta
    hi += delta
    clearance = section_clearance(incoming['Shell'][1], lo, hi)
    board_lo = np.array(get_bounds('PCB_plate')['min'])*1000-DATUM
    assert clearance > 0 and hi[2] < board_lo[2] and lo[2] > -3
    battery['translation'] = (delta*0.001).tolist()
    proof['battery'] = {'referencePlacement': 'centred under rear support, fitted to STL; not measured on a V5 assembly',
                        'centerSourceCoordinates': BATTERY_CENTER.tolist(),
                        'translationMetres': battery['translation'],
                        'minimumMeshGapSourceUnits': clearance}
    for mesh in asset['meshes']:
        p, = mesh['primitives']
        if mesh['name'] in incoming:
            member, faces = incoming[mesh['name']]
            # Exact weld of repeated STL vertices. No resampling or decimation.
            unique, inverse = np.unique(faces.reshape(-1,3), axis=0, return_inverse=True)
            xyz = ((unique.astype('float64')+DATUM) * 0.001).astype('<f4')
            indices = inverse.reshape(-1).astype('<u4')
            # Reorder the vertex/triangle buffers for better meshopt delivery without decimating.
            ordered = subprocess.check_output(['node', str(REPO/'scripts/reorder-002-indexed-mesh.mjs'), str(len(xyz))],
                                              input=xyz.tobytes()+indices.tobytes(), cwd=REPO)
            assert len(ordered) == xyz.nbytes+indices.nbytes
            indices = np.frombuffer(ordered, dtype='<u4', offset=xyz.nbytes)
            xyz = np.frombuffer(ordered, dtype='<f4', count=xyz.size).reshape(-1,3)
            p['indices'] = add_array(indices,'SCALAR',len(indices),5125,34963,min=[int(indices.min())],max=[int(indices.max())])
            p['attributes'] = {'POSITION':add_array(xyz,'VEC3',len(xyz),5126,34962,min=xyz.min(0).tolist(),max=xyz.max(0).tolist())}
            proof['replacements'].append({'name':mesh['name'],**member,'vertices':len(xyz)})
        else:
            checksums = {}
            for key, index in p['attributes'].items():
                p['attributes'][key], checksums[key] = retain(index)
            p['indices'], checksums['indices'] = retain(p['indices'])
            proof['retainedMeshes'].append({'name':mesh['name'],'sourcePayloadSha256':checksums})
    for animation in asset.get('animations', []):
        for channel in animation['channels']:
            sampler = animation['samplers'][channel['sampler']]
            sampler['input'], _ = retain(sampler['input'])
            if asset['nodes'][channel['target']['node']]['name'] != battery['name']:
                sampler['output'], _ = retain(sampler['output'])
                continue
            # Animation translations are absolute, so shift every battery key by the same delta.
            a = asset['accessors'][sampler['output']]
            v = asset['bufferViews'][a['bufferView']]
            xyz = np.frombuffer(old_bin, dtype='<f4', count=a['count']*3, offset=v['byteOffset']).reshape(-1,3)
            shifted = (xyz + delta*0.001).astype('<f4')
            sampler['output'] = append({**a, 'min':shifted.min(0).tolist(),'max':shifted.max(0).tolist()},v,shifted.tobytes())
    asset['accessors'], asset['bufferViews'], asset['buffers'] = accessors, views, [{'byteLength':offset}]
    product = write_glb(asset, b''.join(chunks))
    output.write_bytes(product)
    proof['outputSha256'] = sha(product)
    (EVIDENCE / 'product-v5-audit.json').write_text(json.dumps(proof, ensure_ascii=False, indent=2)+'\n',encoding='utf-8')
    print('Wrote', output, len(product), 'bytes; battery mesh clearance', clearance)

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('stl_dir', type=Path)
    parser.add_argument('--base', type=Path)
    parser.add_argument('--output', type=Path, default=REPO / MODEL)
    args = parser.parse_args()
    build(args.stl_dir, args.base, args.output)
