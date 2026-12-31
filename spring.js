/* Water from the rock: a sheet of water pouring out of the cleft, spray, splashes and a filling pool. */
import * as THREE from 'three';
const R=Math.random;
export function createSpring(parent,outlet,pool){
  const group=new THREE.Group();parent.add(group);
  const land=new THREE.Vector3(outlet.x,.1,outlet.z+1.25);
  const at=(u,v)=>v.set(outlet.x,outlet.y+(land.y-outlet.y)*u*u,outlet.z+(land.z-outlet.z)*u);
  const uni={uTime:{value:0},uFlow:{value:0}};
  const sheet=(width,shift,alpha)=>{const N=24,M=6,pos=[],uv=[],idx=[],v=new THREE.Vector3();
    for(let i=0;i<=N;i++){const u=i/N;at(u,v);const w=width*(.55+u*.75);
      for(let j=0;j<=M;j++){const s=j/M-.5;pos.push(v.x+s*w,v.y+(.25-s*s)*.06,v.z+shift+(.25-s*s)*.22);uv.push(j/M,u)}}
    for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=i*(M+1)+j,b=a+M+1;idx.push(a,b,a+1,a+1,b,b+1)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);
    const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{...uni,uAlpha:{value:alpha}},
      vertexShader:`varying vec2 vUv;uniform float uTime;void main(){vUv=uv;vec3 p=position;p.x+=sin(uv.y*11.-uTime*9.+uv.x*7.)*.035*uv.y;p.z+=sin(uv.y*17.-uTime*13.+uv.x*13.)*.03*uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader:`varying vec2 vUv;uniform float uTime,uFlow,uAlpha;
        float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
        float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        void main(){if(vUv.y>uFlow*1.6)discard;
          float streak=n(vec2(vUv.x*14.,vUv.y*5.-uTime*7.))*.65+n(vec2(vUv.x*31.,vUv.y*13.-uTime*12.))*.35;
          float edge=smoothstep(0.,.22,vUv.x)*smoothstep(1.,.78,vUv.x);
          vec3 c=mix(vec3(.16,.34,.42),vec3(.85,.95,1.),smoothstep(.45,.85,streak)+vUv.y*.18);
          gl_FragColor=vec4(c,edge*uAlpha*(.45+streak*.6)*min(1.,uFlow*3.));}`});
    const mesh=new THREE.Mesh(g,m);mesh.userData.noCollide=true;mesh.frustumCulled=false;group.add(mesh)};
  sheet(.62,0,.85);sheet(.38,.07,.6);
  /* droplets: thrown off the lip, and splashing up where the water lands */
  const N=260,pos=new Float32Array(N*3),vel=new Float32Array(N*3),life=new Float32Array(N);
  const dg=new THREE.BufferGeometry();dg.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const drops=new THREE.Points(dg,new THREE.PointsMaterial({color:0xcfeaf5,size:.055,transparent:true,opacity:.85,depthWrite:false}));
  drops.userData.noCollide=true;drops.frustumCulled=false;group.add(drops);
  for(let i=0;i<N;i++)pos[i*3+1]=-9;
  let flow=0,time=0;
  function spawn(i){const k=i*3,fall=i%3===0;
    if(fall){pos[k]=outlet.x+(R()-.5)*.3;pos[k+1]=outlet.y;pos[k+2]=outlet.z+.1;vel[k]=(R()-.5)*.5;vel[k+1]=R()*.6;vel[k+2]=1+R()*.9;life[i]=.55}
    else{pos[k]=land.x+(R()-.5)*.7;pos[k+1]=land.y;pos[k+2]=land.z+(R()-.5)*.35;vel[k]=(R()-.5)*1.8;vel[k+1]=.8+R()*1.8;vel[k+2]=(R()-.3)*1.5;life[i]=.25+R()*.35}}
  const full=pool?pool.scale.clone():null;let fill=0;
  return{
    land,
    update(dt,on){
      flow=on?Math.min(1,flow+dt*.8):0;fill=on&&flow>.6?Math.min(1,fill+dt*.16):on?fill:0;
      group.visible=on;time+=dt;uni.uTime.value=time;uni.uFlow.value=flow;
      if(pool){const k=.12+.88*(1-(1-fill)**2);pool.scale.set(full.x*k,full.y*k,full.z)}
      if(!on)return;
      for(let i=0;i<N;i++){const k=i*3;life[i]-=dt;
        if(life[i]<=0){if(R()<flow*.5&&(i%3===0||flow>.6))spawn(i);else{pos[k+1]=-9;continue}}
        vel[k+1]-=9*dt;pos[k]+=vel[k]*dt;pos[k+1]+=vel[k+1]*dt;pos[k+2]+=vel[k+2]*dt;if(pos[k+1]<.03)life[i]=0}
      dg.attributes.position.needsUpdate=true},
    /* already running when a later part of the chapter begins */
    settle(){flow=1;fill=1}};
}
