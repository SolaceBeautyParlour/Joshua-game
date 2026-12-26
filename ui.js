/* HUD skin, minimap, dialogue box and title screen. */
import {ART} from './art.js';
const $=id=>document.getElementById(id);
const svg=b=>`<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">${b}</svg>`;
const ICON={
 square:svg('<path d="M39 5 43 9 21 33 15 27Z" fill="#fff4cf"/><path d="M10 26 22 38M15 33 7 41" stroke-width="5"/>'),
 triangle:svg('<path d="M24 3 28 17 41 9 32 22 46 25 32 29 39 42 27 33 23 46 20 32 7 39 16 27 3 23 17 20 10 8 21 16Z" fill="#ffe9a8" stroke="#ff8a1e" stroke-width="2"/>'),
 circle:svg('<circle cx="29" cy="9" r="4.5" fill="currentColor"/><path d="M26 18 20 29l9 6-2 10M20 29l-6 9H6M26 18l8 8 8-1M26 18l-10 2-3 7"/>'),
 cross:svg('<circle cx="24" cy="10" r="4.5" fill="currentColor"/><path d="M24 17v11l-10 6 3 8M24 28l11 5-3 9M24 20 12 14M24 20l12-7M9 45h30"/>'),
 guard:svg('<path d="M24 5 40 11v12c0 10-7 16-16 20-9-4-16-10-16-20V11Z" fill="#eef2ff"/><path d="M24 11v26" stroke="#7a8198"/>')};

export function createUI(game){
  const css=document.createElement('style');css.textContent=`
  #hud #top,#hud #boss{background:none!important;border:0!important;box-shadow:none!important;padding:0!important}
  #top{width:min(330px,40vw)!important}
  #hpw:not(.hide){display:grid!important;grid-template-columns:76px 1fr!important;column-gap:0!important;row-gap:3px!important;align-content:center}
  #port{width:76px!important;height:76px!important;grid-row:1/5!important;z-index:2;border:3px solid #e9bd62!important;box-shadow:0 0 0 2px #2a1605,0 4px 12px #000b!important}
  #hpw>.hudname{justify-content:flex-start!important;text-transform:none!important;font:700 17px Georgia,serif!important;color:#fff!important;letter-spacing:.02em!important;text-shadow:0 2px 3px #000;margin-left:-14px;padding:2px 10px 2px 24px;background:linear-gradient(90deg,#0b1020e8 40%,transparent)}
  #hpNum,#hpNum2,#stNum,#cgNum,.stat svg{display:none}
  .stat{display:block!important;font-size:0!important;margin-left:-12px!important}
  .stat .bar{height:9px!important;border-radius:0!important;clip-path:polygon(0 0,100% 0,calc(100% - 6px) 100%,0 100%);background:#0c0a10dd!important;width:100%!important;box-shadow:none!important;border:1px solid #d9b26a!important}
  #st .bar,#st{height:6px!important;width:88%!important}#cg{width:70%!important;height:6px!important}
  #st i{background:linear-gradient(#6fd0ff,#1463d6)!important}#cg i{background:linear-gradient(#ffe38a,#d58a10)!important}
  #obj{margin-top:9px!important;background:linear-gradient(90deg,#0b1020e6 60%,transparent)!important;border-radius:0!important;padding:5px 18px 6px 34px!important;position:relative;font:12px/1.35 Arial,sans-serif!important;color:#fff!important}
  #hud #obj::before{content:'!'!important;position:absolute;left:8px;top:8px;width:15px;height:15px;transform:rotate(45deg);background:linear-gradient(#ffe07a,#d98c10)!important;color:transparent!important}
  #obj::after{content:'!';position:absolute;left:13px;top:7px;font:900 12px Arial;color:#3a2000}
  #obj b{display:block;color:#ffd666;font:700 14px Georgia,serif}
  #obj:empty{display:none}
  #hud #mini{position:absolute!important;inset:auto!important;right:calc(58px + env(safe-area-inset-right))!important;top:calc(8px + env(safe-area-inset-top))!important;width:104px!important;height:104px!important;border-radius:50%;border:3px solid #d9a845;box-shadow:0 0 0 2px #2a1605,0 4px 12px #000a}
  #pauseB{right:calc(10px + env(safe-area-inset-right))!important;width:40px!important;height:40px!important}
  #hud #fullB{right:calc(10px + env(safe-area-inset-right))!important;top:calc(58px + env(safe-area-inset-top))!important}
  #boss{left:50%!important;right:auto!important;transform:translateX(-50%);width:min(250px,28vw)!important;text-align:center!important}
  #boss .hudname{justify-content:center!important;text-shadow:0 2px 3px #000}#boss .hudlabel{display:none!important}#boss .bar{background:#14070acc!important}
  #combo{font:italic 900 34px/1 Georgia,serif!important;text-transform:capitalize;right:calc(10px + env(safe-area-inset-right))!important;left:auto!important;top:128px!important;bottom:auto!important;text-align:right!important;padding:6px 16px 8px 34px;background:linear-gradient(100deg,transparent 4%,#4a0d08e0 18%,#1c0704d0 80%,transparent 96%);white-space:nowrap}
  #combo small{font:700 13px Arial;color:#fff;display:block;-webkit-text-stroke:0}#combo:empty{display:none}
  .b{color:#fff4d6!important}
  #btns .b svg{width:64%;height:64%;filter:drop-shadow(0 1px 2px #000)}
  #btns [data-face=square]{color:#ff8fd0!important}
  #btns [data-face=triangle]{color:#5fe0b0!important}
  #btns [data-face=circle]{color:#ff6a6a!important}
  #btns [data-face=cross]{color:#8fb4ff!important}
  #joy{background:radial-gradient(circle,#ffffff14 40%,#0a0e1a66 72%)!important;border:3px solid #e9e2d255!important;box-shadow:0 0 0 2px #0006!important}
  #knob{background:radial-gradient(circle at 40% 35%,#d8d8de,#5b5e6a 70%)!important;box-shadow:0 3px 8px #000a!important}
  #cap{left:210px!important;right:230px!important;bottom:8px!important;min-height:52px;box-sizing:border-box;text-align:left!important;padding:8px 16px!important;font:13.5px/1.35 Arial,sans-serif!important;text-shadow:0 1px 2px #000!important;background:linear-gradient(90deg,#0b1020ee 75%,#0b102055)!important;border-top:1px solid #d9a84588}
  #cap b{display:block;color:#ffd666;font:700 15px Georgia,serif;border-bottom:1px solid #d9a84555;margin-bottom:3px}
  #cap img{position:absolute;left:-62px;bottom:0;width:62px;height:62px;border:2px solid #e9bd62;box-sizing:border-box}
  #cap:empty{display:none}
  .cine #mini,.cine #obj{display:none!important}
  .cine #cap{left:14%!important;right:10%!important;bottom:12%!important}
  body.titled #menu{background:linear-gradient(#0a0f22cc,#0a0f22ee),url(${ART.title}) center/cover!important;align-items:flex-start!important;padding:0!important}
  body.titled #panel{width:100%!important;max-width:980px!important;max-height:100dvh!important;background:none!important;border:0!important;box-shadow:none!important;padding:0 0 10px!important;border-radius:0!important}
  body.titled #panel>h1,body.titled #panel>p{display:none}
  #hero{display:block;width:100%;max-height:62dvh;object-fit:cover;object-position:62% 40%;border-bottom:2px solid #d9a845}
  body.titled #panel .m{display:inline-block!important;width:calc(25% - 12px)!important;margin:8px 5px 0!important;padding:11px 4px!important;vertical-align:top;background:linear-gradient(#1c2440,#0b1020)!important;border:1.5px solid #c9973f!important;font:700 14px Georgia,serif!important;clip-path:polygon(7px 0,calc(100% - 7px) 0,100% 50%,calc(100% - 7px) 100%,7px 100%,0 50%)}
  body.titled #panel .m:first-of-type{background:linear-gradient(#ffd46a,#b86e10)!important;color:#241200!important}
  @media(max-width:600px){body.titled #panel .m{width:calc(50% - 14px)!important}#hud #mini{width:76px!important;height:76px!important}#top{width:56vw!important}#cap{left:74px!important;right:8px!important;bottom:230px!important}#boss{top:130px!important}}
  #splash{position:fixed;inset:0;pointer-events:none;display:flex;align-items:flex-start;justify-content:center;opacity:0;transition:opacity .6s;z-index:3}
  #splash figure{margin:12px 0 0;width:min(78vw,760px);position:relative;border:2px solid #d9a845;box-shadow:0 8px 30px #000b}#splash img{display:block;width:100%}
  #splash figcaption{position:absolute;left:12px;top:8px;font:italic 700 clamp(18px,3vw,30px) Georgia,serif;color:#fff;text-shadow:0 2px 6px #000,0 0 3px #000}`;
  document.head.appendChild(css);
  const hud=$('hud'),mini=document.createElement('canvas');mini.id='mini';mini.width=mini.height=208;hud.appendChild(mini);
  
  const port=$('port').getContext('2d'),face=new Image();face.onload=()=>port.drawImage(face,0,0,132,132);face.src=ART.Joshua;

  /* dialogue box: "Scene — Speaker: line" gets a name plate and, where the art has one, a portrait */
  const cap=$('cap'),obj=$('obj');let mine=false;
  const capWatch=new MutationObserver(()=>{const text=cap.textContent;if(!text)return;
    const m=text.match(/(?:^|— )([A-Z][A-Za-z'’ ]{2,28}?): (.+)$/s),name=m?m[1]:'',line=m?m[2]:text,first=name.split(' ')[0];
    cap.textContent='';if(ART[first]){const i=new Image();i.src=ART[first];i.alt='';cap.appendChild(i)}
    if(name){const n=document.createElement('b');n.textContent=name;cap.appendChild(n)}cap.appendChild(document.createTextNode(line));capWatch.takeRecords()});
  capWatch.observe(cap,{childList:true});
  /* quest panel gets a heading */
  const objWatch=new MutationObserver(()=>{if(!obj.textContent||obj.querySelector('b'))return;const h=document.createElement('b');h.textContent=game.title();obj.prepend(h);objWatch.takeRecords()});
  objWatch.observe(obj,{childList:true});

  /* title screen */
  const panel=$('panel');
  new MutationObserver(()=>{const on=game.phase()==='menu'&&!!panel.querySelector('h1');document.body.classList.toggle('titled',on);
    if(on&&!$('hero')){const i=new Image();i.id='hero';i.alt='Joshua: The Promised Land';i.src=ART.title;panel.prepend(i)}}).observe(panel,{childList:true});

  const splash=document.createElement('div');splash.id='splash';splash.innerHTML='<figure><img alt=""><figcaption></figcaption></figure>';document.body.appendChild(splash);let timer;

  const x=mini.getContext('2d');let t=0;
  return{
    splash(key,title,secs=3.5){splash.querySelector('img').src=ART[key];splash.querySelector('figcaption').textContent=title;splash.style.opacity=1;clearTimeout(timer);timer=setTimeout(()=>splash.style.opacity=0,secs*1000)},
    hideSplash(){splash.style.opacity=0},
    update(dt){const on=game.phase()==='battle'||game.phase()==='march';mini.style.display=on?'':'none';if(!on||(t-=dt)>0)return;t=.1;
      const s=game.map(),k=2.4,c=104;x.clearRect(0,0,208,208);x.save();x.beginPath();x.arc(c,c,104,0,7);x.clip();
      x.fillStyle='#5d4a2e';x.fillRect(0,0,208,208);x.translate(c,c);x.rotate(s.yaw+Math.PI);x.translate(-s.x*k,-s.z*k);
      x.fillStyle='#8a7148';x.beginPath();x.arc(0,0,30*k,0,7);x.fill();x.strokeStyle='#e8d3a4';x.lineWidth=5;x.setLineDash(s.down?[6,12]:[]);x.stroke();x.setLineDash([]);
      x.fillStyle='#3f3020';for(const h of s.blocks){x.beginPath();x.arc(h.x*k,h.z*k,h.r*k*.8,0,7);x.fill()}
      x.fillStyle='#ff3b30';x.strokeStyle='#300';x.lineWidth=2;for(const e of s.foes){x.beginPath();x.arc(e.x*k,e.z*k,6,0,7);x.fill();x.stroke()}
      x.restore();x.save();x.translate(c,c);x.rotate(s.yaw-s.face);x.fillStyle='#ffd84a';x.strokeStyle='#3a2000';x.lineWidth=3;
      x.beginPath();x.moveTo(0,-15);x.lineTo(10,11);x.lineTo(0,5);x.lineTo(-10,11);x.closePath();x.stroke();x.fill();x.restore()}}}
