/* Jericho's fortifications and the two armies. Procedural, merged by material to stay phone friendly. */
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {human,animate} from './humans.js';
import * as GFX from './graphics.js';
import {flag} from './cloth.js';
const V3=THREE.Vector3,TAU=Math.PI*2;
let seed=77;const R=()=>(seed=(seed*16807)%2147483647)/2147483647,rr=(a,b)=>a+R()*(b-a);

function canvas(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
function cloth(base,emblem){return new THREE.MeshStandardMaterial({roughness:.85,side:THREE.DoubleSide,alphaTest:.5,emissive:0x140808,map:canvas(256,512,(x,w,h)=>{
  x.fillStyle=base;x.beginPath();x.moveTo(0,0);x.lineTo(w,0);x.lineTo(w,h-70);x.lineTo(w/2,h);x.lineTo(0,h-70);x.fill();x.save();x.clip();
  for(let i=0;i<w;i++){const k=Math.sin(i*.075)*.2;x.fillStyle=k>0?`rgba(255,220,180,${k*.5})`:`rgba(0,0,10,${-k})`;x.fillRect(i,0,1,h)}x.restore();
  x.strokeStyle=x.fillStyle='#f0c25a';x.lineWidth=10;x.beginPath();x.moveTo(14,14);x.lineTo(w-14,14);x.lineTo(w-14,h-76);x.lineTo(w/2,h-18);x.lineTo(14,h-76);x.closePath();x.stroke();
  x.lineWidth=13;x.lineCap='round';const cx=w/2;
  if(emblem==='menorah'){for(const r of[30,56,82]){x.beginPath();x.arc(cx,150,r,0,Math.PI);x.stroke()}
    for(const d of[-82,-56,-30,0,30,56,82]){x.beginPath();x.moveTo(cx+d,148);x.lineTo(cx+d,d?136:120);x.stroke();x.beginPath();x.ellipse(cx+d,d?118:102,6,13,0,0,TAU);x.fill()}
    x.beginPath();x.moveTo(cx,150);x.lineTo(cx,300);x.moveTo(cx-48,305);x.lineTo(cx+48,305);x.stroke()}
  else{x.beginPath();x.arc(cx,190,42,0,TAU);x.fill();for(let i=0;i<12;i++){const a=i/12*TAU;x.beginPath();x.moveTo(cx+Math.cos(a)*58,190+Math.sin(a)*58);x.lineTo(cx+Math.cos(a)*86,190+Math.sin(a)*86);x.stroke()}
    x.beginPath();x.moveTo(cx-60,330);x.quadraticCurveTo(cx,290,cx+60,330);x.stroke()}})})}

let M;
function mats(){if(M)return M;const t=GFX.sandMaps(),std=o=>new THREE.MeshStandardMaterial({roughness:.93,...o});
  return M={stone:std({map:t.blocks,normalMap:t.rockN,color:0xe9e2d2}),stoneFar:std({map:t.blocks,normalMap:t.rockN,color:0xc9c6c4}),trim:std({map:t.blocks,color:0xfffaec}),
    dark:std({color:0x231308,roughness:1}),wood:std({map:t.wood,color:0xa57a50}),iron:std({color:0x4a3b2c,metalness:.7,roughness:.45}),rock:std({map:t.rock,normalMap:t.rockN,color:0xc4ad96}),
    red:cloth('#9c161d','sun'),blue:cloth('#14295c','menorah')}}

/* box whose stonework keeps a constant course size */
function box(w,h,d){const g=new THREE.BoxGeometry(w,h,d),uv=g.attributes.uv,dim=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];
  for(let i=0;i<uv.count;i++){const s=dim[(i/4)|0];uv.setXY(i,uv.getX(i)*s[0]/13,uv.getY(i)*s[1]/13)}return g}
function Batch(){const by=new Map(),flags=[];return{
  flag(mat,w,h,x,y,z){const f=flag(mat,w,h);f.position.set(x,y,z);f.userData.gfx=true;f.userData.noCollide=true;flags.push(f)},
  add(geo,mat,x,y,z,ry=0,rx=0){const g=geo.index?geo.toNonIndexed():geo.clone();g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx,ry,0,'YXZ')).setPosition(x,y,z));if(!by.has(mat))by.set(mat,[]);by.get(mat).push(g)},
  flush(root,shadow){for(const f of flags)root.add(f);flags.length=0;for(const [m,l] of by){const o=new THREE.Mesh(mergeGeometries(l),m);o.castShadow=shadow;o.receiveShadow=true;o.userData.gfx=true;root.add(o);l.forEach(g=>g.dispose())}by.clear()}}}
function crenels(b,m,x,y,z,w,d){const n=Math.max(2,Math.floor(w/1.7));for(let i=0;i<=n;i++){const px=x-w/2+.45+i*(w-.9)/n;for(const s of[-1,1])b.add(box(.85,1.1,.6),m.stone,px,y+.55,z+s*(d/2-.3))}
  const k=Math.floor(d/1.7);for(let i=1;i<k;i++)for(const s of[-1,1])b.add(box(.6,1.1,.85),m.stone,x+s*(w/2-.3),y+.55,z-d/2+i*d/k)}
function tower(b,m,x,z,w,h,d,banner=true){
  b.add(box(w,h,d),m.stone,x,h/2,z);b.add(box(w+1.1,1.6,d+1.1),m.rock,x,.8,z);
  b.add(box(w+.6,.45,d+.6),m.trim,x,h,z);b.add(box(w+.5,.3,d+.5),m.trim,x,h*.62,z);crenels(b,m,x,h+.2,z,w+.6,d+.6);
  for(const s of[-1,1])b.add(box(.34,1.25,.2),m.dark,x+s*w*.27,h*.78,z+d/2+.02);
  if(banner){const bw=w*.34,bh=bw*2.2;b.flag(m.red,bw,bh,x,h-1-bh/2,z+d/2+.16);b.add(box(bw+.5,.18,.18),m.wood,x,h-.95,z+d/2+.16)}}

/* The inner citadel that stands beyond the battlefield once the outer wall is down. */
function citadel(){const m=mats(),g=new THREE.Group(),b=Batch();seed=31;
  for(const s of[-1,1]){ // curtain walls
    b.add(box(40,11,4),m.stone,s*30,5.5,-2);b.add(box(40,.5,4.5),m.trim,s*30,11,-2);crenels(b,m,s*30,11.2,-2,40,4.4);
    for(let i=0;i<5;i++)b.add(box(1.5,7.5,1),m.stone,s*(19+i*7),3.6,.3);
    tower(b,m,s*9.4,0,7.6,18.5,7);tower(b,m,s*29,-1,7,15,6.5);tower(b,m,s*51,-3,8,13,7)}
  // gate
  b.add(box(11.4,5.5,4.5),m.stone,0,12.6,-1.6);crenels(b,m,0,15.4,-1.6,11,4.5);b.add(box(12,.6,5),m.trim,0,9.9,-1.6);
  b.add(box(10,10,.4),m.dark,0,5,-2.6);
  for(const s of[-1,1]){b.add(box(4.1,9.4,.5),m.wood,s*2.12,4.7,-1.9);for(const y of[1.6,4.6,7.6])b.add(box(4.1,.3,.62),m.iron,s*2.12,y,-1.85);for(let i=-1;i<=1;i++)b.add(box(.14,9.4,.58),m.dark,s*2.12+i*1.1,4.7,-1.87)}
  // upper city, set back
  b.add(box(84,17,3),m.stoneFar,0,8.5,-13);crenels(b,m,0,17,-13,84,3);
  for(const [x,h,w] of[[-37,23,8],[-18,26,9],[17,28,10],[38,22,8]])tower(b,m,x,-14,w,h,7);
  for(let i=0;i<34;i++){const w=rr(4,9),h=rr(16,24);b.add(box(w,h,rr(3,6)),m.stoneFar,rr(-44,44),h/2,rr(-24,-18));if(i%3===0)b.add(box(w+.4,.4,3),m.trim,rr(-40,40),h,-18)}
  // steps, ledges and fallen masonry at the foot of the walls
  for(let i=0;i<3;i++)b.add(box(15-i*1.4,.35,2.4-i*.6),m.trim,0,.18+i*.33,2.2-i*.5);
  for(let i=0;i<150;i++){const x=rr(-55,55);if(Math.abs(x)<8)continue;const s=rr(.3,1.6);b.add(new THREE.DodecahedronGeometry(s),m.rock,x,s*.35,rr(.5,6),R()*6,R()*3)}
  b.flush(g,false);return g}

/* Outer wall: towers and a gatehouse that go down with the wall itself. */
function ringworks(radius,skip){const m=mats(),list=[];
  for(const a of[-.37,.37,1.02,1.7,2.95,3.6,4.25,4.9,5.6]){
    if(Math.abs(Math.atan2(Math.sin(a-skip),Math.cos(a-skip)))<.3)continue;
    const g=new THREE.Group(),b=Batch(),gate=Math.abs(a)<.4;
    tower(b,m,0,0,gate?5.4:4.4,gate?13:11,4);b.flush(g,true);g.position.set(Math.sin(a)*(radius+.3),0,Math.cos(a)*(radius+.3));g.rotation.y=a;list.push({g,a})}
  const g=new THREE.Group(),b=Batch();b.add(box(7.4,9,.6),m.dark,0,4.5,.7);for(const s of[-1,1]){b.add(box(3.4,8.4,.5),m.wood,s*1.75,4.2,1.1);for(const y of[1.5,4.2,6.9])b.add(box(3.4,.28,.6),m.iron,s*1.75,y,1.16)}
  b.add(box(8.6,3,2.4),m.stone,0,10.2,0);b.add(box(9,.4,2.8),m.trim,0,8.8,0);crenels(b,m,0,11.7,0,8.6,2.4);b.flush(g,true);g.position.z=radius+.3;list.push({g,a:0});
  return list}

/* ---------- armies: one posed soldier baked to static geometry, then instanced ---------- */
/* Each soldier is baked in two poses with matching vertices, so the ranks can move between them. */
function bake(o,pose,other){const h=human({lod:true,plain:true,...o});let time=0;
  const snap=pose=>{h.fight=pose==='fight';for(let i=0;i<30;i++)animate(h,.05,0,pose==='raise'?{name:'raise',t:0}:null,false,time+=.05);
    h.g.updateMatrixWorld(true);const by=new Map(),v=new V3();
    h.g.traverse(n=>{if(!n.isMesh||!n.visible)return;let g=n.geometry.clone();
      if(n.isSkinnedMesh){n.skeleton.update();const p=g.attributes.position;for(let i=0;i<p.count;i++){v.fromBufferAttribute(n.geometry.attributes.position,i);n.applyBoneTransform(i,v);p.setXYZ(i,v.x,v.y,v.z)}g.deleteAttribute('skinIndex');g.deleteAttribute('skinWeight');g.computeVertexNormals()}
      g.applyMatrix4(n.matrixWorld);if(g.index)g=g.toNonIndexed();const key=n.material.uuid+Object.keys(g.attributes).sort();if(!by.has(key))by.set(key,{mat:n.material,list:[]});by.get(key).list.push(g)});
    return [...by.values()].map(e=>({mat:e.mat,geo:mergeGeometries(e.list)}))};
  const first=snap(pose),second=snap(other);
  return first.map((e,i)=>{const two=second[i]?.geo.attributes.position;
    e.geo.setAttribute('pose2',two&&two.count===e.geo.attributes.position.count?two:e.geo.attributes.position.clone());
    return{mat:e.mat,geo:thin(e.geo,.045)}})}
/* Far-off soldiers need far fewer triangles: snap vertices to a grid and drop the ones that collapse. */
function thin(g,cell){const p=g.attributes.position;if(p.count<4500)return g;const at=new Map(),rep=new Int32Array(p.count),keep=[];
  for(let i=0;i<p.count;i++){const k=Math.round(p.getX(i)/cell)+','+Math.round(p.getY(i)/cell)+','+Math.round(p.getZ(i)/cell);if(!at.has(k))at.set(k,i);rep[i]=at.get(k)}
  for(let i=0;i<p.count;i+=3){const a=rep[i],b=rep[i+1],c=rep[i+2];if(a!==b&&b!==c&&a!==c)keep.push(i,a,i+1,b,i+2,c)}
  const out=new THREE.BufferGeometry();for(const [name,at0] of Object.entries(g.attributes)){const n=at0.itemSize,arr=new at0.array.constructor(keep.length/2*n);
    for(let v=0;v<keep.length;v+=2){const src=name==='position'||name==='pose2'?keep[v+1]:keep[v];for(let c=0;c<n;c++)arr[v/2*n+c]=at0.array[src*n+c]}out.setAttribute(name,new THREE.BufferAttribute(arr,n,at0.normalized))}
  g.dispose();return out}
/* Ranks are instanced, so they shift their weight on the GPU, each soldier out of step with the next. */
const swayTime={value:0},swayed=new Map();
function swaying(mat){let m=swayed.get(mat);if(m)return m;m=mat.clone();m.onBeforeCompile=sh=>{sh.uniforms.uSway=swayTime;
  sh.vertexShader='uniform float uSway;\nattribute vec3 pose2;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  vec2 at=instanceMatrix[3].xz;float ph=at.x*1.7+at.y*2.3,up=max(0.,position.y-.9);
  /* cheers roll through the ranks, and now and then one soldier lifts his spear on his own */
  float wave=max(smoothstep(.45,.9,sin(uSway*1.1-at.y*.22+at.x*.05+fract(ph)*.9)),smoothstep(.93,1.,sin(uSway*.47+ph*3.7)));
  transformed=mix(transformed,pose2,wave);
  /* shoulders turn as each man looks about him */
  float turn=(sin(uSway*.41+ph*2.1)+sin(uSway*.97+ph*.7)*.4)*.3*smoothstep(.85,1.35,position.y);
  transformed.xz=mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*transformed.xz;
  transformed.x+=sin(uSway*(.9+fract(ph)*.7)+ph)*.07*up;
  transformed.z+=sin(uSway*.63+ph*1.9)*.05*up;
  transformed.y+=max(0.,sin(uSway*3.1+ph*3.1))*.07*wave;`)};
  m.customProgramCacheKey=()=>'sway';swayed.set(mat,m);return m}
function crowd(parent,parts,spots,log){if(log)for(const s of spots)if(!s.y)log.push({x:s.x,z:s.z,r:.4});const d=new THREE.Object3D();for(const {geo,mat} of parts){const im=new THREE.InstancedMesh(geo,swaying(mat),spots.length);im.userData.noCollide=true;
  spots.forEach((s,i)=>{d.position.set(s.x,s.y||0,s.z);d.rotation.set(0,s.ry||0,0);d.scale.setScalar(s.s||1);d.updateMatrix();im.setMatrixAt(i,d.matrix)});im.castShadow=false;im.frustumCulled=false;im.userData.gfx=true;parent.add(im)}}

const FOE={variant:'soldier',skin:0x9a6846,tunic:0x39486a,armor:0x767a86,helmet:0x7d828f,hair:0x140c08,beard:0x140c08,shield:0x54504e,spear:true};
const FRIEND={variant:'soldier',skin:0xa57250,tunic:0xd9ccae,armor:0x7a5530,sash:0x1d3a78,hair:0x241610,beard:0x241610,shield:0x7a4a24,spear:true};

export function createJericho(scene,WALL,RAHAB){
  const city=citadel();city.position.z=-42;scene.add(city);
  const works=ringworks(WALL,RAHAB),ring=new THREE.Group();works.forEach(w=>ring.add(w.g));scene.add(ring);
  const armies=new THREE.Group();scene.add(armies);let built=null;const spots=[];
  function buildArmies(n){built=n;armies.clear();spots.length=0;if(!n)return;seed=909;
    const poses=['fight','raise','idle'];
    poses.forEach((pose,k)=>{const foes=[],top=[];
      for(let i=k;i<n;i+=3){const col=i%16,row=(i/16)|0;foes.push({x:(col-7.5)*2.5+rr(-.7,.7)+(col<8?-3:3),z:-24.5-row*3+rr(-.8,.8),ry:rr(-.35,.35),s:rr(.96,1.06)})}
      for(let i=k;i<(n>30?24:12);i+=3){const s=i%2?1:-1;top.push({x:s*(14+(i>>1)*2.6),y:11.25,z:-42.3+rr(-.5,.5),ry:rr(-.2,.2)})}
      crowd(armies,bake(FOE,pose,pose==='raise'?'idle':'raise'),[...foes,...top],spots);
      const own=[];for(let i=k;i<n*.6;i+=3){const s=i%2?1:-1;own.push({x:s*rr(19,27),z:rr(-20,34),ry:Math.PI-s*rr(.1,.6),s:rr(.96,1.05)})}
      crowd(armies,bake(FRIEND,pose,pose==='raise'?'idle':'raise'),own,spots)});
    // standards carried by the Israelite ranks
    const b=Batch(),m=mats();for(const s of[-1,1])for(const z of[-12,8,26]){const x=s*(23+(z%3));b.add(new THREE.CylinderGeometry(.07,.09,5.4,8),m.wood,x,2.7,z);b.add(box(1.5,.1,.1),m.wood,x,5.2,z);b.flag(m.blue,1.3,2.6,x,3.85,z+.08)}
    b.flush(armies,true)}
  let fall=0,falling=false;
  return{
    ring, // belongs to the Jericho set, so other chapters hide it
    city, soldiers:()=>armies.visible?spots:[],
    reset(down){falling=false;fall=down?1:0;works.forEach(w=>{w.g.visible=!down;w.g.position.y=0;w.g.rotation.x=0})},
    collapse(){falling=true;fall=0},
    update(dt,{battle,quality}){swayTime.value+=dt;
      city.visible=armies.visible=battle;
      const n=quality==='high'?48:quality==='medium'?24:0;if(battle&&built!==n)buildArmies(n);
      if(falling){fall=Math.min(1,fall+dt/4.5);works.forEach((w,i)=>{const k=Math.max(0,Math.min(1,fall*1.5-(i%4)*.12));w.g.position.y=-14*k*k;w.g.rotation.x=(i%2?.25:-.18)*k;if(k>=1)w.g.visible=false});if(fall>=1)falling=false}}}}
