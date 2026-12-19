// ============================================================
// fixer.js — 해결사 등급·의뢰·특색
// 의뢰 유형·위험도·공적, 등급 승급 및 특색 이명 생성. 기존 사무소는 offices.js에서 확인.
// 제작용 안내: CREATOR_GUIDE.md 참고
// ============================================================

// Fixer contracts: persisted quarterly board and independent grade merit.
// 해결사 의뢰 위험도 데이터.
const fixerDanger = ['뜬소문', '도시 괴담', '도시 전설', '도시 질병', '도시 악몽', '도시의 별'];
const fixerMerit = [
    [3, 5, 10, 20, 40, 80],
    [2, 4, 8, 16, 32, 64],
    [1, 3, 5, 10, 20, 40],
    [1, 2, 4, 8, 16, 32],
    [0, 1, 3, 5, 10, 20],
    [0, 1, 2, 4, 8, 16],
    [0, 0, 1, 3, 5, 10],
    [0, 0, 1, 2, 4, 8],
    [0, 0, 0, 1, 3, 5]
];
// 해결사 진급 공적 기준.
const fixerCosts = [15, 20, 25, 32, 40, 48, 60, 80];
// 해결사 의뢰 분류.
const fixerTypes = [
    ['전투', '골목의 위협 제거', '주민들이 위협을 가하는 자를 처리해 달라고 요청했다.', '대상의 은신처를 추적한다', '대상이 무기를 꺼내 들었다.'],
    ['보호', '의뢰인 호위', '의뢰인이 위험한 길을 지나야 한다.', '의뢰인과 약속 장소에서 만난다', '길목에서 습격자가 나타났다.'],
    ['조사', '실종 사건 조사', '연락이 끊긴 사람의 행방을 확인해야 한다.', '마지막 목격 장소를 조사한다', '흩어진 기록에서 단서를 찾아야 한다.'],
    ['회수', '분실 물품 회수', '의뢰인이 잃어버린 물품을 되찾아 달라고 한다.', '물품이 있는 장소를 찾아간다', '물품을 지키는 자가 앞을 막는다.'],
    ['추적', '고립된 시민 구조', '위험 지역에 고립된 시민을 구해야 한다.', '고립된 시민의 위치를 확인한다', '탈출 경로를 확보해야 한다.'],
    ['대결', '대리 결투', '의뢰인은 자신의 이름을 걸고 성립한 결투에 대신 나설 해결사를 구한다.', '계약서와 결투 조건을 확인한다', '약속 장소에는 이미 상대가 기다리고 있다. 양측이 계약을 인정하고 서로의 눈을 바라본다.'],
    ['암살', '비공개 의뢰', '정체를 밝히지 않은 의뢰인이 특정 대상의 제거를 요청했다. 계약은 공개되지 않는다.', '의뢰의 최종 조건을 확인한다', '계약에 적힌 대상과 마주했다. 이제 의뢰를 완수할지 물러날지 결정해야 한다.'],
    ['유적', '지하 유적 탐사', '오래된 시설의 조사와 지정 유물의 회수를 의뢰받았다. 귀환까지 여러 차례의 탐사가 필요하다.', '유적 탐사를 시작한다', '유적의 깊은 곳에서 마지막 임무를 수행한다.']
];
// 저장된 의뢰의 기존 0~4번은 그대로 유지한다.
const FIXER_DUEL = 5, FIXER_ASSASSINATION = 6, FIXER_RUIN = 7;
const fixerPublicTypes = [0, 1, 2, 3, 4, FIXER_DUEL, FIXER_RUIN];
const fixerPlaces = ['폐창고', '낡은 주택가', '공방 거리', '지하 통로', '물류 구역', '버려진 건물', '시장 골목', '외곽 도로'];

// 해결사 의뢰와 진급 상태 초기화·조회.
function fixerState() {
    return s.life.fixer ??= {merit: 0, quarter: -1, board: [], active: null, history: []};
}

function fixerActive() {
    return hasLicense() && occupation() === '해결사';
}

// 해결사 공적 획득 처리.
function fixerGain(d) {
    return fixerMerit[9 - clamp(Number(s.grade) || 9, 1, 9)][d];
}

const colorMeritCost = 100;
const colorPalette = [
    ['red', '붉은 빨간 적색 홍색 진홍 선홍 주홍 혈색 적홍 크림슨 레드', '#ff7777', '#b42328'],
    ['orange', '주황 오렌지 귤색 황주', '#ffab65', '#a34a00'],
    ['yellow', '노란 노랑 황색 황금 금빛 금색 골드 옐로', '#f2cf65', '#846000'],
    ['lime', '연두 라임 황록', '#b9e875', '#527800'],
    ['green', '초록 녹색 녹빛 푸른잎 에메랄드 비취 그린', '#72d6a0', '#187447'],
    ['teal', '청록 민트 터키석 옥색', '#66ded2', '#08766e'],
    ['sky', '하늘 하늘색 담청 시안 물빛', '#82dafa', '#176b96'],
    ['blue', '푸른 파란 파랑 청색 청빛 코발트 블루 군청 남색 감청', '#83aaff', '#2455b4'],
    ['purple', '보라 자색 자주 바이올렛 퍼플 라벤더', '#c7a0ff', '#7436a5'],
    ['pink', '분홍 핑크 장미색 연홍 마젠타', '#ffa0ce', '#a82b68'],
    ['brown', '갈색 밤색 고동 구리 청동 브라운', '#d3a17c', '#80502f'],
    ['gray', '회색 잿빛 회빛 은색 은빛 실버 그레이', '#b8c2ce', '#59616e'],
    ['white', '하얀 흰 백색 백빛 순백 설백 화이트 아이보리 상아색', '#ffffff', '#575b63'],
    ['black', '검은 검정 흑색 흑빛 칠흑 먹빛 블랙', '#101114', '#151515']
];

function colorMatch(name) {
    const n = String(name || '').toLowerCase();
    return colorPalette.flatMap(p => p[1].split(' ').map(k => ({p, k, i: n.indexOf(k)}))).filter(x => x.i >= 0).sort((a, b) => a.i - b.i || b.k.length - a.k.length)[0]?.p;
}

function colorTitle() {
    return fixerState().colorTitle || '';
}

function fixerRankName() {
    return colorTitle() || s.grade + '급 해결사';
}

// 특색 진급 및 이명 관련 조건.
function colorReady() {
    return fixerActive() && s.grade === 1 && !colorTitle() && fixerState().merit >= colorMeritCost;
}

function paintColorTitle(node, name = colorTitle()) {
    const p = colorMatch(name);
    node.classList.add('color-title');
    if (p) {
        node.style.setProperty('--color-dark', p[2]);
        node.style.setProperty('--color-light', p[3]);
        node.dataset.color = p[0];
    }
    return node;
}

// 특색 이명 명명 화면.
function colorNaming(box) {
    const input = el('input', null, box);
    input.type = 'text';
    input.maxLength = 24;
    input.placeholder = '별호 입력 (예: 푸른잔향)';
    const preview = el('strong', '별호 미리보기', box);
    const b = btn(
        '별호 확정',
        () => {
            const name = input.value.trim();
            if (!name || !colorReady()) return;
            fixerState().colorTitle = name;
            fixerState().merit -= colorMeritCost;
            journalAdd('특색 · ' + name + ' 부여');
            record('특색 · ' + name + ' 부여');
            line('하나 협회는 당신의 별호를 ' + name + '으로 등록했다.');
            s.life.cost = 5;
            finish();
        },
        true,
        box
    );
    input.oninput = () => {
        const name = input.value.trim();
        preview.textContent = name || '별호 미리보기';
        preview.removeAttribute('style');
        delete preview.dataset.color;
        paintColorTitle(preview, name);
        b.disabled = !name || !colorReady();
    };
    btn('아직은 때가 아니다',() => {
        s.life.cost = 5;
        finish();
    }, false, box);
}

function fixerCost() {
    return fixerCosts[9 - s.grade] ?? Infinity;
}

function fixerReady() {
    return fixerActive() && s.grade > 1 && fixerState().merit >= fixerCost();
}

function fixerRange() {
    return s.grade >= 8 ? [0, 1, 2]: s.grade >= 6 ? [1, 2, 3]: s.grade >= 4 ? [2, 3, 4]: s.grade >= 2 ? [3, 4, 5]: [4, 5];
}

// 유형에 따른 기본 보수. 유적은 진행 길이를 감안해 보수를 높인다.
function fixerReward(d, type, random = Math.random()) {
    const multiplier = type === FIXER_RUIN ? 2.5: type === FIXER_ASSASSINATION ? 1.4: 1;
    return Math.round([1800, 5000, 12000, 30000, 100000, 250000][d] * multiplier * (.85 + random * .3) / 100) * 100;
}

function fixerContract(type, id, d) {
    const range = fixerRange();
    if (type === FIXER_RUIN) d = Math.max(4, d ?? (range.includes(5) && Math.random() < .2 ? 5: 4));
    else d ??= range.length === 3 && Math.random() < .05 ? range[2]: range[Math.random() < .5 ? 0: 1];
    return {
        id, d, type,
        place: type === FIXER_RUIN ? ['봉쇄된 지하 시설', '잊힌 지하 유적', '폐쇄된 옛 연구동'][Math.floor(Math.random() * 3)]: fixerPlaces[Math.floor(Math.random() * fixerPlaces.length)],
        money: fixerReward(d, type), status: 'open'
    };
}

// 의뢰 목록 생성·갱신. 암살은 절대 게시판에 생성하지 않는다.
function fixerBoard() {
    const f = fixerState();
    if (!fixerActive() || associationActive()) return f.board;
    if (f.quarter === s.life.quarter) {
        // 이전 버전에서 저장한 분기 게시판은 수락/완료 기록을 유지한다.
        if (!f.boardVersion) {
            for (const type of [FIXER_DUEL, FIXER_RUIN]) {
                if (!f.board.some(a => a.type === type)) {
                    const i = f.board.findIndex(a => a.status === 'open' && a.type < FIXER_DUEL);
                    if (i >= 0) f.board[i] = fixerContract(type, f.board[i].id);
                }
            }
            f.boardVersion = 1;
        }
        return f.board;
    }
    f.quarter = s.life.quarter;
    f.boardVersion = 1;
    // 15건 중 유적 1건, 대결 1건을 보장하고 나머지는 일반 6종 혼합.
    const types = [FIXER_RUIN, FIXER_DUEL, ...Array.from({length: 13}, () => Math.floor(Math.random() * 6))];
    for (let i = types.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [types[i], types[j]] = [types[j], types[i]];
    }
    f.board = types.map((type, i) => fixerContract(type, `${f.quarter}-${i}`));
    return f.board;
}

// 비공개 의뢰: 별도의 제안 사건에서만 계약서를 받을 수 있다.
// 제안 데이터는 저장되어 새로고침 후에도 같은 보수/위험도가 표시된다.
function fixerPrivateEvents() {
    const a = fixerState().privateOffer;
    if (!a) return;
    put({
        id: 'fixer_private_offer',
        title: '공개되지 않는 계약',
        story: '길을 나서려던 당신 앞에 한 사람이 멈춰 섰다. 이름을 묻자 그는 계약에 필요한 것은 자신의 이름이 아니라 당신의 동의라고 답했다. 한 장의 서류에는 해결 대상과 보수만 적혀 있었다. 게시판에 올릴 수 없는 종류의 의뢰라는 설명이 덧붙었다.\n\n암살 의뢰 · ' + fixerDanger[a.d] + ' · 보수 ' + a.money.toLocaleString() + '안',
        choices: [
            {text: '비공개 의뢰를 수락한다', req: {privateContract: true}, fx: {fixerPrivate: 'accept'}, activity: 5, result: '계약이 성립했다. 다음 탐색부터 의뢰를 진행할 수 있다.'},
            {text: '의뢰를 거절한다', fx: {fixerPrivate: 'decline'}, activity: 5, result: '상대는 서류를 거두었다. 이 이야기는 어디에도 계약으로 기록되지 않는다.'}
        ]
    });
}

function fixerPrivateAllowed() {
    return fixerActive() && !associationActive() && !fixerState().active && !managementBusy('self') && !s.zones.pending;
}

function fixerOpenPrivate(d) {
    if (!fixerPrivateAllowed()) return false;
    const f = fixerState();
    f.privateSerial = (f.privateSerial || 0) + 1;
    f.privateOffer = fixerContract(FIXER_ASSASSINATION, 'private-' + s.day + '-' + f.privateSerial, d);
    f.privateDay = s.day;
    fixerPrivateEvents();
    start('fixer_private_offer');
    return true;
}

function fixerPrivateAdvance() {
    if (!fixerPrivateAllowed() || s.destination != null) return false;
    const f = fixerState();
    if (s.day - (f.privateDay ?? -10) < 10 || Math.random() >= .06) return false;
    return fixerOpenPrivate();
}

// 해결사 의뢰 선택 결과 처리.
function fixerEffect(x) {
    const f = fixerState();
    if (x.fixerPromote && fixerReady()) {
        f.merit -= fixerCost();
        s.grade--;
        journalAdd(s.grade + '급 해결사 승급');
        record(s.grade + '급 해결사 승급');
    }
    if (x.fixerPrivate && f.privateOffer) {
        if (x.fixerPrivate === 'accept' && fixerPrivateAllowed()) {
            f.active = {...f.privateOffer, status: 'accepted', stage: 0, due: s.day + 1};
        }
        f.privateOffer = null;
    }
    if (!x.fixerResult || !f.active) return;
    const a = f.active;
    if (x.fixerResult === 'stage') {
        a.stage = (a.stage || 0) + 1;
        a.due = s.day + 1;
        return;
    }
    const ok = x.fixerResult === 'win';
    if (a.managed) {
        const j = management().jobs.find(j => j.id === a.id);
        if (j) managementComplete(j, ok);
        f.active = null;
        line('의뢰 결과가 운영 창에 등록되었다.');
        return;
    }
    const gain = ok ? fixerGain(a.d) * (a.zweiEscort ? 2:1): 0;
    if (ok) {
        f.merit += gain;
        s.money += a.money;
        line(`의뢰 완료 · 보수 ${a.money.toLocaleString()}안 · 실적 +${gain}`);
    } else line('의뢰 실패 · 보수 및 실적 없음');
    const associationGain = associationDutyComplete(a, ok);
    if (a.zweiEscort && s.life.zweiEscort) {
        const z=s.life.zweiEscort;
        a.zweiClientName=z.name;a.zweiClientHp=z.hp;a.zweiClientMaxHp=z.maxHp;a.zweiStages=z.step;
    }
    f.history.push({...a, ok, gain, associationGain, date: lifeDate()});
    const item = f.board.find(b => b.id === a.id);
    if (item) item.status = ok ? 'done': 'failed';
    f.active = null;
    if (a.zweiEscort) delete s.life.zweiEscort;
}

for (let d = 0; d < 6; d++) {
    enemies['fixerEnemy' + d] = {
        name: ['골목의 불량배', '무장 약탈자', '숙련된 조직원', '위험한 집행자', '도시의 위협', '별급 위협'][d],
        hp: [25, 55, 100, 180, 320, 550][d],
        atk: [5, 10, 17, 26, 40, 60][d]
    };
    enemies['fixerDuelEnemy' + d] = {...enemies['fixerEnemy' + d],
        name: ['결투 신청자', '대리 결투인', '숙련된 결투인', '노련한 결투 해결사', '상급 결투 해결사', '최상급 결투 해결사'][d]};
    enemies['fixerAssassinationEnemy' + d] = {...enemies['fixerEnemy' + d],
        name: ['비공개 의뢰 대상', '무장한 의뢰 대상', '숙련된 의뢰 대상', '위험한 의뢰 대상', '도시 악몽급 의뢰 대상', '도시의 별급 의뢰 대상'][d]};
    if (d >= 4) enemies['fixerRuinEnemy' + d] = {...enemies['fixerEnemy' + d],
        name: d === 4 ? '유적의 침입자' : '유적 심부의 위협'};
}

// 해결사 진행 상황에 맞는 특별 사건 등장.
function fixerAdvance() {
    if (!fixerActive()) return false;
    const a = fixerState().active;
    if (!a || a.zweiEscort || a.shiAssassination || s.day < a.due) return false;
    fixerEvents(a);
    start(a.type === FIXER_RUIN ? 'fixer_ruin_' + (a.stage || 0): a.stage ? 'fixer_task_end': 'fixer_task_start');
    return true;
}

// 의뢰에 맞는 세부 장면 생성.
function fixerEvents(a) {
    if(liuDutyEvents(a))return;
    if(cinqDuelEvents(a))return;
    if (a.type === FIXER_RUIN) { fixerRuinEvents(a); return; }
    const t = fixerTypes[a.type];
    put({
        id: 'fixer_task_start',
        title: t[1],
        story: `${a.place}. ${t[2]}${a.managed&&a.team?.length>1?' 동료 해결사들과 함께 현장으로 향한다.':''}`,
        choices: [
            {
                text: t[3],
                fx: {fixerResult: 'stage'},
                activity: 10,
                result: '현장에 도착했다. 다음 탐색에서 의뢰를 이어간다.'
            },
            ...(!a.association ? [{text: '의뢰를 포기한다', fx: {fixerResult: 'fail'}, activity: 5}]: [])
        ]
    });
    const win = {fixerResult: 'win'}, fail = {fixerResult: 'fail'};
    const cs = [{
        text: a.type === FIXER_DUEL ? '결투에 응한다': a.type === FIXER_ASSASSINATION ? '계약을 이행한다': '위협을 직접 제압한다',
        battle: (a.type === FIXER_DUEL ? 'fixerDuelEnemy': a.type === FIXER_ASSASSINATION ? 'fixerAssassinationEnemy': 'fixerEnemy') + a.d,
        fx: win,
        failFx: fail,
        activity: 20,
        ...(a.type === FIXER_DUEL ? {result: '결투의 판정이 끝났다. 의뢰인의 계약을 완수했다.'}: {})
    }];
    if (a.type === 2 || a.type === 4 || a.type === 3) cs.unshift({
        text: a.type === 2 ? '기록과 증언을 대조한다': a.type === 4 ? '안전한 탈출로를 찾는다': '경비의 빈틈을 이용한다',
        test: {
            stat: a.type === 2 ? 'int': 'agi',
            target: [4, 6, 8, 11, 15, 20][a.d],
            base: 55,
            step: 7
        },
        fx: win,
        activity: 15,
        fail: {fx: fail, activity: 15, result: '계획이 실패해 의뢰를 완료하지 못했다.'}
    });
    if (!a.association) cs.push({text: '의뢰를 포기한다', fx: fail, activity: 5});
    put({id: 'fixer_task_end', title: t[1], story: t[4], choices: cs});
}

put({
    id: 'fixer_promotion',
    title: '해결사 등급 심사',
    story: '협회에서 발송한 통지서에는 지금까지의 의뢰 수행 기록을 검토했다는 문구가 적혀 있다. 수많은 계약과 그 결과가 몇 줄의 평가로 정리되어 있다. 마지막 줄에는 새로운 등급을 부여하겠다는 결정이 적혀 있다. 숫자 하나가 바뀌지만, 앞으로 그 숫자에 걸맞은 책임도 따라올 것이다.',
    choices: [{text: '승급을 받아들인다', fx: {fixerPromote: true}, activity: 5}, {text: '이번에는 보류한다', activity: 5}]
});
put({
    id: 'fixer_color_offer',
    title: '당신에게 부여된 색',
    story: '하나 협회의 해결사가 당신을 찾아왔다. “귀하의 실적과 행적을 검토한 결과, 협회는 귀하에게 색을 부여하기로 결정했습니다.” 그는 서류를 내밀었다. “당신의 별호를 알려주시겠습니까?”',
    choices: [{text: '색을 받아들인다', next: 'fixer_color_name'}, {text: '아직은 때가 아니다', activity: 5}]
});
put({
    id: 'fixer_color_name',
    title: '당신의 별호',
    story: '하나 협회의 해결사는 서류의 빈칸 위에 펜을 멈춘다. 그는 당신이 대답하기 전까지 아무것도 적지 않는다. 지금까지 쌓아 온 기록과 달리, 이 빈칸에 들어갈 말은 당신 스스로 결정해야 한다.',
    choices: []
});
let fixerPage = 0;

function fixerHud(parent) {
    if (!fixerActive()) return;
    const f = fixerState(), b = el('section', null, parent, 'hud-affiliation');
    const rank = el('strong', fixerRankName(), b);
    if (colorTitle()) paintColorTitle(rank);
    el(
        'small',
        colorTitle() ? '특색 해결사 · 실적 ' + f.merit: s.grade === 1 ? '실적 ' + f.merit + ' / ' + colorMeritCost + ' · 특색 심사': `실적 ${f.merit} / ${fixerCost()}`,
        b
    );
    if (f.active) el('small', '진행 중 · ' + (f.active.zweiEscort?'전담 보호':f.active.shiAssassination?'시 협회 전용 암살':cinqMode(f.active)?'섕크 협회 '+cinqMode(f.active).name:f.active.liuGroup?'리우 협회 집단 전투':fixerTypes[f.active.type][1]) + (f.active.type === FIXER_RUIN ? ' · ' + fixerRuinStages[f.active.stage || 0][0]: ''), b);
    if (managementBoss()) {
        const op = el('button', managementPending() ? '운영 · 완료 ' + managementPending() + '건': '운영', b, managementPending() ? 'mg-notice': '');
        op.onclick = () => managementWindow(op);
        el('small', managementName() + ' · 사장 · 직원 ' + management().staff.length + '명 · 의뢰 ' + management().jobs.length + '건', b);
    }
    if (managementRecruitable()) {
        const hire = el('button', '영입', b);
        hire.onclick = () => managementWindow(hire);
    }
    if (!associationActive()) {
        const trigger = el('button', '의뢰 게시판', b);
        trigger.onclick = () => fixerQuest(trigger);
    }
}

function fixerQuest(trigger) {
    if (!fixerActive() || associationActive() || document.querySelector('.fixer-book')) return;
    const dialog = el('dialog', null, document.body, 'zone-confirm revenge-book fixer-book');
    dialog.setAttribute('aria-label', '의뢰 게시판');
    dialog.addEventListener('close',() => {
        dialog.remove();
        if (trigger?.isConnected) trigger.focus();
    });
    const reason = () => !fixerActive() ? '해결사로 활동 중일 때 가능합니다.': currentTaskReason('fixer_');
    function button(text, fn, parent, disabled = false) {
        const b = el('button', text, parent);
        b.disabled = disabled;
        b.onclick = fn;
        return b;
    }
    let typeFilter = -1, dangerFilter = -1;
    function refresh() {
        const scroll = dialog.scrollTop;
        const f = fixerState(), board = fixerBoard();
        dialog.replaceChildren();
        el('h3', '의뢰 게시판', dialog);
        button('닫기',() => dialog.close(), dialog);
        el('p', `${fixerRankName()} · 실적 ${f.merit}${s.grade>1?' / '+fixerCost():''} · ${lifeDate()}`, dialog, 'muted');
        if (f.active && !f.active.managed) {
            const a = f.active, b = el('section', null, dialog, 'revenge-entry');
            el('strong', '진행 중 · ' + fixerTypes[a.type][1], b);
            el('p', `${fixerDanger[a.d]} · ${a.place} · ${a.type === FIXER_RUIN ? fixerRuinStages[a.stage || 0][0]: a.stage?'현장 임무':'현장 탐색'} 대기`, b);
            button(
                '의뢰 포기',
                () => {
                    if (reason() || f.active !== a) return;
                    const item = f.board.find(x => x.id === a.id);
                    if (item) item.status = 'failed';
                    f.history.push({...a, ok: false, gain: 0, date: lifeDate()});
                    f.active = null;
                    dialog.close();
                    save();
                    render();
                },
                b,
                !!reason()
            );
        }
        const history = el('details', null, dialog, 'revenge-entry');
        el('summary', '나의 의뢰 이력 · ' + associationHistory().reduce((a,b)=>a+b,0) + '건 완수', history);
        el('p', associationHistory().map((n,i)=>fixerTypes[i][0] + ' ' + n + '건').join(' · '), history);
        el('small', '직접 완수한 의뢰의 종류는 협회 스카웃에 영향을 줍니다.', history, 'muted');
        const filters = el('div', null, dialog, 'fixer-filters');
        for (const[label, values, current, change] of [
            ['의뢰 종류', fixerTypes.map(t => t[0]), typeFilter, v => typeFilter = v],
            ['재해 등급', fixerDanger, dangerFilter, v => dangerFilter = v]
        ]) {
            const sel = el('select', null, filters);
            sel.setAttribute('aria-label', label);
            for (const[i, t] of [[-1, label + ' 전체'], ...values.map((t, i) => [i, t]).filter(([i]) => label !== '의뢰 종류' || fixerPublicTypes.includes(i))]) {
                const o = el('option', t, sel);
                o.value = i;
            }
            sel.value = current;
            sel.onchange = () => {
                change(Number(sel.value));
                fixerPage = 0;
                refresh();
            };
        }
        const filtered = board.filter(a => a.type !== FIXER_ASSASSINATION && (typeFilter < 0 || a.type === typeFilter) && (dangerFilter < 0 || a.d === dangerFilter));
        const pages = Math.max(1, Math.ceil(filtered.length / 5));
        fixerPage = clamp(fixerPage, 0, pages - 1);
        const nav = el('div', null, dialog, 'fixer-pages');
        button('‹',() => {
            fixerPage--;
            refresh();
        }, nav, fixerPage === 0);
        el('strong', `${fixerPage+1} / ${pages}`, nav);
        button('›',() => {
            fixerPage++;
            refresh();
        }, nav, fixerPage === pages - 1);
        if (!filtered.length) el('p', '조건에 맞는 의뢰가 없습니다.', dialog);
        for (const a of filtered.slice(fixerPage * 5, fixerPage * 5 + 5)) {
            const t = fixerTypes[a.type], b = el('article', null, dialog, 'revenge-entry fixer-contract');
            el('small', fixerDanger[a.d] + ' · ' + t[0], b, 'fixer-danger');
            el('h3', a.place + ' · ' + t[1], b);
            el('p', t[2], b);
            if (a.type === FIXER_RUIN) el('small', '장기 의뢰 · 도시 악몽 이상 · 여러 탐색에 걸쳐 진행', b, 'muted');
            el('p', `보수 ${a.money.toLocaleString()}안 · 예상 실적 +${fixerGain(a.d)}`, b);
            const why = a.status !== 'open' ? ({done: '완료', failed: '실패', accepted: '수락됨'}[a.status]): !managementBoss() && f.active ? '이미 진행 중인 의뢰가 있습니다.': reason();
            button(
                a.status === 'open' ? '의뢰 수락': why,
                () => {
                    if (reason() || (!managementBoss() && f.active) || a.status !== 'open') return;
                    a.status = 'accepted';
                    if (managementBoss()) management().jobs.push({...a, team: []});
                    else f.active = {...a, stage: 0, due: s.day + 1};
                    page = 'story';
                    dialog.close();
                    save();
                    render();
                },
                b,
                !!why
            );
            if (why && a.status === 'open') el('small', why, b, 'muted');
        }
        el('p', '게시판은 매 분기 갱신됩니다. 수락한 의뢰는 유지됩니다.', dialog, 'muted');
        dialog.scrollTop = scroll;
    }
    refresh();
    save();
    dialog.showModal();
}

// 장기 유적 의뢰: 본격적인 탐사 시스템 전까지 사용하는 6단계 기본 흐름.
// 단계 하나를 끝낼 때마다 다음 탐색에서 이어지며 보상은 마지막 귀환 후 1회만 지급.
const fixerRuinStages = [
    ['탐사 준비', '의뢰인은 빛이 바랜 지도를 내밀었다. 지도에 남아 있는 것은 지하 시설의 대략적인 윤곽뿐이다. 그곳에서 돌아오지 못한 사람들의 기록은 서류의 여백에 작게 적혀 있었다. 의뢰인은 지정 유물을 찾아 돌아오는 것까지가 계약이라고 강조한다.', '탐사 계약의 조건을 확인하고 출발한다'],
    ['유적 진입', '두꺼운 문 너머로 빛이 닿지 않는 통로가 이어진다. 한때 이곳을 사용했던 이들의 흔적이 마치 시간이 정지한 것처럼 남아 있다. 그러나 얼마 지나지 않아 당신을 향해 움직이는 위협을 발견한다.', '입구를 지키는 위협에 맞선다'],
    ['내부 조사', '벽에는 오래전에 사라진 시설의 명칭이 희미하게 남아 있다. 어느 방향이 목적지로 이어지는지조차 분명하지 않다. 여기서 얻은 단서를 잘못 해석하면 같은 길을 다시 걷게 될 것이다.', '남아 있는 표식과 기록을 조사한다'],
    ['심부 진입', '깊숙한 곳에 이르자 그동안 들리지 않던 소리가 울린다. 이제껏 걸어온 길보다 멀리 돌아가야 할지도 모른다. 그때 어둠 속에서 또 하나의 위협이 길을 막는다.', '심부의 위협에 맞선다'],
    ['유물 확인', '파손된 보관 시설 한가운데에 계약서의 그림과 일치하는 물체가 놓여 있다. 당신은 이것이 지정 유물인지 확인한다. 그동안 걸어온 길을 생각하면 아직 임무가 끝난 것은 아니다.', '지정 유물을 확보한다'],
    ['귀환 및 인계', '지하에서 벗어나자 도시의 소음이 낯설게 느껴졌다. 의뢰인은 한참 뒤에야 운반된 유물과 기록을 대조하고 계약서의 마지막 칸에 서명할 준비를 한다. 귀환한 당신에게는 이제 보수를 받을 권리가 생겼다.', '유물과 조사 기록을 의뢰인에게 인계한다']
];

function fixerRuinEvents(a) {
    for (const [i, [title, story, text]] of fixerRuinStages.entries()) {
        const final = i === fixerRuinStages.length - 1;
        const combat = i === 1 || i === 3;
        const choice = {
            text,
            fx: {fixerResult: final ? 'win': 'stage'},
            activity: combat ? 20: 10,
            ...(combat ? {battle: 'fixerRuinEnemy' + a.d, failFx: {fixerResult: 'fail'}}: {}),
            result: final ? '계약의 모든 조건을 충족했다.': '탐사를 이어갈 준비를 마쳤다.'
        };
        put({
            id: 'fixer_ruin_' + i,
            title: '유적 탐사 · ' + title,
            story: (i === 0 ? a.place + '. ': '') + story,
            choices: [
                choice,
                ...(!a.association ? [{text: '탐사를 중단하고 귀환한다', fx: {fixerResult: 'fail'}, activity: 5, result: '의뢰를 끝까지 수행하지 못했다.'}]: [])
            ]
        });
    }
}
