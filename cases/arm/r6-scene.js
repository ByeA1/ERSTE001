import * as T from '../erste002/vendor/three.module.min.js';

const vec=(...args)=>new T.Vector3(...args), quat=()=>new T.Quaternion();
const rad=Math.PI/180, mix=(a,b,t)=>a+(b-a)*t;
const X=vec(1,0,0),Y=vec(0,1,0),Z=vec(0,0,1);
const horn=vec(.5,0,Math.sqrt(.75)),axis=vec(horn.z,0,-.5);
const range=(a,b)=>Array.from({length:b-a+1},(_,j)=>j+a);
const rot=(axis,d)=>quat().setFromAxisAngle(axis,d*rad);
export const smooth=(a,b,p)=>T.MathUtils.smoothstep(p,a,b);
const rev='r6-acba5288';
async function get(path) {
  const r=await fetch(path+'?v='+rev);
  if(!r.ok)throw Error(path);
  if(path.endsWith('.json'))return r.json();
  const b=await r.arrayBuffer();
  if(new Uint8Array(b)[0]!==31)return b;
  return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
export function solids(buffer,table){
  const view=new DataView(buffer);
  if(view.getUint32(0)!==0x41524d36||view.getUint32(4,true)!==98||table.length!==98)throw Error('R6 mesh mismatch');
  const paint=(color,metalness,roughness)=>new T.MeshStandardMaterial({color,metalness,roughness});
  const light=paint(0xcbcece,.16,.46),dark=paint(0x4b5059,.22,.35),orange=paint(0xff5906,.13,.33),steel=paint(0xdbe6ec,.53,.23),black=paint(0x3b424e,.25,.37);
  let p=8;
  const list=table.map((info,i)=>{
    const n=view.getUint32(p,true),m=view.getUint32(p+4,true);p+=8;
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.BufferAttribute(Float32Array.from(new Int16Array(buffer,p,n*3),x=>x/256),3));p+=6*n;
    geo.setIndex(new T.BufferAttribute(new Uint16Array(buffer,p,m*3),1));p+=6*m;
    geo.computeVertexNormals();geo.computeBoundingBox();
    const mat=[0,16,24,32,65].includes(i)?light:[1,2,3,44,45,46,47,66,71,72,73,74].includes(i)?dark:
      [17,25,33,42,43,75].includes(i)?orange:i>=67&&i<=70?black:steel;
    const mesh=new T.Mesh(geo,mat);
    mesh.name=info.instanceId;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.userData={centre:geo.boundingBox.getCenter(vec()),pos:vec().fromArray(info.flat),q:quat().fromArray(info.flat,3)};
    return mesh;
  });
  if(p!==buffer.byteLength)throw Error('Invalid body count');
  return list;
}

// All coordinates are millimetres in the Y-up export. A pose is an absolute
// transform from that export, never an increment from the previous frame.
function pivot(point,q,translation=vec()){
  return {q,d:translation.clone().add(point).sub(point.clone().applyQuaternion(q))};
}
function apply(p,v){return v.clone().applyQuaternion(p.q).add(p.d)}
function chain(parent,child){return {q:parent.q.clone().multiply(child.q),d:apply(parent,child.d)}}
function at(mesh){return mesh.userData.centre.clone().applyQuaternion(mesh.quaternion).add(mesh.position)}

function poseGrip(parts,motion,q){
  const n=q*(motion.samples.length-1),i=Math.floor(n);
  const row=motion.samples[i].map((x,j)=>mix(x,motion.samples[Math.ceil(n)][j],n-i));
  const set=(ids,p)=>ids.forEach(id=>{parts[id].position.copy(p.d);parts[id].quaternion.copy(p.q)});
  const lift=vec(0,row[12],0);
  const one=pivot(vec(0,15.5,0),rot(axis,row[13]),lift);
  const two=chain(one,pivot(horn.clone().multiplyScalar(14.7).setY(9),rot(horn,row[14])));
  set([47,48,49,64],{d:lift,q:quat()});
  set([42,44,50,51,52,53,54,55],one);
  set([43,45,46,...range(56,63)],two);
  const centre=axis.clone().multiplyScalar(12).setY(70);
  set([72,73,75,...range(88,94)],pivot(centre,rot(horn,-row[12]/12/rad)));
  const lines=[[vec(0,32+lift.y,0),vec(0,70,0)]];
  const fingers=motion.fingers.map((f,j)=>{
    const r=X.clone().applyAxisAngle(Y,-f.theta*rad);
    const tangent=vec().crossVectors(r,Y);
    const pt=(x,y,z=0)=>r.clone().multiplyScalar(x).setY(y).addScaledVector(tangent,z);
    const a=row[j*4],b=row[j*4+1],k=f.first;
    const root=pt(34,-33),mid=pt(...f.j2);
    const J1=pivot(root,rot(tangent,-a-f.base));
    const J2=chain(J1,pivot(mid,rot(tangent,-b-f.end+f.base)));
    set([k,k+4,k+5,k+7],J1);set([k+1,k+6],J2);
    const bend=(x,y,angle)=>pt(-x,-y).applyAxisAngle(tangent,-angle*rad);
    const hinge=apply(J1,mid);
    const end=hinge.clone().add(bend(3.25,14,a+b));
    lines.push([apply(j===2?one:two,pt(29.4,j===2?9:.5)),pt(29.4,-28),
      root.clone().add(bend(3.65,5,a)),hinge.clone().add(bend(3.65,-5,a)),hinge.clone().add(bend(3.25,4,a+b)),end]);
    const pad=pt(f.limit+row[4*j+3],row[4*j+2],f.tangent);
    return {root,hinge,pad,touch:q>=f.hit,tag:pad.clone().addScaledVector(r,11)};
  });
  return {lines,fingers};
}

function exploded(parts,steps,p){
  const t=smooth(62,72,p);
  for(const {ids,interval:[a,b],offset} of steps.channels){
    const delta=vec().fromArray(offset).multiplyScalar(1-smooth(a,b,p));
    for(const id of ids) parts[id].position.add(delta);
  }
  if(t===1)return;
  // Interpolate the centres in space, not the STEP origins. This prevents
  // a long lever from orbiting the world origin as its local frame turns.
  parts.forEach((mesh,i)=>{
    const {pos,q,centre}=mesh.userData;
    const from=centre.clone().applyQuaternion(q).add(pos);
    const to=centre.clone().add(mesh.position);
    const s=smooth(62.3+(i%5)*.22,71.9,p);
    mesh.quaternion.copy(q).slerp(quat(),s);
    mesh.position.lerpVectors(from,to,s);
    // Keep the three fingers and drive on opposite arcs instead of
    // sending the two groups through one another above the table.
    const side=i>=95||i>=16&&i<40 ? [85,-98,36] :
      i>=66 ? [-84,76,40] : i===0||i===65 ? [14,48,58] :
      i>=40 ? [22,-8,82] : [-38,-24,44];
    const arc=Math.sin(Math.PI*t);
    mesh.position.addScaledVector(vec(...side),arc);
    mesh.position.z+=arc*(i%5)*4;
    mesh.position.sub(centre.clone().applyQuaternion(mesh.quaternion));
  });
}

function cables(scene){
  const material=new T.MeshBasicMaterial({color:0xd1ff32});
  const rods=range(0,15).map(()=>{
    const obj=new T.Mesh(new T.CylinderGeometry(.47,.47,1,7),material);scene.add(obj);return obj;
  });
  return (lines,alpha)=>{
    let i=0;
    for(const line of lines) for(let j=1;j<line.length;j++){
      const a=line[j-1],b=line[j],rod=rods[i++];
      rod.visible=alpha>0;
      if(!rod.visible)continue;
      rod.position.lerpVectors(a,b,.5);
      rod.scale.set(alpha,a.distanceTo(b),alpha);
      rod.quaternion.setFromUnitVectors(Y,b.clone().sub(a).normalize());
    }
  };
}

function makeTarget(scene){
  const group=new T.Group();
  const orange=new T.MeshStandardMaterial({color:0xff4922,roughness:.55});
  const body=new T.Mesh(new T.CylinderGeometry(15,15,52,64),orange);
  body.castShadow=body.receiveShadow=true;group.add(body);
  const rim=new T.MeshStandardMaterial({color:0x86210c});
  for(const y of [-23,-21,23]){
    const band=new T.Mesh(new T.CylinderGeometry(15.04,15.04,.55,64),rim);
    band.position.y=y;group.add(band);
  }
  for(const y of [-26,26]){
    const ring=new T.Mesh(new T.TorusGeometry(10,.38,6,48),rim);
    ring.rotation.x=Math.PI/2;ring.position.y=y;group.add(ring);
  }
  scene.add(group);return group;
}

// yaw, elevation, roll, look-at xyz, required width/height in mm, screen centre x
function cameraPose(camera,p,w,h,mobile){
  const cover=[-13,15,-23,0,-13,0,146,210,.696];
  const palm=[-12,-60,-8,0,-68,0,141,149,.688];
  const layout=[0,0,0,0,0,0,380,231,.66];
  const spread=[-20,15,-28,0,-1,0,320,371,.68];
  const stops=[
    [0,cover],[7,[-7,3,-11,0,-22,0,152,212,.69]],[15,palm],[20,palm],
    [23,[-13,18,-10,0,48,0,137,118,.69]],[27,[-23,1,-6,0,13,0,102,105,.69]],
    [29,[-33,-9,-5,0,9,0,108,104,.69]],[33,palm],[35,palm],
    [40,[-24,28,-18,0,-6,0,160,235,.69]],[43,[-20,48,-20,0,0,0,190,248,.68]],
    [43.01,layout],[53.5,layout],
    [55,[0,0,0,-33,-61,0,235,152,.66]],[57,[0,0,0,27,-21,0,172,114,.66]],
    [59,[0,0,0,47,-22,0,170,114,.66]],[60.5,[0,0,0,99,49,0,210,136,.66]],[61.85,layout],[62,layout],
    [66.5,[-14,16,-12,2,0,42,443,314,.67]],[72,spread],[77,spread],
    [84,[-23,9,-22,0,1,0,296,364,.68]],[89,[-17,8,-12,0,7,0,242,341,.69]],
    [94,[-16,13,-18,0,-8,0,158,242,.696]],[96,cover],[101,cover]];
  const k=stops.findIndex(stop=>stop[0]>p);
  const [a,A]=stops[k-1],[b,B]=stops[k];
  const [yaw,pitch,roll,x,y,z,width,height,cx]=A.map((v,j)=>mix(v,B[j],smooth(a,b,p)));
  const table=smooth(43,43.01,p)-smooth(62,69,p);
  const span=Math.max(height/(mobile?.55:.866),width/(mobile?.93:.54+.085*table)*h/w);
  const hw=span*w/h, dx=mobile?.5:cx,dy=mobile?.293:.46;
  camera.left=-dx*hw;camera.right=(1-dx)*hw;camera.top=span*dy;camera.bottom=span*(dy-1);
  camera.quaternion.copy(rot(Y,yaw)).multiply(rot(X,-pitch)).multiply(rot(Z,roll));
  camera.position.set(0,0,850).applyQuaternion(camera.quaternion).add(vec(x,y,z));
  camera.updateProjectionMatrix();camera.updateMatrixWorld();
}

export function poseAt(parts,motion,steps,p){
    const stage=p>=43.01;
    const q=motion.fingers[0].hit*smooth(9,18,p)+(1-motion.fingers[0].hit)*smooth(23,33,p)-smooth(35,39.6,p);
    parts.forEach(mesh=>{mesh.position.set(0,0,0);mesh.quaternion.identity()});
    const {lines,fingers}=poseGrip(parts,motion,Math.max(0,Math.min(1,q)));
    if(stage){
      parts.forEach(mesh=>{mesh.position.set(0,0,0);mesh.quaternion.identity()});
      exploded(parts,steps,p);
      // Return from the saved STEP posture to the open pose without a cut.
      const blend=smooth(93,96,p);
      if(blend>0){
        const saved=parts.map(m=>({d:m.position.clone(),q:m.quaternion.clone()}));
        poseGrip(parts,motion,0);
        parts.forEach((m,i)=>{m.position.lerp(saved[i].d,1-blend);m.quaternion.slerp(saved[i].q,1-blend)});
      }
    }
    return {lines,fingers};
}

export async function createScene(host,lost){
  const mobile=matchMedia('(max-width: 900px), (pointer:coarse)').matches;
  // A software rasterizer has no GPU parallelism. Use the same lower LOD
  // as a phone for the whole session, never swap geometry while scrolling.
  const probe=document.createElement('canvas');
  const gl=probe.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'});
  if(!gl)throw Error('WebGL2 unavailable');
  const info=gl.getExtension('WEBGL_debug_renderer_info');
  const software=info&&/swiftshader|llvmpipe|software rasterizer/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
  const lite=mobile||software;
  const [raw,table,motion,steps]=await Promise.all([lite?'r6-mobile.bin':'r6-bodies.bin','parts.json','motion.json','assembly-steps.json'].map(get));
  if([table,motion,steps].some(x=>x.revision!=='R6'))throw Error('Mismatched assets');
  const parts=solids(raw,table.parts);
  const renderer=new T.WebGLRenderer({canvas:probe,context:gl,alpha:true,antialias:true});
  const canvas=renderer.domElement;
  canvas.addEventListener('webglcontextlost',lost,{once:true});
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,1,2000);
  scene.add(...parts);
  const wire=cables(scene),target=makeTarget(scene);
  const ring=new T.Mesh(new T.TorusGeometry(4.7,.55,8,40),new T.MeshBasicMaterial({color:0xd1ff32,depthTest:false}));
  ring.renderOrder=9;scene.add(ring);
  const floor=new T.Mesh(new T.PlaneGeometry(390,229),new T.ShadowMaterial({opacity:.82}));
  floor.position.z=-.4;floor.receiveShadow=true;scene.add(floor);
  const hemi=new T.HemisphereLight(0xfff8f0,0xd6e0ff,1.45);
  function sun(x,y,z,color,intensity){
    const l=new T.DirectionalLight(color,intensity);l.position.set(x,y,z);scene.add(l);return l;
  }
  const key=sun(-140,200,440,0xfff6e5,2.55);
  const rim=sun(2,3,-3,0xdaeeff,3.6);
  const fill=sun(3,-4,2,0xf8faff,1.25);
  const spot=new T.PointLight(0xfffbdf,0,140,2);scene.add(spot,hemi);
  key.castShadow=true;
  key.shadow.mapSize.setScalar(lite?768:1024);key.shadow.radius=4;
  Object.assign(key.shadow.camera,{left:-235,right:235,bottom:-235,top:235,near:100,far:900});
  key.shadow.camera.updateProjectionMatrix();key.shadow.bias=-.00012;key.shadow.normalBias=.24;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  const axes=[];
  for(const i of [18,20,26,28,34,36,48,50,75,4,6,8,5,7,9,40,41]){
    const geo=new T.BufferGeometry().setFromPoints([vec(),vec()]);
    const line=new T.Line(geo,new T.LineDashedMaterial({color:0xd1ff32,dashSize:2.7,gapSize:2.2,transparent:true,depthWrite:false}));
    line.frustumCulled=false;axes.push([line,i]);scene.add(line);
  }
  let w,h;
  function resize(low,exportScale){
    w=host.clientWidth;h=host.clientHeight;
    renderer.setPixelRatio(exportScale??Math.min(devicePixelRatio,low?1:mobile?1.45:1.7,Math.sqrt((software?810000:2600000)/(w*h))));
    renderer.setSize(w,h,false);
    renderer.shadowMap.enabled=!low;
  }
  function draw(p){
    const mobile=matchMedia('(max-aspect-ratio:1/1)').matches;
    const stage=p>=43.01;
    const {lines,fingers}=poseAt(parts,motion,steps,p);
    wire(lines,stage?smooth(94.7,96,p):1);
    const presence=(1-smooth(37.4,40,p));
    target.visible=presence>0;target.position.set(motion.target[0],-89-85*(1-presence),motion.target[1]);target.scale.setScalar(presence);
    floor.visible=stage&&p<64;floor.material.opacity=.53*(1-smooth(62,64,p));
    const detail=smooth(53,54.8,p)-smooth(59,61.8,p);
    const hero=1-smooth(0,18,p)+smooth(88,96,p);
    const flat=smooth(41,43,p)-smooth(62,70,p);
    key.intensity=2.05-1.05*detail;
    key.position.set(-180+90*flat,260-160*flat,330+170*flat);
    key.shadow.camera.zoom=1+1.08*hero+.42*(smooth(10,20,p)-smooth(35,40,p));
    key.shadow.camera.updateProjectionMatrix();
    hemi.intensity=1.21-detail*.55;rim.intensity=4.45+hero*.85-detail;fill.intensity=.96-detail*.42;
    fill.position.set(3,-4,2+flat*4);
    spot.position.copy(at(parts[75])).lerp(at(parts[42]),smooth(55,57,p)).lerp(at(parts[43]),smooth(57,59,p)).addScaledVector(Z,45);
    spot.intensity=detail*4200;
    cameraPose(camera,p,w,h,mobile);
    ring.visible=(p>=18&&p<21)||(p>=32&&p<35);ring.position.copy(fingers[0].pad);ring.quaternion.copy(camera.quaternion);
    for(const [line,i] of axes){
      line.material.opacity=.86*(smooth(68,72,p)-smooth(78,86,p));
      line.visible=line.material.opacity>0;
      if(!line.visible)continue;
      const to=at(parts[i]),from=to.clone();
      const ch=steps.channels.find(s=>s.ids.includes(i)&&['hinge pin','lever pin','drum','frame fasteners','guide'].includes(s.name));
      from.sub(vec().fromArray(ch.offset).multiplyScalar(1-smooth(...ch.interval,p)));
      const a=line.geometry.attributes.position;
      a.setXYZ(0,...from.toArray());a.setXYZ(1,...to.toArray());a.needsUpdate=true;line.computeLineDistances();
    }
    renderer.render(scene,camera);
    const project=v=>{const a=v.clone().project(camera);return [(1+a.x)/2,(1-a.y)/2]};
    return {fingers,tags:[...fingers.map(f=>f.tag),...[43,42,67,2,25].map(i=>at(parts[i])),
      ...[[-171,14],[-171,99],[-1,14],[65,99],[155,99],[83,14]].map(([x,y])=>vec(x,y,0))].map(project)};
  }
  host.append(canvas);
  return {resize,draw,dispose(){canvas.remove();renderer.dispose();renderer.forceContextLoss()}};
}
