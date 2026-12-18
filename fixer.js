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
    ['추적', '고립된 시민 구조', '위험 지역에 고립된 시민을 구해야 한다.', '고립된 시민의 위치를 확인한다', '탈출 경로를 확보해야 한다.']
];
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

// 의뢰 목록 생성·갱신.
function fixerBoard() {
    const f = fixerState();
    if (!fixerActive()) return f.board;
    if (f.quarter === s.life.quarter) return f.board;
    f.quarter = s.life.quarter;
    const range = fixerRange();
    f.board = Array.from(
        {length: 15},
        (_, i) => {
            const r = Math.random(), d = range.length === 3 && r < .05 ? range[2]: range[Math.random() < .5 ? 0: 1], type = Math.floor(Math.random() * fixerTypes.length), place = fixerPlaces[Math.floor(Math.random() * fixerPlaces.length)];
            return {
                id: `${f.quarter}-${i}`,
                d,
                type,
                place,
                money: Math.round([1800, 5000, 12000, 30000, 100000, 250000][d] * (.85 + Math.random() * .3) / 100) * 100,
                status: 'open'
            };
        }
    );
    return f.board;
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
    if (!x.fixerResult || !f.active) return;
    const a = f.active;
    if (x.fixerResult === 'stage') {
        a.stage = 1;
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
    const gain = ok ? fixerGain(a.d): 0;
    if (ok) {
        f.merit += gain;
        s.money += a.money;
        line(`의뢰 완료 · 보수 ${a.money.toLocaleString()}안 · 실적 +${gain}`);
    } else line('의뢰 실패 · 보수 및 실적 없음');
    f.history.push({...a, ok, gain, date: lifeDate()});
    const item = f.board.find(b => b.id === a.id);
    if (item) item.status = ok ? 'done': 'failed';
    f.active = null;
}

for (let d = 0; d < 6; d++) {
    enemies['fixerEnemy' + d] = {
        name: ['골목의 불량배', '무장 약탈자', '숙련된 조직원', '위험한 집행자', '도시의 위협', '별급 위협'][d],
        hp: [25, 55, 100, 180, 320, 550][d],
        atk: [5, 10, 17, 26, 40, 60][d]
    };
}

// 해결사 진행 상황에 맞는 특별 사건 등장.
function fixerAdvance() {
    if (!fixerActive()) return false;
    const a = fixerState().active;
    if (!a || s.day < a.due) return false;
    fixerEvents(a);
    start(a.stage ? 'fixer_task_end': 'fixer_task_start');
    return true;
}

// 의뢰에 맞는 세부 장면 생성.
function fixerEvents(a) {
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
            {text: '의뢰를 포기한다', fx: {fixerResult: 'fail'}, activity: 5}
        ]
    });
    const win = {fixerResult: 'win'}, fail = {fixerResult: 'fail'};
    const cs = [{
        text: '위협을 직접 제압한다',
        battle: 'fixerEnemy' + a.d,
        fx: win,
        failFx: fail,
        activity: 20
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
    cs.push({text: '의뢰를 포기한다', fx: fail, activity: 5});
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
    if (f.active) el('small', '진행 중 · ' + fixerTypes[f.active.type][1], b);
    if (managementBoss()) {
        const op = el('button', managementPending() ? '운영 · 완료 ' + managementPending() + '건': '운영', b, managementPending() ? 'mg-notice': '');
        op.onclick = () => managementWindow(op);
        el('small', managementName() + ' · 사장 · 직원 ' + management().staff.length + '명 · 의뢰 ' + management().jobs.length + '건', b);
    }
    if (managementRecruitable()) {
        const hire = el('button', '영입', b);
        hire.onclick = () => managementWindow(hire);
    }
    const trigger = el('button', '의뢰 게시판', b);
    trigger.onclick = () => fixerQuest(trigger);
}

function fixerQuest(trigger) {
    if (!fixerActive() || document.querySelector('.fixer-book')) return;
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
            el('p', `${fixerDanger[a.d]} · ${a.place} · ${a.stage?'현장 임무':'현장 탐색'} 대기`, b);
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
        const filters = el('div', null, dialog, 'fixer-filters');
        for (const[label, values, current, change] of [
            ['의뢰 종류', fixerTypes.map(t => t[0]), typeFilter, v => typeFilter = v],
            ['재해 등급', fixerDanger, dangerFilter, v => dangerFilter = v]
        ]) {
            const sel = el('select', null, filters);
            sel.setAttribute('aria-label', label);
            for (const[i, t] of [[-1, label + ' 전체'], ...values.map((t, i) => [i, t])]) {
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
        const filtered = board.filter(a => (typeFilter < 0 || a.type === typeFilter) && (dangerFilter < 0 || a.d === dangerFilter));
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
