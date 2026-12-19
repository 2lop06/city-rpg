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

// 섕크 1과 입성 — 검 끝이 숫자 5를 새기고, 레이피어와 망토가 독립 레이어로 완성된다.
// 참고 모티프(숫자·검·망토)를 게임의 기존 벡터 스타일로 새롭게 구성한 심볼.
// staticArt=true일 때는 마스크/모션/순간 이펙트 없이 완성 로고만 내보낸다.
function cinqAscensionEmblem(staticArt = false) {
    // 숫자의 중심 경로를 마스크, 발광 검흔, 움직이는 검 끝에 공유한다.
    const five = 'M143 51L79 51L48 120H108L134 151L102 214L42 231';
    const cape = `
<path d="M150 73Q174 66 194 80Q206 89 210 110L219 154Q229 190 249 210Q220 218 205 234L195 252Q169 249 148 271Q135 262 120 266Q137 207 136 154Q132 112 150 73Z" fill="#375d98" stroke="#c0cadd" stroke-width="2.1"/>
<path d="M150 76Q171 72 188 83Q200 96 202 120L208 166Q212 191 233 207Q208 207 193 227L185 242Q165 243 147 259L135 258Q151 205 149 164Q146 113 150 76Z" fill="#f0f2f3" stroke="#172336" stroke-width="1.7"/>
<path d="M154 92Q156 148 151 179L136 258L148 259Q168 213 173 155Q174 122 166 96Z" fill="#c7d4e6"/>
<path d="M199 125Q208 183 233 207Q212 206 194 225L182 243L173 245Q190 193 180 147Q191 181 188 210Q202 192 199 125Z" fill="#527ab6"/>
<path d="M150 73Q161 70 176 74L183 84Q167 83 151 91Z" fill="#29446f" stroke="#172336" stroke-width="1.6"/>
<path d="M199 88Q208 102 210 124M218 169Q232 200 241 207M197 231L190 244L176 248" fill="none" stroke="#83a1cb" stroke-width="1.8"/>
<path d="M161 99Q169 136 161 165M180 210L169 240" fill="none" stroke="#fff" stroke-width="1.8" opacity=".7"/>`;
    const sword = `
<g stroke-linejoin="round">
  <path d="M147 91L143 230L150 279L157 230L153 91Z" fill="#111c2a" stroke="#d8e2e8" stroke-width="2"/>
  <path d="M149 95L147 229L150 270L151 96Z" fill="#e4edf1"/>
  <path d="M151 96L154 229L150 270Z" fill="#728ca8"/>
  <path d="M150 98V241" fill="none" stroke="#f7fbff" stroke-width=".8"/>
  <path d="M145 29H155V79H145Z" fill="#25384f" stroke="#c9d4df" stroke-width="1.6"/>
  <path d="M146 34L154 39M146 45L154 50M146 56L154 61M146 67L154 72" stroke="#6d86a4" stroke-width="1.7"/>
  <path d="M145 29L142 23L146 16H154L158 23L155 29Z" fill="#92a5b9" stroke="#172336" stroke-width="1.6"/>
  <path d="M150 77Q132 77 121 72L117 78L132 87L150 91L167 86L178 79L174 73Q162 78 150 77Z" fill="#9caec0" stroke="#182337" stroke-width="2"/>
  <path d="M122 78Q109 49 145 31M168 84Q182 48 155 30" fill="none" stroke="#172336" stroke-width="6"/>
  <path d="M122 78Q109 49 145 31M168 84Q182 48 155 30" fill="none" stroke="#cfdae4" stroke-width="2.5"/>
  <path d="M139 88L161 88L156 98H144Z" fill="#435d7b" stroke="#1a2839" stroke-width="1.6"/>
  <path d="M123 77L139 82M161 82L174 77" fill="none" stroke="#f0f5f8" stroke-width="1.5"/>
</g>`;
    // 기하학적인 파란 숫자는 검흔으로 드러나지만 완성본은 별도의 선/면으로 존재한다.
    const number = `
<path d="${five}" fill="none" stroke="#c8d5e2" stroke-width="29" stroke-linejoin="bevel" stroke-linecap="butt"/>
<path d="${five}" fill="none" stroke="#162338" stroke-width="26" stroke-linejoin="bevel" stroke-linecap="butt"/>
<path d="${five}" fill="none" stroke="#4e79bd" stroke-width="21" stroke-linejoin="bevel" stroke-linecap="butt"/>
<path d="M142 43H74L38 125H108L124 152L95 207L40 223" fill="none" stroke="#89a9d6" stroke-width="2.1" stroke-linejoin="bevel" stroke-linecap="butt"/>
<path d="M139 59H83L60 112H111L144 151L110 222L46 239" fill="none" stroke="#2c4d82" stroke-width="3" stroke-linejoin="bevel"/>
<path d="M43 223L30 241L46 239L54 228Z" fill="#4e79bd" stroke="#c8d5e2" stroke-width="1.2"/>
<path d="M143 40L155 51L143 62Z" fill="#4e79bd" stroke="#162338" stroke-width="1.5"/>`;
    const traced = staticArt?'':`
<defs>
  <mask id="cqa-five-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="280" height="300" style="mask-type:luminance">
    <path class="cqa-mask-track" d="${five}" pathLength="100" fill="none" stroke="#fff" stroke-width="49" stroke-linejoin="round" stroke-linecap="round"/>
  </mask>
  <clipPath id="cqa-cape-clip"><rect class="cqa-cape-window" x="0" y="0" width="280" height="300"/></clipPath>
</defs>`;
    const trail = staticArt?'':`
<g class="cqa-tracer" pointer-events="none">
  <path class="cqa-light-track" d="${five}" pathLength="100" fill="none" stroke="#bce9ff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
  <g class="cqa-moving-blade">
    <animateMotion path="${five}" begin="indefinite" dur="1.55s" rotate="auto" calcMode="paced" fill="freeze"/>
    <path d="M-74 -3L-8 -1.8L0 0L-8 1.8L-74 3Z" fill="#dcedff" stroke="#4872a8" stroke-width="1"/>
    <path d="M-73 0H0" stroke="#fff" stroke-width="1.1"/>
    <path d="M-77 -9Q-71 -6 -71 0Q-71 6 -77 9Z" fill="#8fa6c1" stroke="#182b40" stroke-width="1"/>
    <path d="M-91 -2.8H-76V2.8H-91Z" fill="#35475b" stroke="#bac9db" stroke-width="1.1"/>
    <path d="M-91 -4L-95 0L-91 4Z" fill="#b0c5d9"/>
    <path d="M-7 0H7M0 -7V7" stroke="#f0fbff" stroke-width="1.6" stroke-linecap="round"/>
  </g>
</g>
<g class="cqa-slash-fx" fill="none" stroke-linecap="round">
  <path d="M45 120L22 112M48 120L24 139M134 151L151 138M134 151L157 161M42 231L17 242" stroke="#83ccff" stroke-width="2"/>
  <path d="M48 120L30 122M134 151L148 150M42 231L26 221" stroke="#e3f4ff" stroke-width="1"/>
</g>
<g class="cqa-impact" fill="none" stroke-linecap="round">
  <ellipse class="cqa-impact-ring" cx="150" cy="277" rx="43" ry="7" stroke="#8ecaff" stroke-width="2"/>
  <path d="M150 277L117 261M150 277L179 259M150 277L104 281M150 277L191 281" stroke="#ccefff" stroke-width="1.8"/>
  <path d="M150 277L142 258M150 277L160 255" stroke="#f8fcff" stroke-width="2.5"/>
</g>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 300" aria-hidden="true">
${traced}
<g class="cqa-cape" ${staticArt?'':'clip-path="url(#cqa-cape-clip)"'}>
  <g class="cqa-cape-fabric">${cape}</g>
</g>
<g class="cqa-sword">${sword}</g>
<g class="cqa-number" ${staticArt?'':'mask="url(#cqa-five-mask)"'}>${number}</g>
${trail}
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
    d.showModal();
    // SVG를 동적으로 열어도 매번 현재 시점에서 CSS 검흔과 동시에 시작한다.
    logo.querySelector('animateMotion')?.beginElementAt?.(.25);
}
