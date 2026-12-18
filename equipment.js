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
        ...skillDefs(g).map(k=>`스킬 — ${k.name} (${skillTriggerText(k)} / ${k.cd}초): ${k.description}`)
    ].filter(Boolean)
}

// 장비 스킬·패시브 초기화. 실제 스킬 상태는 skills.js에서 생성한다.
function initSkills(b) {
    b.loadout=equipped(); b.mods=mods(); b.p.shield=0;
}

// 아군과 적의 공통 스킬 카드. 수동은 실제 발동 버튼, 자동은 조건/준비 시간 표시.
function skillPanel(b,parent) {
    initSkillRuntime(b);
    const box=el('div',null,parent,'skill-panel');
    el('strong','장비 고유 스킬',box);
    const entries=[];
    for(const [heading,list] of [['아군',b.skills],['적',b.foeSkills]]) {
        if(!list.length)continue;
        if(heading==='적')el('strong','적 고유 스킬',box);
        for(const x of list){
            const k=x.spec,card=el('div',null,box,'skill-card');
            const button=el('button',k.name,card);
            button.title=[k.description,...skillRuleRows(k)].join('\n');
            button.onclick=()=>{
                if(x.owner==='player'&&k.trigger.event==='manual'){
                    castSkill(b,x);outcome(b);save();updateBattle(b);
                }
            };
            const label=el('small','',card),track=el('div',null,card,'meter gold'),fill=el('div',null,track);
            entries.push({x,button,label,fill});
        }
    }
    if(!b.skills.length)el('p','장착된 고유 스킬 없음',box,'muted');
    return entries;
}

function updateSkills(b) {
    for(const {x,button,label,fill} of view.skills||[]){
        const k=x.spec,u=skillOwner(b,x),spent=skillSpent(x),left=Math.max(0,x.ready-b.time);
        button.disabled=x.owner!=='player'||k.trigger.event!=='manual'||!skillReady(b,x);
        const state=x.pending?'시전 '+Math.max(0,x.pending.at-b.time).toFixed(1)+'초':spent?'사용 완료':left>0?'쿨다운 '+left.toFixed(1)+'초':u.stun>0?'경직':!skillReady(b,x)?'조건 대기':k.trigger.event==='manual'?'사용 가능':k.trigger.event==='timer'?'발동 대기':skillTriggerText(k)+' 대기';
        label.textContent=state+(k.maxUses!=null?' · '+x.uses+'/'+k.maxUses:'');
        fill.style.width=(spent?0:x.pending?Math.max(0,1-(x.pending.at-b.time)/Math.max(.001,k.windup))*100:Math.max(0,1-left/Math.max(.15,k.cd*skillCooldownFactor(b,x)))*100)+'%';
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
    for(const k of skillDefs(g)){
        const part=section('고유 스킬',[k.name]);
        part.lastChild.classList.add('eq-info-name');
        for(const row of skillRuleRows(k))el('small',row,part,'muted');
        if(k.description)el('div',k.description,part,'eq-info-line');
        for(const e of k.effects){
            el('div',skillEffectText(e),part,'eq-info-line');
            for(const r of e.keywordRules||[])el('div','명중: '+keywordRuleText(r),part,'eq-info-line');
            for(const f of e.onHit||[])el('div','명중: '+skillEffectText(f),part,'eq-info-line');
        }
    }
    if (full && g.description) section('설명', [g.description]);
    if (full && g.lore) {
        const part = el('section', null, box, 'eq-info-section');
        el('small', '장비 이야기', part, 'eq-info-label');
        el('div', g.lore, part, 'weapon-lore')
    }
}
