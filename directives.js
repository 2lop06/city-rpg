// ============================================================
// directives.js — 검지 지령
// 지령 목록, 수령/수행/실패/승급, 대행자 연출, 전용 전투. 지령 자체를 늘릴 때 이 파일을 참고한다.
// 제작용 안내: CREATOR_GUIDE.md 참고
// ============================================================

// Persistent Index directives. Delays count exploration advances, not UI clicks.
// 검지 지령의 내용·발동 및 완료 조건 데이터.
const directives = [
    {
        id: 'bridge',
        text: '다리에서 처음 마주친 사람에게 인사하라.',
        delay: 1,
        story: '지령을 접어 넣고 곧장 다리로 향했다. 난간 아래로 탁한 물이 흐른다. 반대편에서 장바구니를 든 노인이 걸어온다. 당신과 눈이 마주치자 노인은 걸음을 늦춘다.',
        act: '노인에게 인사한다',
        result: '노인은 잠시 놀라더니 인사를 돌려준다. 당신은 그 이유를 묻지 않고 길을 떠났다.'
    },
    {
        id: 'prosthetic',
        text: '처음 만난 전신 의체의 인물을 분해하라.',
        delay: 4,
        jitter: 3,
        story: '며칠 동안 거리를 오가던 중 금속성 발소리가 들린다. 전신 의체를 사용하는 여행자가 길을 묻는다. 접어 둔 지령이 떠오른다. 상대는 당신의 망설임을 눈치채고 한 걸음 물러선다.',
        act: '지령을 수행하기 위해 맞선다',
        result: '교전 끝에 지령을 수행했다. 텅 빈 거리에는 아무런 설명도 남지 않았다.',
        battle: 'directiveCyborg',
        merit: 2
    },
    {
        id: 'envelope',
        text: '다음 분기에 붉은 문 앞에 빈 봉투를 놓아라.',
        delay: 1,
        quarter: 1,
        story: '지정된 분기가 되었다. 붉은 문 앞에는 우편함도 이름표도 없다. 안쪽에서 인기척이 들리지만 지령에는 문을 두드리라는 말이 없다.',
        act: '빈 봉투를 문 앞에 놓는다',
        result: '봉투를 내려놓고 돌아섰다. 문은 끝내 열리지 않았다.'
    },
    {
        id: 'shop',
        text: '둥지의 상점에서 가장 싼 물건을 구입하라.',
        delay: 1,
        area: 'nest',
        story: '둥지 상점의 진열대에는 값비싼 상품 사이에 작은 연필 한 자루가 놓여 있다. 점원은 300 안이라고 말한다. 당신은 지령의 문장을 다시 떠올린다.',
        act: '연필을 구입한다 (300 안)',
        result: '연필을 받았다. 평범한 영수증 외에는 아무것도 달라지지 않았다.',
        money: 300
    },
    {
        id: 'crane',
        text: '종이학을 접어 빈 벤치 위에 놓아라.',
        delay: 1,
        story: '낡은 벤치가 있는 작은 쉼터에 도착했다. 주머니에서 종이를 꺼내자 바람이 종이 끝을 흔든다. 주변에는 아무도 없다.',
        act: '종이학을 접는다',
        scene: '몇 번의 접기 끝에 종이학이 완성됐다. 벤치에는 빗물이 조금 고여 있다. 마른 자리를 찾아 종이학을 내려놓을 수 있다.',
        final: '종이학을 벤치에 놓는다',
        result: '종이학을 남겨 두었다. 돌아보니 바람에 날개가 조금 흔들렸다.'
    },
    {
        id: 'clock',
        text: '시계방에서 세 번째 종소리를 듣고 나오라.',
        delay: 1,
        story: '시계방의 주인은 수리 중인 시계에서 눈을 떼지 않는다. 첫 번째 종소리가 울리고, 손님이 들어왔다가 나간다. 두 번째 소리 뒤 주인은 문을 닫을 준비를 한다.',
        act: '세 번째 종소리까지 기다린다',
        result: '세 번째 종소리가 울렸다. 당신은 약속된 대로 가게를 나왔다.',
        follow: true
    },
    {
        id: 'water',
        text: '물을 한 잔 받아 아무 말 없이 돌려주어라.',
        delay: 2,
        jitter: 2,
        story: '노점 주인이 목이 마르면 물을 마시라고 권한다. 유리잔에 담긴 물이 햇빛을 반사한다. 주변 손님들은 저마다 이야기를 나누고 있다.',
        act: '물을 받아 말없이 돌려준다',
        result: '주인은 의아한 표정을 지었지만 잔을 받아 들었다.'
    },
    {
        id: 'ledger',
        text: '장부의 빈 줄에 자신의 이름을 적어라.',
        delay: 2,
        rank: 1,
        story: '연락책이 오래된 장부를 펼쳐 보인다. 여러 이름 사이에 한 줄만 비어 있다. 그 줄에 무엇이 기록될 예정이었는지는 알 수 없다.',
        act: '빈 줄에 이름을 적는다',
        result: '연락책은 장부를 닫고 떠났다.',
        merit: 2
    },
    {
        id: 'delivery',
        text: '봉인된 지령을 지정된 수행자에게 전달하라.',
        delay: 2,
        rank: 1,
        story: '지정된 골목에 수행자가 기다리고 있다. 그는 봉투를 바라보며 자신의 이름을 확인해 준다. 봉인은 온전하다.',
        act: '봉투를 그대로 전달한다',
        result: '수행자는 봉투를 받아 떠났다.',
        merit: 2
    },
    {
        id: 'archive',
        text: '지난 지령의 기록 세 장을 지정된 상자에 보관하라.',
        delay: 1,
        rank: 1,
        story: '기록 보관실에는 번호가 붙은 상자들이 줄지어 있다. 지정된 상자는 비어 있다. 당신은 전달받은 기록 세 장을 꺼낸다.',
        act: '기록을 상자에 넣는다',
        result: '기록을 보관했다. 담당자는 아무 질문도 하지 않았다.',
        merit: 3
    }
];
const indexCombatMerit = 40, indexPromotionMerit = 80;
// 검지 전용 전투 관련 데이터.
const indexCombat = [
    ['blockade', '봉쇄된 골목의 무장 조직을 제압하라.', '무장 조직의 집행자', 180, 25],
    ['blade', '흰 천을 두른 검객과 맞서라.', '숙련된 검객', 230, 32],
    ['guard', '지정된 창고의 경비를 제압하라.', '강화 경비원', 270, 36],
    ['executor', '지령을 거부한 무장 해결사를 제압하라.', '무장 해결사', 350, 44],
    ['proxy', '지령을 수행하지 않은 자의 도주를 막아라.', '도주한 수행자', 440, 52]
];
for (const[id, text, name, hp, atk] of indexCombat) {
    const battle = 'index_' + id;
    enemies[battle] = {name, hp, atk};
    directives.push({
        id,
        text,
        delay: 1,
        battle,
        combat: true,
        rank: ['executor', 'proxy'].includes(id) ? 1: 0,
        merit: 4,
        story: '지령에 적힌 장소에 도착했다. ' + name + '이 길을 막고 있다.',
        act: '지령을 수행한다',
        result: '지령을 완수했다.'
    });
}
const indexPromotionId = 'proxy_first';
enemies.indexFirstTarget = {name: '지령 미수행자 · 라온', hp: 320, atk: 40};
directives.push({
    id: indexPromotionId,
    text: '지령을 수행하지 않은 라온의 후두엽을 으깨라.',
    delay: 1,
    battle: 'indexFirstTarget',
    merit: 5,
    story: '지령에 적힌 이름의 주인이 당신 앞에 있다. 그는 당신이 내민 종이를 보지도 않고 한 걸음 물러선다. 검집에서 칼날이 빠져나오는 소리가 좁은 공간에 울린다. 그가 무엇을 알고 있는지는 알 수 없지만, 순순히 응할 생각이 없다는 것만은 분명하다.',
    act: '지령을 수행한다',
    result: '지령을 완수했다.'
});

// 검지의 전용 승진 조건 검사.
function indexPromotionReady() {
    return isIndex() && s.life.social.rank === 0 && s.life.social.merit >= indexPromotionMerit && directiveState().pending.length === 0;
}

// 검지 지령 관련 저장 상태 초기화·조회.
function directiveState() {
    return s.life.directives ??= {failed: 0, pending: [], last: null, expelled: false, hunt: false, history: []};
}

function isIndex() {
    return s.life.social.member === 'index';
}

// 새 지령을 수령할 때 처리.
function issueDirective(id) {
    const d = directiveState(), t = directives.find(x => x.id === id);
    if (!isIndex() || !t || (id === indexPromotionId && !indexPromotionReady()) || d.pending.length >= 2 || d.pending.some(x => x.id === id)) return;
    d.pending.push({
        id,
        day: s.day + t.delay + Math.floor(Math.random() * ((t.jitter || 0) + 1)),
        quarter: s.life.quarter + (t.quarter || 0)
    });
    d.last = id;
    record('지령 수령: ' + t.text);
    if (id === indexPromotionId) {
        s.life.social.rank = 1;
        record('검지 · 대행자가 됨');
        journalAdd('검지 · 대행자가 됨');
        indexProxyScene();
    }
}

// 수행 또는 미수행 결과와 누적 횟수 처리.
function resolveDirective(id, ok) {
    const d = directiveState(), i = d.pending.findIndex(x => x.id === id);
    if (!isIndex() || i < 0) return;
    d.pending.splice(i, 1);
    d.history.push({id, ok, quarter: s.life.quarter});
    const t = directives.find(x => x.id === id);
    if (ok) {
        s.life.social.merit += t.merit || 1;
        record('지령 수행: ' + t.text);
        if (t.follow) scheduleLife('indexClockReturn', 2);
        return;
    }
    d.failed++;
    record('지령 미수행 ' + d.failed + '회');
    line('지령 미수행 횟수: ' + d.failed + '/3');
    if (d.failed >= 3) {
        leaveAffiliation();
        d.expelled = true;
        journalAdd("검지에서 제적됨");
        d.hunt = true;
        d.pending = [];
        line('검지에서 제적되었다. 당신을 찾아올 대행자가 있다는 소문이 들린다.');
    }
}

// 선택지에서 지령 전용 효과 처리.
function directiveEffect(f) {
    if (f.directiveIssue) issueDirective(f.directiveIssue);
    if (f.directiveDone) resolveDirective(f.directiveDone, true);
    if (f.directiveFail) resolveDirective(f.directiveFail, false);
    if (f.directiveHunt) directiveState().hunt = false;
}

// 지령의 현재 진행 단계에 맞는 전용 사건 실행.
function directiveAdvance() {
    const d = directiveState();
    if (d.hunt) {
        start('directivePunishment');
        return true;
    }
    if (!isIndex()) return false;
    const p = d.pending.find(p => {
        const t = directives.find(x => x.id === p.id);
        return t && s.day >= p.day && s.life.quarter >= p.quarter && (!t.area || t.area === s.zones.area)
    });
    if (p) {
        start('directive_do_' + p.id);
        return true;
    }
    return false;
}

// 일반 추첨에 포함할 검지 전용 사건 후보.
function directivePool() {
    const d = directiveState();
    if (!isIndex() || s.zones.area !== 'backstreet' || d.pending.length >= 2) return [];
    const rank = s.life.social.rank, merit = s.life.social.merit;
    const available = directives.filter(t => t.id !== indexPromotionId && (t.rank || 0) <= rank && (!t.combat || rank >= 1 || merit >= indexCombatMerit) && !d.pending.some(p => p.id === t.id) && t.id !== d.last);
    const pool = available.flatMap(t => Array(t.combat ? 5: 1).fill('directive_receive_' + t.id));
    if (indexPromotionReady()) pool.push(...Array(5).fill('directive_receive_' + indexPromotionId));
    return pool.length ? [pool[Math.floor(Math.random() * pool.length)]]: [];
}

function directivePanel(parent) {
    const d = directiveState();
    if (!isIndex() && !d.hunt) return;
    const box = el('div', null, parent, 'directive-panel');
    el('strong', isIndex() ? '검지 · 지령 미수행 ' + d.failed + '/3': '검지 제적 · 추적 중', box);
    if (isIndex()) {
        el('small', '지령 수행 ' + directiveSuccesses() + '회', box);
        if (s.life.social.rank === 2 && oracleState().terminal) el('p', '신탁단말기 · ' + gear[oracleState().terminal].name, box);
        el('small', d.pending.length ? '받은 지령': '받은 지령 없음', box);
        for (const p of d.pending) el('p', directives.find(t => t.id === p.id)?.text || p.id, box);
    }
}

for (let i = catalogue.length - 1; i >= 0; i--) if (catalogue[i].gate?.member === 'index') catalogue.splice(i, 1);
for (const t of directives) {
    put({
        id: 'directive_receive_' + t.id,
        title: '접힌 지령',
        story: '연락책이 접힌 종이를 건네고 말없이 떠난다. 종이를 펼치자 한 문장이 적혀 있다.\n“' + t.text + '”',
        activity: 5,
        choices: [{text: '지령을 받아 보관한다', fx: {directiveIssue: t.id}, result: '지령을 기억해 두었다.'}]
    });
    const refuse = {
        text: '지령을 수행하지 않는다',
        fx: {directiveFail: t.id},
        result: '당신은 지령을 따르지 않기로 했다.',
        activity: 5
    };
    const complete = {
        text: t.final || t.act,
        fx: {directiveDone: t.id, ...(t.money ? {money: -t.money}: {})},
        ...(t.money ? {req: {money: t.money} }: {}),
        ...(t.battle ? {battle: t.battle, failFx: {directiveFail: t.id} }: {}),
        result: t.result,
        activity: 15
    };
    put({
        id: 'directive_do_' + t.id,
        title: '지령 수행',
        story: t.story,
        choices: [t.scene ? {text: t.act, next: 'directive_step_' + t.id}: complete, refuse]
    });
    if (t.scene) put({
        id: 'directive_step_' + t.id,
        title: '지령 수행',
        story: t.scene,
        choices: [complete, refuse]
    });
}
enemies.directiveCyborg = {name: '전신 의체 여행자', hp: 85, atk: 15};
enemies.directiveExecutor = {name: '검지의 대행자', hp: 260, atk: 38, res: {출혈: .6, 화상: .7} };
put({
    id: 'directivePunishment',
    title: '세 번째 불이행',
    story: '골목의 끝에 흰 옷을 입은 대행자가 서 있다. 그는 당신의 이름과 세 번의 불이행을 확인한다. 이미 검지의 일원이 아닌 당신에게 마지막 지령이 내려졌다고 말한다. 검을 뽑는 그의 움직임에는 망설임이 없다.',
    choices: [{
        text: '대행자에게 맞선다',
        battle: 'directiveExecutor',
        fx: {directiveHunt: true},
        failFx: {directiveHunt: true, ending: '지령의 끝'},
        result: '대행자를 쓰러뜨리고 살아남았다.',
        activity: 20
    }]
});
// Legacy scheduled follow-up is converted to a new receipt rather than an untracked task.
put({
    id: 'indexClockReturn',
    title: '멈춘 시계',
    gate: {member: 'index', area: 'backstreet'},
    story: '연락책이 시계방의 이야기를 꺼낸다. 두 분기 전 들었던 종소리가 아직도 기억난다. 그는 그날 이후 가게가 문을 닫았다고 말하고 떠난다.',
    choices: [{text: '그 말을 기억한다', result: '지령의 의미는 여전히 알 수 없다.', activity: 5}]
});

// 검지 대행자 승진 연출.
function indexProxyScene() {
    if (document.querySelector('.index-proxy-scene')) return;
    const d = document.createElement('dialog');
    d.className = 'index-proxy-scene ceremony-rework cr-index';
    d.setAttribute('aria-label', '대행자');
    const art = el('div', null, d, 'index-proxy-art');
    const logo = el('div', null, art, 'index-proxy-logo');
    // SVG 전체를 CSS로 이동하거나 흐리게 하지 않는다.
    // 각 경로의 투명도와 SVG 좌표만 시간에 따라 바꾼다. 초기값도 명시하여
    // 대기 중인 레이어나 기본값(검정 채움)이 화면에 잠깐 비치는 것을 방지한다.
    const moonPaths = ["M84 98 C48 119 37 154 46 190 C55 229 85 245 120 245 C157 245 187 223 195 187 C203 152 188 116 154 98 C183 120 195 154 186 184 C176 218 151 238 120 238 C88 238 61 219 51 185 C42 153 55 121 84 98Z", "M83 99 C56 119 47 149 55 178 C65 207 90 225 120 225 C151 225 177 205 185 176 C193 147 180 116 154 99 C178 120 187 148 179 175 C170 202 147 220 120 220 C92 220 70 201 60 176 C50 149 59 121 83 99Z"];
    const petalPaths = ["M119 40 C109 51 103 57 111 64 L120 72 C132 65 132 54 119 40Z", "M110 70 C101 58 93 60 81 65 C86 78 97 86 111 79 L101 73Z", "M126 70 C137 57 148 61 157 69 C148 82 137 87 125 78 L137 73Z", "M109 82 C96 84 94 94 95 111 L106 110 C113 99 114 89 109 82Z", "M127 82 C141 85 144 96 141 110 L131 107 C126 97 124 89 127 82Z"];
    const handPaths = ["M104 151 C108 130 110 105 112 83 L113 66 C126 79 129 100 125 121 L121 145 L133 142 Q138 142 140 147 L145 142 Q150 140 148 146 L143 155 L146 167 L147 179 L137 196 Q133 201 131 194 L132 184 L137 179 L127 173 L116 178 Q128 188 130 201 L128 214 Q117 217 106 213 C97 199 92 184 92 172 L96 160 Q98 154 104 151Z", "M113 78 C124 92 124 111 120 134 M112 89 C113 110 110 132 107 149 M104 151 Q120 145 133 142 M98 160 Q117 151 134 151 L144 164 M94 169 Q114 159 132 159 L146 178 M140 147 L143 155"];
    const show = (begin, duration, alpha, transient=false) => {
        const values = transient ? `0;${alpha};${alpha*.7};0` : `0;${alpha}`;
        const times = transient ? '0;.22;.58;1' : '0;1';
        return `opacity="0" data-ix-final-opacity="${transient?0:alpha}"><animate attributeName="opacity" begin="${begin}s" dur="${duration}s" values="${values}" keyTimes="${times}" fill="freeze"/>`;
    };
    const draw = (begin,duration) => `<animate attributeName="stroke-dashoffset" from="1" to="0" begin="${begin}s" dur="${duration}s" fill="freeze"/>`;
    const halo = (d, filled, main, begin, duration, strokeDraw=false) => {
        const line = (color, width, alpha, fill, cls='') => `<path ${cls?'class="'+cls+'" ':''}d="${d}" pathLength="1" fill="${fill}" stroke="${color}" stroke-width="${width}" ${strokeDraw?'stroke-dasharray="1" stroke-dashoffset="1"':''} ${show(begin,duration,alpha)}${strokeDraw?draw(begin,duration):''}</path>`;
        return line('#1669ed',filled?11:12,.12,'none')+
            line('#278fff',filled?6:7,.22,'none')+
            line('#68baff',filled?2.5:4,.4,'none')+
            line(filled?'none':main,2.2,1,filled?main:'none','ix-core');
    };
    // transform은 SVG 속성만 애니메이션: CSS transform-box, 그룹 opacity, 필터를 모두 피한다.
    const movement = (content, begin, duration, cx, cy, dx, dy, scale=1, rotation=0) =>
        `<g><animateTransform attributeName="transform" type="translate" from="${dx} ${dy}" to="0 0" begin="${begin}s" dur="${duration}s" calcMode="spline" keySplines=".18 .72 .25 1" fill="freeze"/><g transform="translate(${cx} ${cy})"><g><animateTransform attributeName="transform" type="rotate" from="${rotation}" to="0" begin="${begin}s" dur="${duration}s" fill="freeze"/><g><animateTransform attributeName="transform" type="scale" from="${scale}" to="1" begin="${begin}s" dur="${duration}s" fill="freeze"/><g transform="translate(${-cx} ${-cy})">${content}</g></g></g></g></g>`;
    const petals = [[.88,119,56,0,-20,-9],[1.06,100,73,-23,-7,-24],[1.18,141,73,24,-7,24],[1.31,104,96,-13,18,-15],[1.42,135,96,13,18,15]];
    const moon = movement(moonPaths.map(d=>halo(d,true,'#e1f6ff',.12,.95)).join(''),.12,1.10,120,171,0,18,.76,-13);
    const flower = petalPaths.map((d,i)=>{
        const [t,x,y,dx,dy,r]=petals[i];
        return movement(halo(d,true,'#63baff',t,.54),t,.60,x,y,dx,dy,.35,r);
    }).join('');
    const hand = movement(handPaths.map((d,i)=>halo(d,false,'#e1f5ff',i?2.43:1.76,i?.57:1.04,true)).join(''),1.64,1.31,120,214,0,20,1,-4);
    logo.innerHTML = `<svg viewBox="0 0 240 284" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" shape-rendering="geometricPrecision" fill="none" stroke="none">
<g stroke-linecap="round" stroke-linejoin="round">${moon}${flower}${hand}</g>
<g class="ix-fx" fill="none" stroke="#83caff" stroke-width="1.25"><circle fill="none" cx="120" cy="149" r="100" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" ${show(.18,1.18,.90,true)}${draw(.18,.84)}</circle><circle fill="none" cx="120" cy="149" r="110" stroke-dasharray="1 15" ${show(.32,1.10,.54,true)}</circle></g>
<path class="ix-fx" d="M119 39C119 83 116 103 112 150L106 210" pathLength="1" stroke="#e6faff" stroke-width="2" stroke-linecap="round" fill="none" stroke-dasharray="1" stroke-dashoffset="1" ${show(2.76,.72,.95,true)}${draw(2.76,.58)}</path>
<g class="ix-fx" fill="none" stroke="#b7eaff" stroke-width="1.7"><path fill="none" d="M119 30V12M93 50L79 38M145 50L160 38M84 78H65M156 78H175" ${show(3.01,.78,1,true)}</path><circle fill="none" cx="119" cy="76" r="45" ${show(3.01,.78,.5,true)}</circle></g>
</svg>`;
    el('div', 'THE INDEX', art, 'index-proxy-kicker');
    el('h2', '대행자', art);
    el('p', '지령이 가르키는 곳', art);
    const b = el('button', '계속', art);
    b.type = 'button';
    b.onclick = () => d.close();
    d.addEventListener('close',() => d.remove(), {once: true});
    document.body.append(d);
    prepareReleaseCeremony(d,art,b,"index");
    d.showModal();
    startIndexProxyVector(logo.querySelector("svg"));
}

// 대행자 그림의 시간축을 매번 0부터 시작한다. 일반 환경에서는 SVG 자체가 재생한다.
// 동작 줄이기 또는 SVG 애니메이션 미지원이면 완성된 정지 로고를 보여준다.
function startIndexProxyVector(svg) {
    if (!svg) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (typeof svg.setCurrentTime === "function" && typeof svg.pauseAnimations === "function" && typeof svg.unpauseAnimations === "function") {
        svg.pauseAnimations();
        svg.setCurrentTime(reduced ? 10 : 0);
        if (!reduced) svg.unpauseAnimations();
        return;
    }
    // 명시한 최종 투명도와 완성된 선을 적용. 임시 효과는 모두 숨긴다.
    svg.querySelectorAll("animate,animateTransform").forEach(el=>el.remove());
    svg.querySelectorAll("[data-ix-final-opacity]").forEach(el=>{
        el.setAttribute("opacity",el.getAttribute("data-ix-final-opacity"));
        if (el.hasAttribute("stroke-dashoffset")) el.setAttribute("stroke-dashoffset","0");
    });
}
