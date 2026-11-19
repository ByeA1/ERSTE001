// Used only during V5 asset preparation: reorder the indexed mesh for delivery.
// Position values, triangle count and winding are unchanged.
import { readFileSync } from 'node:fs';
import { MeshoptEncoder } from 'meshoptimizer/encoder';

const vertices = Number(process.argv[2]);
const data = readFileSync(0);
const bytes = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
const source = new Float32Array(bytes,0,vertices*3);
const indices = new Uint32Array(bytes,vertices*12);
await MeshoptEncoder.ready;
const [remap, count] = MeshoptEncoder.reorderMesh(indices,true,true);
if (count !== vertices) throw Error('Unexpected V5 vertex remap');
const positions = new Float32Array(source.length);
for(let i=0;i<vertices;i++) positions.set(source.subarray(i*3,i*3+3),remap[i]*3);
process.stdout.write(Buffer.from(positions.buffer));
process.stdout.write(Buffer.from(indices.buffer,indices.byteOffset,indices.byteLength));
