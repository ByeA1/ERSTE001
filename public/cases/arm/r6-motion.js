// R6 STEP body indices in display coordinates (X, -Y-20, -Z), millimetres.
// Each channel runs backwards from its illustrated offset to the exact CAD pose.
// These are exploded-view paths, not a collision-checked manufacturing sequence.
const ease = t => t<=0 ? 0 : t>=1 ? 1 : t*t*t*(10+t*(6*t-15));
const drop = (t,start,end) => 1-ease((t-start)/(end-start));

export function offsets(t) {
  const displacements = Array.from({length:98},()=>[0,0,0]);
  function shift(ids, amount, x, y, z) {
    for (const i of ids) {
      const p=displacements[i];
      p[0]+=x*amount;
      p[1]+=y*amount;
      p[2]+=z*amount;
    }
  }
  const axis=(ids,n)=>shift(ids,n,.8660254,0,-.5);
  const up=(ids,n)=>shift(ids,n,0,1,0);
  // Two stages, three winders, winding hardware, lever pins and guide rods.
  const lever=drop(t,0,.14),pins=drop(t,.08,.21);
  up([47,64],31*lever);
  up([43,45,46,50,51,56,57,58,59,60,61,62,63],-25*lever);
  up([64],-10*drop(t,.14,.21));
  for(const i of [48,50]){
    axis([i],-29*pins);
    axis([i+1],17*drop(t,.17,.23));
  }
  for(const [j,x,z] of [[0,-.5,-.8660254],[1,1,0],[2,-.5,.8660254]]){
    const k=52+j*4;
    shift([44+j],drop(t,.035,.155),26*x,0,26*z);
    for(let h=0;h<3;h++)shift([k+h],drop(t,.13,.25),-(31-h*7)*x,0,-(31-h*7)*z);
    up([k+3],12*drop(t,.165,.24));
  }
  axis([40],27*drop(t,.12,.25));
  axis([41],-27*drop(t,.12,.25));
  // Wrist. Fasteners travel with their carrier plates until the last stroke.
  const frame=drop(t,.29,.435),seat=drop(t,.36,.5);
  up([0,4,6,8,10,11,14],-55*frame);
  up([65,5,7,9,12,13,15],54*frame);
  up([4,6,8],-27*seat);
  up([5,7,9],27*seat);
  up([10,11,14],-8*seat);
  up([12,13,15],8*seat);
  const bow=drop(t,.25,.37);
  shift([1],bow,21,0,36.37);
  shift([2],bow,-42,0,0);
  shift([3],bow,21,0,-36.37);
  // Each of the three radial fingers has two hinge axes, two clips and two springs.
  for(const [j,x,z] of [[0,-.5,.8660254],[1,1,0],[2,-.5,-.8660254]]){
    const i=16+8*j, d=j*.017;
    const finger=[i,i+1,i+2,i+3,i+4,i+5,i+6,i+7,j+95];
    const base=drop(t,.50+d,.64+d);
    up(finger,-55*frame-36*base);
    shift(finger,base,36*x,0,36*z);
    up([i+1,i+6],-31*drop(t,.49+d,.59+d));
    up([i+6],-13*drop(t,.59+d,.7+d));
    for(const k of [i+2,i+4]){
      shift([k],22*drop(t,.6+d,.69+d),-z,0,x);
      shift([k+1],17*drop(t,.68+d,.715+d),z,0,-x);
    }
    shift([i+7,95+j],drop(t,.54+d,.62+d),-14*x,0,-14*z);
  }
  // Drive components, retaining hardware and drum. The horn axis is oblique.
  const drive=Array.from({length:29},(_,j)=>j+66);
  up(drive,54*frame+33*drop(t,.75,.87));
  up([76,78,80,82],-23*drop(t,.84,.94));
  up([77,79,81,83],11*drop(t,.82,.91));
  const servo=drop(t,.75,.89);
  up(drive.filter(i=>i!==66&&(i<76||i>83)),34*servo);
  for(const [i,dist] of [[67,10],[68,-20],[69,-35],[70,-52],[71,27],[72,44],[73,64],[74,-70]]){
    axis([i],dist*drop(t,.75,.865));
  }
  axis([84,85,86,87],-85*drop(t,.79,.91));
  axis([75,88,89,90,91,92],81*drop(t,.855,.955));
  axis([93,94],56*drop(t,.84,.931));
  axis([88,89,90,91],21*drop(t,.94,1));
  up([92],-12*drop(t,.93,1));
  return displacements;
}
