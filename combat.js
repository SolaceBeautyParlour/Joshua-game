/* Combat presentation: impact art, camera kick, speed lines, title cut-ins and the two cinematic ultimates. */
import * as THREE from 'three';
const V3=THREE.Vector3,R=Math.random,TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};

function art(n,draw){const c=document.createElement('canvas');c.width=c.height=n;draw(c.getContext('2d'),n);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
/* jagged anime impact star */
const starTex=art(256,(x,n)=>{const m=n/2;x.translate(m,m);
  const spikes=(r0,r1,k,fill)=>{x.beginPath();for(let i=0;i<k*2;i++){const a=i/(k*2)*TAU,r=i&1?r0:r1*(.55+((i*7919)%13)/28);x.lineTo(Math.cos(a)*r,Math.sin(a)*r)}x.closePath();x.fillStyle=fill;x.fill()};
  spikes(m*.2,m,11,'#ffb12a');spikes(m*.15,m*.66,9,'#ffe98a');spikes(m*.1,m*.38,7,'#ffffff')});
/* a thin, bright slash */
const slashTex=art(256,(x,n)=>{const g=x.createLinearGradient(0,0,n,0);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.5,'#fff');g.addColorStop(1,'rgba(255,255,255,0)');
  x.fillStyle=g;x.beginPath();x.moveTo(0,n/2);x.quadraticCurveTo(n/2,n/2-13,n,n/2);x.quadraticCurveTo(n/2,n/2+13,0,n/2);x.fill()});
const glowTex=art(128,(x,n)=>{const g=x.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);g.addColorStop(0,'#fff');g.addColorStop(.3,'rgba(255,240,190,.9)');g.addColorStop(1,'rgba(255,170,40,0)');x.fillStyle=g;x.fillRect(0,0,n,n)});
const beamTex=art(64,(x,n)=>{const g=x.createLinearGradient(0,0,0,n);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.55,'rgba(255,230,160,.75)');g.addColorStop(1,'#fff');x.fillStyle=g;x.fillRect(0,0,n,n)});

export function createCombat(G){
  const {scene,cam}=G;
  /* ---------- screen overlay: bars, speed lines and title cut-ins ---------- */
  const cv=document.createElement('canvas');cv.id='fxo';cv.style.cssText='position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none';
  const before=document.getElementById('dmg');before.parentNode.insertBefore(cv,before);const cx=cv.getContext('2d');
  const ui={lines:0,linesWant:0,bars:0,barsWant:0,title:null,tint:0,tintWant:0,tintColor:'255,190,60',dirty:false,clock:0};
  function title(text,sub='',dur=2){ui.title={text,sub,t:0,dur}}
  function cinema(on,lines=0){ui.barsWant=on?1:0;ui.linesWant=on?lines:0}
  function paint(dt){
    const k=Math.min(1,dt*9);ui.bars+=(ui.barsWant-ui.bars)*k;ui.lines+=(ui.linesWant-ui.lines)*k;ui.tint+=(ui.tintWant-ui.tint)*k;ui.clock+=dt;
    if(ui.title&&(ui.title.t+=dt)>ui.title.dur)ui.title=null;
    const on=ui.bars>.01||ui.lines>.01||ui.title||ui.tint>.01;
    if(!on){if(ui.dirty){cx.clearRect(0,0,cv.width,cv.height);ui.dirty=false}return}
    const w=Math.max(1,Math.round(innerWidth)),h=Math.max(1,Math.round(innerHeight));if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
    cx.clearRect(0,0,w,h);ui.dirty=true;
    if(ui.tint>.01){cx.fillStyle=`rgba(${ui.tintColor},${ui.tint*.22})`;cx.fillRect(0,0,w,h)}
    if(ui.lines>.01){cx.save();cx.translate(w/2,h*.48);const rad=Math.hypot(w,h)/2,tick=Math.floor(ui.clock*24);
      for(let i=0;i<70;i++){const n=Math.sin((i+1)*127.1+tick*311.7)*43758.5453,r=n-Math.floor(n),a=i/70*TAU+r*.09,in_=rad*(.5+r*.32),wd=.004+r*.012;
        cx.fillStyle=`rgba(255,${240+r*15|0},${210+r*45|0},${ui.lines*(.25+r*.5)})`;cx.beginPath();
        cx.moveTo(Math.cos(a)*in_,Math.sin(a)*in_);cx.lineTo(Math.cos(a-wd)*rad*1.2,Math.sin(a-wd)*rad*1.2);cx.lineTo(Math.cos(a+wd)*rad*1.2,Math.sin(a+wd)*rad*1.2);cx.fill()}
      cx.restore()}
    const bar=h*.11*ui.bars;if(bar>.5){cx.fillStyle='#000';cx.fillRect(0,0,w,bar);cx.fillRect(0,h-bar,w,bar)}
    const T=ui.title;if(T){const slide=1-smooth(T.t*5),fade=smooth((T.dur-T.t)*4),size=Math.min(w*.062,h*.11),y=h*.74;
      cx.save();cx.globalAlpha=fade;cx.translate(-slide*w,0);
      const g=cx.createLinearGradient(0,0,w,0);g.addColorStop(0,'rgba(90,12,8,.92)');g.addColorStop(.6,'rgba(30,8,6,.82)');g.addColorStop(1,'rgba(30,8,6,0)');
      cx.fillStyle=g;cx.beginPath();cx.moveTo(0,y-size*.95);cx.lineTo(w*.92,y-size*1.25);cx.lineTo(w*.8,y+size*.85);cx.lineTo(0,y+size*.8);cx.fill();
      cx.fillStyle='#d9a94a';cx.fillRect(0,y+size*.8,w*.72,3);
      cx.textBaseline='middle';cx.font=`italic 900 ${size}px Georgia,serif`;cx.lineWidth=size*.14;cx.strokeStyle='#1a0604';cx.fillStyle='#ffe7a8';
      cx.strokeText(T.text,w*.05,y-size*.12,w*.9);cx.fillText(T.text,w*.05,y-size*.12,w*.9);
      if(T.sub){cx.font=`italic ${size*.34}px Georgia,serif`;cx.fillStyle='#f4dfc0';cx.fillText(T.sub,w*.055,y+size*.5,w*.88)}
      cx.restore()}
  }

  /* ---------- impact sprites ---------- */
  const live=[],pool=[];
  function sprite(tex,color,x,y,z,w,h,rot,life,grow=0){
    if(live.length>40)return;
    const s=pool.pop()||new THREE.Sprite(new THREE.SpriteMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
    s.material.map=tex;s.material.color.set(color);s.material.rotation=rot;s.material.opacity=1;s.material.depthTest=false;s.renderOrder=8;
    s.position.set(x,y,z);s.scale.set(w,h,1);scene.add(s);live.push({s,w,h,t:0,life,grow})}
  const kick=new V3();let punch=0;
  function hit(x,y,z,dmg,dx,dz){
    const big=dmg>=34,size=clamp(.7+dmg*.022,.7,2.4);
    sprite(starTex,0xffffff,x,y,z,size,size,R()*TAU,big?.16:.11,.6);
    sprite(slashTex,big?0xffd070:0xfff4d0,x,y,z,size*2.6,size*1.1,(R()-.5)*2.2,.14,.3);
    const l=Math.hypot(dx,dz)||1,m=clamp(dmg*.0035,.04,.22);kick.set(dx/l*m,-m*.35,dz/l*m);punch=Math.max(punch,big?3.2:1.2);
  }
  function slash(x,y,z,color=0xfff0c0,len=4){sprite(slashTex,color,x,y,z,len,len*.34,(R()-.5)*2.6,.22,.4)}
  function flare(x,y,z,size=3,color=0xffd070,life=.3){sprite(glowTex,color,x,y,z,size,size,0,life,1)}
  function update(dt){
    for(let i=live.length-1;i>=0;i--){const p=live[i];p.t+=dt;const k=p.t/p.life;
      p.s.scale.set(p.w*(1+p.grow*k),p.h*(1+p.grow*k*.4),1);p.s.material.opacity=1-k*k;
      if(k>=1){scene.remove(p.s);pool.push(p.s);live.splice(i,1)}}
    kick.multiplyScalar(Math.exp(-dt*14));punch*=Math.exp(-dt*10);paint(dt);
  }
  /* the kick is applied only while the frame is drawn, so it never drifts the follow camera */
  const held=new V3();let fov=0;
  function before_(){held.copy(cam.position);cam.position.add(kick);fov=cam.fov;if(punch>.05){cam.fov-=punch;cam.updateProjectionMatrix()}}
  function after(){cam.position.copy(held);if(cam.fov!==fov){cam.fov=fov;cam.updateProjectionMatrix()}}
  function clear(){ui.title=null;ui.barsWant=ui.linesWant=ui.tintWant=0;ui.bars=ui.lines=ui.tint=0;kick.set(0,0,0);punch=0;
    for(const p of live){scene.remove(p.s);pool.push(p.s)}live.length=0;props.visible=false;ui.dirty=true}

  /* ---------- ultimates ---------- */
  const props=new THREE.Group();props.visible=false;scene.add(props);
  const add=(o)=>{props.add(o);return o};
  const beamMat=new THREE.MeshBasicMaterial({map:beamTex,color:0xffe0a0,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
  const beam=add(new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,24,1,true),beamMat)),core=add(new THREE.Mesh(new THREE.CylinderGeometry(.45,.45,1,16,1,true),beamMat));
  const sun=add(new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:0xffe8a0,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false})));
  const stone=new THREE.DodecahedronGeometry(.55),stoneMat=new THREE.MeshToonMaterial({color:0xa98a66});
  const rocks=Array.from({length:26},()=>{const m=add(new THREE.Mesh(stone,stoneMat));m.userData={v:new V3(),spin:new V3()};m.castShadow=true;return m});

  /* The seven trumpets: a ring of rams' horns, and the wall that rises and comes down */
  const hornMat=new THREE.MeshStandardMaterial({color:0xe2bc6a,emissive:0x7a4a10,roughness:.4,metalness:.3});
  const pillarMat=new THREE.MeshBasicMaterial({map:beamTex,color:0xffd890,transparent:true,opacity:.35,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
  const horns=Array.from({length:7},()=>{const g=add(new THREE.Group());
    const curve=new THREE.CatmullRomCurve3([[0,0,0],[0,.02,.28],[0,.12,.52],[0,.34,.66],[0,.52,.64]].map(v=>new V3(...v)));
    const tube=new THREE.TubeGeometry(curve,24,1,10,false),pos=tube.attributes.position,c=new V3(),v=new V3();
    for(let i=0;i<=24;i++){curve.getPointAt(i/24,c);const r=.03+.11*Math.pow(i/24,2);for(let j=0;j<=10;j++){const k=i*11+j;v.fromBufferAttribute(pos,k).sub(c).multiplyScalar(r).add(c);pos.setXYZ(k,v.x,v.y,v.z)}}
    g.add(new THREE.Mesh(tube,hornMat));
    const light=new THREE.Mesh(new THREE.CylinderGeometry(.05,.09,9,10,1,true),pillarMat);light.position.y=3.5;g.add(light);return g});
  const blockGeo=new THREE.BoxGeometry(1,1,1),blockMat=new THREE.MeshStandardMaterial({color:0xb39670,roughness:.9});
  const blocks=Array.from({length:72},()=>{const m=add(new THREE.Mesh(blockGeo,blockMat));m.userData={v:new V3(),a:0,row:0,spin:0};m.castShadow=true;return m});
  /* the great stones from heaven (Joshua 10:11) */
  const hailMat=new THREE.MeshBasicMaterial({color:0xfff6d8,fog:false});
  const hail=Array.from({length:24},()=>{const m=add(new THREE.Mesh(stone,hailMat));m.userData={t:9,at:new V3(),e:null,hit:true,d:0};return m});
  const hideProps=()=>{for(const o of props.children)o.visible=false};

  /* kind: 'thunder' (Jericho: sound and falling walls, all at once) or 'sun' (Joshua 10: time stands still) */
  function ultimate(kind,done){
    const {P,hero}=G,origin=P.pos.clone(),face=P.face,isSun=kind==='sun';
    const foes=G.enemies.filter(e=>!e.dead&&e.h.g.position.distanceTo(origin)<22).sort((a,b)=>a.h.g.position.distanceTo(origin)-b.h.g.position.distanceTo(origin));
    const fwd=new V3(Math.sin(face),0,Math.cos(face));
    let total=0,n=0,boom=false,shown=false;
    const damage=(e,d,knock,stun,k)=>{const before=e.hp;G.hurt(e,d,knock,stun,k);total+=Math.round(before-Math.max(0,e.hp))};
    const see=(pos,at,dist,height,angle)=>{
      /* stay out of walls: pull the camera in until the line is clear */
      let d=dist;while(d>1.6&&!G.clear(at.x,at.z,at.x+Math.sin(angle)*d,at.z+Math.cos(angle)*d))d-=.6;
      G.view(at.x+Math.sin(angle)*d,height,at.z+Math.cos(angle)*d,at.x,pos,at.z)};
    const total_=()=>{if(!shown&&total>0){shown=true;title(total+' damage',isSun?'Time stands still. Strike!':'',1.4);ui.barsWant=1}};
    cinema(true,isSun?0:.4);title(isSun?'Sun, Stand Still':'Thunder of Jericho',isSun?'“Sun, stand thou still upon Gibeon.” — Joshua 10:12':'Seven trumpets. One shout. The wall comes down.',1.5);
    ui.tintColor=isSun?'255,196,60':'150,170,255';ui.tintWant=isSun?1:.35;
    hero.mood=isSun?null:'angry';hero.speaking=1.1;
    props.visible=true;hideProps();
    for(const m of hail){m.userData.t=9;m.userData.hit=true}
    const finish=()=>{cinema(false);ui.tintWant=0;props.visible=false;hero.mood=null;hero.g.position.set(origin.x,0,origin.z);P.pos.copy(origin);P.face=face;done(total)};

    /* ---------- the seven trumpets ---------- */
    const tFirst=.9,gap=.34,tShout=tFirst+7*gap+.35,tFall=tShout+.75,tThunderEnd=tFall+1.9;
    const thunder=(t,dt)=>{
      let act={name:'guard',t:0};
      horns.forEach((g,i)=>{const a=face+Math.PI+(i+.5)/7*TAU,at=tFirst+i*gap,k=smooth((t-at+.2)*5)*(1-smooth((t-tShout-.5)*2));
        g.visible=k>0;g.position.set(origin.x+Math.sin(a)*3.4,1.5+Math.sin(t*3+i)*.06,origin.z+Math.cos(a)*3.4);g.rotation.y=a;g.scale.setScalar(k*1.7)});
      if(t<tFirst){
        /* low behind him as he plants his feet */
        const k=t/tFirst;see(1.3,origin,2.6+k,.5,face+Math.PI+.5-k*.4);
      }else if(t<tShout){
        const i=Math.min(6,Math.floor((t-tFirst)/gap));
        if(i>=n){n=i+1;const r=3+i*2.1;G.horn(1);G.tone(196+i*22,.45,'sawtooth',.14,30);G.shake(.14+i*.04);
          G.ring(origin.x,origin.z,0xffe6b0,r,.45);G.burst(origin.x,.2,origin.z,0xd8c49a,10+i*3,4+i*1.6);
          title(['One','Two','Three','Four','Five','Six','Seven'][i],'',gap+.1);
          for(const e of foes)if(!e.dead&&e.h.g.position.distanceTo(origin)<r+1){const q=e.h.g.position;flare(q.x,1.2,q.z,1.6,0xffe6b0,.22);damage(e,9,1.4,.7)}}
        /* the view climbs and widens with every blast */
        const k=(t-tFirst)/(tShout-tFirst);see(1,origin,6+k*5,1.6+k*6,face+Math.PI-k*1.7);
        act={name:'raise',t:1};
      }else if(t<tFall){
        /* the shout: close on the face while the wall heaves up round the field */
        if(n===7){n=8;hero.speaking=1.4;title('SHOUT!','“Shout; for the Lord hath given you the city.” — Joshua 6:16',1.5);G.noise(1.2,900,.8);G.horn(4);ui.linesWant=.9;
          blocks.forEach((m,i)=>{const a=(i%24+(i/24|0)*.5)/24*TAU,row=i/24|0;Object.assign(m.userData,{a,row,spin:(R()-.5)*3});m.userData.v.set(0,0,0);m.scale.set(2.5,1.05,.8);m.rotation.set(0,a,0)})}
        const k=(t-tShout)/(tFall-tShout),up=smooth(k*1.25);
        for(const m of blocks){const {a,row}=m.userData;m.visible=true;m.position.set(origin.x+Math.sin(a)*10,-3+up*(3.52+row*1.08),origin.z+Math.cos(a)*10)}
        if(R()<.9)G.particle(origin.x+(R()-.5)*18,.2,origin.z+(R()-.5)*18,0xd8c49a,.5,0,1+R()*3,0,.6,2);
        const a=face+.35-k*.5;G.view(origin.x+Math.sin(a)*(1.9-k*.4),1.5,origin.z+Math.cos(a)*(1.9-k*.4),origin.x,1.55,origin.z);
        act={name:'raise',t:1};
      }else{
        if(!boom){boom=true;ui.linesWant=0;ui.tintWant=.15;G.flash(1);G.shake(1.4);G.noise(3,300,1);G.tone(48,2.2,'sine',.55,-26);
          for(const s of[7,11,15,20])G.ring(origin.x,origin.z,0xffd48a,s,.4+s*.035);
          G.burst(origin.x,.4,origin.z,0xd8c49a,80,14,2.4);G.impact(origin.x,2,origin.z,260);
          for(const m of blocks){const {a,row}=m.userData,f=3+row*2.4+R()*3;m.userData.v.set(Math.sin(a)*f,1+row*2+R()*3,Math.cos(a)*f)}
          for(const e of[...G.enemies])if(!e.dead&&e.h.g.position.distanceTo(origin)<20){const q=e.h.g.position;slash(q.x,1.3,q.z,0xcfe0ff,6);damage(e,e.boss?170:200,9,1.5,'launch');G.stagger(e,2)}}
        const k=t-tFall;
        for(const m of blocks){const v=m.userData.v;v.y-=16*dt;m.position.addScaledVector(v,dt);m.rotation.x+=m.userData.spin*dt;m.rotation.z+=m.userData.spin*.6*dt;
          if(m.position.y<.35){m.position.y=.35;v.y*=-.25;v.x*=.75;v.z*=.75;m.userData.spin*=.7}m.visible=k<1.7}
        if(k>.5)total_();
        see(1.6,origin,13-smooth(k/2)*3,6.5-k*1.6,face+Math.PI*.72+k*.25);
        act=k<.5?{name:'light',idx:4,t:.65}:{name:'raise',t:1};
      }
      G.tickFallen(dt,true);
      G.animate(hero,dt,0,act,false,G.time());
      if(t>tThunderEnd)finish();
    };

    /* ---------- the sun stands still ---------- */
    const tSky=1.6,drops=Math.min(hail.length,foes.length?foes.length*2:6),step=.14,tLast=tSky+drops*step+.75,tSunEnd=tLast+1.5;
    const still=(t,dt)=>{
      const rise=smooth(t/tSky);
      sun.visible=true;sun.position.set(origin.x+fwd.x*30,6+rise*12,origin.z+fwd.z*30);sun.scale.setScalar(3+rise*22*(1-smooth((t-tSunEnd+.6)/.6))+Math.sin(t*2)*.4);
      /* motes hang motionless in the air: nothing moves but him */
      if(t<tSky&&R()<.8){const a=R()*TAU,r=1+R()*7;G.particle(origin.x+Math.sin(a)*r,.3+R()*3,origin.z+Math.cos(a)*r,0xffe9a0,.09,0,0,0,tSunEnd-t,0)}
      if(t<tSky){
        /* from behind and below: the man, the raised sword, the sun */
        const k=t/tSky,a=face+Math.PI+.42-k*.25;G.view(origin.x+Math.sin(a)*(3.2-k*.5),.55,origin.z+Math.cos(a)*(3.2-k*.5),origin.x+fwd.x*8,2.6+k*2,origin.z+fwd.z*8);
      }else{
        const i=Math.floor((t-tSky)/step);
        while(n<=i&&n<drops){const m=hail[n],e=foes.length?foes[n%foes.length]:null;
          const at=e?e.h.g.position.clone():new V3(origin.x+Math.sin(n*2.4)*4,0,origin.z+Math.cos(n*2.4)*4);
          Object.assign(m.userData,{t:0,hit:false,e,d:e&&n>=foes.length?(e.boss?95:85):35});m.userData.at.copy(at).setY(0);m.scale.setScalar(.7+R()*.5);n++}
        const wide=(t-tSky)/(tSunEnd-tSky);see(1.6,origin,11+wide*3,3+wide*3,face+Math.PI+1.35-wide*.9);
      }
      G.tickFallen(dt,false);
      for(const m of hail){const u=m.userData;if(u.t>8)continue;u.t+=dt;const k=Math.min(1,u.t/.55);m.visible=k<1;
        m.position.set(u.at.x+(1-k)*3,.4+(1-k*k)*18,u.at.z+(1-k)*3);m.rotation.x+=dt*9;
        if(m.visible&&R()<.7)G.particle(m.position.x,m.position.y+.4,m.position.z,0xffd060,.35,0,1,0,.25,0);
        if(k>=1&&!u.hit){u.hit=true;u.t=9;G.ring(u.at.x,u.at.z,0xfff0a0,2.6,.35);G.burst(u.at.x,.4,u.at.z,0xe8d8a8,18,7,1.1);flare(u.at.x,1,u.at.z,2.6,0xfff0a0,.2);G.noise(.25,700,.5);G.shake(.22);
          if(u.e&&!u.e.dead){damage(u.e,u.d,.2,.6);G.stagger(u.e,2)}}}
      if(t>tLast)total_();
      G.animate(hero,dt,0,t<tLast?{name:'raise',t:1}:{name:'guard',t:0},false,G.time());
      if(t>tSunEnd){finish();G.freeze(8)}
    };

    G.horn(isSun?2:3);
    if(isSun)G.tone(220,2.6,'triangle',.18,220);
    return {t:0,run(dt){this.t+=dt;(isSun?still:thunder)(this.t,dt)}};
  }
  const V=new V3();
  return {hit,slash,flare,title,cinema,update,before:before_,after,clear,ultimate,ui};
}
