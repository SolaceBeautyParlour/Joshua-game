import {CLIPS} from './clips.js';
/* Characters: MakeHuman base mesh and skin weights (CC0), dressed and animated in code. */
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {expression} from './anime.js';
import {createCape,updateCape,createHem,updateHem,HEMS} from './cloth.js';
import {surface} from './realism.js';
const V3=THREE.Vector3, Q=THREE.Quaternion, C=THREE.Color;
let DATA,BIN;
export async function loadHumans(){
  DATA=await fetch('chars.json').then(r=>r.json());
  const t=atob(DATA.bin),u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);
  BIN=u.buffer;delete DATA.bin;

}
const arr=(T,[off,n])=>new T(BIN,off,n);
let seed=1;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const noise3=(x,y,z)=>{const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-Math.floor(s)};
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);

/* ---------- materials ---------- */
function detailNormal(){
  const n=128,d=new Uint8Array(n*n*4),h=(x,y)=>Math.sin(x*Math.PI/4)*.25+Math.sin(y*Math.PI/4)*.25+noise3(x%n,y%n,3)*.6;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=(y*n+x)*4,nx=(h(x-1,y)-h(x+1,y)),ny=(h(x,y-1)-h(x,y+1)),v=new V3(nx,ny,1.6).normalize();
    d[i]=(v.x*.5+.5)*255;d[i+1]=(v.y*.5+.5)*255;d[i+2]=(v.z*.5+.5)*255;d[i+3]=255}
  const t=new THREE.DataTexture(d,n,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;
}
export const weave=detailNormal();
/* gently uneven height field: skin pores and hand-beaten metal */
function bumpNormal(cells,octaves,depth){
  const n=256,d=new Uint8Array(n*n*4),H=new Float32Array(n*n);
  for(let o=0;o<octaves;o++){const c=cells<<o,v=(x,y)=>noise3((x+c)%c,(y+c)%c,o*7+cells),amp=1/(1<<o);
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=x/n*c,w=y/n*c,i=u|0,j=w|0,a=smooth(u-i),b=smooth(w-j);
      H[y*n+x]+=amp*((v(i,j)*(1-a)+v(i+1,j)*a)*(1-b)+(v(i,j+1)*(1-a)+v(i+1,j+1)*a)*b)}}
  const h=(x,y)=>H[((y+n)%n)*n+(x+n)%n];
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=(y*n+x)*4,v=new V3((h(x-1,y)-h(x+1,y))*depth,(h(x,y-1)-h(x,y+1))*depth,1).normalize();
    d[i]=(v.x*.5+.5)*255;d[i+1]=(v.y*.5+.5)*255;d[i+2]=(v.z*.5+.5)*255;d[i+3]=255}
  const t=new THREE.DataTexture(d,n,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t;
}
const real=(kind,p)=>surface(new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:.8,...p}),kind);
const matte=real('wear',{vertexColors:true});
const metal=real('armor',{vertexColors:true,metalness:.85,roughness:.35});
const skinMat=real('skin',{vertexColors:true,roughness:.55});
const hairMat=real('hair',{vertexColors:true,roughness:.48});
let eyeMat;const eyeGeo={};
function eyes(){ if(eyeMat)return eyeMat;
  const c=document.createElement('canvas');c.width=1024;c.height=512;const x=c.getContext('2d');x.scale(4,4);
  x.fillStyle='#b9ada3';x.fillRect(0,0,256,128);
  for(const [r,col] of[[20,'#1b0e06'],[17,'#3a1f0e'],[12,'#56321a'],[7,'#070302']]){x.beginPath();x.arc(64,64,r,0,7);x.fillStyle=col;x.fill()}
  for(let i=0;i<90;i++){const a=i/90*7,k=noise3(i,3,1);x.strokeStyle=k>.5?'rgba(190,125,55,.45)':'rgba(20,8,2,.5)';x.lineWidth=.5;x.beginPath();x.moveTo(64+Math.cos(a)*7,64+Math.sin(a)*7);x.lineTo(64+Math.cos(a)*(12+k*5),64+Math.sin(a)*(12+k*5));x.stroke()}
  x.beginPath();x.arc(59,58,3,0,7);x.fillStyle='#fff';x.fill();
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return eyeMat=new THREE.MeshPhysicalMaterial({map:t,roughness:.3,clearcoat:1,clearcoatRoughness:.06});
}

/* ---------- geometry helpers ---------- */
function Build(){return {p:[],c:[],u:[],si:[],sw:[],idx:[]}}
function addVert(b,p,col,si,sw){b.p.push(p.x,p.y,p.z);b.c.push(col.r,col.g,col.b);b.u.push(Math.atan2(p.x,p.z)*1.6,p.y*9);if(si){b.si.push(...si);b.sw.push(...sw)}return b.p.length/3-1}
function geom(b){const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(b.c,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(b.u,2));
  if(b.si.length){g.setAttribute('skinIndex',new THREE.Uint8BufferAttribute(b.si,4));g.setAttribute('skinWeight',new THREE.Uint8BufferAttribute(b.sw,4,true))}
  g.setIndex(b.idx);g.computeVertexNormals();return g}
function shade(hex,p,amt=.14,scale=90){const k=1+(noise3(Math.round(p.x*scale),Math.round(p.y*scale),Math.round(p.z*scale))-.5)*amt;return new C(hex).multiplyScalar(k)}

/* ---------- body ---------- */
const variants={};
function variant(name){
  if(variants[name])return variants[name];
  const d=DATA.variants[name],P=arr(Float32Array,d.P),F=arr(Uint16Array,DATA.F),n=P.length/3,N=new Float32Array(n*3);
  const a=new V3(),b=new V3(),c=new V3();
  for(let i=0;i<F.length;i+=3){a.fromArray(P,F[i]*3);b.fromArray(P,F[i+1]*3);c.fromArray(P,F[i+2]*3);c.sub(b);a.sub(b);c.cross(a);
    for(let k=0;k<3;k++){const v=F[i+k]*3;N[v]+=c.x;N[v+1]+=c.y;N[v+2]+=c.z}}
  for(let i=0;i<n;i++){const l=Math.hypot(N[i*3],N[i*3+1],N[i*3+2])||1;N[i*3]/=l;N[i*3+1]/=l;N[i*3+2]/=l}
  const J={};for(const k in d.j)J[k]=new V3(...d.j[k]);
  return variants[name]={P,N,J,n};
}
const BONE=()=>Object.fromEntries(DATA.bones.map((b,i)=>[b,i]));

/* Split each triangle in four and round the new points off along the surface normals (Phong tessellation).
   Edges shared with triangles that are left alone stay straight, so no cracks open. */
const tones={},cloths={};
const cloth=c=>cloths[c]||(cloths[c]=real('wear',{color:c}));
const skinTone=c=>tones[c]||(tones[c]=real('skin',{color:c,roughness:.55}));

function subdivide(V,tris,pick){
  const key=(a,b)=>a<b?a*1e6+b:b*1e6+a,use=new Map(),chosen=tris.map(t=>!pick||t.every(i=>pick(V[i])));
  tris.forEach((t,k)=>{if(chosen[k])for(let e=0;e<3;e++){const q=key(t[e],t[(e+1)%3]);use.set(q,(use.get(q)||0)+1)}});
  const mids=new Map();
  const mid=(a,b)=>{const q=key(a,b);let m=mids.get(q);if(m!==undefined)return m;
    const A=V[a],C2=V[b],p=A.p.clone().add(C2.p).multiplyScalar(.5),n=A.n.clone().add(C2.n).normalize();
    /* only the face and head are rounded; elsewhere the skin must stay under the clothes */
    if(use.get(q)>1&&A.head&&C2.head){const pa=p.clone().addScaledVector(A.n,-p.clone().sub(A.p).dot(A.n)),pb=p.clone().addScaledVector(C2.n,-p.clone().sub(C2.p).dot(C2.n));p.lerp(pa.add(pb).multiplyScalar(.5),.7)}
    const w=new Map();for(const v of[A,C2])v.si.forEach((bone,i)=>{if(v.sw[i])w.set(bone,(w.get(bone)||0)+v.sw[i]/2)});
    const top=[...w].sort((x,y)=>y[1]-x[1]).slice(0,4),sum=top.reduce((s,x)=>s+x[1],0)||1,si=[0,0,0,0],sw=[0,0,0,0];
    top.forEach(([bone,x],i)=>{si[i]=bone;sw[i]=Math.round(x/sum*255)});
    m=V.push({p,n,si,sw,head:A.head&&C2.head})-1;mids.set(q,m);return m};
  const out=[];
  tris.forEach((t,k)=>{const [a,b,c]=t;if(!chosen[k]){out.push(t);return}const d=mid(a,b),e=mid(b,c),f=mid(c,a);out.push([a,d,f],[d,b,e],[f,e,c],[d,e,f])});
  return out}

/* outfit -> skinned geometries (skin, cloth, metal) */
const outfits={};
function outfit(o){
  const fine=!o.lod&&o.variant!=='soldier'&&o.variant!=='brute';
  const key=JSON.stringify([o.plain,fine,o.variant,o.lod,o.skin,o.tunic,o.armor,o.long,o.sash,o.helmet,o.greaves,o.hair,o.beard]);
  if(outfits[key])return outfits[key];
  const v=variant(o.variant),{P,N,J}=v,B=BONE(),si=arr(Uint8Array,DATA.si),sw=arr(Uint8Array,DATA.sw);
  let F=arr(Uint16Array,DATA.F);
  if(o.lod){const lu=arr(Uint16Array,DATA.lod);F=Array.from(arr(Uint16Array,DATA.FL),i=>lu[i])}
  const pos=i=>new V3().fromArray(P,i*3),nrm=i=>new V3().fromArray(N,i*3);
  const dom=i=>DATA.bones[si[i*4]];
  const along=(i,a,b)=>{const d=J[b].clone().sub(J[a]);return pos(i).sub(J[a]).dot(d)/d.lengthSq()};
  const waist=J.spine.y,hipY=J.thighL.y,neckY=J.neck.y;
  const torso=i=>['hips','spine','chest','clavL','clavR'].includes(dom(i));
  const sleeve=(i,t)=>['L','R'].some(s=>dom(i)==='uarm'+s&&along(i,'uarm'+s,'farm'+s)<t);
  const isTunic=i=>{const y=P[i*3+1];return ((torso(i)||dom(i)==='neck')&&y>hipY-.07&&y<neckY+.025)||sleeve(i,.62)||(dom(i).startsWith('thigh')&&y>hipY-.1)};
  const isCuirass=i=>{const y=P[i*3+1];return (torso(i)&&y>waist-.06&&y<neckY-.035&&Math.abs(P[i*3])<J.uarmL.x*.93)};
  const isShoulder=i=>['L','R'].some(s=>(dom(i)==='uarm'+s&&along(i,'uarm'+s,'farm'+s)<.34)||(dom(i)==='clav'+s&&Math.abs(P[i*3])>J.uarmL.x*.72&&P[i*3+1]>J.uarmL.y-.02));
  const isBracer=i=>['L','R'].some(s=>dom(i)==='farm'+s&&along(i,'farm'+s,'hand'+s)>.42&&along(i,'farm'+s,'hand'+s)<.93);
  const isSandal=i=>P[i*3+1]<.085;
  const isGreave=i=>['L','R'].some(s=>dom(i)==='shin'+s&&P[i*3+1]>.1&&P[i*3+1]<J.shinL.y-.05);
  const matteB=Build(),metalB=Build();
  /* the extra bones added in human(): the hem ring, then the jaw */
  const HEM=DATA.bones.length,JAW=HEM+HEMS;
  function shell(out,pred,thick,color,{smoothing=0,noise=.14,fold=0,neckline=false,drape=false}={}){
    const map=new Map(),verts=[],tri=[];
    for(let f=0;f<F.length;f+=3){if(!(pred(F[f])&&pred(F[f+1])&&pred(F[f+2])))continue;
      for(let k=0;k<3;k++){const i=F[f+k];if(!map.has(i)){map.set(i,verts.length);verts.push(i)}tri.push(map.get(i))}}
    let pts=verts.map(i=>{const p=pos(i),n=nrm(i);const w=fold?Math.sin(Math.atan2(p.x,p.z)*14+p.y*26)*fold:0;return p.addScaledVector(n,thick+w)});
    for(let it=0;it<smoothing;it++){const sum=pts.map(()=>new V3()),cnt=pts.map(()=>0);
      for(let t=0;t<tri.length;t+=3)for(let k=0;k<3;k++){const a=tri[t+k],b=tri[t+(k+1)%3];sum[a].add(pts[b]);cnt[a]++;sum[b].add(pts[a]);cnt[b]++}
      pts=pts.map((p,i)=>{const q=sum[i].divideScalar(cnt[i]||1);const off=q.clone().sub(pos(verts[i])),d=off.dot(nrm(verts[i]));if(d<thick)q.addScaledVector(nrm(verts[i]),thick-d);return q})}
    if(thick>0){const edges=new Map();
      for(let t=0;t<tri.length;t+=3)for(let k=0;k<3;k++){const a=tri[t+k],b=tri[t+(k+1)%3],key=a<b?a+'_'+b:b+'_'+a;edges.set(key,edges.has(key)?null:[a,b])}
      const nb=new Map();for(const e of edges.values())if(e){for(const [a,b] of[e,[e[1],e[0]]]){if(!nb.has(a))nb.set(a,[]);nb.get(a).push(b)}}
      for(let it=0;it<7;it++){const next=new Map();for(const [a,l] of nb){const q=new V3();for(const b of l)q.add(pts[b]);next.set(a,pts[a].clone().lerp(q.divideScalar(l.length),.65))}
        for(const [a,q] of next)pts[a]=q}}
    /* cut the collar along a clean curve, dipping a little at the front */
    /* a man's robe hangs flat across the chest rather than following the muscle */
    if(neckline&&drape){const lo=J.chest.y-.16,hi=neckY-.06,front=new Map();for(const p of pts)if(p.z>J.chest.z&&Math.abs(p.x)<.035&&p.y>lo&&p.y<hi){const k=Math.round(p.y*25);front.set(k,Math.max(front.get(k)??-9,p.z))}
      for(const p of pts){const z=front.get(Math.round(p.y*25));if(z!==undefined&&Math.abs(p.x)<.17&&p.z>z+.006)p.z=z+.006}}
    if(neckline)for(const p of pts)if(Math.abs(p.x)<.13){const top=neckY-.02-(p.z>J.neck.z?.028*Math.max(0,1-Math.abs(p.x)/.085):0);if(p.y>top)p.y=top}
    const base=out.p.length/3;
    pts.forEach((p,k)=>{const i=verts[k];addVert(out,p,typeof color==='function'?color(p,i):shade(color,p,noise),[...si.subarray(i*4,i*4+4)],[...sw.subarray(i*4,i*4+4)])});
    for(const t of tri)out.idx.push(base+t);
  }
  /* skin with painted face */
  const skin=new C(o.skin??0xa06c4a),eye=J.eyeL,mouth=J.mouth,front=eye.z;
  const hairCol=new C(o.hair??0x1c100a),beardCol=o.beard!=null?new C(o.beard):null;
  const paint=(p,onHead)=>{if(!o.plain)return skin.clone();const col=skin.clone().multiplyScalar(.94+noise3(p.x*310,p.y*310,p.z*310)*.1+noise3(Math.round(p.x*40),Math.round(p.y*40),7)*.06);
    const ax=Math.abs(p.x);
    if(p.y>mouth.y-.1){
      const lip=Math.hypot(p.x/.03,(p.y-mouth.y)/.012);if(lip<1&&p.z>mouth.z)col.lerp(new C(o.variant==='woman'?0x8e3a34:0x7c4138),.7*(1-lip*lip*.5));
      const cheek=Math.hypot(ax-.045,p.y-(eye.y-.035));if(cheek<.025&&p.z>front-.03)col.lerp(new C(0xa8503c),(1-cheek/.025)*.22);
      const brow=Math.abs(p.y-(eye.y+.021-(ax-.034)**2*5));if(brow<.0075&&ax>.01&&ax<.062&&p.z>front-.012)col.lerp(hairCol,.9*(1-brow/.009));
      const lid=Math.hypot((ax-eye.x)/.022,(p.y-eye.y)/.012);if(lid<1.15&&p.z>front-.004)col.multiplyScalar(.72);
      const scalp=p.y>eye.y+.062+Math.max(0,p.z-front+.02)*.2||(p.z<front-.085&&p.y>eye.y-.045)||(ax>.064&&p.z<front-.05&&p.y>eye.y-.015);
      if(scalp&&onHead)col.lerp(hairCol,.88);
      if(beardCol&&p.y<mouth.y+.012&&p.y>mouth.y-.085&&p.z>front-.075&&lip>1.1)col.lerp(beardCol,.82);
      else if(beardCol&&Math.abs(p.y-mouth.y-.016)<.006&&ax<.032&&p.z>mouth.z)col.lerp(beardCol,.8);
    }
    return col};
  const covered=i=>{const y=P[i*3+1];return (torso(i)&&y>hipY&&y<neckY-.07)||(o.long&&y<hipY&&y>.25&&Math.abs(P[i*3])<.22&&!dom(i).includes('arm')&&!dom(i).includes('hand'))};
  const isHidden=i=>{const y=P[i*3+1];return (torso(i)&&y>hipY-.07&&y<neckY-(o.plain&&Math.abs(P[i*3])<.13?.085:.005))||sleeve(i,.4)||(dom(i).startsWith('thigh')&&y>hipY-.1)};
  const skinB=Build();
  {const map=new Map(),V=[];let tris=[];
    for(let f=0;f<F.length;f+=3){if(covered(F[f])&&covered(F[f+1])&&covered(F[f+2]))continue;
      /* the tunic is cut from exactly these triangles, so the skin beneath is never seen and would only show through */
      if(o.tunic!=null&&isHidden(F[f])&&isHidden(F[f+1])&&isHidden(F[f+2]))continue;
      /* the anime head brings its own face; a smooth neck (added in human) joins it to the shoulders */
      const high=i=>P[i*3+1]>neckY-.045&&Math.abs(P[i*3])<.1;
      if(!o.plain&&high(F[f])&&high(F[f+1])&&high(F[f+2]))continue;
      if(!o.plain&&dom(F[f])==='head'&&dom(F[f+1])==='head'&&dom(F[f+2])==='head')continue;
      tris.push([0,1,2].map(k=>{const i=F[f+k];let m=map.get(i);if(m===undefined){m=V.push({p:pos(i),n:nrm(i),si:[...si.subarray(i*4,i*4+4)],sw:[...sw.subarray(i*4,i*4+4)],head:dom(i)==='head'})-1;map.set(i,m)}return m}))}
    if(!o.lod)tris=subdivide(V,tris);
    if(fine)tris=subdivide(V,tris,v=>v.head);
    for(const v of V){const col=paint(v.p,v.head);let si_=v.si,sw_=v.sw;const p=v.p,ax=Math.abs(p.x);
      if(o.plain&&v.head){
        /* chin and lower lip drop with the jaw */
        const k=smooth((mouth.y-p.y)/.003)*smooth((p.y-mouth.y+.085)/.035)*smooth((.06-ax)/.03)*smooth((p.z-mouth.z+.075)/.05);
        if(k>.02){const a=v.si.map((id,i)=>[id,v.sw[i]]).sort((a,b)=>b[1]-a[1]);const j=Math.round(k*255);si_=[a[0][0],a[1][0],a[2][0],JAW];const rest=(255-j)/((a[0][1]+a[1][1]+a[2][1])||1);sw_=[Math.round(a[0][1]*rest),Math.round(a[1][1]*rest),Math.round(a[2][1]*rest),j]}
        if(ax<.024&&Math.abs(p.y-mouth.y)<.007&&p.z<mouth.z-.005)col.multiplyScalar(.18)}
      addVert(skinB,v.p,col,si_,sw_)}
    for(const t of tris)skinB.idx.push(...t);}
  if(o.tunic!=null)shell(matteB,isTunic,o.armor!=null?.009:o.variant==='woman'?.018:.015,o.tunic,{fold:.0035,smoothing:o.lod?2:6,noise:o.plain?.2:.05,neckline:true,drape:o.variant!=='woman'&&o.armor==null});
  if(o.armor!=null){
    shell(metalB,isCuirass,.024,(p)=>{const band=Math.abs(p.y-waist-.06)<.02||p.y>neckY-.075||Math.abs(p.x)<.008;
      /* moulded chest and abdomen, painted as shadow lines */
      let k=1;const ax=Math.abs(p.x);
      if(p.z>0){const pec=Math.abs(p.y-(J.chest.y+.035-Math.sin(Math.min(1,ax/.15)*Math.PI)*.035));if(pec<.014&&ax<.16)k=.55;
        if(p.y<J.chest.y-.04){if(ax<.012||Math.abs(((p.y-waist)%.065)-.032)<.007&&ax<.075)k=.62}}
      else if(ax<.016)k=.6;
      return shade(band?0xd9a94a:o.armor,p,.28,60).multiplyScalar(k)},{smoothing:o.lod?2:3});
    shell(metalB,isShoulder,.028,(p)=>shade(p.y>J.uarmL.y+.02?0xd9a94a:o.armor,p,.12),{smoothing:2});
    shell(metalB,isBracer,.012,o.armor,{smoothing:1});
  }else shell(matteB,isBracer,.006,0x4a2c16);
  if(o.greaves!=null)shell(metalB,isGreave,.011,o.greaves,{smoothing:2});
  shell(matteB,isSandal,.008,0x3a2313,{smoothing:1});
  shell(matteB,i=>['L','R'].some(s=>dom(i)==='shin'+s)&&P[i*3+1]<.34&&Math.floor(P[i*3+1]*26)%2===0,.005,0x3a2313);

  /* skirt: rings fitted to the body, weighted between hips and legs */
  const R=(y,ang)=>{let r=0;const dx=Math.sin(ang),dz=Math.cos(ang);
    for(let i=0;i<v.n;i+=2){if(Math.abs(P[i*3+1]-y)>.035)continue;const d=dom(i);if(d.includes('arm')||d.includes('hand')||d.includes('clav'))continue;
      r=Math.max(r,P[i*3]*dx+P[i*3+2]*dz)}return r};
  function loft(out,y0,y1,rows,seg,extra,flare,colorFn,weightFn,pleat){
    const base=out.p.length/3;const rad=[];
    for(let a=0;a<seg;a++)rad.push(R(y0,a/seg*Math.PI*2));
    for(let r=0;r<=rows;r++){const k=r/rows,y=y0+(y1-y0)*k;
      for(let a=0;a<=seg;a++){const ang=a/seg*Math.PI*2,ai=a%seg;
        const base_r=Math.max(rad[ai],R(Math.max(y,hipY-.05),ang));rad[ai]=base_r;
        const rr=base_r+extra+flare*k+(pleat?Math.sin(ang*pleat)*.011*k:0);
        const p=new V3(Math.sin(ang)*rr,y,Math.cos(ang)*rr);const [s,w]=weightFn(p,k);addVert(out,p,colorFn(p,k,ang),s,w)}}
    for(let r=0;r<rows;r++)for(let a=0;a<seg;a++){const i=base+r*(seg+1)+a,j=i+seg+1;out.idx.push(i,j,i+1,i+1,j,j+1)}
  }
  /* lower cloth follows the simulated hem: more of it the further it hangs below the waist */
  const hem=(p,[ids,w])=>{const low=o.long?.14:J.shinL.y+.1,k=smooth((hipY+.04-p.y)/(hipY+.04-low))*(o.long?.85:.6);if(k<=0)return [ids,w];
    const ang=(Math.atan2(p.x,p.z)/(Math.PI*2)*HEMS+HEMS)%HEMS,i0=Math.floor(ang)%HEMS,f=ang-Math.floor(ang);
    const l=ids.map((id,i)=>[id,w[i]]).sort((a,b)=>b[1]-a[1]).slice(0,2),sum=l[0][1]+l[1][1]||1;
    const all=[...l.map(e=>[e[0],e[1]/sum*(1-k)]),[HEM+i0,k*(1-f)],[HEM+(i0+1)%HEMS,k*f]].map(e=>[e[0],Math.round(e[1]*255)]);
    return [all.map(e=>e[0]),all.map(e=>e[1])]};
  const legW=(p,k)=>{const side=smooth(.5+p.x/.16),leg=smooth(k*1.6)*.82;
    if(o.long&&p.y<J.shinL.y){const t=smooth((J.shinL.y-p.y)/.25);return [[B.shinL,B.shinR,B.thighL,B.thighR],norm([side*t,(1-side)*t,side*(1-t),(1-side)*(1-t)])]}
    return [[B.hips,B.thighL,B.thighR,0],norm([1-leg,leg*side,leg*(1-side),0])]};
  const norm=a=>a.map(x=>Math.round(x*255));
  if(o.tunic!=null){const lowY=o.long?.1:J.shinL.y+.1,seg=o.lod?20:40;
    loft(matteB,waist+.02,lowY,o.lod?6:12,seg,.018,o.long?.07:.045,(p,k)=>shade(k>.9?0xc99a45:o.tunic,p,.2).multiplyScalar(1-.18*Math.abs(Math.sin(Math.atan2(p.x,p.z)*7))*k),(p,k)=>hem(p,legW(p,k)),14);
    if(o.armor!=null)loft(matteB,waist,hipY-.16,4,seg,.036,.05,(p,k,a)=>{const strip=Math.floor(a/(Math.PI*2)*22)%2;return shade(k>.82?0xb9862f:strip?0x5a3418:0x3d2210,p,.2)},(p,k)=>hem(p,legW(p,k)),22);
    loft(matteB,waist+.045,waist-.035,2,seg,.042,.004,(p)=>shade(o.sash??0x6b4a1f,p,.2),()=>[[B.hips,B.spine,0,0],[150,105,0,0]],0);
  }
  const skinG=geom(skinB),uv=skinG.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*3,uv.getY(i)*2.4);
  return outfits[key]={skin:skinG,matte:geom(matteB),metal:metalB.idx.length?geom(metalB):null};
}

/* ---------- hair and beard: tapered locks grown from head vertices ---------- */
const locks={};
function hairGeom(o){
  const key=[o.variant,o.hair,o.beard,o.helmet!=null,o.lod,o.longHair].join();
  if(locks[key])return locks[key];
  seed=4242;
  const {P,N,J,n}=variant(o.variant),si=arr(Uint8Array,DATA.si),head=DATA.bones.indexOf('head'),b=Build(),eye=J.eyeL,mouth=J.mouth,c=J.eyeL.clone().setX(0);c.y+=.025;c.z-=.085;
  const lock=(p,dir,len,wid,col,grav)=>{const seg=o.lod?2:len>.08?9:4;let q=p.clone();const d=dir.clone().normalize(),base=b.p.length/3;
    for(let s=0;s<=seg;s++){const k=s/seg,side=new V3().crossVectors(d,q.clone().sub(c)).normalize().multiplyScalar(wid*(1-k*.85));
      const cc=new C(col).multiplyScalar(.8+k*.25+rnd()*.2);
      addVert(b,q.clone().add(side).sub(J.head),cc);addVert(b,q.clone().sub(side).sub(J.head),cc);
      d.y-=grav*4/seg;d.normalize();q.addScaledVector(d,len/seg);
      const out=q.clone().sub(c),r=Math.hypot(out.x/.092,out.y/.118,out.z/.112);if(r<1.02)q.copy(c).addScaledVector(out,1.02/r);}
    for(let s=0;s<seg;s++){const i=base+s*2;b.idx.push(i,i+2,i+1,i+1,i+2,i+3)}};
  for(let i=0;i<n;i++){ if(si[i*4]!==head)continue;
    const p=new V3().fromArray(P,i*3),nn=new V3().fromArray(N,i*3),ax=Math.abs(p.x);
    const scalp=p.y>eye.y+.066+Math.max(0,p.z-eye.z+.02)*.2||(p.z<eye.z-.095&&p.y>eye.y-.03)||(ax>.062&&p.z<eye.z-.062&&p.y>eye.y+.012);
    if(scalp&&nn.dot(p.clone().sub(c))>0&&rnd()<(o.lod?.45:1)){
      const flow=new V3(p.x*3,-.45,-.9),d=flow.addScaledVector(nn,-flow.dot(nn)).normalize().addScaledVector(nn,.1);
      const long=o.longHair&&p.z<eye.z-.05;const under=o.helmet!=null&&p.y>eye.y+.02;
      if(!under)for(let c2=0;c2<(o.lod?1:7);c2++){const j=new V3(rnd()-.5,rnd()-.5,rnd()-.5);lock(p.clone().addScaledVector(j,.013).addScaledVector(nn,.002+rnd()*.003),d.clone().addScaledVector(j,.16),long?.13+rnd()*.09:.028+rnd()*.022,o.lod?.011:.0021,o.hair??0x1c100a,long?.34:.12)}}
    if(o.beard!=null){const lip=Math.hypot(p.x/.031,(p.y-mouth.y)/.013);
      if(p.y<mouth.y+.004&&p.y>mouth.y-.085&&p.z>eye.z-.07&&lip>1.15&&nn.dot(p.clone().sub(c))>0&&rnd()<(o.lod?.4:.9)){
        const low=smooth((mouth.y-p.y)/.04);
        for(let c3=0;c3<(o.lod?1:3);c3++){const j=c3?new V3(rnd()-.5,rnd()-.5,rnd()-.5):new V3();
          lock(p.clone().addScaledVector(j,.008),nn.clone().multiplyScalar(.5).add(new V3(0,-1,.1)).addScaledVector(j,.35),.01+low*(o.longBeard?.09:.03)*(.6+rnd()*.6),o.lod?.009:.0026,o.beard,.25)}}}
  }
  return locks[key]=b.idx.length?geom(b):null;
}

/* ---------- gear ---------- */
const metals={},metalFor=c=>metals[c]||(metals[c]=std(c));
const std=(color,metalness=.85,roughness=.32,extra={})=>surface(new THREE.MeshStandardMaterial({color,metalness,roughness,...extra}),metalness>.5?'armor':'leather');
const gear={gold:std(0xd9a94a),iron:std(0x9aa0aa,.9,.3),leather:std(0x3d2413,0,.8),wood:std(0x6b4a2a,0,.7),ivory:std(0xd9c8a0,0,.45),dark:std(0x4a4d55,.85,.4)};
function M(geo,mat,parent,x=0,y=0,z=0){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m}
function sword(color,len=.86,w=.036,glow=false){
  const g=new THREE.Group(),s=new THREE.Shape();
  s.moveTo(-w,0);s.lineTo(-w*.8,len*.25);s.lineTo(-w*1.15,len*.72);s.lineTo(0,len);s.lineTo(w*1.15,len*.72);s.lineTo(w*.8,len*.25);s.lineTo(w,0);
  const geo=new THREE.ExtrudeGeometry(s,{depth:.004,bevelEnabled:true,bevelSize:.008,bevelThickness:.006,bevelSegments:1});geo.translate(0,0,-.002);geo.rotateX(Math.PI/2);
  const mat=std(color,.95,.18,{emissive:new C(0xff7a18),emissiveIntensity:glow?.12:0});
  M(geo,mat,g,0,0,.085);M(new THREE.BoxGeometry(.008,.02,len*.7),gear.gold,g,0,0,.085+len*.36);
  M(new THREE.BoxGeometry(.19,.035,.035),gear.gold,g,0,0,.075);M(new THREE.CylinderGeometry(.018,.018,.16,10),gear.leather,g,0,0,-.01).rotation.x=Math.PI/2;
  M(new THREE.SphereGeometry(.032,12,8),gear.gold,g,0,0,-.11);
  return {g,mat,base:new V3(0,0,.16),tip:new V3(0,0,.085+len)};
}
function spear(){const g=new THREE.Group();M(new THREE.CylinderGeometry(.018,.018,2,8),gear.wood,g,0,0,.3).rotation.x=Math.PI/2;
  M(new THREE.ConeGeometry(.045,.28,4),gear.iron,g,0,0,1.44).rotation.x=Math.PI/2;M(new THREE.CylinderGeometry(.028,.028,.08,8),gear.gold,g,0,0,1.27).rotation.x=Math.PI/2;
  return {g,base:new V3(0,0,.9),tip:new V3(0,0,1.58)}}
const faces={};
function shield(color){const g=new THREE.Group(),face=faces[color]||(faces[color]=std(color,.35,.55));
  const dome=M(new THREE.SphereGeometry(.55,24,8,0,Math.PI*2,0,.62),face,g,0,0,-.45);dome.rotation.x=Math.PI/2;
  M(new THREE.TorusGeometry(.32,.022,8,32),gear.gold,g,0,0,-.002);M(new THREE.TorusGeometry(.19,.01,6,24),gear.gold,g,0,0,.065);M(new THREE.SphereGeometry(.065,12,8),gear.gold,g,0,0,.1);return g}
function helmet(mat,crest,J){const g=new THREE.Group(),c=J.eyeL.y-J.head.y,z=J.eyeL.z-.085-J.head.z;
  const pts=[[.112,.0],[.116,.012],[.104,.02],[.102,.06],[.085,.105],[.05,.138],[.012,.158],[.0,.19]].map(p=>new THREE.Vector2(...p));
  const dome=M(new THREE.LatheGeometry(pts,28),mat,g,0,c+.042,z);dome.scale.set(1,1,1.13);
  for(const s of[-1,1]){const f=M(new THREE.BoxGeometry(.008,.085,.05),mat,g,s*.098,c-.008,z+.035);f.rotation.z=s*.12}
  M(new THREE.BoxGeometry(.13,.085,.008),mat,g,0,c,z-.122).rotation.x=.25;
  if(crest!=null){const cm=std(crest,0,.6);for(let i=0;i<13;i++){const a=-1.1+i*.19;const f=M(new THREE.ConeGeometry(.016,.075,5),cm,g,0,c+.042+Math.cos(a)*.175,z+Math.sin(a)*.12);f.rotation.x=a}}
  return g}
function horn(){const curve=new THREE.CatmullRomCurve3([new V3(0,0,0),new V3(0,-.02,.18),new V3(0,.01,.33),new V3(0,.14,.43)]);
  const geo=new THREE.TubeGeometry(curve,20,.03,10,false),p=geo.attributes.position,n=geo.attributes.normal;
  for(let i=0;i<p.count;i++){const k=Math.floor(i/11)/20,r=(.25+k*1.6-1)*.03;p.setXYZ(i,p.getX(i)+n.getX(i)*r,p.getY(i)+n.getY(i)*r,p.getZ(i)+n.getZ(i)*r)}
  const g=new THREE.Group();M(geo,gear.ivory,g);return g}

/* fewer draw calls: one mesh per material inside a rigid prop */
function fuse(group,shadow){
  const by=new Map();for(const m of[...group.children]){if(!m.isMesh)continue;m.updateMatrix();
    const g=(m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()).applyMatrix4(m.matrix);
    if(!by.has(m.material))by.set(m.material,[]);by.get(m.material).push(g);group.remove(m)}
  for(const [mat,list] of by){const m=new THREE.Mesh(mergeGeometries(list),mat);m.castShadow=shadow;group.add(m)}
  return group}
const blobGeo=new THREE.CircleGeometry(.42,16),blobMat=new THREE.MeshBasicMaterial({color:0x1a0e04,transparent:true,opacity:.32,depthWrite:false});
const capes={};
function capeMap(color){if(capes[color])return capes[color];const c=document.createElement('canvas');c.width=256;c.height=512;const x=c.getContext('2d');
  const base=new C(color).getStyle();x.fillStyle=base;x.fillRect(0,0,256,512);
  for(let i=0;i<256;i++){const k=Math.sin(i/256*34*.95)*.22+Math.sin(i*.37)*.04;x.fillStyle=k>0?`rgba(255,190,140,${k*.55})`:`rgba(20,0,10,${-k*1.5})`;x.fillRect(i,0,1,512)}
  const g=x.createLinearGradient(0,0,0,512);g.addColorStop(0,'rgba(0,0,0,.35)');g.addColorStop(.25,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.12)');x.fillStyle=g;x.fillRect(0,0,256,512);
  x.fillStyle='#d9a441';x.fillRect(0,478,256,14);x.fillRect(0,500,256,5);x.fillRect(0,0,7,512);x.fillRect(249,0,7,512);
  for(let i=8;i<250;i+=22){x.fillRect(i,462,11,5);x.fillRect(i+4,455,3,19)}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return capes[color]=t}
function fittings(o,J,B){
  // leather strip skirt with gold studs, gold shoulder plates and belt
  const strips=new THREE.Group();B.hips.add(strips);const y=J.spine.y-J.hips.y-.035,N=18;
  for(let i=0;i<N;i++){const a=i/N*Math.PI*2,s=new THREE.Group();s.position.set(Math.sin(a)*.172,y,Math.cos(a)*.13+.004);s.rotation.order='YXZ';s.rotation.y=a;s.rotation.x=-.2;strips.add(s);
    M(new THREE.BoxGeometry(.05,.25,.012),gear.leather,s,0,-.125,0);M(new THREE.BoxGeometry(.053,.035,.017),gear.gold,s,0,-.25,0);M(new THREE.SphereGeometry(.011,8,6),gear.gold,s,0,-.06,.008)}
  const belt=M(new THREE.CylinderGeometry(1,1,1,24,1,true),gear.gold,B.hips,0,y+.012,.004);belt.scale.set(.175,.05,.134);
  for(const side of['L','R']){const d=J['farm'+side].clone().sub(J['uarm'+side]).normalize(),g=new THREE.Group();B['uarm'+side].add(g);
    g.quaternion.setFromUnitVectors(new V3(0,-1,0),d);
    for(let k=0;k<3;k++){const p=M(new THREE.SphereGeometry(.088-k*.006,16,8,0,Math.PI*2,0,Math.PI*.42),gear.gold,g,0,-.015-k*.042,0);p.scale.set(1,.85,1)}}
}
function headband(o,J,B,material){
  const {P,n}=variant(o.variant),si=arr(Uint8Array,DATA.si),head=DATA.bones.indexOf('head'),y=J.eyeL.y+.064,z=J.eyeL.z-.082,seg=48,rad=new Array(seg).fill(0);
  for(let i=0;i<n;i++){if(si[i*4]!==head||Math.abs(P[i*3+1]-y)>.022)continue;const x=P[i*3],dz=P[i*3+2]-z,a=Math.round(Math.atan2(x,dz)/(Math.PI*2)*seg+seg)%seg;rad[a]=Math.max(rad[a],Math.hypot(x,dz))}
  for(let k=0;k<seg;k++)if(!rad[k]){for(let d=1;d<seg;d++){const r=Math.max(rad[(k+d)%seg],rad[(k-d+seg)%seg]);if(r){rad[k]=r;break}}}
  const soft=rad.map((r,k)=>Math.max(r,(rad[(k+seg-1)%seg]+r+rad[(k+1)%seg])/3)+.0045);
  const pts=soft.map((r,k)=>{const a=k/seg*Math.PI*2;return new V3(Math.sin(a)*r,y-J.head.y-Math.max(0,-Math.cos(a))*.012,z-J.head.z+Math.cos(a)*r)});
  const m=M(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts,true),96,.0055,6,true),material,B.head);m.castShadow=false;
}
const skulls={};
function skull(name,J){
  if(skulls[name])return skulls[name];
  const {P,n}=variant(name),si=arr(Uint8Array,DATA.si),head=DATA.bones.indexOf('head');let w=0;
  for(let i=0;i<n;i++)if(si[i*4]===head)w=Math.max(w,Math.abs(P[i*3]));
  return skulls[name]={width:w*2.1,eyeY:J.eyeL.y-J.head.y,eyeZ:J.eyeL.z-J.head.z+.008}}
/* ---------- a character ---------- */
const PARENT={spine:'hips',chest:'spine',neck:'chest',head:'neck',clavL:'chest',uarmL:'clavL',farmL:'uarmL',handL:'farmL',thighL:'hips',shinL:'thighL',footL:'shinL',
  clavR:'chest',uarmR:'clavR',farmR:'uarmR',handR:'farmR',thighR:'hips',shinR:'thighR',footR:'shinR'};
export function human(o){
  o={variant:'hero',...o,plain:true};
  const {J}=variant(o.variant),geo=outfit(o);
  const g=new THREE.Group(),body=new THREE.Group();g.add(body);
  const bones=DATA.bones.map(name=>{const b=new THREE.Bone();b.name=name;return b}),B=Object.fromEntries(bones.map(b=>[b.name,b]));
  for(const b of bones){const p=PARENT[b.name];if(p){B[p].add(b);b.position.copy(J[b.name]).sub(J[p])}else b.position.copy(J[b.name])}
  body.add(B.hips);
  /* ten points round the hem, then the jaw */
  const lowY=o.long?.14:J.shinL.y+.1,hemRest=[],hemBones=[];
  for(let i=0;i<HEMS;i++){const a=i/HEMS*Math.PI*2,r=(J.uarmL.x*.9)*(o.long?1.25:1.1),bone=new THREE.Bone();
    const rest=new V3(Math.sin(a)*r,lowY-J.hips.y,Math.cos(a)*r*.85);bone.name='hem'+i;bone.position.copy(rest);B.hips.add(bone);bones.push(bone);hemBones.push(bone);hemRest.push(rest)}
  const jaw=new THREE.Bone();jaw.name='jaw';jaw.position.set(0,J.mouth.y+.035-J.head.y,J.mouth.z-.09-J.head.z);B.head.add(jaw);bones.push(jaw);B.jaw=jaw;
  B.hips.updateMatrixWorld(true);
  const skel=new THREE.Skeleton(bones);
  const skinned=(geometry,mat)=>{const m=new THREE.SkinnedMesh(geometry,mat);body.add(m);m.bind(skel,new THREE.Matrix4());m.castShadow=true;m.receiveShadow=!o.lod;if(o.lod)m.castShadow=false;
    m.boundingSphere=new THREE.Sphere(new V3(0,1,0),2.2);return m};
  skinned(geo.skin,skinMat);skinned(geo.matte,matte);if(geo.metal)skinned(geo.metal,metal);
  let face=null;
  if(!o.plain){const female=o.variant==='woman',r=female?.04:o.variant==='brute'?.064:.053,y0=J.neck.y-.11,y1=J.head.y+.04,len=y1-y0,fz=(J.head.z-J.neck.z);
    /* one smooth surface from inside the collar up into the jaw, flaring into the shoulders */
    const rings=[[0,2.2],[.2,2.05],[.36,1.62],[.5,1.2],[.66,1],[.84,.96],[1,.92]].map(([v,k])=>new THREE.Vector2(r*k,v*len));
    const g=new THREE.LatheGeometry(rings,o.lod?10:28),p=g.attributes.position;
    for(let i=0;i<p.count;i++){const v=p.getY(i)/len;p.setZ(i,p.getZ(i)*(v<.5?.62+v*.6:.92)+fz*Math.max(0,v-.25))}
    g.computeVertexNormals();
    M(g,skinTone(o.skin??0xa06c4a),B.neck,0,y0-J.neck.y,.004);
    if(o.tunic!=null&&o.armor==null&&!o.lod){
      const pts=[];for(let i=0;i<24;i++){const a=i/24*Math.PI*2,c=Math.cos(a);pts.push(new V3(Math.sin(a)*(female?.085:.108),-.052-Math.max(0,c)*.034,c*(female?.062:.074)+.012))}
      M(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts,true),48,.011,6,true),cloth(new C(o.sash??o.tunic).multiplyScalar(o.sash!=null?1:.7).getHex()),B.neck,0,0,0)}
    if(o.hood){const R=new C(o.hood).getHex(),K=skull(o.variant,J),rad=K.width*.66,cy=K.eyeY+.022;
      const top=M(new THREE.SphereGeometry(rad,24,14,0,Math.PI*2,0,Math.PI*.44),cloth(R),B.head,0,cy,.004);top.scale.set(1,1.12,1.16);top.rotation.x=-.06;
      const drape=M(new THREE.CylinderGeometry(rad*.99,rad*1.55,.26,24,3,true,Math.PI*.38,Math.PI*1.24),cloth(R),B.head,0,cy-.115,0);drape.scale.z=1.14;
      const band=M(new THREE.TorusGeometry(rad*.985,.008,6,32),cloth(0x6a2a1a),B.head,0,cy+rad*.25,.004);band.rotation.x=Math.PI/2-.06;band.scale.set(1,1.16,1)}
  }
  {const hg=hairGeom(o);if(hg)M(hg,hairMat,B.head)}
  const near=!o.lod;
  if(o.lod){const s=new THREE.Mesh(blobGeo,blobMat);s.rotation.x=-Math.PI/2;s.position.y=.035;g.add(s)}
  const lids=[];
  if(!o.lod||o.who)for(const s of['L','R']){const r=J['eyer'+s].x;const [ballGeo,lidGeo]=eyeGeo[r]||(eyeGeo[r]=[new THREE.SphereGeometry(r*.9,20,14),new THREE.SphereGeometry(r*.99,16,8,0,Math.PI*2,0,Math.PI*.5)]);const e=M(ballGeo,eyes(),B.head);e.position.copy(J['eye'+s]).sub(J.head);e.position.z-=.0012;e.castShadow=false;
    const lid=M(lidGeo,skinTone(new C(o.skin??0xa06c4a).multiplyScalar(.86).getHex()),B.head);lid.position.copy(e.position);lid.castShadow=false;lid.rotation.x=-.78;lids.push(lid)}
  if(o.armor!=null){const t=M(new THREE.TorusGeometry(.078,.012,8,28),gear.gold,B.chest,0,J.neck.y-J.chest.y-.035,J.neck.z-J.chest.z+.008);t.rotation.x=Math.PI/2+.22;t.scale.set(1,1.05,1);t.castShadow=false}
  // Layered costume fittings, attached to the animated skeleton.
  if(near&&o.armor!=null&&!o.long)fittings(o,J,B);
  if(near){
    const trim=gear.gold, leather=gear.leather;
    const ring=(parent,r,t,x,y,z,material)=>{const m=M(new THREE.TorusGeometry(r,t,6,20),material,parent,x,y,z);m.rotation.x=Math.PI/2;m.castShadow=false;return m};
    if(o.armor!=null){
      const y=J.neck.y-J.chest.y-.09;
      for(const side of [-1,1]){
        const plate=M(new THREE.SphereGeometry(1,12,8),gear.gold,B.chest,side*.105,y,.105);plate.scale.set(.034,.045,.013);
        const inset=M(new THREE.SphereGeometry(1,10,7),gear.dark,B.chest,side*.105,y,.117);inset.scale.set(.019,.027,.007);
      }
    }
    for(const side of ['L','R']){
      const a=J.handR;const f=B['farm'+side],len=J['hand'+side].distanceTo(J['farm'+side]);
      // Narrow embossed bands follow the forearm axis.
      if(o.armor!=null){
        const d=J['hand'+side].clone().sub(J['farm'+side]).normalize();
        for(const t of [.56,.83]){const p=d.clone().multiplyScalar(len*t);const band=M(new THREE.TorusGeometry(.045,.006,6,16),trim,f,p.x,p.y,p.z);band.quaternion.setFromUnitVectors(new V3(0,0,1),d);band.castShadow=false;}
      }
    }
  }
  if(o.glowEyes!=null){const gm=new THREE.MeshBasicMaterial({color:new C(o.glowEyes).multiplyScalar(5)});
    for(const s of['L','R']){const e=M(new THREE.SphereGeometry(.0058,8,6),gm,B.head);e.position.copy(J['eye'+s]).sub(J.head);e.position.z+=.0125;e.castShadow=false}}
  if(o.helmet!=null)B.head.add(fuse(helmet(metalFor(o.helmet),o.crest,J),near));
  const h={g,body,B,J,o,face,cur:{},walk:rnd()*6,d0:{},lids,v:0,jawOpen:0,phase:Math.random()*40,blinkIn:1+Math.random()*4,blinkT:0,sway:[0,0,0,0]};
  const dir=(a,b)=>J[b].clone().sub(J[a]).normalize();
  for(const s of['L','R'])Object.assign(h.d0,{['a'+s]:dir('uarm'+s,'farm'+s),['f'+s]:dir('farm'+s,'hand'+s),['l'+s]:dir('thigh'+s,'shin'+s),['s'+s]:dir('shin'+s,'foot'+s)});
  const grip=s=>J['grip'+s].clone().sub(J['hand'+s]);
  if(o.sword!=null){const w=sword(o.sword,o.swordLen,o.swordW,o.glow);fuse(w.g,near);w.g.position.copy(grip('R'));B.handR.add(w.g);h.weapon=w}
  if(o.spear){const w=spear();fuse(w.g,near);w.g.position.copy(grip('R'));B.handR.add(w.g);h.weapon=w}
  if(o.shield!=null){h.shield=fuse(shield(o.shield),near);h.shield.position.set(.1,-.12,.03);h.shield.rotation.y=Math.PI/2;B.farmL.add(h.shield)}
  if(o.horn){h.horn=horn();h.horn.position.copy(J.mouth).sub(J.head);h.horn.position.z+=.02;h.horn.visible=false;B.head.add(h.horn)}
  if(o.cape!=null){const top=J.neck.y-.06,len=top-.24,cw=o.capeW||1;
    const cm=real('wear',{color:0xffffff,map:capeMap(o.cape),roughness:.78,emissive:new C(o.cape).multiplyScalar(.03)});
    createCape(h,cm,{top,length:len,width:cw});
    for(const s of[-1,1])M(new THREE.SphereGeometry(.028,10,8),gear.gold,B.chest,s*.15,top-J.chest.y,-.04)}
  if(o.tunic!=null)createHem(h,hemBones,hemRest);
  g.scale.setScalar(o.scale??1);g.userData.actor=true;
  animate(h,1,0,null,false,0);
  return h;
}

/* ---------- animation ----------
   A pose is a set of bone directions. +z is forward, +x is the character's left.
   hp=[drop,pitch,yaw,roll] sp/ch/hd=[pitch,yaw]; a=upper arm f=forearm w=weapon l=thigh s=shin */
const IDLE={hp:[.02,.02,0,0],sp:[.03,0],ch:[0,0],hd:[0,0],aR:[-.32,-1,.04],fR:[-.18,-.8,.45],w:[-.12,-.42,.9],aL:[.32,-1,0],fL:[.2,-.92,.3],lR:[-.09,-1,.03],sR:[-.04,-1,-.04],lL:[.09,-1,.06],sL:[.04,-1,-.02]};
const P=(o,base=IDLE)=>({...base,...o});
const STANCE=P({hp:[.09,.06,-.35,0],ch:[0,.15],hd:[0,.25],aR:[-.55,-.7,.15],fR:[-.2,-.35,.9],w:[.25,.35,.9],aL:[.55,-.65,.3],fL:[-.05,-.15,1],lR:[-.22,-1,-.28],sR:[-.08,-1,-.34],lL:[.2,-1,.42],sL:[.08,-1,-.08]});
const LUNGE={lR:[-.18,-.9,-.55],sR:[-.08,-.75,-.66],lL:[.18,-.7,.72],sL:[.06,-1,-.05]};
const WIDE={lR:[-.42,-.9,-.12],sR:[-.2,-1,-.15],lL:[.42,-.9,.2],sL:[.2,-1,-.12]};
const TUCK={lR:[-.15,-.45,.9],sR:[-.08,-.85,-.55],lL:[.15,-.85,.3],sL:[.1,-.5,-.85]};
/* attack keys: [time, pose] */
const K=(...k)=>k;
const MOVES={
 light0:K([0,STANCE],[.28,P({hp:[.1,.05,-.75,0],ch:[-.05,-.45],hd:[0,.8],aR:[-.95,.25,-.3],fR:[-.6,.75,-.25],w:[-.35,.6,-.7],aL:[.4,-.4,.8],fL:[0,0,1],...LUNGE},STANCE)],
   [.48,P({hp:[.14,.14,.25,0],ch:[.15,.35],hd:[0,-.4],aR:[-.35,-.25,.9],fR:[.1,-.2,1],w:[.55,-.1,.85],aL:[.8,-.4,-.3],fL:[.6,-.5,-.2],...LUNGE},STANCE)],
   [.68,P({hp:[.14,.14,.65,0],ch:[.18,.5],hd:[0,-.8],aR:[.45,-.55,.6],fR:[.85,-.35,.15],w:[.7,-.4,-.55],aL:[.9,-.4,-.3],fL:[.7,-.6,-.2],...LUNGE},STANCE)],[1,STANCE]),
 light1:K([0,STANCE],[.26,P({hp:[.1,.08,.7,0],ch:[.05,.5],hd:[0,-.9],aR:[.55,-.2,.65],fR:[.8,.25,-.2],w:[.4,.35,-.85],aL:[.7,-.6,0],fL:[.3,-.3,.7],...LUNGE},STANCE)],
   [.47,P({hp:[.13,.12,-.2,0],ch:[.1,-.2],hd:[0,.3],aR:[-.4,0,.92],fR:[-.35,.05,.95],w:[-.6,.1,.8],aL:[.8,-.5,-.2],fL:[.5,-.7,.2],...LUNGE},STANCE)],
   [.68,P({hp:[.13,.1,-.8,0],ch:[.05,-.45],hd:[0,.9],aR:[-1,.05,.05],fR:[-.9,.2,-.4],w:[-.5,.3,-.8],aL:[.7,-.5,.4],fL:[.2,-.3,.9],...LUNGE},STANCE)],[1,STANCE]),
 light2:K([0,STANCE],[.3,P({hp:[.26,.35,-.55,0],ch:[.2,-.35],hd:[-.2,.6],aR:[-.5,-.85,-.3],fR:[-.3,-.7,-.65],w:[-.1,-.5,-.86],aL:[.5,-.3,.8],fL:[0,.2,1],...WIDE},STANCE)],
   [.52,P({hp:[.02,-.08,.15,0],ch:[-.15,.25],hd:[-.1,-.2],aR:[-.2,.35,.92],fR:[-.05,.75,.65],w:[.15,.95,.3],aL:[.7,-.6,-.4],fL:[.5,-.7,-.3],...LUNGE},STANCE)],
   [.7,P({hp:[0,-.15,.35,0],ch:[-.25,.4],hd:[-.1,-.4],aR:[.05,.95,.25],fR:[.2,.95,-.25],w:[.3,.5,-.8],aL:[.8,-.5,-.3],fL:[.6,-.7,-.2],...LUNGE},STANCE)],[1,STANCE]),
 light3:K([0,STANCE],[.2,P({hp:[.18,.15,-.9,0],ch:[0,-.5],aR:[-1,-.1,-.3],fR:[-.9,.1,-.45],w:[-.55,.1,-.83],aL:[.3,-.2,.9],fL:[-.5,0,.85],...WIDE},STANCE)],
   [.5,P({hp:[.16,.1,3.6,0],ch:[.05,.2],aR:[-1,-.05,.2],fR:[-.9,0,.45],w:[-.7,0,.7],aL:[1,-.1,0],fL:[.9,.1,.4],...TUCK},STANCE)],
   [.75,P({hp:[.2,.15,6.6,0],ch:[.1,.45],aR:[.1,-.3,.95],fR:[.6,-.2,.75],w:[.95,-.1,.2],aL:[.9,-.4,-.2],fL:[.7,-.5,0],...WIDE},STANCE)],[1,P({hp:[.09,.06,5.93,0]},STANCE)]),
 light4:K([0,STANCE],[.34,P({hp:[-.35,-.2,0,0],sp:[-.25,0],ch:[-.3,0],aR:[-.2,.95,-.2],fR:[.1,.75,-.65],w:[.05,.1,-1],aL:[.2,.95,-.1],fL:[-.15,.75,-.6],...TUCK},STANCE)],
   [.54,P({hp:[.38,.55,0,0],sp:[.25,0],ch:[.2,0],hd:[-.45,0],aR:[-.15,-.45,.88],fR:[.1,-.6,.8],w:[0,-.62,.78],aL:[.2,-.45,.87],fL:[-.15,-.6,.8],...LUNGE},STANCE)],
   [.78,P({hp:[.38,.55,0,0],sp:[.25,0],ch:[.2,0],hd:[-.45,0],aR:[-.15,-.6,.8],fR:[.05,-.75,.65],w:[0,-.75,.66],aL:[.3,-.6,.7],fL:[0,-.75,.65],...LUNGE},STANCE)],[1,STANCE]),
 kick:K([0,STANCE],[.3,P({hp:[.02,-.15,-.2,0],lR:[-.12,-.2,.98],sR:[-.08,-.95,-.3],lL:[.1,-1,-.05],sL:[.05,-1,-.1],aR:[-.8,-.6,0],fR:[-.6,-.2,.6],aL:[.8,-.6,0],fL:[.3,0,.9]},STANCE)],
   [.5,P({hp:[.0,-.42,.15,0],sp:[-.1,0],hd:[.3,0],lR:[-.08,0,1],sR:[-.05,.08,1],lL:[.1,-1,-.3],sL:[.05,-1,-.2],aR:[-.8,-.5,-.4],fR:[-.7,-.3,-.3],aL:[.9,-.4,-.2],fL:[.8,-.2,.2]},STANCE)],
   [.72,P({lR:[-.15,-.4,.9],sR:[-.08,-.9,-.3]},STANCE)],[1,STANCE]),
 launch:K([0,STANCE],[.3,P({hp:[.34,.45,-.4,0],ch:[.25,-.3],hd:[-.4,.4],aR:[-.35,-.9,-.2],fR:[-.1,-.8,-.6],w:[0,-.55,-.83],...WIDE},STANCE)],
   [.55,P({hp:[-.05,-.2,.1,0],sp:[-.2,0],ch:[-.3,.2],hd:[-.2,0],aR:[-.15,.75,.65],fR:[0,1,.15],w:[.1,.8,-.55],aL:[.6,-.7,-.3],fL:[.5,-.8,0],lR:[-.12,-1,-.3],sR:[-.08,-.9,-.45],lL:[.15,-.5,.85],sL:[.08,-1,-.2]},STANCE)],[1,STANCE]),
 heavy:K([0,STANCE],[.45,P({hp:[.06,-.18,-.5,0],sp:[-.15,0],ch:[-.2,-.35],aR:[-.45,.8,-.35],fR:[.1,.8,-.6],w:[.35,.2,-.92],aL:[.2,.75,.3],fL:[-.6,.6,-.2],...LUNGE},STANCE)],
   [.62,P({hp:[.34,.5,.35,0],sp:[.2,0],ch:[.25,.3],hd:[-.4,-.3],aR:[-.1,-.35,.93],fR:[.25,-.6,.76],w:[.25,-.7,.68],aL:[.3,-.4,.86],fL:[-.2,-.6,.77],...LUNGE},STANCE)],
   [.82,P({hp:[.34,.5,.4,0],sp:[.2,0],ch:[.25,.3],aR:[0,-.7,.7],fR:[.3,-.8,.5],w:[.3,-.82,.48],aL:[.4,-.7,.6],fL:[0,-.8,.6],...LUNGE},STANCE)],[1,STANCE]),
 dash:K([0,STANCE],[.2,P({hp:[.3,.45,-.7,0],ch:[.1,-.3],hd:[-.4,.7],aR:[-.7,-.3,-.65],fR:[-.3,-.1,.95],w:[0,0,1],aL:[.4,-.3,.85],fL:[0,0,1],...LUNGE},STANCE)],
   [.45,P({hp:[.34,.5,.45,0],ch:[.15,.35],hd:[-.4,-.6],aR:[-.1,-.05,1],fR:[0,0,1],w:[0,0,1],aL:[.6,-.2,-.75],fL:[.5,-.3,-.8],lR:[-.18,-.55,-.82],sR:[-.08,-.45,-.9],lL:[.18,-.45,.9],sL:[.06,-1,.0]},STANCE)],
   [.75,P({hp:[.3,.4,.45,0],aR:[-.1,-.15,1],fR:[0,-.1,1],w:[0,-.1,1],...LUNGE},STANCE)],[1,STANCE]),
};
MOVES.charge=K([0,STANCE],[1,MOVES.heavy[1][1]]);
MOVES.air0=K([0,P(TUCK,STANCE)],[.3,P(TUCK,MOVES.light0[1][1])],[.55,P(TUCK,MOVES.light0[2][1])],[1,P(TUCK,MOVES.light0[3][1])]);
MOVES.air1=K([0,P(TUCK,STANCE)],[.3,P(TUCK,MOVES.light1[1][1])],[.55,P(TUCK,MOVES.light1[2][1])],[1,P(TUCK,MOVES.light1[3][1])]);
MOVES.air2=K([0,P(TUCK,STANCE)],[.35,P(TUCK,MOVES.light4[1][1])],[.6,P(TUCK,MOVES.light4[2][1])],[1,P(TUCK,MOVES.light4[3][1])]);
const thrustBack=P({hp:[.12,.05,-.6,0],ch:[0,-.3],hd:[0,.7],aR:[-.65,-.45,-.6],fR:[-.2,-.1,.97],w:[0,.03,1],aL:[.4,-.5,.75],fL:[-.1,-.2,1],...LUNGE},STANCE);
const thrustOut=P({hp:[.24,.32,.35,0],ch:[.12,.3],hd:[-.25,-.4],aR:[-.2,-.2,.96],fR:[0,-.12,1],w:[0,-.08,1],aL:[.5,-.5,.6],fL:[.1,-.4,.9],...LUNGE},STANCE);
const HOLD={
 guard:P({hp:[.16,.12,-.2,0],hd:[0,.15],aR:[-.45,-.55,.7],fR:[.45,.35,.82],w:[.75,.66,0],aL:[.4,-.45,.8],fL:[-.6,.25,.75],...WIDE},STANCE),
 carry:P({aR:[-.45,.15,.85],fR:[.05,1,.1],aL:[.45,.15,.85],fL:[-.05,1,.1]}),
 blow:P({hd:[-.3,0],aR:[-.6,-.45,.65],fR:[.6,.55,.55],aL:[.6,-.45,.65],fL:[-.6,.55,.55],w:[-.1,-1,.1]}),
 raise:P({hp:[0,-.06,0,0],ch:[-.2,0],hd:[-.3,0],aR:[-.3,.9,.3],fR:[-.1,1,.1],w:[0,1,.15],aL:[.75,-.55,.35],fL:[.5,.3,.8],...WIDE}),
 hurt:P({hp:[.1,-.3,.15,0],ch:[-.25,.2],hd:[-.35,0],aR:[-.85,-.4,-.3],fR:[-.7,0,.3],aL:[.85,-.4,-.3],fL:[.7,0,.3],lR:[-.2,-.95,-.35],sR:[-.1,-1,-.2],lL:[.18,-1,.3],sL:[.08,-1,-.3]},STANCE),
 air:P({hp:[0,.05,0,0],aR:[-.8,-.35,-.2],fR:[-.6,-.3,.7],w:[-.3,.2,.9],aL:[.8,-.35,.1],fL:[.5,.2,.8],...TUCK}),
 juggle:P({hp:[0,-.9,.2,0],ch:[-.3,0],hd:[-.4,0],aR:[-.9,.3,-.2],fR:[-.8,.5,0],aL:[.9,.3,-.2],fL:[.8,.5,0],lR:[-.2,-.5,.85],sR:[-.1,-.9,-.3],lL:[.2,-.8,.5],sL:[.1,-.8,-.6]}),
 down:P({hp:[0,0,0,0],hd:[-.2,.4],aR:[-.95,-.3,0],fR:[-.9,0,.4],aL:[.95,-.3,0],fL:[.7,-.6,.3],w:[-1,0,.2]}),
};
const osc=(t,f,p=0)=>Math.sin(t*f+p);
/* how far the arms must clear each build's body */
const SPREAD={hero:.19,brute:.25,woman:.14,elder:.15,soldier:.19};
/* standing at ease: breathing, weight moving from hip to hip, the head following what goes on around */
function restPose(h,t,ready){
  const x=SPREAD[h.o.variant]??.18,p=h.phase,br=osc(t,1.75,p),shift=Math.tanh(osc(t,.31,p)*2.6),look=Math.tanh(osc(t,.23,p*1.7)*3)*.22+osc(t,.57,p)*.06;
  const relaxL=Math.max(0,shift),relaxR=Math.max(0,-shift);
  if(ready)return P({hp:[.07+br*.004,.07,-.22,0],sp:[.04,0],ch:[br*.018,.12],hd:[0,.1],
    aR:[-x-.08,-1,.22],fR:[-.16,-.5,.85],w:[.1,.2,.97],aL:[x+.08,-1,.26],fL:[.02,-.45,.9],
    lR:[-.14,-1,-.16],sR:[-.07,-1,-.24],lL:[.13,-1,.26],sL:[.06,-1,-.06]});
  return P({hp:[.008+br*.002,.015,shift*.025,shift*.028],sp:[.025,0],ch:[br*.022-.01,-shift*.035],hd:[.03+osc(t,.41,p)*.04,look],
    aR:[-x-br*.008,-1,.035+osc(t,.47,p)*.025],fR:[-x*.45,-1,.19+br*.015],w:[-.1,-.72,.68],
    aL:[x+br*.008,-1,.03+osc(t,.39,p+2)*.025],fL:[x*.45,-1,.17+br*.015],
    lR:[-.055-shift*.02,-1,.02+relaxR*.1],sR:[-.02,-1,-.03-relaxR*.17],lL:[.055-shift*.02,-1,.02+relaxL*.1],sL:[.02,-1,-.03-relaxL*.17]});
}
const SIT={lR:[-.16,-.06,1],sR:[-.08,-1,.05],lL:[.16,-.06,1],sL:[.08,-1,.05]};
const LIFE={
 sit:t=>P({hp:[0,-.04,0,0],ch:[.04+osc(t,1.3)*.02,osc(t,.37)*.2],hd:[.05+osc(t,.8)*.08,osc(t,.51)*.55],aR:[-.22,-.85,.42],fR:[-.05,-.35,.95],aL:[.22,-.85,.42],fL:[.05,-.35,.95],...SIT}),
 eat:t=>P({hd:[.1,osc(t,.4)*.3],aR:[-.25,-.7,.55],fR:[.35,.35+Math.max(0,osc(t,2))*.5,.55],aL:[.22,-.85,.42],fL:[0,-.3,1],...SIT}),
 work:t=>P({hp:[.16,.34,0,0],sp:[.2,0],hd:[.2,osc(t,.6)*.15],aR:[-.25,-.55,.8],fR:[0,-.25+osc(t,6)*.55,1],aL:[.3,-.8,.55],fL:[-.1,-.7,.7],lR:[-.15,-1,-.2],sR:[-.08,-1,-.25],lL:[.15,-.9,.45],sL:[.06,-1,-.1]}),
 kneel:t=>P({hp:[.45,.25,0,0],hd:[.35+osc(t,.7)*.08,osc(t,.3)*.1],aR:[-.2,-.7,.7],fR:[.15+osc(t,4)*.2,-.6,.8],aL:[.2,-.7,.7],fL:[-.15,-.6+osc(t,4,2)*.2,.8],lR:[-.12,-1,.1],sR:[-.08,-.12,-1],lL:[.14,-.35,.92],sL:[.06,-1,-.05]}),
 talk:t=>P({ch:[0,osc(t,.9)*.12],hd:[osc(t,2.3)*.09,osc(t,1.1)*.18],aR:[-.38,-.75,.45],fR:[-.1+osc(t,2.6)*.3,.1+osc(t,3.4)*.35,.85],aL:[.34,-.95,.1],fL:[.15,-.6+Math.max(0,osc(t,1.7))*.7,.55]}),
 argue:t=>P({hp:[.03,.12,0,0],ch:[.08,osc(t,2.1)*.2],hd:[-.08+osc(t,5)*.08,osc(t,3)*.2],aR:[-.55,-.35,.75],fR:[-.1,.45+osc(t,7)*.4,.8],aL:[.55,-.35+osc(t,4)*.3,.7],fL:[.1,.3,.9]}),
 wave:t=>P({hd:[-.05,0],aR:[-.8,.35,.35],fR:[-.25+osc(t,9)*.5,.95,.2]}),
 point:t=>P({hd:[0,-.2],aR:[-.35,.12,.93],fR:[-.25,.1+osc(t,3)*.06,.96]}),
 cheer:t=>P({hp:[-.04*Math.abs(osc(t,7)),-.05,0,0],hd:[-.3,0],aR:[-.45,.85+osc(t,7)*.12,.2],fR:[-.2+osc(t,7)*.25,1,.1],aL:[.45,.85+osc(t,7,2)*.12,.2],fL:[.2+osc(t,7,2)*.25,1,.1]}),
 pray:t=>P({hd:[.3,0],ch:[.05+osc(t,1)*.03,0],aR:[-.5,.15,.75],fR:[-.3,.85,.45],aL:[.5,.15,.75],fL:[.3,.85,.45]}),
 look:t=>P({hp:[.02,.02,osc(t,.5)*.12,osc(t,.8)*.02],ch:[0,osc(t,.55)*.22],hd:[-.08+osc(t,.9)*.1,osc(t,.7)*.7]}),
};
const VEC=['aR','fR','w','aL','fL','lR','sR','lL','sL'],NUM=['hp','sp','ch','hd'];
const mix=(a,b,t)=>{const o={};for(const k of NUM)o[k]=a[k].map((v,i)=>v+(b[k][i]-v)*t);for(const k of VEC)o[k]=a[k].map((v,i)=>v+(b[k][i]-v)*t);return o};
function sample(keys,t){let i=0;while(i<keys.length-2&&t>keys[i+1][0])i++;const [a,pa]=keys[i],[b,pb]=keys[i+1];return mix(pa,pb,smooth((t-a)/(b-a||1)))}
/* ---------- motion clips ---------- */
function frame(name,u){
  const F=CLIPS[name].f,x=Math.max(0,Math.min(1,u))*(F.length-1),i=Math.min(F.length-2,x|0),a=F[i],b=F[i+1],k=x-i,v=j=>a[j]+(b[j]-a[j])*k,v3=j=>[v(j),v(j+1),v(j+2)];
  return {hp:[v(0),v(1),v(2),v(3)],sp:[v(4),v(5)],ch:[v(6),v(7)],hd:[v(8),v(9)],aR:v3(10),fR:v3(13),w:v3(16),aL:v3(19),fL:v3(22),lR:v3(25),sR:v3(28),lL:v3(31),sL:v3(34)};
}
/* lay the clip's moment of impact on the moment the game deals the blow */
const warp=(t,hit,at)=>t<at?t/at*hit:hit+(t-at)/(1-at)*(1-hit);
const loop=(name,t)=>frame(name,(t/CLIPS[name].d)%1);
const STRIKES={light0:['slashH',.48],light1:['slashD',.47],light2:['slice2',.52],light3:['spin',.5],light4:['chop2',.55],kick:['kick',.5],launch:['slice2',.55],heavy:['chop2',.6],dash:['stab',.45]};
function strike(name,t){
  const [clip,at]=STRIKES[name],p=frame(clip,warp(t,CLIPS[clip].hit,at));
  const drive=Math.sin(Math.min(1,t/.82)*Math.PI),into=smooth((t-at+.2)/.25);
  if(name!=='kick'){const m=mix(p,P(LUNGE,p),drive*.85);for(const k of['lR','sR','lL','sL'])p[k]=m[k];
    p.hp=[p.hp[0]+drive*.1,p.hp[1]+into*drive*.16,p.hp[2]*(name==='light3'?1:1.5),p.hp[3]];p.ch=[p.ch[0]+into*drive*.14,p.ch[1]*1.6];p.hd=[p.hd[0]-into*drive*.14,p.hd[1]-p.ch[1]*.6]}
  return t>.82?mix(p,STANCE,smooth((t-.82)/.18)):t<.1?mix(STANCE,p,t/.1):p;
}
const airborne=p=>({...p,lR:TUCK.lR,sR:TUCK.sR,lL:TUCK.lL,sL:TUCK.sL});
/* one walking or running cycle; run is 0 for a stroll and 1 for a sprint */
function gaitPose(h,run,fight){
  const x=SPREAD[h.o.variant]??.18,A=.42+run*.38,s=Math.sin(h.walk),c=Math.cos(h.walk);
  const leg=(ph,side)=>{const a=Math.sin(h.walk+ph)*A+run*.1,swing=Math.max(0,Math.cos(h.walk+ph)),load=Math.max(0,-Math.cos(h.walk+ph));
    const k=.07+swing*swing*(1.0+run*.85)+load*(.08+run*.22);
    return [[side*.055,-Math.cos(a),Math.sin(a)],[side*.025,-Math.cos(a-k),Math.sin(a-k)]]};
  const [lL,sL]=leg(0,1),[lR,sR]=leg(Math.PI,-1),swing=.34+run*.5,bend=.2+run*.75;
  /* each arm goes with the opposite leg, the elbow folding as it comes forward */
  const arm=(f,side)=>[[side*(x+run*.04),-1,f*swing],[side*(x*.4),-1+run*.72,f*swing*.8+bend+Math.max(0,f)*.3]];
  const [aL,fL]=arm(-s,1),[aR,fR]=arm(s,-1);
  return P({hp:[.012+run*.05,.045+run*.2,-s*.085,c*.03],sp:[.02+run*.06,0],ch:[run*.07,s*(.14+run*.06)],hd:[-run*.14+Math.cos(h.walk*2)*.028,-s*.06],
    aL,fL,aR,fR,w:run>.5?[-.25,-.55,-.8]:[-.14,-.6,.79],lL,sL,lR,sR},fight?STANCE:IDLE);
}
/* acts that leave the legs free to walk */
const UPPER={talk:1,carry:1,blow:1,raise:1,point:1,wave:1,look:1,argue:1,cheer:1,guard:1};
const LEGS=['lR','sR','lL','sL'];
/* How fast the figure is really travelling.  The legs are driven by ground covered, so nobody
   walks on the spot and feet do not skate, whatever moved the figure. */
function travel(h,dt){
  const w=h.g.getWorldPosition(wp);
  if(!h.at){h.at=w.clone();return 0}
  const dx=w.x-h.at.x,dz=w.z-h.at.z,d=Math.hypot(dx,dz);
  if(dt<=1e-4)return 0;
  h.at.copy(w);
  const jumped=d>Math.max(1.6,dt*30),v=jumped?0:d/dt;
  h.v+=(v-h.v)*(1-Math.exp(-dt*(v<h.v?16:11)));
  if(jumped||h.v<.06)h.v=0;
  if(d>1e-4&&!jumped){const ry=h.g.rotation.y;h.dir=dx*Math.sin(ry)+dz*Math.cos(ry)<-.45*d?-1:1}
  return h.v}
const wp=new V3(),q1=new Q(),q2=new Q(),qa=new Q(),qc=new Q(),e=new THREE.Euler(),d=new V3(),d2=new V3(),Z=new V3(0,0,1),Y=new V3(0,1,0),mtx=new THREE.Matrix4(),xa=new V3(),ya=new V3();
function target(h,p,key,bone,rate){
  const q=h.cur[key]||(h.cur[key]=bone.quaternion);q.slerp(p,rate);
}
export function animate(h,dt,speed,act,air,time){
  const {B,J,d0}=h;h.ticks=(h.ticks||0)+1;expression(h,dt,time);
  const v=travel(h,dt),scale=h.g.scale.y||1,run=smooth((v/scale-2.6)/2.4),move=smooth((v/scale-.1)/.55);
  if(move>0){const stride=(3.3*Math.sin(.42+run*.38))*(1+run*.3)*scale;h.walk+=(h.dir||1)*v*dt/stride*Math.PI*2}
  if(h.speaking>0){h.speaking-=h.face?.length?0:dt}
  let pose,rate=14,spin=0,roll=0,lift=0;
  const fight=!!(act&&act.ready)||h.fight;
  pose=restPose(h,time,fight);
  if(move>0)pose=mix(pose,gaitPose(h,run,fight),move);
  const base=pose;
  if(air)pose=HOLD.air;
  if(h.horn)h.horn.visible=!!(act&&act.name==='blow');
  if(act&&act.name!=='cheer'&&LIFE[act.name]){pose=LIFE[act.name](act.t);rate=7}
  else if(act){const t=Math.min(1,act.t),n=act.name;rate=34;if(n!=='hurt')h.hurtClip=null;
    if(n==='light')pose=strike('light'+act.idx,t);
    else if(STRIKES[n])pose=strike(n,t);
    else if(n==='charge')pose=frame('chop2',smooth(t)*CLIPS.chop2.hit*.55);
    else if(n==='air0'||n==='air1'||n==='air2')pose=airborne(strike(['light0','light1','light4'][+n[3]],t));
    else if(MOVES[n])pose=sample(MOVES[n],t);
    else if(n==='wind'){const c=h.o.spear?'stab':'slashH';pose=frame(c,smooth(t*1.5)*CLIPS[c].hit*.6)}
    else if(n==='strike'){const c=h.o.spear?'stab':'slashH',from=CLIPS[c].hit*.6;pose=frame(c,from+smooth(t*1.4)*(1-from))}
    else if(n==='guard'){pose=mix(restPose(h,time,true),frame('block',.5),.92);rate=18}
    else if(n==='hurt'){pose=frame(h.hurtClip??(h.hurtClip=Math.random()<.5?'hitA':'hitB'),Math.min(1,t*1.4));rate=26}
    else if(n==='cheer')pose=loop('cheer',act.t);
    else if(n==='dodge'){pose=P({...TUCK,hp:[.45,.5,0,0],aR:[-.4,-.5,.8],fR:[.1,0,1],aL:[.4,-.5,.8],fL:[-.1,0,1]},STANCE);roll=smooth(t*1.15)*Math.PI*2}
    else if(n==='slide')pose=P({hp:[.62,-.7,-.4,0],hd:[.4,.3],lL:[.1,-.25,.97],sL:[.05,-.2,.98],lR:[-.2,-.75,.6],sR:[-.1,-.2,-.98],aL:[.8,-.5,-.4],fL:[.5,-.8,-.3],w:[-.2,.1,1]},STANCE);
    else if(n==='down'){pose=frame('death',smooth(t*1.5));rate=18}
    else if(HOLD[n]){pose=HOLD[n];rate=16;if(n==='juggle'){roll=0;rate=20}}
    if(move>0&&UPPER[n]&&!air){const m=mix(pose,base,move);for(const key of LEGS)pose={...pose,[key]:m[key]};pose={...pose,hp:m.hp}}
  }else if(fight&&move<.1&&!air)rate=12;
  const k=1-Math.exp(-dt*rate);
  const hp=pose.hp;h.spin=hp[2];
  e.set(hp[1],hp[2],hp[3],'YXZ');q1.setFromEuler(e);
  /* whole turns in spins are only continuous with a fast blend */
  B.hips.quaternion.slerp(q1,act&&(act.name==='light'||act.name==='air3')?Math.max(k,.75):k);
  const set2=(bone,a)=>{e.set(a[0],a[1],0,'YXZ');bone.quaternion.slerp(q1.setFromEuler(e),k)};
  set2(B.spine,pose.sp);set2(B.chest,pose.ch);set2(B.head,pose.hd);
  for(const s of['L','R']){
    d.fromArray(pose['a'+s]).normalize();qa.setFromUnitVectors(d0['a'+s],d);B['uarm'+s].quaternion.slerp(qa,k);
    d.fromArray(pose['f'+s]).normalize();d2.copy(d0['f'+s]).applyQuaternion(qa);q2.setFromUnitVectors(d2,d).multiply(qa);
    B['farm'+s].quaternion.slerp(q1.copy(qa).invert().multiply(q2),k);
    if(s==='R'&&h.weapon){ /* blade points along w, edge leading */
      d.fromArray(pose.w).normalize();xa.crossVectors(Y,d);if(xa.lengthSq()<1e-3)xa.set(1,0,0);xa.normalize();ya.crossVectors(d,xa);
      mtx.makeBasis(xa,ya,d);qc.setFromRotationMatrix(mtx);
      h.weapon.g.quaternion.slerp(q1.copy(q2).invert().multiply(qc),k)}
    d.fromArray(pose['l'+s]).normalize();qa.setFromUnitVectors(d0['l'+s],d);B['thigh'+s].quaternion.slerp(qa,k);
    d.fromArray(pose['s'+s]).normalize();d2.copy(d0['s'+s]).applyQuaternion(qa);q2.setFromUnitVectors(d2,d).multiply(qa);
    B['shin'+s].quaternion.slerp(q1.copy(qa).invert().multiply(q2),k);
    B['foot'+s].quaternion.copy(q2).invert().multiply(q1.copy(B.hips.quaternion).set(0,0,0,1));
  }
  /* keep the lower foot on the ground */
  let low=9;
  for(const s of['L','R']){d.copy(B['shin'+s].position).applyQuaternion(B['thigh'+s].quaternion);d2.copy(B['foot'+s].position).applyQuaternion(q1.copy(B['thigh'+s].quaternion).multiply(B['shin'+s].quaternion));
    d.add(d2).add(B['thigh'+s].position).applyQuaternion(B.hips.quaternion);low=Math.min(low,d.y)}
  let y=air||(act&&(act.name==='down'||act.name==='dodge'||act.name==='juggle'))?J.hips.y-hp[0]*(act&&act.name==='down'?J.hips.y/.9:1):J.footL.y-low;
  if(!air&&act&&act.name==='light'&&act.idx===4)y+=Math.max(0,-hp[0]);
  y=Math.max(y,act&&act.name==='down'?.17:.3);
  B.hips.position.y+=(y+lift-B.hips.position.y)*Math.min(1,k*1.6);
  if(roll&&act&&act.name==='dodge'){const c=.6;h.body.rotation.set(roll,0,0);h.body.position.set(0,c-c*Math.cos(roll),-c*Math.sin(roll))}
    else{h.body.rotation.set(0,0,0);h.body.position.set(0,0,0)}
  /* the mouth works while a figure is speaking */
  {const talking=h.speaking>0||act&&(act.name==='talk'||act.name==='argue'||act.name==='cheer');
    const want=talking?Math.max(0,Math.sin(time*13.7+h.phase)*.55+Math.sin(time*8.3+h.phase*2)*.45+.2):0;
    h.jawOpen+=(want-h.jawOpen)*Math.min(1,dt*18);B.jaw.rotation.x=Math.min(1,h.jawOpen)*.075}
  /* eyes close for a moment every few seconds, and stay shut when a figure has fallen */
  if(h.lids.length){h.blinkIn-=dt;if(h.blinkIn<0){h.blinkIn=1.8+Math.random()*4;h.blinkT=.17}
    h.blinkT=Math.max(0,h.blinkT-dt);const shut=act&&act.name==='down'?1:h.blinkT>0?1-Math.abs(h.blinkT-.085)/.085:0;
    for(const lid of h.lids)lid.rotation.x=-.78+Math.max(0,Math.min(1,shut*1.3))*1.4}
  updateCape(h,dt);if(h.robe)updateHem(h,dt);
}
