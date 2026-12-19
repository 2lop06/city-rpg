// ============================================================
// orders.js — 엄지 명령·후계 심사
// 명령 수행, 위계와 벌점, 정기 소집, 언더보스 후계 조건, 승계 연출.
// 제작용 안내: CREATOR_GUIDE.md 참고
// ============================================================

// Thumb orders: a superior's command, field assignment, then formal report.
// 엄지의 명령 사건 데이터.
const thumbOrders = [
    {
        rank: 0,
        id: 'cargo',
        title: '화물 인계',
        command: '봉인된 화물을 지정된 창고에 인계하고 수령증을 가져와라.',
        scene: '창고 앞에서 무장한 습격자가 화물을 요구한다.',
        good: '화물을 지키며 전력으로 싸운다',
        battle: 'thug',
        bad: '화물을 넘기고 돌아간다'
    },
    {
        rank: 0,
        id: 'ledger',
        title: '장부 회수',
        command: '거래 장부를 회수해라. 내용은 열람하지 마라.',
        scene: '거래처가 장부를 건네며 내용을 확인하라고 권한다.',
        good: '봉인된 장부를 그대로 회수한다',
        bad: '장부를 열어 내용을 확인한다'
    },
    {
        rank: 1,
        id: 'patrol',
        title: '부대 순찰',
        command: '솔다토들을 배치하고 관할 구역의 순찰을 완료해라.',
        scene: '신입 솔다토가 위험한 구역을 혼자 맡겠다고 한다.',
        good: '숙련자와 신입을 함께 배치하고 점검한다',
        bad: '신입에게 전부 맡긴다',
        management: true
    },
    {
        rank: 1,
        id: 'guest',
        title: '방문객 호위',
        command: '동급 카포의 사절을 안전하게 호위해라.',
        scene: '부하가 사절의 수행원을 무시하며 통행을 막는다.',
        good: '수행원에게도 예우를 갖추도록 지시한다',
        bad: '부하의 행동을 방치한다',
        management: true
    },
    {
        rank: 2,
        id: 'audit',
        title: '산하 조직 감사',
        command: '카포들의 물자 장부를 대조하고 누락을 밝혀라.',
        scene: '친분이 있는 카포가 자신의 장부를 조사에서 제외해 달라고 한다.',
        good: '모든 장부를 동일한 기준으로 조사한다',
        bad: '친분을 이유로 조사를 생략한다',
        management: true
    },
    {
        rank: 2,
        id: 'border',
        title: '관할 분쟁 정리',
        command: '두 카포의 관할 분쟁을 승인된 계약에 따라 정리해라.',
        scene: '한 카포가 계약에 없는 권한을 요구한다.',
        good: '계약을 대조하고 권한을 명확히 한다',
        bad: '확인 없이 권한을 넘긴다',
        management: true
    }
];

// 엄지의 명령 및 위계 관련 상태.
function thumbState() {
    const d = s.life.thumbOrders ??= {pending: null, violations: []};
    d.trust ??= 0;
    d.completed ??= [];
    return d;
}

function thumbActive() {
    return s.life.social.member === 'thumb';
}

// 엄지 위계 규율 위반 처리.
function thumbPenalty(kind) {
    const d = thumbState();
    const labels = {jaw: '아래턱', tongue: '혀', wrist: '손목', arm: '팔'};
    d.violations.push({kind, date: lifeDate()});
    s.hp = Math.max(0, s.hp - ({jaw: 20, tongue: 15, wrist: 25, arm: 35}[kind]));
    s.sp = Math.max(0, s.sp - 10);
    s.life.social.merit = Math.max(0, s.life.social.merit - 2);
    line('규율 위반에 대한 처벌이 집행되었다. (' + labels[kind] + ')');
}

// 선택지의 엄지 전용 효과.
function thumbEffect(f) {
    if (!thumbActive()) return;
    const d = thumbState();
    if (f.thumbPenalty) thumbPenalty(f.thumbPenalty);
    if (f.thumbIssue) d.pending = {id: f.thumbIssue, stage: 'work', due: s.day + 1};
    if (f.thumbResult && d.pending) {
        d.pending.stage = 'report';
        d.pending.success = f.thumbResult === 'success';
        d.pending.due = s.day + 1;
    }
    if (f.thumbTrust && d.pending?.success && thumbSpecial.some(t => t.id === d.pending.id) && !d.completed.includes(d.pending.id)) {
        d.completed.push(d.pending.id);
        d.trust = Math.min(3, d.trust + 1);
    }
    if (f.thumbSuccession && thumbSuccessorReady()) {
        s.life.social.merit -= 30;
        s.life.social.rank = 2;
        journalAdd('엄지 · 언더보스 승진');
        record('엄지 · 언더보스 승진');
        thumbSuccessionScene();
    }
    if (f.thumbClose) d.pending = null;
}

// 엄지 전용 사건 우선 실행.
function thumbAdvance() {
    if (!thumbActive() || s.zones.area !== 'backstreet') return false;
    const p = thumbState().pending;
    if (!p || s.day < p.due) return false;
    start('order_' + p.id + '_' + (p.stage === 'work' ? 'work': p.success ? 'report_ok': 'report_fail'));
    return true;
}

// 엄지 일반 추첨 후보.
function thumbPool() {
    if (!thumbActive() || s.zones.area !== 'backstreet' || thumbState().pending) return [];
    return [
        ...thumbOrders.filter(t => t.rank === s.life.social.rank).flatMap(t => Array(3).fill('order_' + t.id)),
        ...(thumbSuccessorReady() ? Array(5).fill('thumb_succession'): thumbCandidate() ? thumbSpecial.filter(t => !thumbState().completed.includes(t.id)).flatMap(t => Array(2).fill('order_' + t.id)): [])
    ];
}

function thumbPanel(parent) {
    if (!thumbActive()) return;
    const d = thumbState(), p = d.pending, t = [...thumbOrders, ...thumbSpecial].find(x => x.id === p?.id);
    const box = el('div', null, parent, 'directive-panel');
    el('strong', '엄지 · 상급자의 명령', box);
    el('small', t ? (p.stage === 'work' ? '수행 대기': '보고 대기'): '받은 명령 없음', box);
    if (t) el('p', t.command, box);
    if (s.life.social.rank === 1 && d.trust > 0) {
        el('strong', '언더보스의 신의', box);
        const badges = el('div', null, box);
        badges.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;margin-top:6px';
        badges.setAttribute('role', 'img');
        badges.setAttribute('aria-label', '언더보스의 신의 ' + d.trust + '개');
        for (let i = 0; i < Math.min(3, d.trust); i++) {
            const badge = el('span', null, badges);
            badge.style.cssText = 'display:inline-flex;width:44px;height:44px';
            badge.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="44" height="44" aria-hidden="true"><circle cx="32" cy="32" r="29" fill="#594321" stroke="#b48b42" stroke-width="1.5"/><circle cx="32" cy="32" r="26" fill="#d8b875" stroke="#f7dda0" stroke-width="2"/><circle cx="32" cy="32" r="21.5" fill="#392d20" stroke="#94703c" stroke-width="2"/><path d="M30 16 L17 32 L30 48 M43 16 L30 32 L43 48" stroke="#f1d28d" stroke-width="5" fill="none" stroke-linejoin="miter"/><path d="M30 16 L17 32 L30 48 M43 16 L30 32 L43 48" stroke="#b38b46" stroke-width="1" fill="none"/></svg>';
        }
    }
}

for (const t of thumbOrders) {
    const id = 'order_' + t.id, superior = ['카포', '언더보스', '대부'][t.rank];
    put({
        id,
        title: superior + '의 호출',
        story: superior + '가 당신을 호출했다. 아직 발언 허락은 떨어지지 않았다.',
        choices: [
            {text: '시선을 낮추고 발언 허락을 기다린다', next: id + '_receive'},
            {text: '먼저 말을 꺼낸다', fx: {thumbPenalty: 'jaw'}, next: id + '_receive'},
            {text: '상급자를 똑바로 쳐다본다', fx: {thumbPenalty: 'tongue'}, next: id + '_receive'}
        ]
    });
    put({
        id: id + '_receive',
        title: t.title,
        story: superior + '의 명령이다. “' + t.command + '”',
        choices: [
            {
                text: '명령을 받들겠습니다.',
                fx: {thumbIssue: t.id},
                result: '명령을 받았다.',
                activity: 5
            },
            {
                text: '명령을 거부한다',
                fx: {thumbPenalty: 'wrist'},
                result: '명령 불복종으로 처벌받았다.',
                activity: 5
            },
            ...(t.rank === 2 ? [{
                text: '대부의 뜻에 의문을 제기한다',
                fx: {ending: '엄지의 숙청'},
                result: '대부의 뜻에 대한 도전은 용납되지 않았다.'
            }]: [])
        ]
    });
    put({
        id: id + '_work',
        title: t.title,
        story: t.scene,
        choices: [
            {
                text: t.good,
                ...(t.battle ? {battle: t.battle, failFx: {thumbResult: 'fail'} }: {}),
                fx: {thumbResult: 'success'},
                result: '임무를 완료했다. 상급자에게 보고해야 한다.',
                activity: 15
            },
            {
                text: t.bad,
                fx: {thumbResult: 'fail'},
                result: '임무를 제대로 수행하지 못했다. 보고해야 한다.',
                activity: 15
            }
        ]
    });
    for (const ok of [true, false]) put({
        id: id + (ok ? '_report_ok': '_report_fail'),
        title: '상급자에게 보고',
        story: superior + '가 발언을 허락하고 임무 결과를 묻는다.',
        choices: [
            {
                text: '사실대로 보고한다',
                fx: ok ? {thumbClose: true, merit: 2 + t.rank, money: 3000 + t.rank * 2000}: {thumbClose: true, thumbPenalty: t.management ? 'arm': 'wrist'},
                result: ok ? '상급자가 보고를 받아들였다. 공적과 보수를 받았다.': '실패에 대한 책임을 물었다.',
                activity: 5
            },
            {
                text: '거짓으로 보고한다',
                fx: {thumbClose: true, thumbPenalty: 'tongue'},
                result: '기록을 대조한 상급자가 거짓 보고를 적발했다.',
                activity: 5
            }
        ]
    });
}

// Underboss succession: distinct special assignments, formal reporting, then appointment.
// 엄지의 특별 명령 데이터.
const thumbSpecial = [
    {
        id: 'betrayer',
        title: '배신자의 처단',
        command: '배신한 카포를 찾아 처단하라.',
        scene: '폐쇄된 회의실에서 배신한 카포가 무기를 들고 기다리고 있다.',
        good: '전력을 다해 맞선다',
        enemy: 'thumbTraitor'
    },
    {
        id: 'hierarchy',
        title: '무너진 위계',
        command: '산하 조직의 불복종을 해결하라.',
        scene: '산하 조직의 대표들이 명령의 정당성을 따지고 있다.',
        good: '위계와 계약을 근거로 복종을 요구한다',
        stat: 'cha',
        enemy: 'thumbRebel'
    },
    {
        id: 'lostcargo',
        title: '사라진 화물',
        command: '빼앗긴 중요 화물을 회수하라.',
        scene: '서로 다른 운송 기록이 화물의 행방을 가리키고 있다.',
        good: '기록을 대조해 화물의 위치를 찾는다',
        stat: 'int',
        enemy: 'thumbGuard'
    },
    {
        id: 'meeting',
        title: '불편한 회담',
        command: '다른 조직과의 협상을 마무리하라.',
        scene: '상대 간부가 기존 합의에 없는 조건을 요구한다.',
        good: '상대의 요구를 분석하고 협상한다',
        stat: 'cha'
    },
    {
        id: 'shield',
        title: '조직의 방패',
        command: '엄지의 거점을 지켜라.',
        scene: '거점에 적대 조직의 정예가 나타났다.',
        good: '거점을 지키며 전투한다',
        enemy: 'thumbRebel'
    },
    {
        id: 'informant',
        title: '내부의 밀고자',
        command: '내부 정보 유출의 책임자를 밝혀라.',
        scene: '서로 모순되는 증언과 장부가 놓여 있다.',
        good: '증거를 대조하여 책임자를 밝혀낸다',
        stat: 'int'
    }
];
Object.assign(
    enemies,
    {
        thumbTraitor: {name: '배신한 카포', hp: 320, atk: 39, kw: '출혈'},
        thumbRebel: {name: '적대 조직 정예', hp: 280, atk: 35, kw: '진동'},
        thumbGuard: {name: '화물 약탈자', hp: 260, atk: 34, kw: '화상'}
    }
);

function thumbCandidate() {
    return thumbActive() && s.life.social.rank === 1 && s.life.social.merit >= 30;
}

// 후계자 자격 충족 여부.
function thumbSuccessorReady() {
    return thumbCandidate() && thumbState().trust >= 3 && !thumbState().pending;
}

for (const t of thumbSpecial) {
    const id = 'order_' + t.id;
    put({
        id,
        title: '언더보스의 특별 명령',
        story: '언더보스께서 발언을 허락하셨다. “' + t.command + '”',
        choices: [
            {text: '명을 받들겠습니다.', fx: {thumbIssue: t.id}, activity: 5},
            {text: '명령을 거부한다', fx: {thumbPenalty: 'wrist'}, activity: 5}
        ]
    });
    const success = {thumbResult: 'success'}, fail = {thumbResult: 'fail'};
    const work = {text: t.good, fx: success, activity: 20, result: '임무를 마쳤다. 보고해야 한다.'};
    if (t.stat) {
        work.test = {stat: t.stat, target: 15, base: 55, step: 7};
        work.fail = {fx: fail, activity: 20, result: '임무에 실패했다.'};
    } else {
        work.battle = t.enemy;
        work.failFx = fail;
    }
    put({
        id: id + '_work',
        title: t.title,
        story: t.scene,
        choices: [
            work,
            ...(t.stat && t.enemy ? [{text: '전투로 돌파한다', battle: t.enemy, fx: success, failFx: fail, activity: 20}]: []),
            {text: '임무를 포기한다', fx: fail, activity: 5}
        ]
    });
    for (const ok of [true, false]) put({
        id: id + (ok ? '_report_ok': '_report_fail'),
        title: '언더보스에게 보고',
        story: '언더보스께서 임무의 결과를 묻는다.',
        choices: [
            {
                text: '사실대로 보고한다',
                fx: ok ? {thumbTrust: true, thumbClose: true, merit: 3, money: 15000}: {thumbClose: true, thumbPenalty: 'wrist'},
                result: ok ? '언더보스의 신의를 얻었다.': '실패에 대한 처벌을 받았다.',
                activity: 5
            },
            {
                text: '거짓으로 보고한다',
                fx: {thumbClose: true, thumbPenalty: 'tongue'},
                activity: 5
            }
        ]
    });
}
put({
    id: 'thumb_succession',
    title: '계승되는 자리',
    story: '언더보스께서 당신을 호출하셨다. 여러 카포가 고개를 숙인 채 서 있다. “나는 이 자리에서 물러날 것이다. 네 능력과 충성은 충분히 증명되었다. 내가 맡았던 자리를 네게 넘기겠다.”',
    choices: [{
        text: '고개를 숙이며 명을 받든다.',
        fx: {thumbSuccession: true},
        activity: 10,
        result: '언더보스의 자리를 계승했다.'
    }]
});

// 엄지 후계 연출.
function thumbSuccessionScene() {
    if (document.querySelector('.thumb-succession-scene')) return;
    const d = document.createElement('dialog');
    d.className = 'thumb-succession-scene ceremony-rework cr-thumb';
    d.setAttribute('aria-label', '언더보스 승계');
    const art = el('div', null, d, 'thumb-succession-art');
    const emblem = el('div', null, art, 'thumb-assembly');
    emblem.innerHTML = `<svg viewBox="0 0 200 215" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><defs>
 <linearGradient id="thumbGold75" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#c2a34e"/><stop offset=".48" stop-color="#a18435"/><stop offset="1" stop-color="#786027"/></linearGradient>
 <linearGradient id="thumbRed75" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#a04c3d"/><stop offset="1" stop-color="#612921"/></linearGradient>
 </defs>
 <g class="thumb-piece thumb-shield"><path d="M101 19 L164 39 L160 143 L133 170 L101 192 L68 174 L36 142 L36 39 Z" fill="#17140f" stroke="#080807" stroke-width="8" stroke-linejoin="round"/><path d="M101 22 L161 41 L157 142 L130 168 L101 188 L70 171 L40 140 L40 42 Z" fill="none" stroke="url(#thumbGold75)" stroke-width="4" stroke-linejoin="round"/></g>
 <g class="thumb-piece thumb-gun"><path d="M40 123 L161 44 L161 66 L103 107 L98 143 L68 174 L45 153 L79 127 L82 113 L40 140 Z" fill="url(#thumbRed75)" stroke="#14110e" stroke-width="5" stroke-linejoin="round"/><path d="M40 123 L161 44" stroke="url(#thumbGold75)" stroke-width="5"/></g>
 <g class="thumb-piece thumb-grip thumb-grip-1"><path d="M145 83 L157 74 L154 139 L151 143 Z" fill="url(#thumbGold75)" stroke="#17130e" stroke-width="2.5"/></g>
 <g class="thumb-piece thumb-grip thumb-grip-2"><path d="M132 92 L145 83 L151 143 L140 154 Z" fill="url(#thumbGold75)" stroke="#17130e" stroke-width="2.5"/></g>
 <g class="thumb-piece thumb-grip thumb-grip-3"><path d="M117 103 L132 92 L140 154 L126 166 Z" fill="url(#thumbGold75)" stroke="#17130e" stroke-width="2.5"/></g>
 <g class="thumb-piece thumb-grip thumb-grip-4"><path d="M106 113 L117 103 L126 166 L101 183 L76 169 L98 146 Z" fill="url(#thumbGold75)" stroke="#17130e" stroke-width="3"/></g>
 <g class="thumb-piece thumb-grip thumb-grip-5 thumb-final-grip"><path d="M56 65 L108 38 L153 49 L59 112 L60 91 Z" fill="url(#thumbGold75)"/><path d="M59 112 L60 91 L56 65 L108 38 L153 49" fill="none" stroke="#17130e" stroke-width="3" stroke-linejoin="round"/></g>
 <path class="ceremony-fx cr-thumb-rim" d="M101 22 L161 41 L157 142 L130 168 L101 188 L70 171 L40 140 L40 42 Z" fill="none" stroke="#fff0b0" stroke-width="3" stroke-linejoin="round" pathLength="1"/>
 <path class="ceremony-fx cr-thumb-slash" d="M28 145L172 43" fill="none" stroke="#f8dda2" stroke-width="3" stroke-linecap="round" pathLength="1"/>
 <g class="ceremony-fx cr-thumb-sparks" fill="none" stroke="#edc878" stroke-width="1.9" stroke-linecap="round">
   <path d="M52 110L32 97M61 119L37 122M153 62L173 44M156 73L181 69M113 150L120 167M95 148L82 167"/>
   <path d="M32 97L28 93M37 122L31 122M173 44L177 40M181 69L185 69" stroke-width="3"/>
 </g>
 </svg>`;
    el('div', 'THE THUMB', art, 'thumb-succession-kicker');
    el('h2', '언더보스', art, 'thumb-succession-title');
    el('p', '계승되는 권위', art, 'thumb-succession-sub');
    const b = el('button', '계속', art, 'thumb-succession-continue');
    b.type = 'button';
    b.onclick = () => d.close();
    d.addEventListener('close',() => d.remove(), {once: true});
    document.body.append(d);
    prepareReleaseCeremony(d,art,b,"thumb");
    d.showModal();
}
