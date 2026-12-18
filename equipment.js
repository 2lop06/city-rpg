// ============================================================
// equipment.js — 장비 고유 효과
// 패시브, 고유 스킬의 규격·효과·자동 사용·표시. 새 장비의 passive()/skill() 예제를 참고한다. 새 효과 종류를 추가하려면 여기와 battle.js를 함께 수정한다.
// 제작용 안내: CREATOR_GUIDE.md 참고
// ============================================================

// Equipment definitions: effects are data, not item-specific combat branches.
// 고유 스킬 생성: 이름, 쿨다운(초), mode(auto/manual/conditional), 설명, fx, condition, 전투당 1회 여부.
const skill = (name, cd, mode, description, fx, condition = {}, once = false) => ({name, cd, mode, description, fx, condition, once});
// 패시브 생성: 이름, 설명, 실제 수치 mods. 설명만 바꾸면 효과는 바뀌지 않는다.
const passive = (name, description, mods) => ({name, description, mods});
Object.assign(
    gear,
    {
        charm: {
            name: '응급 보호 장치',
            price: 9000,
            slot: 'accessory',
            passive: passive('충격 완화', '받는 피해 8% 감소', {damageTaken: .92}),
            skill: skill('응급 차폐', 12, 'conditional', '전투 체력 40% 이하에서 보호막 18', {shield: 18}, {hpBelow: .4}, true)
        },
        lens: {
            name: '정밀 조준 렌즈',
            price: 11000,
            slot: 'accessory',
            passive: passive('정밀 조준', '치명타 확률 +10%', {crit: .1})
        },
        reflex: {
            name: '반사 신경 강화 시술',
            price: 18000,
            slot: 'implant',
            passive: passive('가속 신경', '공격 속도 15% 증가', {speed: 1.15})
        },
        egoCore: {
            name: '의지의 형상',
            slot: 'ego',
            price: 0,
            skill: skill('의지의 일격', 8, 'manual', '정신력 12 소모, 30 피해', {damage: 30, spCost: 12})
        }
    }
);
for (const id of ['knife', 'blade', 'hammer', 'fire', 'shock', 'rapier', 'mind']) gear[id].slot = 'weapon';
for (const id of ['coat', 'armor']) gear[id].slot = 'armor';
gear.implant.slot = 'implant';
Object.assign(
    gear.blade,
    {
        passive: passive('예리한 날', '출혈 부여 위력 +1', {bleed: 1}),
        skill: skill('연속 절단', 6, 'auto', '참격 24 피해 및 출혈 4', {damage: 24, type: '참격', keywordRules: [{keyword:'출혈',power:4,count:3}]})
    }
);
Object.assign(
    gear.hammer,
    {
        passive: passive('중량 충격', '진동 부여 위력 +2', {tremor: 2}),
        skill: skill('분쇄', 8, 'auto', '타격 38 피해 및 진동 6', {damage: 38, type: '타격', keywordRules: [{keyword:'진동',power:6,count:2},{burst:true}]})
    }
);
Object.assign(
    gear.fire,
    {
        passive: passive('잔열', '화상 부여 위력 +2', {burn: 2}),
        skill: skill('열 폭발', 7, 'auto', '참격 22 피해 및 화상 6', {damage: 22, type: '참격', keywordRules: [{keyword:'화상',power:6,count:3}]})
    }
);
Object.assign(
    gear.shock,
    {
        passive: passive('전력 순환', '공격 속도 10% 증가', {speed: 1.1}),
        skill: skill('과전류', 7, 'conditional', '충전 6 소모, 타격 32 피해 및 경직 1초', {damage: 32, type: '타격', charge: 6, stun: 1}, {charge: 6})
    }
);
Object.assign(
    gear.rapier,
    {
        passive: passive('정교한 찌르기', '치명타 확률 +8%', {crit: .08}),
        skill: skill('관통 연격', 5, 'auto', '관통 20 피해 및 파열 4', {damage: 20, type: '관통', keywordRules: [{keyword:'파열',power:4,count:2},{keyword:'호흡',power:2,count:2}]})
    }
);
Object.assign(
    gear.mind,
    {
        passive: passive('정신 차폐', '침잠 피해 배율 0.6', {res: {침잠: .6} }),
        skill: skill('정신 파동', 7, 'auto', '타격 18 피해 및 침잠 5', {damage: 18, type: '타격', keywordRules: [{keyword:'침잠',power:5,count:2}]})
    }
);
Object.assign(
    gear.armor,
    {
        passive: passive('충격 흡수', '받는 피해 10% 감소', {damageTaken: .9}),
        skill: skill('긴급 방호', 10, 'conditional', '전투 체력 50% 이하에서 보호막 25', {shield: 25}, {hpBelow: .5})
    }
);
gear.implant.passive = passive('강화 근육', '공격력 +10%', {attackMultiplier: .10});

// 장착 장비 전체 패시브 합산. attackMultiplier/crit 등은 덧셈, speed/damageTaken은 곱셈.
function mods() {
    const m = {
        attackMultiplier: 0,
        crit: 0,
        speed: 1,
        damageTaken: 1,
        burn: 0,
        bleed: 0,
        tremor: 0,
        res: {}
    };
    for (const id of equipped()) {
        const p = gear[id].passive?.mods || {};
        for (const k of ['attackMultiplier', 'crit', 'burn', 'bleed', 'tremor']) m[k] += p[k] || 0;
        for (const k of ['speed', 'damageTaken']) m[k] *= p[k] ?? 1;
        for (const[k, v] of Object.entries(p.res || {})) m.res[k] = (m.res[k] ?? 1) * v
    }
    if (chainGuard()) m.damageTaken *= 1 - chainProfile().reduce;
    return m
}

// 장비의 기본·패시브·스킬 정보 문자열을 만든다.
function itemDetails(g) {
    return [
        g.modeDescription,
        ...compatibilityDetails(g),
        ...requirementDetails(g),
        ...gearCombatDetails(g),
        g.atk && g.slot === 'weapon' ? `공격력 ${g.atk} · ${g.type} · ${rates[Object.keys(gear).find(k=>gear[k]===g)]||1}회/초`: null,
        g.def ? `방어력 ${g.def}`: null,
        ...keywordRules(g).map(r => '기본 공격: '+keywordRuleText(r)),
        g.passive ? `패시브 — ${g.passive.name}: ${g.passive.description}`: null,
        g.skill ? `스킬 — ${g.skill.name} (${g.skill.cd}초 / ${ {auto:'자동',manual:'수동',conditional:'조건부'}[g.skill.mode]}${g.skill.once?' / 전투당 1회':''}): ${g.skill.description}`: null
    ].filter(Boolean)
}

// 전투 시작 시 장비 고유 스킬 목록 및 첫 발동 시간 초기화.
function initSkills(b) {
    b.loadout = equipped();
    b.mods = mods();
    b.skills = [...new Set(b.loadout)].filter(id => gear[id].skill && (id !== 'loyaltyChain' || chainGuard())).map(id => ({id, ready: gear[id].skill.cd * b.attributes.cd, used: false}));
    b.p.shield = 0;
}

// 쿨다운, 정신력, 충전, 체력 조건, 사용 횟수 등 발동 가능 여부 검사.
function skillReady(b, x) {
    const g = gear[x.id].skill, c = g.condition, f = g.fx;
    return !b.done
        && !b.paused
        && b.p.stun <= 0
        && b.p.hp > 0
        && b.q.hp > 0
        && b.time + 1e-6 >= x.ready
        && !(g.once && x.used)
        && (!f.maxUses || (x.uses || 0) < f.maxUses)
        && (!c.hpBelow || b.p.hp / b.p.max <= c.hpBelow)
        && ((b.p.k.충전?.power || 0) >= Math.max(c.charge || 0, f.charge || 0))
        && b.p.sp >= (f.spCost || 0)
}

// 실제 스킬 효과 적용. fx.damage, type, kw, power, shield, stun, spCost, charge 등 처리.
function castSkill(b, x, reaction = false) {
    if (gear[x.id].skill.fx.chainReaction && !reaction) return false;
    if (!skillReady(b, x)) return false;
    const g = gear[x.id].skill, f = g.fx;
    x.ready = b.time + g.cd * b.attributes.cd;
    x.used = true;
    x.uses = (x.uses || 0) + 1;
    if (f.directiveBoost) {
        b.directiveBoost ??= {};
        b.directiveBoost[x.id] = (b.directiveBoost[x.id] || 0) + f.directiveBoost;
        blog(b, `지령 · 눈앞의 적을 죽여라. (${x.uses}/${f.maxUses})`);
    }
    b.p.sp -= f.spCost || 0;
    if (f.charge) {
        b.p.k.충전.power -= f.charge;
        if (!b.p.k.충전.power) delete b.p.k.충전
    }
    blog(b, '고유 스킬 · ' + g.name);
    const visual = weaponSkillEffect(b, g.name);
    if (f.shield) {
        b.p.shield = Math.min(Math.round(b.p.max * .5),(b.p.shield || 0) + f.shield);
        fx(b, b.p, '보호막 +' + f.shield, 'skill')
    }
    const connected = !f.damage || attackConnects(b,b.p,b.q);
    if (f.damage && connected) {
        if (!visual) battleImpact(b, b.p, b.q, f.type || '타격', true);
        const damage = hurt(
            b,
            b.q,
            f.damage * (f.type ? attackBonus(b) * weaponHandling(gear[x.id], b.stats) * directiveMultiplier(b, x.id): 1) * ringMultiplier(b, f.type || '타격') * resist(b, b.q, f.type || '타격'),
            'skill'
        );
        blog(b, `${g.name} · ${damage} 피해`);
        if (f.stun) b.q.stun = Math.max(b.q.stun, f.stun)
    }
    if (connected) applyKeywordRules(b,b.p,b.q,keywordRules(f),'skill:'+x.id,{normal:false});
    outcome(b);
    return true
}

// 수동 및 반응 전용이 아닌 스킬을 조건에 따라 자동 시전.
function autoSkills(b) {
    for (const x of b.skills) {
        if (gear[x.id].skill.mode !== 'manual' && !gear[x.id].skill.fx.chainReaction) castSkill(b, x);
        if (b.done) return
    }
}

// 전투 UI의 장비 스킬 버튼과 쿨타임 표시 생성.
function skillPanel(b, parent) {
    const box = el('div', null, parent, 'skill-panel');
    el('strong', '장비 고유 스킬', box);
    const entries = b.skills.map(x => {
        const g = gear[x.id].skill, card = el('div', null, box, 'skill-card');
        const button = el('button', g.name, card);
        button.title = g.description;
        button.onclick = () => {
            if (g.mode === 'manual') {
                castSkill(b, x);
                save();
                updateBattle(b)
            }
        };
        const label = el('small', '', card);
        const track = el('div', null, card, 'meter gold');
        const fill = el('div', null, track);
        return {x, g, button, label, fill}
    });
    if (!entries.length) el('p', '장착된 고유 스킬 없음', box, 'muted');
    return entries
}

// 전투 중 스킬 버튼 및 게이지 갱신.
function updateSkills(b) {
    for (const {x, g, button, label, fill} of view.skills || []) {
        const left = Math.max(0, x.ready - b.time);
        const spent = (g.once && x.used) || (g.fx.maxUses && (x.uses || 0) >= g.fx.maxUses);
        button.disabled = g.mode !== 'manual' || !skillReady(b, x);
        label.textContent = spent ? '사용 완료': `${{auto:'자동',manual:'수동',conditional:'조건부'}[g.mode]} · ${left>0?left.toFixed(1)+'초':skillReady(b,x)?(g.fx.chainReaction?'피격 대기':'준비 완료'):'조건 대기'}`;
        fill.style.width = (spent ? 0: Math.max(0, 1 - left / (g.cd * b.attributes.cd)) * 100) + '%'
    }
}

// 상점과 인벤토리에서 재사용하는 상세 표시.
function renderItemDetails(g, parent, full = false) {
    const box = el('div', null, parent, 'eq-info');
    const section = (label, rows) => {
        if (!rows.length) return;
        const part = el('section', null, box, 'eq-info-section');
        el('small', label, part, 'eq-info-label');
        for (const row of rows) el('div', row, part, 'eq-info-line');
        return part
    };
    section('기본 성능', itemDetails(g).filter(t => !t.startsWith('패시브 —') && !t.startsWith('스킬 —') && t !== g.modeDescription));
    if (g.modeDescription) section('장비 특성', g.modeDescription.split(/ \/ /));
    if (g === gear.caduceus) section('형태별 키워드',caduceusForms.map((f,i)=>f[0]+': '+caduceusKeywordRules[i].map(keywordRuleText).join(' · ')));
    if (g === gear.chrysolyre) section('음표별 키워드',Object.entries(chrysoKeywordRules).map(([k,r])=>chrysoNotes[k][0]+': '+r.map(keywordRuleText).join(' · ')));
    if (g === gear.thyrsus) section('카드별 키워드',['공격 지령: 파열/출혈 횟수 1, 진동 횟수 2','진동폭발: ♠7·♠8·♣10의 지령','조커: 파열 횟수 2~3']);
    if (g.passive) {
        const part = section('패시브', [g.passive.name]);
        part.lastChild.classList.add('eq-info-name');
        if (g === gear.grudgeTattoo) {
            const n = revengeState().points;
            el('div', '누적 앙갚음 ' + n, part, 'eq-info-line');
            for (const[threshold, desc] of [
                [0, '공격력 +10%'],
                [15, '근력 +1 · 공격력 +5%'],
                [30, '공격력 추가 +10%'],
                [60, '민첩 +2 · 공격 속도 +8%'],
                [120, '체력 +3 · 직위 기준 전투 체력 +15%']
            ]) el('div', threshold + ' · ' + desc, part, 'eq-growth ' + (n >= threshold ? 'unlocked': 'locked'));
        } else el('div', g.passive.description, part, 'eq-info-line')
    }
    if (g.skill) {
        const k = g.skill, part = section('고유 스킬', [k.name]);
        part.lastChild.classList.add('eq-info-name');
        el('small', k.cd + '초 · ' + ({auto: '자동', manual: '수동', conditional: '조건부'}[k.mode] || k.mode) + (k.once ? ' · 전투당 1회': ''), part, 'muted');
        el('div', k.description, part, 'eq-info-line');
        for(const r of keywordRules(k.fx)) el('div', keywordRuleText(r), part, 'eq-info-line')
    }
    if (full && g.description) section('설명', [g.description]);
    if (full && g.lore) {
        const part = el('section', null, box, 'eq-info-section');
        el('small', '장비 이야기', part, 'eq-info-label');
        el('div', g.lore, part, 'weapon-lore')
    }
}
