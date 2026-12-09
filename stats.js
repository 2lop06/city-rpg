const statNames={vit:'체력',wil:'정신력',str:'근력',agi:'민첩',int:'지력',cha:'매력'};
const baseStats=()=>Object.fromEntries(Object.keys(statNames).map(k=>[k,5]));
function normalizeStats(){if(!s.stats||!Number.isFinite(s.stats.vit)){const old=s.stats||{};s.stats=baseStats();s.growth={str:Math.max(0,(old.전투||2)-2),int:Math.max(0,(old.관찰||2)-2),cha:Math.max(0,(old.협상||1)-1)};}s.growth??={};}
function totalStats(records){normalizeStats();if(!records){normalizeEquipment();records=s.loadout;}const t={...s.stats};for(const k of Object.keys(statNames))t[k]+=s.growth[k]||0;for(const {id} of records)for(const [k,v] of Object.entries(gear[id]?.stats||{}))t[k]+=v;return t;}
function statEffects(t=totalStats()){return {hp:100+(t.vit-5)*10,sp:100+(t.wil-5)*10,attack:4,attackMultiplier:Math.max(.25,1+(t.str-5)*.05),speed:1+(t.agi-5)*.04,cd:Math.max(.5,1-(t.int-5)*.03),enemy:Math.max(.8,1-(t.cha-5)*.01)};}
function maxResource(k){return 100;}
function syncResources(){for(const k of ['hp','sp'])s[k]=clamp(s[k],0,maxResource(k));}
function chance(test){return Math.round(clamp((test.base??50)+(testValue(test)-(test.target??5))*(test.step??10),5,95));}
function choiceLabel(c){let t=c.text;if(c.req?.stat)t+=` [${statNames[c.req.stat]} ${c.req.min} 이상]`;if(c.req?.stats)t+=' ['+Object.entries(c.req.stats).map(([k,v])=>statNames[k]+' '+v+' 이상').join(' / ')+']';if(c.test)t+=` [${testLabel(c.test)} · 성공 ${chance(c.test)}%]`;return t+(allowed(c.req)?'':' [조건 부족]');}
for(const [id,stats] of Object.entries({implant:{str:3},arm:{str:4},legs:{agi:4},reflex:{agi:3},lens:{int:2},armor:{vit:2},fullArmor:{vit:4},fullBody:{vit:5,str:6,agi:5},mind:{wil:2},charm:{wil:2},helmet:{vit:1},rapier:{agi:1},egoCore:{wil:3}}))gear[id].stats=stats;
// Existing story gates are converted to the new scale.
for(const e of events)for(const c of e.choices){if(c.req?.stat==='관찰'){c.req.stat='int';c.req.min=5;}if(c.req?.stat==='협상'){c.req.stat='cha';c.req.min=c.req.min===4?8:6;}}
events.find(e=>e.id==='ambush').choices.push({text:'습격자를 따돌리고 골목을 주파한다',test:{stat:'agi',target:5,base:55,step:8},result:'당신은 골목 사이로 빠르게 사라졌다.',fx:{},fail:{result:'발목을 붙잡혀 넘어졌다. 간신히 몸을 빼냈다.',fx:{hp:-12}}});
events.find(e=>e.id==='ambush').choices.push({text:'힘으로 길을 막은 장애물을 밀어낸다',req:{stat:'str',min:8},result:'장애물을 밀어내고 길을 열었다.'});
for(const [id,title,story,k] of [['trainStr','낡은 훈련장','은퇴한 해결사가 짧은 근력 훈련을 제안한다.','str'],['trainWil','고요한 방','낯선 상담자가 마음을 다스리는 방법을 알려준다.','wil'],['trainCha','거리의 이야기꾼','노련한 이야기꾼이 사람의 마음을 읽는 법을 알려준다.','cha'],['trainVit','기초 체력 훈련','은퇴한 해결사가 지구력 훈련을 제안한다.','vit'],['trainAgi','좁은 골목의 훈련','배달원이 빠르게 장애물을 넘는 법을 가르친다.','agi'],['trainInt','버려진 교본','낡은 기술 교본을 발견했다.','int']])events.push({id,title,story,choices:[{text:'시간을 들여 배운다',req:{notFlag:id},result:statNames[k]+'이 영구적으로 1 증가했다.',fx:{flag:id,stats:{[k]:1}}},{text:'떠난다',result:'다시 길을 나섰다.'}]});

function testValue(test){const t=totalStats();if(!test.stats)return t[test.stat];const pairs=Object.entries(test.stats);return pairs.reduce((n,[k,w])=>n+t[k]*w,0)/pairs.reduce((n,[k,w])=>n+w,0)}
function testLabel(test){return test.stats?Object.keys(test.stats).map(k=>statNames[k]).join(' + '):statNames[test.stat]}
function weaponHandling(g,t){return g.handling?Math.max(.6,1-Math.max(0,g.handling-t.str)*.05):1}
Object.assign(gear.hammer,{requirements:{str:7},handling:12});Object.assign(gear.fullBody,{requirements:{vit:7}});Object.assign(gear.fullArmor,{requirements:{str:7},});Object.assign(gear.mind,{requirements:{wil:6}});Object.assign(gear.rapier,{requirements:{agi:6}});
function requirementDetails(g){return [...(g.requirements?['착용 조건: '+Object.entries(g.requirements).map(([k,v])=>statNames[k]+' '+v+' 이상').join(' / ')]:[]),...(g.handling?['권장 근력 '+g.handling+' · 부족한 1당 공격력 및 공격 속도 5% 감소 (최대 40%)']:[])]}
function equipRequirement(id,p,source=null){const g=gear[id];if(!g)return '장비 없음';const remaining=s.loadout.filter(x=>x!==source&&!conflicts(p,id).includes(x));const capacity=capacityReason(id,p,remaining);if(g.fixed||capacity)return capacity||"자동 장착 전용";const t=totalStats(remaining);const req=Object.entries(g.requirements||{}).filter(([k,v])=>t[k]<v).map(([k,v])=>statNames[k]+' '+v+' 필요 (현재 '+t[k]+')');return [...req,...incompatible([...remaining,{id,slots:p}])].join(' / ')}
const ambush=events.find(e=>e.id==='ambush');ambush.choices.push({text:'상대의 시선을 읽고 사각으로 빠져나간다',test:{stats:{agi:1,int:1},target:5,base:45,step:9},result:'빈틈을 읽어 무사히 빠져나왔다.',fx:{},fail:{result:'움직임을 간파당해 몸싸움이 벌어졌다.',battle:'thug',fx:{}}},{text:'일거리를 제안해 적대감을 누그러뜨린다',req:{stat:'cha',min:8},result:'그는 제안을 받아들여 길을 열었다.',fx:{rep:['조직',1]}});
events.find(e=>e.id==='wing').choices.push({text:'정신을 집중해 상자의 속삭임을 견딘다',test:{stat:'wil',target:5,base:50,step:10},next:'wingOpen',fail:{result:'속삭임에 압도되어 물러났다.',fx:{sp:-15}}});
events.find(e=>e.id==='assoc').choices.push({text:'고급 전술 훈련에 참가한다',req:{stats:{int:6,agi:6},notFlag:'advancedTraining'},result:'전술과 움직임을 익혔다.',fx:{flag:'advancedTraining',stats:{int:1,agi:1}}});
