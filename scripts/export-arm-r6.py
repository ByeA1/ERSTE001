"""Build the display-only R6 mesh from the reviewed STEP with CadQuery 2.7.
The solid order and positions are used by the R6 exploded view.
"""
import gzip
import hashlib
import struct
import sys
from pathlib import Path

import cadquery as cq
import numpy as np

source = Path(sys.argv[1])
digest = '16be037069f73ed175c15a3aaf7bd30c72bd179e1c61efac7de0ca45458e085a'
if hashlib.sha256(source.read_bytes()).hexdigest() != digest:
    raise ValueError('Different revision. Review body indices and explode axes first.')
solids = cq.importers.importStep(str(source)).solids().vals()
assert len(solids) == 98
data = bytearray(struct.pack('<4sI', b'ARM6', len(solids)))
triangles = 0
for solid in solids:
    vertices, faces = solid.tessellate(0.075, 0.285)
    points = np.array([v.toTuple() for v in vertices])
    # Convert from CAD to Y-up. Keep face seams for split normals.
    points = points * [1, -1, -1] - [0, 20, 0]
    assert np.max(np.abs(points)) < 128 and len(points) < 65536
    data.extend(struct.pack('<II', len(vertices), len(faces)))
    data.extend(np.rint(points * 256).astype('<i2').tobytes())
    data.extend(np.array(faces,dtype='<u2').tobytes())
    triangles += len(faces)
out = Path(__file__).resolve().parents[1] / 'public/cases/arm/r6-bodies.bin'
out.write_bytes(gzip.compress(data, 9, mtime=0))
print(len(solids), 'bodies,', triangles, 'triangles,', out.stat().st_size, 'bytes')
