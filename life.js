/* Townsfolk behaviour: every person has their own clock and keeps choosing something to do. */
import * as THREE from 'three';
import {animate} from './humans.js';

const TAU=Math.PI*2,R=Math.random,rr=(a,b)=>a+R()*(b-a),pick=a=>a[(R()*a.length)|0];
const turnTo=(o,a,k)=>{let d=a-o.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));o.rotation.y+=d*Math.min(1,k)};
/* what a role likes to do when nothing is happening: [state, weight] */
const HABITS={
  villager:[['walk',5],['look',3],['chat',3],['work',1],['sit',2]],
  worker:[['work',6],['walk',3],['look',1],['chat',2],['kneel',2]],
  elder:[['sit',5],['chat',3],['look',2],['walk',1],['pray',1]],
  child:[['walk',8],['look',2],['chat',2],['cheer',1]],
  guard:[['look',6],['walk',4],['chat',1],['point',1]],
  priest:[['pray',3],['walk',3],['look',2],['chat',2]],
  cast:[['look',4],['walk',3],['chat',3],['pray',1]]};
const DUR={walk:[9,14],look:[3,7],chat:[6,11],work:[7,14],sit:[9,18],kneel:[5,10],pray:[4,8],cheer:[2,4],point:[2,4],idle:[1,3],sleep:[20,40]};

export function createLife(nav,scene,camera){
  const agents=[];const layer=document.createElement('div');layer.id='bubbles';document.body.appendChild(layer);
  const css=document.createElement('style');css.textContent=`#bubbles{position:fixed;inset:0;pointer-events:none;overflow:hidden}
  .bub{position:absolute;transform:translate(-50%,-100%);max-width:200px;padding:5px 9px;border-radius:10px;background:#fff8e6ee;color:#2a1a08;font:12px/1.3 Arial,sans-serif;text-align:center;box-shadow:0 2px 8px #0007;border:1px solid #c9973f}
  .bub.name{background:#0b1020cc;color:#ffd666;font-weight:700;border-radius:6px;padding:2px 8px}`;document.head.appendChild(css);
  const v=new THREE.Vector3();

  function add(h,o={}){
    const a={h,name:o.name||'Villager',role:o.role||'villager',home:{x:h.g.position.x,z:h.g.position.z},range:o.range??7,state:'idle',t:R()*3,dur:rr(.3,3),clock:R()*40,speed:rr(.85,1.45),
      path:null,partner:null,bubble:null,say:'',sayT:0,greetT:rr(2,9),reactT:0,last:{x:h.g.position.x,z:h.g.position.z},anchored:!!o.anchored,lines:o.lines,id:o.id,owned:o.owned!==false,held:0,lead:null,skip:0};
    h.g.rotation.y=o.face??R()*TAU;agents.push(a);return a}
  function remove(a){const i=agents.indexOf(a);if(i<0)return;agents.splice(i,1);hush(a);nav.forget(a.h.g.position);if(a.owned)a.h.g.removeFromParent()}
  function clear(){[...agents].forEach(remove)}
  function hush(a){if(a.bubble){a.bubble.remove();a.bubble=null}a.sayT=0}
  function say(a,text,secs=3.5){a.say=text;a.sayT=secs;if(!a.bubble){a.bubble=document.createElement('div');layer.appendChild(a.bubble)}a.bubble.className='bub';a.bubble.textContent=text}

  function go(a,x,z){const p=a.h.g.position,path=nav.path(p,{x,z});if(!path.length)return false;a.path=path;return true}
  function set(a,state,dur){a.state=state;a.t=0;a.dur=dur??rr(...(DUR[state]||[3,6]));if(state!=='walk')a.path=null}
  function choose(a,ctx){
    a.partner=null;
    /* people up on a hill or a roof stay where the scene put them */
    if(a.posted||a.h.g.position.y>.3)return set(a,pick(['look','look','pray','kneel']));
    if(ctx.night&&a.role!=='guard'&&R()<(a.role==='child'?.8:.45)){set(a,a.role==='child'||R()<.3?'sleep':'sit',rr(15,30));return}
    const habits=HABITS[a.role]||HABITS.villager;let n=R()*habits.reduce((s,h)=>s+h[1],0),state='look';
    for(const [s,w] of habits){n-=w;if(n<=0){state=s;break}}
    if(state==='chat'){
      const other=agents.filter(o=>o!==a&&!o.posted&&!o.held&&!o.lead&&!o.inert&&!o.external&&o.h.g.position.y<.3&&['idle','look','walk','work'].includes(o.state)&&o.h.g.visible&&o.h.g.position.distanceTo(a.h.g.position)<11);
      if(!other.length)return set(a,'look');
      const o=pick(other),q=o.h.g.position,p=a.h.g.position,d=Math.hypot(p.x-q.x,p.z-q.z)||1;
      const dur=rr(8,13);set(o,'chat',dur);o.partner=a;o.first=false;
      set(a,'chat',dur);a.partner=o;a.first=true;if(d>1.6&&go(a,q.x+(p.x-q.x)/d*1.25,q.z+(p.z-q.z)/d*1.25))a.state='approach';return}
    if(state==='walk'){const r=a.range*(a.anchored?.35:1);
      for(let i=0;i<4;i++){const an=R()*TAU,d=rr(Math.min(1,r),r),x=a.home.x+Math.sin(an)*d,z=a.home.z+Math.cos(an)*d;if(nav.free(x,z)&&go(a,x,z))return set2(a,'walk')}
      return set(a,'look')}
    set(a,state)}
  const set2=(a,s)=>{a.state=s;a.t=0;a.dur=rr(...DUR.walk)};

  function step(a,dt,speed){
    const p=a.h.g.position;if(!a.path||!a.path.length)return 0;
    const t=a.path[0],dx=t.x-p.x,dz=t.z-p.z,d=Math.hypot(dx,dz);
    if(d<.25){a.path.shift();return a.path.length?.3:0}
    const s=Math.min(d,speed*dt);
    /* someone is in the way: wait, then find another route */
    const blocker=agents.find(o=>o!==a&&!(o.inert&&o.kind!=='lamb'&&o.kind!=='sheep')&&o.h.g.visible&&Math.hypot(o.h.g.position.x-p.x-dx/d*.55,o.h.g.position.z-p.z-dz/d*.55)<.5);
    if(blocker){a.wait=(a.wait||0)+dt;if(a.wait>1.2){a.wait=0;const side=R()<.5?1:-1,end=a.path[a.path.length-1];a.path=[nav.open(p.x+dz/d*side*1.1,p.z-dx/d*side*1.1,.4),end]}return 0}
    a.wait=0;p.x+=dx/d*s;p.z+=dz/d*s;turnTo(a.h.g,Math.atan2(dx,dz),dt*8);return speed>2?.8:.34}

  /* ctx: {player:Vector3, night, gossip:()=>string, chatter:()=>string, frozen} */
  function update(dt,ctx,time){
    for(const a of agents){
      const g=a.h.g,p=g.position;
      /* sheep and things on the ground are driven by the story */
      if(a.inert){if(a.sayT>0){a.sayT-=dt;if(a.sayT<=0)hush(a)}continue}
      if(!g.visible){hush(a);continue}
      /* a cinematic has the actor: leave them alone */
      if(a.external){hush(a);a.home={x:p.x,z:p.z};a.last={x:p.x,z:p.z};a.path=null;a.state='idle';a.t=0;a.dur=1;nav.forget(p);
        if(a.seen===a.h.ticks)animate(a.h,dt,0,null,false,time+a.clock);a.seen=a.h.ticks;a.clock+=dt;continue}
      /* a story script moved this person: that spot is now home */
      if(Math.hypot(p.x-a.last.x,p.z-a.last.z)>.3){a.home={x:p.x,z:p.z};set(a,'idle');nav.forget(p)}
      a.clock+=dt;a.t+=dt;a.greetT-=dt;a.reactT-=dt;a.held-=dt;
      const dx=ctx.player.x-p.x,dz=ctx.player.z-p.z,near=Math.hypot(dx,dz),far=p.distanceTo(camera.position);
      let speed=0,pose=null;
      if(a.scripted){pose=a.scripted;a.scripted=null;a.path=null;a.state='idle';a.t=0;a.dur=1}
      else if(a.lead){ /* following the player, or somebody */
        const q=a.lead,d=Math.hypot(q.x-p.x,q.z-p.z);a.repath=(a.repath||0)-dt;
        if(d>1.8){if(a.repath<=0){a.repath=.6;go(a,q.x,q.z)}speed=step(a,dt,d>6?4.2:2.4)}else a.path=null}
      else if(a.held>0){turnTo(g,Math.atan2(dx,dz),dt*6);pose={name:'talk',t:a.clock}}
      else{
        if(a.t>a.dur)choose(a,ctx);
        if(a.state==='walk'){speed=step(a,dt,a.speed*(a.role==='child'?1.5:1));if(!a.path||!a.path.length)set(a,'look')}
        else if(a.state==='approach'){const o=a.partner;speed=step(a,dt,1.4);if(!o||o.state!=='chat')set(a,'look');else if(!a.path||!a.path.length||p.distanceTo(o.h.g.position)<1.5)a.state='chat'}
        else if(a.state==='chat'||a.state==='argue'){
          const o=a.partner;if(!o||o.partner!==a){set(a,'look')}else{
            const q=o.h.g.position;turnTo(g,Math.atan2(q.x-p.x,q.z-p.z),dt*5);
            const turn=((a.t/2.6|0)%2===0)===!!a.first;
            pose=a.state==='argue'?{name:'argue',t:a.clock}:turn?{name:'talk',t:a.clock}:{name:'look',t:a.clock*.3};
            if(a.state==='chat'&&turn&&a.sayT<=0&&near<12&&R()<dt*.35)say(a,ctx.chatter(a))}}
        else if(a.state==='sleep')pose={name:'pray',t:0};
        else if(a.state==='idle')pose=null;
        else pose={name:a.state,t:a.clock};
        /* notice the player walking by */
        const busy=a.state==='sleep'||a.state==='chat'||a.state==='argue'||a.state==='approach'||(ctx.quiet);
        if(!busy&&near<4.2){
          if(a.reactT<=0){a.reactT=rr(9,16);a.reacting=rr(1.6,2.8);if(a.greetT<=0){a.greetT=rr(14,26);say(a,ctx.gossip(a),3.2)}}
        }
        if(a.reacting>0&&!busy){a.reacting-=dt;speed=0;turnTo(g,Math.atan2(dx,dz),dt*5);pose={name:a.role==='child'?'cheer':a.reacting>1.4?'wave':'look',t:a.clock*(a.reacting>1.4?1:.2)};if(a.state==='sit')pose={name:'sit',t:a.clock}}
      }
      if(ctx.pathing!==false&&!a.posted&&p.y<.3)nav.move(p,.34);
      a.last.x=p.x;a.last.z=p.z;
      /* level of detail: distant people animate less often and cast no shadow */
      a.skip+=dt;const every=far>45?.12:far>28?.05:0;
      if(a.skip>=every){animate(a.h,a.skip,speed,pose,false,time+a.clock);a.skip=0}
      const shadow=far<26;if(a.shadow!==shadow){a.shadow=shadow;g.traverse(o=>{if(o.isMesh){if(o.userData.cast===undefined)o.userData.cast=o.castShadow;o.castShadow=shadow&&o.userData.cast}})}
      if(a.sayT>0){a.sayT-=dt;if(a.sayT<=0)hush(a)}
    }
    labels(ctx)}
  function labels(ctx){
    for(const a of agents){if(!a.bubble)continue;
      v.copy(a.h.g.position);v.y+=(a.state==='sit'?1.6:2.05)*(a.h.g.scale.y);const d=v.distanceTo(camera.position);v.project(camera);
      const show=!ctx.quiet&&a.h.g.visible&&d<20&&v.z<1&&Math.abs(v.x)<.95&&v.y<.85&&v.y>-.8;
      a.bubble.style.display=show?'':'none';if(show){a.bubble.style.left=(v.x*.5+.5)*innerWidth+'px';a.bubble.style.top=(-v.y*.5+.5)*innerHeight+'px'}}}

  return{agents,add,remove,clear,update,say,set,go,hush,
    hideBubbles(){layer.style.display='none'},showBubbles(){layer.style.display=''},
    argue(a,b){for(const [x,y,f] of[[a,b,true],[b,a,false]]){set(x,'argue',rr(9,12));x.partner=y;x.first=f}},
    nearest(pos,max){let best=null,bd=max;for(const a of agents){if(!a.h.g.visible)continue;const d=a.h.g.position.distanceTo(pos);if(d<bd){bd=d;best=a}}return best}};
}
