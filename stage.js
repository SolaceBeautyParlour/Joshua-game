/* The stage director.  In story scenes nobody holds a pose: people walk in to their places, turn to
   whoever is speaking, lean in, give ground, nod, and drift about while the narrator talks. */
import {animate} from './humans.js';

const R=Math.random,TAU=Math.PI*2;
const turn=(g,a,k)=>{const d=Math.atan2(Math.sin(a-g.rotation.y),Math.cos(a-g.rotation.y));g.rotation.y+=d*Math.min(1,k)};

export function createStage(nav,{actors,lead,enter=true}){
  /* first take anyone out of a wall or rock they were placed in */
  for(const h of actors)if(h&&h.g.visible&&h!==lead&&h.g.position.y<.3){const to=nav.settle(h.g.position.x,h.g.position.z);if(to){h.g.position.x=to.x;h.g.position.z=to.z;h.at=null}}
  const cast=actors.filter(h=>h&&h.g.visible).map((h,i)=>({h,i,mx:h.g.position.x,mz:h.g.position.z,ry:h.g.rotation.y,
    x:null,z:null,tx:h.g.position.x,tz:h.g.position.z,wait:.15+R()*.7,think:1+R()*3,mood:0,moodT:0,ext:h.g.position.y>.3,walking:false}));
  let frames=0,t=0,beatKey='';
  const centre=()=>{let x=0,z=0;for(const r of cast){x+=r.mx;z+=r.mz}return{x:x/(cast.length||1),z:z/(cast.length||1)}};
  const free=(x,z)=>nav.free(x,z,.4);
  /* a spot near r's mark, moved d metres towards (or away from) a point */
  function toward(r,p,d){const dx=p.x-r.mx,dz=p.z-r.mz,l=Math.hypot(dx,dz)||1,x=r.mx+dx/l*d,z=r.mz+dz/l*d;if(l>Math.abs(d)+.7&&free(x,z)){r.tx=x;r.tz=z}}
  function entrance(c){
    for(const r of cast){if(r.ext||r.h===lead)continue;
      const away=Math.atan2(r.mx-c.x,r.mz-c.z);
      for(let n=0;n<6;n++){const a=away+(R()-.5)*(n?2.4:.8),d=1.8+R()*1.8,x=r.mx+Math.sin(a)*d,z=r.mz+Math.cos(a)*d;
        if(free(x,z)&&free((x+r.mx)/2,(z+r.mz)/2)){r.h.g.position.x=r.x=x;r.h.g.position.z=r.z=z;r.h.at=null;break}}}}

  /* beat is [speaker, words, mood]; who(name) gives the actor who is speaking */
  function tick(dt,time,{beat,who,act,skip}={}){
    t+=dt;frames++;const c=centre();
    for(const r of cast){const p=r.h.g.position;
      if(frames>1&&r.x!==null&&Math.hypot(p.x-r.x,p.z-r.z)>.05)r.ext=true} /* the scene itself is moving this one */
    if(frames===2&&enter)entrance(c);
    const speaker=beat&&who?who(beat[0]):null,key=beat?beat[0]+beat[1]:'',changed=key!==beatKey;beatKey=key;
    const text=beat?beat[1]:'',angry=beat&&(beat[2]==='angry'||/!/.test(text)),awe=beat&&(/Lord/.test(beat[0])||/water|strikes|fire|wall|sun|hail/i.test(text));
    const grief=/weep|mourn|dies|died|afraid|fear|defeat/i.test(text),joy=/rejoice|shout|victory|water flows|blessed|we will serve/i.test(text);
    if(changed&&beat){
      for(const r of cast){if(r.h===speaker){const others=cast.filter(o=>o!==r);if(others.length){const o=others[(R()*others.length)|0];toward(r,{x:o.mx,z:o.mz},.55)}continue}
        const s=speaker&&speaker.g.position;
        if(awe&&R()<.7)toward(r,s||c,-(.35+R()*.5));
        else if(angry&&R()<.5)toward(r,s||c,-.45);
        else if(s&&R()<.55)toward(r,s,.3+R()*.5);
        else{r.tx=r.mx;r.tz=r.mz}
        r.wait=.2+R()*1.1;
        if((grief||joy)&&R()<.55){r.mood=joy?'cheer':R()<.5?'pray':'kneel';r.moodT=-(.4+R()*1.2)}else r.moodT=0}}

    for(const r of cast){
      const g=r.h.g,p=g.position;let pose=null;
      if(!r.ext){
        r.think-=dt;r.wait-=dt;
        if(r.think<0){r.think=2.5+R()*3.5;
          if(r.h!==speaker){const a=R()*TAU,d=.25+R()*.55,x=r.mx+Math.sin(a)*d,z=r.mz+Math.cos(a)*d;if(free(x,z)){r.tx=x;r.tz=z;r.wait=R()*.6}}}
        const dx=r.tx-p.x,dz=r.tz-p.z,d=Math.hypot(dx,dz);
        r.walking=r.wait<0&&d>(r.walking?.04:.12);
        if(r.walking){const v=Math.min(d/dt,Math.min(1.35,.35+d*1.4));p.x+=dx/d*v*dt;p.z+=dz/d*v*dt;nav.move(p,.3);turn(g,Math.atan2(dx,dz),dt*7);
          if(Math.hypot(p.x-r.tx,p.z-r.tz)>d-.004*dt*30){r.tx=p.x;r.tz=p.z}}
        else{const s=r.h===speaker?null:speaker;
          const q=s?s.g.position:r.h===speaker?nearest(r):c;
          if(q&&Math.hypot(q.x-p.x,q.z-p.z)>.3)turn(g,Math.atan2(q.x-p.x,q.z-p.z),dt*3.5)}
        r.x=p.x;r.z=p.z;
      }else{r.x=p.x;r.z=p.z}
      if(r.h===speaker&&beat[2]!=='sorrow')pose={name:angry&&(t%3.2)<1.2?'point':'talk',t:time};
      else if(r.moodT!==0){r.moodT+=dt;if(r.moodT>0)pose={name:r.mood,t:time+r.i};if(r.moodT>2.6)r.moodT=0}
      /* two of the listeners murmur to each other now and then */
      else if(!r.walking&&Math.sin(time*.45+r.i*2.4)>.86)pose={name:'talk',t:time*.8+r.i};
      const forced=act&&act(r.h);if(forced)pose=forced;
      if(pose&&r.walking&&(pose.name==='kneel'||pose.name==='pray'))pose=null;
      r.h.speaking=r.h===speaker?Math.max(r.h.speaking||0,.2):r.h.speaking;
      if(!skip?.(r.h))animate(r.h,dt,0,pose,false,time+r.i*1.7);
    }}
  function nearest(r){let best=null,bd=1e9;for(const o of cast){if(o===r)continue;const d=Math.hypot(o.h.g.position.x-r.h.g.position.x,o.h.g.position.z-r.h.g.position.z);if(d<bd){bd=d;best=o.h.g.position}}return best}
  /* put everyone back on their marks for play to resume */
  function end(){for(const r of cast){r.h.speaking=0;const p=r.h.g.position;if(!r.ext&&(r.x===null||Math.hypot(p.x-r.x,p.z-r.z)<.05)){r.h.g.position.x=r.mx;r.h.g.position.z=r.mz;r.h.at=null;if(r.h===lead)r.h.g.rotation.y=r.ry}}}
  return{tick,end,cast};
}
