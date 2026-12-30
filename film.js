/* The film layer: directed dialogue scenes with letterbox, speaking close-ups, typed subtitles and skip. */
import * as THREE from 'three';
import {human,animate} from './humans.js';
const V3=THREE.Vector3;
const LOOK={
  Joshua:{variant:'hero',skin:0xa26b48,tunic:0x1f3a70,armor:0x9a6c2c,greaves:0xa87a34,sash:0x8e1f2b,cape:0x8e1520,hair:0x1c100a,beard:0x1c100a,longHair:true},
  Caleb:{variant:'brute',skin:0x8e5a3c,tunic:0x5a3b1e,armor:0x6a5a44,greaves:0x6a5a44,cape:0x2f4a2a,hair:0x3a2a1e,beard:0x5a4a3a,longBeard:true},
  Moses:{variant:'elder',skin:0x9d6b49,tunic:0xe8ddc2,long:true,sash:0x8e1f2b,cape:0x6a2420,hair:0xd4cbbe,beard:0xd4cbbe,longBeard:true},
  Elder:{variant:'elder',hood:0xd9c9a4,skin:0x996b4b,tunic:0x8a7859,long:true,sash:0x66518a,hair:0x9a9086,beard:0x9a9086,longBeard:true},
  Priest:{variant:'elder',skin:0x9d6b49,tunic:0xe2d6b9,long:true,sash:0x536c79,hair:0x302016,beard:0x302016},
  Scout:{variant:'soldier',skin:0x986447,tunic:0x6a5a34,sash:0x80583c,hair:0x2a1a10,beard:0x2a1a10},
  Envoy:{variant:'elder',skin:0x8a5c3e,tunic:0x827055,long:true,sash:0x875b37,hair:0x544333,beard:0x675447},
  Rahab:{variant:'woman',skin:0xac7652,tunic:0x7a2a55,long:true,sash:0xc99a45,cape:0xa02a22,hair:0x140a06,longHair:true}
};

export function createFilm(G){
  const {view,cam,hero,caleb,nav,scene,combat}=G;
  const css=document.createElement('style');css.textContent=`
  #film{position:fixed;inset:0;z-index:5;display:none;cursor:pointer;touch-action:none}
  #film .box{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(12% + env(safe-area-inset-bottom));width:min(760px,92vw);box-sizing:border-box;padding:10px 18px 14px;color:#fff;font:16px/1.45 Georgia,serif;background:linear-gradient(90deg,#0b102000,#0b1020ee 12%,#0b1020ee 88%,#0b102000);text-align:center;text-shadow:0 1px 3px #000;min-height:58px}
  #film .box b{display:block;color:#ffd666;font:700 14px Georgia,serif;letter-spacing:.14em;text-transform:uppercase;margin-bottom:3px}
  #film .box.narr{font-style:italic;color:#f4e6c4}
  #film .box.narr b{display:none}
  #film small{position:absolute;right:14px;bottom:2px;font:11px Arial;color:#c9a96a}
  #film .skip{position:absolute;right:calc(10px + env(safe-area-inset-right));top:calc(12% + 8px);padding:7px 14px;border-radius:16px;border:1px solid #c9973f;background:#0b1020cc;color:#ffe7ae;font:700 13px Georgia,serif;cursor:pointer}
  @media(max-height:430px){#film .box{bottom:11%;font-size:14px;padding:6px 16px 10px}}`;
  document.head.appendChild(css);
  const root=document.createElement('div');root.id='film';root.innerHTML='<div class="box"><b></b><span></span><small>tap ▸</small></div><button class="skip">Skip scene ▸▸</button>';document.body.appendChild(root);
  const box=root.querySelector('.box'),who=box.querySelector('b'),words=box.querySelector('span');
  let cur=null,tapped=false,skipped=false,side=1;
  root.addEventListener('pointerdown',e=>{e.stopPropagation();if(e.target.className==='skip')skipped=true;else tapped=true});
  addEventListener('keydown',e=>{if(root.style.display!=='block'||G.paused())return;if(e.key==='Escape'){skipped=true}else if([' ','Enter','j'].includes(e.key))tapped=true});

  function caption(name,text){root.style.display='block';box.classList.toggle('narr',!name);who.textContent=name;words.textContent=text}
  const typed=(text,t)=>text.slice(0,Math.ceil(t*48));
  const hide=()=>{root.style.display='none'};

  /* frame a speaking face, keeping the camera out of walls */
  const head=new V3(),to=new V3();
  function closeUp(h,k,angle,dist=1.5){
    h.B.head.getWorldPosition(head);const a=h.g.rotation.y+angle;
    let d=dist*(cam.aspect<1?1.35:1)-k*.16;
    while(d>.8){to.set(head.x+Math.sin(a)*d,0,head.z+Math.cos(a)*d);if(nav.sight(head,to))break;d-=.2}
    view(head.x+Math.sin(a)*d,head.y+.06,head.z+Math.cos(a)*d,head.x+Math.sin(a+1.57)*angle*.14,head.y-.2,head.z+Math.cos(a+1.57)*angle*.14);
  }

  /* A staged scene with its own actors, played where the player stands. */
  function play(lines,{title,sub,done}){
    cur?.abort();
    const names=[...new Set(lines.map(l=>l[0]).filter(Boolean))];
    const home=hero.g.position.clone(),homeR=hero.g.rotation.y,calebAt=caleb.g.position.clone(),calebR=caleb.g.rotation.y,calebSeen=caleb.g.visible;
    const centre=nav.open(home.x,home.z-3,1.2),actors={},made=[];
    /* a loose half circle, the first two facing each other */
    const spots=[[-1.25,0],[1.25,0],[0,-1.7],[2.1,-1.5],[-2.1,-1.5]];
    names.forEach((n,i)=>{const [x,z]=spots[i%spots.length],p=nav.open(centre.x+x,centre.z+z,.45);
      let h;if(n==='Joshua')h=hero;else if(n==='Caleb')h=caleb;else{h=human({who:n,...(LOOK[n]||LOOK.Elder)});scene.add(h.g);made.push(h)}
      h.g.visible=true;h.g.position.set(p.x,0,p.z);actors[n]=h});
    const list=Object.values(actors);
    for(const h of list){const other=list.find(o=>o!==h),f=other?other.g.position:{x:h.g.position.x,z:h.g.position.z+3};h.g.rotation.y=Math.atan2(f.x-h.g.position.x,f.z-h.g.position.z)*.75}
    if(!names.includes('Joshua'))hero.g.visible=false;if(!names.includes('Caleb'))caleb.g.visible=false;
    const hideNear=G.clearStage(centre,7);
    let i=-1,t=0,lt=0,dur=0,finished=false;
    skipped=tapped=false;combat.cinema(true);if(title)combat.title(title,sub||'',2.6);
    function end(quiet){if(finished)return;finished=true;skipped=tapped=false;hide();combat.cinema(false);combat.ui.tintWant=0;
      for(const h of made)scene.remove(h.g);hideNear();for(const h of[hero,caleb]){h.mood=null;h.speaking=0}
      hero.g.visible=true;hero.g.position.copy(home);hero.g.rotation.y=homeR;caleb.g.visible=calebSeen;caleb.g.position.copy(calebAt);caleb.g.rotation.y=calebR;
      cur=null;if(quiet!==true)done()}
    const intro=title?1.6:0;
    cur={t:0,run(dt){
      this.t+=dt;if(finished)return;if(skipped){end();return}
      if(this.t<intro){const k=this.t/intro;view(centre.x+9-k*3,4.2-k,centre.z+9-k*2,centre.x,1.2,centre.z);tapped=false}
      else{
        lt+=dt;
        const typingDone=i>=0&&lt*48>=lines[i][1].length;
        if(i<0||lt>dur||(tapped&&lt>.25)){
          if(tapped&&i>=0&&!typingDone){lt=lines[i][1].length/48}
          else{i++;if(i>=lines.length){end();return}lt=0;side=-side;const [n,text,mood]=lines[i];dur=2.4+text.length*.052;
            combat.ui.tintColor='255,170,90';combat.ui.tintWant=mood==='memory'?.75:0;
            const h=actors[n];for(const o of list){o.mood=null;o.speaking=0}
            if(h){h.mood=mood&&mood!=='memory'?mood:null;h.speaking=Math.min(dur-.6,text.length/19)}
            G.blip()}
          tapped=false}
        const [n,text,mood]=lines[i],h=actors[n],k=Math.min(1,lt/dur);
        caption(n,typed(text,lt));
        if(h&&mood!=='memory'&&i%4!==3)closeUp(h,k,side*.42);
        else if(h)closeUp(h,k,side*.75,3.1);
        else{const a=i*1.3+.6+k*.25;view(centre.x+Math.sin(a)*(6.5-k),2.6,centre.z+Math.cos(a)*(6.5-k),centre.x,1.15,centre.z-.4)}
      }
      for(const o of list){const talking=actors[lines[i]?.[0]]===o;
        const speaking=talking&&o.speaking>0;
        animate(o,dt,0,speaking&&lines[i][2]!=='sorrow'?{name:lines[i][2]==='angry'?'point':'talk',t:G.time()}:null,false,G.time()+o.g.position.x)}
    }};
    cur.skip=()=>{skipped=true;cur.run(0)};cur.abort=()=>end(true);
    return cur;
  }

  /* dress an existing chapter scene: close-ups on whoever is speaking */
  let beatKey='',beatT=0;
  function beat(dt,speaker,text,find){
    const key=speaker+'|'+text;if(key!==beatKey){beatKey=key;beatT=0;side=-side;const h=find(speaker);if(h)h.speaking=Math.min(3.6,text.length/19);G.blip()}
    beatT+=dt;caption(speaker==='Narrator'?'':speaker,typed(text,beatT));combat.ui.barsWant=1;
    const h=find(speaker);if(h&&h.g.visible&&beatT>.01)closeUp(h,Math.min(1,beatT/4),side*.42,1.8);
  }
  function endBeats(){if(!beatKey)return;beatKey='';hide();combat.ui.barsWant=0}
  const taps=()=>{const out={tap:tapped,skip:skipped};tapped=skipped=false;return out};
  return {play,beat,endBeats,taps,hide,get active(){return !!cur},skip(){cur?.skip()},reset(){cur?.abort();beatKey='';hide()}};
}
