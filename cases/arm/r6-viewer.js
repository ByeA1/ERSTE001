import * as THREE from "../erste002/vendor/three.module.min.js";
import { RenderFrameLimiter } from "../shared/render-frame.js";
import { offsets } from "./r6-motion.js";

const $ = s => document.querySelector(s);
const host = $("#model"), range = $(".transport input"), play = $("#play");
const steps = [...document.querySelectorAll("[data-step]")];
const notes = [...document.querySelectorAll(".phase-notes p")];
const views = [...document.querySelectorAll(".modes button")];
const limiter = new RenderFrameLimiter();
const camera = new THREE.OrthographicCamera(-1,1,1,-1,1,2000);
const scene = new THREE.Scene(), parts = [];
const presets = [[1.51,.34,1.082],[1.62,.025,Math.PI/2],[1.12,-1.56,0]];
let renderer, frameId, lastTime, movement, viewpoint, yaw, pitch, roll, drag;
let active=true, visible=false, initialized=false, low=false, zoom=1;
let reduced=matchMedia("(prefers-reduced-motion:reduce)").matches;
let progress=0, direction=1, mode=0;
const art = host.querySelector("img");

function buildParts(buffer) {
  const data=new DataView(buffer);
  if(data.getUint32(0)!==0x41524d36 || data.getUint32(4,true)!==98) throw Error("Invalid R6 header");
  let start=8;
  const paint = (color,metalness,roughness) => new THREE.MeshStandardMaterial({color,metalness,roughness});
  const light=paint(0xdce0e1,.14,.42), dark=paint(0x353942,.16,.34);
  const orange=paint(0xff5908,.13,.35), steel=paint(0xccdae5,.56,.26);
  const motor=paint(0x282d35,.28,.33);
  for(let i=0;i<98;i++){
    const n=data.getUint32(start,true), m=data.getUint32(start+4,true);
    start+=8;
    const raw=new Int16Array(buffer,start,3*n);
    const position=Float32Array.from(raw,v=>v/256);
    start+=6*n;
    const indices=new Uint16Array(buffer,start,3*m);
    start+=6*m;
    const geo=new THREE.BufferGeometry();
    geo.setAttribute("position",new THREE.BufferAttribute(position,3));
    geo.setIndex(new THREE.BufferAttribute(indices,1));
    geo.computeVertexNormals();
    geo.computeBoundingBox();
    const material=[0,16,24,32,65].includes(i)?light :
      [1,2,3,44,45,46,47,66].includes(i)?dark :
      [17,25,33,42,43,75].includes(i)?orange :
      i>=67&&i<=70?motor:i>=71&&i<=74?dark:steel;
    const mesh=new THREE.Mesh(geo,material);
    scene.add(mesh);
    parts.push(mesh);
  }
  if(start!==buffer.byteLength)throw Error("Unexpected R6 data");
  scene.add(new THREE.HemisphereLight(0xfffaf4,0xc8d2e5,1.3));
  for(const [x,y,z,power,color] of [[2,4,3,2.2,0xfff4dd],[-1,1,-2,3.8,0xd4e8ff],[1,-3,1,1.3,0xffffff]]){
    const light=new THREE.DirectionalLight(color,power);
    light.position.set(x,y,z);
    scene.add(light);
  }
}

// Frame the moving bounds in camera space, including every screw and clip.
const inverse=new THREE.Matrix4(), transform=new THREE.Matrix4();
const box=new THREE.Box3(), extent=new THREE.Box3(), center=new THREE.Vector3();
function render() {
  const poses=offsets(progress);
  camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
  camera.lookAt(0,0,0);
  camera.rotateZ(roll);
  inverse.makeRotationFromQuaternion(camera.quaternion).invert();
  extent.makeEmpty();
  parts.forEach((part,i)=>{
    part.position.fromArray(poses[i]);
    part.updateMatrix();
    transform.multiplyMatrices(inverse,part.matrix);
    extent.union(box.copy(part.geometry.boundingBox).applyMatrix4(transform));
  });
  const aspect=host.clientWidth/Math.max(1,host.clientHeight);
  const half=.54*Math.max(extent.max.y-extent.min.y,(extent.max.x-extent.min.x)/aspect)/zoom;
  camera.left=-half*aspect; camera.right=half*aspect; camera.top=half; camera.bottom=-half;
  extent.getCenter(center);
  center.z+=850;
  camera.position.copy(center.applyQuaternion(camera.quaternion));
  camera.updateProjectionMatrix();
  renderer.render(scene,camera);
}

function sync(){
  const step=Math.max(0,Math.ceil(progress*4)-1);
  range.value=Math.round(progress*1000);
  $(".transport output").value=Math.round(progress*100)+"%";
  steps.forEach((b,i)=>{
    b.setAttribute("aria-pressed",String(i===step));
    b.classList.toggle("seated",progress>=(i+1)/4);
    notes[i].hidden=i!==step;
  });
  play.textContent=movement?"Ⅱ":"▶";
  play.setAttribute("aria-label",movement?"暂停 / Pause":"播放 / Play");
  host.dataset.pose=range.value;
}
function request(){
  if(initialized && visible && active && !document.hidden && !frameId)
    frameId=requestAnimationFrame(frame);
}
function frame(now) {
  frameId=0;
  if(!visible || !active || document.hidden)return;
  if(!limiter.admit(now,!low && !reduced)){request();return;}
  const start=performance.now();
  const dt=Math.min(65,now-(lastTime||now));
  lastTime=now;
  if(movement){
    const diff=movement.goal-progress;
    const advance=movement.speed*dt;
    if(Math.abs(diff)<=advance){
      progress=movement.goal;
      movement=null;
    } else progress+=Math.sign(diff)*advance;
    sync();
  }
  if(viewpoint){
    viewpoint.elapsed+=dt;
    const t=THREE.MathUtils.smootherstep(viewpoint.elapsed,0,480);
    [yaw,pitch,roll,zoom]=viewpoint.start.map((v,i)=>v+(viewpoint.end[i]-v)*t);
    if(t===1)viewpoint=null;
  }
  render();
  limiter.recordFrame(performance.now()-start);
  if(movement||viewpoint)request();
}
function go(goal,instant=false,seek=false) {
  // Keep the requested motion in view on a short screen.
  if(!instant && goal!==progress) {
    const rect=host.getBoundingClientRect();
    const top=$(".sequence").getBoundingClientRect().bottom;
    if(rect.top<top-8 || rect.bottom>innerHeight+8) $(".explorer").scrollIntoView({block:"start"});
  }
  lastTime=0;
  movement=null;
  if(goal!==progress)direction=Math.sign(goal-progress);
  if(instant || (seek && reduced))progress=goal;
  else if(goal!==progress)movement={goal,speed:seek?Math.abs(goal-progress)/850:1/9600};
  sync();
  request();
}
function view(index,instant=false){
  mode=index;
  const target=[...presets[index],1];
  if(instant||reduced||low){
    viewpoint=null;
    [yaw,pitch,roll,zoom]=target;
  }else{
    const delta=target[0]-yaw;
    target[0]=yaw+Math.atan2(Math.sin(delta),Math.cos(delta));
    viewpoint={start:[yaw,pitch,roll,zoom],end:target,elapsed:0};
  }
  views.forEach((b,i)=>b.setAttribute("aria-pressed",String(i===index)));
  lastTime=0;
  request();
}
function resize(){
  if(!renderer || !host.clientWidth || !host.clientHeight)return;
  renderer.setPixelRatio(Math.min(devicePixelRatio,low?1:1.8));
  renderer.setSize(host.clientWidth,host.clientHeight,false);
  request();
}
function resume(){lastTime=0;limiter.reset();request();}
window.addEventListener("message",e=>{
  if(e.origin!==location.origin||e.source!==parent)return;
  const msg=e.data||{};
  if(msg.type==="design-terminal:pause")active=false;
  if(msg.type==="design-terminal:resume"){active=true;resume();}
  if(msg.type==="design-terminal:case-policy"){
    reduced=msg.reduced;low=msg.tier==="low";
    resize();
  }
});
document.addEventListener("visibilitychange",resume);
function fallback(){
  initialized=false;
  art.hidden=false;
  renderer?.domElement.remove();
  for(const el of document.querySelectorAll(".transport,.modes,.directions,.bench-help,.phase-notes,.assembly-steps"))el.hidden=true;
  $(".static-note").hidden=false;
  host.dataset.state="static";
}
async function init(){
  const response=await fetch("r6-bodies.bin");
  if(!response.ok)throw Error("Missing R6 scene");
  const bytes=await response.arrayBuffer();
  const raw=new Uint8Array(bytes);
  const buffer=raw[0]===31&&raw[1]===139
    ?await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()
    :bytes;
  buildParts(buffer);
  renderer=new THREE.WebGLRenderer({alpha:true,antialias:true});
  const canvas=renderer.domElement;
  canvas.style.cssText="width:100%;height:100%";
  canvas.addEventListener("webglcontextlost",fallback,{once:true});
  canvas.onpointerdown=e=>{
    viewpoint=null;
    drag=[e.clientX,e.clientY];
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{
    if(!drag)return;
    yaw-=(e.clientX-drag[0])*.009;
    pitch=THREE.MathUtils.clamp(pitch+(e.clientY-drag[1])*.009,-1.56,1.56);
    drag=[e.clientX,e.clientY];
    request();
  };
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=()=>drag=null;
  canvas.ondblclick=()=>view(mode);
  canvas.onwheel=e=>{
    if(!e.shiftKey)return;
    e.preventDefault();
    viewpoint=null;
    zoom=THREE.MathUtils.clamp(zoom*Math.exp(-e.deltaY*.001),.75,2.8);
    request();
  };
  range.oninput=()=>go(range.valueAsNumber/1000,true);
  play.onclick=()=>go(movement?progress:progress===0?1:progress===1?0:direction>0?1:0);
  $("#reset").onclick=()=>{go(0,true);view(0,true);};
  steps.forEach((b,i)=>{b.disabled=false;b.onclick=()=>go((i+1)/4,false,true);});
  views.forEach((b,i)=>b.onclick=()=>view(i));
  for(const button of document.querySelectorAll("[data-go]"))button.onclick=()=>go(+button.dataset.go===1?1:0);
  for(const el of document.querySelectorAll(".transport,.modes,.directions"))el.inert=false;
  host.append(canvas);
  art.hidden=true;
  view(0,true);
  resize();sync();render();
  initialized=true;
  host.dataset.state="ready";
  host.dataset.bodies=parts.length;
  new ResizeObserver(resize).observe(host);
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    resume();
  }).observe($(".explorer"));
}
// The terminal can reveal the R6 cover while the below-fold model streams in.
document.body.dataset.projectReady="ready";
init().catch(error=>{console.warn("R6 assembly preview unavailable",error);fallback();});
