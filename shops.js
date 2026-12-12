// Workshop inventories are independent of the encounter engine.
const workshops={
 alleySteel:{name:'흑철 공방',area:'backstreet',type:'무기',desc:'출혈과 진동을 중심으로 한 실전 무기.',items:['blade','hammer','bioBlade']},
 alleyBody:{name:'이음새 공방',area:'backstreet',type:'의체',desc:'수리와 교체가 쉬운 전투용 의체.',items:['arm','legs','syncBlade','neuralKnife']},
 alleyClinic:{name:'골목 신경 시술소',area:'backstreet',type:'강화 시술',desc:'근력 강화와 응급 처치.',items:['implant','med','tea']},
 alleyCloth:{name:'회색 실 공방',area:'backstreet',type:'의복',desc:'일상 작업과 골목 전투를 위한 보호 장비.',items:['pants','helmet','armor']},
 nestHeat:{name:'백열 공방',area:'nest',type:'무기',desc:'열과 전력을 이용하는 정밀 무기.',items:['fire','shock','powerBlade','impactCannon']},
 nestPrecision:{name:'유리침 공방',area:'nest',type:'무기',desc:'정밀 관통 및 정신 교란 장비.',items:['rapier','mind']},
 nestBody:{name:'은맥 공방',area:'nest',type:'의체',desc:'고급 전신 의체와 정밀 감각 장치.',items:['fullBody','lens']},
 nestClinic:{name:'청명 시술소',area:'nest',type:'강화 시술',desc:'반사 신경과 감각 강화, 의료 물품.',items:['reflex','nestSense','med','tea']},
 nestCloth:{name:'금사 공방',area:'nest',type:'의복',desc:'고급 방호복과 보호 장치.',items:['fullArmor','charm','nestCoat']}
};
Object.assign(gear,{nestSense:{name:'감각 처리 강화 시술',price:26000,slot:'implant',bodyType:'treatment',placements:[['eyes']],stats:{agi:2,int:1}},nestCoat:{name:'금사 경량 방호 코트',price:32000,slot:'armor',placements:[['top']],def:8,stats:{agi:1},passive:passive('경량 직조','받는 피해 5% 감소',{damageTaken:.95})}});
function marketId(area){return 'market_'+area;}
for(const area of ['backstreet','nest']){
 const id=marketId(area),nest=area==='nest';
 root({id,title:nest?'둥지의 공방 거리':'뒷골목의 공방 거리',gate:{area},weight:5,activity:10,story:nest?'정돈된 상업 거리에는 공방의 간판과 진열장이 늘어서 있다. 각 공방은 서로 다른 기술을 내세우고 있다.':'좁은 골목 사이로 금속을 두드리는 소리와 기계의 진동이 들린다. 여러 공방이 한곳에 모여 있다.',choices:[]});
 for(const [k,w] of Object.entries(workshops).filter(([,w])=>w.area===area))put({id:'workshop_shop_'+k,title:w.name,story:w.desc,choices:[]});
}
function marketScreen(){
 const area=s.zones.area,id=s.event,entry=Object.entries(workshops).find(([k,w])=>id==='workshop_shop_'+k&&w.area===area);
 if(id!==marketId(area)&&!entry)return false;
 if(s.phase!=='event')return false;
 if(!entry){const box=choices();for(const [k,w] of Object.entries(workshops).filter(([,w])=>w.area===area)){const card=el('div',null,box,'item-card');el('strong',w.name+' · '+w.type,card);el('p',w.desc,card,'muted');btn('공방에 들어간다',()=>{s.event='workshop_shop_'+k;record(w.name+' 방문')},false,card);}actionButton('숙소에서 휴식 · 3,000 안',()=>{effect({money:-3000,hp:45,sp:35});line('숙소에서 잠시 쉬었다.')},s.money<3000?'숙박비 부족':'',box);btn('상점가를 떠난다',()=>{line('공방 거리를 벗어났다.');finish()},false,box);return true;}
 const [k,w]=entry;el('p',w.desc,screen,'muted');btn('상점가로 돌아간다',()=>{s.event=marketId(area)});for(const item of w.items){const g=gear[item],price=Math.round(g.price*(s.rep.사무소>=5?.9:1));const card=el('div',null,screen,'item-card');el('strong',g.name,card);placementInfo(g,card);renderItemDetails(g,card);if(g.description)el('p',g.description,card,'muted');el('small','보유 '+count(item)+'개',card);const limit=!['med','tea'].includes(item)&&count(item)>=(g.placements?.length>1?2:1);actionButton('구매 · '+price.toLocaleString()+' 안',()=>{if(s.phase!=='event'||s.event!=='workshop_shop_'+k||s.zones.area!==w.area||s.money<price||(!['med','tea'].includes(item)&&count(item)>=(g.placements?.length>1?2:1)))return;s.money-=price;add(item);record(w.name+' · '+g.name+' 구매');},s.money<price?(price-s.money).toLocaleString()+' 안 부족':limit?'보유 한도 도달':'',card);}return true;
}
