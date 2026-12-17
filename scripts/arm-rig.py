"""Rebuild the V1/R6 display poses from the verified web export. Python 3, numpy, scipy.
Run from the source root. Never reads or writes the native assembly."""
from pathlib import Path
from hashlib import sha256
import json, gzip, struct, math
import numpy as np
from scipy.spatial.transform import Rotation
from scipy.optimize import brentq, least_squares
from collections import Counter

root=Path('public/cases/arm')
raw=(root/'r6-bodies.bin').read_bytes()
digest=sha256(raw).hexdigest()
assert digest=='acba5288b88b0b2fdfd56b777653f2768ae961f286258a903fee156806f428dd'
b=gzip.decompress(raw)
p=8; v=[]; faces=[]
for i in range(98):
    n,m=struct.unpack_from('<II',b,p);p+=8
    pts=np.frombuffer(b,'<i2',3*n,p).reshape(-1,3)/256;p+=6*n
    f=np.frombuffer(b,'<u2',3*m,p).reshape(-1,3);p+=6*m
    v.append(pts);faces.append(f)
assert p==len(b)
def arr(a): return np.round(a,7).tolist()
def save(name,data): (root/(name+'.json')).write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')
def rot(axis,deg): return Rotation.from_euler(axis,deg,degrees=True).as_matrix()
def X(a): return rot('x',a)
def Y(a): return rot('y',a)
def Z(a): return rot('z',a)
U=np.eye(3); N=Y(-30); parts={}; rectangles={}
def put(i,name,group,x,y,R=U):
    assert i not in parts
    a=v[i]@R.T; size=np.ptp(a,0)
    shift=np.array([x-180,105-y,size[2]/2])-(a.min(0)+a.max(0))/2
    rectangles[i]=(x,y,*size[:2])
    parts[i]=dict(instanceId='R6-%02d'%i,partId=name,module=group,flat=[*arr(shift),*arr(Rotation.from_matrix(R).as_quat())])
put(0,'P78','wrist',42,43,X(90));put(65,'M78','wrist',129,43,X(-90))
for j in range(3):
    put(j+1,'W65','wrist',186+21*j,42,Y([60,180,-60][j]))
for j,theta in enumerate([120,0,-120]):
    i=16+8*j; y=14+29*j; R=Y(theta)
    put(i,'J1 link','finger',267,y,Z(90+[2.34,2.08,.04][j])@R)
    put(i+1,'J2 link','finger',310,y,Z(90+[43.25,43.1,40.8][j])@R)
    put(i+7,'J2 spring','return',351,y,R)
    put(95+j,'J1 spring','return',339,y,R)
    for k in [0,1]:
        put(i+2+2*k,'3×14 pin','hardware',270+26*k,103+j*10,Y(90)@R)
        put(i+3+2*k,'finger clip','hardware',317+12*k,103+j*10,R)
    put(i+6,'M2×3','hardware',345,103+j*10,R)
for j,i in enumerate([4,6,8,5,7,9]):
    put(i,'M3×12' if j<3 else 'M3×10','hardware',263+j*10,143)
    put(10+j,'M3 washer','hardware',263+j*10,158,X(90))
for j in range(2):put(40+j,'Ø3×70','differential',181+j*8,133)
put(42,'L1','differential',207,126,N);put(43,'L2','differential',227,127,Z(90)@N)
put(47,'fork','differential',203,190,N)
for j in range(3):
    R=[N,Y(60),Y(60)][j]
    put(44+j,'winder','differential',246,105+18*j,R)
    for k,name in enumerate(['M2 washer','spring washer','M2×4 head','M2×3']):
        put(52+j*4+k,name,'hardware',264+j*12,171+10*k,(Y(90)@R if k<2 else R))
for j in range(2):
    put(48+2*j,['3×17 pin','3×11 pin'][j],'differential',239,164+j*12,[N,Y(60)][j])
    put(49+2*j,'lever clip','differential',238+j*11,190,[Y(90)@N,N][j])
put(64,'M2×4','hardware',346,169)
for j,(x,y) in enumerate([(32,112),(30,153),(70,191),(30,187),(86,108),(92,142),(110,191),(138,148),(138,119),(147,188)]):
    put(66+j,['bracket','servo housing 1','servo motor','servo housing 2','servo housing 3','servo PCB','servo output','horn','end cap','drum'][j],'drive',x,y,N)
for j in range(4):
    put(76+2*j,'M3×12','hardware',322+j*10,143)
    put(77+2*j,'M3 nut','hardware',322+j*10,158,X(90))
    put(84+j,'Ø2×6','hardware',304+j*11,198,Y(90)@N)
    put(88+j,'M3×10','hardware',303+j*15,181,Y(90)@N)
put(92,'M2×4','hardware',354,169,N);put(93,'horn washer','hardware',305,169,N);put(94,'M3×5','hardware',320,169,Y(90)@N)
for i,(x,y,w,h) in rectangles.items():
    for k,(a,c,d,e) in rectangles.items():
        if k<i and abs(x-a)<(w+d)/2+1.2 and abs(y-c)<(h+e)/2+1.2:raise ValueError('OVERLAP',i,k,round(abs(x-a)-(w+d)/2,2),round(abs(y-c)-(h+e)/2,2))
counts=Counter(o['partId'] for o in parts.values())
for i in range(98):
    o=parts[i]; o['meshCount']=counts[o['partId']];o['anchor']='#eng-differential' if o['module']=='differential' else '#assembly'
    o['parentId']='ABC'[[24,16,32].index(16+8*((i-16)//8))] if 16<=i<40 else ('BAC'[i-95] if i>=95 else o['module'])
save('parts',dict(revision='R6',sha256=digest,units='mm',axes='X,-Y-20,-Z',pose='translation xyz, quaternion xyzw. STEP pose = identity. Exploded transforms in assembly-steps.',parts=[parts[i] for i in range(98)]))

# In each finger plane, +r is outward and y is up. Determine J2 from the pin.
# For the straight-sided cylinder the supporting radial point on a pad is a
# vertex of its projected profile. Clamp the tangent coordinate to pad width.
centre=np.array([7.,2.5]);radius=15.
rig=[]
def gap(f,a,b):
    R=Z(-a-f['base'])[:2,:2]; Q=Z(-a-b-f['end'])[:2,:2]
    piv=np.array([34,-33])
    tip=(f['vertices']-f['j2'])@Q.T+(f['j2']-piv)@R.T+piv
    r,y=tip[tip[:,0].argmin()]
    return r-f['limit'],y
for idx,(i,theta) in enumerate([(24,0),(16,120),(32,-120)]):
    R=Y(theta); pin=v[i+4]@R.T;j2=((pin.min(0)+pin.max(0))/2)[:2]
    a=(v[i+1]@R.T)[:,:2]
    mid=(a[a[:,0].argmin()]+a[a[:,1].argmin()])/2
    u=R[[0,2],:][:,[0,2]]@centre
    tangent=np.clip(u[1],-4,4)
    angle=lambda d: math.degrees(math.atan2(d[0],-d[1]))
    f=dict(id='ABC'[idx],first=i,theta=theta,j2=arr(j2),base=angle(j2-[34,-33]),end=angle(mid-j2),vertices=a,
      limit=u[0]+math.sqrt(radius**2-(tangent-u[1])**2),tangent=float(tangent))
    f['hit']=brentq(lambda q:gap(f,-15+30*q,36*q)[0],0,1)
    rig.append(f)
# Guide points in the rotating frames (J1 palm, J1 link, J2 link, J2 tip).
# Link-local span axes here are (+inward, +down).
def takeup(a,b):
    def L(A,B,q):return np.linalg.norm(Z(-q)[:2,:2]@B-A)
    def span(A,B,q0,q):return L(A,B,q0)-L(A,B,q)
    return span([4.6,-5],[3.65,5],-15,a)+span([3.65,-5],[3.25,4],0,b)
frames=[];err=[];limit=max(f['hit'] for f in rig)
for q in np.linspace(0,limit,161):
    joints=[]; lengths=[]
    for f in rig:
        h=f['hit']; b=36*min(q,h)+19*max(q-h,0)
        a=-15+30*q if q<=h else brentq(lambda a:gap(f,a,b)[0],-15,25)
        g,y=gap(f,a,b);assert g>-.00001 and -115<y<-63
        joints.extend([a,b,y,g]);lengths.append(takeup(a,b))
    # Solve the three projected changes at the branch winders. L2 is a child of L1.
    def residual(state):
        lift,alpha,beta=state
        one=X(alpha);two=one@Z(beta)
        pivot=np.array([0,-6.5,14.7])
        pts=[pivot@one.T+two@[x,-8.5,0] for x in (25.46,-25.46)]+[one@[0,-6.5,-29.4]]
        return np.array([pt[1] for pt in pts])+[15,15,6.5]+lift-lengths
    fit=least_squares(residual,[0,0,0],gtol=1e-12)
    err.append(np.max(np.abs(fit.fun)))
    frames.append(arr(joints+list(fit.x)))
for f in rig:
    del f['vertices'];f['hit']/=limit
print('contact', [f['hit'] for f in rig],frames[-1],max(err))
save('motion',dict(revision='R6',kind='illustration',conditions='Ø30, offset +7/+2.5 mm. Assumed coupling and roll after contact. Vertical branch travel matched to straight hole spans. No force, wrap, friction, preload or full interference solve.',target=[*centre,radius],fingers=rig,columns='[J1 deg,J2 deg,contact Y,radial gap] x ABC, fork mm, L1 deg, L2 relative deg',maxVerticalResidualMM=float(max(err)),samples=frames))

# Exploded pose is the sum of all the offsets. Each child shares its
# parent's translations until its own axial separation is taken up.
channels=[]
def step(ids,d,start,end,label):
    channels.append(dict(ids=list(ids),offset=arr(d),interval=[start,end],name=label))
up=np.array([0,1,0]); horn=np.array([.5,0,3**.5/2]); axis=np.cross(up,horn)
def elev(ids,d,a,b,name):step(ids,up*d,a,b,name)
for j,theta in enumerate([120,0,-120]):
    r=Y(-theta)[:,0];t=Y(-theta)[:,2];i=16+8*j; f=[*range(i,i+8),95+j]
    step(f,46*r-67*up,87+j*.35,90+j*.35,'finger')
    step([i+1,i+6],19*r-24*up,77,81,'distal')
    step([i+6],-t*14,81,84,'tip lock')
    for k in [i+2,i+4]:
        step([k],25*t,81,85,'hinge pin')
        step([k+1],-18*t,84,87,'clip')
    step([i+7,95+j],-14*r,78,81,'return')
elev([0,4,6,8,10,11,14],-34,90.8,92.4,'palm')
elev([65,5,7,9,12,13,15],38,91.5,93,'plate')
for i,r in enumerate([horn,[-1,0,0],[.5,0,-.8660254]]):step([i+1],np.array(r)*44,89,91.1,'W65')
for ids,d in [([4,6,8],-22),([5,7,9],22),([10,11,14],-10),([12,13,15],10)]:
    elev(ids,d,93,94.5,'frame fasteners')
step([40],axis*32,86,88,'guide');step([41],-axis*32,86,88,'guide')
elev([47,64],26,80,83,'fork');elev([64],-10,78,80,'lock')
elev([43,45,46,50,51,*range(56,64)],-22,79,82,'secondary')
for i,d in [(48,axis),(50,horn)]:
    step([i],-26*d,83,86,'lever pin');step([i+1],18*d,85,87,'clip')
for j,d in enumerate([axis,horn,horn]):
    k=52+4*j
    step([44+j],-19*d,77,80,'winder')
    for h in range(3):step([k+h],(10+6*h)*d,80+h,84+h,'winder lock')
    elev([k+3],13,80,83,'set screw')
drive=list(range(66,95))
elev(drive,74,92,94,'motor unit')
elev([i for i in drive if i!=66 and not 76<=i<=83],35,88,92,'servo')
elev(range(76,84,2),-20,94,95.5,'bracket screws')
elev(range(77,84,2),12,94,95,'nuts')
for i,d in [(67,13),(68,-13),(69,-47),(70,-23),(71,-35),(72,0),(73,30),(74,-63)]:
    step([i],d*horn,83,88,'servo body')
step(range(84,88),-82*horn,88,91,'servo screws')
step([75,*range(88,93)],52*horn,87,92,'drum')
step([93,94],40*horn,86,90,'horn fastener')
step(range(88,92),24*horn,92,94.8,'drum fasteners')
step([92],(-axis+up)*10,92,94,'drum lock')
save('assembly-steps',dict(revision='R6',verifiedManufacturingSequence=False,flat=62,exploded=[72,77],assembled=96,channels=channels))
