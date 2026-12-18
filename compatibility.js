// ============================================================
// compatibility.js — 의체·무기 호환 규칙
// 일반 신체/시술/의체 구분, bodyTags와 compat 검사. 의체 전용 무기 조건의 예제가 있다.
// 제작용 안내: CREATOR_GUIDE.md 참고
// ============================================================

// Independent body modifications and weapon compatibility.
// 신체 상태 ID: natural(일반), treatment(시술), prosthetic(의체).
const bodyTypes = {natural: '일반 신체', treatment: '강화 시술', prosthetic: '의체'};
for (const id of ['implant', 'reflex']) gear[id].bodyType = 'treatment';
for (const id of ['arm', 'legs', 'fullBody', 'lens']) gear[id].bodyType = 'prosthetic';
gear.arm.bodyTags = ['power'];
gear.fullBody.bodyTags = ['power'];
Object.assign(
    gear,
    {
        syncBlade: {
            name: '의체 연동형 진동검',
            price: 19000,
            slot: 'weapon',
            atk: 15,
            type: '참격',
            kw: '진동',
            placements: [['right'], ['left']],
            compat: [{part: 'Arm', types: ['prosthetic']}]
        },
        neuralKnife: {
            name: '신경 접속형 단검',
            price: 14000,
            slot: 'weapon',
            atk: 8,
            type: '관통',
            kw: '파열',
            placements: [['right'], ['left']],
            compat: [{part: 'Hand', types: ['prosthetic']}]
        },
        impactCannon: {
            name: '대형 충격포',
            price: 34000,
            slot: 'weapon',
            atk: 36,
            type: '타격',
            kw: '진동',
            placements: [['right', 'left']],
            requirements: {str: 7},
            handling: 12,
            compat: [{part: 'Arm', types: ['prosthetic']}]
        },
        powerBlade: {
            name: '고출력 전격검',
            price: 25000,
            slot: 'weapon',
            atk: 18,
            type: '참격',
            kw: '충전',
            placements: [['right'], ['left']],
            compat: [{part: 'Arm', types: ['prosthetic'], tag: 'power'}]
        },
        bioBlade: {
            name: '생체 감응형 검',
            price: 16000,
            slot: 'weapon',
            atk: 13,
            type: '참격',
            kw: '출혈',
            placements: [['right'], ['left']],
            compat: [{part: 'Hand', types: ['natural', 'treatment']}]
        }
    }
);

// 특정 신체 부위에 장착한 장비로 신체 유형과 태그를 알아낸다.
function bodyState(k, records) {
    const matches = records.filter(x => x.slots.includes(k));
    const g = gear[(matches.find(x => gear[x.id].bodyType === 'prosthetic') || matches[0])?.id];
    return {type: g?.bodyType || 'natural', tags: g?.bodyTags || []};
}

// 무기의 호환 조건을 화면에 표시.
function compatibilityDetails(g) {
    return [
        ...(g.bodyType ? ['신체 유형: ' + bodyTypes[g.bodyType]]: []),
        ...(g.bodyTags || []).map(t => '지원 기능: ' + (t === 'power' ? '동력 공급': t)),
        ...(g.compat || []).map(r => '호환 조건: 사용측 ' + (r.part === 'Arm' ? '팔': '손') + ' · ' + r.types.map(t => bodyTypes[t]).join(' 또는 ') + (r.tag ? ' · 동력 공급 필요': ''))
    ];
}

// compat의 part(Arm/Hand), types, tag를 실제 해당 사용측 신체와 비교.
function compatibilityReason(record, records) {
    const g = gear[record.id];
    for (const r of g?.compat || []) for (const hand of record.slots.filter(k => k === 'right' || k === 'left')) {
        const k = (hand === 'right' ? 'r': 'l') + r.part, b = bodyState(k, records);
        if (!r.types.includes(b.type) || (r.tag && !b.tags.includes(r.tag))) return g.name + ' — ' + slotLabel(k) + ' ' + r.types.map(t => bodyTypes[t]).join(' 또는 ') + (r.tag ? ' 및 동력 공급': '') + ' 필요 (현재 ' + bodyTypes[b.type] + ')';
    }
    return '';
}

// 현재 장착 구성의 호환성 오류 전체를 반환.
function incompatible(records) {
    return records.map(x => compatibilityReason(x, records)).filter(Boolean);
}

gear.implant.points = 3;
gear.reflex.points = 3;
