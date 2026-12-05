const statNames={vit:'체력',wil:'정신력',str:'근력',agi:'민첩',int:'지력',cha:'매력'};
const baseStats=()=>Object.fromEntries(Object.keys(statNames).map(k=>[k,5]));
function normalizeStats(){if(!s.stats||!Number.isFinite(s.stats.vit)){const old=s.stats||{};s.stats=baseStats();s.growth={str:Math.max(0,(old.전투||2)-2),int:Math.max(0,(old.관찰||2)-2),cha:Math.max(0,(old.협상||1)-1)};}s.growth??={};}
function totalStats(records){normalizeStats();if(!records){normalizeEquipment();records=s.loadout;}const t={...s.stats};for(const k of Object.keys(statNames))t[k]+=s.growth[k]||0;for(const {id} of records)for(const [k,v] of Object.entries(gear[id]?.stats||{}))t[k]+=v;return t;}
function statEffects(t=totalStats()){return {hp:100+(t.vit-5)*10,sp:100+(t.wil-5)*10,attack:4+(t.str-5)*2,speed:1+(t.agi-5)*.04,cd:Math.max(.5,1-(t.int-5)*.03),enemy:Math.max(.8,1-(t.cha-5)*.01)};}
function maxResource(k){return statEffects()[k];}
function syncResources(){for(const k of ['hp','sp'])s[k]=clamp(s[k],0,maxResource(k));}
function chance(test){return clamp((test.base??50)+(totalStats()[test.stat]-(test.target??5))*(test.step??10),5,95);}
function choiceLabel(c){let t=c.text;if(c.req?.stat)t+=` [${statNames[c.req.stat]} ${c.req.min} 이상]`;if(c.test)t+=` [${statNames[c.test.stat]} · 성공 ${chance(c.test)}%]`;return t+(allowed(c.req)?'':' [조건 부족]');}
for(const [id,stats] of Object.entries({implant:{str:3},arm:{str:4},legs:{agi:4},reflex:{agi:3},lens:{int:2},armor:{vit:2},fullArmor:{vit:4},fullBody:{vit:5,str:6,agi:5},mind:{wil:2},charm:{wil:2},helmet:{vit:1},rapier:{agi:1},egoCore:{wil:3}}))gear[id].stats=stats;
// Existing story gates are converted to the new scale.
for(const e of events)for(const c of e.choices){if(c.req?.stat==='관찰'){c.req.stat='int';c.req.min=5;}if(c.req?.stat==='협상'){c.req.stat='cha';c.req.min=c.req.min===4?8:6;}}
events.find(e=>e.id==='ambush').choices.push({text:'습격자를 따돌리고 골목을 주파한다',test:{stat:'agi',target:5,base:55,step:8},result:'당신은 골목 사이로 빠르게 사라졌다.',fx:{xp:10},fail:{result:'발목을 붙잡혀 넘어졌다. 간신히 몸을 빼냈다.',fx:{hp:-12}}});
events.find(e=>e.id==='ambush').choices.push({text:'힘으로 길을 막은 장애물을 밀어낸다',req:{stat:'str',min:8},result:'장애물을 밀어내고 길을 열었다.'});
for(const [id,title,story,k] of [['trainStr','낡은 훈련장','은퇴한 해결사가 짧은 근력 훈련을 제안한다.','str'],['trainWil','고요한 방','낯선 상담자가 마음을 다스리는 방법을 알려준다.','wil'],['trainCha','거리의 이야기꾼','노련한 이야기꾼이 사람의 마음을 읽는 법을 알려준다.','cha'],['trainVit','기초 체력 훈련','은퇴한 해결사가 지구력 훈련을 제안한다.','vit'],['trainAgi','좁은 골목의 훈련','배달원이 빠르게 장애물을 넘는 법을 가르친다.','agi'],['trainInt','버려진 교본','낡은 기술 교본을 발견했다.','int']])events.push({id,title,story,choices:[{text:'시간을 들여 배운다',req:{notFlag:id},result:statNames[k]+'이 영구적으로 1 증가했다.',fx:{flag:id,stats:{[k]:1}}},{text:'떠난다',result:'다시 길을 나섰다.'}]});
