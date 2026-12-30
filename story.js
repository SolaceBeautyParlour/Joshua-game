/* The living world: the camp at Gilgal, townsfolk in the chapters, talk and choices,
   side stories, secrets, flashbacks, the hours of the day and small events.
   Camp characters other than Joshua, Caleb, Eleazar, Phinehas, Rahab, Salmon, Achsah and Othniel are invented,
   and their words are original, not scripture. */
import * as THREE from 'three';
import {human,animate} from './humans.js';
import * as GFX from './graphics.js';
import {ART} from './art.js';
import {LORE,FLASH,chatterFor,gossipFor} from './lines.js';

const TAU=Math.PI*2,R=Math.random,pick=a=>a[(R()*a.length)|0],$=id=>document.getElementById(id);
const LOOK={
  man:()=>({variant:'elder',lod:true,skin:pick([0x9d6b49,0x8a5c3e,0xa87550]),tunic:pick([0xa17c55,0xc4aa79,0x847052,0x8a5a3c,0x6f7a58,0x6a5d7c]),long:true,sash:pick([0x79513a,0x2c4f8a,0x8e3a2a]),hair:pick([0x302016,0x1c100a,0x514438]),beard:R()<.7?0x302016:null}),
  old:()=>({variant:'elder',lod:true,hood:pick([null,0xd9c9a4,0x9a7a5a]),skin:0x96603f,tunic:pick([0xd1c3a4,0x99815f]),long:true,sash:0x66518a,hair:0xc8c0b4,beard:0xc8c0b4,longBeard:true}),
  woman:()=>({variant:'woman',lod:true,skin:pick([0xac7652,0x9d6b49,0xb8845e]),tunic:pick([0x7a3a55,0x4e6a86,0x9a6a3a,0x5c7a5a,0xa8563a]),long:true,sash:0xc99a45,hair:pick([0x140a06,0x2a1a10]),longHair:true}),
  child:()=>({variant:'elder',lod:true,scale:.66,skin:0xa87550,tunic:pick([0xc4aa79,0x9a6a3a,0x6f7a58,0x4e6a86]),long:true,sash:0x8e3a2a,hair:0x2a1a10}),
  soldier:()=>({variant:'soldier',lod:true,skin:0xa16d4a,tunic:0xd9ccae,armor:0x7a5530,helmet:0x8a6320,sash:0x1d3a78,hair:0x241610,beard:0x241610,spear:true,shield:0x6b3a22})};

export function createStory(G){
  const {life,nav,scene}=G;
  const S=Object.assign({choices:{},lore:{},quests:{},deeds:[],met:{},hour:.22,talks:0},G.store.get('joshua.story'));
  const keep=()=>G.store.set('joshua.story',S);
  const done=()=>Math.max(1,Number(G.store.get('joshua.unlock'))||1)-1; // chapters finished
  const deed=text=>{S.deeds.unshift(text);S.deeds.length=Math.min(S.deeds.length,6);keep()};
  const night=()=>inCamp&&S.hour>.74;
  const tod=()=>!inCamp?'day':S.hour<.25?'morning':S.hour<.6?'day':S.hour<.74?'evening':'night';
  const ctxLines=()=>({done:done(),tod:tod(),choices:S.choices,deeds:S.deeds,quests:S.quests});

  /* ---------- screen furniture ---------- */
  const css=document.createElement('style');css.textContent=`
  #talkB{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(78px + env(safe-area-inset-bottom));z-index:4;padding:10px 20px;border-radius:24px;border:2px solid #e9bd62;background:linear-gradient(#2a2440,#0b1020);color:#ffe7ae;font:700 15px Georgia,serif;box-shadow:0 4px 12px #000a;cursor:pointer}
  #talk,#flashb{position:fixed;inset:0;display:flex;z-index:6;touch-action:pan-y}
  #talk{align-items:flex-end;justify-content:center;background:linear-gradient(transparent 40%,#05070fbb);padding:10px}
  #talk .box{width:min(720px,100%);max-height:88dvh;overflow:auto;background:#0b1020f4;border:2px solid #c9973f;border-radius:12px;padding:12px 14px;color:#fff;font:15px/1.45 Arial,sans-serif}
  #talk b{display:block;color:#ffd666;font:700 18px Georgia,serif;margin-bottom:4px}
  #talk img{float:left;width:66px;height:66px;border:2px solid #e9bd62;border-radius:8px;margin:0 10px 4px 0}
  #talk button{display:block;width:100%;clear:both;margin-top:7px;padding:10px 12px;text-align:left;border-radius:8px;border:1px solid #c9973f;background:#1c2440;color:#fff4d6;font:14px Georgia,serif;cursor:pointer}
  #flashb{align-items:center;justify-content:center;background:radial-gradient(#6b4a26,#140b04 75%);color:#f6e2b8;text-align:center;padding:24px;cursor:pointer;flex-direction:column}
  #flashb h3{font:italic 700 24px Georgia,serif;color:#ffd98a;margin:0 0 14px}#flashb p{max-width:560px;font:italic 18px/1.6 Georgia,serif;margin:0 0 18px}#flashb small{opacity:.7}
  #clock{position:fixed;left:50%;transform:translateX(-50%);top:calc(8px + env(safe-area-inset-top));padding:4px 14px;border-radius:14px;background:#0b1020cc;border:1px solid #c9973f;color:#ffe7ae;font:700 12px Georgia,serif;pointer-events:none;white-space:nowrap}`;
  document.head.appendChild(css);
  const el=(id,tag='div')=>{const e=document.createElement(tag);e.id=id;e.style.display='none';document.body.appendChild(e);return e};
  const talkB=el('talkB','button'),panel=el('talk'),fb=el('flashb'),clock=el('clock');
  let talking=null,flashing=null,target=null,inCamp=false;

  function close(){panel.style.display='none';if(talking){talking.held=0}talking=null}
  function show(name,node,who){
    panel.innerHTML='';const box=document.createElement('div');box.className='box';panel.appendChild(box);
    const art=ART[name.split(' ')[0]];if(art){const i=new Image();i.src=art;i.alt='';box.appendChild(i)}
    const h=document.createElement('b');h.textContent=name;box.appendChild(h);const t=document.createElement('div');t.textContent=node.text;box.appendChild(t);
    const choices=node.choices&&node.choices.length?node.choices:[['Farewell',null]];
    for(const [label,fn] of choices){const b=document.createElement('button');b.textContent=label;b.onclick=()=>{const next=fn&&fn();keep();if(next&&next.text)show(name,next,who);else close()};box.appendChild(b)}
    panel.style.display='flex'}
  function flash(key,after){
    const f=FLASH[key];let i=0;flashing=f;close();fb.style.display='flex';
    const draw=()=>{fb.innerHTML='';const h=document.createElement('h3');h.textContent='Remembering · '+f.title;const p=document.createElement('p');p.textContent=f.lines[i];const s=document.createElement('small');s.textContent=(i+1)+' / '+f.lines.length+' · tap to continue';fb.append(h,p,s)};
    fb.onclick=()=>{if(++i>=f.lines.length){fb.style.display='none';flashing=null;after&&after()}else draw()};draw()}
  function find(id){if(S.lore[id])return;S.lore[id]=true;keep();deed('lore')}
  function journal(back){
    const got=LORE.filter(l=>S.lore[l.id]);
    const q=Object.entries(QUESTS).filter(([k])=>S.quests[k]).map(([k,n])=>`<p><b>${n}</b> · ${S.quests[k]==='done'?'Finished':'In progress'}</p>`).join('');
    G.menu(`<h2>Journal</h2><h2>Side stories</h2>${q||'<p>Talk with people in the camp to hear their troubles.</p>'}<h2>Secrets found · ${got.length}/${LORE.length}</h2>${got.map(l=>`<p><b>${l.title}</b><br>${l.text}</p>`).join('')||'<p>Look for glowing scrolls behind tents, rocks and walls.</p>'}`,[['Back',back]])}
  const QUESTS={lamb:'The lamb that strayed',well:'The quarrel at the well',rahab:'Whispers about Rahab',tirzah:'Tirzah remembers the sea',cache:'What was buried'};

  /* ---------- conversations ---------- */
  const node=(text,choices)=>({text,choices});
  const reply=text=>()=>node(text);
  const TALK={
    Caleb(){const d=done();
      return node(d<2?'We have not yet crossed, my friend. But I have seen that land, and it is worth every step.':d<6?'Forty years I waited to stand here. Some mornings I still wake thinking I am in the wilderness.':d<10?'Did you see their faces when the walls came down? Some cheered. Some could not speak at all.':'My knees are older than my courage now. Still, give me the hill country.',[
        ['Tell me about Moses.',()=>{flash('moses',()=>show('Caleb',node('He would have liked to see this. So I look twice — once for myself, once for him.')));return null}],
        ['Do you remember the grapes of Eshcol?',()=>{flash('eshcol');return null}],
        ['What do the people say of me?',reply(gossipFor(ctxLines(),'Caleb'))]])},
    Eleazar(){if(S.quests.cache==='found')return node('Your hands are full and your face is heavy. What have you brought me?',[
        ['This was buried at the edge of the camp.',()=>{S.quests.cache='done';S.choices.cache='told';deed('cacheTold');return node('A silver band from Jericho, devoted to the Lord. You did right to bring it into the light. What is hidden harms more than the one who hid it.')}],
        ['Nothing yet.',null]]);
      return node(done()<6?'Keep the law before you, day and night. It is not a burden; it is the path.':S.choices.cache==='told'?'The camp sleeps easier. Few know why. That is well.':'The ark has gone ahead of us. See that our hearts follow it.',[
        ['Bless the people.',reply('The Lord bless you and keep you. The Lord make his face shine upon you, and give you peace.')],
        ['What must I remember?',reply('Be strong and courageous. Courage is not loudness. Often it is obedience when no one is watching.')]])},
    Phinehas:()=>node('I keep the watch tonight and most nights. Do you want the day to move on?',[
        ['Let the hours pass.',()=>{S.hour=(Math.floor(S.hour*4+1)%4)/4+.04;applyHour(true);return node('So it goes. It is '+tod()+' now.')}],
        ['Stay watchful.',null]]),
    Achsah:()=>node(done()<11?'My father talks of the hills of Hebron in his sleep. I ask only that any field he gives me has water.':'He gave me the upper springs and the lower springs. I had to ask. Ask boldly, Joshua.',[
        ['A wise request.',null]]),
    Othniel:()=>node(done()<7?'I practise until my arms fail. One day Caleb may trust me with a company.':'I was behind you at the gate. I want to be beside you next time.',[
        ['Train with me.',reply('Guard just before the blow lands, then strike while he staggers. You taught me that.')],['Be patient.',null]]),
    Rahab(){return node(S.choices.rahab==='defended'?'You spoke for me when you could have looked away. My father’s house has not forgotten.':S.choices.rahab==='silent'?'I hear what is said by the water jars. I hung one cord in faith; I can bear a few words.':'I still keep the scarlet cord. I look at it when I wonder whether I belong here.',[
        ['You belong here.',()=>{S.choices.rahabWarm=true;return node('Then I will learn your songs, and teach my children to sing them louder than anyone.')}],
        ['Tell me about that night.',()=>{flash('cord');return null}]])},
    Salmon:()=>node(S.choices.rahab==='defended'?'She and I will raise a house. You helped the camp make room for it.':'I was one who went to look at Jericho after it fell. I found something better than plunder.',[['Peace to your house.',null]]),
    Mira(){const q=S.quests.lamb;
      if(q==='done')return node('Tovi will not let that lamb out of his sight now. Thank you for stooping to a small thing.');
      return node(q?'Still out there? Try beyond the rocks to the east. He likes the shade.':'My son Tovi is beside himself. His lamb slipped the fold, and it will be dark before long.',q?[['I will keep looking.',null]]:[
        ['I will find it.',()=>{S.quests.lamb='open';return node('East of the pens, among the rocks. Call to it gently and it will follow.')}],['A leader has greater cares.',()=>{S.choices.lambRefused=true;return node('Of course. The Lord counts sparrows, but you have armies to count.')}]])},
    Tovi:()=>node(S.quests.lamb==='done'?'I named him Jericho because he fell down flat when he was tired!':S.quests.lamb?'Did you find him? He has a brown ear.':'Are you really Joshua? You are not as tall as I thought.',[['Peace, little one.',null]]),
    Baruch(){return well('Baruch')},Hanan(){return well('Hanan')},
    Tirzah(){if(S.quests.tirzah==='done')return node(night()?'Sit. The children are asking about the sea again, and I tell it better with you here.':'Come back when the fires are lit. That is when I tell it.');
      return node('I was a girl no higher than that child when the water stood up like walls. Will you sit a while with an old woman?',[
        ['Tell me what you saw.',()=>{S.quests.tirzah='open';flash('sea',()=>show('Tirzah',node('Now you have seen it with me. When I am gone, who will tell them?',[
          ['I will see that they hear it.',()=>{S.quests.tirzah='done';S.choices.tirzah='promised';deed('tirzah');find('song');return node('Then take this song with you. It is older than any victory of yours, and it is not about us.')}],
          ['Their fathers will tell them.',()=>{S.quests.tirzah='done';S.choices.tirzah='left';return node('Their fathers were not there. Well. You have much to carry.')}]])));return null}],
        ['Another time.',null]])},
    Dodai(){if(done()<6)return node('Jericho, they say, has walls a chariot can ride on. I make arrowheads and try not to think about it.');
      if(!S.choices.rahab)return node('That woman from Jericho. One of theirs, living among us. It is not right, and everyone says so.',[
        ['She hid our men and trusted the Lord. She is one of us.',()=>{S.choices.rahab='defended';S.quests.rahab='done';deed('defended');return node('…I had not thought of it so. If you stand by her, I will hold my tongue.')}],
        ['Let people talk. It will pass.',()=>{S.choices.rahab='silent';S.quests.rahab='done';return node('See? Even Joshua does not deny it.')}]]);
      return node(S.choices.rahab==='defended'?'I mended her tent peg yesterday. Do not make anything of it.':'My wife says the woman is kind. My wife says many things.')},
    Scroll:()=>node('')};
  function well(me){
    const other=me==='Baruch'?'Hanan':'Baruch',v=S.choices.well;
    if(v==='share')return node('We draw together now. '+(me==='Baruch'?'He pulls, I pour.':'He pours too fast, but we manage.'));
    if(v)return node(v===me?'You judged rightly. Whatever '+other+' mutters.':'You gave '+other+' the first water. My flock drank mud. I remember.');
    S.quests.well='open';
    return node(me==='Baruch'?'I was at this well before sunrise. Hanan thinks his goats outrank my children.':'My father dug this well clear. Baruch arrived early and thinks that makes it his.',[
      ['Baruch draws first.',()=>judge('Baruch')],['Hanan draws first.',()=>judge('Hanan')],['Draw together. One pulls, one pours.',()=>judge('share')],['Let me think.',null]]);
    function judge(x){S.choices.well=x;S.quests.well='done';deed(x==='share'?'wellShare':'wellSide');return node(x==='share'?'Together? With him? …Very well. It will be quicker, I grant you.':x===me?'Hear that? Joshua has spoken.':'So that is how it is.')}}
  function talkTo(a){
    if(a.kind==='lamb'){if(!S.quests.lamb){deed('lamb');S.quests.lamb='open'}a.lead=G.P.pos;life.say(a,'Baa!',2);G.cap('The lamb follows you. Lead it back to the pens.',4);keep();return}
    if(a.kind==='scroll'){find(a.lore);const l=LORE.find(x=>x.id===a.lore);show('A hidden scroll',node(l.title+' — '+l.text,l.flash?[['Remember it',()=>{flash(l.flash);return null}],['Keep it',null]]:[['Keep it',null]]));life.remove(a);scene.remove(a.prop);a.prop.removeFromParent();return}
    if(a.kind==='cache'){S.quests.cache='found';keep();a.prop.removeFromParent();life.remove(a);show('Something buried',node('A silver band wrapped in cloth, of Jericho’s make. Everything in that city was devoted to the Lord.',[['Take it to Eleazar.',null],['Bury it again and say nothing.',()=>{S.quests.cache='done';S.choices.cache='hidden';deed('cacheHid');return null}]]));return}
    talking=a;a.held=600;S.talks++;S.met[a.name]=true;
    const tree=TALK[a.name];
    show(a.name,tree?tree():node(chatterFor(ctxLines(),a),[
      ['What is the news?',()=>node(gossipFor(ctxLines(),a.name))],
      ['How are you faring?',reply(pick(['Tired, and glad of it. Tired means we are moving.','My feet ache. My heart is well.','I dreamed of figs. Real ones, on a tree I planted.','Better when there is bread and no alarm.']))],
      ['Peace to you.',null]]),a)}
  talkB.onclick=()=>{if(target)talkTo(target)};
  addEventListener('keydown',e=>{if(e.key.toLowerCase()==='f'&&target&&!talking&&!flashing&&!G.paused())talkTo(target)});

  /* ---------- props that can be picked up or examined ---------- */
  const glow=new THREE.MeshStandardMaterial({color:0xfff0c0,emissive:0xffb030,emissiveIntensity:1.4});
  function scrollProp(root,x,z,kind){const g=new THREE.Group();g.userData.noCollide=true;g.userData.gfx=true;
    const m=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,.5,10),kind==='cache'?new THREE.MeshStandardMaterial({color:0x8a6a44,roughness:1}):glow);m.rotation.z=1.35;m.position.y=kind==='cache'?.12:.42;m.userData.gfx=true;g.add(m);
    if(kind!=='cache'){const r=new THREE.Mesh(new THREE.RingGeometry(.34,.42,24),new THREE.MeshBasicMaterial({color:0xffc040,transparent:true,opacity:.7,side:THREE.DoubleSide,depthWrite:false}));r.rotation.x=-Math.PI/2;r.position.y=.06;g.add(r)}
    g.position.set(x,0,z);root.add(g);return g}
  function examine(kind,x,z,lore,root){
    const prop=scrollProp(root,x,z,kind);const dummy={g:new THREE.Group()};dummy.g.position.set(x,0,z);
    const a={h:dummy,name:kind==='cache'?'the disturbed earth':'the scroll',kind,lore,prop,home:{x,z},range:0,state:'idle',t:0,dur:1,clock:0,inert:true,greetT:1e9,reactT:1e9,held:0,last:{x,z}};
    life.agents.push(a);return a}

  /* ---------- people ---------- */
  function person(name,look,x,z,role,opts={},root){
    const h=human(look);const o=nav.open(x,z,.5);h.g.position.set(o.x,0,o.z);(root||scene).add(h.g);
    return life.add(h,{name,role,...opts})}
  function lamb(x,z,root){
    const g=new THREE.Group(),wool=new THREE.MeshStandardMaterial({color:0xeee6d6,roughness:1}),dark=new THREE.MeshStandardMaterial({color:0x4a3626,roughness:.9});
    const add=(geo,m,px,py,pz,sx=1,sy=1,sz=1)=>{const o=new THREE.Mesh(geo,m);o.position.set(px,py,pz);o.scale.set(sx,sy,sz);o.castShadow=true;g.add(o);return o};
    add(new THREE.IcosahedronGeometry(.28,2),wool,0,.42,0,.85,.85,1.3);add(new THREE.IcosahedronGeometry(.15,2),wool,0,.6,.38);add(new THREE.IcosahedronGeometry(.08,1),dark,0,.56,.5,.9,.9,1.2);
    for(const s of[-1,1]){add(new THREE.ConeGeometry(.045,.16,6),dark,s*.14,.66,.36).rotation.z=s*1.9;for(const t of[-1,1])add(new THREE.CylinderGeometry(.035,.03,.3,6),dark,s*.13,.15,t*.2)}
    g.userData.actor=true;g.position.set(x,0,z);root.add(g);return g}
  const animals=[];
  function sheep(x,z,root,name){const g=lamb(x,z,root);const a={h:{g},name:name||'the lamb',kind:name?'sheep':'lamb',home:{x,z},range:2,state:'idle',t:0,dur:1,clock:R()*9,inert:true,greetT:1e9,reactT:1e9,held:0,last:{x,z},speed:1};life.agents.push(a);animals.push(a);return a}
  function graze(dt){for(const a of animals){const p=a.h.g.position;a.t+=dt;a.clock+=dt;let goal=null,v=.6;
    if(a.lead){const d=Math.hypot(a.lead.x-p.x,a.lead.z-p.z);if(d>1.6){goal=a.lead;v=Math.min(4.5,d*1.4)}}
    else{if(a.t>a.dur){a.t=0;a.dur=2+R()*5;const o=R()<.6?nav.open(a.home.x+(R()-.5)*4,a.home.z+(R()-.5)*4,.3):null;a.goal=o}goal=a.goal}
    if(goal){if(!a.path||a.repath<=0){a.path=nav.path(p,goal);a.repath=.7}a.repath-=dt;const w=a.path[0];if(w){const dx=w.x-p.x,dz=w.z-p.z,d=Math.hypot(dx,dz);if(d<.2)a.path.shift();else{p.x+=dx/d*Math.min(d,v*dt);p.z+=dz/d*Math.min(d,v*dt);a.h.g.rotation.y=Math.atan2(dx,dz)}}}
    const head=goal?.6:.6-Math.max(0,Math.sin(a.clock*.9))*.22;a.h.g.children[1].position.y=head;a.h.g.children[2].position.y=head-.04;nav.move(p,.28);a.last.x=p.x;a.last.z=p.z}}

  /* ---------- the camp ---------- */
  let campRoot=null,fires=[];
  function buildCamp(root){
    const d=done(),b=GFX.Batch(),mat=(c,r=.9)=>new THREE.MeshStandardMaterial({color:c,roughness:r}),t=GFX.sandMaps();
    const floor=new THREE.Mesh(new THREE.CircleGeometry(220,64),mat(0xffffff));floor.rotation.x=-Math.PI/2;floor.position.y=-.04;GFX.ground(floor);root.add(floor);
    GFX.backdrop(root,3,false);
    const solid=(w,h,dep,m,x,y,z,ry=0)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,dep),m);o.position.set(x,y,z);o.rotation.y=ry;o.castShadow=o.receiveShadow=true;o.userData.gfx=true;root.add(o);return o};
    const linen=new THREE.MeshStandardMaterial({map:t.cloth,color:0xfff4dc,roughness:.95}),wood=new THREE.MeshStandardMaterial({map:t.wood,color:0xa57a50,roughness:.9}),stone=new THREE.MeshStandardMaterial({map:t.blocks,color:0xcbb293,roughness:.95}),bronze=mat(0x9a6a32,.4);bronze.metalness=.8;
    // court of the tent of meeting: linen curtains with one gate
    for(let i=-6;i<=6;i++){for(const [x,z,ry] of[[i*1.5,-36,0]]){solid(1.5,2.2,.12,linen,x,1.1,z,ry)}if(Math.abs(i)>1)solid(1.5,2.2,.12,linen,i*1.5,1.1,-22)}
    for(let i=0;i<10;i++)for(const x of[-9.7,9.7])solid(.12,2.2,1.4,linen,x,1.1,-22.7-i*1.4);
    for(const x of[-2.3,2.3])solid(.22,3,.22,wood,x,1.5,-22);
    solid(5,3.2,6,new THREE.MeshStandardMaterial({color:0x3b2a5c,roughness:.8}),0,1.6,-32);solid(5.4,.3,6.4,new THREE.MeshStandardMaterial({color:0x8e2a22,roughness:.8}),0,3.3,-32);
    solid(2,1.1,2,bronze,0,.55,-27);
    // well, work bench, loom, cooking place
    for(let i=0;i<10;i++){const a=i/10*TAU;solid(.7,.8,.34,stone,-13+Math.sin(a)*1.1,.4,-4+Math.cos(a)*1.1,a)}
    for(const s of[-1,1])solid(.14,2.4,.14,wood,-13+s*1.2,1.2,-4);solid(2.7,.14,.14,wood,-13,2.4,-4);
    solid(2.2,.14,1,wood,13,.95,-3);for(const s of[-1,1])solid(.14,.95,.8,wood,13+s*.9,.47,-3);solid(.6,.5,.4,mat(0x44404a,.4),11,.25,-3);
    for(const s of[-1,1])solid(.14,2,.14,wood,9+s*1,1,9);solid(2.2,.12,.12,wood,9,2,9);solid(1.8,1.2,.04,linen,9,1.3,9);
    for(const [x,z] of[[-2.6,-1],[2.6,-1],[0,-4.6],[-2,1.6],[2,1.6]])GFX.rock(b,x,z,.42,.34,.42);
    const fire=(x,z)=>{GFX.brazier(b,root,x,z);const l=new THREE.PointLight(0xff9a3a,0,14,2);l.position.set(x,2,z);root.add(l);fires.push(l)};
    fires=[];fire(0,-1.2);fire(-6,-21);fire(6,-21);fire(-18,9);fire(18,6);
    // dwellings
    for(const [x,z,ry,w] of[[-16,14,1.2,5],[16,14,-1.2,5],[-22,3,1.57,4.4],[22,2,-1.57,4.4],[-20,-10,1.3,4.4],[17,-14,-1.1,4.4],[-9,20,2.7,4.4],[10,21,-2.7,4.4],[-28,-20,1,4.4],[27,18,-2,4.4],[-27,20,2,4.4]])GFX.tent(b,x,z,ry,w,w*.85);
    for(const [x,z] of[[-10,12],[11,13],[-19,-1],[19,-6],[6,-13]])GFX.jars(b,x,z,3);
    for(const [x,z,ry] of[[-18,18,.4],[14,-6,-.5],[-6,-14,.2]])GFX.crates(b,x,z,ry);
    for(const [x,z,h] of[[-31,8,7],[31,-6,6.4],[-24,-28,6],[20,-30,7],[-12,30,6.6],[14,31,7.2],[34,24,6],[-34,-8,6.8]])GFX.palm(b,x,z,h);
    // sheep fold to the west, rocks to the east
    for(let i=0;i<=8;i++){for(const z of[-24,-15])if(!(z===-15&&i>3&&i<6))solid(1,.9,.12,wood,-24+i*1,.45,z)}for(let i=0;i<9;i++)for(const x of[-24.4,-15.6])solid(.12,.9,1,wood,x,.45,-23.5+i);
    for(const [x,z,s] of[[24,-19,1.8],[27,-23,2.2],[22,-25,1.4],[30,-15,1.6],[-33,-28,2.6],[33,8,2.4]])GFX.rock(b,x,z,s,s*.8,s);
    for(let i=0;i<150;i++){const a=R()*TAU,r=26+R()*26,x=Math.sin(a)*r,z=Math.cos(a)*r;if(i%4)GFX.grass(b,x,z,.6+R()*.6);else GFX.shrub(b,x,z,.5+R()*.4)}
    for(const [x,z] of[[-8,9],[8,9]])GFX.banner(b,root,x,z,4.6);
    // the camp remembers what has happened
    if(d>=5)for(let i=0;i<12;i++){const a=i/12*TAU;solid(.55,.9+(i%3)*.15,.45,stone,8+Math.sin(a)*2.1,.5,17+Math.cos(a)*2.1,a)}
    if(d>=6){GFX.tent(b,22,-9,-1.4,4.4,3.8);solid(.07,1.9,.07,mat(0xc81828,.6),19.8,1,-9);for(let i=0;i<9;i++)solid(.5,.28,.4,stone,5+(i%5)*.55,.15+((i/5)|0)*.28,-18,(i*.7)%1)}
    if(d>=7)for(let i=0;i<14;i++)GFX.rock(b,-8+R()*2.2,-18+R()*1.6,.5,.4,.5,null,(i/14)*.9);
    if(d>=8)for(const s of[-1,1])solid(1.2,2,.3,stone,s*3,1,-19.5);
    if(d>=10){for(let i=0;i<7;i++)solid(1.6,.22,.22,wood,-9+(i%2)*.2,.6+(i%4)*.22,6+(i%3)*.3,.2);GFX.jars(b,-7,7,3)}
    if(d>=12)for(const [x,z] of[[15,3],[16,4.4]]){const w=new THREE.Mesh(new THREE.TorusGeometry(.8,.09,8,24),wood);w.position.set(x,.8,z);w.rotation.y=.8;w.userData.gfx=true;root.add(w)}
    if(d>=14)for(let i=0;i<12;i++)solid(.3,1.2,.3,stone,-11+i*2,.6,27);
    b.flush(root);
  }
  function populate(root){
    const d=done();animals.length=0;
    const n=(name,look,x,z,role,o)=>person(name,look,x,z,role,o,root);
    n('Caleb',{variant:'brute',lod:true,skin:0x8e5a3c,tunic:0x5a3b1e,armor:0x6a5a44,cape:0x2f4a2a,hair:0x8a7a6a,beard:0x9a8a7a,longBeard:true},4,3,'elder');
    n('Eleazar',{...LOOK.old(),tunic:0xe8e0cc,sash:0x2c4f8a,hair:0x8a7a6a},2,-20,'priest',{range:5});
    n('Phinehas',{...LOOK.soldier(),tunic:0xe8e0cc},-4,-20,'guard',{range:6});
    n('Achsah',{...LOOK.woman(),tunic:0x2f6a8a},10,8,'worker',{range:6});
    n('Othniel',LOOK.soldier(),15,-1,'guard',{range:8});
    n('Mira',LOOK.woman(),-14,-12,'villager',{range:5});n('Tovi',LOOK.child(),-12,-11,'child',{range:8});
    n('Baruch',LOOK.man(),-11,-3,'worker',{range:4});n('Hanan',LOOK.man(),-11,-6,'worker',{range:4});
    n('Tirzah',{...LOOK.woman(),hair:0xc8c0b4,tunic:0x6a5d7c},-2,3,'elder',{range:3});
    n('Dodai',LOOK.man(),11,-4,'worker',{range:3});
    if(d>=6){n('Rahab',{variant:'woman',lod:true,skin:0xac7652,tunic:0x7a2a55,long:true,sash:0xc99a45,cape:0xa02a22,hair:0x140a06,longHair:true},19,-8,'villager',{range:5});n('Salmon',LOOK.man(),17,-7,'worker',{range:6})}
    for(const [name,k,x,z,role] of[['Weaver','woman',8,8,'worker'],['Water carrier','woman',-9,-1,'villager'],['Smith','man',12,-1,'worker'],['Elder of Reuben','old',-3,-3,'elder'],['Cook','woman',3,-3,'worker'],['Young soldier','soldier',0,11,'guard'],['Shepherd','man',-18,-13,'worker'],['Girl with a drum','child',6,1,'child'],['Boy with a sling','child',-6,8,'child'],['Potter','man',-8,14,'worker']])n(name,LOOK[k](),x,z,role,{range:9});
    if(d>=10){n('Gibeonite woodcutter',LOOK.man(),-9,5,'worker',{range:6});n('Gibeonite water drawer',LOOK.man(),-12,-1,'worker',{range:6})}
    sheep(-21,-20,root,'a ewe');sheep(-19,-18,root,'a ram');sheep(-17,-21,root,'a ewe');
    if(S.quests.lamb!=='done')sheep(26,-16,root);else sheep(-18,-19,root,'Jericho the lamb');
    const spots={song:[-24,19],manna:[-30,-23],passover:[25,19],bronze:[9,-34],stones:[29,-19],cord:[25,-7]};
    for(const [id,[x,z]] of Object.entries(spots))if(!S.lore[id]&&id!=='song'&&(id!=='cord'||d>=6)){const o=nav.open(x,z,.5);examine('scroll',o.x,o.z,id,root)}
    if(d>=6&&!S.choices.cache&&S.quests.cache!=='found'){const o=nav.open(-29,12,.5);examine('cache',o.x,o.z,null,root)}
  }

  /* ---------- hours of the day ---------- */
  const SKY={morning:[0x3f74c0,0xf3cfa4,0xffd9a8,2.9,.85],day:[0x1f63bd,0xaed2f0,0xfff0d4,3.3,.95],evening:[0x3a4a86,0xf2a070,0xffa25e,2.3,.8],night:[0x040a22,0x1c2a52,0x8fa8ff,.75,.42]};
  let lit=null;
  function applyHour(force){const k=tod();if(k===lit&&!force)return;lit=k;G.light(...SKY[k]);for(const l of fires)l.intensity=k==='night'?55:k==='evening'?25:0;clock.textContent='Gilgal · '+k[0].toUpperCase()+k.slice(1)}

  /* ---------- small happenings ---------- */
  let eventT=14,eventN=0;
  function happening(){
    const folk=life.agents.filter(a=>!a.inert&&!a.held&&!a.lead&&a.state!=='sleep'&&a.h.g.visible);if(folk.length<4)return;
    const kind=['argument','rumour','celebration','trumpet'][eventN++%4],a=pick(folk);
    const near=(x,max)=>folk.filter(o=>o!==x&&o.h.g.position.distanceTo(x.h.g.position)<max).sort((p,q)=>p.h.g.position.distanceTo(x.h.g.position)-q.h.g.position.distanceTo(x.h.g.position));
    if(kind==='argument'){const b=near(a,9)[0];if(!b)return;life.argue(a,b);life.say(a,pick(['That was my peg!','You took the last of the oil.','Your goat ate my barley!','I was here first.']),4);setTimeout(()=>b.bubble!==undefined&&life.say(b,pick(['It was lying in the path!','You owe me from the wilderness.','Then tie up your barley.','Ask anyone!']),4),1800)}
    else if(kind==='rumour'){const b=near(a,14)[0];if(!b)return;life.go(a,b.h.g.position.x+1,b.h.g.position.z);a.state='walk';a.t=0;a.dur=9;life.say(a,'Have you heard? '+gossipFor(ctxLines(),a.name),5)}
    else if(kind==='celebration'){const group=[a,...near(a,13).slice(0,4)];for(const x of group)life.set(x,'cheer',5+R()*3);life.say(a,done()>0?pick(['The Lord has done great things!','Sing! We are still here!','To the walls that fell!']):'Sing! Soon we cross!',4);G.sound()}
    else{G.sound();for(const x of folk)if(R()<.55)life.set(x,'pray',4+R()*3);G.cap('The trumpet sounds from the tent of meeting. The camp pauses.',4)}}

  /* ---------- chapters: townsfolk and the story cast ---------- */
  let folkKey='',castKey='',folkGroup=null;
  function chapterFolk(){
    const id=G.campaign().id,key=G.mode()+id;
    if(key!==folkKey||!folkGroup?.parent){folkKey=key;life.clear();castKey='';folkGroup=new THREE.Group();G.chapterRoot.add(folkGroup);
      for(const [i,[k,x,z,role]] of [['woman',-8,16,'villager'],['man',9,17,'worker'],['old',-11,8,'elder'],['child',7,22,'child'],['man',11,3,'villager'],['woman',-10,-6,'villager']].entries()){
        const name={woman:'Woman of Israel',man:'Man of Israel',old:'Elder of Israel',child:'Child'}[k];const a=person(name,LOOK[k](),x,z,role,{range:6,id:'folk'+i},folkGroup);a.folk=true}
      const o=nav.open(-20,-12,.5),lid='ch'+id;if(LORE.some(l=>l.id===lid)&&!S.lore[lid])examine('scroll',o.x,o.z,lid,folkGroup)}
    const cast=G.cast(),ck=key+cast.length+(cast[0]?cast[0].g.uuid:'');
    if(ck!==castKey){castKey=ck;for(const a of life.agents.filter(a=>a.cast))life.remove(a);
      const names=G.castNames(id);cast.forEach((h,i)=>{if(life.agents.some(a=>a.h===h))return;const a=life.add(h,{name:h.o.who||names[i]||'Man of Israel',role:'cast',range:5,anchored:true,owned:false,face:h.g.rotation.y});a.cast=true;a.posted=id===1||id===5})}}
  function marchFolk(){
    if(folkKey==='march')return;folkKey='march';life.clear();
    [['woman',-12,47],['man',-7,50],['old',-2,52],['child',3,49],['man',8,51],['woman',13,46],['child',16,44],['man',20,46]].forEach(([k,x,z],i)=>person({woman:'Woman of Israel',man:'Man of Israel',old:'Elder of Israel',child:'Child'}[k],LOOK[k](),x,z,i%3?'villager':'worker',{range:4}));}

  /* ---------- per frame ---------- */
  let lastMode='';
  function enter(){
    inCamp=true;folkKey='camp';life.clear();
    const root=G.chapterRoot;campRoot=root;buildCamp(root);G.rebuild();populate(root);lit=null;applyHour(true);
    G.cap(done()?'The camp at Gilgal. People will speak of what you have done.':'The camp at Gilgal. Walk among the people; press Talk when you are near.',5)}
  function leave(){inCamp=false;folkKey='';castKey='';animals.length=0;life.clear();close();clock.style.display=talkB.style.display='none';fb.style.display='none';flashing=null}

  function update(dt,time){
    const mode=G.mode(),phase=G.phase(),busy=G.cinematic(),fighting=G.enemies.some(e=>!e.dead);
    if(mode==='camp'){
      S.hour=(S.hour+dt/300)%1;applyHour();if((eventT-=dt)<=0){eventT=16+R()*16;happening()}
      clock.style.display='';
      for(const a of life.agents){if(a.name==='Tirzah'&&night()&&S.choices.tirzah==='promised'){const kids=life.agents.filter(k=>k.role==='child');kids.forEach((k,i)=>{if(k.state!=='sit'&&k.state!=='walk'){const p=a.h.g.position,x=p.x+Math.sin(i*1.3)*1.6,z=p.z+Math.cos(i*1.3)*1.6;if(k.h.g.position.distanceTo(p)>2.6){if(life.go(k,x,z)){k.state='walk';k.t=0;k.dur=12}}else life.set(k,'sit',20)}})}}
      const lost=life.agents.find(a=>a.kind==='lamb');
      if(lost&&lost.lead&&Math.hypot(lost.h.g.position.x+20,lost.h.g.position.z+17)<6.5){lost.lead=null;lost.home={x:-20,z:-19};lost.kind='sheep';lost.name='Jericho the lamb';S.quests.lamb='done';deed('lambFound');find('passover');G.cap('The lamb is home. Tovi will sleep tonight.',5);const m=life.agents.find(a=>a.name==='Mira');if(m)life.say(m,'You found him! Bless you!',5)}}
    else{
      if(inCamp)leave();
      if(mode==='campaign')chapterFolk();
      else if(mode==='story'&&phase==='march')marchFolk();
      else if(folkKey){folkKey='';castKey='';life.clear()}}
    // townsfolk withdraw from a fight; story actors stay
    for(const a of life.agents){if(a.folk)a.h.g.visible=!fighting;if(a.cast)a.external=busy||a.h.hold>time}
    graze(dt);
    life.update(dt,{player:G.P.pos,night:night(),quiet:busy||!!talking||!!flashing,gossip:a=>gossipFor(ctxLines(),a.name),chatter:a=>chatterFor(ctxLines(),a),pathing:true},time);
    // the Talk button
    target=null;
    if(!busy&&!fighting&&!talking&&!flashing&&!G.paused()&&['camp','march','battle'].includes(phase)){
      let best=2.7;for(const a of life.agents){if(!a.h.g.visible||a.kind==='sheep'||(a.kind==='lamb'&&a.lead))continue;const d=a.h.g.position.distanceTo(G.P.pos);if(d<best){best=d;target=a}}}
    talkB.style.display=target?'':'none';if(target){const label=target.kind==='scroll'?'Read the scroll':target.kind==='cache'?'Examine the ground':target.kind==='lamb'?'Call the lamb':'Talk · '+target.name;if(talkB.textContent!==label)talkB.textContent=label}
    if(talking||flashing){G.input.x=G.input.z=0;if(fighting)close()}
  }
  function idle(hide){if(hide){talkB.style.display=clock.style.display='none';close()}}

  return{update,enter,leave,journal,deed,idle,close,talkTo,show,flash,state:S,get target(){return target},get talking(){return !!(talking||flashing)},
    chapterDone(id){deed('chapter'+id)}};
}
