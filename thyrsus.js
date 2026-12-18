// ============================================================
// thyrsus.js — 특수 무기 티르소스
// 카드 덱과 지령 해석/공격/카드별 연계 및 조커 연출·UI.
// 제작용 안내: CREATOR_GUIDE.md 참고
// ============================================================

// Cards are directives for the upcoming strike, not poker hands.
const thyrsusSuits = ['♠', '♥', '♣', '♦'], thyrsusRanks = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
// text, damage multiplier, effect, amount
// 티르소스 카드별 지령 관련 규칙.
const thyrsusRules = [
    [
        ['두 번 타격하라', 1.05, 'rupture', 2],
        ['같은 부위를 세 번 공격하라', 1.1, 'rupture', 3],
        ['상대의 다리를 노려라', .95, 'tremor', 4],
        ['상대의 손을 공격하라', 1, 'tremor', 3],
        ['상처를 다시 공격하라', 1.15, 'bleed', 3],
        ['상대의 무기를 내리쳐라', 1.05, 'tremor', 5],
        ['관절을 파괴하라', 1.1, 'tremor', 5],
        ['상대의 방어를 부수어라', 1.25, 'rupture', 4],
        ['모든 힘을 담아 공격하라', 1.45, '', 0],
        ['빈틈을 꿰뚫어라', 1.3, 'rupture', 4],
        ['상대의 가장 약한 곳을 공격하라', 1.4, 'bleed', 4],
        ['상대의 가장 강한 곳을 공격하라', 1.5, '', 0],
        ['상대에게 치명상을 입혀라', 1.6, 'bleed', 5]
    ],
    [
        ['두 걸음 물러나라', .8, 'shield', 2],
        ['상대의 공격을 흘려내라', .85, 'shield', 3],
        ['자세를 낮추어라', .9, 'shield', 2],
        ['무기로 몸을 가려라', .8, 'shield', 4],
        ['호흡을 가다듬어라', .9, 'heal', 2],
        ['한 차례의 공격을 허용하라', .8, 'expose', 1],
        ['충격에 몸을 맡겨라', .85, 'expose', 1],
        ['상처를 압박하라', .9, 'heal', 3],
        ['다음 공격에 대비하라', .9, 'shield', 4],
        ['피해를 감수하고 전진하라', 1.15, 'expose', 1],
        ['치명상을 피해라', .85, 'shield', 5],
        ['상대의 공격을 정면에서 받아라', .9, 'shield', 6],
        ['자신의 생명을 보존하라', .9, 'heal', 5]
    ],
    [
        ['두 번의 헛동작을 보여라', .85, 'delay', .15],
        ['상대의 시선을 빼앗아라', .9, 'delay', .2],
        ['상대의 균형을 무너뜨려라', .95, 'tremor', 4],
        ['상대의 공격을 유도하라', .9, 'delay', .25],
        ['공격의 박자를 바꾸어라', 1, 'delay', .2],
        ['상대의 사각으로 이동하라', 1.1, 'rupture', 3],
        ['상대의 움직임을 봉쇄하라', .9, 'delay', .35],
        ['상대의 공격 방향을 바꾸어라', .95, 'delay', .3],
        ['상대의 자세를 무너뜨려라', 1, 'tremor', 5],
        ['상대를 기만하라', 1.1, 'delay', .3],
        ['상대의 판단을 역이용하라', 1.15, 'delay', .35],
        ['상대의 행동을 제한하라', 1, 'delay', .45],
        ['상대의 다음 행동을 지배하라', 1.1, 'delay', .6]
    ],
    [
        ['두 손으로 무기를 쥐어라', .9, 'prep', 1],
        ['무기의 끝을 바닥에 대어라', .75, 'prep', 2],
        ['발밑의 지형을 이용하라', .85, 'prep', 2],
        ['무기의 파편을 남겨라', .9, 'prep', 2],
        ['공격의 힘을 축적하라', .8, 'prep', 3],
        ['상대의 습관을 관찰하라', .85, 'prep', 3],
        ['무기에 힘을 집중하라', .9, 'prep', 3],
        ['상대와의 거리를 좁혀라', 1, 'prep', 2],
        ['다음 행동을 위해 멈추어라', .65, 'prep', 4],
        ['무기를 거꾸로 쥐어라', 1, 'prep', 3],
        ['지금까지의 움직임을 기억하라', .85, 'prep', 4],
        ['모든 준비를 마쳐라', 1, 'prep', 4],
        ['모든 힘을 한곳에 모아라', 1.1, 'prep', 5]
    ]
];

// 카드 덱 생성·배열.
function thyrsusDeck() {
    const a = Array.from({length: 54},(_, i) => i);
    for (let i = 53; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

// 전투별 카드와 지령 상태.
function thyrsusState(b) {
    if (!b.thyrsus || b.thyrsus.version !== 2) b.thyrsus = {
        version: 2,
        deck: thyrsusDeck(),
        history: [],
        prep: 0,
        received: 0,
        current: null,
        last: '',
        expose: false
    };
    const t = b.thyrsus;
    if (t.current === null) {
        if (!t.deck.length) t.deck = thyrsusDeck();
        t.current = t.deck.pop();
    }
    return t;
}

function thyrsusLabel(c) {
    return c >= 52 ? 'JOKER': thyrsusSuits[Math.floor(c / 13)] + thyrsusRanks[c % 13];
}

function thyrsusRule(c) {
    return thyrsusRules[Math.floor(c / 13)][c % 13];
}

function thyrsusPlan(t) {
    const counts = [0, 0, 0, 0];
    for (const c of t.history) counts[Math.floor(c / 13)]++;
    const max = Math.max(...counts), i = counts.indexOf(max), n = t.history.length;
    if (!n) return ['자유의지', 1, 4];
    if (counts.every(x => x >= 2)) return ['바쿠스의 연회', Math.min(14, 2.5 + n * .55), 4];
    return [
        ['예정된 참극', '허락된 기적', '각본 없는 연극', '필연의 일격'][i],
        Math.min(12, 2.4 + max * .85 + (i === 3 ? t.prep * .16: 0) + (i === 1 ? Math.min(2, t.received / 300): 0)),
        i
    ];
}

// 티르소스 공격 및 카드 효과.
function thyrsusAttack(b) {
    const t = thyrsusState(b), c = t.current, j = c >= 52, plan = j ? thyrsusPlan(t): null, r = j ? ['없음', plan[1], '', 0]: thyrsusRule(c);
    const rank = c % 13, suit = Math.floor(c / 13);
    let hits = j ? (plan[0] === '바쿠스의 연회' ? 9: [5, 3, 6, 3, 1][plan[2]]): suit === 0 && rank < 2 ? rank + 2: 1;
    let types = j ? ['참격', '관통', '타격']: suit === 0 && [3, 7, 9, 10, 12].includes(rank) ? ['관통']: ['타격'];
    t.sequence = {c, plan, r, hits, hit: 0, elapsed: 0, interval: j ? .17: .15, types};
    if (!j && suit === 1 && [0, 1, 2, 10].includes(rank)) {
        b.p.thyrsusEvade = 1;
        thyrsusGesture(b, 'evade');
    } else if (!j && suit === 3) {
        thyrsusGesture(b, 'prepare');
    } else if (!j && suit === 2) {
        thyrsusGesture(b, 'feint');
    }
    thyrsusSequence(b, 0);
}

function thyrsusGesture(b, kind) {
    if (view?.battle !== b) return;
    const actor = view.p.actor;
    const frames = kind === 'evade' ? [{translate: '0px'}, {translate: '-32px -3px'}, {translate: '-45px'}, {translate: '0px'}]: kind === 'prepare' ? [{scale: '1'}, {scale: '0.92 1.06'}, {scale: '1'}]: [{translate: '0px'}, {translate: '18px -5px'}, {translate: '-12px'}, {translate: '0px'}];
    motion(actor, frames, {duration: 300 / Math.sqrt(b.speed)});
}

// 전용 연속 기술 진행.
function thyrsusSequence(b, dt) {
    const t = b.thyrsus, f = t?.sequence;
    if (!f) return false;
    f.elapsed += dt;
    while (f.hit < f.hits && f.elapsed + 1e-9 >= f.hit * f.interval) {
        const i = f.hit++;
        const connected = attack(
            b,
            b.p,
            b.q,
            'thyrsus',
            {
                type: f.types[i % f.types.length],
                keywordRules: [],
                sourceKey: 'thyrsus:card',
                mult: f.r[1] / f.hits,
                subhit: i > 0,
                burst: f.hits > 1
            }
        );
        if (connected) f.connected = true;
        if (outcome(b)) return true;
    }
    if (f.hit === f.hits) {
        thyrsusFinish(b, t, f);
    }
    return true;
}

function thyrsusFinish(b, t, f) {
    const {c, plan, r} = f, j = c >= 52;
    blog(b, '티르소스 · ' + thyrsusLabel(c) + ' · ' + (j ? plan[0]: r[0]));
    t.last = j ? plan[0]: thyrsusLabel(c) + ' · ' + r[0];
    if (j) {
        if (plan[2] === 1) b.p.hp = Math.min(b.p.max, b.p.hp + Math.round(b.p.max * .05));
        if (f.connected && plan[2] === 2) b.q.stun = Math.max(b.q.stun, .8);
        if (f.connected && plan[2] === 0) applyKw(b, b.q, '파열', Math.min(10, t.history.length), 2);
        if (f.connected && plan[0] === '바쿠스의 연회') {
            b.q.stun = Math.max(b.q.stun, .6);
            applyKw(b, b.q, '파열', 5, 3);
        }
        t.history = [];
        t.prep = 0;
        t.received = 0;
        t.expose = false;
    } else {
        const[,, effect, n] = r;
        t.history.push(c);
        if (effect === 'prep') t.prep += n;
        else if (effect === 'shield') b.p.shield = Math.min(Math.round(b.p.max * .15),(b.p.shield || 0) + Math.round(b.p.max * n / 100));
        else if (effect === 'heal') b.p.hp = Math.min(b.p.max, b.p.hp + Math.round(b.p.max * n / 100));
        else if (effect === 'delay' && f.connected) b.q.gauge = Math.max(0, b.q.gauge - n);
        else if (effect === 'expose') t.expose = true;
        else if (f.connected && ['rupture','bleed','tremor'].includes(effect)) {
            applyKw(b,b.q,{rupture:'파열',bleed:'출혈',tremor:'진동'}[effect],n, effect==='tremor'?2:1);
            // 스페이드 7/8, 클로버 10의 진동 카드에만 진폭.
            if(effect==='tremor' && [5,6,34].includes(c)) tremorBurst(b,b.q);
        }
    }
    t.current = null;
    delete t.sequence;
    thyrsusState(b);
}

function thyrsusSpeech(c, t) {
    return '지령 - ' + (c >= 52 ? '없음.... ' + thyrsusPlan(t)[0]: thyrsusRule(c)[0]);
}

// 전투 중 카드 UI.
function thyrsusPanel(b, parent) {
    if (!b.weapons.includes('thyrsus')) return null;
    const box = el('div', null, parent, 'oracle-combat');
    el('strong', '티르소스 · 예정된 각본', box);
    const row = el('div', null, box, 'thyrsus-cards');
    const card = el('span', '', row);
    const label = el('div', '', box, 'muted');
    const bubble = el('div', '', view?.p?.actor?.parentNode || parent, 'thyrsus-directive');
    return {card, label, bubble, shown: null, shownCount: -1};
}

function updateThyrsus(b) {
    const v = view?.thyrsus;
    if (!v) return;
    const t = thyrsusState(b), c = t.current, j = c >= 52;
    v.card.textContent = thyrsusLabel(c);
    v.card.className = j ? 'joker': Math.floor(c / 13) % 2 ? 'red': '';
    if (v.shown !== c || v.shownCount !== t.history.length) {
        v.shown = c;
        v.shownCount = t.history.length;
        v.speechTime = b.time;
        v.bubble.textContent = thyrsusSpeech(c, t);
        v.bubble.classList.toggle('joker', j);
        v.bubble.style.left = (30 + Math.random() * 55) + '%';
        v.bubble.style.top = (5 + Math.random() * 43) + '%';
    }
    const age = (b.time - v.speechTime) * 1.2;
    v.bubble.style.opacity = String(Math.max(0, Math.min(1, age * 12,(1 - age) * 4)));
    v.bubble.style.transform = `translate(-30%, ${-12*age}px)`;
    v.label.textContent = '수행 기록 ' + t.history.length + '장 · ' + thyrsusSuits.map((x, i) => x + ' ' + t.history.filter(c => Math.floor(c / 13) === i).length).join(' / ') + ' · ' + (t.last ? '직전: ' + t.last: '첫 지령');
}

gear.thyrsus.modeDescription = '예정된 각본 · 공격 전 카드 지령을 받고 수행 · 조커는 이전 지령에 따른 자유의지 기술';
