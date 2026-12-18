// ============================================================
// shops.js — 공방거리와 판매 목록
// 공방 ID와 이름, 네 가지 분류, 상품 리스트, 구매 상세 UI. 새 일반 공방·상품은 custom-items.js 예제를 사용한다.
// 제작용 안내: CREATOR_GUIDE.md 참고
// ============================================================

// Workshop inventories are independent of the encounter engine.
// 공방 ID: {name, type, desc, items}. items에는 gear에 등록된 아이템 ID만 넣는다.
const workshops = {
    alleySteel: {
        name: '흑철 공방',
        type: '무기',
        desc: '출혈과 진동을 중심으로 한 실전 무기.',
        items: ['blade', 'hammer', 'bioBlade', 'syncBlade', 'neuralKnife']
    },
    alleyBody: {
        name: '이음새 공방',
        type: '의체',
        desc: '수리와 교체가 쉬운 전투용 의체.',
        items: ['arm', 'legs']
    },
    alleyClinic: {
        name: '골목 신경 시술소',
        type: '강화 시술',
        desc: '근력 강화와 응급 처치.',
        items: ['implant', 'med', 'tea']
    },
    alleyCloth: {
        name: '회색 실 공방',
        type: '의복',
        desc: '일상 작업과 골목 전투를 위한 보호 장비.',
        items: ['pants', 'helmet', 'armor']
    },
    nestHeat: {
        name: '백열 공방',
        type: '무기',
        desc: '열과 전력을 이용하는 정밀 무기.',
        items: ['fire', 'shock', 'powerBlade', 'impactCannon']
    },
    nestPrecision: {
        name: '유리침 공방',
        type: '무기',
        desc: '정밀 관통 및 정신 교란 장비.',
        items: ['rapier', 'mind']
    },
    nestBody: {
        name: '은맥 공방',
        type: '의체',
        desc: '고급 전신 의체와 정밀 감각 장치.',
        items: ['fullBody', 'lens']
    },
    nestClinic: {
        name: '청명 시술소',
        type: '강화 시술',
        desc: '반사 신경과 감각 강화, 의료 물품.',
        items: ['reflex', 'nestSense', 'med', 'tea']
    },
    nestCloth: {
        name: '금사 공방',
        type: '의복',
        desc: '고급 방호복과 보호 장치.',
        items: ['fullArmor', 'nestCoat']
    }
};
Object.assign(
    gear,
    {
        nestSense: {
            name: '감각 처리 강화 시술',
            price: 26000,
            slot: 'implant',
            bodyType: 'treatment',
            placements: [['eyes']],
            stats: {agi: 2, int: 1}
        },
        nestCoat: {
            name: '금사 경량 방호 코트',
            price: 32000,
            slot: 'armor',
            placements: [['top']],
            def: 8,
            stats: {agi: 1},
            passive: passive('경량 직조', '받는 피해 5% 감소', {damageTaken: .95})
        }
    }
);

// 공방의 네 가지 분류. type 값은 이 배열의 이름과 일치해야 한다.
const marketTypes = ['무기', '의체', '강화 시술', '의복'];
Object.assign(
    workshops,
    {
        edge: {
            name: '절선 공방',
            type: '무기',
            desc: '날붙이와 장병기 전문.',
            items: ['marketAxe', 'marketSpear', 'marketSabre']
        },
        impact: {
            name: '중추 공방',
            type: '무기',
            desc: '충격과 중량을 활용하는 무기.',
            items: ['marketMace', 'marketMaul', 'marketNeedle']
        },
        frame: {
            name: '철골 공방',
            type: '의체',
            desc: '몸통과 손, 다리의 모듈형 의체.',
            items: ['marketTorso', 'marketHand', 'marketLeg']
        },
        optic: {
            name: '초점 공방',
            type: '의체',
            desc: '감각과 신호 처리 의체.',
            items: ['marketEye', 'marketHead']
        },
        muscle: {
            name: '맥동 시술소',
            type: '강화 시술',
            desc: '신체의 지구력과 구동력 강화.',
            items: ['marketMuscle', 'marketSkin', 'marketTendon']
        },
        nerve: {
            name: '정류 시술소',
            type: '강화 시술',
            desc: '감각과 신경 전달 강화.',
            items: ['marketNerve', 'marketFocus']
        },
        textile: {
            name: '겹실 공방',
            type: '의복',
            desc: '부위별 방호 의복.',
            items: ['marketVest', 'marketPants', 'marketMask']
        },
        guard: {
            name: '철직 공방',
            type: '의복',
            desc: '중장 방호 장비.',
            items: ['marketHeavy', 'marketGreaves', 'marketHelm']
        }
    }
);
// 일반 공방 무기 초당 공격 횟수. battle.js의 rates 생성 시 복사한다.
const marketWeaponRates = {
    marketAxe: .8,
    marketSpear: .85,
    marketSabre: 1.5,
    marketMace: 1.05,
    marketMaul: .55,
    marketNeedle: 1.65
};
// 무기 행 형식: ID, 표시 이름, 공격력, 가격, 공격 유형, 키워드, 양손 여부, 설명.
// 각 행은 gear의 무기 객체로 변환된다. 공속은 위의 marketWeaponRates 참조.
for (const[id, name, atk, price, type, kw, two, description] of [
    ['marketAxe', '절선 도끼', 22, 28000, '참격', '출혈', false, '무게를 날 쪽에 집중한 짧은 도끼.'],
    ['marketSpear', '절선 장창', 38, 90000, '관통', '파열', true, '긴 자루로 거리를 확보하는 장병기.'],
    ['marketSabre', '절선 곡도', 17, 65000, '참격', '출혈', false, '연속적인 베기에 맞춘 가벼운 곡도.'],
    ['marketMace', '중추 철퇴', 18, 32000, '타격', '진동', false, '짧은 자루와 단단한 타격부를 갖춘 철퇴.'],
    ['marketMaul', '중추 대형 해머', 100, 250000, '타격', '진동', true, '중량을 이용해 방호 장비를 무너뜨리는 해머.'],
    ['marketNeedle', '중추 충격침', 30, 250000, '관통', '파열', true, '정밀한 직선 공격에 특화된 장병기.']
]) gear[id] = {
    name,
    atk,
    price,
    type,
    kw,
    slot: 'weapon',
    placements: two ? [['right', 'left']]: [['right'], ['left']],
    description
};
// 의체 행 형식: ID, 이름, 가격, 장착 가능한 부위 조합, 전투 보정, 지원 태그.
for (const[id, name, price, placements, combat, bodyTags] of [
    ['marketTorso', '철골 몸통 의체', 48000, [['torso']], {hp: 160}, []],
    ['marketHand', '철골 구동 의수', 22000, [['rHand'], ['lHand']], {attackMultiplier: .07}, []],
    ['marketLeg', '철골 기동 의족', 26000, [['rLeg'], ['lLeg']], {speed: .08, hp: 35}, []],
    ['marketEye', '초점 분석 안구', 38000, [['eyes']], {cd: .08}, []],
    ['marketHead', '초점 신호 처리 의체', 52000, [['head']], {sp: 80, cd: .08}, []]
]) gear[id] = {
    name,
    price,
    placements,
    combat,
    bodyTags,
    bodyType: 'prosthetic',
    description: '해당 신체 부위를 대체하는 전문 공방의 의체.'
};
// 시술 행 형식: ID, 이름, 가격, 부위, 전투 보정, 시술 용량.
for (const[id, name, price, placements, combat, points] of [
    ['marketMuscle', '맥동 근섬유 강화', 30000, [['rArm'], ['lArm']], {attackMultiplier: .08}, 3],
    ['marketSkin', '맥동 피하 방호 시술', 36000, [['torso']], {hp: 100}, 3],
    ['marketTendon', '맥동 건 강화 시술', 24000, [['rLeg'], ['lLeg']], {speed: .07}, 3],
    ['marketNerve', '정류 신경 전달 시술', 42000, [['head']], {cd: .08}, 3],
    ['marketFocus', '정류 시각 집중 시술', 28000, [['eyes']], {sp: 35}, 1]
]) gear[id] = {
    name,
    price,
    placements,
    combat,
    points,
    bodyType: 'treatment',
    slot: 'implant',
    description: '기존 신체를 유지하며 기능을 강화하는 시술.'
};
// 의복 행 형식: ID, 이름, 가격, 부위, 방어력, 전투 HP 증가량.
for (const[id, name, price, placements, def, hp] of [
    ['marketVest', '겹실 방호 조끼', 24000, [['top']], 10, 120],
    ['marketPants', '겹실 강화 바지', 18000, [['bottom']], 7, 80],
    ['marketMask', '겹실 보호 가면', 16000, [['hat']], 6, 60],
    ['marketHeavy', '철직 중장 코트', 90000, [['top']], 22, 300],
    ['marketGreaves', '철직 방호 하의', 65000, [['bottom']], 15, 200],
    ['marketHelm', '철직 방호 투구', 55000, [['hat']], 12, 150]
]) gear[id] = {
    name,
    price,
    placements,
    def,
    combat: {hp},
    slot: 'armor',
    description: '충격을 분산하는 공방제 방호 의복.'
};
workshops.alleyBody.items.push('charm');
// special protective device is sold separately from clothing
workshops.alleyBody.items = workshops.alleyBody.items.filter(id => id !== 'charm');
workshops.nestCloth.items.push('charm');

// 위치에 해당하는 공방거리 장면 ID를 생성한다. 상품 목록은 두 위치에서 공유한다.
function marketId(area) {
    return 'market_' + area;
}

// 두 지역 모두 같은 공방거리 목록을 사용한다. 입장 장면만 지역별로 따로 등록.
for (const area of ['backstreet', 'nest']) root({
    id: marketId(area),
    title: '공방 거리',
    gate: {area},
    weight: 5,
    activity: 10,
    story: '금속을 두드리는 소리와 기계의 진동이 거리 곳곳에서 들려온다. 서로 다른 기술을 내세운 공방의 간판이 늘어서 있다.',
    choices: []
});
// 각 장비 분류에서 들어갈 장면과 공방 개별 장면을 자동 등록.
for (const[i, type] of marketTypes.entries()) put({
    id: 'market_type_' + i,
    title: type + ' 공방 거리',
    story: '전문 공방을 살펴본다.',
    choices: []
});
for (const[k, w] of Object.entries(workshops)) put({id: 'workshop_shop_' + k, title: w.name, story: w.desc, choices: []});

// 일반 장비의 중복 구매 한도. med/tea는 예외, 여러 개별 장착 선택지가 있는 경우 최대 2개.
function marketLimit(id, g, n) {
    return !['med', 'tea'].includes(id) && n >= (g.placements?.length > 1 ? 2: 1);
}

// 목록에 간단히 표시하는 무기/신체/의복 성능.
function marketSummary(id, g) {
    if (g.slot === 'weapon') return `${g.type||'무기'} · 공격력 ${g.atk} · ${rates[id]||1}회/초`;
    if (g.bodyType) return `${bodyTypes[g.bodyType]} · ${g.placements.map(p=>p.map(slotLabel).join('/')).join(' 또는 ')}`;
    if (g.def) return `방어력 ${g.def} · ${g.placements[0].map(slotLabel).join('/')}`;
    return id === 'med' ? '체력 회복': id === 'tea' ? '정신력 회복': '보호 장비';
}

// 상품 목록과 클릭 후 상세·구매 UI. 가격은 gear.price를 참조한다.
function marketCatalogue(parent, items, ctx) {
    for (const id of items) {
        const g = gear[id];
        if (!g) continue;
        const price = Math.round(g.price), card = el('div', null, parent, 'item-card market-product');
        const head = el('button', null, card, 'market-product-head');
        el('strong', g.name, head);
        el('small', marketSummary(id, g), head);
        el('span', price.toLocaleString() + ' 안', head, 'market-price');
        const open = ctx.selected() === id;
        head.setAttribute('aria-expanded', String(open));
        head.onclick = () => ctx.select(open ? null: id);
        if (!open) continue;
        const detail = el('div', null, card, 'market-product-detail');
        placementInfo(g, detail);
        renderItemDetails(g, detail, true);
        el('small', '보유 ' + ctx.count(id) + '개', detail);
        const reason = ctx.money() < price ? '잔액 부족': marketLimit(id, g, ctx.count(id)) ? '보유 한도 도달': '';
        const buy = el('button', '구매 · ' + price.toLocaleString() + ' 안', detail);
        buy.disabled = !!reason;
        buy.onclick = () => ctx.buy(id, price);
        if (reason) el('small', reason, detail, 'action-reason');
    }
}

// 분류 선택 → 전문 공방 → 상품으로 이동하는 공통 화면.
function marketNavigation(parent, id, ctx) {
    const entry = Object.entries(workshops).find(([k]) => id === 'workshop_shop_' + k), typeIndex = marketTypes.findIndex((_, i) => id === 'market_type_' + i);
    const go = (label, next) => {
        const b = el('button', label, parent);
        b.onclick = () => ctx.go(next);
    };
    if (entry) {
        const[k, w] = entry;
        go('← ' + w.type + ' 공방 목록', 'market_type_' + marketTypes.indexOf(w.type));
        el('p', w.desc, parent, 'muted');
        marketCatalogue(parent, w.items, ctx);
        return;
    }
    if (typeIndex >= 0) {
        go('← 장비 분류', 'market');
        for (const[k, w] of Object.entries(workshops).filter(([, w]) => w.type === marketTypes[typeIndex])) {
            const card = el('div', null, parent, 'item-card');
            el('strong', w.name, card);
            el('p', w.desc + ' · 상품 ' + w.items.length + '종', card, 'muted');
            const b = el('button', '공방에 들어간다', card);
            b.onclick = () => ctx.go('workshop_shop_' + k);
        }
        return;
    }
    for (const[i, type] of marketTypes.entries()) go(type + ' 공방 살펴보기', 'market_type_' + i);
    if (ctx.extra) ctx.extra(parent);
}

// 실제 장면 전환·잔액·보유량·구매·저장을 처리한다.
function marketScreen() {
    const id = s.event;
    if (s.phase !== 'event'
        || (!['market_nest', 'market_backstreet'].includes(id) && !/^market_type_[0-3]$/.test(id) && !Object.keys(workshops).some(k => id === 'workshop_shop_' + k))) return false;
    const box = choices();
    marketNavigation(
        box,
        id,
        {
            selected:() => s.marketSelected,
            select: v => {
                s.marketSelected = v;
                save();
                render()
            },
            count,
            money:() => s.money,
            go: v => {
                s.event = v === 'market' ? marketId(s.zones.area): v;
                s.marketSelected = null;
                save();
                render()
            },
            buy:(item, price) => {
                const w = Object.entries(workshops).find(([k]) => s.event === 'workshop_shop_' + k)?.[1];
                if (s.phase !== 'event' || !w?.items.includes(item) || s.money < price || marketLimit(item, gear[item], count(item))) return;
                s.money -= price;
                add(item);
                record(w.name + ' · ' + gear[item].name + ' 구매');
                save();
                render()
            },
            extra: parent => {
                actionButton('숙소에서 휴식 · 3,000 안',() => {
                    effect({money: -3000, hp: 45, sp: 35});
                    line('숙소에서 잠시 쉬었다.')
                }, s.money < 3000 ? '숙박비 부족': '', parent);
                btn('상점가를 떠난다',() => {
                    delete s.marketSelected;
                    line('공방 거리를 벗어났다.');
                    finish()
                }, false, parent)
            }
        }
    );
    return true;
}

// 실제 저장에 영향을 주지 않는 가상 공방 미리보기.
function previewWorkshopMarket() {
    const d = el('dialog', null, document.body, 'debug-dialog');
    el('h2', '공방거리 미리보기', d);
    let id = 'market', selected = null, money = 1000000, items = {};
    const close = el('button', '닫기', d);
    close.onclick = () => d.close();
    const body = el('div', null, d);
    function draw() {
        body.replaceChildren();
        el('h3', event(id)?.title || '공방 거리', body);
        el('p', '테스트 잔액 ' + money.toLocaleString() + ' 안', body);
        marketNavigation(
            body,
            id,
            {
                selected:() => selected,
                select: v => {
                    selected = v;
                    draw()
                },
                count: k => items[k] || 0,
                money:() => money,
                go: v => {
                    id = v;
                    selected = null;
                    draw()
                },
                buy:(k, p) => {
                    if (money < p || marketLimit(k, gear[k], items[k] || 0)) return;
                    money -= p;
                    items[k] = (items[k] || 0) + 1;
                    draw()
                }
            }
        )
    }
    draw();
    d.addEventListener('close',() => d.remove(), {once: true});
    d.showModal();
}
