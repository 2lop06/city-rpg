// ============================================================
// zwei.js — 츠바이 제식 장비 및 전담 보호 콘텐츠
// 의뢰 발령 → 5개 보호 사건(각 활동량 10) → 계약 결산.
// 일반 전용 사건은 아래쪽 root() 예시처럼 추가할 수 있다.
// ============================================================
const zweiClients = [
    {name:'서윤', role:'공방의 회계 담당자', intro:'공방 내부의 거래 장부를 정리하는 일을 한다. 최근 자신만이 알던 장부의 내용이 밖으로 흘러나갔다며, 퇴근길마다 뒤를 돌아보는 버릇이 생겼다고 말한다.'},
    {name:'하진', role:'시장 상인', intro:'허름한 점포를 수십 년 동안 운영해 왔다. 누군가 매일 아침 가게 문 앞에 같은 경고장을 붙이고 간다. 그는 장사를 접을 수는 없다고 한다.'},
    {name:'이안', role:'시설 관리 기술자', intro:'낡은 주택가의 시설을 수리하며 생계를 이어 간다. 고장 신고는 갈수록 늘어나는데 정작 신고한 사람을 현장에서 만난 적은 없다고 한다.'},
    {name:'미라', role:'물류 기록원', intro:'서류 한 장의 값이 사람의 목숨보다 비싼 곳에서 일한다. 맡은 기록을 넘기기 전까지 자신의 안전을 보장해 달라는 것이 계약의 전부다.'}
];
const zweiEscortLength = 5;
const zweiEscortActivity = 10;
const zweiEscortTitles = ['계약의 첫날','불온한 징조','첫 번째 위협','긴 하루의 끝','계약의 마지막 날'];

function zweiEscortActive() {
    return s.life.social.member === 'assoc_zwei' && !!fixerState().active?.zweiEscort;
}

function zweiEscortState() {
    if (!zweiEscortActive()) return null;
    const c = fixerState().active;
    if (s.life.zweiEscort?.contract === c.id) return s.life.zweiEscort;
    const index = Number.isInteger(c.zweiClient) ? c.zweiClient : 0;
    const person = zweiClients[index] || zweiClients[0];
    const maxHp = [55,75,105,155,235,380][c.d] || 75;
    return s.life.zweiEscort = {contract:c.id, client:index, name:person.name, step:0, prep:0, hp:maxHp, maxHp,
        evacuated:false, encounters:[], startQuarter:s.life.quarter};
}

function zweiBeginEscort(c) {
    delete s.life.zweiEscort;
    const a = zweiEscortState();
    if (a) line(a.name + '의 전담 보호 발령 · 활동량 50에 걸쳐 보호 임무를 수행합니다.');
}

// 사전 대비 2 이상이면 대피 가능. 실패하거나 계약을 종료하면 단 한 번 보수/공적 정산.
function zweiEscortEffect(f) {
    const a = zweiEscortState();
    if (!a || s.event !== 'zwei_escort_' + a.step) return;
    if (f.zweiFail) {
        line(a.name + '의 안전을 끝까지 보장하지 못했다. 전담 보호 계약이 종료되었다.');
        fixerEffect({fixerResult:'fail'});
        return;
    }
    if (!f.zweiStep) return;
    const x = f.zweiStep;
    a.prep = Math.max(0, a.prep + (x.prep || 0));
    if (x.evacuate && a.prep >= 2) {a.evacuated = true; a.prep -= 2;}
    if (x.heal) a.hp = Math.min(a.maxHp, a.hp + Math.round(a.maxHp * x.heal));
    if (x.returnClient) a.evacuated = false;
    if (a.hp <= 0) {fixerEffect({fixerResult:'fail'}); return;}
    a.encounters.push(s.event);
    a.step++;
    fixerState().active.stage = a.step;
    if (a.step >= zweiEscortLength) {
        const c = fixerState().active;
        c.zweiClientName = a.name;
        c.zweiClientHp = a.hp;
        c.zweiClientMaxHp = a.maxHp;
        c.zweiStages = a.step;
        journalAdd('전담 보호 완료 · ' + a.name);
        line(a.name + '을(를) 무사히 인계했다. 전담 보호 계약을 완수했다.');
        fixerEffect({fixerResult:'win'});
    }
}

function zweiChoice(text, result, step = {}, extra = {}) {
    return {text, result, activity:zweiEscortActivity, fx:{zweiStep:step}, ...extra};
}

function zweiEscortEvents() {
    const a = zweiEscortState();
    if (!a) return;
    const c = fixerState().active, p = zweiClients[a.client] || zweiClients[0], n = a.name;
    // 같은 계약의 사건은 저장된 의뢰인과 진행 단계로 항상 동일하게 복원된다.
    const detail = [
        ['공방 뒤쪽 문에 붙은 낯선 영수증을 살피다','평소의 구매 내역과 맞지 않는 시간이 적혀 있었다.'],
        ['점포 주변을 반복해 지나가는 낯선 사람을 살피다','같은 발소리가 하루에도 몇 번씩 들렸다.'],
        ['수리 요청이 접수된 장소를 다시 조사하다','신고에 적힌 이름과 실제 거주자의 이름이 달랐다.'],
        ['기록 전달 장소의 상황을 확인하다','인수인계 시각과 다른 약속이 그 장소에 잡혀 있었다.']
    ][a.client] || ['주변을 조사하다','평소와 다른 낌새가 느껴졌다.'];
    const threat = [
        ['장부의 내용을 알고 있다는 자가 공방 앞을 가로막는다. 상대는 문서의 행방을 묻지만 의뢰인이 대답할 틈조차 주지 않는다.','마지막 장부 인계가 가까워질수록 공방 주변의 긴장이 다시 고조된다.'],
        ['시장의 장이 끝날 즈음 한 무리가 의뢰인의 점포를 향해 다가온다. 오늘은 경고장 대신 직접 대답을 들으려 온 모양이다.','가게 문을 닫기 직전 경고장을 남겼던 일당의 행방이 다시 확인되었다.'],
        ['수리 요청을 받았던 장소 앞에서 누군가가 기다리고 있다. 그는 당신을 보자 의뢰인에게 다가가려던 발걸음을 멈춘다.','마지막 시설 점검에 낯선 방문자가 왔다는 연락이 들어왔다.'],
        ['기록의 전달을 기다리던 자가 마침내 모습을 드러낸다. 계약을 통해 지킬 것은 물건이 아니라 그것을 운반하는 사람이다.','기록의 정식 전달이 코앞이다. 아직 의뢰인을 노리는 자가 남아 있다는 연락이 왔다.']
    ][a.client] || ['위협이 눈앞에 나타났다.','마지막 위협이 있을 수 있다는 연락이 왔다.'];
    const battle = (text, result) => zweiChoice(text,result,{},{battle:'fixerEnemy'+c.d, zweiProtect:!a.evacuated, failFx:{zweiFail:true}});
    const stages = [
        {title:'계약의 첫날', story:c.place + '. 오늘부터 한 분기 동안 당신이 지켜야 할 사람은 '+p.role+' '+n+'이다. '+p.intro+'\n\n계약서에는 신변 보호의 범위와 기간만 적혀 있다. 그러나 그 사람의 하루는 종이 위 몇 줄로 설명하기에는 지나치게 복잡하다. 첫 만남에서 무엇부터 준비할 것인가?',
            choices:[
                zweiChoice('생활 동선과 비상 대피 장소를 확인한다','당신은 의뢰인과 함께 일상의 일정을 하나씩 검토하고 위험에 대비할 안전한 장소를 확보했다. 사전 대비 +2.',{prep:2}),
                zweiChoice('의뢰인과 대화하며 불안의 원인을 파악한다','무심히 지나쳤던 이야기가 조금씩 모습을 드러낸다. 의뢰인이 경계를 풀었지만, 대피 장소까지 정할 시간은 없었다. 사전 대비 +1.',{prep:1}),
                zweiChoice('평소처럼 생활하고 자신이 곁을 지키겠다고 약속한다','의뢰인은 한결 편해진 표정이지만, 당신은 아직 예상하지 못한 상황에 대한 별도의 계획을 세우지 않았다.')
            ]},
        {title:'불온한 징조', story:n+'의 평소 일정에 작은 균열이 생겼다. '+detail[1]+' 우연이라기에는 비슷한 일들이 너무 자주 반복된다. 의뢰인은 오늘 해야 할 일을 미룰 수 없다고 말한다. 당신은 안전을 우선하는 계약과 의뢰인의 생활을 존중하는 일 사이에서 판단해야 한다.\n\n'+(a.prep>=2?'미리 확인한 안전한 장소로 의뢰인을 옮길 수 있다.':'확실한 대피 장소가 아직 없다.'),
            choices:[
                zweiChoice('사전에 확보한 장소로 의뢰인을 대피시킨다','의뢰인은 안전한 장소에서 연락을 기다리기로 했다. 다가올 위협에 홀로 대응할 수 있게 되었다.',{evacuate:true},{req:{zweiEvacuate:true}}),
                zweiChoice(detail[0],'위험의 정체를 완전히 밝히지는 못했지만 상대가 다가올 수 있음을 확인했다. 의뢰인은 여전히 당신 곁에 있다. 사전 대비 +1.',{prep:1}),
                zweiChoice('의뢰인의 일정을 유지하며 곁을 떠나지 않는다','약속한 일정은 지킬 수 있었다. 대신 위험이 발생한다면 의뢰인을 곁에서 직접 지켜야 할 것이다.')
            ]},
        {title:'첫 번째 위협', story:a.evacuated?'확보한 장소에서 '+n+'의 안전을 확인한 직후, 수상한 자가 모습을 드러낸다. '+threat[0]+' 상대가 노리는 것은 의뢰인일 테지만 지금 그 사람은 여기 없다. 이제 당신은 정면의 위협에 집중할 수 있다.':n+'이(가) 당신의 곁에서 굳어 버렸다. '+threat[0]+' 의뢰인을 안전한 곳으로 보내기에는 이미 늦었다. 당신이 버티는 동안 상대는 틈을 노릴 것이다.\n\n명중한 적 기본 공격 3회마다 상대는 의뢰인을 노린다. 보호막이 남아 있으면 대신 막아낼 수 있다.',
            choices:[battle(a.evacuated?'의뢰인이 대피한 상태에서 적과 맞선다':'의뢰인 앞을 가로막고 교전한다','위협을 막아냈다. 그러나 아직 계약은 끝나지 않았다.')]},
        {title:'긴 하루의 끝', story:'교전이 끝난 뒤에도 거리의 소음은 좀처럼 가라앉지 않는다. '+n+'은(는) 당신에게 자신 때문에 바뀐 하루에 대해 조심스럽게 사과한다. 당신은 계약서에 담기지 않은 피로와 두려움을 마주한다.\n\n'+(a.evacuated?'안전한 곳에 머무르는 의뢰인은 잠시 일상으로 돌아갈 수 있는지 묻는다.':'의뢰인의 긴장을 낮추고 상태를 살필 시간이 생겼다.'),
            choices:[
                zweiChoice('의뢰인의 상태를 확인하고 휴식을 돕는다','잠시 숨을 돌리고 응급 조치를 마쳤다. 의뢰인 체력 최대치의 35% 회복.',{heal:.35}),
                zweiChoice('새로운 비상 대피 계획을 세운다','혹시 모를 위험에 대비해 다시 안전한 장소를 점검했다. 사전 대비 +2.',{prep:2}),
                zweiChoice(a.evacuated?'의뢰인과 다시 합류한다':'의뢰인의 평소 업무를 돕는다','당신은 엄숙한 감시 대신 일상의 일부가 되어 남은 시간을 보냈다.',{returnClient:true},{fx:{zweiStep:{returnClient:true},sp:4}})
            ]},
        {title:'계약의 마지막 날', story:'마지막 인수인계가 다가왔다. '+n+'은(는) 처음 만났던 날과 같은 장소에서 당신을 기다린다. '+threat[1]+' 남은 것은 계약을 끝까지 책임지는 일뿐이다.\n\n'+(a.evacuated?'의뢰인은 안전한 장소에 있다. 마지막 위협을 홀로 막으면 된다.':a.prep>=2?'사전 대비를 마쳤으므로 협회에 안전한 인계가 가능하다.':'지금은 직접 곁을 지켜 마지막 위협에 대비해야 한다.'),
            choices:[
                ...(a.evacuated || a.prep>=2 ? [zweiChoice('안전한 장소에서 협회에 인계한다','준비해 둔 경로와 보호 장소를 이용해 마지막 위험을 피해 인계했다.')]:[]),
                battle(a.evacuated?'남은 위협을 홀로 처리한다':'마지막까지 의뢰인의 곁을 지킨다','당신은 마지막 순간까지 약속을 지켰다.')
            ]}
    ];
    stages.forEach((e,i)=>put({id:'zwei_escort_'+i, ...e,
        story:e.story+'\n\n보호 대상 '+n+' · '+a.hp+'/'+a.maxHp+' · 사전 대비 '+a.prep,
        activity:zweiEscortActivity}));
}

for (let i=0;i<zweiEscortLength;i++) put({id:'zwei_escort_'+i,title:zweiEscortTitles[i],story:'',choices:[]});
function zweiProtectionAdvance() {
    const a = zweiEscortState();
    if (!a) return false;
    zweiEscortEvents();
    start('zwei_escort_'+a.step);
    return true;
}
function zweiRestoreEvents() {if (zweiEscortActive()) zweiEscortEvents();}
function zweiEscortHud(parent) {
    const a = zweiEscortState();
    if (!a) return;
    el('strong','전담 보호 · '+a.name,parent);
    el('small','임무 '+a.step+'/'+zweiEscortLength+' · 보호 대상 체력 '+a.hp+'/'+a.maxHp,parent);
    el('small','사전 대비 '+a.prep+' · '+(a.evacuated?'안전 장소 대피 중':'동행 중'),parent);
}

// 전투에서는 명중한 기본 공격 3회마다 의뢰인을 노린다. 보호막이 있으면 자동 가로막기.
// 체력은 계약 전체 동안 공유되고, 의뢰인 체력 0은 즉시 실패.
function zweiAttachBattle(b,c) {
    const a = zweiEscortState();
    if (a && c.zweiProtect && !a.evacuated) b.escort = {name:a.name,hp:a.hp,maxHp:a.maxHp,attacks:0};
}
function zweiRedirectAttack(b) {
    const a = b.escort;
    if (!a || ++a.attacks % 3 !== 0) return false;
    if (b.p.shield > 0 && b.p.stun <= 0) {
        blog(b,'전담 보호 · '+a.name+'을(를) 노린 공격을 가로막았다.');
        return false;
    }
    const damage = Math.max(1,Math.round(enemies[b.id].atk * .85));
    a.hp = Math.max(0,a.hp-damage);
    blog(b,'보호 대상 '+a.name+' · '+damage+' 피해');
    if (!a.hp) {blog(b,'보호 대상이 전투 불능에 빠졌다.');resolveBattle(b,'lose');}
    return true;
}
function zweiBattleComplete(b) {
    const a = zweiEscortState();
    if (a && b.escort) a.hp = b.escort.hp;
}

// 제식 장비는 과별 전력에 맞춰 성장하며 부장 직위는 10% 보정.
// 지급 목록은 다른 손가락 장비와 별개이므로 기존 지령 성장 공식을 타지 않는다.
gear.zweiHander = {name:'츠바이 핸더',slot:'weapon',atk:24,type:'참격',price:0,factionIssue:true,
    placements:[['right','left']],description:'넓은 검신과 가로막기 용으로 강화된 가드가 특징인 협회 지급 대검.'};
gear.zweiUniform = {name:'츠바이 제복',slot:'armor',def:12,price:0,factionIssue:true,
    placements:[['top','bottom']],description:'짙은 청색의 보호용 외투와 황동색 식별 장식. 충격을 분산하는 방호 안감이 들어 있다.'};
function syncZweiIssue() {
    const a = s.life.social.member === 'assoc_zwei' ? associationState():null;
    for (const id of ['zweiHander','zweiUniform']) {
        if (a) s.items[id] = 1;
        else if (!s.battle) {delete s.items[id]; s.loadout = s.loadout.filter(x=>x.id!==id);}
    }
    rates.zweiHander=.72;
    const hp = Math.round(([0,2000,1500,1000,750,450,300][a?.section||6])*(a?.head?1.1:1));
    gear.zweiUniform.combat={hp:hp-100};
    gear.zweiUniform.def=Math.round(hp/23);
    gear.zweiHander.atk=Math.round(hp/15*.73/.72);
    gear.zweiHander.modeDescription='협회 과·직위에 따른 성능 · 방호 중심 대검';
    gear.zweiHander.skill=combatSkill({name:'엄호 자세',cd:6,trigger:'timer',firstDelay:0,
        description:'6초마다 최대 전투 체력 9% 보호막. 전담 보호 중 보호막으로 가로막기 가능.',
        effects:[{type:'shield',ratio:.09}]});
    gear.zweiHander.skills=[combatSkill({key:'bulwark',name:'방벽 전개',cd:12,trigger:'manual',firstDelay:0,
        description:'수동 사용 · 최대 체력 18% 보호막, 4초간 받는 피해 20% 감소.',
        effects:[{type:'shield',ratio:.18},{type:'buff',name:'방벽 전개',duration:4,mods:{damageTaken:.8}}]}),
        combatSkill({key:'keep-distance',name:'거리 확보',cd:8,firstDelay:0,trigger:{event:'blocked',every:2},
            description:'방어 2회마다 적의 공격 준비를 30% 감소시켜 다음 공격을 늦춘다.',
            effects:[{type:'gauge',target:'enemy',amount:-.3}]})];
    gear.zweiUniform.skill=combatSkill({name:'방호 안감',cd:10,trigger:'timer',firstDelay:0,
        condition:{selfHpBelow:.65},description:'체력 65% 이하 시 보호막 12%, 4초간 받는 피해 15% 감소.',
        effects:[{type:'shield',ratio:.12},{type:'buff',name:'방호 안감',duration:4,mods:{damageTaken:.85}}]});
}

// 일반 츠바이 전용 인카운트. 전담 보호 중에는 이 목록을 포함한 일반 사건이 등장하지 않는다.
const zweiGeneralStories = [
    ['boundary','계약서 바깥의 사람','계약 구역을 순찰하던 중 경계선 건너에서 도움을 청하는 목소리가 들린다. 지켜야 할 범위는 계약서에 분명히 적혀 있다. 그러나 고개를 돌린다고 해서 당신이 목격한 일이 없었던 것은 아니다.',
        ['협회에 지원을 요청하고 시민을 돕는다','지원 인원이 오는 동안 당신은 시민이 안전한 곳에서 기다리도록 도왔다. 의무를 저버리지 않으면서 할 수 있는 일을 했다.',{sp:4}],
        ['계약 구역을 벗어나지 않는다','당신은 계약대로 자리를 지켰다. 그러나 돌아오는 길에 경계선이라는 것이 결국 사람이 그어 놓은 선이라는 생각이 떠나지 않았다.',{sp:-3}]],
    ['inspection','낡은 방호 장비','동료의 외투 안감이 여러 차례의 교전으로 해어져 있다. 그는 이번 임무만 끝내고 정비하겠다며 웃지만, 당신은 그 작은 파손이 어떤 순간에 치명적일지 모른다.',
        ['정비 시간을 마련해 준다','동료는 늘 미뤄 왔던 장비 정비를 마쳤다. 서로 지켜 줄 수 있는 사람이 있다는 사실이 그에게 작은 위안이 되었다.',{sp:3}],
        ['상부에 문제를 정식으로 보고한다','장비 불량이 기록되었다. 다음 발령부터 점검 기준이 엄격해졌다.',{}]],
    ['patrol','새벽의 순찰','거리의 상점들이 하나둘 문을 닫는다. 이 시간에는 의뢰인보다 오히려 경비를 서는 당신에게 길을 물어보는 사람이 많다. 술에 취한 한 시민이 잠시 이야기를 들어 달라고 부탁한다.',
        ['잠시 이야기를 들어 준다','그는 다만 집으로 돌아갈 엄두가 나지 않았다고 고백했다. 당신은 귀가할 길을 안내하고 순찰을 이어 갔다.',{sp:3}],
        ['정해진 순찰을 계속한다','당신은 시간을 확인하고 다음 지점으로 향했다. 오늘도 무사히 하루를 넘겼다.',{}]],
    ['dispute','두 사람의 계약','같은 건물을 쓰는 두 의뢰인이 서로에게 불만을 제기한다. 양쪽 모두 협회에 비용을 지불했다며 당신에게 상대를 내보내라고 요구한다. 어느 한쪽의 편을 들면 다른 쪽의 안전을 침해할지도 모른다.',
        ['계약의 보호 범위를 함께 확인한다','서류를 확인한 끝에 양쪽 모두의 권리를 지킬 수 있는 방법을 제시했다. 불만은 남았으나 충돌은 일어나지 않았다.',{sp:2}],
        ['상급 담당자에게 중재를 요청한다','당신은 분쟁이 더 커지지 않도록 양측을 진정시키고 협회의 판단을 기다렸다.',{}]],
    ['training','막는 법을 배우는 시간','훈련실에서는 검을 휘두르는 횟수보다 주어진 자리를 얼마나 오래 지킬 수 있는지 측정하고 있다. 선임은 승리에만 눈이 멀면 자신이 무엇을 위해 검을 들었는지 잊기 쉽다고 한다.',
        ['방호 자세 훈련을 끝까지 견딘다','팔의 피로가 늘어날수록 불필요한 동작을 줄이는 법을 깨달았다.',{hp:-4,sp:3}],
        ['동료와 교대로 자세를 점검한다','서로 놓치던 부분을 지적하며 보다 안정적인 자세를 익혔다.',{sp:2}]],
    ['report','한 줄짜리 사고 보고','며칠 전 동료가 작성한 보고서에는 의뢰인의 안전 여부만 적혀 있다. 그러나 그 한 줄을 읽을 때마다 당신은 그날 거리에 남았던 사람들의 얼굴을 떠올리게 된다.',
        ['사실을 빠짐없이 보완한다','당신은 계약 이외의 피해와 지원이 필요한 곳도 기록했다. 아무것도 바뀌지 않더라도 사실은 남아야 한다.',{sp:2}],
        ['계약 결과만 확인한다','당신은 서류를 정리했다. 보고서의 빈 공간은 그대로 남았다.',{}]],
    ['rookie','처음 맡은 보호','신입 해결사가 손을 떨며 자신의 첫 보호 임무를 기다리고 있다. 싸움에서 지는 것은 참을 수 있지만 다른 사람이 자신 때문에 다칠까 두렵다고 말한다.',
        ['대피 계획부터 세우는 법을 알려 준다','두려움을 없애 줄 수는 없었지만, 준비를 통해 줄일 수 있는 위험이 있다는 것을 보여 주었다.',{sp:4}],
        ['선임에게 훈련을 부탁하라고 권한다','그는 고개를 끄덕이고 혼자 해결하려 했던 부담을 조금 내려놓았다.',{sp:2}]],
    ['nightwatch','남겨진 초소','조금 늦게 교대자가 도착했다. 그는 전날부터 쉬지 못했다며 사과한다. 밤을 지키는 사람에게도 보호가 필요하지만 그런 항목은 어디에도 적혀 있지 않다.',
        ['잠시 더 초소를 맡는다','동료가 충분히 숨을 돌리고 복귀할 수 있도록 기다렸다. 당신의 몸은 조금 더 무거워졌다.',{hp:-3,sp:2}],
        ['정해진 교대 절차를 마친다','두 사람은 기록을 확인하고 각자의 임무에 복귀했다.',{}]],
    ['contract','더 지불하겠다는 사람','의뢰인이 계약에 없는 요구를 내놓는다. 자신을 불편하게 하는 사람들을 거리에서 쫓아내 달라며 당장 추가 비용을 지불할 수도 있다고 말한다. 보호와 배제 사이의 경계가 시험받는 순간이다.',
        ['보호 계약의 범위를 설명한다','당신은 돈을 받은 만큼 책임지되, 계약 바깥의 요구에는 따를 수 없다고 답했다.',{sp:2}],
        ['추가 요구를 협회에 정식으로 접수하게 한다','새 요구는 상부의 검토를 거치게 되었다. 당신은 본래의 보호 임무에 복귀했다.',{}]],
    ['family','불꺼진 집의 약속','정기 경비 계약이 종료된 집의 현관에는 아직 불이 켜져 있다. 가족은 사정이 어려워 이번 달부터는 더 이상 값을 지불할 수 없다고 한다. 당신에게 선뜻 약속할 수 있는 일은 많지 않다.',
        ['이용할 수 있는 다른 지원을 안내한다','모든 문제를 해결할 수는 없었지만, 당장 도움을 구할 수 있는 연락처와 절차를 전했다.',{sp:2}],
        ['계약 종료 사실을 인계한다','당신은 다음 담당자가 이 집을 지나치지 않도록 상황을 기록했다.',{}]],
    ['debrief','패배하지 않는 것과 지키는 것','훈련 후 선임이 두 명의 사례를 보여 준다. 하나는 적을 모두 제압했으나 보호 대상이 크게 다친 기록이고, 다른 하나는 적을 놓쳤지만 대상이 무사한 기록이다. 그는 어떤 기록이 더 나은 결과인지 묻는다.',
        ['보호 대상의 안전을 기준으로 판단한다','선임은 고개를 끄덕였다. 승리라는 단어의 의미는 맡은 역할에 따라 바뀐다는 사실을 되새겼다.',{sp:3}],
        ['두 사례에서 위험 대비의 부족한 부분을 논의한다','무사 귀환만으로는 다음 위험까지 예방할 수 없었다. 당신은 진압과 대피의 우선순위를 다시 정리했다.',{sp:2}]],
    ['quiet','아무 일도 없었던 날','오늘의 순찰에는 싸움도, 긴급 연락도 없었다. 의뢰인이 묻는다. 아무 일도 일어나지 않았는데 자신이 정말 비용만큼 보호받고 있는 것이냐고.',
        ['평온한 오늘이 계약의 결과라고 답한다','당신의 말에 의뢰인은 잠시 생각하더니 조용히 고개를 끄덕였다.',{sp:3}],
        ['순찰 기록을 펼쳐 예방 조치를 설명한다','아무 일도 없었던 하루에도 수많은 작은 판단이 있었다는 것을 보여 주었다.',{}]]
];
for (const [id,title,story,...options] of zweiGeneralStories) root({
    id:'zwei_general_'+id,title,story,gate:{member:'assoc_zwei'},weight:3,activity:10,
    choices:options.map(([text,result,fx])=>({text,result,fx}))
});
function zweiGeneralAdvance() {
    if (s.life.social.member!=='assoc_zwei' || fixerState().active || s.zones.pending || s.destination!=null || Math.random()>=.5) return false;
    const fresh=zweiGeneralStories.filter(x=>!s.life.recent?.includes('zwei_general_'+x[0]));
    const pool=fresh.length?fresh:zweiGeneralStories;
    start('zwei_general_'+pool[Math.floor(Math.random()*pool.length)][0]);
    return true;
}
