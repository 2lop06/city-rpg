// ============================================================
// custom-items.js — 신규 아이템, 적, 공방 제작 공간
// ============================================================
// 이 파일은 기존 데이터 초기화(balance.js) 후, 전투 초기화 전 실행된다.
// 예제는 주석 상태라 게임에 존재하지 않는다. 원하는 예제의 /* 와 */ 를
// 지우면 활성화된다. 복제할 때 ID(custom...)를 겹치지 않게 변경한다.
// name = 화면 표시 이름, ID = 저장/참조용 영문 이름. 기존 ID 변경 금지.
// 기존 아이템의 능력치는 balance.js의 syncBalance()도 확인해야 한다.
//
// 아래 예제의 모든 수치는 제작 연습용이며 밸런스 확정값이 아니다.

// [1] 한손 무기 — 이름, 가격, 기본 공격력, 공격 유형, 상태이상, 장착 부위
/*
gear.customWorkshopSword = {
    name: '잔광의 장검',
    price: 24000,                         // 안
    slot: 'weapon',
    atk: 16,                              // 기본 1회 공격력
    type: '참격',                         // 참격 / 관통 / 타격
    keywordRules: [                       // 명중할 때 순서대로 부여, 없으면 생략
        {keyword: '출혈', power: 2, count: 1},
        {keyword: '파열', power: 3, count: 1, every: 3, chance: 50}
    ],
    placements: [['right'], ['left']],    // 오른손 또는 왼손에 하나씩
    requirements: {str: 6},               // 요구 능력치(생략 가능)
    description: '빛을 받아 날이 희미하게 번뜩이는 장검.',
    passive: passive(
        '강화 날붙이',
        '공격력 5% 증가',
        {attackMultiplier: 0.05}         // 실제 패시브 수치: 0.05 = 5%
    ),
    skill: skill(
        '섬광 절단',                      // 스킬 이름
        8,                               // 쿨다운(초), 최초에도 8초 대기
        'auto',                          // auto(자동), manual(수동), conditional(조건부)
        '참격 22 피해 및 출혈 4',
        {damage: 22, type: '참격', keywordRules: [{keyword:'출혈', power:4, count:2}]}
    )
};
marketWeaponRates.customWorkshopSword = 1.1;  // 초당 공격 횟수(1.1회/초)
workshops.edge.items.push('customWorkshopSword'); // 절선 공방 판매. 판매하지 않으면 삭제.
*/

// [2] 양손 무기 — 위 예제와 같은 구조. placements의 배열 하나에 양손을 같이 적는다.
/*
gear.customGreatSword = {
    name: '중량 장검',
    price: 90000,
    slot: 'weapon',
    atk: 42,
    type: '참격',
    keywordRules: [{keyword:'출혈', power:5, count:2}],
    placements: [['right', 'left']],    // 두 손을 동시에 점유
    description: '두 손으로 들도록 설계된 무거운 장검.'
};
marketWeaponRates.customGreatSword = 0.7;
workshops.edge.items.push('customGreatSword');
*/
// 대형 양손 끌기 동작: player-weapons.js의 playerDragWeapons에 ID 추가.
// 무기 고유 SVG: weaponArt() switch의 case에 ID 추가. 없으면 기본 검 모양.
// 원거리 총구 방향이 필요한 무기는 playerWeaponLayer() 내부 guns에도 ID를 추가.

// [3] 의복 — 전투 HP 증가와 방어력은 별개의 값
/*
gear.customCoat = {
    name: '이중 섬유 코트',
    price: 30000,
    slot: 'armor',
    placements: [['top']],               // 상의. bottom=하의, hat=머리
    def: 10,                             // 적 기본 공격에 적용되는 방어력
    combat: {hp: 140},                   // 최대 전투 체력 +140 (일반 체력과 별개)
    stats: {vit: 1},                     // 신체 능력치 체력 +1
    description: '두 겹의 방호 섬유를 겹쳐 충격을 흡수한다.'
};
workshops.textile.items.push('customCoat');
*/

// [4] 의체 — 장착 부위 전체를 점유, 같은 부위 시술과 공존 불가
/*
gear.customArm = {
    name: '보강형 전투 의수',
    price: 50000,
    bodyType: 'prosthetic',
    placements: [['rArm', 'rHand'], ['lArm', 'lHand']],
    bodyTags: ['power'],                 // 동력 공급 무기와 호환되는 태그
    stats: {str: 2},                     // 근력 +2
    combat: {hp: 50, attackMultiplier: 0.12},
    description: '팔과 손을 일체형으로 교체하는 구동 의체.'
};
workshops.frame.items.push('customArm');
*/

// [5] 강화 시술 — 부위당 용량 6점(눈은 1점), 같은 부위에 여유 용량 필요
/*
gear.customTendon = {
    name: '반응성 강화 시술',
    price: 18000,
    slot: 'implant',
    bodyType: 'treatment',
    placements: [['rLeg'], ['lLeg']],
    points: 3,
    stats: {agi: 1},
    combat: {speed: 0.07},              // 공격 속도 +7% (가산)
    description: '다리의 반응성을 개선하는 강화 시술.'
};
workshops.muscle.items.push('customTendon');
*/

// [6] 일반 적 — ID, 전투 HP, 공격력, 내성/키워드, 초당 공격 횟수
/*
enemies.customGuard = {
    name: '폐창고의 경비원',
    hp: 160,
    atk: 10,
    keywordRules: [{keyword:'진동',power:3,count:1},{burst:true,every:3}],
    res: {'참격': 0.8, '타격': 1.2}      // 0.8배 피해 / 1.2배 피해
};
enemyRates.customGuard = 1.0;
*/
// 고유 적 SVG는 enemy-sprites.js의 enemyStyles 또는 enemyArt 참고.
// 기본 적 공격 유형은 현재 타격 고정. 적 고유 스킬은 enemy-skills.js 참고.

// [7] 새 공방 — 직접 판매할 상품이 이미 gear에 등록되어 있어야 한다.
/*
workshops.customSmith = {
    name: '잔광 공방',
    type: '무기',                        // 무기 / 의체 / 강화 시술 / 의복
    desc: '재료의 잔광을 살려 가공하는 전문 공방.',
    items: ['blade', 'hammer']            // gear에 있는 ID만 작성
};
// shops.js의 초기 공방 등록 이후에 추가하므로 새 공방 장면을 직접 등록한다.
put({
    id: 'workshop_shop_customSmith',      // 반드시 workshop_shop_ + 공방 ID
    title: workshops.customSmith.name,
    story: workshops.customSmith.desc,
    choices: []
});
*/

// [8] 추가 속성 참고 — 기존의 passive(), skill() 및 compatibility.js 참고.
// combat: {hp: 100, sp: 30, attackMultiplier: 0.10, speed: 0.05, cd: 0.08, enemy: 0.04}
// passive('이름', '설명', {crit: 0.10, speed: 1.10, damageTaken: 0.95})
// compat: [{part: 'Arm', types: ['prosthetic'], tag: 'power'}]
// skill('보호막', 12, 'conditional', 'HP 40% 이하 보호막 18', {shield: 18}, {hpBelow: 0.4}, true)
// skill('충전 소모', 7, 'manual', '충전 6 소모, 타격 32 피해', {damage: 32, type: '타격', charge: 6}, {charge: 6})
// 일반 소모품은 현재 med(회복제)와 tea(안정제)만 사용 동작이 구현되어 있다.
// 새로운 사용형 소모품은 인벤토리의 실제 사용 처리도 추가해야 한다.

// 아래부터 자신의 아이템 코드를 작성한다.

// [8] 조건부 키워드 예제 — 기존 무기 정의 안의 keywordRules로 옮겨 사용.
// every: 명중 횟수, chance: 확률(%), when: 추가 조건(모두 만족), drain: 실제 소모.
// 기본 공격 호흡 횟수는 모든 부여 규칙을 합쳐 1 이하(스킬 제외).
/*
gear.customWorkshopSword.keywordRules = [
    {keyword:'출혈', power:2, count:1},
    {keyword:'호흡', power:2, count:1, every:2},
    {keyword:'파열', power:4, count:1, every:3, chance:50},
    // 대상 정신력 5를 실제 차감할 수 있을 때만 침잠 부여.
    {keyword:'침잠', power:4, count:1, drain:{resource:'sp',amount:5}},
    // 대상 진동 위력 6 이상인 경우, 진동 위력 4를 실제 소모해 파열 부여.
    {keyword:'파열',power:2,count:1,
        when:{targetKeyword:{keyword:'진동',power:6}},
        drain:{resource:'power',keyword:'진동',amount:4}},
    {keyword:'진동',power:3,count:1},
    {burst:true,every:4}                 // 진동폭발 능력(진폭)
];
*/

// [9] 새로운 다중 스킬 예제 — SKILL_GUIDE.md에서 전체 필드 확인.
// 앞의 무기 예제를 활성화한 뒤 이 예제를 활성화한다.
/*
gear.customWorkshopSword.skills = [
    combatSkill({
        key: 'counter',
        name: '반격 절단',
        cd: 5,
        firstDelay: 0,
        trigger: {event:'damaged', source:'any'},
        condition: {selfHpBelow:.7},
        costs: [{resource:'sp',amount:5}],
        effects: [
            {type:'damage',damageType:'참격',multiplier:1.2,
                keywordRules:[{keyword:'출혈',power:3,count:1}]}
        ]
    }),
    combatSkill({
        key:'stance',
        name:'가속 자세',
        cd:8,
        trigger:'manual',
        windup:.4,
        lockAttack:true,
        effects:[
            {type:'buff',name:'가속 자세',duration:4,mods:{speed:1.25}},
            {type:'shield',amount:12}
        ]
    })
];
*/
