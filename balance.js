// ============================================================
// balance.js — 전투 최종 밸런스 및 장비 설명
// 기존 장비와 적의 실제 수치 재설정(syncBalance), 상위 장비, 장비 소개 문구. 기존 기본 수치 수정 시 반드시 확인.
// 제작용 안내: CREATOR_GUIDE.md 참고
// ============================================================

// v1.40.5: equipment-based combat budget, nominal neutral TTK 15 seconds.
// 직위 단계별 목표 전투 체력 참고값.
const balanceHP = [300, 450, 750, 1000, 2000];

// 기본 전투 공격 배율과 패시브 공격력 증가 합산.
function attackBonus(b) {
    return skillMod(b,b.p,'attack',b.attributes.attackMultiplier + (b.mods.attackMultiplier || 0))*liuEmotionFactor(b)*(b.liuGroup?.allyBroken ? .8 : 1);
}

// 해당 무기의 전투 중 지령 누적 공격 배율.
function directiveMultiplier(b, id) {
    return 1 + (b.directiveBoost?.[id] || 0);
}

function revengeBalance(t) {
    const hp = t.balanceVersion ? t.hp:([0, 150, 300, 450, 750, 2000][t.risk] || 300);
    return {hp, atk: Math.round(hp / 15 / (t.rate || 1))};
}

// 중요: 렌더링과 전투 시작에서 기존 아이템/적의 최종 수치를 다시 적용한다. 기존 무기 atk, 방어구 HP/def 수정은 이 함수도 확인한다. 신규 고유 ID는 이 목록에 없다.
function syncBalance() {
    const r = s.life.social.rank || 0, n = directiveSuccesses();
    const weapons = {
        unarmed: 6,
        knife: 5,
        blade: 12,
        hammer: 32,
        fire: 10,
        shock: 10,
        rapier: 7,
        mind: 14,
        syncBlade: 18,
        neuralKnife: 10,
        impactCannon: 85,
        powerBlade: 22,
        bioBlade: 16
    };
    for (const[id, atk] of Object.entries(weapons)) gear[id].atk = atk;
    const hp = {
        coat: 20,
        pants: 30,
        helmet: 40,
        armor: 160,
        fullArmor: 400,
        nestCoat: 260,
        fullBody: 350,
        arm: 50,
        legs: 60,
        implant: 20
    };
    for (const[id, v] of Object.entries(hp)) gear[id].combat = {...gear[id].combat, hp: v};
    for (const[id, v] of Object.entries({coat: 2, pants: 3, helmet: 5, armor: 12, fullArmor: 30, nestCoat: 20})) gear[id].def = v;
    // Issued uniforms supply the rank's reference HP, not rank itself.
    for (const[id, target] of Object.entries({
        thumbUniform: [300, 750, 2000][r] || 300,
        indexUniform: [300, 1000, 2000][r] || 300,
        ringSuit: [300, 750, 2000][r] || 300
    })) {
        gear[id].combat = {...gear[id].combat, hp: target - 100};
        gear[id].def = Math.round(target / 30);
    }
    gear.indexUniform.combat.hp += Math.round(gear.indexUniform.combat.hp * .15 * Math.min(1, n / ([60, 160, 160][r] || 60)));
    gear.indexUniform.modeDescription = '지령 수행 ' + n + '회 · 최대 전투 체력 추가 성장 15%';
    for (const[id, p] of Object.entries(issueProfiles)) {
        const g = gear[id];
        if (id.startsWith('thumb')) {
            const target = [20, 50, 133.3][r] || 20;
            const shot = Math.round(target * .25 * p[3]);
            g.atk = Math.round(target * .75 / p[2]);
            g.skill = makeThumbSkill(id,p[3],shot);
        }
        else {
            const target = [20, 66.7, 133.3][r] || 20;
            const progress = Math.min(1, n / ([60, 160, 160][r] || 60));
            g.atk = Math.round(target * (.55 + .18 * progress) / p[2]);
            g.modeDescription = '지령 수행 ' + n + '회 · 성장 반영 ' + Math.round(progress * 100) + '%';
        }
    }
    // Middle budget is defined in revenge.js, shared by UI and combat.
    syncMiddleBalance();
    syncZweiIssue();
    syncShiIssue();
    syncCinqIssue();
    syncLiuIssue();
    normalizeEquipment();
    normalizeBattleKeywords(s.battle);
    for (const id of oracleIds) gear[id].atk = Math.round((id === 'chrysolyre' ? 80: 90) * (.8 + .2 * Math.min(1, n / 160)));
    // 2000 HP / 15 s; 1.2 attacks/s, mean directive 1.25, card multiplier ~1.05, reserve 10 DPS.
    gear.thyrsus.atk = Math.round(78 * (.8 + .2 * Math.min(1, n / 160)));
    for (const[id, p] of Object.entries(starProfiles)) {
        const g = gear[id];
        g.atk = Math.round(65 / p[4]);
        if (g.skill) {
            const damage = Math.round(20 * p[7]);
            g.skill = makeStarSkill(id,damage);
        }
    }
    // Ring special equipment adds no weapon attack; rank-issued weapon is separate.
    const rg = gear.ringWeapon;
    rg.atk = Math.round(([20, 50, 133.3][r] || 20) * .82);
    if (s.life.social.member === 'ring') s.items.ringWeapon = 1;
    else if (!s.battle) {
        delete s.items.ringWeapon;
        s.loadout = s.loadout.filter(x => x.id !== 'ringWeapon');
    }
    rg.type = ({point: '관통', beast: '타격', body: '참격'})[ringState().school] || '참격';
    const fixed = {
        thug: 100,
        guard: 150,
        agent: 220,
        echo: 300,
        iron: 180,
        flame: 180,
        shi: 180,
        directiveCyborg: 200,
        directiveExecutor: 1000,
        index_blockade: 250,
        index_blade: 300,
        index_guard: 400,
        index_executor: 650,
        index_proxy: 850,
        indexFirstTarget: 500,
        thumbTraitor: 750,
        thumbRebel: 650,
        thumbGuard: 500,
        starMission: 1000
    };
    for (let i = 0; i < 6; i++) for (const type of ['fixerEnemy','fixerDuelEnemy','fixerAssassinationEnemy','fixerRuinEnemy','liuEnemy'])
        fixed[type + i] = [80, 150, 300, 600, 1200, 2500][i];
    for (const id of Object.keys(starProfiles)) fixed['bearer_' + id] = 1200;
    for (const[id, h] of Object.entries(fixed)) {
        const e = enemies[id];
        if (e) {
            e.hp = h;
            e.atk = Math.max(1, Math.round(h / 15 / (enemyRates[id] || 1)));
        }
    }
}

gear.ringWeapon = {
    name: '약지의 작업 도구',
    slot: 'weapon',
    atk: 14,
    type: '참격',
    price: 0,
    factionIssue: true,
    placements: [['right', 'left']]
};
// High-grade commercial equipment for fixers and non-faction builds.
for (const[i, h, dps, price] of [[1, 500, 33.3, 90000], [2, 1000, 66.7, 250000], [3, 2500, 166.7, 800000]]) {
    const w = 'gradeWeapon' + i, a = 'gradeArmor' + i;
    gear[w] = {
        name: ['', '정예 공방 장검', '상급 공방 장검', '최상급 공방 장검'][i],
        slot: 'weapon',
        type: '참격',
        atk: Math.round(dps * .85),
        price,
        placements: [['right', 'left']]
    };
    gear[a] = {
        name: ['', '정예 전투복', '상급 전투복', '최상급 전투복'][i],
        slot: 'armor',
        def: Math.round(h / 40),
        price,
        placements: [['top', 'bottom', 'hat']],
        combat: {hp: h - 100}
    };
    workshops.nestPrecision.items.push(w);
    workshops.nestCloth.items.push(a);
}
// Descriptions are narrative only; combat data remains unchanged.
// 기존 아이템 일반 소개 문구. 신규 장비는 description 직접 작성 가능.
const equipmentDescriptions = {
    knife: '날이 무뎌지고 손잡이가 닳은 단검. 뒷골목에서 어렵지 않게 구할 수 있다.',
    blade: '공방에서 제작한 균형 잡힌 장검. 날의 예리함을 유지하기 쉽다.',
    hammer: '충격을 집중시키는 무거운 망치.',
    fire: '칼날에 열을 공급하여 베인 자리에 열상을 남기는 검.',
    shock: '전력을 축적해 충격을 방출하는 곤봉.',
    rapier: '좁은 틈을 찌르기에 적합한 가늘고 긴 검.',
    mind: '상대의 정신을 교란하는 파동을 방출하는 무기.',
    syncBlade: '의체의 구동 신호에 맞춰 진동하는 칼날.',
    neuralKnife: '의수의 신경 접속부와 연동되는 단검.',
    impactCannon: '의체의 힘으로 반동을 감당하는 대형 충격포.',
    powerBlade: '의체의 동력을 공급받아 작동하는 전격검.',
    bioBlade: '생체 신호에 반응하는 칼날. 일반 신체나 강화 시술을 받은 손으로 사용한다.',
    gradeWeapon1: '숙련된 해결사를 위해 제작된 정예 공방의 장검.',
    gradeWeapon2: '고강도 소재와 정밀한 가공을 적용한 상급 장검.',
    gradeWeapon3: '최상급 공방의 기술을 집약한 양손 장검.',
    thumbMusket: '엄지 솔다토에게 지급되는 제식 총검.',
    thumbCarbine: '기동성을 중시한 엄지의 제식 단총.',
    thumbRifle: '정밀한 사격을 위한 엄지의 제식 장총.',
    thumbHeavy: '강력한 화력을 위한 엄지의 중총.',
    indexSword: '지령을 집행하는 수행자에게 지급되는 검.',
    indexRapier: '정밀한 집행을 위한 검지의 세검.',
    indexGreat: '묵직한 일격을 위한 검지의 대검.',
    indexTwin: '빠른 연속 공격에 적합한 검지의 곡검.',
    ringWeapon: '작품의 제작과 재료의 가공에 쓰이는 약지의 도구.',
    grudgeTattoo: '가족의 원한을 몸에 새기는 중지의 강화 시술.',
    loyaltyChain: '공격과 방호에 모두 활용되는 중지의 사슬.'
};
for (const[id, description] of Object.entries(equipmentDescriptions)) if (gear[id] && !gear[id].description) gear[id].description = description;
for (const[id, g] of Object.entries(gear)) if (g.slot === 'weapon' && !g.description) g.description = g.factionIssue ? '소속의 과업을 수행하기 위해 계승되거나 지급되는 무기.': `${g.type||'전투'}에 사용되는 무기.`;

// 소속 전용 장비 이야기(lore), 이름과 별개.
const factionEquipmentLore = {
    "thumbUniform": "적갈색 코트에 새겨진 금빛 휘장은 단순한 장식이 아니다.\n상대에게 어떠한 예우를 갖추어야 하는지, 자신이 어떠한 예우를 받을 수 있는지를 나타내는 증표다.\n옷에 묻은 피는 씻어낼 수 있으나, 예의를 저버린 행위는 그리 쉽게 씻어낼 수 없다.",
    "thumbMusket": "솔다토에게 지급되는 탄환은 그리 많지 않다.\n탄환 한 발의 가치를 모르는 자라면 총검을 다루는 법부터 다시 배워야 할 것이다.\n총구를 겨누기에 앞서, 상대가 그만한 탄환을 소모할 가치가 있는 자인지 헤아려라.",
    "thumbCarbine": "자신의 총을 관리하는 것만으로 충분했던 시절은 지났다.\n휘하 솔다토가 낭비한 탄환도, 잘못 겨눈 총구도 이제는 카포의 책임이다.\n계급이 오르며 얻은 권한만큼이나 책임 또한 무거워진다.",
    "thumbRifle": "상대의 계급에 걸맞은 탄환을 준비하는 것 또한 예의의 일부다.\n높은 자리에 있는 이를 상대하면서 전력을 다하지 않는 것은 오히려 무례에 해당한다.\n그러니 값비싼 탄환을 사용해야 할 순간에는 주저하지 말라.",
    "thumbHeavy": "총성의 크기가 권위의 크기를 나타내는 것은 아니다.\n아무리 강력한 탄환을 지급받았더라도 그 사용에 합당한 이유가 있어야 한다.\n총구에서 떠난 탄환은 돌아오지 않으나, 그에 대한 책임은 반드시 돌아온다.",
    "indexUniform": "처음 하사받은 망토는 그리 길지 않았다.\n지령을 수행하고, 전령에게서 새로운 천을 받아 덧대기를 반복했다.\n어느덧 망토는 처음의 모습을 알아보기 어려울 만큼 길어져 있었다.\n그 길이는 지나온 삶의 흔적일까, 아니면 지령에 내어준 삶의 길이일까.",
    "indexSword": "처음에는 아무런 특징도 없는 검이었다.\n어느 날은 검을 갈라는 지령을 받았고, 어느 날은 낯선 공방을 찾아가라는 지령을 받았다.\n그렇게 지령을 따라 걸어온 끝에 검은 세상에 하나뿐인 모습을 갖추어 갔다.\n자신의 의지로 결정한 것은 아무것도 없었음에도.",
    "indexRapier": "검끝을 조금 옮기라는 지령이 내려왔다.\n그 작은 차이가 한 사람의 목숨을 앗아갔고, 또 다른 사람의 목숨을 구했다.\n대행자는 그 결과에 어떠한 의미도 부여하지 않았다.\n검을 움직여야 할 곳은 언제나 지령이 가리키는 곳이었으므로.",
    "indexGreat": "검을 감싼 사슬은 힘으로 끊어낼 수 있는 것이 아니다.\n아무리 강한 자가 검을 쥐더라도 지령이 허락하지 않는다면 그 힘은 드러나지 않는다.\n대행자는 검의 무게를 견디며 묵묵히 지령을 수행한다.\n때가 되면 사슬은 저절로 풀릴 것이다.",
    "indexTwin": "칼날은 굽어 있으나 지령을 따르는 길에 망설임은 없다.\n수없이 방향을 바꾸는 검의 궤적조차 지령이 이끄는 하나의 과정일 뿐이다.\n검이 그려낸 궤적의 끝에 무엇이 기다리고 있는지는 중요하지 않다.\n그곳에 도달하라는 지령이 있었을 뿐이다.",
    "grudgeTattoo": "가족의 원한을 갚고 돌아온 아우의 몸에 새로운 문신이 새겨졌다.\n그것은 가족을 위해 흘린 땀과 피에 대한 포상이었으며, 앞으로도 가족의 원한을 짊어지겠다는 약속이었다.\n살갗을 벗겨내더라도 지워지지 않는 문신.\n가족이 된다는 것은 그만큼 무거운 일이다.",
    "loyaltyChain": "고리 하나가 끊어지면 남은 고리들이 그 무게를 짊어진다.\n가족 하나가 쓰러지면 남은 가족들이 그 원한을 짊어진다.\n끊어진 고리는 다시 이어 붙일 수 있지만, 떠나간 가족은 돌아오지 않는다.\n그러니 적어도 그 원한만큼은 남김없이 되갚아 주어야 한다.",
    "ringSuit": "작품을 만들기에 앞서 깨끗한 캔버스를 준비한다.\n약지의 예술가들에게는 자신이 입은 옷조차 하나의 캔버스가 될 수 있다.\n창작의 과정에서 튀어 오른 물감과 우연히 남겨진 얼룩.\n그것들 또한 누군가에게는 훌륭한 작품으로 비칠지도 모른다.",
    "ringWeapon": "예술가마다 아름다움을 바라보는 시선이 다르듯, 아름다움을 빚어내는 도구 또한 서로 다르다.\n어떤 이는 수많은 점을 찍고, 어떤 이는 거칠게 색을 펼쳐내며, 또 다른 이는 재료의 형태 자체를 바꾼다.\n다만 그 모든 도구가 지나간 자리에는 쉽게 지워지지 않는 색채가 남는다.",
    "starWisdom": "천 가지 수를 헤아려도 무엇을 위하여 검을 뽑아야 하는지는 알 수 없다.\n지혜는 길을 밝혀줄 수 있으나, 걸어갈 길을 정하는 것은 그 지혜를 지닌 자의 몫이다.\n별을 이어받은 자여, 그대는 무엇을 위하여 그토록 많은 수를 헤아리는가.",
    "starForce": "산을 무너뜨릴 힘이 있다 한들 그 힘을 어디에 써야 할지는 별이 알려주지 않는다.\n누군가는 약한 이를 일으키고, 누군가는 강한 이를 끌어내린다.\n그대가 옳다고 믿는 것을 위하여 그 무거운 검을 들어라.\n그것이 그대의 인(仁)이라면.",
    "starSpeed": "한 줄기 바람이 지나간 자리에 그 흔적을 찾는 이는 없다.\n별의 이름을 감춘 자 또한 그렇게 도시를 거닐었다.\n허나 아무리 빠른 발걸음으로도 자신이 품은 신념으로부터 달아날 수는 없는 법이다.",
    "starFlame": "불은 태워 없애기도 하며, 어둠을 밝히기도 한다.\n같은 불꽃이라 한들 그것을 품은 자에 따라 그 의미는 달라진다.\n선대의 불씨를 이어받은 자여.\n그대의 불꽃은 무엇을 태우고, 무엇을 밝힐 것인가."
};
for (const[id, lore] of Object.entries(factionEquipmentLore)) {
    if (!gear[id]) throw Error("Missing lore equipment: " + id);
    gear[id].lore = lore;
}
// 약지 유파·작품 관련 문구.
const ringArtLore = {
    "point": "하나의 점만으로는 작품의 진가를 알아보기 어렵다.\n서로 다른 색의 점들이 쌓이고, 그 사이의 관계가 형성되었을 때 비로소 의도한 아름다움이 드러난다.\n그러니 아직 작품을 평가하지 말아 주시길.\n찍어야 할 점이 조금 더 남아 있으니.",
    "beast": "도시의 삶은 인간에게 본능을 억누르는 법부터 가르친다.\n그러나 억눌린 야성만큼 강렬한 색채를 지닌 것이 또 있을까.\n물감을 머금은 육신에서 잠들어 있던 야성이 깨어난다.\n이제 그것을 마음껏 펼쳐낼 차례다.",
    "body": "재료가 처음부터 완성된 형태를 지니고 있을 필요는 없다.\n오히려 불완전한 형태일수록 작가가 표현할 수 있는 가능성은 무궁무진하다.\n타고난 형태를 고집하는 것은 재료의 사정이지, 작가의 사정은 아니다."
};
