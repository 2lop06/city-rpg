// ============================================================
// slots.js — 장착 부위와 장착 규칙
// 의체/의복/무기 슬롯 ID, 부위 점유, 시술 용량, 장착/해제, 인체 모형. placements의 부위 ID를 여기서 확인한다.
// 제작용 안내: CREATOR_GUIDE.md 참고
// ============================================================

// placements에 사용할 실제 부위 ID 목록. right/left(무기)와 rHand/lHand(신체)는 서로 다르다.
const slotGroups = {
    body: ['head', 'eyes', 'torso', 'rArm', 'lArm', 'rHand', 'lHand', 'rLeg', 'lLeg'],
    clothes: ['hat', 'top', 'bottom'],
    weapon: ['right', 'left', 'special'],
    ego: ['ego']
};
// 부위 ID를 화면 표시 명칭으로 변환하는 사전.
const slotNames = {
    head: '머리',
    eyes: '눈',
    torso: '몸통',
    rArm: '오른팔',
    lArm: '왼팔',
    rHand: '오른손',
    lHand: '왼손',
    rLeg: '오른다리',
    lLeg: '왼다리',
    hat: '머리',
    top: '상의',
    bottom: '하의',
    right: '오른손',
    left: '왼손',
    special: '특수',
    ego: 'E.G.O'
};
const groupNames = {body: '의체 / 강화 시술', clothes: '일반 장비', weapon: '무기 / 특수', ego: 'E.G.O'};
// 기존 무기의 장착 부위 지정: 안쪽 배열 하나가 동시에 점유하는 부위, 바깥 배열은 가능한 선택지.
for (const id of ['knife', 'blade', 'fire', 'shock', 'rapier', 'mind']) gear[id].placements = [['right'], ['left']];
gear.hammer.placements = [['right', 'left']];
gear.coat.placements = [['top']];
gear.armor.placements = [['top']];
gear.implant.placements = [['rArm'], ['lArm']];
gear.reflex.placements = [['head']];
gear.lens.placements = [['eyes']];
gear.charm.placements = [['special']];
gear.egoCore.placements = [['ego']];
Object.assign(
    gear,
    {
        arm: {
            name: '일체형 전투 의수',
            price: 24000,
            placements: [['rArm', 'rHand'], ['lArm', 'lHand']],
            passive: passive('강화 구동', '공격력 +15%', {attackMultiplier: .15})
        },
        legs: {
            name: '하반신 강화 의체',
            price: 28000,
            placements: [['rLeg', 'lLeg']],
            passive: passive('고속 구동', '공격 속도 +20%', {speed: 1.2})
        },
        fullBody: {
            name: '전신 의체',
            price: 85000,
            placements: [slotGroups.body.slice()],
            passive: passive('통합 구동', '공격력 +20%, 공격 속도 +25%', {attackMultiplier: .20, speed: 1.25})
        },
        fullArmor: {
            name: '전신 방호복',
            price: 42000,
            def: 12,
            placements: [slotGroups.clothes.slice()]
        },
        pants: {name: '작업용 바지', price: 4000, def: 2, placements: [['bottom']]},
        helmet: {name: '공방제 보호모', price: 6000, def: 3, placements: [['hat']]}
    }
);
// One record per equipped item; slots are references, never duplicated effects.

// 이전 저장과 현재 장착 배열을 호환시키고 장비 상태를 정리한다.
function normalizeEquipment() {
    if (!Array.isArray(s.loadout)) {
        const old = s.equipment || {};
        s.loadout = [];
        for (const id of [
            s.weapon || 'knife',
            s.armor || 'coat',
            ...(old.accessory || []),
            ...(old.implant || (count('implant') ? ['implant']: [])),
            ...(old.ego || [])
        ]) {
            const p = gear[id]?.placements?.find(p => !s.loadout.some(x => x.slots.some(k => p.includes(k))));
            if (p && (count(id) || id === 'egoCore' && s.flags.ego)) s.loadout.push({id, slots: [...p]})
        }
    }
    // v1.47.17: 기존 한손 시 제식도는 양손으로 변환. 반대 손에 다른 무기가 있으면
    // 해당 제식도만 소지품으로 돌려보내 기존 반대 손 장비를 보호한다.
    if(!s.battle){
        const old=s.loadout.find(x=>x.id==='shiKatana' && x.slots?.length===1);
        if(old){
            if(s.loadout.some(x=>x!==old && x.slots?.some(k=>k==='right'||k==='left')))
                s.loadout=s.loadout.filter(x=>x.id!=='shiKatana');
            else old.slots=['right','left'];
        }
    }
    if (s.flags.ego && !s.egoSlotInitialized) {
        if (!s.loadout.some(x => x.id === 'egoCore')) s.loadout.push({id: 'egoCore', slots: ['ego']});
        s.egoSlotInitialized = true
    }
}

// 장착된 아이템 ID 배열을 반환한다.
function equipped() {
    normalizeEquipment();
    return s.loadout.map(x => x.id)
}

// 특수 슬롯 제외, 실제 공격에 쓰이는 장착 무기 ID.
function weaponIds() {
    normalizeEquipment();
    return s.loadout.filter(x => gear[x.id].slot === 'weapon' && !x.slots.includes('special')).map(x => x.id)
}

// 장착 장비의 방어력과 특수 사슬 방어 합산.
function defense() {
    return equipped().reduce((n, id) => n + (gear[id].def || 0), 0) + (chainGuard() ? chainProfile().def: 0)
}

// 부위별 시술 용량. 눈 1점, 다른 신체는 6점.
function bodyCapacity(k) {
    return k === 'eyes' ? 1: 6
}

// 시술은 points(기본 3), 의체는 해당 부위를 전부 점유한다.
function bodyCost(id, k) {
    const g = gear[id];
    return g.bodyType === 'treatment' ? (k === 'eyes' ? 1: g.points || 3): bodyCapacity(k)
}

function bodyUsed(k, records = s.loadout) {
    return records.filter(x => x.slots.includes(k)).reduce((n, x) => n + bodyCost(x.id, k), 0)
}

// 새 장비와 같은 부위를 점유하는 기존 장비를 찾는다.
function conflicts(p, id) {
    if (id && gear[id]?.bodyType === 'treatment') return [];
    return s.loadout.filter(x => x.slots.some(k => p.includes(k)) && !gear[x.id].fixed)
}

// 의체/시술 공존 및 용량을 검사해 장착 불가 사유를 반환한다.
function capacityReason(id, p, records) {
    if (!p.some(k => slotGroups.body.includes(k))) return '';
    for (const k of p) {
        if (records.some(x => x.slots.includes(k) && gear[x.id].bodyType === 'prosthetic')) return slotLabel(k) + ' 의체 장착 중';
        if (bodyUsed(k, records) + bodyCost(id, k) > bodyCapacity(k)) return slotLabel(k) + ' 시술 점수 부족';
    }
    return ''
}

function removeRecord(a) {
    if (!safe() || !a || gear[a.id].fixed || incompatible(s.loadout.filter(x => x !== a)).length) return false;
    s.loadout = s.loadout.filter(x => x !== a);
    return true
}

function removalRecordReason(a) {
    return gear[a.id].fixed ? '해제 불가': incompatible(s.loadout.filter(x => x !== a)).join(' / ')
}

function equipLimit(id) {
    return gear[id]?.multiSlot && count(id) > 0 ? gear[id].placements.length: id === 'egoCore' ? 1: count(id)
}

// 장착 가능 상태·부위·소유·요구치·호환성 검사 후 장착 기록 갱신.
function equipAt(id, p) {
    normalizeEquipment();
    if (!safe() || !gear[id]?.placements?.some(a => a.join() === p.join()) || (!count(id) && !(id === 'egoCore' && s.flags.ego))) return false;
    const hits = conflicts(p, id);
    if (gear[id].fixed || equipRequirement(id, p)) return false;
    const remaining = s.loadout.filter(x => !hits.includes(x));
    if (remaining.filter(x => x.id === id).length >= equipLimit(id)) return false;
    s.loadout = [...remaining, {id, slots: [...p]}];
    return true
}

function removalReason(slot) {
    const a = s.loadout.find(x => x.slots.includes(slot) && !gear[x.id].fixed);
    return a ? removalRecordReason(a): '해제 가능한 장비 없음'
}

// 해당 슬롯의 장비를 해제한다. 고정 장비는 예외.
function removeAt(slot) {
    return removeRecord(s.loadout.find(x => x.slots.includes(slot) && !gear[x.id].fixed))
}

let selectedSlot = null, inventoryFilter = 'all';

function slotLabel(k) {
    return slotNames[k] || k
}

let bodyMode = 'body';

function slotFull(k) {
    return groupNames[Object.keys(slotGroups).find(g => slotGroups[g].includes(k))] + ' · ' + slotLabel(k)
}

function compactSlots(slots) {
    return Object.entries(slotGroups).filter(([g, ks]) => slots.some(k => ks.includes(k))).map(([g, ks]) => {
        const chosen = ks.filter(k => slots.includes(k)), names = [];
        for (const k of chosen) {
            const pair = {
                rArm: ['lArm', '양팔'],
                rHand: ['lHand', '양손'],
                rLeg: ['lLeg', '양다리'],
                right: ['left', '양손']
            }[k];
            if (pair && chosen.includes(pair[0])) {
                names.push(pair[1]);
                continue
            }
            if (Object.entries({rArm: 'lArm', rHand: 'lHand', rLeg: 'lLeg', right: 'left'}).some(([a, b]) => b === k && chosen.includes(a))) continue;
            names.push(slotLabel(k))
        }
        return groupNames[g] + ' - ' + names.join('/')
    }).join(' · ')
}

// 장착 후보와 현재 장비의 성능을 비교하는 계산.
function previewStats(records) {
    let attack = 0, def = 0, speed = 1, crit = 0, taken = 1;
    for (const {id} of records) {
        const g = gear[id], m = g.passive?.mods || {};
        attack += m.attack || 0;
        def += g.def || 0;
        speed *= m.speed ?? 1;
        crit += m.crit || 0;
        taken *= m.damageTaken ?? 1
    }
    const attributes = totalStats(records), effects = statEffects(records);
    attack += effects.attack;
    speed *= effects.speed;
    if (chainGuard(records)) {
        def += chainProfile().def;
        taken *= 1 - chainProfile().reduce;
    }
    const weapons = records.filter(x => gear[x.id].slot === 'weapon' && !x.slots.includes('special'));
    return {
        ...attributes,
        hp: effects.hp,
        sp: effects.sp,
        attack,
        attackMultiplier: effects.attackMultiplier,
        def,
        speed,
        crit,
        taken,
        weapons: weapons.map(x => `${gear[x.id].name}: ${((gear[x.id].atk+attack)*effects.attackMultiplier*weaponHandling(gear[x.id],attributes)).toFixed(1)} 공격력 / ${((rates[x.id]||1)*speed*weaponHandling(gear[x.id],attributes)).toFixed(2)}회/초`).join(' · ')
            || '맨손'
    }
}

// 장비 교체 전후 변화 목록 생성.
function comparison(id, p) {
    const hits = conflicts(p, id), before = previewStats(s.loadout), after = previewStats([...s.loadout.filter(x => !hits.includes(x)), {id, slots: p}]);
    const rows = [];
    for (const[k, label, mul] of [
        ...Object.entries(statNames).map(([k, v]) => [k, v, 1]),
        ['attack', '고정 공격력 보정', 1],
        ['hp', '최대 전투 체력', 1],
        ['sp', '최대 전투 정신력', 1],
        ['attackMultiplier', '장비 공격 배율', 100],
        ['def', '방어력', 1],
        ['speed', '공격 속도 보정', 100],
        ['crit', '치명타 보정', 100],
        ['taken', '받는 피해 배율', 100]
    ]) {
        const d = Math.round((after[k] - before[k]) * mul * 100) / 100;
        if (d) rows.push({
            text: label + ' ' + (d > 0 ? '+': '') + d + (mul === 100 ? '%p': ''),
            good: k === 'taken' ? d < 0: d > 0
        })
    }
    return {hits, rows, after}
}

let equipTip = null;

function hideEquipTip() {
    equipTip?.remove();
    equipTip = null;
    document.querySelectorAll('.linked-hover').forEach(x => x.classList.remove('linked-hover'))
}

function highlightSlots(keys) {
    document.querySelectorAll('[data-eq-slot]').forEach(x => x.classList.toggle('linked-hover', keys.includes(x.dataset.eqSlot)))
}

function showEquipTip(anchor, id, p, compare = false) {
    hideEquipTip();
    highlightSlots(p);
    const g = gear[id];
    const t = equipTip = el('aside', null, document.body, 'equip-tooltip');
    t.setAttribute('role', 'tooltip');
    el('strong', g?.name || slotFull(p[0]), t);
    el('p', compactSlots(p), t, 'muted');
    if (g) {
        placementInfo(g, t);
        renderItemDetails(g, t);
    } else el('p', '빈 슬롯 · 선택하여 장비 확인', t);
    if (compare) {
        const c = comparison(id, p);
        el('p', c.hits.length ? '해제: ' + c.hits.map(x => gear[x.id].name).join(', '): '해제되는 장비 없음', t, 'muted');
        for (const r of c.rows) el('p', r.text, t, r.good ? 'eq-good': 'eq-bad');
        el('p', '교체 후: ' + c.after.weapons, t)
    }
    const r = anchor.getBoundingClientRect();
    t.style.left = Math.max(8, Math.min(r.left, innerWidth - t.offsetWidth - 8)) + 'px';
    t.style.top = Math.max(8, r.bottom + t.offsetHeight + 8 < innerHeight ? r.bottom + 6: r.top - t.offsetHeight - 6) + 'px'
}

function tipBind(b, id, p, compare = false) {
    b.addEventListener('pointerenter', e => {
        if (e.pointerType !== 'touch') showEquipTip(b, id, p, compare)
    });
    b.addEventListener('pointerleave', hideEquipTip);
    b.addEventListener('focus',() => showEquipTip(b, id, p, compare));
    b.addEventListener('blur', hideEquipTip)
}

function selectEquipmentSlot(k) {
    hideEquipTip();
    selectedSlot = k;
    bodyMode = Object.keys(slotGroups).find(g => slotGroups[g].includes(k)) || 'body'
}

function placementText(g) {
    return (g.placements || []).map(p => compactSlots(p)).join(' 또는 ')
}

function placementInfo(g, parent) {
    if (!g.placements) return;
    const box = el('div', null, parent, 'placement-info');
    el('small', '장착 가능 부위', box);
    for (const p of g.placements) {
        const row = el('div', null, box, 'placement-option');
        el('span', compactSlots(p), row, 'placement-chip');
        if (g.bodyType === 'treatment') el('small', '부위당 ' + (g.points || 3) + '점', row);
        if (p.length > 1) el('small', '동시 점유 ' + p.length + '부위', row)
    }
}

// 신체 선택용 SVG와 클릭 가능 부위 매핑.
function bodyFigure(parent) {
    const tabs = el('div', null, parent, 'eq-mode');
    for (const[g, label] of [['body', '의체'], ['clothes', '의복'], ['weapon', '무기']]) {
        const b = btn(label,() => {
            bodyMode = g;
            selectedSlot = null
        }, false, tabs);
        if (bodyMode === g) b.classList.add('current')
    }
    const fig = el('div', null, parent, 'eq-figure');
    fig.innerHTML = `<svg viewBox="0 0 120 245" aria-label="신체 부위 선택"><g class="eq-silhouette"><rect data-part="head" x="43" y="9" width="34" height="38" rx="10"/><path data-part="eyes" d="M46 23 Q60 20 74 23 V31 Q60 34 46 31Z"/><path data-part="torso" d="M40 53H80L86 119H34Z"/><path data-part="rArm" d="M37 53L20 60L10 123L25 126L44 69Z"/><path data-part="lArm" d="M83 53L100 60L110 123L95 126L76 69Z"/><rect data-part="rHand" x="10" y="129" width="15" height="19" rx="3"/><rect data-part="lHand" x="95" y="129" width="15" height="19" rx="3"/><path data-part="rLeg" d="M35 124H58L54 224H29Z"/><path data-part="lLeg" d="M62 124H85L91 224H66Z"/></g></svg>`;
    const mapping = bodyMode === 'clothes' ? {
        head: 'hat',
        eyes: 'hat',
        torso: 'top',
        rArm: 'top',
        lArm: 'top',
        rLeg: 'bottom',
        lLeg: 'bottom'
    }: bodyMode === 'weapon' ? {rHand: 'right', lHand: 'left', torso: 'special'}: Object.fromEntries(slotGroups.body.map(k => [k, k]));
    for (const shape of fig.querySelectorAll('[data-part]')) {
        const k = mapping[shape.dataset.part];
        if (!k) {
            shape.style.pointerEvents = 'none';
            continue;
        }
        const item = s.loadout.find(a => a.slots.includes(k));
        shape.classList.add('eq-region');
        if (selectedSlot === k) shape.classList.add('current');
        shape.dataset.eqSlot = k;
        shape.setAttribute('role', 'button');
        shape.setAttribute('tabindex', '0');
        shape.setAttribute('aria-label', slotFull(k));
        const activate = () => {
            selectEquipmentSlot(k);
            render()
        };
        shape.addEventListener('click', activate);
        shape.addEventListener('keydown', e => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                activate()
            }
        });
        tipBind(shape, item?.id, item?.slots || [k]);
        bindSlotDrag(shape, k, item)
    }
    el('small', '정면 기준 · 캐릭터의 오른쪽은 화면 왼쪽', parent, 'muted')
}

// 장비 화면 전체 구성.
function equipmentPage() {
    hideEquipTip();
    normalizeEquipment();
    el('h2', '장비 / EQUIPMENT');
    equipmentControlHint(screen, 'top');
    const m = mods(), ws = weaponIds();
    el('p', `방어력 ${defense()} · 공격력 보정 +${Math.round(m.attackMultiplier*100)}% · 공격 속도 보정 ×${m.speed.toFixed(2)}`);
    el('p', previewStats(s.loadout).weapons, screen, 'muted');
    const layout = el('div', null, screen, 'body-layout');
    const left = el('div', null, layout, 'slot-column');
    const center = el('div', null, layout, 'body-preview');
    bodyFigure(center);
    const right = el('div', null, layout, 'slot-column');
    for (const[group, slots] of Object.entries(slotGroups)) {
        const parent = group === 'body' ? left: right;
        el('h3', groupNames[group], parent);
        for (const k of slots) {
            const records = s.loadout.filter(x => x.slots.includes(k)), x = records.find(x => !gear[x.id].fixed) || records[0];
            const b = btn(
                slotLabel(k) + ' · ' + (group === 'body' ? bodyUsed(k) + '/' + bodyCapacity(k): x ? gear[x.id].name + (x.slots.length > 1 ? ' ↔': ''): '빈 슬롯'),
                () => selectEquipmentSlot(k),
                false,
                parent
            );
            b.className = 'body-slot ' + (x ? 'occupied ': '') + (selectedSlot === k ? 'current': '');
            b.dataset.eqSlot = k;
            tipBind(b, x?.id, x?.slots || [k]);
            bindSlotDrag(b, k, x);
            if (group === 'body') {
                const bar = el('div', null, b, 'treatment-meter');
                for (let i = 0; i < bodyCapacity(k); i++) el('i', null, bar, i < bodyUsed(k) ? 'used': '');
                el('small', records.map(a => gear[a.id].name).join(' · ') || '빈 슬롯', b, 'treatment-names')
            }
        }
    }
    equipmentCandidateGrid()
}

// 장비 화면 내 소지품 목록.
function equipmentInventory() {
    normalizeEquipment();
    el('h2', '소지품 / INVENTORY');
    const filters = el('div', null, screen, 'inventory-filters');
    for (const[k, t] of [['all', '전체'], ['gear', '장비'], ['consumable', '소모품'], ['other', '기타']]) btn(t,() => inventoryFilter = k, false, filters);
    for (const[id, g] of Object.entries(gear)) {
        if (!count(id) && !(id === 'egoCore' && s.flags.ego)) continue;
        const type = g.placements ? 'gear': ['med', 'tea'].includes(id) ? 'consumable': 'other';
        if (inventoryFilter !== 'all' && inventoryFilter !== type) continue;
        const box = el('div', null, screen, 'item-card');
        const n = equipped().filter(x => x === id).length;
        el('strong', g.name + ' × ' + (id === 'egoCore' ? 1: count(id)) + (n ? ' · 장착 ' + n: ''), box);
        renderItemDetails(g, box);
        if (g.placements) {
            placementInfo(g, box);
            btn('장비창에서 관리',() => {
                selectEquipmentSlot(g.placements[0][0]);
                page = 'equipment'
            }, false, box)
        } else if (type === 'consumable') btn('사용',() => {
            add(id, -1);
            effect(id === 'med' ? {hp: 30}: {sp: 25})
        }, !safe() || (id === 'med' ? s.hp: s.sp) >= maxResource(id === 'med' ? 'hp': 'sp'), box)
    }
}

function equipmentControlHint(parent, section) {
    const touch = window.matchMedia('(hover: none), (pointer: coarse)').matches;
    const messages = section === 'top' ? (touch ? '인체 모형 또는 슬롯을 터치하세요. 장비를 터치하면 상세 정보를 확인할 수 있습니다.': '인체 모형 또는 슬롯을 클릭하세요. 장비에 마우스를 올리면 상세 정보가 표시됩니다.'):(touch ? '장비를 길게 눌러 메뉴에서 장착 또는 해제를 선택하세요. 짧게 터치한 뒤 상세 정보의 장착 버튼을 이용할 수도 있습니다.': '장비를 위 슬롯으로 드래그하여 장착하고, 장착 장비를 아래 격자로 끌어 해제하세요. 우클릭 메뉴 또는 상세 정보 버튼으로도 장착·해제할 수 있습니다.');
    el('p', messages, parent, 'muted');
}
