// ============================================================
// uniforms.js — 손가락 지급 장비
// 엄지·검지 직위별 무기/제복 지급 및 지령 성장. 일반 판매 장비는 custom-items.js에서 만든다.
// 제작용 안내: CREATOR_GUIDE.md 참고
// ============================================================

// Faction issue equipment; selection persists in the character save.
const issueWeapons = {
    thumb: ['thumbMusket', 'thumbCarbine', 'thumbRifle', 'thumbHeavy'],
    index: ['indexSword', 'indexRapier', 'indexGreat', 'indexTwin']
};
// 직위별 지급 무기의 성능/공속 등 프로필.
const issueProfiles = {
    thumbMusket: ['솔다토 제식 총검', 10, 1, 7, 32],
    thumbCarbine: ['카포 제식 단총', 11, 1.45, 5, 27],
    thumbRifle: ['카포 제식 장총', 15, .85, 7, 52],
    thumbHeavy: ['카포 제식 중총', 22, .55, 10, 80],
    indexSword: ['수행자의 검', 11, 1, '참격'],
    indexRapier: ['대행자의 세검', 9, 1.65, '관통'],
    indexGreat: ['대행자의 대검', 23, .55, '참격'],
    indexTwin: ['대행자의 곡검', 14, 1.15, '참격']
};
for (const[id, p] of Object.entries(issueProfiles)) gear[id] = {
    name: p[0],
    slot: 'weapon',
    atk: p[1],
    type: id.startsWith('thumb') ? '타격': p[3],
    price: 0,
    factionIssue: true,
    placements: id === 'thumbHeavy' || id === 'indexGreat' ? [['right', 'left']]: [['right'], ['left']]
};
for (const[id, name] of [['thumbUniform', '엄지 제복'], ['indexUniform', '검지 제복']]) gear[id] = {
    name,
    slot: 'armor',
    def: 4,
    price: 0,
    factionIssue: true,
    placements: [['top', 'bottom']]
};

function issueState() {
    return s.life.issue ??= {};
}

function directiveSuccesses() {
    return directiveState().history.filter(x => x.ok).length;
}

function indexGrowth(rank, total) {
    const cap = [60, 160, 160][Math.max(0, Math.min(2, rank))];
    return {cap, applied: Math.min(cap, total)};
}

// 현재 소속·직위에 따른 지급 아이템과 성장 상태 갱신.
function syncIssue() {
    normalizeEquipment();
    const m = s.life.social.member, r = s.life.social.rank || 0, d = issueState(), n = directiveSuccesses(), growth = indexGrowth(r, n), applied = growth.applied;
    const ids = [];
    for (const faction of ['thumb', 'index']) {
        const list = issueWeapons[faction];
        if (m === faction) {
            ids.push(faction + 'Uniform');
            const chosen = r > 0 && list.slice(1).includes(d[faction]) ? d[faction]: list[0];
            ids.push(chosen);
        }
    }
    gear.thumbUniform.def = [4, 7, 10, 14][r] || 4;
    gear.indexUniform.def = 4 + Math.floor(applied / 3);
    gear.indexUniform.modeDescription = `검은 정장과 흰 망토 · 지령 수행 ${n}회 · 성장 반영 ${applied}/${growth.cap}회 · 3회마다 방어력 +1`;
    for (const[id, p] of Object.entries(issueProfiles)) {
        const g = gear[id];
        rates[id] = p[2];
        if (id.startsWith('thumb')) {
            g.atk = p[1] + 2 * r;
            const damage = p[4] + 5 * r;
            g.skill = skill('제식 사격', p[3], 'auto', `관통 ${damage} 피해`, {damage, type: '관통'});
        } else {
            g.atk = p[1] + Math.floor(applied / 2);
            const max = Math.min(r >= 1 ? 5: 3, 1 + Math.floor(applied / 20));
            g.skill = skill('지령', 5, 'auto', `전투 중 최대 ${max}회 · 발동마다 이 검의 공격력 25% 증가`, {directiveBoost: .25, maxUses: max});
            g.modeDescription = `지령 수행 ${n}회 · 성장 반영 ${applied}/${growth.cap}회 · 2회마다 공격력 +1`;
        }
    }
    for (const id of [...Object.keys(issueProfiles), 'thumbUniform', 'indexUniform']) {
        if (ids.includes(id)) s.items[id] = 1;
        else if (!s.battle) {
            delete s.items[id];
            s.loadout = s.loadout.filter(x => x.id !== id);
        }
    }
}

// 지급 장비 선택 사건 관련 처리.
function issueSelection(faction) {
    const list = issueWeapons[faction].slice(1);
    put({
        id: 'issue_' + faction,
        title: faction === 'thumb' ? '상부의 제식 총기 보급': '대행자의 검',
        story: faction === 'thumb' ? '상급자가 새 직위에 맞는 총기를 선택하라고 명한다.': '새로운 지령에는 앞으로 사용할 검을 선택하라는 문장이 적혀 있다.',
        choices: list.map(id => ({
            text: gear[id].name,
            fx: {issueChoice: id},
            result: gear[id].name + '을 지급받았다.',
            activity: 0
        }))
    });
}

for (const f of ['thumb', 'index']) {
    issueSelection(f);
    const e = events.find(x => x.id === 'promotion_' + f + '_0');
    if (e) e.choices[0].next = 'issue_' + f;
}

function issueEffect(f) {
    if (f.issueChoice && issueWeapons[s.life.social.member]?.slice(1).includes(f.issueChoice) && s.life.social.rank > 0) issueState()[s.life.social.member] = f.issueChoice;
}

function issueAdvance() {
    const m = s.life.social.member;
    if (issueWeapons[m] && s.life.social.rank > 0 && !issueWeapons[m].slice(1).includes(issueState()[m])) {
        start('issue_' + m);
        return true;
    }
    return false;
}
