/* Scenery, textures, sky and colour grade. All procedural: no downloaded art. */
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

/* a box with softened edges that still reports its true size */
export function bevelBox(w,h,d){const m=Math.min(w,h,d);if(m<.1)return new THREE.BoxGeometry(w,h,d);
  const g=new RoundedBoxGeometry(w,h,d,1,Math.min(.07,m*.14));g.parameters={width:w,height:h,depth:d};return g}

/* Pyramids are artistic licence (Rephidim is in Sinai, not Egypt). Set false to remove them. */
export const PYRAMIDS=true;

const TAU=Math.PI*2, V3=THREE.Vector3;
let S=1;const R=()=>((S=(S*16807)%2147483647)/2147483647);
const rr=(a,b)=>a+R()*(b-a);

/* ---------- value noise ---------- */
const hash=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)};
function noise(x,y,w){const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);
  const h=(a,b)=>w?hash(((a%w)+w)%w,((b%w)+w)%w):hash(a,b);
  return (h(i,j)*(1-u)+h(i+1,j)*u)*(1-v)+(h(i,j+1)*(1-u)+h(i+1,j+1)*u)*v}
const fbm=(x,y,o=4,w)=>{let s=0,a=.5,f=1;for(let k=0;k<o;k++){s+=a*noise(x*f,y*f,w&&w*f);f*=2;a*=.5}return s};

/* ---------- canvas textures ---------- */
function tex(w,h,draw,rx=1,ry=1,srgb=true){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=8;return t}
function pixels(x,w,h,fn){const d=x.createImageData(w,h);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const c=fn(i,j),k=(j*w+i)*4;d.data[k]=c[0];d.data[k+1]=c[1];d.data[k+2]=c[2];d.data[k+3]=255}x.putImageData(d,0,0)}
function normalFrom(size,height,strength){return tex(size,size,(x,n)=>{const H=new Float32Array(n*n);for(let j=0;j<n;j++)for(let i=0;i<n;i++)H[j*n+i]=height(i/n,j/n);
  const at=(i,j)=>H[((j+n)%n)*n+(i+n)%n];
  pixels(x,n,n,(i,j)=>{const v=new V3((at(i-1,j)-at(i+1,j))*strength,(at(i,j+1)-at(i,j-1))*strength,1).normalize();return[(v.x*.5+.5)*255,(v.y*.5+.5)*255,(v.z*.5+.5)*255]})},1,1,false)}
function pebbles(x,n,count,min,max){for(let i=0;i<count;i++){const px=R()*n,py=R()*n,r=min+R()*R()*(max-min),a=R()*3;
  const l=110+R()*80;x.fillStyle='rgba(70,40,18,.45)';x.beginPath();x.ellipse(px+r*.5,py+r*.55,r,r*.7,a,0,TAU);x.fill();
  x.fillStyle=`rgb(${l+45|0},${l+12|0},${l*.82|0})`;x.beginPath();x.ellipse(px,py,r,r*.72,a,0,TAU);x.fill();
  x.fillStyle='rgba(255,240,205,.5)';x.beginPath();x.ellipse(px-r*.25,py-r*.25,r*.45,r*.3,a,0,TAU);x.fill()}}

let T;
function textures(){if(T)return T;S=99;
  const sand=tex(1024,1024,(x,n)=>{pixels(x,n,n,(i,j)=>{const u=i/n,v=j/n,a=fbm(u*6,v*6,5,6),b=fbm(u*23+9,v*23,3,23),g=hash(i,j)-.5;
      const k=(a-.5)*1.15+(b-.5)*.55+g*.16;return[205+k*82,167+k*78,121+k*66]});
    pebbles(x,n,1500,1.2,6);pebbles(x,n,60,6,13)},38,38);
  const sandN=normalFrom(512,(u,v)=>fbm(u*14,v*14,5,14)*1.4+Math.sin((v*26+fbm(u*5,v*5,3,5)*5)*TAU)*.07+noise(u*128,v*128,128)*.22,5);sandN.repeat.set(70,70);
  const rock=tex(512,512,(x,n)=>pixels(x,n,n,(i,j)=>{const u=i/n,v=j/n,w=fbm(u*5,v*5,4,5),band=noise(0,(v*14+w*2.2),14),f=fbm(u*30,v*30,3,30);
      const k=(band-.5)*.55+(f-.5)*.7+(w-.5)*.4;return[176+k*120,128+k*105,88+k*82]}),1,1);
  const rockN=normalFrom(256,(u,v)=>fbm(u*8,v*8,5,8)*2+noise(0,v*14+fbm(u*4,v*4,3,4)*2,14)*.6,7);
  const blocks=tex(512,512,(x,n)=>{x.fillStyle='#b99566';x.fillRect(0,0,n,n);const rows=32,h=n/rows;
    for(let r=0;r<rows;r++)for(let px=-(r%2)*14;px<n;){const w=18+R()*22,l=R();x.fillStyle=`rgb(${182+l*45|0},${146+l*40|0},${102+l*32|0})`;x.fillRect(px+1,r*h+1.5,w-2,h-2.5);px+=w}
    for(let i=0;i<9000;i++){x.fillStyle=`rgba(${R()<.5?'70,45,20':'255,235,200'},${R()*.18})`;x.fillRect(R()*n,R()*n,2+R()*3,2)}});
  const cloth=tex(512,512,(x,n)=>{pixels(x,n,n,(i,j)=>{const k=fbm(i/n*7,j/n*7,4,7)-.5,w=((i%4<2)^(j%4<2))?5:-5;return[226+k*55+w,206+k*55+w,170+k*55+w]});
    x.strokeStyle='rgba(120,90,55,.35)';x.lineWidth=2;for(let i=0;i<=n;i+=128){x.beginPath();x.moveTo(i,0);x.lineTo(i,n);x.stroke()}});
  const wood=tex(256,256,(x,n)=>pixels(x,n,n,(i,j)=>{const k=noise(i/6,j/48)*.6+noise(i/2,j/20)*.4-.5;return[132+k*80,88+k*62,52+k*42]}));
  const frond=tex(256,512,(x,w,h)=>{x.clearRect(0,0,w,h);x.lineCap='round';
    for(let i=0;i<58;i++){const t=i/58,y=h-t*h*.95-8,len=(w*.49)*Math.sin(Math.PI*(t*.86+.1));
      for(const s of[-1,1]){const l=R();x.strokeStyle=`rgb(${62+l*55|0},${103+l*62|0},${34+l*22|0})`;x.lineWidth=6.5-t*3;x.beginPath();x.moveTo(w/2,y);
        x.quadraticCurveTo(w/2+s*len*.55,y-18,w/2+s*len,y-48-R()*22);x.stroke()}}
    x.strokeStyle='#8a8238';x.lineWidth=7;x.beginPath();x.moveTo(w/2,h);x.lineTo(w/2,12);x.stroke()});
  const grass=tex(256,256,(x,w,h)=>{x.clearRect(0,0,w,h);for(let i=0;i<90;i++){const bx=w/2+(R()-.5)*90,top=30+R()*150,l=R();
    x.strokeStyle=`rgb(${105+l*80|0},${118+l*62|0},${48+l*34|0})`;x.lineWidth=2+R()*3;x.beginPath();x.moveTo(bx,h);x.quadraticCurveTo(bx+(bx-w/2)*.3,(h+top)/2,bx+(bx-w/2)*1.2+(R()-.5)*50,top);x.stroke()}});
  const leaves=tex(256,256,(x,w,h)=>{x.clearRect(0,0,w,h);for(let i=0;i<520;i++){const a=R()*TAU,r=Math.sqrt(R())*112,l=R();x.fillStyle=`rgb(${55+l*75|0},${88+l*72|0},${32+l*28|0})`;
    x.beginPath();x.ellipse(w/2+Math.cos(a)*r,h/2+Math.sin(a)*r*.85,11,5,R()*3,0,TAU);x.fill()}});
  const banner=tex(128,256,(x,w,h)=>{x.fillStyle='#96141c';x.fillRect(0,0,w,h);for(let i=0;i<w;i+=8){x.fillStyle=`rgba(0,0,0,${R()*.18})`;x.fillRect(i,0,4,h)}
    x.strokeStyle='#e8b84a';x.lineWidth=7;x.strokeRect(8,8,w-16,h-16);x.lineWidth=6;x.beginPath();x.arc(w/2,h*.38,28,0,TAU);x.stroke();
    x.beginPath();x.moveTo(w/2,h*.18);x.lineTo(w/2,h*.68);x.moveTo(w*.26,h*.38);x.lineTo(w*.74,h*.38);x.stroke()});
  const flame=tex(64,128,(x,w,h)=>{x.clearRect(0,0,w,h);const g=x.createRadialGradient(32,92,2,32,82,44);g.addColorStop(0,'rgba(255,250,200,1)');g.addColorStop(.35,'rgba(255,180,40,.95)');g.addColorStop(.75,'rgba(235,70,10,.55)');g.addColorStop(1,'rgba(200,30,0,0)');
    x.fillStyle=g;x.beginPath();x.moveTo(32,6);x.bezierCurveTo(46,48,62,68,56,96);x.bezierCurveTo(48,122,16,122,8,96);x.bezierCurveTo(2,68,22,52,32,6);x.fill()});
  const soft=tex(64,64,(x,n)=>{const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(40,20,5,.55)');g.addColorStop(1,'rgba(40,20,5,0)');x.fillStyle=g;x.fillRect(0,0,n,n)});
  return T={sand,sandN,rock,rockN,blocks,cloth,wood,frond,grass,leaves,banner,flame,soft};
}

/* ---------- materials ---------- */
let M;
function materials(){if(M)return M;const t=textures(),std=o=>new THREE.MeshStandardMaterial({roughness:.92,metalness:0,...o});
  const cut=(map,extra)=>std({map,alphaTest:.45,side:THREE.DoubleSide,...extra});
  return M={rock:std({map:t.rock,normalMap:t.rockN,color:0xe0b48c}),rockPale:std({map:t.rock,normalMap:t.rockN,color:0xfff0d8}),
    pyramid:std({map:t.blocks,color:0xffedd0}),canvas:std({map:t.cloth,side:THREE.DoubleSide,color:0xfff2d8}),
    canvasDark:std({map:t.cloth,side:THREE.DoubleSide,color:0xb08c62}),red:std({map:t.cloth,side:THREE.DoubleSide,color:0xb83226}),
    blue:std({map:t.cloth,side:THREE.DoubleSide,color:0x46689c}),wood:std({map:t.wood}),woodDark:std({map:t.wood,color:0x93765c}),
    stone:std({map:t.blocks,color:0xd9bf9a}),clay:std({color:0xb5653a,map:t.rock,roughness:.65}),gold:std({color:0xe0ad45,metalness:.85,roughness:.32}),
    iron:std({color:0x5b4a3c,metalness:.6,roughness:.5}),trunk:std({map:t.wood,color:0xb08a62}),
    frond:cut(t.frond,{emissive:0x1a2806}),grass:cut(t.grass,{emissive:0x241c08}),leaves:cut(t.leaves,{emissive:0x111c05}),
    banner:std({map:t.banner,side:THREE.DoubleSide}),dates:std({color:0xc47a24,roughness:.6}),bone:std({color:0xd8ccb0,roughness:.7}),
    shade:new THREE.MeshBasicMaterial({map:t.soft,transparent:true,depthWrite:false,fog:true}),
    flame:new THREE.SpriteMaterial({map:t.flame,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,color:new THREE.Color(1.15,.82,.5)})};
}

/* ---------- batching: one mesh per material ---------- */
export function Batch(){const by=new Map(),m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler();
  return {
    add(geo,mat,x=0,y=0,z=0,sx=1,sy=1,sz=1,ry=0,rx=0,rz=0,parent){
      let g=geo.index?geo.toNonIndexed():geo.clone();
      m4.compose(new V3(x,y,z),q.setFromEuler(e.set(rx,ry,rz,'YXZ')),new V3(sx,sy,sz));g.applyMatrix4(m4);if(parent)g.applyMatrix4(parent);
      if(!by.has(mat))by.set(mat,[]);by.get(mat).push(g)},
    flush(root,{cast=true,receive=true}={}){for(const [mat,list] of by){const mesh=new THREE.Mesh(mergeGeometries(list),mat);
      mesh.castShadow=cast&&!mat.transparent;mesh.receiveShadow=receive&&!mat.transparent;mesh.userData.gfx=true;root.add(mesh);list.forEach(g=>g.dispose())}by.clear()}
  }}

/* ---------- shared shapes ---------- */
let G;
function shapes(){if(G)return G;
  const lumpy=(detail,amp,seed)=>{let g=new THREE.IcosahedronGeometry(1,detail);const p=g.attributes.position,uv=g.attributes.uv,v=new V3();
    for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);
      const crease=Math.abs(fbm(v.x*3.4+seed,v.z*3.4+v.y*2.3,3)-.5),fine=fbm(v.x*9+seed,v.y*9+v.z*7,3);
      const k=1+(fbm(v.x*2.1+seed,v.y*2.1+v.z*1.7,4)-.47)*amp+(Math.floor(v.y*5+fbm(v.x*3,v.z*3)*1.5)%2)*.045
        -Math.max(0,.045-crease)*2.2+(fine-.5)*.09*(detail>2?1:0);
      p.setXYZ(i,v.x*k,v.y*k,v.z*k);uv.setXY(i,(Math.atan2(v.z,v.x)/TAU+.5)*3,v.y*.9+.5)}
    g.computeVertexNormals();return g};
  // palm frond: a bent card, pointing +z
  const frond=new THREE.PlaneGeometry(1.25,3,4,10);{const p=frond.attributes.position;
    for(let i=0;i<p.count;i++){const t=(p.getY(i)+1.5)/3,x=p.getX(i);p.setXYZ(i,x*(1-t*.25),Math.sin(t*2.4)*.85-t*t*1.15-Math.abs(x)*.35,t*3)}frond.computeVertexNormals()}
  const tuft=(()=>{const a=new THREE.PlaneGeometry(1,1);a.translate(0,.5,0);const b=a.clone().rotateY(Math.PI/3),c=a.clone().rotateY(-Math.PI/3);
    const g=mergeGeometries([a,b,c]),n=g.attributes.normal;for(let i=0;i<n.count;i++)n.setXYZ(i,0,1,0);return g})();
  const jar=new THREE.LatheGeometry([[0,0],[.18,0],[.34,.22],[.38,.45],[.3,.68],[.15,.8],[.14,.9],[.2,.96],[.14,.96],[0,.9]].map(p=>new THREE.Vector2(...p)),14);
  return G={rocks:[lumpy(5,.75,1),lumpy(5,.95,7),lumpy(5,.6,13)],pebble:lumpy(1,.6,3),frond,tuft,jar,
    box:bevelBox(1,1,1),cyl:new THREE.CylinderGeometry(1,1,1,10),taper:new THREE.CylinderGeometry(.7,1,1,9),
    cone:new THREE.ConeGeometry(1,1,4,1,false,Math.PI/4),ball:new THREE.IcosahedronGeometry(1,1),
    disc:new THREE.CircleGeometry(1,20).rotateX(-Math.PI/2)};
}

/* ---------- props ---------- */
const frameAt=(x,z,ry)=>new THREE.Matrix4().makeRotationY(ry).setPosition(x,0,z);
function blob(b,x,z,rx,rz,ry=0){b.add(shapes().disc,materials().shade,x,.015+R()*.01,z,rx,1,rz,ry)}
export function palm(b,x,z,h=6){const g=shapes(),m=materials(),lean=rr(-.12,.12),n=9;let px=x,pz=z;
  for(let i=0;i<n;i++){const t=(i+.5)/n,w=.27-.12*t;px=x+Math.sin(lean)*t*t*h*.9;b.add(g.taper,m.trunk,px,t*h,z,w*1.12,h/n*1.08,w*1.12,i)}
  px=x+Math.sin(lean)*h*.9;pz=z;
  for(let j=0;j<13;j++){const a=j/13*TAU+R()*.3,s=rr(.9,1.25);b.add(g.frond,m.frond,px,h-.1,pz,s,s,s,a,j%3===0?-.55:rr(-.2,.25))}
  for(let j=0;j<7;j++)b.add(g.ball,m.dates,px+rr(-.3,.3),h-rr(.2,.55),pz+rr(-.3,.3),.11,.17,.11);
  blob(b,x+.6,z,2.2,1.8)}
export function grass(b,x,z,s=1){b.add(shapes().tuft,materials().grass,x,-.02,z,s*rr(.7,1.3),s*rr(.45,.85),s*rr(.7,1.3),R()*TAU)}
export function shrub(b,x,z,s=1){const g=shapes(),m=materials();for(let i=0;i<9;i++)b.add(g.tuft,m.leaves,x+rr(-.6,.6)*s,rr(-.25,.25)*s,z+rr(-.6,.6)*s,s*1.1,s*rr(.8,1.3),s*1.1,R()*TAU);blob(b,x,z,s,s)}
export function rock(b,x,z,sx,sy,sz,mat,y=0){const g=shapes();b.add(g.rocks[(R()*3)|0],mat||materials().rock,x,y,z,sx,sy,sz,R()*TAU);if(sx<6)blob(b,x+sx*.25,z,sx*1.35,sz*1.35)}
export function jars(b,x,z,n=3){const g=shapes(),m=materials();for(let i=0;i<n;i++){const px=x+(i%3)*.72+rr(-.1,.1),pz=z+((i/3)|0)*.6+rr(-.15,.15),s=rr(.75,1.15);
  b.add(g.jar,m.clay,px,0,pz,s,s,s);b.add(g.cyl,m.woodDark,px,.62*s,pz,.34*s,.05,.34*s);blob(b,px+.15,pz,.55,.5)}}
export function crates(b,x,z,ry=0){const g=shapes(),m=materials(),f=frameAt(x,z,ry);
  for(const [px,py,pz,s] of[[0,.42,0,.84],[.92,.34,.1,.68],[.15,1.14,.02,.6]]){b.add(g.box,m.wood,px,py,pz,s,s,s,rr(-.1,.1),0,0,f);
    for(const e of[-1,1]){b.add(g.box,m.woodDark,px,py+e*s*.43,pz,s*1.06,s*.12,s*1.06,0,0,0,f);b.add(g.box,m.woodDark,px+e*s*.43,py,pz,s*.12,s,s*1.06,0,0,0,f);
      for(const k of[-.38,-.13,.13,.38])for(const t of[-1,1])b.add(g.ball,m.iron,px+k*s,py+e*s*.43,pz+t*s*.535,.022,.022,.016,0,0,0,f)}}
  blob(b,x+.5,z,1.5,1)}
/* Pavilion tent with a sagging roof, scalloped valance, open front and guy ropes. */
export function tent(b,x,z,ry,w=5,d=4.4,trim){const g=shapes(),m=materials(),f=frameAt(x,z,ry),wall=2.05,peak=1.75;trim=trim||m.red;
  const roof=(()=>{const geo=new THREE.PlaneGeometry(1,1,12,8),p=geo.attributes.position,uv=geo.attributes.uv;
    return side=>{for(let i=0;i<p.count;i++){const u=uv.getX(i),v=uv.getY(i);
      p.setXYZ(i,(u-.5)*(w+.5)*(1-v*.42),wall+v*peak-Math.sin(v*Math.PI)*.22-Math.sin(u*Math.PI*3)**2*.07*(1-v),side*(d/2+.3)*(1-v))}
      geo.computeVertexNormals();return geo.clone()}})();
  for(const s of[-1,1])b.add(roof(s),m.canvas,0,0,0,1,1,1,0,0,0,f);
  // gable ends
  const tri=new THREE.BufferGeometry();tri.setAttribute('position',new THREE.Float32BufferAttribute([0,0,-d/2-.3,0,0,d/2+.3,0,peak,0],3));
  tri.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,.5,.5],2));tri.computeVertexNormals();
  for(const s of[-1,1])b.add(tri,m.canvas,s*(w/2+.25),wall,0,1,1,1,0,0,0,f);
  const panel=new THREE.PlaneGeometry(1,1,10,1);{const p=panel.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,Math.sin((p.getX(i)+.5)*Math.PI*7)*.02);panel.computeVertexNormals()}
  b.add(panel,m.canvas,0,wall/2,-d/2,w,wall,1,0,0,0,f);
  for(const s of[-1,1]){b.add(panel,m.canvas,s*w/2,wall/2,0,d,wall,1,Math.PI/2,0,0,f);
    b.add(panel,m.canvas,s*w*.37,wall/2,d/2,w*.26,wall,1,0,0,0,f);b.add(g.box,trim,s*w*.235,wall*.5,d/2+.04,.13,wall,.05,0,0,0,f)}
  b.add(panel,m.canvasDark,0,wall*.5,-d/2+.08,w*.6,wall,1,0,0,0,f);
  // valance, poles, finials, ropes
  for(const s of[-1,1]){b.add(g.box,trim,0,wall,s*(d/2+.31),w+.55,.14,.05,0,0,0,f);
    for(let i=0;i<14;i++)b.add(g.cone,i%2?trim:m.canvasDark,-w/2-.1+i*(w+.2)/13,wall-.17,s*(d/2+.31),.2,.24,.02,0,Math.PI,0,f);
    for(const t of[-1,1]){b.add(g.cyl,m.wood,s*(w/2+.08),wall*.52,t*(d/2+.14),.07,wall*1.04,.07,0,0,0,f);
      b.add(g.cyl,m.woodDark,s*(w/2+.75),wall*.48,t*(d/2+.5),.015,wall*1.35,.015,0,t*-.3,s*.55,f);
      b.add(g.cyl,m.woodDark,s*(w/2+1.4),.12,t*(d/2+.85),.05,.3,.05,0,0,-s*.3,f)}
    b.add(g.cyl,m.wood,s*(w*.29+.14),wall+peak+.25,0,.06,.7,.06,0,0,0,f);b.add(g.ball,m.gold,s*(w*.29+.14),wall+peak+.66,0,.12,.17,.12,0,0,0,f)}
  b.add(g.box,m.woodDark,0,wall+peak,0,w*.6+.3,.1,.1,0,0,0,f);
  b.add(g.box,m.red,0,.04,d/2+.7,w*.42,.04,1.3,0,0,0,f);
  blob(b,x,z,w*.95,d*.95,ry)}
export function watchtower(b,x,z){const g=shapes(),m=materials();
  for(const s of[-1,1])for(const t of[-1,1])b.add(g.taper,m.wood,x+s*1.25,2.9,z+t*1.25,.17,5.8,.17,0,t*-.045,s*.045);
  for(const y of[1.5,3.4])for(const s of[-1,1]){b.add(g.box,m.woodDark,x,y,z+s*1.25,2.7,.14,.12);b.add(g.box,m.woodDark,x+s*1.25,y,z,.12,.14,2.7);
    b.add(g.box,m.woodDark,x,y+.9,z+s*1.27,3.1,.1,.08,0,0,.64);b.add(g.box,m.woodDark,x+s*1.27,y+.9,z,.08,.1,3.1,0,.64,0)}
  b.add(g.box,m.wood,x,5.5,z,3.5,.25,3.5);
  for(const y of[1.5,3.4,5.4])for(const s of[-1,1])for(const t of[-1,1]){const k=1-y*.03;
    for(let i=0;i<4;i++)b.add(g.cyl,m.canvasDark,x+s*1.25*k,y-.09+i*.06,z+t*1.25*k,.2,.028,.2);b.add(g.ball,m.iron,x+s*1.25*k,y,z+t*(1.25*k+.19),.05,.05,.04)}
  for(const s of[-1,1])for(let i=-3;i<=3;i++){b.add(g.box,m.woodDark,x+i*.52,6.05,z+s*1.68,.12,.95,.1);b.add(g.box,m.woodDark,x+s*1.68,6.05,z+i*.52,.1,.95,.12)}
  for(const s of[-1,1]){b.add(g.box,m.wood,x,6.55,z+s*1.68,3.5,.13,.16);b.add(g.box,m.wood,x+s*1.68,6.55,z,.16,.13,3.5);for(const t of[-1,1])b.add(g.cyl,m.wood,x+s*1.45,6.9,z+t*1.45,.09,2.6,.09)}
  b.add(g.cone,m.woodDark,x,8.75,z,3.1,1.3,3.1);blob(b,x+.8,z,3,3)}

/* ---------- things that move ---------- */
let movers=[];
export function banner(b,root,x,z,h=4.6,ry=0){const g=shapes(),m=materials();
  b.add(g.cyl,m.woodDark,x,h/2,z,.07,h,.07);b.add(g.ball,m.gold,x,h+.1,z,.14,.2,.14);b.add(g.box,m.woodDark,x,h-.25,z,1.15,.08,.08,ry);
  const geo=new THREE.PlaneGeometry(1,2,6,12);geo.translate(0,-1,0);const base=geo.attributes.position.array.slice();
  const mesh=new THREE.Mesh(geo,m.banner);mesh.position.set(x,h-.28,z);mesh.rotation.y=ry;mesh.castShadow=true;mesh.userData.gfx=true;root.add(mesh);
  const ph=R()*9;movers.push({root,fn:t=>{const p=geo.attributes.position;for(let i=0;i<p.count;i++){const y=base[i*3+1];p.setZ(i,.09+Math.sin(t*3+y*3+base[i*3]*2+ph)*-y*.07)}p.needsUpdate=true;geo.computeVertexNormals()}})}
export function brazier(b,root,x,z){const g=shapes(),m=materials();
  for(let i=0;i<3;i++){const a=i/3*TAU;b.add(g.cyl,m.iron,x+Math.cos(a)*.3,.45,z+Math.sin(a)*.3,.05,1,.05,0,-Math.sin(a)*.3,Math.cos(a)*.3)}
  b.add(g.taper,m.iron,x,1,z,.5,.34,.5,0,Math.PI);for(let i=0;i<5;i++)b.add(g.cyl,m.woodDark,x+rr(-.15,.15),1.2,z+rr(-.15,.15),.06,.55,.06,R()*3,1.3);
  const fl=[];for(let i=0;i<4;i++){const s=new THREE.Sprite(m.flame);s.userData.gfx=true;root.add(s);fl.push(s)}
  movers.push({root,fn:t=>fl.forEach((s,i)=>{const k=(t*1.6+i*.25)%1;s.position.set(x+Math.sin(t*5+i*2)*.09,1.35+k*.7,z+Math.cos(t*4+i)*.09);
    const w=(1-k)*.75+.1;s.scale.set(w*.72,w*1.35,1)})});blob(b,x,z,.8,.8)}
export function animateScenery(t){movers=movers.filter(m=>m.root.parent);for(const m of movers){let o=m.root,v=true;while(o){v=v&&o.visible;o=o.parent}if(v)m.fn(t)}}

/* ---------- distant landscape ---------- */
function ridge(radius,depth,height,seed,color,haze){const N=420,K=22,pos=[],col=[],idx=[],c=new THREE.Color(),base=new THREE.Color(color),hz=new THREE.Color(haze);
  for(let i=0;i<=N;i++){const a=i/N*TAU,cx=Math.cos(a),cz=Math.sin(a);
    const h=height*(.25+Math.pow(fbm(cx*5+seed,cz*5+seed,5),1.7)*2.3)*(1.1-Math.abs(fbm(cx*19+seed,cz*19,4)-.5)*.9);
    for(let j=0;j<K;j++){const t=j/(K-1),gul=fbm(a*38+seed,t*3,3),rad=radius+t*depth+(gul-.5)*14*(1-Math.abs(t-.5));
      const spur=1-Math.abs(fbm(a*21+seed,t*5,4)-.5)*2;
      const y=Math.sin(Math.min(1,t*1.4)*Math.PI/2)*h*(.72+gul*.36+spur*spur*.22*Math.sin(t*Math.PI))*(j===0?0:1)-(j===0?1:0);
      pos.push(Math.sin(a)*rad,y,Math.cos(a)*rad);
      const band=noise(seed,y*.55+gul*1.5);c.copy(base).multiplyScalar(.72+band*.38+(gul-.5)*.5).lerp(hz,.18+(1-t)*.12);col.push(c.r,c.g,c.b)}}
  for(let i=0;i<N;i++)for(let j=0;j<K-1;j++){const a=i*K+j,b=a+K;idx.push(a,a+1,b,b,a+1,b+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();
  const mesh=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,fog:false,roughness:1}));mesh.material.userData.kind='mountain';mesh.userData.gfx=mesh.userData.noCollide=true;return mesh}
function pyramid(x,z,size){const h=size*.66,g=new THREE.ConeGeometry(size*.707,h,4,1,true,Math.PI/4).toNonIndexed();g.computeVertexNormals();
  const p=g.attributes.position,uv=[];for(let i=0;i<p.count;i++){const y=p.getY(i)+h/2,side=(i/3)|0,u=side%2?p.getX(i):p.getZ(i);uv.push(u/22,y/22)}
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  const m=materials().pyramid.clone();m.fog=false;m.emissive.set(0x34404f);const mesh=new THREE.Mesh(g,m);mesh.position.set(x,h/2-1,z);mesh.userData.gfx=mesh.userData.distant=true;return mesh}
export function backdrop(root,id,pyramids){S=500+id;
  root.add(ridge(215,30,22,id*3.1,0xb8865f,0x9db8d6),ridge(168,26,9.5,id*7.7+20,0xc08a58,0xb9c4cf));
  if(pyramids&&PYRAMIDS){root.add(pyramid(-14,-158,78),pyramid(56,-150,52),pyramid(-92,-128,40),pyramid(150,40,60))}}

/* ---------- common dressing: edges of every outdoor set ---------- */
export function ground(mesh){const t=textures();mesh.material=new THREE.MeshStandardMaterial({map:t.sand,normalMap:t.sandN,normalScale:new THREE.Vector2(.9,.9),roughness:.96,color:0xfff4e6});mesh.receiveShadow=true}
export function sandMaps(){const t=textures();return t}
function litter(b,id,inner){const g=shapes(),m=materials();
  debris(b,inner+14,36);
  for(let i=0;i<520;i++){const x=rr(-34,34),z=rr(-44,36),s=rr(.025,.09)*(R()<.05?2.2:1);b.add(g.pebble,m.rockPale,x,s*.3,z,s,s*.65,s*.9,R()*6)}
  for(let i=0;i<230;i++){const side=i%2?1:-1,x=side*(inner+Math.pow(R(),1.6)*30),z=rr(-48,36);grass(b,x,z,rr(.6,1.2))}
  for(let i=0;i<60;i++){const x=rr(-inner,inner),z=rr(-40,32);if(Math.abs(x)>4)grass(b,x,z,.45)}}

/* broken pottery, twigs, bones, cord and pegs: all too low to get in anyone's way */
export function debris(b,half,count){const g=shapes(),m=materials();
  for(let c=0;c<count*3;c++){const x=rr(-half,half),z=rr(-44,36),k=R();
    if(k<.3)for(let i=0;i<4;i++)b.add(g.box,m.clay,x+rr(-.4,.4),.02,z+rr(-.4,.4),rr(.06,.18),.018,rr(.05,.14),R()*6,rr(-.3,.3),rr(-.3,.3));
    else if(k<.6)for(let i=0;i<5;i++)b.add(g.cyl,m.woodDark,x+rr(-.5,.5),.025,z+rr(-.5,.5),.012,rr(.15,.5),.012,R()*6,Math.PI/2,0);
    else if(k<.72)for(let i=0;i<3;i++){const a=x+rr(-.3,.3),d=z+rr(-.3,.3),r=R()*6,l=rr(.14,.3);b.add(g.cyl,m.bone,a,.03,d,.017,l,.017,r,Math.PI/2);
      for(const s of[-1,1])b.add(g.ball,m.bone,a+Math.sin(r)*s*l/2,.03,d+Math.cos(r)*s*l/2,.03,.026,.03)}
    else if(k<.8){for(let i=0;i<14;i++){const a=i*.55,r=.09+i*.008;b.add(g.cyl,m.canvasDark,x+Math.cos(a)*r,.025+i*.002,z+Math.sin(a)*r,.015,.07,.015,-a,Math.PI/2)}}
    else if(k<.88){b.add(g.taper,m.woodDark,x,.1,z,.04,.24,.04,R()*6,.25);b.add(g.cyl,m.canvasDark,x+.3,.09,z,.006,.66,.006,0,0,1.35)}
    else for(let i=0;i<9;i++){const s=rr(.04,.12);b.add(g.pebble,m.rock,x+rr(-.5,.5),s*.4,z+rr(-.5,.5),s,s*.7,s,R()*6)}}}
export function clutter(root,seed,half=30){S=seed;const b=Batch();debris(b,half,70);b.flush(root,{cast:false})}

/* Rephidim: the camp that replaces the old boulder ring. obstacle(x,z,r) keeps collisions honest. */
export function rephidimCamp(root,obstacle){S=1717;const b=Batch(),m=materials();
  // sandstone escarpment, far enough back to show the mountains behind
  for(let i=0;i<46;i++){const a=i/46*TAU;if(Math.cos(a)<-.8)continue;const r=rr(58,74),x=Math.sin(a)*r,z=Math.cos(a)*r;
    rock(b,x,z,rr(5,9),rr(2.5,6.5),rr(5,8));rock(b,x*.9+rr(-4,4),z*.9+rr(-4,4),rr(2,3.5),rr(1.2,2.8),rr(2,3.5))}
  // Moses' hill
  for(const [x,y,z,sx,sy,sz] of[[0,-.6,-30,9,2.6,5.5],[-1,1,-31,6.5,2.2,4.4],[.5,2.4,-32,4,1.8,3],[-8,0,-32,4,3,3],[8,0,-33,4.5,3.4,3]])rock(b,x,z,sx,sy,sz,m.rock,y);
  obstacle(0,-29,5.5);
  for(const [x,z,ry,trim] of[[-15,12,1.25,m.red],[15,11,-1.25,m.red],[-17,-1,1.5,m.blue],[17,-3,-1.5,m.red],[-13,-16,.85,m.red],[13,-17,-.85,m.blue]]){tent(b,x,z,ry,5,4.2,trim);obstacle(x,z,2.9)}
  for(const [x,z,ry] of[[-27,3,1.4],[27,1,-1.4],[-25,-15,1],[26,-18,-1],[-24,20,1.9],[25,21,-1.9],[-14,-33,.5],[18,-34,-.5],[-38,-6,1.5],[38,-10,-1.5]])tent(b,x,z,ry,4.4,3.8,R()<.5?m.red:m.blue);
  watchtower(b,22,-22);obstacle(22,-22,2.2);
  for(const [x,z] of[[-9.6,14],[8.6,13],[-11,-5],[9.6,-8]]){jars(b,x,z,x<0?4:3);obstacle(x+.7,z,1.1)}
  for(const [x,z,ry] of[[-12.5,7.5,.4],[12,6,-.6],[11.5,-13,.2],[-19,5,1]]){crates(b,x,z,ry);obstacle(x+.4,z,1.1)}
  for(const [x,z] of[[-8,5],[8,-12],[-7,-20],[9.5,19]]){brazier(b,root,x,z);obstacle(x,z,.7)}
  for(const [x,z,h] of[[-11,18,6.5],[11.5,2,5.4],[-20,-9,7],[20,8,6.8],[-9,-24,5.6],[11,-27,6.2],[-22,16,6],[23,-9,5.5],[-19,28,7],[18,27,6.3],[-30,-24,7.5],[31,-28,7],[-34,10,6],[34,12,7.2]])palm(b,x,z,h);
  for(const [x,z] of[[-4.5,-19],[10.5,-21]])banner(b,root,x,z,4.6);banner(b,root,11.8,15,4.8,-.5);banner(b,root,-13,1.5,4.4,.5);
  for(let i=0;i<50;i++){const side=i%2?1:-1,x=side*rr(12,36),z=rr(-44,34);if(R()<.55)shrub(b,x,z,rr(.45,.9));else rock(b,x,z,rr(.4,1.5),rr(.3,1),rr(.4,1.3))}
  litter(b,1,9);b.flush(root);
  // trodden path
  const path=new THREE.Mesh(new THREE.PlaneGeometry(9,62,1,1),new THREE.MeshStandardMaterial({color:0x9a6c44,alphaMap:pathAlpha(),transparent:true,opacity:.34,depthWrite:false,roughness:1}));
  path.rotation.x=-Math.PI/2;path.position.set(0,-.02,2);path.receiveShadow=true;path.userData.gfx=true;root.add(path);
}
let PA;function pathAlpha(){return PA||(PA=tex(128,512,(x,w,h)=>pixels(x,w,h,(i,j)=>{const u=(i/w-.5)*2,k=fbm(i/22,j/22,4),v=Math.max(0,Math.min(1,(1-Math.abs(u))*1.8-.15+(k-.5)*1.4))*Math.min(1,j/60,(h-j)/60)*255;return[v,v,v]}),1,1,false))}

/* Large plain walls get coursed stonework at a constant block size. */
function masonry(o){o.material=new THREE.MeshStandardMaterial({color:o.material.color.clone().lerp(new THREE.Color(0xffffff),.3),roughness:.95});o.material.userData.kind='stone'}
/* Other chapters: swap the blob mountains and cone tents for the new ones, then add life at the edges. */
const DESERT=[1,3,5,7,10,11,13];
export function dress(root,id){S=4000+id*31;const b=Batch(),m=materials();
  const old=[];root.updateMatrixWorld(true);
  root.traverse(o=>{if(!o.isMesh||o.userData.gfx||o.isInstancedMesh||o.isSkinnedMesh)return;const g=o.geometry,p=g.parameters||{};
    if((g.type==='DodecahedronGeometry'||g.type==='ConeGeometry')&&Math.max(o.scale.x*(p.radius||1),o.scale.z*(p.radius||1))>6){old.push(o);const v=o.getWorldPosition(new V3()),d=Math.hypot(v.x,v.z);
      const k=d>55?.6:1,sx=o.scale.x*(p.radius||1)*k,sy=o.scale.y*(p.height?p.height/2:p.radius||1)*k;rock(b,v.x*(d>55?1.05:1),v.z*(d>55?1.05:1),sx,sy,o.scale.z*(p.radius||1)*k,m.rock,o.position.y>6?0:Math.min(o.position.y,1))}
    else if(g.type==='CylinderGeometry'&&p.radiusTop<=.15&&p.radialSegments===4){old.push(o);const v=o.getWorldPosition(new V3());tent(b,v.x,v.z,Math.atan2(-v.x,0)*.8,p.radiusBottom*1.18,p.radiusBottom*1.05,o.material.color&&o.material.color.b>o.material.color.r?m.blue:m.red);
      // hide the old floor slab, pole and door that came with the cone
      if(o.parent!==root)for(const c of o.parent.children)old.push(c)}
    else if(g.type==='CircleGeometry'&&p.radius>=100)ground(o);
    else if(g.type==='IcosahedronGeometry'&&(p.radius||1)*o.scale.x>=.8){const c=o.material.color;if(c&&c.g>c.r*.95&&c.g>c.b){old.push(o);const v=o.getWorldPosition(new V3()),s=p.radius*o.scale.x;
      for(let i=0;i<26;i++){const a=R()*TAU,r=Math.sqrt(R())*s*.8;b.add(shapes().tuft,m.leaves,v.x+Math.cos(a)*r,v.y-s*.75+rr(-.3,.55)*s,v.z+Math.sin(a)*r,s*.85,s*rr(.7,1.1),s*.85,R()*TAU)}}}
    else if(g.type==='BoxGeometry'&&p.height>=2.5&&Math.max(p.width,p.depth)>=4){masonry(o)}});
  old.forEach(o=>o.visible=false);
  backdrop(root,id,DESERT.includes(id));
  if(id!==1){
    for(let i=0;i<20;i++){const side=i%2?1:-1;palm(b,side*rr(23,40),rr(-44,30),rr(5.2,7.6))}
    for(let i=0;i<46;i++){const side=i%2?1:-1,x=side*rr(22,42),z=rr(-44,34);if(R()<.6)shrub(b,x,z,rr(.45,1));else rock(b,x,z,rr(.5,1.6),rr(.35,1),rr(.5,1.4))}
    if([3,5,6,7,10,11,12,13].includes(id)){for(const [x,z] of[[-21,6],[21,-8]]){brazier(b,root,x,z);banner(b,root,x*1.1,z-3,4.6,x<0?.5:-.5)}watchtower(b,29,-32)}
    litter(b,id,16);
  }
  b.flush(root);
}

/* ---------- sky ---------- */
export const skyFragment=`uniform float storm;uniform vec3 top,hor,sunDir;varying vec3 d;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.13+vec2(7.3,3.1);a*=.5;}return s;}
void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,top,pow(smoothstep(0.,.5,y),.7));
 /* clouds are laid on a flat ceiling seen from below, so there is no join anywhere round the sky */
 vec2 p=v.xz/(y+.2)*2.3;float q=fb(p*.8+3.);float cl=fb(p*1.25+q*1.8);
 float m=smoothstep(.45,.62,cl)*smoothstep(.02,.12,y)*(1.-smoothstep(.55,.9,y));
 float lit=clamp((cl-fb(p*1.25+q*1.8+vec2(.12,.3)))*4.+.55,0.,1.);
 m=mix(m,clamp(smoothstep(.3,.62,cl)+.25,0.,1.)*smoothstep(0.,.06,y),storm);
 c=mix(c,mix(mix(vec3(.58,.66,.84),top*.55,storm),mix(vec3(1.12,1.03,.92),hor*1.25,storm),lit),m);
 float s=max(dot(v,normalize(vec3(.55,.34,-.76))),0.);c+=mix(vec3(1.,.74,.42),vec3(.12,.16,.26),storm)*(pow(s,900.)*5.+pow(s,60.)*.45+pow(s,7.)*.16);
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;

/* ---------- final colour grade (runs after tone mapping) ---------- */
export const GradeShader={uniforms:{tDiffuse:{value:null}},
 vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform sampler2D tDiffuse;varying vec2 v;
 void main(){vec3 c=texture2D(tDiffuse,v).rgb;float l=dot(c,vec3(.299,.587,.114));
  c=mix(vec3(l),c,1.08);c=mix(c,c*c*(3.-2.*c),.28);
  c*=mix(vec3(.95,.97,1.08),vec3(1.05,1.0,.93),smoothstep(.15,.75,l));
  vec2 q=v-.5;c*=1.-dot(q,q)*.34;gl_FragColor=vec4(c,1.);}`};
