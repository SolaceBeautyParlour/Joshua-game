/* Words of the world: ambient talk, gossip, secrets and remembrances. Scripture references point to the
   events; the wording is an original paraphrase. */
const pick=a=>a[(Math.random()*a.length)|0];

export const LORE=[
 {id:'manna',title:'A sealed jar of manna',text:'A portion was kept before the Lord so later generations would see what fed them in the wilderness (Exodus 16:32–34). The daily manna stopped when Israel ate the produce of Canaan (Joshua 5:12).'},
 {id:'passover',title:'The lamb and the doorposts',text:'On the night they left Egypt, each household marked its doorway and ate in haste (Exodus 12). Israel kept the Passover again at Gilgal (Joshua 5:10).',flash:'passover'},
 {id:'bronze',title:'A captain with a drawn sword',text:'Near Jericho, Joshua met a figure holding a sword and asked whose side he was on. The answer was neither; he had come as commander of the Lord’s army (Joshua 5:13–15).'},
 {id:'stones',title:'Twelve stones from the riverbed',text:'They were set up so that when children asked what the stones meant, someone would tell them how the Jordan stopped (Joshua 4).'},
 {id:'cord',title:'A scarlet thread',text:'Rahab tied it in the window as the scouts had agreed (Joshua 2:18–21). Matthew’s genealogy names her as the mother of Boaz (Matthew 1:5).',flash:'cord'},
 {id:'song',title:'Tirzah’s song',text:'“Sing to the Lord, for he has triumphed gloriously” is the refrain Miriam led beside the sea (Exodus 15:21).'},
 ...[['ch1','Rephidim','The place was also called Massah and Meribah, testing and quarrelling (Exodus 17:7).'],
  ['ch2','The sons of Anak','The scouts said they seemed like grasshoppers beside them (Numbers 13:33). Caleb saw the same men and drew a different conclusion.'],
  ['ch3','A new name','Moses changed Hoshea’s name to Joshua (Numbers 13:16).'],
  ['ch4','Flax on the roof','Rahab hid the two men under stalks of flax laid out to dry (Joshua 2:6).'],
  ['ch5','Harvest flood','The Jordan was overflowing its banks when the priests stepped into it (Joshua 3:15).'],
  ['ch7','Thirty-six men','The first attack on Ai failed, and Israel’s courage melted (Joshua 7:5).'],
  ['ch8','Uncut stones','The altar on Ebal was built of stones no iron tool had shaped (Joshua 8:31).'],
  ['ch9','Mouldy bread','The Gibeonites made a short journey look long, and the leaders did not ask the Lord (Joshua 9:14).'],
  ['ch10','The long day','Joshua 10:13 cites an older collection, the Book of Jashar.'],
  ['ch11','Caleb’s mountain','At eighty-five Caleb asked for the hill country where the giants lived (Joshua 14:10–12).'],
  ['ch12','Hazor','The account says Hazor had been the head of those kingdoms (Joshua 11:10).'],
  ['ch13','The tent at Shiloh','The tent of meeting was set up at Shiloh (Joshua 18:1).'],
  ['ch14','A stone under the oak','Joshua set up a large stone at Shechem as a witness (Joshua 24:26–27).']].map(([id,title,text])=>({id,title,text}))];

export const FLASH={
 moses:{title:'Moab',lines:['His hand on your head, heavier than you expected.','“Be strong and courageous,” he said, in front of everyone, so you could never pretend he had not.','Then he went up the mountain alone. He did not look back, because he was looking west.']},
 eshcol:{title:'The valley of Eshcol',lines:['Two men and one pole, and the cluster swinging between them.','Ten voices saying: giants. Two saying: fruit.','That night the whole camp wept, and you and Caleb tore your clothes.']},
 sea:{title:'The sea',lines:['My mother’s hand was wet. Behind us, wheels. Ahead, water and nowhere to put my feet.','Then the wind, all night. In the morning there was a road where the fish had been.','On the far side the women took up drums. I could not stop crying, and I could not stop dancing.']},
 passover:{title:'The night in Egypt',lines:['Sandals on. Staff in hand. Bread that had no time to rise.','A mark on the doorposts, and a long silence in the dark.','Then a cry across Egypt, and someone saying: now. Go now.']},
 cord:{title:'A window in the wall',lines:['A rope paying out into the night, two men on the end of it.','“Tie this red cord in the window,” they said.','For seven days she listened to trumpets and did not take it down.']}};

const TIME={
 morning:['The dew is off already. Up, up.','I dreamed of leeks. Egypt will not leave me alone.','First water of the day is the sweetest.'],
 day:['Shade is worth more than silver at this hour.','Mind the goats.','These sandals will not last another march.','Has anyone seen my grinding stone?'],
 evening:['The fires smell of barley tonight.','Sit, the day is nearly spent.','My children want the story of the sea again.'],
 night:['Speak softly, the little ones are asleep.','So many stars. He told Abraham to count them.','The watch changes soon.']};
const STAGE=[
 [0,'When will we cross? My tent has not stayed in one place since I was born.'],[2,'Forty years because we were afraid. Never again, I tell myself.'],
 [3,'I still look for Moses at the door of the tent.'],[5,'We walked on the bed of the Jordan. My feet were dry. Dry!'],
 [6,'I hear Jericho’s stones still, when the camp is quiet.'],[7,'Thirty-six men did not come back from Ai the first time. I knew two.'],
 [8,'Every word of the law was read. Even the children stood.'],[9,'Those Gibeonites and their mouldy bread. We should have asked.'],
 [10,'They say the sun itself waited.'],[11,'The south is quiet. I do not yet trust quiet.'],[13,'Soon each family will have its own ground. Imagine a door that stays put.'],[14,'As for me and my house, we will serve the Lord.']];
export function chatterFor(s){
  const stage=STAGE.filter(x=>x[0]<=s.done).slice(-2).map(x=>x[1]);
  return Math.random()<.5?pick(TIME[s.tod]||TIME.day):pick(stage)}
const DEED={
 defended:'Joshua himself spoke up for the woman from Jericho.',wellShare:'Baruch and Hanan are drawing water together. Joshua’s doing.',
 wellSide:'Joshua took a side at the well. One man is still sulking.',lambFound:'The commander of Israel went looking for a child’s lamb!',
 cacheTold:'Something from Jericho was handed to the priest. Joshua brought it himself.',cacheHid:'People say someone has been digging by the western tents.',
 tirzah:'Joshua sat an hour with old Tirzah, listening.',lore:'Joshua has been poring over old scrolls.'};
export function gossipFor(s){
  for(const d of s.deeds){if(DEED[d]&&Math.random()<.55)return DEED[d];const m=/^chapter(\d+)/.exec(d);
    if(m&&Math.random()<.7)return ['We beat Amalek. Moses’ arms nearly gave out!','The scouts are back, and Joshua stood against the crowd.','Joshua leads us now.','Two men went into Jericho and came out alive.','The Jordan stopped for us!','Jericho’s walls fell flat!','Ai is taken, after all that.','The law was read at Ebal.','We are bound to Gibeon now, like it or not.','Joshua asked the sun to stand still!','The southern kings are finished.','The northern chariots are burned.','The lots are cast at Shiloh.','We renewed the covenant at Shechem.'][m[1]-1]}
  if(s.choices.lambRefused&&Math.random()<.15)return 'Mira says Joshua is too great for lambs.';
  return pick(s.done<1?['That is Joshua, Moses’ right hand.','Peace, Joshua.','They say he does not sleep before a march.']:['Peace to you, Joshua!','There he is.','Lead on, we are with you.','You look as if you need bread and a nap.'])}
