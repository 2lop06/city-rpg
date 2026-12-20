// ============================================================
// stats.js — 능력치와 전투 보정
// 6가지 능력치 ID, 장비 combat 효과, 스탯 판정 확률, 착용 요구치. 새 아이템/선택지 수치의 의미를 확인한다.
// 제작용 안내: CREATOR_GUIDE.md 참고
// ============================================================

// 선택지·요구치에서 쓰는 능력치 ID와 한글 표시 이름.
const statNames = {vit: '체력', wil: '정신력', str: '근력', agi: '민첩', int: '지력', cha: '매력'};
// 신규 캐릭터 능력치 기본값(각 5).
const baseStats = () => Object.fromEntries(Object.keys(statNames).map(k => [k, 5]));
// 신체 능력치는 장비.stats로 증가한다. 정신 능력치는 성장 포인트/이벤트로 증가한다.
// wil/int/cha. fx.stats로 영구 성장시키는 경우 허용되는 ID.
const physicalStats = ['vit', 'str', 'agi'], mentalStats = ['wil', 'int', 'cha'];

// 저장 데이터 능력치를 초기화·보정한다.
function normalizeStats() {
    s.stats ??= baseStats();
    s.growth ??= {};
    for (const k of Object.keys(statNames)) {
        if (!Number.isFinite(s.stats[k])) s.stats[k] = 5;
        if (physicalStats.includes(k)) {
            s.stats[k] = 5;
            delete s.growth[k];
        }
    }
    s.life.statPoints = Math.max(0, Math.floor(Number(s.life.statPoints) || 0));
}

// 장비 및 성장 기록을 포함한 최종 선택지 능력치.
function totalStats(records) {
    normalizeStats();
    if (!records) {
        normalizeEquipment();
        records = s.loadout;
    }
    const t = {...s.stats};
    for (const k of mentalStats) t[k] += s.growth[k] || 0;
    for (const {id} of records) for (const k of physicalStats) t[k] += gear[id]?.stats?.[k] || 0;
    return t;
}

// combat 객체의 누락 수치를 0으로 보완한다.
function gearCombat(g) {
    return {hp: 0, sp: 0, attackMultiplier: 0, speed: 0, cd: 0, enemy: 0, ...g.combat};
}

// 전투 HP/SP 기본 100에 장비 combat 합산. attackMultiplier/speed 가산, cd/enemy 감소.
function statEffects(records) {
    if (!Array.isArray(records)) {
        normalizeEquipment();
        records = s.loadout;
    }
    const e = {hp: 100, sp: 100, attack: 0, attackMultiplier: 1, speed: 1, cd: 1, enemy: 1};
    for (const {id} of records) {
        const m = gearCombat(gear[id]);
        for (const k of ['hp', 'sp', 'attackMultiplier', 'speed']) e[k] += m[k];
        e.cd -= m.cd;
        e.enemy -= m.enemy;
    }
    e.cd = Math.max(.5, e.cd);
    e.enemy = Math.max(.8, e.enemy);
    return e;
}

// 정신 능력치 포인트 소비.
function spendStat(k) {
    normalizeStats();
    if (!mentalStats.includes(k) || s.life.statPoints < 1 || s.battle || s.ending || ruinActive()) return false;
    s.life.statPoints--;
    s.growth[k] = (s.growth[k] || 0) + 1;
    return true;
}

function statPointPanel(parent) {
    normalizeStats();
    const p = el('section', null, parent, 'item-card');
    el('h3', '정신 능력치 성장', p);
    el('p', '남은 성장 포인트: ' + s.life.statPoints, p);
    for (const k of mentalStats) btn(statNames[k] + ' +1',() => spendStat(k), !s.life.statPoints || !!s.battle || !!s.ending || ruinActive(), p);
}

// combat과 신체 스탯을 화면 설명으로 변환.
function gearCombatDetails(g) {
    const m = gearCombat(g);
    return [
        ...physicalStats.filter(k => g.stats?.[k]).map(k => statNames[k] + ' +' + g.stats[k]),
        ...Object.entries(m).filter(([k, v]) => v).map(([k, v]) => ({
            hp: '최대 전투 체력 +' + v,
            sp: '최대 전투 정신력 +' + v,
            attackMultiplier: '공격력 +' + Math.round(v * 100) + '%',
            speed: '공격 속도 +' + Math.round(v * 100) + '%',
            cd: '스킬 대기시간 -' + Math.round(v * 100) + '%',
            enemy: '적 공격력 -' + Math.round(v * 100) + '%'
        })[k])
    ];
}

// 일상 자원은 정수 10칸. 장비의 전투 HP/SP와 능력치 vit/wil는 영향을 받지 않는다.
const dailyResourceMax = 10;

function maxResource(k) {
    return dailyResourceMax;
}

// 기존 데이터의 100점 단위 피해/회복을 칸으로 이관할 때만 사용한다.
function legacyResourceDelta(value) {
    return Number.isFinite(value) && value !== 0
        ? Math.sign(value) * Math.max(1, Math.round(Math.abs(value) / 10)) : 0;
}

function syncResources(run = s) {
    // 기존 진행은 한 번만 변환. 생존하던 캐릭터의 체력이 0이 되지 않도록 최소 1칸 보존.
    if (run.resourceVersion !== 1) {
        for (const k of ['hp', 'sp']) {
            const v = Number(run[k]);
            run[k] = Number.isFinite(v) ? Math.max(0, legacyResourceDelta(v)) : dailyResourceMax;
        }
        // 진행 중인 기존 전투는 선택지의 성공/실패 효과도 저장되어 있다.
        const choice = run.battle?.choice;
        for (const fx of [choice?.fx, choice?.failFx]) {
            if (fx) for (const k of ['hp', 'sp']) if (Object.hasOwn(fx, k)) fx[k] = legacyResourceDelta(fx[k]);
        }
        run.resourceVersion = 1;
    }
    for (const k of ['hp', 'sp']) {
        const v = Number(run[k]);
        run[k] = Math.max(0, Math.min(dailyResourceMax, Number.isFinite(v) ? Math.round(v) : dailyResourceMax));
    }
}

// 제작용 선택지 hp/sp는 칸 단위다. 소수점 없이 적용하고 0~10으로 제한한다.
function changeResource(k, delta) {
    if (!['hp','sp'].includes(k) || !Number.isFinite(delta)) return 0;
    const before = s[k];
    s[k] = Math.max(0, Math.min(dailyResourceMax, before + Math.round(delta)));
    return s[k] - before;
}

// 성공률 = base + (판정값-target)*step, 5~95% 제한.
function chance(test) {
    return Math.round(clamp((test.base ?? 50) + (testValue(test) - (test.target ?? 5)) * (test.step ?? 10), 5, 95));
}

// 선택지 조건 및 확률 표시.
function choiceLabel(c) {
    let t = c.text;
    if (c.fx?.ringStep && ringState().work) t += ` [성공 ${c.fx.ringStep==='safe'?100:ringChance(ringState().work)}%]`;
    if (c.req?.stat) t += ` [${statNames[c.req.stat]} ${c.req.min} 이상]`;
    if (c.req?.stats) t += ' [' + Object.entries(c.req.stats).map(([k, v]) => statNames[k] + ' ' + v + ' 이상').join(' / ') + ']';
    if (c.test) t += ` [${testLabel(c.test)} · 성공 ${chance(c.test)}%]`;
    return t + (allowed(c.req) ? '': ' [조건 부족]');
}

for (const[id, stats] of Object.entries({
    implant: {str: 3},
    arm: {str: 4},
    legs: {agi: 4},
    reflex: {agi: 3},
    lens: {int: 2},
    armor: {vit: 2},
    fullArmor: {vit: 4},
    fullBody: {vit: 5, str: 6, agi: 5},
    mind: {wil: 2},
    charm: {wil: 2},
    helmet: {vit: 1},
    rapier: {agi: 1},
    egoCore: {wil: 3}
})) gear[id].stats = stats;
// Existing story gates are converted to the new scale.
for (const e of events) for (const c of e.choices) {
    if (c.req?.stat === '관찰') {
        c.req.stat = 'int';
        c.req.min = 5;
    }
    if (c.req?.stat === '협상') {
        c.req.stat = 'cha';
        c.req.min = c.req.min === 4 ? 8: 6;
    }
}
events.find(e => e.id === 'ambush').choices.push({
    text: '습격자를 따돌리고 골목을 주파한다',
    test: {stat: 'agi', target: 5, base: 55, step: 8},
    result: '당신은 골목 사이로 빠르게 사라졌다.',
    fx: {},
    fail: {result: '발목을 붙잡혀 넘어졌다. 간신히 몸을 빼냈다.', fx: {hp: -1} }
});
events.find(e => e.id === 'ambush').choices.push({
    text: '힘으로 길을 막은 장애물을 밀어낸다',
    req: {stat: 'str', min: 8},
    result: '장애물을 밀어내고 길을 열었다.'
});
for (const[id, title, story, k] of [
    ['trainStr', '낡은 훈련장', '은퇴한 해결사가 짧은 근력 훈련을 제안한다.', 'str'],
    ['trainWil', '고요한 방', '낯선 상담자가 마음을 다스리는 방법을 알려준다.', 'wil'],
    ['trainCha', '거리의 이야기꾼', '노련한 이야기꾼이 사람의 마음을 읽는 법을 알려준다.', 'cha'],
    ['trainVit', '기초 체력 훈련', '은퇴한 해결사가 지구력 훈련을 제안한다.', 'vit'],
    ['trainAgi', '좁은 골목의 훈련', '배달원이 빠르게 장애물을 넘는 법을 가르친다.', 'agi'],
    ['trainInt', '버려진 교본', '낡은 기술 교본을 발견했다.', 'int']
]) if (mentalStats.includes(k)) events.push({
    id,
    title,
    story,
    choices: [
        {
            text: '시간을 들여 배운다',
            req: {notFlag: id},
            result: statNames[k] + '이 영구적으로 1 증가했다.',
            fx: {flag: id, stats: {[k]: 1} }
        },
        {text: '떠난다', result: '다시 길을 나섰다.'}
    ]
});

// 단일 또는 여러 능력치의 가중 평균을 판정값으로 계산.
function testValue(test) {
    const t = totalStats();
    if (!test.stats) return t[test.stat];
    const pairs = Object.entries(test.stats);
    return pairs.reduce((n, [k, w]) => n + t[k] * w, 0) / pairs.reduce((n, [k, w]) => n + w, 0)
}

function testLabel(test) {
    return test.stats ? Object.keys(test.stats).map(k => statNames[k]).join(' + '): statNames[test.stat]
}

function weaponHandling() {
    return 1
}

Object.assign(gear.hammer, {requirements: {str: 7}, handling: 12});
Object.assign(gear.fullBody, {requirements: {vit: 7} });
Object.assign(gear.fullArmor, {requirements: {str: 7},});
Object.assign(gear.mind, {requirements: {wil: 6} });
Object.assign(gear.rapier, {requirements: {agi: 6} });

function requirementDetails(g) {
    return [...(g.requirements ? ['착용 조건: ' + Object.entries(g.requirements).map(([k, v]) => statNames[k] + ' ' + v + ' 이상').join(' / ')]: [])]
}

// 장착하려는 장비의 요구 능력치·용량·호환 조건 검사.
function equipRequirement(id, p, source = null) {
    const g = gear[id];
    if (!g) return '장비 없음';
    const remaining = s.loadout.filter(x => x !== source && !conflicts(p, id).includes(x));
    const capacity = capacityReason(id, p, remaining);
    if (g.fixed || capacity) return capacity || "자동 장착 전용";
    const t = totalStats(remaining);
    const req = Object.entries(g.requirements || {}).filter(([k, v]) => t[k] < v).map(([k, v]) => statNames[k] + ' ' + v + ' 필요 (현재 ' + t[k] + ')');
    return [...req, ...incompatible([...remaining, {id, slots: p}])].join(' / ')
}

const ambush = events.find(e => e.id === 'ambush');
ambush.choices.push(
    {
        text: '상대의 시선을 읽고 사각으로 빠져나간다',
        test: {stats: {agi: 1, int: 1}, target: 5, base: 45, step: 9},
        result: '빈틈을 읽어 무사히 빠져나왔다.',
        fx: {},
        fail: {result: '움직임을 간파당해 몸싸움이 벌어졌다.', battle: 'thug', fx: {} }
    },
    {
        text: '일거리를 제안해 적대감을 누그러뜨린다',
        req: {stat: 'cha', min: 8},
        result: '그는 제안을 받아들여 길을 열었다.',
        fx: {}
    }
);
events.find(e => e.id === 'wing').choices.push({
    text: '정신을 집중해 상자의 속삭임을 견딘다',
    test: {stat: 'wil', target: 5, base: 50, step: 10},
    next: 'wingOpen',
    fail: {result: '속삭임에 압도되어 물러났다.', fx: {sp: -2} }
});
events.find(e => e.id === 'assoc').choices.push({
    text: '고급 전술 훈련에 참가한다',
    req: {stats: {int: 6, agi: 6}, notFlag: 'advancedTraining'},
    result: '전술과 움직임을 익혔다.',
    fx: {flag: 'advancedTraining', stats: {int: 1} }
});
