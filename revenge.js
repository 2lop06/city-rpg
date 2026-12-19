// ============================================================
// revenge.js — 중지 앙갚음 장부·의리 순례
// 앙갚음 생성/수행, 문신/의리사슬 성장, 큰형님·큰누님 순례와 승급 연출.
// 제작용 안내: CREATOR_GUIDE.md 참고
// ============================================================

const legacyRevengeTargets = [
    {
        id: 'collector',
        name: '마르코',
        group: '골목의 징수 조직',
        grudge: '작은아우의 생활비를 빼앗고 부상을 입힘.',
        where: '폐쇄된 시장의 창고',
        rank: 0,
        hp: 42,
        atk: 9,
        merit: 2,
        money: 3500
    },
    {
        id: 'broker',
        name: '레나',
        group: '정보 중개인',
        grudge: '가족의 은신처를 외부에 팔아넘김.',
        where: '뒷골목의 오래된 사무실',
        rank: 0,
        hp: 55,
        atk: 11,
        merit: 3,
        money: 4500
    },
    {
        id: 'guard',
        name: '바렌',
        group: '무장 용역',
        grudge: '가족의 물자 운송대를 습격함.',
        where: '버려진 물류 시설',
        rank: 0,
        hp: 75,
        atk: 15,
        merit: 4,
        money: 6000
    },
    {
        id: 'fixer',
        name: '세른',
        group: '해결사 사무소',
        grudge: '합의를 어기고 큰아우를 공격함.',
        where: '뒷골목의 사무소',
        rank: 1,
        hp: 110,
        atk: 19,
        merit: 5,
        money: 8000
    },
    {
        id: 'leader',
        name: '로덴',
        group: '지역 조직 간부',
        grudge: '가족의 거점을 습격하도록 지시함.',
        where: '조직의 회합 장소',
        rank: 2,
        hp: 155,
        atk: 24,
        merit: 7,
        money: 12000
    },
    {
        id: 'chief',
        name: '에르반',
        group: '지역 조직 책임자',
        grudge: '가족과의 협정을 파기하고 여러 거점을 공격함.',
        where: '외곽의 조직 본부',
        rank: 3,
        hp: 210,
        atk: 30,
        merit: 9,
        money: 18000
    }
];
// 앙갚음 위험도 및 보상 관련 범위.
const revengeRanges = [[1, 2], [2, 3], [3, 4], [4, 5]];

function randomInt(a, b) {
    return a + Math.floor(Math.random() * (b - a + 1))
}

function randomPick(a) {
    return a[randomInt(0, a.length - 1)]
}

// 새 앙갚음 임무 생성.
function generateRevenge(d) {
    const[lo, hi] = revengeRanges[s.life.social.rank] || revengeRanges[0], risk = randomInt(lo, hi);
    return {
        id: 'random' + (++ d.serial),
        name: randomPick(['마르코', '레나', '세른', '이안', '루카', '벨라', '카인', '노아', '엘리', '로덴']) + ' ' + randomPick(['렌', '베르', '하인', '로스', '카르', '델']),
        group: randomPick(['무장 용역', '골목 조직', '해결사 사무소', '정보 중개인']),
        grudge: randomPick(['가족의 물자를 빼앗음.', '가족을 습격함.', '가족의 은신처를 팔아넘김.', '가족과의 약속을 어김.']),
        where: randomPick(['폐쇄된 시장', '오래된 사무실', '버려진 창고', '골목의 회합 장소']),
        risk,
        hp: [0, 150, 300, 450, 750, 2000][risk],
        atk: Math.round([0, 150, 300, 450, 750, 2000][risk] / 15 / (.77 + risk * .12)),
        balanceVersion: 1,
        rate: .65 + risk * .12 + randomInt(0, 10) / 100,
        merit: risk * 2 + randomInt(0, 1),
        grudgePoints: risk * 3 + randomInt(0, 2),
        money: risk * 2500
    };
}

function revengeMember() {
    return s.life.social.member === 'middle';
}

// 중지 장부와 성장 상태 초기화·조회.
function revengeState() {
    const d = s.life.revenge ??= {active: null, done: []};
    d.points ??= 0;
    d.serial ??= 0;
    if (!d.targets) {
        d.targets = [];
        const t = legacyRevengeTargets.find(t => t.id === d.active?.id);
        if (t) d.targets.push({...t, risk: Math.min(5, t.rank + 1), grudgePoints: 3 * (t.rank + 1), rate: 1});
    }
    if (revengeMember()) {
        const[lo, hi] = revengeRanges[s.life.social.rank] || revengeRanges[0];
        d.targets = d.targets.filter(t => t.id === d.active?.id || t.risk >= lo && t.risk <= hi);
        while (d.targets.length < 4) d.targets.push(generateRevenge(d));
    }
    return d;
}

// 장부에 새 앙갚음 기록.
function registerRevenge(t) {
    const id = 'revenge_' + t.id;
    enemies[id] = {name: t.name, hp: revengeBalance(t).hp, atk: revengeBalance(t).atk};
    enemyRates[id] = t.rate;
    put({
        id,
        title: '앙갚음 · ' + t.name,
        story: t.where + '에서 ' + t.name + '을 발견했다. 가족의 원한을 떠올린다.',
        choices: [
            {
                text: '가족의 원한을 갚는다',
                battle: id,
                fx: {revengeDone: t.id, merit: t.merit, money: t.money},
                failFx: {revengeRetry: true},
                result: '앙갚음을 마쳤다.',
                activity: 20
            },
            {
                text: '이번에는 물러난다',
                fx: {revengeRetry: true},
                result: '추적을 잠시 미뤘다.',
                activity: 5
            }
        ]
    });
}

// 저장에서 앙갚음 관련 데이터를 복구한다.
function restoreRevenge() {
    const d = revengeState();
    for (const t of [...d.targets, ...(d.last ? [d.last]: [])]) registerRevenge(t);
}

function revengeReason() {
    return !revengeMember() ? '중지 소속만 이용할 수 있습니다.':(currentTaskReason('revenge_') || currentTaskReason('pilgrimage_')) ? (currentTaskReason('revenge_') || currentTaskReason('pilgrimage_')): s.zones.area !== 'backstreet' ? '뒷골목에서 추적할 수 있습니다.': s.zones.pending ? '지역 이동을 마친 뒤 가능합니다.': '';
}

function revengeSelect(id) {
    const d = revengeState(), t = d.targets.find(x => x.id === id);
    if (revengeReason() || pilgrimageState().active !== null || d.active || !t || d.done.includes(id) || t.rank > s.life.social.rank) return false;
    d.active = {id, due: s.day + 2};
    return true;
}

// 앙갚음 관련 사건 실행.
function revengeAdvance() {
    const p = revengeState().active;
    if (!p || !revengeMember() || s.zones.area !== 'backstreet' || s.zones.pending || s.day < p.due) return false;
    restoreRevenge();
    start('revenge_' + p.id);
    return true;
}

// 앙갚음 선택 결과 처리.
function revengeEffect(f) {
    if (!revengeMember()) return;
    const d = revengeState();
    if (f.revengeDone && d.active?.id === f.revengeDone) {
        if (!d.done.includes(f.revengeDone)) d.done.push(f.revengeDone);
        const t = d.targets.find(x => x.id === f.revengeDone);
        if (t) {
            d.last = t;
            d.points += t.grudgePoints;
            d.targets = d.targets.filter(x => x !== t);
        }
        d.active = null;
        revengeState();
    }
    if (f.revengeRetry && d.active) d.active.due = s.day + 2;
}

function revengePanel(parent) {
    if (!revengeMember()) return;
    const d = revengeState(), box = el('section', null, parent, 'directive-panel');
    const t = d.targets.find(x => x.id === d.active?.id);
    if (t) el('small', '추적 중 · ' + t.name, box);
    const b = el('button', '앙갚음 장부', box);
    b.onclick = () => revengeBook(b);
    const p = pilgrimageState();
    if (pilgrimageEligible() && p.accepted) {
        if (p.active !== null && pilgrimageTasks[p.active]) el('small', '순례 추적 중 · ' + pilgrimageTasks[p.active].name, box);
        else if (!p.done.length) el('small', '순례 과업 선택 대기 중', box);
        const pb = el('button', '의리 순례 · ' + Math.min(1, p.done.length) + '/1', box);
        pb.onclick = () => pilgrimageBook(pb);
    }
}

// 앙갚음 장부 화면.
function revengeBook(trigger) {
    const d = revengeState(), dialog = el('dialog', null, document.body, 'zone-confirm revenge-book');
    dialog.setAttribute('aria-label', '앙갚음 장부');
    el('h3', '앙갚음 장부', dialog);
    el('p', '가족의 원한은 잊지 않는다. · 누적 앙갚음 ' + d.points, dialog, 'muted');
    const close = el('button', '닫기', dialog);
    close.onclick = () => dialog.close();
    dialog.addEventListener('close',() => {
        dialog.remove();
        if (trigger.isConnected) trigger.focus();
    });
    for (const t of d.targets) {
        const card = el('article', null, dialog, 'revenge-entry');
        const done = d.done.includes(t.id), active = d.active?.id === t.id;
        el('strong', t.name + ' · ' + (done ? '앙갚음 완료': active ? '추적 중': '미해결'), card);
        el('small', t.group, card);
        el('p', t.grudge, card);
        el('small', '목격 장소: ' + t.where, card);
        el('small', '위험도: ' + t.risk + ' / 5 · 공적 ' + t.merit + ' · 앙갚음 ' + t.grudgePoints, card);
        if (done) continue;
        const reason = revengeReason() || (!active && (d.active || pilgrimageState().active !== null) ? '다른 대상을 추적 중입니다.': '');
        const b = el('button', active ? '추적 취소': '앙갚음 대상 선택', card);
        b.disabled = !!reason;
        if (reason) el('small', reason, card, 'muted');
        b.onclick = () => {
            if (revengeReason()) return;
            if (active) d.active = null;
            else if (!revengeSelect(t.id)) return;
            dialog.close();
            save();
            render();
        };
    }
    dialog.showModal();
}

// Faction-bound treatment. Each threshold adds cumulative effects.
gear.grudgeTattoo = {
    name: '원한 문신',
    bodyType: 'treatment',
    points: 1,
    fixed: true,
    placements: [slotGroups.body.filter(k => k !== 'eyes')],
    stats: {},
    passive: passive('원한의 각인', '누적 앙갚음에 따라 성장', {})
};

// 중지 문신 장비와 성장 보정 갱신.
function syncTattoo() {
    normalizeEquipment();
    const d = revengeState(), g = gear.grudgeTattoo, n = d.points;
    g.stats = {
        ...(n >= 15 ? {str: 1}: {}),
        ...(n >= 60 ? {agi: 2}: {}),
        ...(n >= 120 ? {vit: 3}: {})
    };
    g.combat = {
        attackMultiplier: n >= 15 ? .05: 0,
        speed: n >= 60 ? .08: 0,
        hp: n >= 120 ? Math.round(([300, 450, 750, 2000][s.life.social.rank] || 300) * .15): 0
    };
    g.passive = passive(
        '원한의 각인',
        '누적 ' + n + ' · 0: 공격력 +10% / 15: 근력 +1 / 공격력 +5% / 30: 공격력 추가 +10% / 60: 민첩 +2 / 공격 속도 +8% / 120: 체력 +3 / 직위 기준 전투 체력 +15%',
        {attackMultiplier: .10 + (n >= 30 ? .10: 0)}
    );
    if (!revengeMember()) {
        s.loadout = s.loadout.filter(x => x.id !== 'grudgeTattoo');
        delete s.items.grudgeTattoo;
        return;
    }
    s.items.grudgeTattoo = 1;
    for (const a of s.loadout) if (a.id === 'grudgeTattoo') a.slots = g.placements[0].slice();
    if (!s.loadout.some(x => x.id === 'grudgeTattoo')) {
        const p = g.placements[0];
        for (const k of p) {
            while (bodyUsed(k) + 1 > bodyCapacity(k)) {
                const a = s.loadout.find(x => x.slots.includes(k) && !gear[x.id].fixed);
                if (!a) break;
                s.loadout = s.loadout.filter(x => x !== a);
            }
        }
        s.loadout.push({id: 'grudgeTattoo', slots: p.slice()});
        for (const a of s.loadout.slice()) if (compatibilityReason(a, s.loadout)) s.loadout = s.loadout.filter(x => x !== a);
    }
}

// One faction weapon, with placement-specific combat effects.
const loyaltyChainRanks = [
    {atk: 8, rate: 1.15, bleed: 2, def: 10, reduce: .08, counter: 2},
    {atk: 12, rate: 1.2, bleed: 3, def: 15, reduce: .12, counter: 3},
    {atk: 18, rate: 1.25, bleed: 4, def: 25, reduce: .16, counter: 4},
    {atk: 46, rate: 1.3, bleed: 5, def: 67, reduce: .20, counter: 5}
];
gear.loyaltyChain = {
    name: '의리사슬',
    multiSlot: true,
    slot: 'weapon',
    type: '타격',
    kw: '출혈',
    placements: [['right'], ['left'], ['special']],
    price: 0,
    atk: 8
};

// 직위별 의리사슬 공격·방호 수치.
function chainProfile() {
    return loyaltyChainRanks[s.life.social.rank] || loyaltyChainRanks[0]
}

function chainGuard(records = s.loadout) {
    return records.some(x => x.id === 'loyaltyChain' && x.slots.includes('special'))
}

// 중지 특수 장비의 실제 전투 밸런스 갱신.
function syncMiddleBalance() {
    const g = gear.loyaltyChain, c = chainProfile(), target = [300, 450, 750, 2000][s.life.social.rank] || 300;
    g.atk = c.atk;
    g.bleedPower = c.bleed;
    g.keywordRules = [{keyword:'출혈',power:c.bleed,count:1}];
    rates.loyaltyChain = c.rate;
    g.modeDescription = `한 개로 오른손·왼손·특수 동시 장착 가능 / 손: 타격 ${c.atk}, ${c.rate}회/초, 출혈 위력 ${c.bleed} / 특수: 방어력 +${c.def}, 받는 피해 ${Math.round(c.reduce*100)}% 감소, 피격 시 출혈 ${c.counter}`;
    g.skill = makeChainSkill(c);
    gear.grudgeTattoo.combat = {
        ...gear.grudgeTattoo.combat,
        hp: target - 100 + (revengeState().points >= 120 ? Math.round(target * .15): 0)
    };
}

function syncChain() {
    syncMiddleBalance();
    if (revengeMember()) s.items.loyaltyChain = 1;
    else {
        delete s.items.loyaltyChain;
        s.loadout = s.loadout.filter(x => x.id !== 'loyaltyChain')
    }
}

// 특수 사슬 반격 조건과 효과 처리.
function chainRetaliate(b, d) {
    if (!d || !b.p.hp || !b.q.hp || !b.chainCounter) return;
    applyKw(b, b.q, '출혈', b.chainCounter, 1);
    // 반격 스킬 자체는 damaged 발동 조건으로 공통 엔진이 처리한다.
}

// Special family grievances: pilgrimage replaces the final ordinary promotion.
const pilgrimageMerit = 24;
// 순례 관련 사건 데이터.
const pilgrimageTasks = [
    {
        name: '재가 된 귀환',
        enemy: '유적의 잿불 거인',
        location: '외곽 · 무너진 유적',
        witness: '사슬을 휘두를 때마다 불씨가 팔을 타고 올라왔다. 오래 버틸수록 그 몸은 더 밝게 달아올랐다.',
        story: '수년 전 외곽의 유적을 조사하던 가족들이 잿불 거인에게 습격당했다. 퇴로를 확보하려 남은 큰형님은 끝내 돌아오지 못했다. 이후 파견된 집행대도 유적 입구에서 철수했다.',
        trace: '외곽으로 향할 운송편과 탐사 기록을 확보한다',
        fight: '잿불 거인에게 가족의 이름을 새긴다',
        hp: 2800,
        atk: 145,
        rate: .8,
        kw: '화상',
        scene: '도시의 경계를 넘어 며칠을 이동한 끝에 무너진 유적에 도착한다. 검게 탄 석주 사이로 거인이 일어선다. 바닥에는 녹아붙은 의리사슬이 남아 있다.'
    },
    {
        name: '철의 장례',
        enemy: '폐기된 공성 의체',
        location: '외곽 · 폐전장',
        witness: '그 거대한 추를 내리친 뒤에는 잠시 아무 소리도 나지 않았다. 그때만큼은 장갑 사이로 내부가 보였다고 한다.',
        story: '외곽의 폐전장에서 회수 작업을 호위하던 가족들이 무인 공성 의체의 공격을 받았다. 큰누님이 후퇴를 엄호하다 목숨을 잃었다. 의체는 아직도 오래된 전투 명령을 반복하고 있다.',
        trace: '폐전장의 회수 기록과 진입 경로를 조사한다',
        fight: '공성 의체를 파괴한다',
        hp: 3400,
        atk: 190,
        rate: .6,
        kw: '진동',
        scene: '외곽 폐전장의 잔해 사이에서 공성 의체가 철골을 밀어내며 일어선다. 장갑에는 오래된 의리사슬 자국이 남아 있다.'
    },
    {
        name: '이름을 삼킨 골목',
        enemy: '이름 없는 뒤틀림',
        location: '뒷골목 · 봉쇄된 골목',
        witness: '가족의 목소리를 듣던 아우는 어느 순간 사슬을 쥔 손조차 움직이지 못했다. 상처보다 먼저 마음이 무너졌다.',
        story: '가족들이 관리하던 골목에서 주민들이 하나둘 사라졌다. 수색을 이끌던 큰형님도 실종되었고, 돌아온 아우들은 죽은 가족의 목소리를 들었다고 증언했다. 이후 골목의 출입구가 봉쇄되었다.',
        trace: '실종자들의 마지막 동선을 조사한다',
        fight: '뒤틀림의 원한을 집행한다',
        hp: 2600,
        atk: 105,
        rate: 1.15,
        kw: '침잠',
        scene: '봉쇄선을 넘어 텅 빈 골목에 들어선다. 익숙한 목소리가 어둠 속에서 들려오고, 사람의 형상을 잃은 존재가 모습을 드러낸다.'
    },
    {
        name: '보랏빛 묘비',
        enemy: '전직 1급 해결사 라우렌',
        location: '뒷골목 · 폐쇄된 공방',
        witness: '아우들이 연달아 사슬을 휘두를수록 그는 움직임을 읽는 듯했다. 마지막까지 버틴 가족은 단 한 번의 묵직한 일격을 남겼다.',
        story: '도시의 별 토벌에 참여했던 전직 1급 해결사 라우렌은 중지와의 항쟁에서 큰누님을 살해했다. 이후 파견된 집행대도 돌아오지 못했다. 최근 폐쇄된 공방에서 그의 행적이 확인되었다.',
        trace: '실패한 집행대의 기록을 대조한다',
        fight: '끝나지 않은 결투를 마친다',
        hp: 2400,
        atk: 115,
        rate: 1.25,
        kw: '출혈',
        scene: '폐쇄된 공방의 문이 열린다. 라우렌은 오래된 의리사슬을 내려놓고 말없이 검을 든다.'
    },
    {
        name: '굶주린 심장',
        enemy: '격리 구역의 증식체',
        location: '외곽 · 폐쇄된 연구 시설',
        witness: '그 지긋지긋한 증식만 막아냈다면 그렇게 많은 가족을 잃지는 않았을 텐데. 불에 그슬린 자리만은 한동안 꿈틀거리지 않았다고 한다.',
        story: '외곽의 비밀 생체 연구 시설에서 실험체가 격리 구역을 벗어났다. 시설의 운송을 맡았던 가족들이 휘말렸고, 큰형님은 확산을 막기 위해 격리문을 닫은 뒤 돌아오지 못했다.',
        trace: '외곽 연구 시설의 비상 통로를 확인한다',
        fight: '증식체의 핵을 파괴한다',
        hp: 3100,
        atk: 125,
        rate: .95,
        kw: '파열',
        scene: '외곽 연구 시설의 격리문을 통과한다. 벽을 뒤덮은 조직이 살아 있는 듯 꿈틀거리고 중심부의 거대한 핵이 움직인다.'
    }
];

function pilgrimageDraw() {
    const pool = pilgrimageTasks.map((_, i) => i);
    for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return pool.slice(0, 3);
}

function pilgrimageState() {
    const p = s.life.pilgrimage ??= {accepted: false, done: [], active: null, stage: 0, due: 0, completed: false};
    if (p.accepted && !Array.isArray(p.offered)) {
        p.offered = pilgrimageDraw();
        if (p.active !== null && !p.offered.includes(p.active)) p.offered[0] = p.active;
        if (p.done.length && !p.offered.includes(p.done[0])) p.offered[0] = p.done[0];
        if (p.done.length) p.active = null;
    }
    return p;
}

function pilgrimageEligible() {
    return revengeMember() && s.life.social.rank === 2;
}

// 의리 순례 가능 조건.
function pilgrimageReady() {
    const p = pilgrimageState();
    return pilgrimageEligible() && !p.accepted && s.life.social.merit >= pilgrimageMerit && !revengeState().active;
}

function pilgrimageSelect(i) {
    if (i === null || i === undefined || i === '') return false;
    i = Number(i);
    const p = pilgrimageState();
    if (!pilgrimageEligible() || !p.accepted || p.active !== null || p.done.length > 0 || !p.offered?.includes(i) || !pilgrimageTasks[i] || revengeReason() || revengeState().active) return false;
    p.active = i;
    p.stage = 0;
    p.due = s.day + 1;
    save();
    return true;
}

function pilgrimagePriority() {
    if (!pilgrimageEligible()) return false;
    const p = pilgrimageState();
    if (!p.accepted || p.completed) return false;
    if (p.done.length >= 1) {
        start('pilgrimage_finish');
        return true;
    }
    if (p.active === null) return false;
    const i = Number(p.active);
    if (!Number.isInteger(i) || !pilgrimageTasks[i]) return false;
    p.active = i;
    p.stage = Number(p.stage) === 1 ? 1: 0;
    if (!Number.isFinite(Number(p.due))) p.due = s.day;
    if (s.day < Number(p.due)) return false;
    const id = 'pilgrimage_' + i + '_' + p.stage;
    if (!event(id)) return false;
    start(id);
    return true;
}

// 순례 진행에 맞는 인카운트 실행.
function pilgrimageAdvance() {
    if (pilgrimagePriority()) return true;
    if (!pilgrimageEligible() || s.zones.area !== 'backstreet' || s.zones.pending) return false;
    if (pilgrimageReady() && Math.random() < .25) {
        start('pilgrimage_offer');
        return true;
    }
    return false;
}

// 순례 선택 결과 및 승급 관련 처리.
function pilgrimageEffect(f) {
    if (!pilgrimageEligible()) return;
    const p = pilgrimageState();
    if (f.pilgrimageAccept && pilgrimageReady()) {
        p.accepted = true;
        p.offered = pilgrimageDraw();
        s.life.social.merit -= pilgrimageMerit;
        journalAdd('중지 · 의리 순례 시작');
    }
    if (f.pilgrimageTrace === p.active && p.active !== null) {
        p.stage = 1;
        p.due = s.day + 1;
    }
    if (f.pilgrimageRetry && p.active !== null) p.due = s.day + 2;
    if (f.pilgrimageDone === p.active && p.active !== null && p.accepted && p.stage === 1 && !p.done.includes(p.active)) {
        p.done.push(p.active);
        revengeState().points += 15;
        s.money += 15000;
        p.active = null;
        p.stage = 0;
    }
    if (f.pilgrimageFinish && p.accepted && p.done.length >= 1 && !p.completed) {
        p.completed = true;
        s.life.social.rank = 3;
        record('중지 · ' + rankTitle('middle', 3) + ' 승진');
        journalAdd('중지 · ' + rankTitle('middle', 3) + ' 승진');
        middleAscensionScene();
    }
}

put({
    id: 'pilgrimage_offer',
    title: '의리 순례',
    story: '큰형님이 오래된 장부를 펼친다. 평범한 앙갚음으로는 끝낼 수 없었던 세 가지 원한이 펼쳐져 있다. 어느 하나도 평범한 집행대가 감당할 수 없었던 과업이다. 그중 하나를 가족의 이름으로 끝내야 한다.',
    choices: [
        {
            text: '가족의 원한을 짊어진다',
            fx: {pilgrimageAccept: true},
            result: '의리 순례의 장부를 받았다.',
            activity: 5
        },
        {text: '아직 준비되지 않았다', result: '장부는 다시 닫혔다.', activity: 5}
    ]
});
put({
    id: 'pilgrimage_finish',
    title: '가족의 이름으로',
    story: '오랫동안 미해결로 남았던 원한 하나에 마침내 집행의 표시가 남았다. 가족들이 모인 자리에서 큰형님이 장부를 덮는다. 이제 당신 역시 가족을 이끌 책임을 짊어질 때다.',
    choices: [{
        text: '가족의 의리를 이어간다',
        fx: {pilgrimageFinish: true},
        result: '의리 순례를 마치고 큰형님/누님이 되었다.',
        activity: 5
    }]
});
pilgrimageTasks.forEach((t, i) => {
    const id = 'pilgrimage_enemy_' + i;
    enemies[id] = {
        name: t.enemy,
        hp: t.hp,
        atk: t.atk,
        kw: t.kw,
        boss: ["ember", "siege", "memory", "veteran", "growth"][i]
    };
    enemyRates[id] = t.rate;
    put({
        id: 'pilgrimage_' + i + '_0',
        title: '의리 순례 · ' + t.name,
        story: t.story + '\n\n' + t.witness,
        choices: [
            {
                text: t.trace,
                fx: {pilgrimageTrace: i},
                result: '대상의 행방을 확인했다.',
                activity: 10
            },
            {text: '추적을 미룬다', fx: {pilgrimageRetry: true}, activity: 5}
        ]
    });
    put({
        id: 'pilgrimage_' + i + '_1',
        title: '의리 순례 · ' + t.name,
        story: t.scene,
        choices: [
            {
                text: t.fight,
                battle: id,
                fx: {pilgrimageDone: i},
                failFx: {pilgrimageRetry: true},
                result: '원한의 집행을 마쳤다.',
                activity: 20
            },
            {text: '물러나 준비한다', fx: {pilgrimageRetry: true}, activity: 5}
        ]
    });
});

function pilgrimageBook(trigger) {
    const p = pilgrimageState(), d = el('dialog', null, document.body, 'zone-confirm revenge-book');
    el('h3', '의리 순례', d);
    el('p', '집행 완료 ' + Math.min(1, p.done.length) + ' / 1 · 제시된 과업 중 하나를 집행', d, 'muted');
    const status = el('p', p.active === null ? '과업을 선택하세요.': '선택한 과업: ' + pilgrimageTasks[p.active]?.name, d, 'muted');
    status.setAttribute('role', 'status');
    const close = el('button', '닫기', d);
    close.type = 'button';
    close.onclick = () => d.close();
    d.addEventListener('close',() => {
        d.remove();
        if (trigger.isConnected) trigger.focus();
    });
    for (const raw of p.offered || []) {
        const i = Number(raw), t = pilgrimageTasks[i];
        if (!t) continue;
        const c = el('article', null, d, 'revenge-entry');
        el('strong', t.name + ' · ' + (p.done.includes(i) ? '집행 완료': p.active === i ? '추적 중': '미집행'), c);
        el('small', t.location, c);
        el('p', t.story, c);
        el('p', t.witness, c, 'muted');
        if (p.done.length) continue;
        const active = p.active === i, b = el('button', active ? '추적 중단': '과업 선택', c);
        b.type = 'button';
        b.disabled = !!revengeReason() || (!active && (p.active !== null || !!revengeState().active));
        b.onclick = () => {
            const current = pilgrimageState(), reason = revengeReason();
            if (reason) {
                status.textContent = reason;
                return;
            }
            if (active) {
                if (current.active !== i) return;
                if (b.textContent !== '추적 중단 확정') {
                    b.textContent = '추적 중단 확정';
                    status.textContent = '과업을 취소하려면 다시 누르세요.';
                    return;
                }
                current.active = null;
                current.stage = 0;
                current.due = 0;
            } else {
                if (!pilgrimageSelect(i)) {
                    status.textContent = '과업 선택 실패: 진행 중인 추적 또는 순례 상태를 확인하세요.';
                    return;
                }
                if (pilgrimageState().active !== i) {
                    status.textContent = '과업 저장 실패. 다시 선택하세요.';
                    return;
                }
            }
            page = 'story';
            save();
            d.close();
            render();
        };
    }
    d.showModal();
}

// Pure presentation: also callable from developer preview without promotion.

// 큰형님/큰누님 승진 SVG 애니메이션.
function middleAscensionScene() {
    if (document.querySelector('.middle-ascension')) return;
    const d = document.createElement('dialog');
    d.className = 'oracle-ascension middle-ascension ceremony-rework cr-middle';
    d.setAttribute('aria-label', rankTitle('middle', 3) + ' 승진 연출');
    const art = el('div', null, d, 'oracle-ascension-art'), logo = el('div', null, art, 'middle-ascension-logo');
    // 신작 로고: 해골, 세로 골편, 장부, 사슬 링크, 봉인 인장을 각각 독립 레이어로 만든다.
    // 타원형 고리는 실제 내부 구멍과 금속 테두리를 가진다. 링크별 출현 시점은 기존과 같다.
    const capsule = (w,h) => `M${(-w+h)/2} ${-h/2}H${(w-h)/2}A${h/2} ${h/2} 0 0 1 ${(w-h)/2} ${h/2}H${(-w+h)/2}A${h/2} ${h/2} 0 0 1 ${(-w+h)/2} ${-h/2}Z`;
    const chain = (points,dx,dy,delay) => `<g class="ma-chain" style="--dx:${dx}px;--dy:${dy}px;--delay:${(delay+.55).toFixed(2)}s">${points.map(([x,y,a,w=18,h=9],i)=>{
        const inner = capsule(w-6,h-4);
        return `<g class="ma-link" style="--link:${i}" transform="translate(${x} ${y}) rotate(${a})">
        <path d="${inner}" fill="#14091c" opacity=".85"/>
        <path d="${capsule(w,h)} ${inner}" fill-rule="evenodd" fill="#67369b" stroke="#120c19" stroke-width="1.65" stroke-linejoin="round"/>
        <path d="M${-w/2+4} ${-h/2+1.5}H${w/2-4}" fill="none" stroke="#a06ada" stroke-width="1.05" stroke-linecap="round" opacity=".85"/>
        <path d="M${-w/2+4} ${h/2-1.3}H${w/2-4}" fill="none" stroke="#40215c" stroke-width=".9" stroke-linecap="round"/>
        </g>`;
    }).join('')}</g>`;
    logo.innerHTML = `<svg viewBox="8 0 144 224" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">
<!-- 장부: 어두운 표지, 겹친 종이, 모서리의 자색 보강. -->
<g class="ma-book" stroke="#130e19" stroke-width="2.7">
  <path d="M22 191L38 182L113 183L137 195L134 203L138 215L121 219L42 218L19 208Z" fill="#39204f"/>
  <path d="M24 194L39 187L110 188L133 196L120 201L43 207L22 202Z" fill="#59327a"/>
  <path d="M43 207Q90 204 120 201L134 196L132 204L136 211L120 210L43 216L22 208L22 202Z" fill="#dbd6c0"/>
  <path d="M39 210Q84 209 120 204L132 204M45 213Q91 211 122 208L134 210" fill="none" stroke="#716b60" stroke-width="1"/>
  <path d="M23 197L37 190L41 196L39 203L24 208Z" fill="#693a8d" stroke-width="1.3"/>
  <path d="M38 188L51 194L47 202M108 190L115 195L120 198M124 215L133 214" fill="none" stroke="#a467c4" stroke-width="1.5"/>
</g>
<!-- 길게 솟은 골편. 실제 해골·사슬과 분리되어 별도로 낙하한다. -->
<g class="ma-crest" stroke="#150e19" stroke-width="2.8">
  <path d="M57 28L60 16L82 7L91 13L90 43L93 55L108 62L104 74L50 78L44 64L59 58Z" fill="#e2ddc7"/>
  <path d="M60 16L82 7L91 13L90 28L80 25L77 34L70 27L64 32Z" fill="#623490"/>
  <path d="M58 34L66 47L65 60L57 64L50 64L55 76L45 64L59 58Z" fill="#a59e89" stroke="none"/>
  <path d="M87 35L84 54L91 65M64 18L73 15" fill="none" stroke="#81796a" stroke-width="1.25"/>
  <path d="M67 31L69 39L73 36M94 62L98 70" fill="none" stroke="#1d1620" stroke-width="1.5"/>
</g>
<!-- 비대칭으로 각진 두개골과 열린 악골. 빈 영역은 실제 어두운 색으로 채운다. -->
<g class="ma-skull" stroke="#151019" stroke-width="2.65">
  <path d="M44 66L57 56Q76 51 96 58L116 66L130 86L135 101L131 116L139 128L130 133L128 151L118 162L118 181L105 197L84 202L61 198L46 185L43 167L33 154L28 136L32 123L24 108L31 89Z" fill="#dcd7c1"/>
  <path d="M31 89L40 73L52 66L45 86L42 103L35 114L43 128L37 138L45 156L47 177L59 189L70 196L61 198L46 185L43 167L33 154L28 136L32 123L24 108Z" fill="#a69f8d" stroke="none"/>
  <path d="M102 67L116 66L130 86L135 101L130 112L126 94L113 78Z" fill="#f1ebd5" stroke="none"/>
  <path d="M36 96Q42 82 57 81L72 86L78 98L70 109L44 119L37 109Z" fill="#0d0b11"/>
  <path d="M88 88L105 82Q122 82 128 96L124 106L115 113L98 107L87 100Z" fill="#0d0b11"/>
  <path d="M82 100L76 112Q70 121 76 126L82 119L87 126Q94 122 87 112Z" fill="#0e0b12" stroke-width="1.5"/>
  <path d="M38 126L51 120L54 135L43 145L37 140M119 119L131 127L123 140L112 134M57 141L61 130L69 133M98 132L106 128L109 142" fill="none" stroke="#5c574e" stroke-width="1.35"/>
  <path d="M41 147Q60 138 82 140Q107 139 123 148L119 181L105 196L82 200L59 193L45 179Z" fill="#aaa48e"/>
  <path d="M48 158Q80 147 116 156L115 176L103 187L82 190L61 184L49 174Z" fill="#120d17" stroke-width="1.65"/>
  <!-- 윗니는 서로 다른 높이와 폭의 독립 도형. -->
  <g fill="#e5dfca" stroke="#211a22" stroke-width="1.4">
    <path d="M47 151L53 145L59 145L61 156L52 162Z"/>
    <path d="M59 145L66 141L72 143L74 155L62 159Z"/>
    <path d="M72 143L78 140L84 141L84 154L74 156Z"/>
    <path d="M84 141L90 140L97 143L96 155L84 154Z"/>
    <path d="M97 143L104 143L109 147L108 159L96 155Z"/>
    <path d="M109 147L116 150L120 156L114 164L108 159Z"/>
  </g>
  <path d="M47 177L54 168L57 183L68 190L82 193L96 190L107 183L111 169L119 177L116 188L105 197L84 202L61 198L49 189Z" fill="#d8d2bb" stroke-width="1.9"/>
  <path d="M56 184L63 181L68 189M103 183L110 179M67 196L72 192M86 197L92 194" fill="none" stroke="#817969" stroke-width="1.1"/>
  <path d="M42 75L48 70L55 70M114 72L121 80M30 111L36 119M128 114L123 119M39 152L43 160M125 152L119 159M62 62L65 69M95 61L92 67" fill="none" stroke="#777067" stroke-width="1.25"/>
  <path d="M59 75L65 73L71 76M111 75L117 80M32 129L39 127M128 137L122 143" fill="none" stroke="#332a32" stroke-width="1.2"/>
</g>
<!-- 크라운을 감는 교차 사슬과 양옆 악골을 따라 내려오는 사슬. -->
${chain([[35,74,-17,18,8],[48,69,-12,18,9],[61,67,3,18,8],[74,68,13,19,9],[87,73,18,18,8],[100,79,20,19,9],[113,84,24,19,9],[126,91,31,18,8]],-150,-80,1.60)}
${chain([[39,85,-14,17,7],[52,81,-17,18,9],[65,77,-22,18,8],[78,71,-30,19,9]],-165,35,1.72)}
${chain([[94,58,-38,18,9],[85,66,-45,19,9],[75,77,-48,19,9],[64,89,-50,19,9],[54,101,-54,19,9],[43,113,-58,18,8],[36,126,-67,17,8]],155,-136,1.85)}
${chain([[102,66,7,17,8],[115,71,22,18,9],[128,78,30,17,8]],170,-50,1.98)}
${chain([[128,143,-56,18,8],[122,156,-65,19,9],[116,169,-56,18,8],[108,182,-45,19,9],[97,191,-25,18,9]],150,120,2.05)}
${chain([[34,144,64,18,9],[39,157,68,19,8],[45,170,61,18,9],[53,182,50,18,8],[64,192,25,19,9]],-155,124,2.12)}
${chain([[39,191,48,17,8],[51,199,22,19,9],[66,202,5,19,8],[81,203,-5,20,10],[96,201,-12,19,9],[111,197,-22,19,8],[126,190,-28,17,9]],0,155,2.20)}
<!-- 독자적으로 디자인한 타원형 봉인: 깨진 원과 가로지르는 결속 자국. -->
<g class="ma-seal" transform="rotate(-8 81 177)" stroke="#1a1220" stroke-width="2">
  <ellipse cx="81" cy="177" rx="28" ry="18" fill="#462360" stroke-width="3"/>
  <ellipse cx="81" cy="177" rx="23" ry="14.5" fill="#ded8c1"/>
  <ellipse cx="81" cy="177" rx="18.5" ry="10.5" fill="#c6c0ad" stroke="#71665f" stroke-width="1"/>
  <path d="M63 180Q78 167 99 171M63 183L76 180L80 185L91 175L99 176" fill="none" stroke="#47413f" stroke-width="1.4"/>
  <path d="M75 171L80 170M91 184L96 181" fill="none" stroke="#f1ecd2" stroke-width="1.2"/>
</g>
<!-- 기존 연출의 착지/결속 FX도 새로운 부품에 맞춰 위치를 정리한다. -->
<g class="ceremony-fx cr-ma-book-dust" fill="none" stroke="#ac73d0" stroke-width="1.6"><path d="M22 199L7 200M37 214L25 222M130 200L149 202M121 214L134 222"/></g>
<g class="ceremony-fx cr-ma-lock-flash" fill="none" stroke="#d4a2ff" stroke-width="1.6"><path d="M42 82L17 70M126 85L147 67M119 167L145 178M44 173L17 185M82 178L81 204"/><ellipse cx="81" cy="177" rx="30" ry="21"/></g>
</svg>`;
    el('div', 'THE MIDDLE', art, 'ma-kicker');
    el('h2', rankTitle('middle', 3), art, 'ma-title');
    el('div', '이어지는 원한', art, 'ma-subtitle');
    const b = el('button', '계속', art, 'ma-continue');
    b.type = 'button';
    b.onclick = () => d.close();
    d.addEventListener('close',() => d.remove(), {once: true});
    document.body.append(d);
    prepareReleaseCeremony(d,art,b,"middle");
    d.showModal();
}
