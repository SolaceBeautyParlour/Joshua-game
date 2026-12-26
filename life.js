/* Living NPCs, solid scenery, talk, gossip, lore. Story lines are original fiction. */
const R=Math.random, pick=a=>a[(R()*a.length)|0], TURN=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const TIME=[['Morning bread is warm.','Up before the trumpets, again.'],['This sun is fierce.','Water first, then work.'],['Fires are being lit.','My feet ache from today.'],['Keep your voice low. Children sleep.','The watch changes soon.']];
const EARLY=['Is the land truly ahead of us?','My mother spoke of this promise.'], LATE=['We have seen too much to turn back.','Who would have believed we would come this far?'];
const ARGUE=[['That was my water jar!','Then carry it yourself.'],['We march at dawn!','So you said yesterday.'],['Did you hear?','I heard. I danced!']];
const LORE=[['A broken brick','A scratched tally. Someone counted the years in Egypt and stopped at hope.'],['An old sandal','A flashback: Moses’ voice. “Be strong. You will not walk alone.”'],['A child’s toy','Mother told me we would have a house with a door that stays.']];
export function createLife(api){
  const mem=JSON.parse(localStorageGet()||'{}');mem.trust??=0;mem.lore??=[];
  function localStorageGet(){try{return localStorage.getItem('joshua.life')}catch{return null}}
  const keep=()=>{try{localStorage.setItem('joshua.life',JSON.stringify(mem))}catch{}};
  const brains=new WeakMap();let clock=0,event=12,news=null,newsT=0,stageKey='',near=null,solids=[],scan=0,stones=[];
  const el=(css,tag='div')=>{const d=document.createElement(tag);d.style.cssText='position:fixed;left:50%;transform:translateX(-50%);z-index:3;font:600 14px/1.35 Georgia,serif;color:#ffe9bd;background:#1a1008e6;border:1px solid #c99a45;border-radius:10px;padding:7px 12px;max-width:80vw;text-align:center;display:none;'+css;document.body.appendChild(d);return d};
  const bubble=el('top:22%;pointer-events:none'),talkB=el('bottom:96px;pointer-events:auto','button');let bubT=0;
  const say=(t,s=3.5)=>{bubble.textContent=t;bubble.style.display='block';bubT=s};
  const blocked=(x,z,r=.45)=>solids.concat(api.obstacles()).some(o=>Math.hypot(x-o.x,z-o.z)<o.r+r);
  function push(p,r){for(const o of solids){const dx=p.x-o.x,dz=p.z-o.z,d=Math.hypot(dx,dz)||.001;if(d<o.r+r){p.x=o.x+(dx||.001)/d*(o.r+r);p.z=o.z+dz/d*(o.r+r)}}}
  const line=()=>mem.quest&&R()<.4?(mem.quest==='kept'?'Adah tells her children about the keepsakes.':'I stopped at the stones Adah added to.'):news&&R()<.5?news:pick([...TIME[(clock/90|0)%4],...(api.chapter()<6?EARLY:LATE),mem.trust>1?'Joshua listens to people like us.':mem.trust<-1?'He has little time for us, they say.':'There goes Joshua.']);
  function talk(){if(!near)return;const h=near;
    if(h.npcName==='Adah'&&!mem.quest){const n=mem.lore.length;
      if(n<3){mem.asked=true;keep();return api.menu(`<h2>Adah</h2><p>My family left three keepsakes on the road: a brick, a sandal and a toy. Look for the golden lights. You have found ${n} of 3.</p>`,[['“I will look for them.”',api.close]])}
      return api.menu('<h2>Adah</h2><p>You carried them back. My mother’s hope came home with us. What should I do with them?</p>',[
        ['“Keep them for your children.”',()=>{mem.quest='kept';mem.trust=3;keep();api.close();remember('Adah holds the toy a long while. “They will know where they came from.”')}],
        ['“Set them in the memorial.”',()=>{mem.quest='memorial';mem.trust=3;keep();api.close();remember('She lays them among the stones. Others come to stand beside her.')}]])}
    const end=(d,reply)=>{mem.trust=Math.max(-3,Math.min(3,mem.trust+d));keep();api.close();h.g.rotation.y=Math.atan2(api.P.pos.x-h.g.position.x,api.P.pos.z-h.g.position.z);say(reply,4)};
    api.menu(`<h2>${h.npcName||'A traveller'}</h2><p>${line()} ${mem.trust>0?'It is good to see you again.':'What do you say, Joshua?'}</p>`,[
      ['“Take courage. We go together.”',()=>end(1,'Then I will stand with you.')],
      ['“Stay alert. There is work to do.”',()=>end(-1,'As you say, commander.')]]);}
  talkB.textContent='Talk';talkB.onclick=talk;addEventListener('keydown',e=>{if(e.key.toLowerCase()==='t'&&talkB.style.display!=='none'&&!api.paused())talk()});

  function brain(h){let b=brains.get(h);const p=h.g.position;
    if(!b||Math.hypot(p.x-b.x,p.z-b.z)>.3){b={hx:p.x,hz:p.z,x:p.x,z:p.z,t:R()*4,mode:'idle',face:h.g.rotation.y,speed:.8+R()*.6,off:R()*9};brains.set(h,b)}return b}
  function npc(h,dt,all,time,calm,pose){
    if(pose){api.animate(h,dt,0,pose,false,time);return}
    const b=brain(h),p=h.g.position,P=api.P.pos,dp=Math.hypot(P.x-p.x,P.z-p.z);let sp=0,act=null;
    b.t-=dt;
    if(b.t<=0){b.mode=calm?pick(['idle','look']):pick(['walk','walk','look','idle','work','chat']);b.t=2+R()*4;
      if(b.mode==='walk'){b.tx=b.hx+(R()-.5)*5;b.tz=b.hz+(R()-.5)*5}
      if(b.mode==='look')b.face+=(R()-.5)*3;
      if(b.mode==='chat'){const o=all.filter(o=>o!==h).sort((m,n)=>m.g.position.distanceTo(p)-n.g.position.distanceTo(p))[0];if(o)b.face=Math.atan2(o.g.position.x-p.x,o.g.position.z-p.z)}}
    if(dp<3){b.face=Math.atan2(P.x-p.x,P.z-p.z)}
    else if(b.mode==='walk'&&!calm){const dx=b.tx-p.x,dz=b.tz-p.z,d=Math.hypot(dx,dz);
      if(d<.2)b.mode='idle';else{const a0=Math.atan2(dx,dz),v=b.speed*dt;
        const a=[0,.8,-.8,1.6,-1.6].map(k=>a0+k).find(a=>{const x=p.x+Math.sin(a)*.6,z=p.z+Math.cos(a)*.6;return !blocked(x,z)&&!all.some(o=>o!==h&&Math.hypot(x-o.g.position.x,z-o.g.position.z)<.6)});
        if(a===undefined){b.mode='idle';b.t=1}else{p.x+=Math.sin(a)*v;p.z+=Math.cos(a)*v;b.face=a;sp=.35}}}
    if(b.mode==='work'&&!sp&&dp>=3&&(clock+b.off)%3<.8)act={name:'guard',t:0};
    h.g.rotation.y+=TURN(b.face,h.g.rotation.y)*Math.min(1,dt*5);
    b.x=p.x;b.z=p.z;api.animate(h,dt,sp,act,false,time+b.off);
  }
  const marks=[];
  function memorials([ax,az]){for(const m of marks)api.scene.remove(m);marks.length=0;
    for(let i=0;i<Math.min(14,api.done());i++){const x=ax-13+i*2,z=az+(az?7:17);for(let j=0;j<3;j++){const m=new api.THREE.Mesh(new api.THREE.DodecahedronGeometry(.42-j*.1),new api.THREE.MeshStandardMaterial({color:0xcbb28a,roughness:.9}));m.position.set(x,.3+j*.5,z);api.scene.add(m);marks.push(m)}}}
  const flash=el('top:0;bottom:0;width:100vw;max-width:none;border:0;border-radius:0;box-sizing:border-box;background:#3a2410f2;align-content:center;padding:30px;font-size:19px;font-style:italic;pointer-events:none');let flashT=0;
  const remember=t=>{flash.textContent=t;flash.style.display='grid';flashT=5};
  function scatterLore([ax,az]){for(const s of stones)api.scene.remove(s);stones=[];
    LORE.forEach((l,i)=>{if(mem.lore.includes(i))return;let x,z,n=0;do{x=ax+(R()-.5)*(az?16:30);z=az+(R()-.5)*(az?4:30)}while(blocked(x,z,1)&&++n<20);
      const m=new api.THREE.Mesh(new api.THREE.OctahedronGeometry(.25),new api.THREE.MeshStandardMaterial({color:0xffd45a,emissive:0x996000}));m.position.set(x,.5,z);m.userData.i=i;api.scene.add(m);stones.push(m)})}
  return {
    solids:()=>solids, push,
    /* cast: NPC list; pose(i): scripted pose or null */
    update(dt,time,cast,key,calm,pose=()=>null,area=[0,0]){
      clock+=dt;scan-=dt;if(key!==stageKey)scan=0;
      if(scan<=0){scan=1;solids=[];api.scene.traverseVisible(o=>{if(o.userData.solids)solids.push(...o.userData.solids)})}
      if(key!==stageKey){if(stageKey){news=pick(['Did you see what Joshua just did?','The whole camp is talking about Joshua.','They say the commander has moved. Something has changed.']);newsT=60;if(!calm)say(news)}stageKey=key;scatterLore(area);memorials(area)}
      if((newsT-=dt)<0)news=null;
      cast.forEach((h,i)=>npc(h,dt,cast,time,calm,pose(i)));
      near=cast.find(h=>h.g.visible&&h.g.position.distanceTo(api.P.pos)<2.6)||null;
      talkB.style.display=near&&!calm?'block':'none';
      for(const s of stones){s.rotation.y+=dt*2;if(!calm&&s.parent&&Math.hypot(s.position.x-api.P.pos.x,s.position.z-api.P.pos.z)<1.3){api.scene.remove(s);const i=s.userData.i;if(!mem.lore.includes(i)){mem.lore.push(i);keep();remember(`Memory ${mem.lore.length} of 3. ${LORE[i][0]}. ${LORE[i][1]}`)}}}
      if((event-=dt)<0&&!calm&&cast.length>1){event=20+R()*20;const [a,b]=pick(ARGUE);say(`“${a}”  “${b}”`,4)}
      if((flashT-=dt)<0)flash.style.display='none';
      if((bubT-=dt)<0)bubble.style.display='none';
    },
    hide(){flash.style.display='none';talkB.style.display='none';bubble.style.display='none'}
  };
}
