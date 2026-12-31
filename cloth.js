/* Cape cloth: a small mass-spring sheet in world space.  It hangs from the shoulders, rests on the
   back and legs, trails when its wearer moves, and a light wind lifts it from underneath. */
import * as THREE from 'three';
const V3=THREE.Vector3;
const COLS=11,ROWS=15,STEP=1/60;
const a=new V3(),b=new V3(),c=new V3(),fwd=new V3(),right=new V3(),inv=new THREE.Matrix4();
let clock=0;

export function createCape(h,material,{top,length,width}){
  const geo=new THREE.PlaneGeometry(1,1,COLS-1,ROWS-1);
  const mesh=new THREE.Mesh(geo,material);mesh.castShadow=true;mesh.frustumCulled=false;h.g.add(mesh);
  const n=COLS*ROWS,pin=[],restH=new Float32Array(ROWS),segV=length/(ROWS-1);
  for(let i=0;i<COLS;i++){const x=(i/(COLS-1)-.5)*.46*width;pin.push(new V3(x,top-h.J.chest.y-Math.abs(x)*.05,-.16+x*x*1.9))}
  for(let r=0;r<ROWS;r++)restH[r]=.46*width/(COLS-1)*(1+r/(ROWS-1)*.55);
  h.cape=mesh;
  h.cloth={mesh,pin,segV,restH,p:new Float32Array(n*3),q:new Float32Array(n*3),ready:false,acc:0,
    seed:Math.random()*10,caps:Array.from({length:9},()=>({a:new V3(),b:new V3(),r:.1}))};
}

const CAPS=[['hips','chest',.175],['chest','neck',.15],['thighL','shinL',.105],['thighR','shinR',.105],['shinL','footL',.08],['shinR','footR',.08],['uarmL','farmL',.07],['uarmR','farmR',.07],['hips','hips',.19]];

function frame(h){
  const C=h.cloth,B=h.B;h.g.updateMatrixWorld(true);
  const s=h.g.matrixWorld.getMaxScaleOnAxis();
  CAPS.forEach(([x,y,r],i)=>{B[x].getWorldPosition(C.caps[i].a);B[y].getWorldPosition(C.caps[i].b);C.caps[i].r=r*s});
  /* the way the back faces, taken from the chest so that bows and spins carry the cloth with them */
  const e=B.chest.matrixWorld.elements;fwd.set(e[8],0,e[10]).normalize();right.set(fwd.z,0,-fwd.x);
  return s}

function reset(h,s){
  const C=h.cloth,{p,q}=C;
  for(let i=0;i<COLS;i++){a.copy(C.pin[i]).applyMatrix4(h.B.chest.matrixWorld);
    for(let r=0;r<ROWS;r++){const k=(r*COLS+i)*3,d=Math.min(1,r/3);
      p[k]=q[k]=a.x-fwd.x*.06*d*s;p[k+1]=q[k+1]=a.y-r*C.segV*s;p[k+2]=q[k+2]=a.z-fwd.z*.06*d*s}}
  C.ready=true}

function link(p,i,j,rest,wi,wj){
  const x=p[j]-p[i],y=p[j+1]-p[i+1],z=p[j+2]-p[i+2],d=Math.sqrt(x*x+y*y+z*z)||1e-6,k=(d-rest)/d/(wi+wj||1);
  p[i]+=x*k*wi;p[i+1]+=y*k*wi;p[i+2]+=z*k*wi;p[j]-=x*k*wj;p[j+1]-=y*k*wj;p[j+2]-=z*k*wj}

function substep(h,s,t){
  const C=h.cloth,{p,q,segV,restH}=C,hips=C.caps[0].a;
  /* a soft breeze from behind with slow gusts; a moving wearer drags through still air */
  const gust=.55+.45*Math.sin(t*.7+C.seed)*Math.sin(t*1.9+C.seed*2);
  const wx=-fwd.x*.35*gust+.22*Math.sin(t*.31+C.seed),wz=-fwd.z*.35*gust+.22*Math.cos(t*.23+C.seed),drag=1.3*STEP;
  for(let r=1;r<ROWS;r++)for(let i=0;i<COLS;i++){const k=(r*COLS+i)*3,low=r/(ROWS-1);
    const vx=(p[k]-q[k])/STEP,vy=(p[k+1]-q[k+1])/STEP,vz=(p[k+2]-q[k+2])/STEP;
    q[k]=p[k];q[k+1]=p[k+1];q[k+2]=p[k+2];
    const flutter=Math.sin(t*5.3+i*.9+r*.55+C.seed)*low;
    const lift=(Math.max(0,Math.sin(t*1.3+i*.45+C.seed))*gust*1.5+Math.min(4,Math.hypot(vx,vz))*.22)*low;
    const nx=vx+(wx-vx)*drag-fwd.x*flutter*STEP*1.1,ny=vy*(1-drag)+(lift-9.0)*STEP,nz=vz+(wz-vz)*drag-fwd.z*flutter*STEP*1.1;
    p[k]+=nx*STEP;p[k+1]+=ny*STEP;p[k+2]+=nz*STEP}
  for(let it=0;it<3;it++){
    for(let r=1;r<ROWS;r++)for(let i=0;i<COLS;i++){const k=(r*COLS+i)*3;
      link(p,k-COLS*3,k,segV*s,r===1?0:1,1);
      if(i)link(p,k-3,k,restH[r]*s,1,1);
      if(r>1&&it===0){const u=k-COLS*6,x=p[k]-p[u],y=p[k+1]-p[u+1],z=p[k+2]-p[u+2];
        if(x*x+y*y+z*z<(segV*s*1.7)**2)link(p,u,k,segV*s*1.85,r===2?0:.35,.35)}}
    /* never further from its shoulder than the cloth is long */
    for(let r=2;r<ROWS;r++)for(let i=0;i<COLS;i++){const k=(r*COLS+i)*3,o=i*3,x=p[k]-p[o],y=p[k+1]-p[o+1],z=p[k+2]-p[o+2],d=Math.sqrt(x*x+y*y+z*z),max=r*segV*s*1.02;
      if(d>max){const f=max/d;p[k]=p[o]+x*f;p[k+1]=p[o+1]+y*f;p[k+2]=p[o+2]+z*f}}
  }
  for(let r=1;r<ROWS;r++)for(let i=0;i<COLS;i++){const k=(r*COLS+i)*3;
    for(const cap of C.caps){const ax=cap.a.x,ay=cap.a.y,az=cap.a.z,bx=cap.b.x-ax,by=cap.b.y-ay,bz=cap.b.z-az,len=bx*bx+by*by+bz*bz;
      let u=len?((p[k]-ax)*bx+(p[k+1]-ay)*by+(p[k+2]-az)*bz)/len:0;u=u<0?0:u>1?1:u;
      const x=p[k]-ax-bx*u,y=p[k+1]-ay-by*u,z=p[k+2]-az-bz*u,d2=x*x+y*y+z*z;
      if(d2<cap.r*cap.r){const d=Math.sqrt(d2)||1e-6,f=cap.r/d-1;p[k]+=x*f;p[k+1]+=y*f;p[k+2]+=z*f}}
    /* the cloth belongs on the back: it may wrap the sides but not pass through to the front */
    const rx=p[k]-hips.x,rz=p[k+2]-hips.z,depth=rx*fwd.x+rz*fwd.z,side=Math.abs(rx*right.x+rz*right.z);
    if(depth>-.13*s&&side<.3*s&&p[k+1]>hips.y-.55*s){const push=-.13*s-depth;p[k]+=fwd.x*push;p[k+2]+=fwd.z*push}
    if(p[k+1]<h.g.position.y+.03){p[k+1]=h.g.position.y+.03;q[k]+=(p[k]-q[k])*.5;q[k+2]+=(p[k+2]-q[k+2])*.5}
  }
}

export function updateCape(h,dt){
  const C=h.cloth;if(!C||!h.g.visible){if(C)C.ready=false;return}
  clock=performance.now()/1000;
  const s=frame(h),{p,q}=C;
  if(C.ready){a.copy(C.pin[5]).applyMatrix4(h.B.chest.matrixWorld);if(Math.hypot(a.x-p[15],a.y-p[16],a.z-p[17])>1.2)C.ready=false}
  let steps;
  if(!C.ready){reset(h,s);steps=45}else{C.acc+=Math.min(.12,dt);steps=Math.min(6,Math.floor(C.acc/STEP));C.acc-=steps*STEP}
  if(!steps&&dt>0)return;
  /* carry the shoulders smoothly from where they were to where they are now */
  const from=[];for(let i=0;i<COLS;i++)from.push(p[i*3],p[i*3+1],p[i*3+2]);
  const to=C.pin.map(v=>v.clone().applyMatrix4(h.B.chest.matrixWorld));
  for(let n=1;n<=steps;n++){const u=n/steps;
    for(let i=0;i<COLS;i++){const k=i*3,v=to[i];p[k]=from[k]+(v.x-from[k])*u;p[k+1]=from[k+1]+(v.y-from[k+1])*u;p[k+2]=from[k+2]+(v.z-from[k+2])*u}
    substep(h,s,clock-(steps-n)*STEP)}
  const geo=C.mesh.geometry,at=geo.attributes.position;inv.copy(h.g.matrixWorld).invert();
  for(let i=0;i<COLS*ROWS;i++){c.set(p[i*3],p[i*3+1],p[i*3+2]).applyMatrix4(inv);
    /* a shallow fold down the length keeps it reading as cloth and not as a board */
    const col=i%COLS,r=(i/COLS)|0;c.z-=Math.sin(col*1.9)*.014*Math.min(1,r/4);
    at.setXYZ(i,c.x,c.y,c.z)}
  at.needsUpdate=true;geo.computeVertexNormals()}

/* A flag or hanging banner stirring in the breeze.  pin is the edge that is held: 'left' or 'top'. */
export function flag(material,w,h,pin='top'){
  const geo=new THREE.PlaneGeometry(w,h,8,10),base=geo.attributes.position.array.slice(),mesh=new THREE.Mesh(geo,material),ph=Math.random()*9;
  mesh.castShadow=true;
  mesh.onBeforeRender=()=>{const t=performance.now()/1000,p=geo.attributes.position;
    for(let i=0;i<p.count;i++){const x=base[i*3],y=base[i*3+1],free=pin==='top'?(h/2-y)/h:(x+w/2)/w;
      p.setZ(i,(Math.sin(t*3.1-free*5+x*2+ph)*.11+Math.sin(t*5.3-free*9+y*3+ph)*.035)*free*Math.min(1.4,w+.2))}
    p.needsUpdate=true;geo.computeVertexNormals()};
  return mesh}
