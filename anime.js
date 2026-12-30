/* Anime characters: faces and hair from CC0 VRoid sample models (pixiv), fitted to the game's own bodies,
   with cel shading and inked outlines.  Sources: HairSample_Male, Vivi, Sakurada Fumiriya, Sendagaya Shino. */
import * as THREE from 'three';
const C=THREE.Color;
let FACES,BIN,TEX={};

/* three flat bands of light, the look of hand-painted animation */
function ramp(steps){const d=new Uint8Array(steps.length*4);steps.forEach((v,i)=>d.set([v,v,v,255],i*4));
  const t=new THREE.DataTexture(d,steps.length,1);t.magFilter=t.minFilter=THREE.NearestFilter;t.needsUpdate=true;return t}
export const celBody=ramp([135,138,190,255,255]), celSkin=ramp([190,195,232,255,255]);
/* rim light along the silhouette, and for metal a hard painted glint */
export function cel(params,{rim=0x000000,power=0,glint=0,key='cel'}={}){
  const m=new THREE.MeshToonMaterial({gradientMap:celBody,...params}),r=new C(rim);
  m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
    {float f=clamp(dot(normal,normalize(vViewPosition)),0.0,1.0);
    outgoingLight+=vec3(${r.r.toFixed(3)},${r.g.toFixed(3)},${r.b.toFixed(3)})*smoothstep(0.55,0.75,1.0-f)*${power.toFixed(2)};
    #if NUM_DIR_LIGHTS > 0
    vec3 hv=normalize(directionalLights[0].direction+normalize(vViewPosition));
    outgoingLight+=diffuseColor.rgb*vec3(1.6,1.4,1.0)*step(0.94,dot(normal,hv))*${glint.toFixed(2)};
    #endif
    }
    #include <opaque_fragment>`)};
  m.customProgramCacheKey=()=>[key,rim,power,glint].join();return m}
/* ink line: the back faces, pushed out along their normals */
const inks={};
/* above "cut" the line is tucked inside instead, so it never speckles where the neck meets the collar */
export function ink(width=.0042,cut=99){
  const key=width+'|'+cut.toFixed(3);
  if(inks[key])return inks[key];
  const m=new THREE.MeshBasicMaterial({color:0x1b0d08,side:THREE.BackSide});
  m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\n  transformed+=normalize(normal)*(position.y<${cut.toFixed(3)}?${width.toFixed(4)}:-.012);`)};
  m.customProgramCacheKey=()=>'ink'+key;return inks[key]=m}

export async function loadFaces(){
  FACES=await fetch('faces.json').then(r=>r.json());
  const t=atob(FACES.bin),u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);BIN=u.buffer;delete FACES.bin;
  const loader=new THREE.TextureLoader();
  await Promise.all(Object.entries(FACES.tex).map(async([k,url])=>{const x=await loader.loadAsync(url);x.flipY=false;x.colorSpace=THREE.SRGBColorSpace;x.wrapS=x.wrapT=THREE.RepeatWrapping;x.anisotropy=4;x.needsUpdate=true;TEX[k]=x}));
  delete FACES.tex;
}
const arr=(T,[off,n])=>new T(BIN,off,n);
const geos=new Map();
function geometry(d,morphs){
  const key=d.p[0]+(morphs?'m':'');if(geos.has(key))return geos.get(key);
  const g=new THREE.BufferGeometry(),P=arr(Float32Array,d.p);
  g.setAttribute('position',new THREE.BufferAttribute(P,3));
  g.setAttribute('normal',new THREE.BufferAttribute(Float32Array.from(arr(Int8Array,d.n),v=>v/127),3));
  g.setAttribute('uv',new THREE.BufferAttribute(arr(Float32Array,d.u),2));
  g.setIndex(new THREE.BufferAttribute(arr(Uint16Array,d.i),1));
  if(morphs&&d.m){const names=['blink','a','angry','joy','sorrow'];g.morphTargetsRelative=true;
    g.morphAttributes.position=names.map(n=>{const a=new Float32Array(P.length);if(d.m[n]){const ix=arr(Uint16Array,d.m[n][0]),v=arr(Float32Array,d.m[n][1]);for(let i=0;i<ix.length;i++)a.set(v.subarray(i*3,i*3+3),ix[i]*3)}return new THREE.BufferAttribute(a,3)})}
  geos.set(key,g);return g}

const mats=new Map();
const cached=(key,make)=>mats.get(key)||(mats.set(key,make()),mats.get(key));
function faceMat(part,head,tex,skin,hair,eye){
  if(part==='skin'||part==='mouth'){return cached(tex+skin,()=>{const t=head.tone,base=new C().setRGB(t[0]/255,t[1]/255,t[2]/255,THREE.SRGBColorSpace),want=new C(skin);
    return cel({map:TEX[tex],gradientMap:celSkin,color:new C(want.r/base.r,want.g/base.g,want.b/base.b),side:THREE.DoubleSide},{rim:0xff8a60,power:.16,key:'face'})})}
  return cached(tex+(part==='brow'?hair:'')+(part==='iris'?eye:''),()=>{
    const m=new THREE.MeshBasicMaterial({map:TEX[tex],side:THREE.DoubleSide});
    if(part==='brow')m.color.set(hair).multiplyScalar(.8);
    if(part==='iris')m.color.set(eye);
    if(part==='lash'||part==='line')m.color.set(0x5a3624);
    if(part==='white')m.color.set(0xd8cfc8);
    if(part==='brow'||part==='lash'||part==='line'||part==='shine'){m.transparent=true;m.depthWrite=false;m.alphaTest=.04;m.polygonOffset=true;m.polygonOffsetFactor=-2}
    if(part==='iris'){m.alphaTest=.5}
    return m})}

/* Where to put the borrowed head: match the width of our skull and line the eyes up. */
export function fitHead(sex,own){
  const h=FACES.heads[sex],s=own.width/(h.max[0]-h.min[0]);
  return {s,y:own.eyeY-h.eye[1]*s,z:own.eyeZ-h.eye[2]*s}}

/* The front surface of a face as a height field, so beards and age lines can lie on it. */
function surface(head){
  if(head.surf)return head.surf;
  const P=arr(Float32Array,head.parts.skin.p),memo=new Map();
  const raw=(x,y)=>{let z=-9;for(let r=.006;z<-8&&r<.04;r+=.005)for(let i=0;i<P.length;i+=3){const dx=P[i]-x,dy=P[i+1]-y;if(dx*dx+dy*dy<r*r&&P[i+2]>z)z=P[i+2]}return z<-8?0:z};
  const at=(x,y)=>{const k=Math.round(Math.abs(x)*400)+'_'+Math.round(y*400);let v=memo.get(k);if(v===undefined)memo.set(k,v=raw(Math.abs(x),y));return v};
  let low=9,front=-9;for(let i=0;i<P.length;i+=3)if(Math.abs(P[i])<.012&&P[i+2]>head.mouth[2]-.04){low=Math.min(low,P[i+1]);front=Math.max(front,P[i+2])}
  return head.surf={chin:low,front,z:(x,y)=>(at(x,y)*2+at(x+.005,y)+at(x-.005,y)+at(x,y+.005)+at(x,Math.max(low,y-.005)))/6}}

function mesh(cols){
  const pos=[],col=[],idx=[];
  return {vert(x,y,z,c){pos.push(x,y,z);col.push(c.r,c.g,c.b);return pos.length/3-1},
    quad(a,b,c,d){idx.push(a,c,b,b,c,d)},
    done(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();return g}}}

/* A beard swept along the jaw: cheek line above, a rounded edge below, fading into the skin at the top. */
function beard(head,color,skin,long){
  const S=surface(head),my=head.mouth[1],M=mesh(),base=new C(color),flesh=new C(skin),nx=36,ny=12,X=long?.058:.054;
  const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
  const rows=[];
  for(let i=0;i<=nx;i++){
    const u=i/nx*2-1,a=Math.abs(u),x=u*X;
    const top=my-.0135+smooth((a-.34)/.66)*(long?.046:.038);
    const lock=long?(Math.abs(Math.sin(u*11))-.5)*.009:0;
    const drop=long?.074*Math.pow(Math.max(0,1-a*a),1.3)+lock:lock;
    const jaw=S.chin+a*a*.034,bottom=jaw-.004-drop;
    const row=[];
    for(let j=0;j<=ny;j++){
      const v=j/ny,y=top+(bottom-top)*v,onFace=Math.max(y,jaw+.003);
      const under=Math.max(0,jaw+.003-y);
      const lift=.0036+Math.sin(v*Math.PI*.9)*(long?.008:.0022);
      const z=S.z(x,onFace)+lift-under*(long?.22:1.4)-a*a*a*.004;
      const c=base.clone().multiplyScalar((long?(i&1?.9:1.07):1)*(1.06-v*.16));
      if(v<.34)c.lerp(flesh,(1-v/.34)*(long?.45:.8));
      row.push(M.vert(x*(1+lift*4),y,z,c));
    }
    rows.push(row);
  }
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)M.quad(rows[i][j],rows[i+1][j],rows[i][j+1],rows[i+1][j+1]);
  /* moustache: two tapered strokes meeting under the nose */
  for(const s of[-1,1]){let prev=null;for(let k=0;k<=8;k++){const u=k/8,x=s*u*.029,y=my+.0095-u*u*(long?.03:.019),w=(long?.0042:.0024)*(1-u*u*.85),z=S.z(x,y)+.0035;
      const c=base.clone().multiplyScalar(1.02-u*.12),now=[M.vert(x,y+w,z-.001,c),M.vert(x,y,z+.0025,c),M.vert(x,y-w,z-.001,c)];
      if(prev){M.quad(prev[0],now[0],prev[1],now[1]);M.quad(prev[1],now[1],prev[2],now[2])}prev=now}}
  return M.done()}

/* the lines an old man earns: across the brow, beneath the eyes, from nose to mouth */
function ageLines(head,skin){
  const S=surface(head),M=mesh(),c=new C(skin).multiplyScalar(.45),ey=head.eye[1],my=head.mouth[1];
  const stroke=(pts,w)=>{let prev=null;for(let k=0;k<=10;k++){const u=k/10,[x,y]=pts(u),h=w*Math.sin(.15+u*2.84),z=S.z(x,y)+.0012;
      const now=[M.vert(x,y+h,z,c),M.vert(x,y-h,z,c)];if(prev)M.quad(prev[0],now[0],prev[1],now[1]);prev=now}};
  for(const s of[-1,1]){
    stroke(u=>[s*(.014+u*.028),ey-.019-Math.sin(u*3.14)*.003],.0006);
    stroke(u=>[s*(.012+u*.012),ey-.022-u*(ey-.022-my+.004)],.0007);
    stroke(u=>[s*(.047+u*.009),ey+u*.007],.0005);
    stroke(u=>[s*(.047+u*.008),ey-.006-u*.004],.0005);
  }
  return M.done()}
let beardMat,lineMat;const beards=new Map();

const LOOKS={
  hero:{wide:1.03,tall:1.01,brow:1.7,eye:0xd9b48a,base:{angry:.06,lid:.06}},
  brute:{wide:1.13,tall:.97,brow:2.3,eye:0x9fb08a,hair:'m2',base:{angry:.28,lid:.16}},
  soldier:{wide:1.07,tall:.99,brow:2,eye:0x8a6a52,base:{angry:.35,lid:.14}},
  elder:{wide:.99,tall:1.04,brow:2.1,eye:0x9aa6b0,old:true,base:{sorrow:.22,lid:.3}},
  woman:{wide:1,tall:1,brow:1,eye:0xffffff,base:{joy:.08}}
};

/* Builds head, face, hair and beard as a group to hang from the head bone. */
export function animeHead(o,own){
  const sex=o.variant==='woman'?'f':'m',head=FACES.heads[sex],g=new THREE.Group(),near=!o.lod,fit=fitHead(sex,own);
  /* no two faces quite alike: width of jaw, set of the brow, colour of the eyes */
  const L=LOOKS[o.who]||LOOKS[o.variant]||LOOKS.soldier;
  g.scale.set(fit.s*L.wide,fit.s*L.tall,fit.s);g.position.set(0,fit.y+own.eyeY*0+FACES.heads[sex].eye[1]*fit.s*(1-L.tall),fit.z);
  const skin=o.skin??0xa06c4a,hair=o.hair??0x1c100a,face=[];
  for(const [part,d] of Object.entries(head.parts)){
    if(!near&&(part==='shine'||part==='lash'||part==='mouth'))continue;
    const m=new THREE.Mesh(geometry(d,near),faceMat(part,head,d.tex,skin,hair,o.eye??L.eye));
    if(part==='brow'&&sex==='m'){geometry(d,near).computeBoundingBox();const c=geometry(d,near).boundingBox.getCenter(new THREE.Vector3());m.scale.y=L.brow;m.position.y=c.y*(1-L.brow)-.0015}
    m.castShadow=near&&part==='skin';m.renderOrder=part==='shine'?3:part==='brow'||part==='lash'||part==='line'?2:0;
    g.add(m);if(near&&d.m)face.push(m);
    if(part==='skin'&&near){const line=new THREE.Mesh(m.geometry,ink(.0016));line.morphTargetInfluences=m.morphTargetInfluences;line.morphTargetDictionary=m.morphTargetDictionary;g.add(line)}}
  if(o.helmet==null&&!o.hood){
    const style=sex==='f'?(o.lod?'f2':o.longHair?'f1':'f2'):(o.lod?'m1':L.hair||(o.longHair||o.variant==='elder'?'m2':'m1'));
    for(const part of FACES.hair[style]){
      const mat=cached('h'+part.tex+hair,()=>{const c=new C(hair).multiplyScalar(1.5);c.r+=.012;c.g+=.008;c.b+=.008;
        return cel({map:TEX[part.tex],color:c,side:THREE.DoubleSide,alphaTest:.5},{rim:0xffc090,power:.22,key:'hair'})});
      const m=new THREE.Mesh(geometry(o.lod?part.lo:part.hi,false),mat);m.castShadow=near;g.add(m)}}
  if(o.beard!=null){
    const key=o.beard+'/'+skin+!!o.longBeard;let b=beards.get(key);if(!b)beards.set(key,b=beard(head,o.beard,skin,o.longBeard));
    beardMat||=cel({vertexColors:true,side:THREE.DoubleSide},{rim:0xffb080,power:.18,key:'beard'});
    const m=new THREE.Mesh(b,beardMat);m.castShadow=near;g.add(m)}
  if(near&&L.old){lineMat||=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2});
    const key='age'+skin;let b=beards.get(key);if(!b)beards.set(key,b=ageLines(head,skin));g.add(new THREE.Mesh(b,lineMat))}
  face.base=L.base;
  return {g,face}}

/* Blinking, speaking and moods.  mood: {angry,joy,sorrow} 0..1 */
export function expression(h,dt,time){
  const e=h.expr||(h.expr={next:1+Math.random()*4,blink:0,talk:0,angry:0,joy:0,sorrow:0});
  if(!h.face?.length)return;
  e.next-=dt;if(e.next<0){e.next=2+Math.random()*4;e.blink=.16}
  e.blink=Math.max(0,e.blink-dt);
  const talking=h.speaking>0;if(talking)h.speaking-=dt;
  const set=h.face.base||{},want={angry:h.mood==='angry'?1:set.angry||0,joy:h.mood==='joy'?.8:set.joy||0,sorrow:h.mood==='sorrow'?1:set.sorrow||0};
  for(const k in want)e[k]+=(want[k]-e[k])*Math.min(1,dt*8);
  const b=e.blink>0?1-Math.abs(e.blink-.08)/.08:0;
  e.talk=talking?Math.max(0,Math.sin(time*17)*.5+Math.sin(time*11.3)*.4+.25):e.talk*Math.max(0,1-dt*12);
  for(const m of h.face){const w=m.morphTargetInfluences;if(!w)continue;w[0]=Math.min(1,Math.max(set.lid||0,b))*(1-e.joy);w[1]=Math.min(1,e.talk);w[2]=e.angry;w[3]=e.joy;w[4]=e.sorrow}
}
