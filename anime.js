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
function faceMat(part,head,tex,skin,hair){
  if(part==='skin'||part==='mouth'){return cached(tex+skin,()=>{const t=head.tone,base=new C().setRGB(t[0]/255,t[1]/255,t[2]/255,THREE.SRGBColorSpace),want=new C(skin);
    return cel({map:TEX[tex],gradientMap:celSkin,color:new C(want.r/base.r,want.g/base.g,want.b/base.b),side:THREE.DoubleSide},{rim:0xff8a60,power:.16,key:'face'})})}
  return cached(tex+(part==='brow'?hair:''),()=>{
    const m=new THREE.MeshBasicMaterial({map:TEX[tex],side:THREE.DoubleSide});
    if(part==='brow')m.color.set(hair).multiplyScalar(1.1);
    if(part==='lash'||part==='line')m.color.set(0x5a3624);
    if(part==='white')m.color.set(0xd8cfc8);
    if(part==='brow'||part==='lash'||part==='line'||part==='shine'){m.transparent=true;m.depthWrite=false;m.alphaTest=.04;m.polygonOffset=true;m.polygonOffsetFactor=-2}
    if(part==='iris'){m.alphaTest=.5}
    return m})}

/* Where to put the borrowed head: match the width of our skull and line the eyes up. */
export function fitHead(sex,own){
  const h=FACES.heads[sex],s=own.width/(h.max[0]-h.min[0]);
  return {s,y:own.eyeY-h.eye[1]*s,z:own.eyeZ-h.eye[2]*s}}

/* A close-cropped beard lifted off the jaw of the face mesh, a moustache, and for elders a full length of locks. */
function beard(head,color,long){
  const d=head.parts.skin,P=arr(Float32Array,d.p),N=arr(Int8Array,d.n),I=arr(Uint16Array,d.i),my=head.mouth[1],mz=head.mouth[2];
  const keep=i=>{const x=Math.abs(P[i*3]),y=P[i*3+1],z=P[i*3+2];return y<my-.011+Math.max(0,x-.02)*.75&&z>mz-.082};
  const pos=[],col=[],idx=[],map=new Map(),base=new C(color);
  const vert=(x,y,z,k)=>{const c=base.clone().multiplyScalar(k);col.push(c.r,c.g,c.b);pos.push(x,y,z);return pos.length/3-1};
  const put=i=>{let v=map.get(i);if(v!==undefined)return v;const t=.0022;
    v=vert(P[i*3]+N[i*3]/127*t,P[i*3+1]+N[i*3+1]/127*t,P[i*3+2]+N[i*3+2]/127*t,.9);map.set(i,v);return v};
  for(let f=0;f<I.length;f+=3)if(keep(I[f])&&keep(I[f+1])&&keep(I[f+2]))idx.push(put(I[f]),put(I[f+1]),put(I[f+2]));
  /* one tapered lock: a flat diamond section swept from a to b, bowing forward */
  const lock=(a,b,w,thick,bow,k)=>{const n=6,first=pos.length/3;
    for(let s=0;s<=n;s++){const u=s/n,r=(1-u*u*.96)*(.75+.25*Math.sin(u*Math.PI)),x=a[0]+(b[0]-a[0])*u,y=a[1]+(b[1]-a[1])*u,z=a[2]+(b[2]-a[2])*u+Math.sin(u*Math.PI)*bow,shade=k*(1.1-u*.3);
      vert(x-w*r,y,z,shade);vert(x,y,z+thick*r,shade*1.15);vert(x+w*r,y,z,shade);vert(x,y,z-thick*r,shade*.75)}
    for(let s=0;s<n;s++)for(let e=0;e<4;e++){const i=first+s*4+e,j=first+s*4+(e+1)%4;idx.push(i,j,i+4,j,j+4,i+4)}};
  let chin=-1,front=0;for(let i=0;i<P.length;i+=3)if(Math.abs(P[i])<.006&&P[i+1]<my-.012&&P[i+2]>mz-.05){front=Math.max(front,P[i+2]);if(chin<0||P[i+1]<P[chin+1])chin=i}
  const cy=P[chin+1],cz=front;
  for(const s of[-1,1])lock([s*.002,my+.0085,mz+.008],[s*.028,my-.012,mz-.004],.0028,.0028,.003,.85);
  if(long){
    for(let i=-3;i<=3;i++){const q=Math.abs(i)/3,x=i*.0125;
      lock([x*1.25,cy+.02+q*q*.022,cz-.006-q*q*.028],[x*.45,cy-.085+q*.05+(i&1)*.012,cz-.012-q*.02],.0105,.009,.014,i&1?.9:1.05)}
  }else for(let i=-1;i<=1;i++)lock([i*.014,cy+.014,cz-.008-Math.abs(i)*.01],[i*.008,cy-.013+Math.abs(i)*.006,cz-.01-Math.abs(i)*.008],.009,.006,.004,.92);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);
  const flat=g.toNonIndexed();flat.computeVertexNormals();return flat}
let beardMat;const beards=new Map();

/* Builds head, face, hair and beard as a group to hang from the head bone. */
export function animeHead(o,own){
  const sex=o.variant==='woman'?'f':'m',head=FACES.heads[sex],g=new THREE.Group(),near=!o.lod,fit=fitHead(sex,own);
  g.scale.setScalar(fit.s);g.position.set(0,fit.y,fit.z);
  const skin=o.skin??0xa06c4a,hair=o.hair??0x1c100a,face=[];
  for(const [part,d] of Object.entries(head.parts)){
    if(!near&&(part==='shine'||part==='lash'||part==='mouth'))continue;
    const m=new THREE.Mesh(geometry(d,near),faceMat(part,head,d.tex,skin,hair));
    m.castShadow=near&&part==='skin';m.renderOrder=part==='shine'?3:part==='brow'||part==='lash'||part==='line'?2:0;
    g.add(m);if(near&&d.m)face.push(m);
    if(part==='skin'&&near){const line=new THREE.Mesh(m.geometry,ink(.0016));line.morphTargetInfluences=m.morphTargetInfluences;line.morphTargetDictionary=m.morphTargetDictionary;g.add(line)}}
  if(o.helmet==null){
    const style=sex==='f'?(o.lod?'f2':o.longHair?'f1':'f2'):(o.lod?'m1':o.longHair||o.variant==='elder'?'m2':'m1');
    for(const part of FACES.hair[style]){
      const mat=cached('h'+part.tex+hair,()=>{const c=new C(hair).multiplyScalar(1.5);c.r+=.012;c.g+=.008;c.b+=.008;
        return cel({map:TEX[part.tex],color:c,side:THREE.DoubleSide,alphaTest:.5},{rim:0xffc090,power:.22,key:'hair'})});
      const m=new THREE.Mesh(geometry(o.lod?part.lo:part.hi,false),mat);m.castShadow=near;g.add(m)}}
  if(o.beard!=null){
    const key=sex+o.beard+!!o.longBeard;let b=beards.get(key);if(!b)beards.set(key,b=beard(head,o.beard,o.longBeard));
    beardMat||=cel({vertexColors:true,side:THREE.DoubleSide},{rim:0xffb080,power:.18,key:'beard'});
    const m=new THREE.Mesh(b,beardMat);m.castShadow=near;g.add(m)}
  return {g,face}}

/* Blinking, speaking and moods.  mood: {angry,joy,sorrow} 0..1 */
export function expression(h,dt,time){
  const e=h.expr||(h.expr={next:1+Math.random()*4,blink:0,talk:0,angry:0,joy:0,sorrow:0});
  if(!h.face?.length)return;
  e.next-=dt;if(e.next<0){e.next=2+Math.random()*4;e.blink=.16}
  e.blink=Math.max(0,e.blink-dt);
  const talking=h.speaking>0;if(talking)h.speaking-=dt;
  const want={angry:h.mood==='angry'?1:0,joy:h.mood==='joy'?.8:0,sorrow:h.mood==='sorrow'?1:0};
  for(const k in want)e[k]+=(want[k]-e[k])*Math.min(1,dt*8);
  const b=e.blink>0?1-Math.abs(e.blink-.08)/.08:0;
  e.talk=talking?Math.max(0,Math.sin(time*17)*.5+Math.sin(time*11.3)*.4+.25):e.talk*Math.max(0,1-dt*12);
  for(const m of h.face){const w=m.morphTargetInfluences;if(!w)continue;w[0]=Math.max(0,b)*(1-e.joy);w[1]=Math.min(1,e.talk);w[2]=e.angry;w[3]=e.joy;w[4]=e.sorrow}
}
