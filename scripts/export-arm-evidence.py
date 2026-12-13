"""Read the reviewed CAD and tables. Only section contours and travel samples go on the site."""
import csv
import hashlib
import io
import json
from pathlib import Path
import sys
from zipfile import ZipFile

import cadquery as cq

source = Path(sys.argv[1])
assembly = source / "ARM_Juniper_Truss.step"
digest = hashlib.sha256(assembly.read_bytes()).hexdigest()
if digest != "821473a446ed08c05916edce1757db03edef9cc115855902de3c85aec22c3760":
    raise ValueError("New revision: check the report, geometry, sections and captions first.")
solids = cq.importers.importStep(str(assembly)).solids().vals()
assert len(solids) == 119 and all(s.isValid() for s in solids)


def table(name):
    text = evidence.read("data/" + name + ".csv").decode("utf-8-sig")
    return list(csv.DictReader(io.StringIO(text)))


with ZipFile(source / "ARM_Review_Evidence.zip") as evidence:
    assert evidence.read("ARM_Engineering_Review.pdf") == (source / "ARM_Engineering_Review.pdf").read_bytes()
    test = source / "ARM_Test_16deg.step"
    assert evidence.read(test.name) == test.read_bytes()
    pairs = table("static")
    assert len(pairs) == len(solids) * (len(solids) - 1) // 2
    assert all(float(row["交叠_mm3"]) == 0 for row in pairs)
    travel = table("travel")
    assert len(travel) == 83
    # The baseline inverse calculation uses straight spans through the hole centres.
    inverse = table("inverse")[0]
    samples = [[float(row[key]) for key in ("驱动参数", "主绳_mm", "A长度差", "B长度差", "C长度差")] for row in travel]

# Use the diagnostic assembly only for the single-axis overtravel section.
parts = {name.split("/")[-1]: part.moved(loc) for part, name, loc, _ in cq.Assembly.importStep(str(test))}
assert len(parts) == 7
palm, lever = parts["Palm_78"], parts["Secondary_28p45"]
overlap = palm.intersect(lever).Volume()
assert round(overlap, 2) == 20.40


def contour(shape):
    plane = cq.Workplane("YZ", origin=(-20.5, 0, 0))
    paths = []
    for wire in plane.add(shape).section().wires().vals():
        assert wire.IsClosed()
        points, _ = wire.sample(0.01)
        paths.append("M" + " ".join(f"{p.y:.3f},{-p.z:.3f}" for p in points) + "Z")
    assert paths
    return "".join(paths)


data = {
    "date": "2026-12-13", "source": assembly.name, "sha256": digest,
    "valid": len(solids), "pairs": len(pairs),
    "inverse": round(float(inverse["主收绳"]), 2),
    "overlap": round(overlap, 2),
    "section": {"palm": contour(palm), "lever": contour(lever)},
    "columns": ["input", "takeUp", "gapA", "gapB", "gapC"], "samples": samples,
}
Path("content/arm-review.json").write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(data["date"], len(solids), len(pairs), len(samples), overlap)
