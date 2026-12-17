import {poseAt,solids} from '../public/cases/arm/r6-scene.js';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const read=name=>readFileSync('public/cases/arm/'+name);
const [table,motion,steps]=['parts','motion','assembly-steps'].map(n=>JSON.parse(read(n+'.json')));
for (const variant of ['bodies','mobile']){
  const buffer=gunzipSync(read('r6-'+variant+'.bin'));
  const parts=solids(buffer.buffer.slice(buffer.byteOffset,buffer.byteOffset+buffer.byteLength),table.parts);
  const matrices=p=>{
    poseAt(parts,motion,steps,p);
    return parts.flatMap(part=>{part.updateMatrix();return part.matrix.elements.map(v=>v===0?0:v)});
  };
  const frames=[0,8,18,20,26,34,39,50,62,63,65,67,69,71,72,74,77,82,88,93,95,96,100];
  const refs=frames.map(matrices);
  for(let j=0;j<10;j++){
    for(const i of [...frames.keys()].reverse())assert.deepEqual(matrices(frames[i]),refs[i]);
    for(const i of frames.keys())assert.deepEqual(matrices(frames[i]),refs[i]);
  }
  for(const p of [40,62,72,77,88,93,96]){
    const a=matrices(p-1e-6),b=matrices(p+1e-6);
    assert.ok(a.every((x,i)=>Math.abs(x-b[i])<.001),'discontinuity at '+p);
  }
  assert.deepEqual(matrices(0),matrices(100));
  assert.deepEqual(matrices(72),matrices(77));
  assert.deepEqual(matrices(50),matrices(62));
  const touch=p=>poseAt(parts,motion,steps,p).fingers.map(f=>f.touch);
  assert.deepEqual(touch(18),[true,false,false]);
  assert.deepEqual(touch(34),[true,true,true]);
  console.log(variant,'98 bodies × 23 samples × 10 round trips, boundaries and contacts OK');
}
