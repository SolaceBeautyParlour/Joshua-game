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

  /* kind: 'thunder' (Jericho's trumpets) or 'sun' (Joshua 10, when near defeat) */
  function ultimate(kind,done){
    const {P,hero}=G,origin=P.pos.clone(),face=P.face,isSun=kind==='sun';
    const foes=G.enemies.filter(e=>!e.dead&&e.h.g.position.distanceTo(origin)<22).sort((a,b)=>a.h.g.position.distanceTo(origin)-b.h.g.position.distanceTo(origin));
    const strikes=foes.length?(isSun?10:7):0,gap=isSun?.17:.23;
    const tRush=1.25,tLeap=tRush+strikes*gap+.15,tBoom=tLeap+1.05,tEnd=tBoom+2.1;
    let n=0,boom=false,total=0,side=1,from=origin.clone(),to=origin.clone(),leapt=false;
    const fwd=new V3(Math.sin(face),0,Math.cos(face));
    const damage=(e,d,knock,stun,k)=>{const before=e.hp;G.hurt(e,d,knock,stun,k);total+=Math.round(before-Math.max(0,e.hp))};
    const see=(pos,at,dist,height,angle)=>{
      /* stay out of walls: pull the camera in until the line is clear */
      let d=dist;while(d>1.6&&!G.clear(at.x,at.z,at.x+Math.sin(angle)*d,at.z+Math.cos(angle)*d))d-=.6;
      G.view(at.x+Math.sin(angle)*d,height,at.z+Math.cos(angle)*d,at.x,pos,at.z)};
    cinema(true,.55);title(isSun?'Sun, Stand Still':'Thunder of Jericho',isSun?'“Sun, stand thou still upon Gibeon.” — Joshua 10:12':'Seven trumpets. One shout. The wall comes down.',tRush+.35);
    ui.tintColor=isSun?'255,190,40':'255,120,40';ui.tintWant=isSun?1:.45;
    hero.mood='angry';hero.speaking=1.1;G.horn(isSun?4:3);
    return {t:0,run(dt){
      this.t+=dt;const t=this.t,p=hero.g.position;let act={name:'guard',t:0},air=false;
      G.tickFallen(dt,!isSun);
      if(isSun){props.visible=true;sun.visible=true;const k=smooth(t/1.2)*(1-smooth((t-tBoom-1)/1));
        sun.position.set(origin.x+fwd.x*30,13,origin.z+fwd.z*30);sun.scale.setScalar(2+k*24+Math.sin(t*9)*.6)}else sun.visible=false;
      if(t<tRush){
        /* cut-in: close on the face, drifting in */
        const k=t/tRush,a=face+.5-k*.75,d=1.55-k*.45;
        G.view(p.x+Math.sin(a)*d,1.6+k*.05,p.z+Math.cos(a)*d,p.x+Math.sin(a+1.57)*.12,1.47,p.z+Math.cos(a+1.57)*.12);
        if(R()<.6)G.particle(p.x+(R()-.5)*1.4,R()*.6,p.z+(R()-.5)*1.4,isSun?0xffe070:0xff8a20,.2,0,2+R()*3,0,.5,-1);
        act=t<.6?{name:'guard',t:0}:{name:'raise',t:0};
      }else if(t<tLeap&&strikes){
        ui.linesWant=.8;
        const i=Math.min(strikes-1,Math.floor((t-tRush)/gap)),local=((t-tRush)-i*gap)/gap;
        if(i>=n){n=i+1;let e=null;for(let j=0;j<foes.length;j++){const c=foes[(i+j)%foes.length];if(!c.dead){e=c;break}}
          if(e){const q=e.h.g.position;from.copy(p).setY(0);side=-side;const a=Math.atan2(q.x-from.x,q.z-from.z)+side*(.5+R()*.8);
            to.set(q.x+Math.sin(a)*1.4,0,q.z+Math.cos(a)*1.4);G.open(to);P.face=Math.atan2(q.x-to.x,q.z-to.z);
            slash(q.x,1.2+R()*.5,q.z,isSun?0xffe27a:0xffffff,5);
            for(let s=1;s<7;s++)flare(from.x+(to.x-from.x)*s/7,1.1,from.z+(to.z-from.z)*s/7,.8,isSun?0xffd040:0xff7020,.16+s*.02);
            G.burst(q.x,1.2,q.z,0xffc050,14,8);G.noise(.12,3200,.3);G.tone(260+n*55,.12,'sawtooth',.09);
            damage(e,isSun?14:11,.6,1.2);G.shake(.18)}}
        const k=smooth(local*1.7);p.set(from.x+(to.x-from.x)*k,0,from.z+(to.z-from.z)*k);P.pos.copy(p);hero.g.rotation.y=P.face;
        const look=V.copy(p);see(1.15,look,3.4+(i%3)*.7,[1.3,2.6,.65][i%3],P.face+side*(1.5+(i%2)*.7));
        act={name:'light',idx:i%4,t:.25+local*.6};
      }else if(t<tBoom){
        /* leap: seen from below */
        if(!leapt){leapt=true;from.copy(p).setY(0);P.face=face}
        const k=(t-tLeap)/(tBoom-tLeap),back=smooth(k*2);
        p.set(from.x+(origin.x-from.x)*back,Math.sin(k*Math.PI*.85)*4.2,from.z+(origin.z-from.z)*back);P.pos.set(p.x,0,p.z);hero.g.rotation.y=face;
        ui.linesWant=.35;const a=face+1.1-k*1.6;see(p.y+1.1,V.set(p.x,0,p.z),4.6,.45+k*.8,a);
        for(let i=0;i<3;i++){const q=R()*TAU,r=2.4*(1-k)+.4;G.particle(p.x+Math.sin(q)*r,p.y+1+(R()-.5),p.z+Math.cos(q)*r,isSun?0xffe070:0xff9020,.22,-Math.sin(q)*r*3,0,-Math.cos(q)*r*3,.3,0)}
        flare(p.x,p.y+2.6,p.z,.35+k*.55,isSun?0xfff0a0:0xffa040,.07);
        act={name:'raise',t:0};air=true;
      }else{
        if(!boom){boom=true;ui.linesWant=0;ui.tintWant=.2;p.set(origin.x,0,origin.z);P.pos.copy(origin);
          G.flash(1);G.shake(1.1);G.noise(2.4,360,1);G.tone(52,1.8,'sine',.5,-30);
          for(const s of[7,12,17,23])G.ring(p.x,p.z,isSun?0xfff0a0:0xffd48a,s,.4+s*.035);
          G.burst(p.x,.4,p.z,0xd8c49a,70,14,2.4);G.burst(p.x,.8,p.z,0xffc040,60,18,1.6);G.impact(p.x,2,p.z,260);
          props.visible=true;
          rocks.forEach((m,i)=>{const a=i/rocks.length*TAU+R()*.3,r=1.5+R()*5;m.position.set(p.x+Math.sin(a)*r,.3,p.z+Math.cos(a)*r);m.scale.setScalar(.3+R()*.9);
            m.userData.v.set(Math.sin(a)*(3+R()*6),5+R()*10,Math.cos(a)*(3+R()*6));m.userData.spin.set(R()*8,R()*8,R()*8)});
          for(const e of[...G.enemies])if(!e.dead&&e.h.g.position.distanceTo(origin)<20){const q=e.h.g.position;slash(q.x,1.3,q.z,0xffffff,6);
            damage(e,isSun?(e.boss?250:230):(e.boss?170:200),9,1.5,'launch');G.stagger(e,2)}
        }
        const k=t-tBoom;
        if(k>.55&&total>=60&&!this.shown){this.shown=true;title(total+' damage','',1.3);ui.barsWant=1}
        see(1.4,V.copy(origin),10-smooth(k/2)*3,4.6-k*1.2,face+2.5+k*.35);
        act=k<.55?{name:'light',idx:4,t:.65}:{name:'raise',t:0};
      }
      const b=boom?t-tBoom:9;beam.visible=core.visible=b<1.2;
      if(beam.visible){const w=.5+smooth(b*4)*1.6*(1-smooth((b-.5)*1.6)),h=26;beamMat.opacity=.55*(1-smooth((b-.45)*1.4));
        for(const m of[beam,core]){m.position.set(origin.x,h/2,origin.z);m.scale.set(w,h,w);m.rotation.y=t*3}}
      for(const m of rocks){m.visible=boom&&b<1.8;if(!m.visible)continue;const v=m.userData.v,s=m.userData.spin;v.y-=18*dt;m.position.addScaledVector(v,dt);if(m.position.y<.2){m.position.y=.2;v.y*=-.3;v.x*=.6;v.z*=.6}m.rotation.x+=s.x*dt;m.rotation.y+=s.y*dt}
      G.animate(hero,dt,0,act,air,G.time());
      if(t>tEnd){cinema(false);ui.tintWant=0;props.visible=false;hero.mood=null;p.set(origin.x,0,origin.z);P.pos.copy(origin);P.face=face;done(total)}
    }};
  }
  const V=new V3();
  return {hit,slash,flare,title,cinema,update,before:before_,after,clear,ultimate,ui};
}
