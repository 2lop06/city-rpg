# CITY-RPG v1.47.10 제작자 안내서

이 버전은 직접 콘텐츠를 만들기 쉽게 정리한 v1.47.2를 기반으로 **키워드 및 스킬 시스템을 개편한 버전**이다.
새 콘텐츠 예제는 주석 상태라서 기본 게임에 추가되지 않는다.

## 1. 무엇부터 열어야 할까?

| 만들고 싶은 것 | 우선 작업할 파일 |
|---|---|
| 무기, 의체, 강화 시술, 의복, 일반 적, 새 공방 | `custom-items.js` |
| 선택지, 일반 랜덤 사건, 분기형 사건, 전투 사건, 시간 연계 사건 | `custom-encounters.js` |
| 스킬 제작 및 기존 스킬 수정 | `SKILL_GUIDE.md`, `skill-presets.js`, `custom-items.js` |
| 기존 무기·적의 키워드 부여량/조건 수정 | `keywords.js` (특수 장비는 관련 파일 참고) |
| 기존 장비의 공격력이나 체력 수정 | `balance.js`, 해당 장비가 정의된 파일 |
| 무기/캐릭터 SVG | `player-weapons.js`, `player-sprites.js`, `enemy-sprites.js` |
| 약지 작품/인생작, 검지 지령 등 전용 시스템 | 아래 파일 목록 참고 |
| 화면 색상/배치/크기 | `style.css` |

VS Code에서 폴더 전체를 연 뒤 Ctrl+P로 파일을 열고, Ctrl+F로 ID를 검색한다.
Ctrl+Shift+F는 프로젝트 전체 검색이다. Alt+Z(자동 줄 바꿈)는 긴 소설 문장이나 SVG 코드에 특히 유용하다.
들여쓰기는 공백 4칸을 사용한다. 기존 코드 중 SVG, HTML 템플릿 문자열과 한 문장 안의 긴 이야기 원문은
문자열 내용이 달라지지 않도록 그대로 두었다.

### 주석과 코드의 차이

```js
// 이 줄은 주석이므로 실행되지 않는다.

const examplePrice = 1000; // 이 부분은 설명이다.

/*
이 블록 역시 실행되지 않는다.
*/
```

제작용 파일에 있는 예제의 맨 앞 `/*`와 맨 뒤 `*/`를 한 쌍씩 지우면 실제 코드가 된다.
실험 후 마음에 들면 예제를 복사하고 ID와 이름, 수치를 변경한다.
코드 내부에서 문자열은 따옴표로 감싼다. 객체 속성 사이에는 쉼표, 문장 끝에는 세미콜론을 쓰는 것을 권장한다.
따옴표, 중괄호, 대괄호가 쌍으로 닫혀 있는지 확인한다.

## 2. 새 아이템 만들기

### 가장 간단한 무기

`custom-items.js` 맨 아래에 아래를 넣으면 신규 아이템이 된다.
(파일의 1번 예제를 활성화했다면 아래 예제를 중복해서 입력하지 않아도 된다.)

```js
gear.mySword = {
    name: '달빛 장검',
    price: 24000,
    slot: 'weapon',
    atk: 16,
    type: '참격',
    keywordRules: [{keyword:'출혈', power:2, count:1}],
    placements: [['right'], ['left']],
    description: '희미한 빛을 담은 공방제 장검.'
};

marketWeaponRates.mySword = 1.1;
workshops.edge.items.push('mySword');
```

- `gear.mySword`는 아이템의 **ID**이다. 화면에 보이는 이름은 `name`이다. 이미 존재하는 ID를 사용하면 기존 장비를 덮어쓴다. 아이템 ID는 저장에도 사용되므로 배포한 뒤 함부로 변경하지 않는다.
- `marketWeaponRates.mySword`는 초당 공격 횟수. 0.5는 2초당 1회, 2는 1초당 2회이다. 생략하면 엔진의 기본값은 1회/초이다.
- 절선 공방의 ID는 `edge`이다. 상품에 추가하지 않아도 이벤트 보상과 개발자 지급으로 획득할 수 있다.
- 장비 정의, 속도 정의, 판매 리스트 ID가 정확히 일치해야 한다.
- 고유 SVG가 없으면 기본 검 외형을 사용한다. 고유 SVG는 별도로 작업해야 한다.

### 필드 목록

| 필드 | 의미 |
|---|---|
| name | 화면에 표시할 장비 이름 |
| price | 구매 가격(안) |
| slot | weapon = 무기, armor = 의복, implant = 시술 |
| atk | 기본 1회 공격력 |
| type | 참격 / 관통 / 타격 |
| keywordRules | 명중 시 실행하는 키워드 규칙 배열(아래 예시 참고) |
| placements | 실제 장착 가능한 부위 조합 |
| def | 방어력. 상대 기본 공격은 100/(100+방어력) 배율 적용 |
| bodyType | prosthetic(의체), treatment(강화 시술) |
| points | 강화 시술의 용량 소모(기본 3, 눈은 1) |
| bodyTags | 신체의 지원 기능 태그(예: ['power']) |
| stats | 신체 능력치 증가: vit, str, agi |
| requirements | 장비 착용 요구치. 예: {str: 7} |
| combat | 전투 능력치 직접 보정 |
| passive | 고유 패시브 |
| skill | 고유 스킬 |
| compat | 신체 유형/태그 호환 조건 |
| description | 짧은 장비 설명 |
| lore | 장비의 자세한 이야기 또는 배경 |

이 프로젝트의 `stats`는 모든 스탯을 올리는 범용 필드가 아니다. 실제 장착 보너스는 vit/str/agi만 합산한다.
아이템 능력치를 직위별로 자동 재설정하는 코드는 balance.js의 syncBalance()를 참고한다.
신규 ID는 기존 재설정 목록에 없기 때문에 신규 장비 수치를 그대로 사용할 수 있다.

### 장착 부위 사전

| 종류 | ID |
|---|---|
| 무기 | right(오른손), left(왼손), special(특수) |
| 의복 | hat(머리), top(상의), bottom(하의) |
| 신체 | head(머리), eyes(눈), torso(몸통) |
| 신체 | rArm/lArm(오른팔/왼팔), rHand/lHand(오른손/왼손), rLeg/lLeg(오른다리/왼다리) |
| 기타 | ego(E.G.O 전용) |

```js
placements: [['right'], ['left']]   // 오른손 또는 왼손 중 하나
placements: [['right', 'left']]     // 양손을 함께 점유
placements: [['rArm', 'rHand'], ['lArm', 'lHand']] // 양쪽 중 한쪽 팔과 손을 함께 교체
placements: [['hat', 'top', 'bottom']] // 전신 의복
```

특수 슬롯에 놓으면 기본 공격 무기 목록에서 제외된다. 특수 슬롯 자체가 모든 장비의 특별 효과를
자동 구현해 주는 것은 아니다. 의리사슬과 같은 예외는 별도의 전용 코드가 필요하다.

### 스탯 ID 및 전투 보정

| ID | 능력치 |
|---|---|
| vit | 체력 |
| wil | 정신력 |
| str | 근력 |
| agi | 민첩 |
| int | 지력 |
| cha | 매력 |

스탯은 주로 선택지 판정 및 장착 조건에 쓰인다. 전투 성능을 직접 늘리는 것은 `combat`이다.

```js
combat: {
    hp: 150,                  // 최대 전투 체력 +150
    sp: 20,                   // 최대 전투 정신력 +20
    attackMultiplier: 0.10,  // 공격력 +10%
    speed: 0.08,              // 공격 속도 +8% (가산 보정)
    cd: 0.05,                 // 스킬 쿨다운 5% 감소
    enemy: 0.03               // 적 공격력 3% 감소
}
```

전투 HP/SP 기본값은 각각 100이며, 일반 HP/SP와 다르다.
시술 부위 용량은 기본 6점(눈 1점)이다. 의체는 해당 부위를 완전히 점유한다.

### 패시브와 고유 스킬

```js
passive: passive(
    '경량 구동',
    '공격 속도 10% 증가',
    {speed: 1.10}
)
```

패시브의 speed, damageTaken은 곱연산이므로 1.10은 10% 증가, 0.90은 10% 감소이다.
combat.speed와 달리 패시브 speed에 0.10을 넣으면 공격 속도가 10%로 떨어진다.

| 패시브 mods 필드 | 예시 |
|---|---|
| attackMultiplier | 0.10 = 공격력 +10% |
| crit | 0.08 = 치명타 확률 +8%p |
| speed | 1.10 = 공격 속도 1.1배 |
| damageTaken | 0.92 = 받는 피해 0.92배 |
| burn / bleed / tremor | 2 = 해당 키워드 부여 위력 +2 |
| res | {침잠: 0.6} = 침잠 피해 0.6배 |

```js
skill: skill(
    '섬광 일격',
    7,
    'auto',
    '타격 30 피해 및 진동 4',
    {damage: 30, type: '타격', keywordRules: [{keyword:'진동',power:4,count:2},{burst:true}]}
)
```

skill의 인수 순서는 이름, 쿨타임(초), 발동 방식, 설명, 효과, 조건(선택), 전투당 1회(선택)이다.
발동 방식은 auto(자동), manual(수동), conditional(조건을 충족하면 자동).
스킬 효과는 damage/type, keywordRules, shield(보호막), stun(경직 초), spCost, charge(충전 소모) 등이 구현되어 있다.
조건은 {hpBelow: 0.4}, {charge: 6}처럼 작성한다. 조건과 자원 비용을 구분한다.

설명 문자열과 실제 효과 수치는 자동 연동되지 않는 경우가 있으므로 둘 다 맞춰 수정한다.

### 공방 ID

| 무기 | 의체 | 강화 시술 | 의복 |
|---|---|---|---|
| alleySteel 흑철 | alleyBody 이음새 | alleyClinic 골목 신경 | alleyCloth 회색 실 |
| nestHeat 백열 | nestBody 은맥 | nestClinic 청명 | nestCloth 금사 |
| nestPrecision 유리침 | frame 철골 | muscle 맥동 | textile 겹실 |
| edge 절선 | optic 초점 | nerve 정류 | guard 철직 |
| impact 중추 | | | |

기존 ID의 alley/nest 접두사는 남아 있으나 둥지/뒷골목 판매 목록은 동일하다.
새 공방은 custom-items.js의 7번 예제를 사용한다. 상품은 사전에 gear에 등록해야 한다.

### 적 및 전투 밸런스

새 적은 custom-items.js 6번 예제처럼 enemies와 enemyRates에 등록한다.
hp, atk, kw, res를 이용한다. res의 0.5는 해당 피해 절반, 1.5는 1.5배.
현재 기본 적 공격 유형은 타격이다. 특정 공격/고유 스킬 구현은 enemy-skills.js에서 한다.

동급 목표 전투 시간이 약 15초인 기존 기준을 활용한다. 체력 300인 적이라면 필요한 실효 DPS는 약 20이다.
쌍수는 두 무기의 DPS 합계를, 양손무기는 한 공격원을 계산한다. 키워드/스킬/내성/피해 감소가 영향을 준다.
BALANCE.md는 이전 설계 기록으로서 유용하지만 모든 최신 수치를 보장하지 않는다.
개발자 모드의 예상 기본 DPS 및 허수아비 기능으로 검증한다.

## 3. 새 인카운트 만들기

### 하나의 선택지로 끝나는 사건

`custom-encounters.js`에 추가한다.

```js
root({
    id: 'myNightShop',
    title: '늦은 시간의 노점',
    gate: {area: 'backstreet'},
    weight: 2,
    activity: 10,
    story: '노점의 불빛이 골목의 어둠을 밀어낸다.\n주인은 이제 마지막 손님만을 기다리고 있다.',
    choices: [
        {
            text: '식사를 한다',
            req: {money: 500},
            fx: {money: -500, hp: 8, sp: 6},
            result: '따뜻한 국물이 몸과 마음을 녹였다.'
        },
        {
            text: '지나간다',
            result: '노점의 불빛을 뒤로하고 걸었다.'
        }
    ]
});
```

### root와 put의 차이

- root는 events에 장면을 등록하고 catalogue에 랜덤 후보로도 등록한다.
- put은 events에만 장면을 등록한다. 다음 장면이나 특정 조건에 의한 호출에 쓴다.
- 두 함수 모두 같은 ID의 장면을 덮어쓸 수 있다. 기존 ID에 root를 중복 호출하면 추첨 후보까지 중복될 수 있으니 주의.
- 이벤트 선택지의 next로 진입하는 장면은 put으로 작성해야 독립적으로 랜덤 추첨되지 않는다.
- events.push만으로 등록하면 일반 랜덤 후보에 자동 추가되지 않는다.

### gate — 사건 등장 조건

모든 지정 조건을 충족해야 한다. 미작성하면 해당 조건이 없다.

| gate 필드 | 예시 |
|---|---|
| area | 'backstreet'(뒷골목), 'nest'(둥지) |
| district | 11 = K사(11구) |
| member | 'thumb', 'index', 'middle', 'ring', 'office' 등 일반 소속 ID |
| exactRank | 0 = 최초 직위, 1 = 다음 직위 |
| rank | 최소 직위. rank: 1은 직위 1 이상 |
| free | true = 일반 소속 없음 |
| job | '무직', '해결사' 등 occupation() 반환값 |
| license | true = 해결사 등록 여부 |
| age | 18 = 18세 이상 |
| once | true = 첫 등장 이후 다시 랜덤 등장하지 않음(선택 결과와 무관) |
| flag | 지정한 플래그가 true일 때 |
| notFlag | 지정한 플래그가 없을 때 |

| 소속 | 직위 번호 |
|---|---|
| 엄지 thumb | 0 솔다토 / 1 카포 / 2 언더보스 / 3 대부 |
| 검지 index | 0 수행자 / 1 대행자 / 2 신탁대행자 |
| 중지 middle | 0 작은아우 / 1 큰아우 / 2 작은형님·누님 / 3 큰형님·누님 |
| 약지 ring | 0 스튜던트 / 1 도슨트 / 2 마에스트로 |

소지는 일반 소속과 별개로 관리되는 특수 소속이므로 일반 gate.member로 검사하지 않는다.
공방·기업의 신규 채용은 현행 비활성 상태다.
weight는 다른 적격 후보 대비 가중치이며, 2가 2%를 의미하지 않는다. 최근 사건 제외 및 전용 사건 우선 처리도 영향을 준다.

### req와 test — 어떤 선택을 할 수 있는가?

```js
req: {stat: 'str', min: 7},          // 근력 7 이상
req: {stats: {str: 7, agi: 6}},     // 두 조건 모두 충족
req: {money: 1000},                 // 소지금 조건만 검사
req: {item: 'med'},                 // 해당 아이템 1개 이상 보유 조건
req: {flag: 'myClue'},              // 플래그 필요
req: {notFlag: 'myClue'},           // 플래그가 없어야 함
```

`req`는 검사만 한다. 비용은 반드시 fx.money에 음수로 적는다.
소지품 요구도 검사만 한다. 현재 일반 fx.item은 1개 지급만 지원하며 소비에 쓰이지 않는다.

```js
{
    text: '기록을 분석한다',
    test: {stat: 'int', target: 6, base: 60, step: 8},
    result: '기록의 오류를 찾아냈다.',
    fx: {money: 1800},
    fail: {
        result: '오래된 기록을 해석하지 못했다.',
        fx: {sp: -5}
    }
}
```

성공률 = base + (현재 판정값 - target) × step, 최소 5% 최대 95%로 제한.
여러 스탯 판정은 test: {stats: {int: 1, agi: 1}, target: 6, base: 60, step: 8}처럼 가중 평균.
실패하면 fail 객체 전체로 원래 선택의 효과를 대체한다. 실패에도 활동량을 명시하고 싶다면 fail에 넣는다.

### fx — 선택 결과

| fx 필드 | 의미 |
|---|---|
| money | 돈 증감, 음수는 차감 |
| hp / sp | 일반 체력/정신력 증감, 0~100 |
| item | gear의 아이템 ID 한 개 지급 |
| flag | 이름을 가진 불리언 기록 설정 |
| stats | {int: 1}, {wil: 1}, {cha: 1} 등 정신 능력치 영구 성장 |
| merit | 일반 소속 공적 추가(약지는 별도 작품 시스템) |
| journal | 생활 일지 기록 |
| schedule | {id: 'myLater', delay: 2} 지정 분기 뒤의 장면 예약 |

`activity`는 fx 내부가 아니라 사건/선택지에 작성. 기본 10이며 선택지에 지정하면 마지막 지정값으로 대체한다.
현재 복수 단계의 activity가 더해지는 구조는 아니다. 사건이 끝날 때 한 번 소모한다.
결과 문장(result)은 fx와 구별된다. 결과에 '1,000안을 얻었다'라고 써도 fx.money를 지정하지 않으면 실제 돈은 오르지 않는다.

### 여러 장면 만들기

```js
root({
    id: 'myBox',
    title: '버려진 상자',
    story: '상자에서 희미한 소리가 난다.',
    choices: [
        {text: '열어본다', next: 'myBoxOpen'},
        {text: '떠난다', result: '상자를 두고 떠났다.'}
    ]
});
put({
    id: 'myBoxOpen',
    title: '버려진 상자',
    story: '상자 안에는 오래된 회복제가 있었다.',
    choices: [
        {text: '챙긴다', fx: {item: 'med'}, result: '회복제를 주웠다.'},
        {text: '두고 간다', result: '상자를 닫았다.'}
    ]
});
```

next를 생략하면 사건이 종료된다. next 이동 시 해당 장면의 gate는 다시 검사하지 않는다.
필요한 조건은 이전 선택지 req에 설정한다. 사건 ID 오타나 존재하지 않는 next를 반드시 점검한다.
분기 후 이전 스토리와 선택 내용은 유지되며 새 이야기만 추가된다.

### 전투와 예약 사건

선택지에 battle: 'thug'를 넣으면 전투가 시작된다. 승리할 때만 일반 fx, result, next 진행.
패배/도주 시 일반 체력 손실과 함께 failFx를 추가 적용할 수 있다. 실패 분기(fail)는 스탯 test에 사용하며 전투 처리와 다르다.
예약은 fx.schedule로 구현한다. 예약 장면은 put으로 등록하며 기한과 gate가 맞는 경우에 실행된다.
delay는 분기 단위이다. 예약한 ID는 seen 기록 때문에 한 번만 등장하도록 관리된다.

## 4. 테스트 방법

1. 압축을 전체 해제하고 기존 파일을 백업한다. 최신 전체 파일을 한 폴더에서 유지한다.
2. 새 아이템/사건 예제 중 필요한 블록의 주석을 해제하고 저장한다.
3. 그 폴더의 VS Code 터미널에서 `python3 -m http.server 8000` 실행(Windows에서는 python 또는 py 명령도 가능).
4. 로컬 환경이면 `http://localhost:8000/`, Codespaces면 8000 포트를 연다.
5. 테스트용 캐릭터를 생성하고 게임에 들어간다.
6. F12(브라우저 개발자 도구) → Console에서 `debugMode()` 입력.
7. '인카운트·전투' 탭에서 이름/ID로 인카운트 강제 실행, 아이템 지급, 테스트 전투.
8. '장비 미리보기'는 개발자 모드 검색창에 입력하여 찾을 수 있다. 공방거리 미리보기와 실제 게임 구매를 함께 테스트한다.
9. 강제 실행은 선행 조건을 설정하지 않으므로 실제 등장도 별도로 테스트한다. 실제 저장에 반영되는 도구가 많으므로 새 캐릭터 또는 저장 백업에서 실험한다.

F12 콘솔에서 확인하기 좋은 표현식(읽기 전용):
```js
gear.mySword                        // 존재하는 아이템과 현재 수치
rates.mySword                       // 실제 초당 공격 횟수
workshops.edge.items                // 공방 상품 ID 목록
event('myNightShop')                // 인카운트 장면이 등록되었는지
catalogue.some(e => e.id === 'myNightShop') // 일반 추첨 등록 여부
eligible(event('myNightShop'))      // 현재 등장 조건을 충족하는지(존재 확인 후)
```

새 무기·방어구의 수치 표시, 실제 착용/해제, 전투 스킬, 인카운트의 선택 성공/실패/전투/후속장면을 각각 확인하자.
페이지 새로고침은 Ctrl+F5로 캐시를 무시하는 것이 좋다.
오류가 나오면 콘솔의 첫 번째 오류에 나온 파일명과 줄 번호를 확인한다.

## 5. 파일별 역할 전체 목록

### 직접 작성·참고

| 파일 | 역할 | 수정할 때 참고 |
|---|---|---|
| `custom-items.js` | 새 아이템·적·공방 제작 | 신규 콘텐츠용 작업 공간. 주석 예제를 복사하여 활성화할 수 있다. 기존 장비 기본값에는 영향을 주지 않는다. |
| `custom-encounters.js` | 새 인카운트 제작 | 신규 콘텐츠용 작업 공간. 무작위 사건/분기/판정/전투/예약 사건 예제. 주석을 해제하고 ID를 바꿔 사용한다. |
| `CREATOR_GUIDE.md` | 제작자 사용 설명서 | 파일 구조, 아이템과 인카운트 작성법, 개발자 모드 테스트, 주의사항. 가장 먼저 읽는다. |
| `BALANCE.md` | 기존 밸런스 기록 | 전투 체력·DPS 목표 및 이전 구현 기록. 현재 실제 수치와 다를 경우 balance.js와 실제 테스트가 우선이다. |

### 데이터·일반 콘텐츠

| 파일 | 역할 | 수정할 때 참고 |
|---|---|---|
| `events.js` | 기본 데이터 저장소 | gear(아이템), enemies(적), enemyRates(적 초당 공격 횟수), events(이야기 장면)의 최초 정의. 일부 값은 뒤 파일에서 덮어쓴다. 기존 기본 아이템/적을 찾을 때 참고하고 새 것은 custom-items.js에 추가한다. |
| `encounters.js` | 일반 인카운트 등록·추첨 | root/put/eligible/tale, 공통·소속별 랜덤 사건. 새 인카운트는 custom-encounters.js에서 root와 put을 쓴다. |
| `shops.js` | 공방거리와 판매 목록 | 공방 ID와 이름, 네 가지 분류, 상품 리스트, 구매 상세 UI. 새 일반 공방·상품은 custom-items.js 예제를 사용한다. |
| `districts.js` | 구별 특화 콘텐츠 | 현재 구현 구역과 구역별 사건 목록. 새 K사 일반 사건은 gate.district: 11로도 등록 가능. |
| `balance.js` | 전투 최종 밸런스 및 장비 설명 | 기존 장비와 적의 실제 수치 재설정(syncBalance), 상위 장비, 장비 소개 문구. 기존 기본 수치 수정 시 반드시 확인. |
| `fingers.js` | 손가락 공통 설정 | 손가락 조직의 이름·직위·규율·탈퇴 이야기. 직위 ID는 0부터 시작한다. |
| `thumb.js` | 엄지 전용 일반 인카운트 | 엄지 직무/계급별 이야기 등록. 새 일반 엄지 사건은 member: 'thumb' 조건을 사용한다. |

### 게임 공통 엔진

| 파일 | 역할 | 수정할 때 참고 |
|---|---|---|
| `index.html` | 게임 시작 문서 | HTML 골격과 CSS·JS 로딩 순서. 스크립트가 서로 전역 데이터를 공유하므로 순서를 임의로 변경하지 않는다. |
| `style.css` | 전체 화면 스타일 | 레이아웃, 인벤토리·지도·공방·전투·각종 연출 및 반응형 화면. CSS 선택자와 속성을 수정하는 곳. |
| `game.js` | 게임 실행과 화면·저장 | 플레이어 상태, 선택지 조건/효과, 인카운트 실행·진행 순서, 스토리 타이핑·선택 기록·저장·메뉴. |
| `life.js` | 캐릭터 생성·시간·생활 | 출생 배경, 첫 이야기, 시간·활동량, 분기 연계 사건, 일지·결산. 출생 추가는 backgrounds와 birthStories를 같이 관리한다. |
| `affiliation.js` | 직업·소속·공적·승진 공통 규칙 | 소속/직위 데이터와 가입/탈퇴, 공적 누적, 진급 요건. 공방/기업 채용 중단은 inactiveRecruitment에서 관리한다. |
| `map.js` | 도시 지도·구역 이동 | 도시 다각형, 인접 구역, 이동 경로·지도 UI. 지도 SVG 좌표는 그대로 유지한다. |
| `zones.js` | 둥지·뒷골목 이동 | 구역 내부 위치, 출입 조건 및 통행, 이동 연출, 위치별 사건 등록. 일반 새 사건은 custom-encounters.js에서 gate.area를 쓴다. |
| `stats.js` | 능력치와 전투 보정 | 6가지 능력치 ID, 장비 combat 효과, 스탯 판정 확률, 착용 요구치. 새 아이템/선택지 수치의 의미를 확인한다. |
| `slots.js` | 장착 부위와 장착 규칙 | 의체/의복/무기 슬롯 ID, 부위 점유, 시술 용량, 장착/해제, 인체 모형. placements의 부위 ID를 여기서 확인한다. |
| `inventory.js` | 인벤토리 화면 | 격자 아이콘, 필터, 드래그 앤 드롭, 상세정보, 잠금·즐겨찾기·버리기. 콘텐츠는 직접 이곳에 등록하지 않는다. |
| `equipment.js` | 장비 고유 효과 | 패시브, 고유 스킬의 규격·효과·자동 사용·표시. 새 장비의 passive()/skill() 예제를 참고한다. 새 효과 종류를 추가하려면 여기와 battle.js를 함께 수정한다. |
| `compatibility.js` | 의체·무기 호환 규칙 | 일반 신체/시술/의체 구분, bodyTags와 compat 검사. 의체 전용 무기 조건의 예제가 있다. |
| `skills.js` | 공통 스킬 엔진 | 발동 이벤트·조건·비용·효과·예약·버프 |
| `skill-presets.js` | 기존 장비와 적 스킬 설계 | 무기별 및 직위별 밸런스, 순례 보스 스킬 |
| `keywords.js` | 키워드 규칙 | 무기·적별 부여량, 복합 조건, 명중률, 진동폭발, 규칙 표시 |
| `battle.js` | 실시간 전투 엔진 | 공속(rates), 전투 자원·타격·내성·상태이상·스킬 진행·결과 처리, 전투 화면. |
| `debug.js` | 개발자 모드 | 콘솔 debugMode()에서 실행. 인카운트·아이템·적 선택 목록은 실제 데이터에서 만들기 때문에 새 콘텐츠도 자동 표시된다. |

### 소속·전용 콘텐츠

| 파일 | 역할 | 수정할 때 참고 |
|---|---|---|
| `directives.js` | 검지 지령 | 지령 목록, 수령/수행/실패/승급, 대행자 연출, 전용 전투. 지령 자체를 늘릴 때 이 파일을 참고한다. |
| `orders.js` | 엄지 명령·후계 심사 | 명령 수행, 위계와 벌점, 정기 소집, 언더보스 후계 조건, 승계 연출. |
| `revenge.js` | 중지 앙갚음 장부·의리 순례 | 앙갚음 생성/수행, 문신/의리사슬 성장, 큰형님·큰누님 순례와 승급 연출. |
| `ring.js` | 약지 예술·갤러리·인생작 | 유파/작품 제작/등급/전시/심사/인생작 발견/미술 SVG/마에스트로 최종 심사와 연출. 약지 핵심 콘텐츠 전용. |
| `pinky.js` | 소지 특수 소속 | 별·표식 계승 자격, 전용 장비/임무, 소지 상태 동기화. |
| `uniforms.js` | 손가락 지급 장비 | 엄지·검지 직위별 무기/제복 지급 및 지령 성장. 일반 판매 장비는 custom-items.js에서 만든다. |
| `fixer.js` | 해결사 등급·의뢰·특색 | 의뢰 유형·위험도·공적, 등급 승급 및 특색 이명 생성. 기존 사무소는 offices.js에서 확인. |
| `offices.js` | 해결사 사무소 | 사무소 목록, 가입·자격 및 사건. 운영 기능은 management.js. |
| `management.js` | 사무소 등 소속 운영 | 직원 고용·관리·의뢰 위임·성과·승급, 운영 UI. 일반 콘텐츠 작성 시 건드릴 필요 없음. |
| `oracle.js` | 검지 신탁대행자와 카두세우스 | 신탁 승계·획득 조건·카두세우스의 형태/공격/변신 기술/승계 연출. |
| `thyrsus.js` | 특수 무기 티르소스 | 카드 덱과 지령 해석/공격/카드별 연계 및 조커 연출·UI. |
| `chrysolyre.js` | 특수 무기 크뤼소뤼르 | 악보·조율·공명 공격·받아내기/전용 전투 UI. |

### 그래픽·스킬 연출

| 파일 | 역할 | 수정할 때 참고 |
|---|---|---|
| `enemy-skills.js` | 적 고유 스킬·패시브 동작 | 적 ID별 특성/발동 조건·공격 속도 보정·피해·회복·상태 UI. |
| `enemy-effects.js` | 적 스킬 시각 효과 | 적 특수 스킬 애니메이션·시각 자료·미리보기. |
| `weapon-effects.js` | 아군 스킬 시각 효과 | 고유 스킬 이름에 대응하는 이펙트와 미리보기. 수치/판정은 equipment.js/battle.js에서 처리. |
| `enemy-sprites.js` | 적 캐릭터 SVG | 적 ID·외형 스타일·무기 표현·미리보기. 기존 데이터가 없으면 기본 외형 사용. |
| `player-sprites.js` | 아군 캐릭터 SVG | 소속/직위 복장, 손 위치, 무기 레이어, 미리보기. |
| `player-weapons.js` | 아군 무기 SVG와 손 좌표 | 무기별 SVG, (0,0) 손잡이 중심, 좌우 손 및 대형 양손 무기 끌기, 특수 사슬, 무기 미리보기. |

## 6. 로딩 순서와 수정 원칙

- index.html에서 기존 스크립트를 순서대로 로드한다. 전역 데이터(gear, events, workshops 등)를 여러 파일이 공유한다.
- 두 제작용 파일은 기존 데이터 정의와 balance.js 뒤, game.js 앞에 위치한다. battle.js가 marketWeaponRates를 복사하기 전에 등록한다.
- 새 콘텐츠는 기존 엔진 수정이 필요 없으면 제작용 파일에 추가한다. 특수 효과 자체를 새로 구현할 때만 엔진/전용 시스템 파일을 수정한다.
- 새 ID를 등록하는 작업과 기존 ID의 수치를 수정하는 작업은 구별한다. 기존 장비의 값은 balance.js에서 재설정되는지 확인한다.
- 사용자 저장 키는 이전 버전과 같은 city-rpg-v1을 유지한다. 중요한 세이브는 미리 백업한다.

## 키워드 부여 시스템 (v1.47.3)
기존 무기 및 적의 기본 키워드 부여량은 **keywords.js** 상단에서 조정한다.
신규 장비는 **custom-items.js**에서 직접 keywordRules 배열을 작성한다.
스킬은 skill()의 효과 객체 안에 동일한 keywordRules 배열을 작성한다.
직위별 의리사슬은 revenge.js, 소지 스킬은 pinky.js, 신탁단말기 카드는 thyrsus.js에도 개별 설정이 있다.

```js
keywordRules: [
    {keyword:'출혈', power:3, count:1}, // 매 명중 시 부여
    {keyword:'파열', power:4, count:2, every:3}, // 3회 명중마다
    {keyword:'화상', power:2, count:1, chance:40}, // 명중 시 40% 확률
    {keyword:'호흡', power:3, count:1, every:2}, // 자신에게, 2회 명중마다
    {keyword:'침잠', power:4, count:1, drain:{resource:'sp',amount:5}},
    {keyword:'진동', power:6, count:2},
    {burst:true,every:3}
]
```

| 필드 | 기능 |
|---|---|
| keyword | 출혈 / 화상 / 진동 / 파열 / 침잠 / 호흡 / 충전 |
| power | 위력(정수, 0 가능, 누적 최대 30) |
| count | 횟수(정수, 생략 시 1, 누적 최대 8). 충전은 횟수 없음 |
| every | 해당 공격원의 명중 횟수 주기, 생략하면 매 명중 |
| chance | 0~100 발동 확률(%), 생략하면 100% |
| target | 'self' 자신 / 'enemy' 상대. 호흡·충전 기본 자신, 그 외 상대 |
| when | 추가 조건 객체. 모든 조건 동시 충족 필요 |
| drain | 발동 시 자원을 실제 차감. 부족하면 해당 규칙 미발동 |
| burst | true면 대상에게 진동폭발(횟수 1 차감). 단독 또는 다른 키워드와 사용 |

when 예: `{targetHpBelow:.5, selfSpBelow:.3, targetKeyword:{keyword:'화상',power:5,count:1}}`
(대상 체력 50% 이하, 자신 정신력 30% 이하, 대상 화상 위력 5/횟수 1 이상).
`selfHpBelow`, `targetSpBelow`, `selfKeyword`도 지원한다.
drain 예: `{resource:'count',keyword:'화상',amount:2}` 대상 화상 횟수 2 소모.
`{target:'self',resource:'power',keyword:'충전',amount:5}` 자신 충전 위력 5 소모.
`resource:'sp'`는 정신력, `resource:'hp'`는 HP 직접 차감(보호막/저항과 별개).
규칙은 배열 앞에서부터 실행하므로 앞 규칙의 부여나 소모가 다음 규칙의 조건에 영향을 준다.
위력 또는 횟수만 부여할 수 있으나 기존 스택이 없어 양쪽 모두 양수가 되지 않으면 활성화되지 않는다. 충전 예외.
기존 kw/extra는 호환용이며, power/kwCount 생략 시 1/1. 신규 작성에는 keywordRules 권장.

진동폭발은 burst 지정 공격만 가능. 기본 경직 시간은 진동 위력 × 2/30초 × 진동 내성.
진동 횟수만 1 감소하며, 횟수 0일 때 상태 제거. 자동 폭발 없음.
공격 명중률은 75% + 25% × 현재 전투 SP/최대 전투 SP. 회피는 별도.
직접 피해 스킬도 명중 판정. 순수 버프·직접 정신력 차감·지속 피해 등은 판정 제외.
호흡 치명타 확률은 위력당 5%p 및 장비 치명타 확률 합산, 상한 100%.
치명타가 명중할 때만 호흡 횟수 1 소모. 기본 공격 1타당 부여 횟수 최대 1(여러 규칙 합산); 고유 스킬 제외.
기존 파열·침잠의 소비 타이밍(기본 공격/전용 첫 타격)은 유지.
개발자 모드의 인카운트·전투 → 키워드 테스트에서 실제 규칙의 보조 테스트 가능.


## v1.47.4 스킬 개편
새로운 스킬 제작법은 **SKILL_GUIDE.md**에 상세히 정리했다. 이전 skill() 형식은 호환용이며 신규 콘텐츠는 combatSkill({name,cd,trigger,condition,costs,effects})를 권장한다. 기존 스킬 수정은 skill-presets.js, 신규 장비와 적은 custom-items.js에서 작성한다.

## v1.47.5 협회와 의뢰 확장
새 의뢰 유형, 비공개 의뢰, 유적 단계, 협회별 스카웃 가중치는 ASSOCIATION_GUIDE.md 참고.

## v1.47.6 협회 인사 및 의뢰 발령
ASSOCIATION_GUIDE.md의 v1.47.6 항목에서 등급표, 공적, 협회별 발령 유형, 테스트 방법을 확인할 수 있다.

## v1.47.7 협회 정기 급여
associations.js의 `associationSalaryRates`에서 과별 분기 급여와 `associationHeadSalaryMultiplier`에서 부장 배율을 조정한다. 지급은 life.js의 분기 결산에서 처리한다. 자세한 규칙은 ASSOCIATION_GUIDE.md 참조.

## v1.47.8 츠바이 전담 보호
제식 장비 및 새로운 전담 보호 시스템의 상세 제작 방식은 ZWEI_GUIDE.md 참고.


### 츠바이 전담 보호 확장 (v1.47.9)
- `zwei.js`의 단계별 사건 풀과 위험도별 대비 기준을 변경하면 새 보호 계약에 적용된다. 단계별 변형 인덱스는 계약에 저장되므로 기존 항목 순서나 ID는 가급적 유지한다.
- `debugMode()`의 츠바이 테스트에서 위험도와 단계, 세부 변형을 선택해 확인할 수 있다. 자세한 사용법은 ZWEI_GUIDE.md를 참고한다.


### 협회 1과 진입 연출 (v1.47.10)
- `associations.js`의 `associationSectionEntryScene`에 협회별 장면 함수를 등록한다. 승진/스카웃의 실제 발령 시에만 호출되며, 기존 1과 소속 상태를 불러오거나 부장으로 바뀔 때는 호출되지 않는다.
- `zwei.js`의 `zweiAscensionEmblem()`, `zweiAscensionScene()`이 SVG와 대화상자 작성 예시다. 장면 함수는 미리보기에서도 쓰므로 게임 상태 변경을 넣지 않는다.
- `style.css` 끝부분의 --ceremony-eyebrow, --ceremony-rank, --ceremony-caption 변수로 모든 승진 연출의 세 텍스트 크기를 함께 설정한다.
