// 섕크 협회 — 결투 계약·규정·제식 장비. 의뢰의 종류와 생결/생사결 규칙은 독립적으로 저장한다.
const cinqDuelModes = {
    nonlethal:{name:'생결',rule:'어느 한쪽의 전투 체력이 최대치의 50% 이하가 되는 즉시 판정한다.'},
    lethal:{name:'생사결',rule:'기존 전투와 동일하게 체력이 0이 되는 쪽이 패배한다.'}
};
function cinqMarkContract(c, forcedMode) {
    if(c.association!=='assoc_cinq'||c.type!==FIXER_DUEL||c.cinqMode) return c;
    c.cinqMode=forcedMode || (Math.random()<.35?'lethal':'nonlethal');
    if(c.cinqMode==='lethal')c.money=Math.round(c.money*1.3/100)*100;
    return c;
}
function cinqMode(c) {return cinqDuelModes[c?.cinqMode];}
function cinqDuelEvents(c) {
    const mode=cinqMode(c);
    if(!mode)return false;
    put({id:'fixer_task_start',title:'결투 공증 · '+mode.name,
        story:'의뢰인이 서명한 문서가 '+c.place+'의 입회인에게 전달되었다. 당신은 이번 분쟁에서 의뢰인을 대리한다. 입회인은 양측의 동의와 결투 규정을 먼저 확인한다. 승패는 계약에 남지만, 그 결과를 받아들이는 것은 당사자들의 몫이다.\n\n'+mode.rule,
        choices:[{text:'규정을 확인하고 공증에 서명한다',fx:{fixerResult:'stage'},activity:10,result:'입회인은 양측의 서명이 일치하는지 확인하고 결투의 개시를 승인했다.'}]});
    put({id:'fixer_task_end',title:'결투장 · '+mode.name,
        story:'정해진 장소에서 상대가 모자를 벗어 인사한다. 입회인의 목소리가 두 해결사 사이를 가른다. 이제 계약서 위의 문장은 두 사람의 승패로 결정된다.\n\n'+mode.rule,
        choices:[{text:mode.name+'을 시작한다',battle:'fixerDuelEnemy'+c.d,cinqContract:c.id,cinqMode:c.cinqMode,activity:20,fx:{fixerResult:'win'},failFx:{fixerResult:'fail'},result:'입회인이 당신의 승리를 공증했다. 의뢰인의 대리 계약이 이행되었다.'}]});
    return true;
}
function cinqAttachBattle(b,choice) {
    const c=fixerState().active;
    if(!cinqMode(c)||choice.cinqContract!==c.id||choice.battle!=='fixerDuelEnemy'+c.d||s.event!=='fixer_task_end')return;
    b.cinqMode=c.cinqMode;
    blog(b,'섕크 협회 · '+cinqMode(c).name+' · '+cinqMode(c).rule);
}
function cinqHalf(b,u) {return Math.floor(u.max/2);}
// 실제 피해/직접 HP 변화 직후 호출한다. 먼저 도달한 쪽이 패배하고 이후 효과는 중지.
function cinqJudge(b,u) {
    if(b.cinqMode!=='nonlethal'||b.training||b.done||u.hp>cinqHalf(b,u))return false;
    u.hp=cinqHalf(b,u);
    resolveBattle(b,u===b.p?'lose':'win');
    return true;
}
function cinqHud(parent,c=fixerState().active) {
    if(cinqMode(c))el('small',cinqMode(c).name+' · '+(c.stage?'결투 대기':'공증 대기')+' · '+cinqMode(c).rule,parent);
}

gear.cinqRapier={name:'섕크 협회 제식 레이피어',slot:'weapon',atk:12,type:'관통',price:0,factionIssue:true,placements:[['right'],['left']],description:'가늘고 긴 청회색 검신과 손을 보호하는 곡선 가드를 가진 관통용 제식검.'};
gear.cinqUniform={name:'섕크 협회 제복',slot:'armor',def:6,price:0,factionIssue:true,placements:[['top','bottom','hat']],description:'푸른 챙모자와 비대칭 망토, 금속 잠금장식이 있는 단정한 제복.'};
function syncCinqIssue() {
    const a=s.life.social.member==='assoc_cinq'?associationState():null;
    for(const id of ['cinqRapier','cinqUniform']){
        if(a)s.items[id]=Math.max(1,s.items[id]||0);
        else if(!s.battle){delete s.items[id];s.loadout=s.loadout.filter(x=>x.id!==id);}
    }
    const hp=associationEquipmentBudget(a,.95);
    gear.cinqUniform.combat={hp:hp-100};gear.cinqUniform.def=Math.round(hp/45);
    associationIssuedWeapon('cinqRapier',a,hp,.82,1.35);
    gear.cinqRapier.keywordRules=[{keyword:'호흡',power:1,count:1,every:2}];
    gear.cinqRapier.skill=combatSkill({key:'fente',name:'팡트',cd:6,firstDelay:1,trigger:'timer',description:'공격력 220% 관통 공격. 명중하면 호흡 위력 2, 횟수 1 획득.',effects:[{type:'damage',damageType:'관통',multiplier:2.2,onHit:[{type:'keywords',rules:[{keyword:'호흡',power:2,count:1,target:'self'}]}]}]});
    gear.cinqRapier.skills=[
        combatSkill({key:'riposte',name:'리포스트',cd:7,firstDelay:0,trigger:'evade',description:'공격 회피 시 공격력 240% 관통 반격.',effects:[{type:'damage',damageType:'관통',multiplier:2.4}]}),
        combatSkill({key:'fleche',name:'플레슈',cd:11,firstDelay:0,trigger:'manual',condition:{targetGaugeAbove:.60},description:'수동 · 상대 공격 준비 60% 이상일 때 공격력 300% 관통. 명중 시 상대 공격 준비 60% 감소.',effects:[{type:'damage',damageType:'관통',multiplier:3,onHit:[{type:'gauge',target:'enemy',amount:-.6}]}]})
    ];
    gear.cinqUniform.skill=combatSkill({key:'garde',name:'앙 가르드',cd:0,maxUses:1,trigger:'start',description:'전투 시작 시 호흡 위력 3, 횟수 3 획득. 5초간 명중률 +10%p.',effects:[{type:'keywords',rules:[{keyword:'호흡',power:3,count:3,target:'self'}]},{type:'buff',name:'앙 가르드',duration:5,mods:{accuracy:.1}}]});
    gear.cinqUniform.skills=[combatSkill({key:'parade',name:'파라드',cd:9,firstDelay:0,trigger:'targeted',description:'피격 직전 공격 1회 회피. 리포스트와 연계 가능.',effects:[{type:'evade',count:1,duration:1}]})];
}
const cinqGeneralStories=[
 ['witness','입회인의 책상','정돈된 공증 서류 사이에 양측의 서명이 놓여 있다. 입회인은 검을 다루는 능력만큼이나 한 줄의 문장을 정확히 이해하는 것이 중요하다고 말한다.','계약서를 함께 검토한다','서명 뒤에 숨은 불일치를 찾아냈다.'],
 ['salute','결투장 밖의 인사','어제의 상대가 복도를 지나가며 모자를 기울인다. 그와 당신 사이의 분쟁은 이미 공증된 판정으로 끝났기에, 남은 것은 서로의 기량에 대한 인정뿐이다.','정중하게 인사를 돌려준다','짧은 인사로 서로의 노고를 인정했다.'],
 ['lesson','한 걸음의 차이','훈련장의 바닥에는 오래된 발자국이 겹겹이 남아 있다. 선임은 검 끝보다 먼저 움직이는 마음이 오히려 균형을 흐트러뜨린다고 말한다.','동료와 기본기를 반복한다','지루한 반복 속에서 작은 차이를 발견했다.'],
 ['cloak','푸른 천의 수선','망토 끝의 실밥을 정비사가 조용히 풀어낸다. 그는 단정함이 단지 보기 좋은 옷을 뜻하는 것이 아니라, 스스로 맡은 일을 존중하는 태도라고 이야기한다.','수선을 도와준다','정갈하게 정돈된 제복을 돌려받았다.'],
 ['proxy','누군가의 이름으로','의뢰인이 자신 대신 싸우는 해결사에게 무엇을 기대해야 하느냐고 묻는다. 당신은 대신할 수 있는 것은 결투이지, 그 결과를 살아갈 인생까지는 아니라고 생각한다.','계약의 범위를 설명한다','의뢰인은 잠시 고민하다 고개를 끄덕였다.'],
 ['mercy','절반의 판정','생결을 마친 두 해결사가 입회인의 판정을 확인하고 서로 물러선다. 더 싸울 수 있는 사람에게도 멈춰야 할 때가 있다는 사실이 훈련장의 공기를 가라앉혔다.','입회 기록을 읽는다','승패와 책임의 경계를 되새겼다.'],
 ['tea','챙 아래의 휴식','바쁜 결투 일정 사이, 동료가 창가의 빈 자리를 권한다. 찻잔 위의 작은 김이 가라앉는 동안에는 누구도 계약이나 승리를 이야기하지 않는다.','차를 한 잔 마신다','잠깐이나마 어깨의 긴장을 내려놓았다.'],
 ['dispute','두 개의 주장','서로 다른 사정을 가진 의뢰인들이 동일한 분쟁의 해결을 요청했다. 담당자는 양측의 말을 끝까지 들은 뒤, 합의되지 않은 규칙에는 서명할 수 없다고 답한다.','중립적인 입회 절차를 돕는다','서로 다른 주장 속에서도 합의할 조건을 정리했다.']
];
for(const [id,title,story,text,result] of cinqGeneralStories)root({id:'cinq_general_'+id,title,story,gate:{member:'assoc_cinq'},weight:3,activity:10,choices:[{text,result,fx:{sp:2}},{text:'잠시 물러서서 지켜본다',result:'당신은 그 장면을 마음에 남겼다.',fx:{sp:1}}]});
function cinqGeneralAdvance(){
    if(s.life.social.member!=='assoc_cinq'||fixerState().active||s.zones.pending||s.destination!=null||Math.random()>=.5)return false;
    const fresh=cinqGeneralStories.filter(x=>!(s.life.recent||[]).includes('cinq_general_'+x[0])),pool=fresh.length?fresh:cinqGeneralStories;
    start('cinq_general_'+pool[Math.floor(Math.random()*pool.length)][0]);return true;
}
