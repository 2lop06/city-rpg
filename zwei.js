// ============================================================
// zwei.js — 츠바이 제식 장비 및 전담 보호 콘텐츠
// 의뢰 발령 → 8개 보호 사건(총 활동량 50) → 계약 결산.
// 일반 전용 사건은 아래쪽 root() 예시처럼 추가할 수 있다.
// ============================================================
const zweiClients = [
    {name:'서윤', role:'공방의 회계 담당자', intro:'공방 내부의 거래 장부를 정리하는 일을 한다. 최근 자신만이 알던 장부의 내용이 밖으로 흘러나갔다며, 퇴근길마다 뒤를 돌아보는 버릇이 생겼다고 말한다.'},
    {name:'하진', role:'시장 상인', intro:'허름한 점포를 수십 년 동안 운영해 왔다. 누군가 매일 아침 가게 문 앞에 같은 경고장을 붙이고 간다. 그는 장사를 접을 수는 없다고 한다.'},
    {name:'이안', role:'시설 관리 기술자', intro:'낡은 주택가의 시설을 수리하며 생계를 이어 간다. 고장 신고는 갈수록 늘어나는데 정작 신고한 사람을 현장에서 만난 적은 없다고 한다.'},
    {name:'미라', role:'물류 기록원', intro:'서류 한 장의 값이 사람의 목숨보다 비싼 곳에서 일한다. 맡은 기록을 넘기기 전까지 자신의 안전을 보장해 달라는 것이 계약의 전부다.'}
];
const zweiEscortLength = 8;
const zweiEscortActivity = 10; // 이전 저장의 5단계 계약 전용
const zweiEscortCosts = [6,6,6,6,8,6,6,6];
const zweiEscortTitles = ['계약의 첫날','주변 조사','위험 징후','대피 결정','첫 번째 위협','교전 이후','최종 안전 확인','계약의 마지막 날'];
const zweiPreparationByDanger = [3,4,5,6,8,10];
function zweiEscortSteps(a) {return a.version===2 ? zweiEscortLength : 5;}
function zweiEvacuationNeed(a = zweiEscortState()) {
    if (!a) return Infinity;
    return a.version===2 ? (zweiPreparationByDanger[fixerState().active?.d] ?? 4) : 2;
}
function zweiHandoffNeed(a = zweiEscortState()) {
    if (!a) return Infinity;
    if (a.version!==2) return a.evacuated?0:2;
    return a.evacuated?Math.ceil(zweiEvacuationNeed(a)/2):zweiEvacuationNeed(a);
}
function zweiCanEvacuate() {const a=zweiEscortState();return !!a && !a.evacuated && a.prep>=zweiEvacuationNeed(a);}
function zweiCanHandoff() {const a=zweiEscortState();return !!a && a.prep>=zweiHandoffNeed(a);}


function zweiEscortActive() {
    return s.life.social.member === 'assoc_zwei' && !!fixerState().active?.zweiEscort;
}

function zweiEscortState() {
    if (!zweiEscortActive()) return null;
    const c = fixerState().active;
    if (s.life.zweiEscort?.contract === c.id) return s.life.zweiEscort; // v1.47.8 저장은 기존 진행 유지

    const index = Number.isInteger(c.zweiClient) ? c.zweiClient : 0;
    const person = zweiClients[index] || zweiClients[0];
    const maxHp = [55,75,105,155,235,380][c.d] || 75;
    return s.life.zweiEscort = {contract:c.id, client:index, name:person.name, step:0, prep:0, hp:maxHp, maxHp,
        evacuated:false, encounters:[], startQuarter:s.life.quarter, version:2, variants:zweiChooseVariants()};
}

function zweiBeginEscort(c) {
    delete s.life.zweiEscort;
    const a = zweiEscortState();
    if (a) line(a.name + '의 전담 보호 발령 · 활동량 50에 걸쳐 보호 임무를 수행합니다.');
}

// 계약 위험도에 맞는 대비량을 사용한다. 실패·완수 시 보수/공적은 한 번 정산.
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
    if (x.evacuate && zweiCanEvacuate()) {a.prep -= zweiEvacuationNeed(a); a.evacuated = true;}
    if (x.handoff && zweiCanHandoff()) a.prep -= zweiHandoffNeed(a);

    if (x.heal) a.hp = Math.min(a.maxHp, a.hp + Math.round(a.maxHp * x.heal));
    if (x.returnClient) a.evacuated = false;
    if (a.hp <= 0) {fixerEffect({fixerResult:'fail'}); return;}
    a.encounters.push(event(s.event)?.variantKey || s.event);
    a.step++;
    fixerState().active.stage = a.step;
    if (a.step >= zweiEscortSteps(a)) {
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

function zweiLegacyEscortEvents() {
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

// 단계별 전용 인카운트. 계약을 시작할 때 각 단계에서 하나를 추첨해 저장한다.
// 각 행: [제목, 이야기, 일반 대비 선택, 집중 대비 선택, 다른 대응 선택].
// 선택: [선택지, 결과]. 보상·비용은 아래의 단계별 처리에서 일관되게 적용한다.
const zweiEscortVariants = {
    1: [
        ['불규칙한 통근길','{n}의 일과에는 매일 다른 용무가 끼어 있었다. 예고 없이 바뀌는 목적지는 의뢰인 자신에게도 익숙하지 않은 길이다. 협회에서 받은 지도를 펼쳤지만 마지막 개정 날짜는 꽤 오래전이었다.',
            ['평소에 다니는 길을 함께 확인한다','자주 통과하는 장소와 안전하게 기다릴 수 있는 곳을 기록했다.'],
            ['협회 연락망을 통해 주변 상황을 전수 확인한다','추가 지원 인력이 여러 장소의 현황을 확인해 주었다. 누락된 정보가 보충되었다.'],
            ['오늘은 의뢰인의 일정에 집중한다','예정된 업무를 무리 없이 마쳤다.']],
        ['잠겨 있는 문','보호 구역으로 지정한 건물에서 관리자가 열쇠를 바꿨다는 소식이 전해졌다. 계약을 맺은 날에는 접근할 수 있었던 시설이 지금은 마음대로 드나들 수 없는 장소가 되어 있었다.',
            ['관리자와 접근 권한을 확인한다','보호 범위와 출입 가능 여부를 확인했다.'],
            ['별도의 안전 장소 사용 계약을 체결한다','관리 주체가 분명한 장소를 추가로 확보했다.'],
            ['기존 계약 범위를 유지한다','오늘의 일정만은 변경 없이 진행했다.']],
        ['대답 없는 연락처','비상시 도움을 요청할 연락처 가운데 한 곳이 응답하지 않는다. {n}은 예전부터 알던 사람이니 걱정할 필요는 없다고 말한다. 하지만 한 번도 확인하지 않은 약속에 모든 것을 맡길 수는 없다.',
            ['연락처와 응답 여부를 다시 확인한다','확인된 연락망을 정리하고 응답이 없는 연락처를 제외했다.'],
            ['협회에 보조 연락 담당자와 대기 인력을 요청한다','정식 지원 창구와 대기 연락책을 확보했다.'],
            ['의뢰인의 지인에게 연락을 맡긴다','{n}이 익숙한 관계에 의지하도록 두었다.']],
        ['엉킨 배송 일정','예정되었던 거래와 배송이 한꺼번에 몰려들었다. {n}의 하루가 예상보다 길어졌고, 주위에는 처음 보는 방문자들이 오가기 시작했다. 모두를 의심하는 일도, 모두를 신뢰하는 일도 불가능하다.',
            ['예정된 방문자 명단과 일정을 대조한다','어떤 만남이 예정되어 있는지 정리했다.'],
            ['추가 확인 업무를 협회에 의뢰한다','변경된 일정과 만남에 대한 확인을 마쳤다.'],
            ['의뢰인의 업무가 끝날 때까지 동행한다','급한 거래를 끝내고 잠시 휴식할 시간을 마련했다.']],
        ['야간 근무의 그림자','낮에는 익숙했던 장소가 어둠이 내려앉자 전혀 다르게 보인다. {n}은 갑작스레 오늘 밤에도 일을 해야 한다고 통보했다. 처음 받은 계약서에는 야간 일정에 관한 내용이 없었다.',
            ['새로운 일정을 반영해 계획을 다시 세운다','야간 동행을 고려한 계획을 수립했다.'],
            ['교대 인력과 비상 지원을 추가로 배정한다','낮과 밤의 공백을 메우는 지원 체계를 마련했다.'],
            ['일정을 유지하고 휴식을 교대로 취한다','긴장 속에서도 체력을 조금 비축했다.']]
    ],
    2: [
        ['문 앞의 경고장','{n}이 발견한 종이에는 아무 서명도 없었다. 단지 앞으로의 일을 재고하라는 모호한 문장이 적혀 있었다. 그것이 현실적인 위협인지 누군가의 악의적인 장난인지는 아직 분명하지 않다.',
            ['경고를 협회에 보고하고 기록한다','상황을 기록하고 필요한 대응을 검토했다.'],
            ['지원 담당자와 상황을 철저히 재평가한다','불확실한 정보까지 대조하며 비상 대응을 준비했다.'],
            ['의뢰인을 안심시킨다','지금은 불안을 진정시키는 데 시간을 사용했다.']],
        ['어긋난 약속','{n}이 기다리던 사람과 약속 장소가 갑자기 바뀌었다. 상대는 사소한 변경이라 주장하지만, 의뢰인에게 설명한 이유는 앞뒤가 맞지 않는 부분이 있다.',
            ['변경된 약속의 정당성을 확인한다','약속의 경위를 다시 확인하고 대비 계획을 갱신했다.'],
            ['모든 예정 일정을 다시 검토한다','많은 시간을 들여 확인을 마쳤다. 집중력을 소모했지만 대응 방향이 선명해졌다.'],
            ['의뢰인의 판단을 존중하고 곁에 머문다','의뢰인이 불필요하게 동요하지 않도록 했다.']],
        ['사라진 이웃','며칠 전까지만 해도 매일 인사를 건네던 사람이 보이지 않는다. {n}은 자신과 무관한 사건일 것이라 생각하지만 주변의 분위기는 달라져 있었다. 직접적인 증거가 없다는 이유만으로 방심하기 어렵다.',
            ['주변 변화에 대한 정식 보고를 요청한다','확인할 수 있는 범위에서 정보를 얻었다.'],
            ['협회와 함께 보호 계획을 전면 검토한다','원래 계획이 유효한지 빠짐없이 점검했다.'],
            ['의뢰인의 일과를 조용히 지켜준다','모르는 일에 대해 단정하지 않고 불안을 누그러뜨렸다.']],
        ['아는 이름을 부르는 낯선 사람','한 방문객이 {n}의 이름을 부르며 오랜 지인처럼 말을 걸었다. 의뢰인의 표정은 그 사람을 기억하지 못한다는 사실을 숨기지 못했다. 그는 별다른 설명도 남기지 않고 사라졌다.',
            ['의뢰인과 방문 경위를 확인한다','그날의 상황을 정리하고 연락 체계를 점검했다.'],
            ['협회에 신원 확인과 긴급 지원을 동시에 요청한다','불확실한 접촉을 고려해 안전 조치를 추가했다.'],
            ['의뢰인에게 휴식을 권한다','당장 설명하기 어려운 일은 잠시 미루었다.']],
        ['계약 내용의 유출','{n}이 협회와 맺은 계약의 일부를 제삼자가 알고 있다는 사실이 드러났다. 어떻게 알게 되었는지는 확실하지 않지만, 처음 세운 계획을 그대로 신뢰할 수 없게 되었다.',
            ['계약 담당자와 정보의 범위를 확인한다','노출된 내용을 바탕으로 기존 계획을 보완했다.'],
            ['보호 계획 전반을 교체할 준비를 한다','밤늦게까지 협회와 새로운 대응을 협의했다.'],
            ['의뢰인의 상태를 돌보며 추가 연락을 기다린다','충격을 받은 {n}에게 잠시 숨을 돌릴 시간을 주었다.']]
    ],
    5: [
        ['안도와 후회','첫 교전이 끝났지만 {n}의 손은 아직 떨리고 있다. 싸움에서 이기는 것이 곧 누군가의 일상을 되돌리는 것은 아니라는 사실이 새삼 무겁게 다가온다.',
            ['의뢰인의 상태를 살피고 휴식을 마련한다','지친 몸과 마음을 가라앉히도록 도왔다.'],
            ['교전 기록을 검토해 보호 계획을 개선한다','남은 기간에 필요한 대응을 다시 정리했다.'],
            ['의뢰인이 하려던 일을 함께 마무리한다','평소의 삶을 되찾도록 도왔다.']],
        ['응급 정비','교전의 흔적이 제복과 주변에 남아 있다. {n}의 일과도 중단되었다. 누가 무엇을 잃었는지 확인하는 데 생각보다 많은 시간이 걸린다.',
            ['의뢰인의 상태를 확인하고 필요한 지원을 받게 한다','안전과 회복을 먼저 확보했다.'],
            ['교전 후의 문제점을 협회에 자세히 전달한다','보호 과정에서 부족했던 부분을 보완했다.'],
            ['의뢰인의 밀린 업무를 돕는다','중단된 일상에 작은 균형을 되찾았다.']],
        ['뒤늦은 감사','{n}이 지난 일을 이야기하며 감사의 말을 건넨다. 그 표정에는 고마움뿐 아니라 앞으로 또 무슨 일이 일어날지 모른다는 두려움도 섞여 있었다.',
            ['차분히 대화하며 안정된 휴식을 돕는다','의뢰인이 마음을 진정시키고 상태를 회복했다.'],
            ['남은 위험을 정리하고 대응 방안을 공유한다','앞으로의 계획을 다시 세우느라 적잖은 시간을 보냈다.'],
            ['의뢰인과 평소의 일과를 재개한다','잠시나마 계약이 아닌 일상에 집중했다.']],
        ['결과 보고서','협회는 이번 교전의 경위와 의뢰인의 상태를 보고하라고 지시했다. 서류는 짧지만 그 안에 들어가야 할 일은 너무 많았다. 보호의 결과를 적는 일 역시 임무의 일부다.',
            ['의뢰인부터 살피고 간단한 보고서를 올린다','필요한 내용만 전달한 뒤 회복을 지원했다.'],
            ['예방 조치를 담은 상세 보고서를 작성한다','상부에 남은 위험에 대한 대비책을 정리해 보냈다.'],
            ['긴급하지 않은 보고는 미루고 일정을 회복한다','{n}의 생활을 정상화하는 데 힘썼다.']],
        ['흩어진 일정','위험을 넘기기는 했지만 예약과 약속은 이미 엉망이 되었다. {n}은 모든 일이 더 늦어지기 전에 일상으로 돌아가고 싶어 한다. 당신은 서두르는 것과 안전한 것의 차이를 알고 있다.',
            ['무리하지 않도록 충분히 쉬게 한다','회복을 가장 먼저 고려했다.'],
            ['남은 일정을 재조정하고 보호 계획을 손본다','앞으로의 일정에 필요한 안전 조치를 마련했다.'],
            ['의뢰인이 중요하게 여기는 일을 함께 처리한다','일상을 회복할 기회를 마련했다.']]
    ],
    6: [
        ['마지막 인수인계','협회 담당자로부터 인계 준비가 시작되었다는 연락이 왔다. 계약이 끝날 때까지 남은 시간이 짧아지자 오히려 평소보다 실수가 생기기 쉽다.',
            ['인계 내용과 담당자 연락처를 대조한다','인수인계에 필요한 기본 확인을 마쳤다.'],
            ['추가 지원을 배정해 인계 전반을 재검토한다','마지막 인계에 필요한 보조 조치를 확보했다.'],
            ['의뢰인이 무리하지 않도록 휴식을 돕는다','남은 시간을 회복에 사용했다.']],
        ['변경된 인계 일정','예정했던 인계 시간이 바뀌었다는 공식 연락이 도착한다. {n}은 이제 위험이 끝난 줄 알았지만, 계약은 아직 유효하다. 마지막 계획을 다시 세워야 할지도 모른다.',
            ['변경 사항을 확인하고 일정을 조정한다','새 인계 일정에 필요한 대응을 준비했다.'],
            ['협회에 별도의 인계 지원을 요청한다','일정 변경으로 생긴 공백을 보조 계획으로 메웠다.'],
            ['의뢰인이 불안해하지 않도록 상태를 돌본다','마지막까지 침착함을 되찾도록 도왔다.']],
        ['안전 장소의 재점검','계약 초기에 준비해 두었던 장소 중 몇 곳은 이미 이용하기 어려워졌다. 한 분기 동안 상황은 너무 많이 달라졌다. 오래된 대비책만으로는 남은 시간을 책임질 수 없다.',
            ['현재 이용할 수 있는 장소를 확인한다','유효한 안전 계획을 다시 정리했다.'],
            ['예비 장소와 지원 체계를 추가로 확보한다','변화한 상황에 맞는 별도 안전 장치를 마련했다.'],
            ['지친 의뢰인을 돌본다','{n}의 회복을 먼저 챙겼다.']],
        ['마지막으로 남은 용무','{n}은 계약이 끝나기 전에 꼭 처리해야 할 일이 있다고 말한다. 예상하지 못했던 용무는 단순해 보이지만, 지금까지 세운 인계 계획과는 다소 어긋난다.',
            ['용무의 내용과 인계 계획을 함께 검토한다','일정을 조정하고 기본적인 안전 조치를 준비했다.'],
            ['협회와 함께 용무 및 인계 절차를 별도로 준비한다','추가 인력의 도움으로 두 문제를 동시에 해결할 준비를 갖췄다.'],
            ['무리한 일정 대신 상태를 돌본다','남은 시간을 쉬는 데 사용했다.']],
        ['끝나지 않은 소문','위험이 끝났다는 소문과 아직 끝나지 않았다는 소문이 동시에 들려온다. {n}은 어느 쪽을 믿어야 할지 모르겠다며 당신에게 판단을 맡겼다.',
            ['확인된 사실만 모아 대비책을 보완한다','믿을 만한 정보와 불확실한 말을 구분했다.'],
            ['협회로부터 추가 확인과 인계 지원을 받는다','마지막 순간까지 사용할 수 있는 지원 체계를 확보했다.'],
            ['소문보다 의뢰인의 현재 상태를 중시한다','불필요한 긴장을 낮추고 휴식을 마련했다.']]
    ]
};
function zweiChooseVariants() {
    return Object.fromEntries(Object.entries(zweiEscortVariants).map(([step,list])=>[step,Math.floor(Math.random()*list.length)]));
}

// 새 계약 전용 사건 생성. 단계별 비용을 모두 합하면 정확히 50.
// 집중 대비는 보조 인력 비용 또는 정신력을 요구하므로 모든 고위험 대피가 무료는 아니다.
function zweiEscortEvents() {
    const a=zweiEscortState();
    if (!a) return;
    if (a.version!==2) return zweiLegacyEscortEvents();
    const c=fixerState().active, p=zweiClients[a.client] || zweiClients[0], n=a.name;
    const need=zweiEvacuationNeed(a), handoff=zweiHandoffNeed(a);
    const fee=Math.max(300,Math.round(c.money*.04/100)*100);
    const substitute=t=>t.replaceAll('{n}',n);
    const z=(text,result,step={},extra={})=>zweiChoice(substitute(text),substitute(result),step,
        {...extra,fx:{zweiStep:step,...extra.fx}});
    const combat=(text,result)=>z(text,result,{}, {battle:'fixerEnemy'+c.d,zweiProtect:!a.evacuated,failFx:{zweiFail:true}});
    const support=(text,result,points)=>z(text+' [대비 +'+points+' / '+fee.toLocaleString()+'안]',result+' 사전 대비 +'+points+'. 지원비 -'+fee.toLocaleString()+'안.',{prep:points},{req:{money:fee},fx:{money:-fee}});
    const threats=[
        '공방의 장부에 관한 정보를 알고 있다는 낯선 자가 나타났다.',
        '오랫동안 점포에 경고를 남겼던 무리가 모습을 드러냈다.',
        '시설 점검 요청과 관련된 수상한 방문자가 다시 다가왔다.',
        '기록의 인계를 기다려 왔던 자가 먼저 모습을 드러냈다.'
    ];
    const stages=[
        {title:'계약의 첫날',story:c.place+'. 한 분기 동안 '+p.role+' '+n+'의 신변을 책임지게 되었다. '+p.intro+'\n\n계약서에 적힌 위험도는 '+fixerDanger[c.d]+'이다. 위험할수록 충분한 정보와 지원이 필요하다. 무엇부터 준비할 것인가?',
            choices:[
                z('생활 동선과 비상 연락망을 확인한다 [대비 +2]','일상과 기본 대응 절차를 확인했다. 사전 대비 +2.',{prep:2}),
                z('의뢰인과 협회 기록을 밤늦게까지 검토한다 [대비 +3 / 정신력 -5]','좀 더 깊게 확인한 끝에 예외 상황까지 검토했다. 사전 대비 +3.',{prep:3},{fx:{sp:-5}}),
                z('의뢰인의 이야기를 들으며 신뢰를 쌓는다 [대비 +1 / 정신력 +4]','불안의 원인을 듣고 한결 편해진 의뢰인을 보았다. 사전 대비 +1.',{prep:1},{fx:{sp:4}})
            ]},
        null,null,
        {title:'대피 결정',story:'지금까지 수집한 정보와 확보한 지원을 종합해 보니, 더 이상 위험을 가볍게 볼 수 없다. '+n+'은(는) 당신의 결정을 기다린다.\n\n'+(zweiCanEvacuate()?'현재 확보한 대비책으로 안전한 곳에 인계할 수 있다.':'현재 준비로는 비상 대피의 안전을 보장할 수 없다. 동행을 계속하며 직접 싸워야 한다.'),
            choices:[
                z('의뢰인을 안전한 장소로 대피시킨다 [대비 '+need+' 소모]','의뢰인을 안전한 장소에 인계했다. 다음 교전에서는 직접 보호할 필요가 없다.',{evacuate:true},{req:{zweiEvacuate:true}}),
                z('대피하지 않고 의뢰인과 동행하며 대비를 보완한다 [대비 +1]','대피를 미루고 남은 위험에 대비했다. 교전 시 곁에서 지켜야 한다. 사전 대비 +1.',{prep:1}),
                z('의뢰인의 상태를 돌보고 교전에 대비한다 [대상 체력 15% 회복]','마지막으로 상태를 점검하고 의뢰인과 함께 현장에 남았다.',{heal:.15})
            ]},
        {title:'첫 번째 위협',story:(a.evacuated?n+'의 안전을 확인한 직후 위협이 모습을 드러냈다. 의뢰인은 안전한 곳에 있으므로 눈앞의 적에게 집중할 수 있다.':n+'의 곁에서 위협이 모습을 드러냈다. 이제 눈앞의 적과 맞서면서 의뢰인의 안전도 책임져야 한다.\n\n명중한 적 기본 공격 3회마다 의뢰인이 표적이 된다. 보호막으로 대신 받아낼 수 있다.')+'\n\n'+(threats[a.client]||'위협이 눈앞에 나타났다.')+' 지금은 계약의 목적을 잊지 않는 것이 중요하다.',
            choices:[combat(a.evacuated?'의뢰인의 대피를 확인하고 적과 맞선다':'의뢰인을 지키며 적과 맞선다','첫 번째 위협을 막아냈다. 아직 계약은 끝나지 않았다.')]},
        null,null,
        {title:'계약의 마지막 날',story:'계약 종료를 앞두고 '+n+'을(를) 인계할 때가 되었다. 그동안 마련한 마지막 안전 조치를 확인한다.\n\n'+(a.evacuated?'의뢰인은 안전한 곳에 대피한 상태지만 마지막 인계에는 별도의 대비가 필요하다.':'의뢰인은 여전히 당신과 동행하고 있다.')+(zweiCanHandoff()?' 현재 확보한 준비로 위험을 피해 인계할 수 있다.':' 충분한 준비가 없어 남은 위협을 직접 막아야 한다.'),
            choices:[
                z('위험을 피해 협회에 인계한다 [대비 '+handoff+' 소모]','마지막 위험을 예방하고 의뢰인을 안전하게 인계했다.',{handoff:true},{req:{zweiHandoff:true}}),
                combat(a.evacuated?'남은 위협을 홀로 처리한다':'마지막까지 의뢰인의 곁을 지킨다','마지막 위협을 막아내고 의뢰인을 협회에 인계했다.')
            ]}
    ];
    for(const [step,list] of Object.entries(zweiEscortVariants)) {
        const i=Number(step), row=list[a.variants?.[step]] || list[0];
        const [title,story,normal,intensive,care]=row;
        const j=list.indexOf(row);
        // 사건별로 낮은 대비의 대안을 달리해 동일한 상황에서도 체력과 정신력을 비교할 수 있다.
        const rest=[
            {label:'정신력 +5',fx:{sp:5}},
            {label:'일반 체력 +4',fx:{hp:4}},
            {label:'정신력 +7',fx:{sp:7}},
            {label:'대상 체력 15% 회복',step:{heal:.15}},
            {label:'일반 체력 +6',fx:{hp:6}}
        ][j];
        const warningRest=[
            {label:'대상 체력 10% 회복',step:{heal:.1}},
            {label:'정신력 +3',fx:{sp:3}},
            {label:'대상 체력 15% 회복',step:{heal:.15}},
            {label:'일반 체력 +4',fx:{hp:4}},
            {label:'정신력 +5',fx:{sp:5}}
        ][j];
        const heal=[.35,.45,.30,.25,.40][j];
        const finalHeal=[.25,.20,.35,.30,.25][j];
        let choices;
        if (i===1) choices=[
            z(normal[0]+' [대비 +2]',normal[1]+' 사전 대비 +2.',{prep:2}),
            support(intensive[0],intensive[1],4),
            z(care[0]+' ['+rest.label+']',care[1],rest.step||{},{fx:rest.fx||{}})
        ];
        if (i===2) choices=[
            z(normal[0]+' [대비 +2]',normal[1]+' 사전 대비 +2.',{prep:2}),
            z(intensive[0]+' [대비 +3 / 정신력 -6]',intensive[1]+' 사전 대비 +3.',{prep:3},{fx:{sp:-6}}),
            z(care[0]+' [대비 +1 / '+warningRest.label+']',care[1]+' 사전 대비 +1.',{prep:1,...warningRest.step},{fx:warningRest.fx||{}})
        ];
        if (i===5) choices=[
            z(normal[0]+' [대상 체력 '+Math.round(heal*100)+'% 회복]',normal[1],{heal}),
            z(intensive[0]+' [대비 +3 / 정신력 -3]',intensive[1]+' 사전 대비 +3.',{prep:3},{fx:{sp:-3}}),
            z(care[0]+(a.evacuated?' · 다시 합류 [대비 +1 / 정신력 +5]':' [대비 +1 / 정신력 +5]'),care[1]+' 사전 대비 +1.',{prep:1,returnClient:true},{fx:{sp:5}})
        ];
        if (i===6) choices=[
            z(normal[0]+' [대비 +2]',normal[1]+' 사전 대비 +2.',{prep:2}),
            support(intensive[0],intensive[1],4),
            z(care[0]+' [대상 체력 '+Math.round(finalHeal*100)+'% 회복]',care[1],{heal:finalHeal})
        ];
        stages[i]={title,story:substitute(story)+(i>=5&&a.evacuated?'\n\n의뢰인은 현재 안전한 장소에 대피해 있다.':''),choices,variantKey:'zwei_'+i+'_'+j};
    }
    stages.forEach((e,i)=>{
        const prepText=(a.evacuated||i===7)?'안전 인계 필요 대비 '+handoff:'대피 필요 대비 '+need;
        put({id:'zwei_escort_'+i,...e,variantKey:e.variantKey||'zwei_fixed_'+i,activity:zweiEscortCosts[i],
            story:e.story+'\n\n보호 대상 '+n+' · '+a.hp+'/'+a.maxHp+' · 현재 대비 '+a.prep+' / '+prepText,
            choices:e.choices.map(x=>({...x,activity:zweiEscortCosts[i]}))});
    });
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
    el('small','임무 '+a.step+'/'+zweiEscortSteps(a)+' · 보호 대상 체력 '+a.hp+'/'+a.maxHp,parent);
    el('small','사전 대비 '+a.prep+'/'+(a.evacuated?zweiHandoffNeed(a):zweiEvacuationNeed(a))+' · '+(a.evacuated?'안전 장소 대피 중':'동행 중'),parent);
    if(a.version===2) el('small','위험도 '+fixerDanger[fixerState().active.d]+' · '+(a.evacuated?'최종 인계에 필요한 대비량':'대피에 필요한 대비량'),parent);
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
    placements:[['right','left']],description:'길고 가느다란 검신과 검은 강철 가드가 특징인 협회 지급 양손검.'};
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

// 1과 진입 연출. 방패 면·테두리·숫자를 별도 SVG 레이어로 제작하여 조립 순서대로 재생한다.
// 외부 이미지와 폰트 없이 그리며, 실제 1과 배치와 개발자 미리보기가 같은 SVG를 사용한다.
function zweiAscensionEmblem() {
    const outline = 'M53 29H207L222 44V173C222 222 190 250 130 274C70 250 38 222 38 173V44Z';
    return `<svg viewBox="0 0 260 300" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
<defs>
  <linearGradient id="za-navy" x1="0" x2="1" y1="0" y2="1">
    <stop offset="0" stop-color="#263d60"/><stop offset=".56" stop-color="#162743"/><stop offset="1" stop-color="#101c35"/>
  </linearGradient>
  <linearGradient id="za-gold" x1="0" x2=".75" y1="0" y2="1">
    <stop offset="0" stop-color="#f3dc93"/><stop offset=".48" stop-color="#c6a24d"/><stop offset=".74" stop-color="#fae8ae"/><stop offset="1" stop-color="#b28a3c"/>
  </linearGradient>
  <linearGradient id="za-shine" x1="0" x2="1" y1="0" y2="0">
    <stop offset="0" stop-color="#fff3bd" stop-opacity="0"/><stop offset=".5" stop-color="#fff3bd" stop-opacity=".44"/><stop offset="1" stop-color="#fff3bd" stop-opacity="0"/>
  </linearGradient>
  <clipPath id="za-shield-clip"><path d="${outline}"/></clipPath>
</defs>
<!-- 좌우 청색 방호판 -->
<g class="za-panel-left">
  <path d="M130 29H53L38 44V173C38 222 70 250 130 274Z" fill="url(#za-navy)" stroke="#070d19" stroke-width="2"/>
  <path d="M53 49L63 39H126V258C79 236 53 212 53 174Z" fill="#294363" opacity=".26"/>
</g>
<g class="za-panel-right">
  <path d="M130 29H207L222 44V173C222 222 190 250 130 274Z" fill="url(#za-navy)" stroke="#070d19" stroke-width="2"/>
  <path d="M134 39H197L207 49V174C207 212 181 236 134 258Z" fill="#142039" opacity=".42"/>
</g>
<!-- 외곽 방패 프레임 및 내부 황동 테두리 -->
<g class="za-frame">
  <path d="${outline}" fill="none" stroke="#07101f" stroke-width="10" stroke-linejoin="round"/>
  <path class="za-trace" d="${outline}" fill="none" stroke="url(#za-gold)" stroke-width="4.7" stroke-linejoin="round" pathLength="1"/>
  <path class="za-trace za-inner-trace" d="M59 41H201L210 50V173C210 214 181 239 130 261C79 239 50 214 50 173V50Z" pathLength="1" fill="none" stroke="#d7bc73" stroke-width="1.8" stroke-linejoin="round"/>
  <g class="za-rivets" fill="url(#za-gold)">
    <path d="M60 49L65 54L60 59L55 54Z M200 49L205 54L200 59L195 54Z"/>
    <path d="M60 177L63 180L60 183L57 180Z M200 177L203 180L200 183L197 180Z"/>
    <path d="M75 217L130 243L185 217" fill="none" stroke="#c6a24d" stroke-width="2"/>
    <path d="M114 237L130 246L146 237" fill="none" stroke="#f1d992" stroke-width="2"/>
  </g>
</g>
<!-- 숫자 2는 폰트가 아닌 독립 경로이다. -->
<g class="za-number">
  <path d="M87 100V87Q87 69 105 69H151Q173 69 173 91V111L119 170H173V193H87V172L150 103V92H111V100Z" fill="#f2efe6" stroke="#111c30" stroke-width="3" stroke-linejoin="round"/>
  <path d="M87 100V87Q87 69 105 69H111V92H111V100Z M151 170H173V193H151Z" fill="url(#za-gold)"/>
  <path d="M112 73H150Q168 73 168 91" fill="none" stroke="#fffaf1" stroke-width="1.25" opacity=".75"/>
</g>
<!-- 완성 직후 방패 위로 스치는 빛 -->
<g clip-path="url(#za-shield-clip)" pointer-events="none">
  <path class="za-sweep" d="M-60 290L-12 290L127 0H79Z" fill="url(#za-shine)"/>
  <path class="za-seam" d="M130 35V268" stroke="#ffeab0" stroke-width="3"/>
</g>
</svg>`;
}

function zweiAscensionScene() {
    if (document.querySelector('.zwei-ascension')) return;
    const d = document.createElement('dialog');
    d.className = 'oracle-ascension zwei-ascension';
    d.setAttribute('aria-label', '츠바이 협회 1과 진입 연출');
    const art = el('div', null, d, 'oracle-ascension-art zwei-ascension-art');
    const logo = el('div', null, art, 'zwei-ascension-logo');
    logo.innerHTML = zweiAscensionEmblem();
    el('div', 'ZWEI ASSOCIATION', art, 'za-kicker');
    el('h2', '1과', art, 'za-title');
    el('p', '당신을 지키는 방패', art, 'za-subtitle');
    const b = el('button', '계속', art, 'za-continue');
    b.type = 'button';
    b.onclick = () => d.close();
    d.addEventListener('close', () => d.remove(), {once:true});
    document.body.append(d);
    d.showModal();
}
