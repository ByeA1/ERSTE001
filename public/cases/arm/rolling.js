import {RenderFrameLimiter} from '../shared/render-frame.js';

const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const root=document.documentElement,scroller=$('#scroller'),host=$('#model'),screen=$('.screen');
const limiter=new RenderFrameLimiter(),reduce=matchMedia('(prefers-reduced-motion: reduce)');
const cues=$$('[data-at]'),tabs=$$('.chapters>span'),tags=$$('.tags b'),groups=$$('.inset g');
const pad=n=>String(n).padStart(2,'0');
const clamp=x=>Math.min(1,Math.max(x,0));
const en=()=>root.lang.startsWith('en');
const anchor={overview:0,architecture:26,motion:74,process:50,validation:100};
let scene,active=true,low=false,reduced=false,raf=0,run=0,progress=0,failed=false,busy=false;
function language(){
  for(const a of $$('[data-case]')){
    const url=new URL(a.href);url.searchParams.set('lang',en()?'en':'zh');
    if(a.href!==url.href)a.href=url.href;
  }
  request();
}
function display(p,{fingers,tags:points}){
  const c=p<8?0:p<40?1:p<62?2:p<96?3:4;
  const cue=cues.findLast(node=>p>=Number(node.dataset.at));
  const next=cues[cues.indexOf(cue)+1];
  for(const item of cues)item.hidden=item!==cue;
  const amount=Math.min(clamp((p-Number(cue.dataset.at))/.58),next?clamp((next.dataset.at-p)/.58):1);
  cue.style.opacity=p<1||p>=96?1:.45+.55*amount;
  cue.style.transform='translateX('+(p<1||p>=96?0:(amount-1)*14)+'px)';
  screen.dataset.chapter=c;
  screen.classList.toggle('detail',p>=52.9&&p<61.9);
  const zone=p>=54&&p<56?0:p>=56&&p<60?2:p>=60&&p<62?3:-1;
  $$('.zones>span').forEach((el,j)=>el.classList.toggle('on',zone===j));
  $$('.index-tags b').forEach((item,j)=>{
    const show=p>=47.3+j*.77&&p<53.5;
    item.hidden=!show;
    if(show){
      item.style.left=(points[j+8][0]*100)+'%';
      item.style.top=(points[j+8][1]*100)+'%';
    }
  });
  tabs.forEach((node,i)=>node.classList.toggle('current',c===i+1));
  $('.meter').textContent=pad(c)+'　/　'+String(Math.floor(p)).padStart(3,'0')+'%';
  $('.specs').hidden=c!==0&&c!==4;
  $('.mode').textContent=[['','原理示意　/　偏心抓取','R6　/　98 个网格实体','结构分解与装配示意',''],['','ILLUSTRATION　/　OFFSET GRIP','R6　/　98 SOLIDS','ILLUSTRATIVE ASSEMBLY','']][+en()][c];
  $('.number').style.opacity=clamp(1-p/8)+clamp((p-93)/3);
  $('.wipe').style.transform='translateX('+(-100+200*clamp((p-41.5)/3))+ '%) skew(-18deg)';
  $('.inset').style.display=p>=18&&p<34?'block':'none';
  groups.forEach((g,i)=>{
    const {root,hinge,pad,touch}=fingers[i];
    const xy=v=>[v.x*1.4,-v.z*1.4];
    const [x,y]=xy(pad);
    g.firstElementChild.setAttribute('d','M'+xy(root)+'L'+xy(hinge)+'L'+xy(pad));
    const dot=g.children[1];dot.setAttribute('cx',x);dot.setAttribute('cy',y);
    const text=g.lastElementChild;text.setAttribute('x',root.x*1.82);text.setAttribute('y',-root.z*1.82+4);
    g.classList.toggle('hit',touch);
  });
  tags.forEach((node,i)=>{
    const [x,y]=points[i];
    const show=i<3?((p>=10&&p<21)||(p>=32&&p<38)):i===3?((p>=26&&p<30)||(p>=58&&p<84)):i===4?((p>=26&&p<30)||(p>=56&&p<58)):p>=72&&p<77;
    const compact=matchMedia('(max-aspect-ratio:1/1)').matches;
    const dx=i<3?0:(i===3||i===5? (compact?.127:.078) : (compact?-.13:-.078));
    node.style.display=show&&y>.04&&y<(compact?.56:.89)&&x>(compact?.05:.38)&&x<.96?'block':'none';
    const left=Math.max(.065,Math.min(.93,x+dx));
    node.style.left=100*left+'%';
    node.style.setProperty('--lead',Math.abs(x-left)*100+'cqw');
    node.classList.toggle('right',dx>0);node.style.top=100*y+'%';
    node.classList.toggle('hit',i<3&&fingers[i].touch);
  });
}
function frame(now){
  raf=0;
  if(!active||document.hidden||!scene||!run)return;
  if(!limiter.admit(now,!low)){request();return}
  const start=performance.now();
  progress=clamp(scroller.scrollTop/run);
  const p=progress*100;
  try{
    display(p,scene.draw(p));
    host.dataset.pose=p.toFixed(4);
    host.dataset.state='ready';
    host.querySelector('img').hidden=true;
    limiter.recordFrame(performance.now()-start);
  }catch(e){fallback(e)}
}
function request(){
  if(!raf&&scene&&active&&!document.hidden)raf=requestAnimationFrame(frame);
}
function resize(){
  if(!scene)return;
  const old=run;
  run=$('main').offsetHeight-screen.offsetHeight;
  if(old&&run!==old)scroller.scrollTop=progress*run;
  scene.resize(low);limiter.reset();request();
}
function route(){
  if(!scene)return;
  const a=location.hash.slice(1);
  if(Object.hasOwn(anchor,a))scroller.scrollTop=run*anchor[a]/100;
  request();
}
function fallback(error){
  if(error){failed=true;console.warn('R6 static view',error)}
  root.classList.remove('live');
  const prev=scene;scene=null;prev?.dispose();
  host.querySelector('img').hidden=false;
  host.dataset.state='static';document.body.dataset.projectReady='ready';
}
async function load(){
  if(reduced||reduce.matches||failed){fallback();return}
  if(scene||busy)return;
  busy=true;
  root.classList.add('live');
  try{
    const {createScene}=await import('./r6-scene.js');
    scene=await createScene(host,()=>{if(scene)fallback(Error('Context lost'))});
    if(reduced||reduce.matches)return fallback();
    resize();
    const back=performance.getEntriesByType('navigation')[0]?.type==='back_forward';
    if(back&&typeof history.state?.armScroll==='number')scroller.scrollTop=history.state.armScroll*run;
    else route();
    host.dataset.bodies='98';
  }catch(e){fallback(e)}
  finally{busy=false}
}
scroller.addEventListener('scroll',request,{passive:true});
window.addEventListener('hashchange',route);
window.addEventListener('pagehide',()=>{
  if(scene)history.replaceState({...history.state,armScroll:progress},'');
});
window.addEventListener('pageshow',request);
window.addEventListener('message',e=>{
  if(e.origin!==location.origin||e.source!==parent)return;
  const m=e.data||{};
  if(m.type==='design-terminal:pause')active=false;
  if(m.type==='design-terminal:resume'){active=true;limiter.reset();request()}
  if(m.type==='design-terminal:case-policy'){low=!!(m.tier==='low');reduced=!!m.reduced;load();resize()}
});
document.addEventListener('visibilitychange',request);
reduce.addEventListener('change',load);
new MutationObserver(language).observe(root,{attributes:true,attributeFilter:['lang']});
new ResizeObserver(resize).observe(screen);
window.addEventListener('resize',resize);
language();load();
document.body.dataset.projectReady='ready';
// Prevent the initial PageDown/Space from targeting the non-scrolling body.
// Keep any focus the reader already moved into the global navigation.
if (window === window.top && document.activeElement === document.body) {
  scroller.focus({preventScroll:true});
}
