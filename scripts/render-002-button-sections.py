"""Generate matched side sections of the V4/V5 button covers, straight from STL."""
import argparse
import base64
import importlib.util
import json
from collections import defaultdict
from io import BytesIO
from pathlib import Path

import numpy as np
from PIL import Image

source = importlib.util.spec_from_file_location('product_source', Path(__file__).with_name('prepare-002-product-v5.py'))
product_source = importlib.util.module_from_spec(source)
source.loader.exec_module(product_source)
REPO, EVIDENCE = product_source.REPO, product_source.EVIDENCE
ASSETS = REPO / 'public/cases/erste002/assets/engineering'
PLANE = 12.012345
STATIONS = (-34., -9., 4.)
ATTACHMENT_CROP = (438, 229, 790, 479)

def section_segments(triangles):
    data = triangles[(triangles[:,:,0].min(1)<PLANE)&(triangles[:,:,0].max(1)>PLANE)].astype('float64')
    for a, b, c in data:
        edge = []
        for p, q in [(a,b),(b,c),(c,a)]:
            if (p[0] < PLANE) == (q[0] < PLANE):
                continue
            if p[0] > q[0]:
                p, q = q, p
            yz = p[1:] + (q[1:]-p[1:]) * ((PLANE-p[0])/(q[0]-p[0]))
            edge.append(tuple(yz.round(6)))
        if len(edge) == 2 and edge[0] != edge[1]:
            yield edge

def outlines(segments):
    neighbors = defaultdict(set)
    for a, b in segments:
        neighbors[a].add(b)
        neighbors[b].add(a)
    assert all(len(near) == 2 for near in neighbors.values())
    rings = []
    while neighbors:
        start = next(iter(neighbors))
        ring, prev = [start], start
        point = min(neighbors.pop(start))
        while point != start:
            ring.append(point)
            next_point, = neighbors.pop(point) - {prev}
            prev, point = point, next_point
        rings.append(ring)
    return rings

def attachment_inset(appearance):
    contents = (ASSETS / appearance['file']).read_bytes()
    assert product_source.sha(contents) == appearance['sha256']
    buffer = BytesIO()
    with Image.open(BytesIO(contents)) as image:
        image.convert('RGB').crop(ATTACHMENT_CROP).save(buffer, 'JPEG', quality=92)
    jpeg = base64.b64encode(buffer.getvalue()).decode('ascii')
    return (f'<image x="588" y="172" width="342" height="243" href="data:image/jpeg;base64,{jpeg}"/>\n'
            '<circle cx="609" cy="194" r="12" fill="#2b1c1d" stroke="#ff9189"/>'
            '<text x="609" y="198" text-anchor="middle" font-family="monospace" font-size="11" fill="#ffd4cf">04</text>')

def image(version, member, triangles, appearance):
    lines = list(section_segments(triangles))
    def project(y,z):
        return 54+(y+62)*10.5, 404-(z-5)*10.5
    path = ' '.join('M'+' L'.join(f'{x:.3f} {y:.3f}' for x,y in map(lambda p:project(*p),ring))+'Z' for ring in outlines(lines))
    annotation, thicknesses = [], []
    for index, station in enumerate(STATIONS, 1):
        hits = []
        for (y0,z0),(y1,z1) in lines:
            if (y0 <= station < y1) or (y1 <= station < y0):
                hits.append(z0+(z1-z0)*(station-y0)/(y1-y0))
        hits.sort()
        assert len(hits) == 2, (version, station, hits)
        x, top = project(station,hits[-1])
        _, bottom = project(station,hits[-2])
        text_y = (171, 53, 70)[index-1]
        thicknesses.append(round(hits[-1]-hits[-2], 2))
        annotation.append(f'<path d="M{x:.2f} {text_y+12}V{top:.2f}" stroke="#f17066" stroke-width="1.3"/>'
          f'<path d="M{x-6:.2f} {top:.2f}h12 M{x-6:.2f} {bottom:.2f}h12 M{x:.2f} {top:.2f}V{bottom:.2f}" stroke="#ff9189" stroke-width="2"/>'
          f'<circle cx="{x:.2f}" cy="{text_y}" r="12" fill="#2b1c1d" stroke="#ff9189"/>'
          f'<text x="{x:.2f}" y="{text_y+4}" text-anchor="middle" font-family="monospace" font-size="11" fill="#ffd4cf">0{index}</text>')
    svg = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 430" width="960" height="430">\n'
           '<rect width="960" height="430" fill="#212428"/>\n'
           f'<path d="{path}" fill="#c3ccd4" fill-rule="evenodd" stroke="#e0e8ee" stroke-width=".85" stroke-linejoin="round"/>\n'
           +'\n'.join(annotation)+'\n'+attachment_inset(appearance)+'\n</svg>\n')
    file = f'route-{version.lower()}-button-side.svg'
    (ASSETS/file).write_text(svg, encoding='utf-8')
    return {'version':version,'view':'button-side','members':[member['id']], 'file':file, 'width':960, 'height':430,
            'sha256':product_source.sha((ASSETS/file).read_bytes()), 'verticalSectionIntercepts':thicknesses,
            'attachmentInset': {key:appearance[key] for key in ('file','sha256')}}

def render(stl_dir):
    rows = []
    audit_source = json.loads((EVIDENCE/'route-stl-audit.json').read_text(encoding='utf-8'))
    for version in ['V4','V5']:
        member, triangles = next((m,t) for m,t in product_source.members(version, stl_dir) if m['file'].split('/')[-1].startswith('按键盖'))
        package = next(p for p in audit_source['packages'] if p['version']==version)
        appearance = next(v for v in package['images'] if v['view']=='buttons' and v['members']==[member['id']])
        rows.append(image(version,member,triangles,appearance))
    audit = {'plane':f'X = {PLANE} in source coordinates, looking along X','stationsAlongY':STATIONS,'sameProjectionAndScale':True,
             'meaning':'Vertical intercepts of the mesh section; not nominal wall thickness or deformation measurements.',
             'attachmentInsetCropPixels':ATTACHMENT_CROP,
             'figures': rows}
    (EVIDENCE/'button-v4-v5-side-audit.json').write_text(json.dumps(audit,indent=2)+'\n',encoding='utf-8')
    print(audit)

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('stl_dir', type=Path)
    render(parser.parse_args().stl_dir)
