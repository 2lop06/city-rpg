# CITY-RPG v1.47.4 — 스킬 제작 설명서

## 1. 어디를 수정하는가?

- `skills.js`: 공통 판정/이벤트/효과 엔진. 새 효과 종류 자체를 개발할 때만 수정.
- `skill-presets.js`: 기존 일반 장비·공방 무기 및 순례 보스의 스킬 설계. 기존 장비의 스킬을 리워크하려면 이 파일을 수정.
- `custom-items.js`: 직접 만드는 새 장비와 적. 신규 장비의 `skill` 또는 `skills`에 선언.
- `battle.js`: 기본 공격, 피해 계산, 명중, 치명타, 전투 시간, 이벤트 연결.
- `equipment.js`: 패시브/스탯 합산, 스킬 목록 및 UI.
- `keywords.js`: 키워드 규칙. 스킬에도 동일 규격을 사용.
- `uniforms.js`, `balance.js`, `revenge.js`: 직위/성장에 따라 스킬 수치를 재계산. 실제 설계 함수는 skill-presets.js.
- `enemy-skills.js`: 보스의 독자적인 패시브, 특수 회피·반격. 보스의 일반 액티브는 skill-presets.js.
- `debug.js`: 개발자 모드의 스킬 실험 도구.
- `weapon-effects.js`, `enemy-effects.js`: 기존 이름에 연동된 고유 시각 연출. 신규 스킬은 일반 타격 연출 사용.

## 2. 스킬 하나를 만드는 예시

아래는 제작용 코드다. 새 무기를 custom-items.js에 정의한 뒤 ID를 바꾸어 사용한다.

```js
gear.myWeapon.skill = combatSkill({
    name: '지혈과 반격',
    cd: 6,                     // 재사용 대기시간(초)
    firstDelay: 0,             // 전투 시작부터 첫 발동까지(초)
    trigger: {
        event: 'damaged',      // 직접 피격으로 실제 HP 피해를 받은 직후
        source: 'any'          // 기본 공격과 스킬 모두
    },
    condition: {
        selfHpBelow: 0.6       // 자신의 현재 전투 HP 60% 이하
    },
    costs: [
        {resource: 'sp', amount: 5}
    ],
    description: '정신력 5를 소모해 출혈을 정리하고 반격한다.',
    effects: [
        {
            type: 'removeKeyword',
            target: 'self',
            keyword: '출혈',
            field: 'count',
            amount: 2
        },
        {
            type: 'damage',
            damageType: '참격',
            multiplier: 1.5,
            keywordRules: [
                {keyword: '출혈', power: 4, count: 1}
            ]
        }
    ]
});
```

`combatSkill()`은 객체를 정리하는 보조 함수다. 같은 구조를 객체로 작성해도 된다.

동일 장비의 여러 스킬은 배열로 작성한다.

```js
gear.myWeapon.skills = [
    combatSkill({
        key: 'rush',
        name: '돌진',
        cd: 5,
        trigger: 'manual',
        effects: [{type: 'damage', multiplier: 2, damageType: '타격'}]
    }),
    combatSkill({
        key: 'guard',
        name: '방호 자세',
        cd: 8,
        trigger: {event: 'targeted'},
        effects: [{type: 'shield', amount: 10}]
    })
];
```

기존 `skill` 하나와 `skills` 배열을 동시에 둘 수 있다. 각 스킬의 key를 장비 안에서 중복하지 않는다. key 생략 시 순번으로 처리. 같은 장비 ID를 양손에 장착해도 스킬 인스턴스는 하나를 공유한다(기본 공격은 기존처럼 손별).

적의 일반 고유 스킬도 같은 형식이다.

```js
enemies.myEnemy.skills = [
    combatSkill({
        name: '광분',
        cd: 10,
        firstDelay: 0,
        trigger: 'timer',
        condition: {selfHpBelow: 0.3},
        maxUses: 1,
        effects: [
            {type: 'buff', name: '광분', duration: 8,
                mods: {attack: 1.3, speed: 1.25, damageTaken: 1.15}}
        ]
    })
];
```

적은 수동 버튼을 누를 주체가 없으므로 manual 대신 자동/반응 스킬로 설계한다.

## 3. 모든 발동 시점

`trigger: 'timer'`처럼 간단히 쓰거나 `trigger: {event: 'hit', every: 3, chance: 50}`처럼 확장한다.

| event | 발동 시점 |
|---|---|
| timer | 쿨다운과 조건이 충족되면 자동 사용. 조건 미충족 중에는 대기. |
| manual | 플레이어가 버튼을 눌렀을 때 |
| start | 전투 시작 1회(지연은 windup 사용) |
| beforeAttack | 공격 시도 직전 |
| attack | 공격 시도 종료 후(빗나감 포함) |
| targeted | 상대 공격의 명중 판정 통과 후, 회피/방어 판정 전 |
| beforeHit | 회피/특수 방어 판정 후 실제 피해 직전 |
| hit | 명중 이후(보호막이 피해를 전부 흡수해도 명중) |
| miss | 공격 실패 또는 상대 회피 직후 |
| crit | 치명타 명중 직후 |
| damaged | 기본 공격/스킬 직접 HP 피해를 받은 직후 |
| blocked | 보호막 흡수 또는 일부 특수 방어 직후 |
| evade | 상대 공격을 실제로 회피한 직후 |
| cast | 자신의 다른 스킬 효과가 실행된 직후 |
| enemyCast | 상대의 스킬 효과가 실행된 직후 |
| status | 자신의 키워드 효과가 발동/소모될 때(화상·출혈·파열·침잠·진동폭발) |
| keywordApplied | 자신의 키워드가 실제 증가했을 때 |
| keywordInflicted | 규칙 배열을 통해 상대 키워드를 실제 증가시켰을 때 |

`every`는 **해당 스킬에서 필터를 통과한 이벤트 횟수**를 기준으로 보며 쿨다운 중 발생한 이벤트도 세어 둔다. 3은 3, 6, 9번째 등에서 시도한다. timer/manual/start에는 every 대신 쿨다운 및 maxUses를 사용한다.

`chance`: 0~100 발동 확률(%). 이벤트 발생 시 조건/쿨다운/비용 확인 후 판정. timer는 실패해도 다음 쿨다운까지 기다린다. manual은 버튼으로 직접 선택하므로 발동 확률 필드를 사용하지 않고 개별 효과 chance를 사용한다.

`source`: 기본 공격 'basic', 스킬 'skill', 키워드 'status', 모두 'any'. 직접 공격 관련 반응의 기본값은 basic. 스킬도 반응하게 하려면 source:'any' 또는 source:'skill'. 시간/수동/전투 시작/스킬 발동/키워드 전용 이벤트에는 일반 공격 기본 필터가 적용되지 않는다.

`weapon: 'own'`: 스킬이 붙은 무기로 일으킨 이벤트만. 다른 무기 ID를 직접 지정할 수도 있다. 피격 이벤트에서 weapon은 상대 공격원의 ID.

`keyword: '화상'`: 키워드 관련 이벤트에서 해당 키워드만 판정.

### 공통 설정

| 필드 | 의미 |
|---|---|
| cd | 쿨다운 초. 매우 짧은 재귀 방지를 위해 최소 0.15초 |
| firstDelay | 최초 발동까지 대기, 기본 cd. start는 즉시 시작 |
| maxUses | 전투당 최대 사용 횟수, 생략하면 제한 없음 |
| windup | 시전 준비 시간(초). 비용과 사용 횟수는 준비 시작 시 지불 |
| lockAttack | true면 준비 중 기본 공격 정지 |
| interruptible | false면 준비 중 경직으로 인한 취소 방지(기본 true) |
| duringStun | true면 경직 중에도 스킬 발동 가능 |
| priority | 같은 시점에 발동할 때 높은 값 우선 |

시전 중 취소되어도 이미 지불한 비용/사용 횟수/쿨다운은 반환하지 않는다. 연속 타격도 기본적으로 경직 시 아직 실행되지 않은 타격 취소.

## 4. 조건과 비용

```js
condition: {
    selfHpBelow: 0.5,
    targetSpBelow: 0.4,
    targetKeyword: {keyword: '진동', power: 8, count: 1},
    any: [
        {selfKeyword: {keyword:'충전', power:6}},
        {selfBuff:'과부하'}
    ]
}
```

조건 객체 내 필드는 모두 만족해야 한다. `all: [조건, 조건]`은 AND, `any: [조건, 조건]`은 OR, `not: 조건`은 NOT이다.

- 자신/상대 HP 비율: selfHpBelow, selfHpAbove, targetHpBelow, targetHpAbove
- 자신/상대 SP 비율: selfSpBelow, selfSpAbove, targetSpBelow, targetSpAbove
- 보호막 절대 수치: selfShieldBelow, selfShieldAbove, targetShieldBelow, targetShieldAbove
- 경직 중 여부: selfStunned, targetStunned (true / false)
- 키워드 최소치: selfKeyword, targetKeyword (keyword, power, count)
- 특정 버프 이름: selfBuff, targetBuff
- 공격 준비 게이지: selfGaugeAbove, targetGaugeAbove (0~1)
- 시간: timeAbove, timeBelow (초)
- 현재 이벤트 피해량: damageAtLeast
- 현재 이벤트 치명타 여부: critical
- 현재 이벤트 공격 속성: damageType
- 현재 이벤트 무기/공격원 ID: weapon
- 현재 이벤트의 명중 여부: lastHit
- 현재 이벤트 키워드: keyword

비용은 사용자의 HP/SP/특정 키워드 위력 또는 횟수를 차감한다.

```js
costs: [
    {resource:'sp', amount:10},
    {resource:'power', keyword:'충전', amount:6},
    {resource:'count', keyword:'호흡', amount:1}
]
```

모든 비용을 한꺼번에 검증한다. 부족하면 일부만 소모하는 일이 없다. HP 비용은 자신을 0HP로 만들 수 없다. 조건은 검사만 하고 비용은 실제 차감한다.

## 5. 효과 종류

효과 배열을 위에서 아래로 실행한다. 각 효과에 `when: 조건`, `chance: 확률`, `delay: 초`, `interruptible: true`를 추가할 수 있다. delay는 설정된 시점에 예약하고, 이미 통과한 확률/조건을 중복 판정하지 않는다. `repeat: 4, interval: 1`을 함께 지정하면 즉시 1회 실행하고 1초 간격으로 추가 3회 실행한다. 회복·보호막·키워드 등 모든 효과에 사용 가능하며 예약된 반복 효과는 각각 실행 시 조건/확률을 판정한다. repeat/hits는 각각 최대 30회.

| type | 작성 예시 및 기능 |
|---|---|
| damage | {type:'damage', damageType:'참격', amount:30} — 직접 공격 |
| damage | {type:'damage', multiplier:2, hits:3, interval:.2} — 무기 공격력 2배씩, 3타 |
| heal | {type:'heal', amount:15, ratio:.05} — HP 15 + 최대 HP 5% 회복 |
| spirit | {type:'spirit', target:'enemy', amount:-12} — 상대 SP 12 감소 |
| resource | {type:'resource', resource:'hp', target:'enemy', amount:-15} — 직접 HP 감소(공격/방어 판정 아님) |
| resource | {type:'resource', resource:'shield', target:'enemy', amount:-20} — 보호막 감소 |
| shield | {type:'shield', amount:20, capRatio:.5} — 최대 HP 50%까지 보호막 |
| keywords | {type:'keywords', rules:[{keyword:'호흡',power:2,count:3}]} |
| removeKeyword | {type:'removeKeyword',target:'self',keyword:'화상',field:'count',amount:2} |
| removeKeyword | {type:'removeKeyword',target:'self',keyword:'debuffs'} — 출혈/화상/진동/파열/침잠 제거 |
| stun | {type:'stun', seconds:1.5} — 경직 |
| buff | {type:'buff',name:'가속',duration:4,mods:{speed:1.3}} |
| removeBuff | {type:'removeBuff',target:'enemy',name:'가속'} — 해당 이름의 일시 효과 제거. name 생략 시 전체 |
| gauge | {type:'gauge',target:'enemy',amount:-.5} — 공격 준비 게이지 50%p 감소 |
| cooldown | {type:'cooldown',target:'self',seconds:-2} — 발동 중인 스킬 제외, 다른 스킬의 쿨다운 2초 감소 |
| evade | {type:'evade',count:2,duration:5} — 5초 이내 직접 공격 2회 회피 |
| recovery | {type:'recovery',seconds:1.5} — 발동 후 자신의 기본 공격 1.5초 정지 |
| directive | {type:'directive',amount:.25} — 해당 무기 공격력 전투 중 25% 누적 증가 |
| log | {type:'log',text:'무기가 과열되었다.'} — 전투 로그 |

대상의 기본값: damage/stun/removeKeyword는 상대, 그 외는 자신. target:'self' / 'enemy'로 변경(공격 damage는 상대 공격 전용, keywords는 각 규칙의 target 사용, directive/recovery는 사용자 전용).

HP/SP 직접 변화는 명중 판정을 하지 않는다. 직접 공격은 SP에 따른 명중 판정, 회피, 내성, 피해 감소, 보호막을 적용한다.
피해 계산: amount와 multiplier(기본 무기 공격력 비례), maxHpRatio(상대 최대 HP), missingHpRatio(상대 잃은 HP), lastDamageRatio(직전 발동 이벤트의 실제 HP 피해)을 합산한다.
`scale:false`는 능력치·공격 배율을 적용하지 않으며 내성/피해 감소는 유지한다. `ignoreResist:true`는 피해 유형 내성 무시. `accurate:true`는 SP에 따른 명중 판정만 생략(회피는 유지). 기본은 모두 false/일반 공격 규칙.
`critical:true`를 지정하면 스킬 공격도 호흡·치명타 보정을 적용하고 치명타 명중 시 호흡 횟수를 소모한다. 생략 시 일반 스킬은 치명타 없음.
`triggerKeywords:true`는 명중 시 기존 파열·침잠을 발동/소모한다. 기본적으로 기존 스킬의 키워드 소비 범위를 유지하며, 부여는 언제든 keywordRules로 가능.

### 연속 공격과 명중 효과

```js
effects: [
    {
        type: 'damage',
        damageType: '관통',
        multiplier: 0.8,
        hits: 3,                  // 각 타격에 multiplier 적용
        interval: 0.2,            // 각 타격 간격
        critical: true,
        keywordRules: [
            {keyword:'파열', power:2, count:1}
        ],
        onHit: [
            {type:'heal', lastDamageRatio:0.25},
            {type:'gauge', target:'enemy', amount:-0.1}
        ],
        onMiss: [
            {type:'buff', name:'재조준', duration:2, mods:{accuracy:0.1}}
        ]
    }
]
```

onHit/onMiss는 타격별로 실행되는 효과 배열이다. 3타 모두 개별 명중 판정. 흡혈에 쓰는 lastDamageRatio는 보호막 흡수 후 실제 피해량. 기본 공격 호흡 횟수 제한은 그대로, 스킬은 별도 부여 가능.

### 일시 효과 mods

| 키 | 의미 |
|---|---|
| attack | 공격력 배율, 1.2 = +20% |
| speed | 공격 속도 배율, 1.3 = +30% |
| damageTaken | 받는 피해 배율, .8 = 20% 감소 |
| crit | 치명타 확률 가산, .1 = +10%p |
| accuracy | 명중률 가산, .1 = +10%p |
| cooldown | 이후 쿨다운 배율, .8 = 20% 단축 |
| healing | HP 회복량 배율, 1.2 = +20% |

버프는 지정된 지속 시간이 끝나면 제거. 같은 스킬/같은 key의 효과는 기본적으로 지속 시간 갱신. `stack:true,maxStacks:3`이면 중첩 가능(배율은 곱연산, 확률은 가산). 버프와 디버프 모두 buff로 만들고 배율/부호로 구분한다.

## 6. 테스트

게임 진입 후 F12 콘솔에서 `debugMode()` → 인카운트·전투 → 스킬 설계 테스트.

- 실제 장비와 적의 스킬을 선택하면 JSON이 자동으로 불러와진다.
- JSON 수정, 아군/적 HP·SP 및 시작 키워드 입력, 스킬 모의 전투 초기화.
- 아군/적 기본 공격, 수동 스킬 사용 및 시간 진행으로 발동 횟수/조건/예약 효과/로그를 확인.
- 모의 전투 초기화는 현재 JSON 설정을 적용하며 실사용 캐릭터에 반영하지 않는다.
- 시간 진행은 자동 스킬 및 예약 효과만 진행하며 일반 공격, 화상 틱, 전용 악보/카드 진행은 자동 실행하지 않는다.
- 실제 전체 교전의 밸런스는 기존 개발자 전투 테스트를 함께 사용한다.

테스트 JSON은 순수 JSON(큰따옴표, 주석 없음)이다. 실제 JS 파일에서는 작은따옴표, 주석, 변수, 끝 쉼표 사용 가능.

## 7. 호환성/주의

기존 skill(name,cd,mode,description,fx,condition,once) 구조도 공통 엔진에서 변환된다. 새 스킬에는 객체형 combatSkill 권장.
스킬 사이의 연쇄 발동은 source를 명시했을 때만 직접 공격 반응에서 스킬까지 확장된다. 재귀 깊이 및 최소 쿨다운으로 무한 연쇄 방지.
진행 중인 기존 버전 전투는 최초 진입 시 스킬 상태를 새 규격으로 변환한다. 기존 첫 스킬의 쿨다운/사용 횟수를 가능한 범위에서 유지하고, 이전에 없던 보조 스킬 및 적 액티브는 새로 초기화한다. 새로운 전투에서 시험하는 것을 권장한다.
신규 스킬의 수치는 1차 밸런스이며 완전한 장비 간 DPS/난이도 검증값은 아니다.
