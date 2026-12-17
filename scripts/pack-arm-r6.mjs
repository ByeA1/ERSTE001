// Derive display LOD and a portable GLB. No raw CAD, no topology edits to the source.
import {MeshoptSimplifier as opt} from 'meshoptimizer';
import {readFile,writeFile} from 'node:fs/promises';
import {gzipSync,gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {BufferAttribute,BufferGeometry,Color} from 'three';
const root='public/cases/arm/';
const {parts,sha256}=JSON.parse(await readFile(root+'parts.json'));
const original=await readFile(root+'r6-bodies.bin');
if(createHash('sha256').update(original).digest('hex')!==sha256)throw Error('R6 mismatch');
const bytes=gunzipSync(original), out=[bytes.subarray(0,8)];
const m={asset:{version:'2.0',generator:'Project A.R.M. V1 / R6'},scene:0,scenes:[{nodes:[0]}],
 nodes:[{name:'R6',scale:[.001,.001,.001],children:[]}],meshes:[],materials:[],accessors:[],bufferViews:[],buffers:[]};
const chunks=[], parents=new Map();
const word=v=>{const b=Buffer.alloc(4);b.writeUInt32LE(v);return b};
const align=(b,ch=0)=>Buffer.concat([b,Buffer.alloc((4-b.length%4)%4,ch)]);
let size=0,p=8,before=0,after=0;
function add(a,shape,extra={}){
  const data=align(Buffer.from(a.buffer,a.byteOffset,a.byteLength));
  const view=m.bufferViews.push({buffer:0,byteOffset:size,byteLength:a.byteLength,target:shape==='SCALAR'?34963:34962})-1;
  chunks.push(data);size+=data.length;
  return m.accessors.push({bufferView:view,componentType:shape==='SCALAR'?5123:5126,count:a.length/(shape==='SCALAR'?1:3),type:shape,...extra})-1;
}
for(const c of [0xcbcece,0x4b5059,0xff5906,0x3b424e,0xdbe6ec]){
  m.materials.push({pbrMetallicRoughness:{baseColorFactor:[...new Color(c).toArray(),1],metallicFactor:m.materials.length===4?.53:.18,roughnessFactor:.38}});
}
await opt.ready;
for(const [i,info] of parts.entries()){
  const n=bytes.readUInt32LE(p),count=bytes.readUInt32LE(p+4);p+=8;
  const vertices=new Int16Array(bytes.buffer,bytes.byteOffset+p,3*n);p+=6*n;
  const indices=new Uint16Array(bytes.buffer,bytes.byteOffset+p,3*count);p+=6*count;
  const pos=Float32Array.from(vertices,x=>x/256);
  const [idx]=opt.simplify(Uint32Array.from(indices),pos,3,3*Math.max(48,Math.floor(count*.14)),.065,['ErrorAbsolute']);
  const [map,num]=opt.compactMesh(idx);
  const points=new Int16Array(3*num);
  for(let v=0;v<n;v++)if(map[v]<num)points.set(vertices.subarray(3*v,3*v+3),3*map[v]);
  out.push(word(num),word(idx.length/3),Buffer.from(points.buffer),Buffer.from(Uint16Array.from(idx).buffer));
  before+=count;after+=idx.length/3;
  // Preserve the complete exported triangles in the offline interchange file.
  const geo=new BufferGeometry();
  geo.setAttribute('position',new BufferAttribute(pos,3));geo.setIndex(new BufferAttribute(indices,1));
  geo.computeBoundingBox();geo.computeVertexNormals();
  const material=[0,16,24,32,65].includes(i)?0:[1,2,3,44,45,46,47,66,71,72,73,74].includes(i)?1:[17,25,33,42,43,75].includes(i)?2:i>=67&&i<=70?3:4;
  m.meshes.push({name:info.partId,primitives:[{attributes:{POSITION:add(pos,'VEC3',{min:geo.boundingBox.min.toArray(),max:geo.boundingBox.max.toArray()}),NORMAL:add(geo.attributes.normal.array,'VEC3')},indices:add(indices,'SCALAR'),material}]});
  if(!parents.has(info.parentId)){
    const k=m.nodes.push({name:info.parentId,children:[]})-1;parents.set(info.parentId,k);m.nodes[0].children.push(k);
  }
  m.nodes[parents.get(info.parentId)].children.push(m.nodes.push({name:info.instanceId+' '+info.partId,mesh:i})-1);
}
const lite=gzipSync(Buffer.concat(out),{level:9});
await writeFile(root+'r6-mobile.bin',lite);
m.buffers.push({byteLength:size});
const json=align(Buffer.from(JSON.stringify(m)),32);
const glb=Buffer.concat([word(0x46546c67),word(2),word(28+json.length+size),word(json.length),word(0x4e4f534a),json,word(size),word(0x004e4942),...chunks]);
if(process.argv[2])await writeFile(process.argv[2],glb);
console.log({before,after,bytes:lite.length,glb:glb.length});
