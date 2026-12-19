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

// 섕크 1과 입성 — 세 번의 날카로운 붓획 → 레이피어 착지 → 망토.
// 숫자, 검, 망토는 별도 도형. 모티프를 살린 새로운 세로형 문장.
function cinqAscensionEmblem(staticArt = false) {
    // 하나의 연속된 실루엣을 세 붓획의 합성 마스크로 순차적으로 드러낸다.
    // 획 사이의 외곽선이 이중으로 보이지 않도록 완성 면은 한 장으로 유지한다.
    const ink = [
        {track:'M114 20L119 55L93 78L47 123',width:76},
        {track:'M44 123L81 139L120 151',width:48},
        {track:'M123 151L75 199L67 235L55 288',width:98}
    ];
    const numeral = 'M111 12L125 52L144 74L119 67L64 118L135 149L100 191L83 216L71 263L55 296L61 225L39 181L75 199L108 155L42 138L24 129L88 65L105 36Z';
    const cape = `
<path d="M123 60Q137 69 153 72Q183 75 188 92Q193 119 199 151Q202 173 216 194L231 216Q209 229 189 236L178 254L155 260L140 280L119 281L103 296L92 287Q114 235 112 183Q110 129 123 60Z" fill="#526eac" stroke="#bfc9d5" stroke-width="2.4" stroke-linejoin="round"/>
<path d="M123 63Q139 72 153 76Q166 82 168 104L173 156Q177 174 188 185Q203 181 211 198L218 208Q200 223 177 229L169 248L147 254L133 273L115 277L103 290L99 284Q122 231 119 181Q114 121 123 63Z" fill="#f8f8f4" stroke="#23344e" stroke-width="1.1" stroke-linejoin="round"/>
<path d="M141 103L138 172L128 234L108 286L119 278L134 267L149 195Z" fill="#c4d0e3"/>
<path d="M165 144L158 205L153 234L147 254L169 248L177 229L187 218L170 221Q165 197 165 144Z" fill="#526eac"/>
<path d="M120 223L113 254L103 290L111 283L130 226L133 186Z" fill="#6c86bc"/>
<path d="M126 68Q139 74 151 78L154 83L140 83L129 95Z" fill="#3b5488"/>
<path d="M189 101L199 151Q206 182 223 211M188 236L178 247" fill="none" stroke="#93a8c8" stroke-width="1.2"/>
<path d="M193 92Q194 119 200 149" fill="none" stroke="#202c40" stroke-width="1.2"/>`;
    const sword = `
<g stroke-linejoin="round" stroke-linecap="round">
  <path d="M104 91L100 232L90 291L86 290L94 231L98 92Z" fill="#101722" stroke="#c5d0d5" stroke-width="1.7"/>
  <path d="M100 96L97 232L89 286L95 232L98 96Z" fill="#738191"/>
  <path d="M98 30L106 30L106 86L98 86Z" fill="#26313d" stroke="#b5bec4" stroke-width="1.5"/>
  <path d="M100 37L105 42M100 49L105 54M100 61L105 66M100 73L105 78" stroke="#6c7c86" stroke-width="1.3"/>
  <path d="M98 30L96 24L102 18L108 24L106 30Z" fill="#737f87" stroke="#d4dadc" stroke-width="1"/>
  <path d="M87 84Q62 65 80 42Q90 28 101 28M109 87Q126 68 119 48Q113 35 106 30" fill="none" stroke="#141c26" stroke-width="5.5"/>
  <path d="M87 84Q62 65 80 42Q90 28 101 28M109 87Q126 68 119 48Q113 35 106 30" fill="none" stroke="#c4cbd0" stroke-width="2"/>
  <path d="M67 84L81 83L99 88L118 84L130 86L122 92L103 94L83 92Z" fill="#77868f" stroke="#172331" stroke-width="1.5"/>
  <path d="M96 92L110 92L106 100L98 100Z" fill="#272e38" stroke="#b9c5ce" stroke-width="1.2"/>
  <path d="M75 87L87 88M114 88L123 87" stroke="#e2e8e9" stroke-width=".9"/>
</g>`;
    const masks = staticArt?'':`
<defs>
<mask id="cqa-ink-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="250" height="310">
${ink.map((q,i)=>`<path class="cqa-mask-track cqa-ink-${i}" d="${q.track}" pathLength="100" fill="none" stroke="#fff" stroke-width="${q.width}" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}
</mask>
<clipPath id="cqa-cape-clip"><rect class="cqa-cape-window" width="250" height="310"/></clipPath>
</defs>`;
    const number = `<g ${staticArt?'':'mask="url(#cqa-ink-mask)"'}>
<path d="${numeral}" fill="#526eac" stroke="#c5cbd2" stroke-width="3.2" stroke-linejoin="round"/>
<path d="${numeral}" fill="#526eac" stroke="#142032" stroke-width="1.5" stroke-linejoin="round"/>
<path d="M114 22L119 51L92 72L37 126M40 132L119 151L86 198L71 246L59 283" fill="none" stroke="#7894c7" stroke-width="1.05" stroke-linecap="round"/>
<path d="M123 60L132 70M80 205L69 227L63 256" fill="none" stroke="#344e83" stroke-width="1.4"/>
</g>`;
    const fx=staticArt?'':`
<g class="cqa-brush-fx" fill="#85b4ea" pointer-events="none">
    <path class="cqa-brush-0" d="M47 116L9 136L36 128L18 144L48 129Z M46 122L20 123L36 118Z"/>
    <path class="cqa-brush-1" d="M128 149L164 160L142 164L169 179L132 161Z M137 151L149 150L157 154Z"/>
    <path class="cqa-brush-2" d="M54 269L28 303L45 284L38 305L62 275Z M55 283L24 288L48 278Z"/>
</g>
<g class="cqa-impact" fill="none" stroke-linecap="round">
  <ellipse cx="89" cy="286" rx="35" ry="5" stroke="#8ecaff" stroke-width="1.5"/>
  <path d="M89 286L65 274M89 286L113 270M89 286L56 290M89 286L123 289" stroke="#ccefff" stroke-width="1.5"/>
</g>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 250 310" aria-hidden="true">
${masks}
<g class="cqa-cape" ${staticArt?'':'clip-path="url(#cqa-cape-clip)"'}><g class="cqa-cape-fabric">${cape}</g></g>
<g class="cqa-sword">${sword}</g>
<g class="cqa-number">${number}</g>
${fx}
</svg>`;
}

function cinqAscensionScene() {
    if(document.querySelector('.cinq-ascension'))return;
    const d=document.createElement('dialog');
    d.className='oracle-ascension cinq-ascension';
    d.setAttribute('aria-label','섕크 협회 1과 진입 연출');
    const art=el('div',null,d,'oracle-ascension-art cinq-ascension-art');
    const logo=el('div',null,art,'cinq-ascension-logo');
    logo.innerHTML=cinqAscensionEmblem();
    el('div','CINQ ASSOCIATION',art,'cqa-kicker');
    el('h2','섕크 협회',art,'cqa-title');
    el('p','당신을 대신하는 결투의 검',art,'cqa-subtitle');
    const b=el('button','계속',art,'cqa-continue');
    b.type='button';
    b.onclick=()=>d.close();
    d.addEventListener('close',()=>d.remove(),{once:true});
    document.body.append(d);
    prepareReleaseCeremony(d,art,b,"cinq");
    d.showModal();
}
