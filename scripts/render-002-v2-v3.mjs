/** Render V2/V3 shell-only engineering plates from hash-verified STL geometry.
 * Run from the project checkout with Python+Pillow and local Playwright/Edge.
 * No mesh transforms, simulated parts, or edits to the source archive.
 */
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || '../.audit/model-logo/tools/node_modules/playwright');
const sourceAudit = JSON.parse(await readFile('docs/erste002-engineering-visual-evidence/route-stl-audit.json', 'utf8'));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const shells = [];
for (const version of ['V2','V3']) {
  const pack = sourceAudit.packages.find(record => record.version === version);
  if (hash(await readFile(pack.source)) !== pack.sha256) throw Error(version + ' archive hash mismatch');
  const [member] = pack.members.filter(member => member.file.includes('上盖'));
  const data = execFileSync('python', ['-c', 'import sys, zipfile; sys.stdout.buffer.write(zipfile.ZipFile(sys.argv[1]).read(sys.argv[2]))', pack.source, member.file], { maxBuffer: 16 * 1024 * 1024 });
  if (hash(data) !== member.sha256 || data.readUInt32LE(80) !== member.triangles) throw Error(version + ' mesh mismatch');
  shells.push({version, member, data});
}

// Equal cameras, lighting and units per pixel; local crops will share one V2 render.
const camera = { position:[-48,0,-210], target:[0,0,11], up:[1,0,0], height:81, width:153, pixels:[1800, 954] };
const assets = 'public/cases/erste002/assets/engineering/';
const views = [
  { name:'v2-front', index:0, crop:[106,64,900,854] },
  { name:'v2-rear', index:0, crop:[900,64,1694,854] },
  { name:'v2-span', index:0, crop:[0,0,1800,954] },
  { name:'v3-span', index:1, crop:[0,0,1800,954] },
];
const html = `<!doctype html><style>body{margin:0}</style><canvas></canvas><script type="importmap">{"imports":{"three":"/three.module.js"}}</script><script type="module">
import * as T from 'three';
import { STLLoader } from '/STLLoader.js';
const c=${JSON.stringify(camera)};
const canvas=document.querySelector('canvas'), scene=new T.Scene();
scene.background=new T.Color('#202327');
const r=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
r.setSize(...c.pixels);
r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.ACESFilmicToneMapping;
const eye=new T.OrthographicCamera(-c.width/2,c.width/2,c.height/2,-c.height/2,1,600);
eye.position.fromArray(c.position);eye.up.fromArray(c.up);eye.lookAt(...c.target);
scene.add(new T.HemisphereLight(0xe8f0ff,0x505259,1.25));
for(const [xyz,intensity] of [[[65,-80,-110],3.2],[[-95,80,-35],1.35],[[0,50,75],1]]){
 const light=new T.DirectionalLight(0xffffff,intensity);light.position.fromArray(xyz);scene.add(light);
}
const material=new T.MeshStandardMaterial({color:'#939ca7',roughness:.8,side:T.DoubleSide});
window.draw=async index=>{
 const mesh=new T.Mesh(new STLLoader().parse(await (await fetch('/mesh/'+index)).arrayBuffer()),material);
 scene.add(mesh);r.render(scene,eye);scene.remove(mesh);mesh.geometry.dispose();
 return canvas.toDataURL();
};
</script>`;
const routes = {'/three.module.js':'node_modules/three/build/three.module.js','/three.core.js':'node_modules/three/build/three.core.js','/STLLoader.js':'node_modules/three/examples/jsm/loaders/STLLoader.js'};
const server = createServer(async (req,res)=>{
  try {
    if(req.url==='/') res.writeHead(200,{'content-type':'text/html'}).end(html);
    else if(req.url?.startsWith('/mesh/') && shells[req.url.at(-1)]) res.end(shells[req.url.at(-1)].data);
    else if(routes[req.url]) res.writeHead(200,{'content-type':'text/javascript'}).end(await readFile(routes[req.url]));
    else res.writeHead(404).end();
  } catch { res.writeHead(500).end(); }
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try {
  browser = await chromium.launch({channel:'msedge'});
  const page = await browser.newPage();
  await page.goto('http://127.0.0.1:'+server.address().port);
  await page.waitForFunction(()=>window.draw);
  const renders = [];
  for(let i=0;i<shells.length;i++) renders.push(Buffer.from((await page.evaluate(index=>window.draw(index),i)).split(',')[1],'base64'));
  const figures = views.map(({ name, index, crop })=>{
    const file = 'detail-'+name+'.webp';
    const result = execFileSync('python',['-c','import io,sys; from PIL import Image; Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGB").crop(tuple(map(int,sys.argv[1:]))).save(sys.stdout.buffer,"WEBP",quality=92,method=6)',...crop.map(String)],{input:renders[index]});
    return { view:name,version:shells[index].version,members:[shells[index].member.id],file,crop,
      width:crop[2]-crop[0],height:crop[3]-crop[1],sha256:hash(result),result };
  });
  for(const {file,result} of figures) await writeFile(assets+file,result);
  await writeFile('docs/erste002-engineering-visual-evidence/v2-v3-detail-audit.json',JSON.stringify({
    camera, coordinateUnits:null, transform:'identity', method:'Shell only. Matching orthographic view and pixels per source unit. Annotation layer composed by the engineering page.',
    figures:figures.map(({result,...record})=>record)
  },null,2)+'\n');
} finally {
  await browser?.close();
  await new Promise(resolve=>server.close(resolve));
}
