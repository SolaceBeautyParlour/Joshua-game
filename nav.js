/* Collision and pathfinding from the real scene geometry: every solid triangle between knee and head height
   is drawn onto a floor grid, so walls, houses, furniture, trunks and rocks block without hand-placed boxes. */
import * as THREE from 'three';

const CELL=.3,HALF=72,W=Math.ceil(HALF*2/CELL),LOW=.45,HIGH=1.7;
const idx=(i,j)=>j*W+i, toI=x=>Math.floor((x+HALF)/CELL), centre=i=>(i+.5)*CELL-HALF;

export function createNav(){
  const solid=new Uint8Array(W*W),fat=new Uint8Array(W*W),prev=new WeakMap();
  const g=new Float32Array(W*W),from=new Int32Array(W*W),seen=new Uint32Array(W*W),done=new Uint32Array(W*W);let stamp=0;
  const inside=(i,j)=>i>=0&&j>=0&&i<W&&j<W;
  const isSolid=(i,j)=>inside(i,j)&&solid[idx(i,j)]===1;

  /* ---- rasteriser ---- */
  function mark(i,j){if(inside(i,j))solid[idx(i,j)]=1}
  function line(a,b){const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/(CELL*.5))||1;for(let k=0;k<=n;k++)mark(toI(a[0]+(b[0]-a[0])*k/n),toI(a[1]+(b[1]-a[1])*k/n))}
  function fill(poly){
    for(let k=0;k<poly.length;k++)line(poly[k],poly[(k+1)%poly.length]);
    let z0=1e9,z1=-1e9;for(const p of poly){z0=Math.min(z0,p[1]);z1=Math.max(z1,p[1])}
    for(let j=Math.max(0,toI(z0));j<=Math.min(W-1,toI(z1));j++){const z=centre(j);let x0=1e9,x1=-1e9;
      for(let k=0;k<poly.length;k++){const a=poly[k],b=poly[(k+1)%poly.length];if((a[1]-z)*(b[1]-z)<=0&&a[1]!==b[1]){const x=a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1]);x0=Math.min(x0,x);x1=Math.max(x1,x)}}
      for(let i=toI(x0);i<=toI(x1);i++)if(centre(i)>=x0&&centre(i)<=x1)mark(i,j)}}
  const clip=(poly,y,keepAbove)=>{const out=[];for(let k=0;k<poly.length;k++){const a=poly[k],b=poly[(k+1)%poly.length],ia=keepAbove?a.y>=y:a.y<=y,ib=keepAbove?b.y>=y:b.y<=y;
    if(ia)out.push(a);if(ia!==ib)out.push(new THREE.Vector3().lerpVectors(a,b,(y-a.y)/(b.y-a.y)))}return out};
  const va=new THREE.Vector3(),vb=new THREE.Vector3(),vc=new THREE.Vector3(),m=new THREE.Matrix4(),im=new THREE.Matrix4(),box=new THREE.Box3();
  function raster(geo,matrix){
    const pos=geo.attributes.position,index=geo.index;if(!pos)return;
    if(!geo.boundingBox)geo.computeBoundingBox();box.copy(geo.boundingBox).applyMatrix4(matrix);
    if(box.max.y<LOW||box.min.y>HIGH||box.min.x>HALF||box.max.x<-HALF||box.min.z>HALF||box.max.z<-HALF)return;
    const n=index?index.count:pos.count;
    for(let t=0;t<n;t+=3){
      va.fromBufferAttribute(pos,index?index.getX(t):t).applyMatrix4(matrix);vb.fromBufferAttribute(pos,index?index.getX(t+1):t+1).applyMatrix4(matrix);vc.fromBufferAttribute(pos,index?index.getX(t+2):t+2).applyMatrix4(matrix);
      if(Math.max(va.y,vb.y,vc.y)<LOW||Math.min(va.y,vb.y,vc.y)>HIGH)continue;
      let poly=[va.clone(),vb.clone(),vc.clone()];poly=clip(clip(poly,LOW,true),HIGH,false);
      if(poly.length>1)fill(poly.map(p=>[p.x,p.z]))}}
  function visit(o){
    if(!o.visible||o.userData.actor||o.userData.noCollide||o.isSkinnedMesh||o.isSprite)return;
    if(o.isMesh&&o.geometry){const mat=Array.isArray(o.material)?o.material[0]:o.material;
      if(mat&&!mat.transparent&&!mat.alphaTest&&!mat.isShaderMaterial){
        if(o.isInstancedMesh){for(let i=0;i<o.count;i++){o.getMatrixAt(i,im);m.multiplyMatrices(o.matrixWorld,im);raster(o.geometry,m)}}
        else raster(o.geometry,o.matrixWorld)}}
    for(const c of o.children)visit(c)}

  function inflate(){fat.set(solid);const r=Math.ceil(.45/CELL);
    for(let j=0;j<W;j++)for(let i=0;i<W;i++)if(solid[idx(i,j)])
      for(let b=-r;b<=r;b++)for(let a=-r;a<=r;a++)if(a*a+b*b<=r*r+1&&inside(i+a,j+b))fat[idx(i+a,j+b)]=1}

  function circleHits(x,z,r){const i0=toI(x-r),i1=toI(x+r),j0=toI(z-r),j1=toI(z+r);
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)if(isSolid(i,j)){const cx=Math.max(i*CELL-HALF,Math.min(x,(i+1)*CELL-HALF)),cz=Math.max(j*CELL-HALF,Math.min(z,(j+1)*CELL-HALF));if(Math.hypot(x-cx,z-cz)<r-1e-4)return true}
    return false}
  function pushOut(p,r){
    for(let it=0;it<4;it++){let px=0,pz=0,worst=0;
      const i0=toI(p.x-r),i1=toI(p.x+r),j0=toI(p.z-r),j1=toI(p.z+r);
      for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)if(isSolid(i,j)){
        const cx=Math.max(i*CELL-HALF,Math.min(p.x,(i+1)*CELL-HALF)),cz=Math.max(j*CELL-HALF,Math.min(p.z,(j+1)*CELL-HALF)),dx=p.x-cx,dz=p.z-cz,d=Math.hypot(dx,dz);
        if(d>1e-4&&r-d>worst){worst=r-d;px=dx/d*(r-d);pz=dz/d*(r-d)}}
      if(worst<=1e-4)return;p.x+=px;p.z+=pz}}
  /* nearest open floor to a point, searching outwards in rings */
  function open(x,z,r=.45){
    if(!circleHits(x,z,r))return {x,z};
    for(let d=.3;d<14;d+=.3){const n=Math.ceil(d*14);for(let k=0;k<n;k++){const a=k/n*Math.PI*2,px=x+Math.sin(a)*d,pz=z+Math.cos(a)*d;if(!circleHits(px,pz,r))return {x:px,z:pz}}}
    return {x,z}}

  const free=(x,z)=>{const i=toI(x),j=toI(z);return inside(i,j)&&!fat[idx(i,j)]};
  function clear(a,b){const d=Math.hypot(b.x-a.x,b.z-a.z),n=Math.ceil(d/(CELL*.7))||1;for(let k=1;k<n;k++)if(!free(a.x+(b.x-a.x)*k/n,a.z+(b.z-a.z)*k/n))return false;return true}
  /* A* over the inflated grid, smoothed to the few corners that matter. Returns [] when there is no way. */
  function path(a,b,limit=60000){
    const s=open(a.x,a.z,.6),t=open(b.x,b.z,.6);if(clear(s,t))return [t];
    stamp++;const start=idx(toI(s.x),toI(s.z)),goal=idx(toI(t.x),toI(t.z)),heap=[],gi=goal%W,gj=goal/W|0;
    const h=c=>{const x=Math.abs(c%W-gi),y=Math.abs((c/W|0)-gj);return Math.max(x,y)+.414*Math.min(x,y)};
    const push=(c,f)=>{let k=heap.length;heap.push([f,c]);while(k){const q=(k-1)>>1;if(heap[q][0]<=heap[k][0])break;[heap[q],heap[k]]=[heap[k],heap[q]];k=q}};
    const pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let k=0;for(;;){let q=k*2+1;if(q>=heap.length)break;if(q+1<heap.length&&heap[q+1][0]<heap[q][0])q++;if(heap[k][0]<=heap[q][0])break;[heap[q],heap[k]]=[heap[k],heap[q]];k=q}}return top[1]};
    g[start]=0;seen[start]=stamp;from[start]=-1;push(start,h(start));let found=false;
    while(heap.length&&limit--){const c=pop();if(c===goal){found=true;break}if(done[c]===stamp)continue;done[c]=stamp;const i=c%W,j=c/W|0;
      for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const x=i+di,y=j+dj;if(!inside(x,y))continue;const n=idx(x,y);if(fat[n]&&n!==goal)continue;
        if(di&&dj&&(fat[idx(i+di,j)]||fat[idx(i,j+dj)]))continue;const cost=g[c]+(di&&dj?1.414:1);
        if(seen[n]!==stamp||cost<g[n]){seen[n]=stamp;g[n]=cost;from[n]=c;push(n,cost+h(n))}}}
    if(!found)return [];
    const cells=[];for(let c=goal;c!==-1;c=from[c])cells.push({x:centre(c%W),z:centre(c/W|0)});cells.reverse();
    const out=[];let at=s,k=0;while(k<cells.length-1){let far=k+1;for(let q=Math.min(cells.length-1,k+60);q>k+1;q--)if(clear(at,cells[q])){far=q;break}out.push(at=cells[far]);k=far}
    return out}

  /* open floor sealed inside something (the hollow of a boulder) is not a place to stand */
  let pocket=null;
  function pockets(){pocket=new Int32Array(W*W);const q=new Int32Array(W*W),mark2=new Uint8Array(W*W);
    for(let s=0;s<W*W;s++){if(mark2[s]||solid[s])continue;let n=1;q[0]=s;mark2[s]=1;
      for(let k=0;k<n;k++){const c=q[k],i=c%W,j=c/W|0;for(const t of[i<W-1?c+1:-1,i?c-1:-1,j<W-1?c+W:-1,j?c-W:-1])if(t>=0&&!mark2[t]&&!solid[t]){mark2[t]=1;q[n++]=t}}
      for(let k=0;k<n;k++)pocket[q[k]]=n}}
  const stuck=(x,z)=>{if(!pocket)pockets();const i=toI(x),j=toI(z);return circleHits(x,z,.3)||inside(i,j)&&pocket[idx(i,j)]<900};
  /* where someone standing in stone should be instead, or null if they are fine */
  function settle(x,z){if(!stuck(x,z))return null;
    for(let d=.3;d<14;d+=.3){const n=Math.ceil(d*14);for(let k=0;k<n;k++){const a=k/n*Math.PI*2,px=x+Math.sin(a)*d,pz=z+Math.cos(a)*d;if(!stuck(px,pz)&&!circleHits(px,pz,.45))return {x:px,z:pz}}}
    return null}

  return{
    settle,
    build(roots,circles=[]){pocket=null;solid.fill(0);for(const r of roots){if(!r)continue;r.updateWorldMatrix(true,true);visit(r)}
      for(const c of circles){for(let j=toI(c.z-c.r);j<=toI(c.z+c.r);j++)for(let i=toI(c.x-c.r);i<=toI(c.x+c.r);i++)if(Math.hypot(centre(i)-c.x,centre(j)-c.z)<c.r)mark(i,j)}
      inflate()},
    /* keep a mover out of geometry; long steps are swept so nothing tunnels through a thin wall */
    move(p,r){const last=prev.get(p);
      if(last){const dx=p.x-last.x,dz=p.z-last.z,d=Math.hypot(dx,dz);
        if(d>.18&&d<5){const n=Math.ceil(d/.18),q={x:last.x,z:last.z};for(let k=0;k<n;k++){q.x+=dx/n;q.z+=dz/n;pushOut(q,r)}p.x=q.x;p.z=q.z}}
      pushOut(p,r);if(circleHits(p.x,p.z,r*.6)){const o=open(p.x,p.z,r);p.x=o.x;p.z=o.z}
      if(last){last.x=p.x;last.z=p.z}else prev.set(p,{x:p.x,z:p.z})},
    forget(p){prev.delete(p)},
    hits:circleHits,open,clear,path,
    /* the spot nearest to `to` that a walker starting at `from` can actually stand on */
    nearestReach(from,to){const s=open(from.x,from.z,.6),start=idx(toI(s.x),toI(s.z)),q=[start];stamp++;done[start]=stamp;let best=start,bd=1e9;
      for(let k=0;k<q.length;k++){const c=q[k],i=c%W,j=c/W|0,d=Math.hypot(centre(i)-to.x,centre(j)-to.z);if(d<bd){bd=d;best=c;if(d<.25)break}
        for(const [x,y] of[[i+1,j],[i-1,j],[i,j+1],[i,j-1]]){if(!inside(x,y))continue;const n=idx(x,y);if(!fat[n]&&done[n]!==stamp){done[n]=stamp;q.push(n)}}}
      return {x:centre(best%W),z:centre(best/W|0),off:bd}},
    /* is there a wall between two points (used so blows do not pass through stone) */
    sight(a,b){const d=Math.hypot(b.x-a.x,b.z-a.z),n=Math.ceil(d/(CELL*.5))||1;for(let k=1;k<n;k++){const x=a.x+(b.x-a.x)*k/n,z=a.z+(b.z-a.z)*k/n;if(isSolid(toI(x),toI(z)))return false}return true},
    free,
    /* next point to head for: straight there if the way is open, else the next corner of a route */
    steer(mem,p,t,dt){mem.navT=(mem.navT||0)-dt;if(clear(p,t)){mem.route=null;return t}
      if(!mem.route||mem.navT<=0){mem.route=this.path(p,t);mem.navT=.5+Math.random()*.2}
      const r=mem.route;while(r.length&&Math.hypot(r[0].x-p.x,r[0].z-p.z)<.4)r.shift();return r[0]||p},
    /* for tests: can a walker get from a to within `near` of b */
    reachable(a,b,near=2.2){const q=this.path(a,b,250000);if(!q.length)return false;const e=q[q.length-1];return Math.hypot(e.x-b.x,e.z-b.z)<near}
  };
}
