// ============================================================
// custom-encounters.js — 신규 인카운트 제작 공간
// ============================================================
// 예제는 주석으로 비활성화되어 있다. 사용할 예제의 /* 와 */ 를 삭제한다.
// 새 ID는 절대로 다른 사건과 중복되지 않아야 한다.
// root({...}) : 일반 무작위 사건 후보 등록
// put({...})  : 장면 ID만 등록(후속/연계/예약 사건, 단독 추첨 X)
// gate : 사건이 등장할 조건 / req : 개별 선택지를 누를 조건
// fx : 실행 결과 / next : 이어질 사건 ID / result : 실행 후 결과 문장
// story 및 result의 \n은 줄바꿈, \n\n은 문단 구분.

// [1] 단일 장면 — 어느 위치에서나 무작위로 발생
/*
root({
    id: 'customLostReceipt',
    title: '젖은 영수증',
    gate: {},                           // 조건 없음. 아래 [2]의 조건을 조합할 수 있다.
    weight: 2,                          // 상대 추첨 가중치, 절대 확률이 아님
    activity: 10,                       // 기본 활동량 소모
    story: '수리점 앞의 손님이 젖은 영수증을 바라보고 있다.\n잉크가 물에 번져 날짜를 읽기 어려워졌지만, 그는 종이를 버리지 못하고 있었다.',
    choices: [
        {
            text: '영수증의 내용을 알아본다',
            req: {stat: 'int', min: 6},  // 지력 6 이상일 때만 가능
            fx: {money: 1200},          // 소지금 1,200안 증가
            result: '손님은 거래 기록을 다시 확인할 수 있었다. 감사의 뜻으로 사례금을 건넸다.'
        },
        {
            text: '그냥 지나간다',
            activity: 5,                // 이 선택의 소모량으로 최종 비용 변경
            result: '당신은 조용히 거리를 지나갔다.'
        }
    ]
});
*/

// [2] 분기형 사건 — 첫 장면은 root, 후속 장면은 put으로 등록
/*
root({
    id: 'customDelivery',
    title: '작은 소포',
    gate: {area: 'backstreet', district: 11, once: true},
    weight: 2,
    activity: 10,
    story: '배달부가 작은 상자를 내밀며 잠시 물건을 맡아 달라고 부탁한다.',
    choices: [
        {text: '부탁을 들어본다', next: 'customDeliveryTalk'},
        {text: '거절한다', result: '당신은 다시 걸음을 옮겼다.'}
    ]
});

put({
    id: 'customDeliveryTalk',
    title: '작은 소포',
    story: '상자의 수취인은 근처 공방의 주인이라고 한다. 배달부는 약속된 시간까지 다른 일을 마쳐야 한다며 난처한 표정을 지었다.',
    choices: [
        {
            text: '소포를 전달한다',
            activity: 15,
            fx: {money: 1800, flag: 'customDelivered'},
            result: '공방 주인은 물건을 확인한 뒤 약속된 보수를 건넸다.'
        },
        {
            text: '직접 가도록 설득한다',
            test: {stat: 'cha', target: 5, base: 60, step: 8},
            result: '배달부는 당신의 말을 듣고 스스로 일을 마무리하기로 했다.',
            fx: {sp: 3},
            fail: {
                result: '배달부는 실망한 표정으로 떠났다.',
                fx: {sp: -3}
            }
        }
    ]
});
*/

// [3] 전투 사건 — 승리 후 효과/결과/next, 패배·도주 시 failFx
/*
root({
    id: 'customAlleyFight',
    title: '막힌 통로',
    gate: {area: 'backstreet'},
    weight: 1,
    story: '골목의 끝에서 낯선 자가 길을 가로막았다.',
    choices: [
        {
            text: '맞서 싸운다',
            battle: 'thug',             // enemies에 등록된 적 ID
            activity: 15,
            fx: {money: 2500, item: 'med'},
            result: '당신은 통로를 지나며 떨어진 회복제를 주웠다.',
            failFx: {sp: -5}           // 패배/도주 공통 추가 효과(기본 HP 감소 외)
        },
        {
            text: '우회한다',
            fx: {sp: -2},
            result: '먼 길을 돌아갔다.'
        }
    ]
});
*/

// [4] 몇 분기 뒤 이어지는 연계 사건 — schedule은 지정한 미래 분기부터 등장 가능
/*
root({
    id: 'customLetter',
    title: '나중을 기약한 편지',
    gate: {once: true},
    weight: 1,
    story: '낯선 사람이 작은 편지를 맡기며 두 분기 뒤에 만나자고 말한다.',
    choices: [
        {
            text: '받아둔다',
            fx: {
                flag: 'customLetterAccepted',
                schedule: {id: 'customLetterReturn', delay: 2}
            },
            result: '당신은 편지를 보관했다.'
        },
        {text: '거절한다', result: '편지를 돌려주었다.'}
    ]
});
put({
    id: 'customLetterReturn',
    title: '돌아온 편지',
    gate: {area: 'backstreet', flag: 'customLetterAccepted'},
    story: '거리에서 지난번 편지를 맡긴 사람과 마주쳤다.',
    choices: [
        {text: '편지를 돌려준다', fx: {money: 1200}, result: '그는 사례금을 건넸다.'}
    ]
});
*/

// [5] 특정 소속/직위/구역에서 등장하는 사건
/*
root({
    id: 'customThumbDuty',
    title: '정리되지 않은 보고서',
    gate: {member: 'thumb', exactRank: 0, area: 'backstreet'},
    weight: 1,
    story: '상급자는 서류철을 내밀며 기록을 정리하도록 지시한다.',
    choices: [
        {
            text: '지시대로 정리한다',
            activity: 10,
            fx: {money: 2000, merit: 1},
            result: '보고서를 제출했다. 공적을 인정받았다.'
        }
    ]
});
*/

// gate 예시:
// {area: 'nest'}                          둥지 전용
// {district: 11}                         K사(11구) 전용
// {member: 'index', rank: 1}              검지 대행자 이상(일반 사회 소속 기준)
// {member: 'ring', exactRank: 1}          약지 도슨트만
// {free: true, job: '무직'}               현재 소속이 없는 무직
// {age: 18}                              18세 이상
// {once: true}                           해당 root 사건이 한 번 등장하면 제외
// {flag: 'customDelivered'}              해당 기록 필요
// {notFlag: 'customDelivered'}           해당 기록이 없어야 함
//
// req 예시:
// {money: 1000}                          소지금 검사만 함. 차감은 fx.money:-1000
// {item: 'med'}                          보유 여부 검사만 함. 소비는 별도 구현 필요
// {stats: {str: 7, agi: 6}}               근력 7 이상 AND 민첩 6 이상
// {notFlag: 'customDelivered'}            기록 미보유
//
// fx 예시:
// {hp: -5, sp: 10, money: 1500}           일반 체력 -5, 정신력 +10, 돈 +1500
// {item: 'med'}                           아이템 1개 지급
// {flag: 'customDelivered'}               해당 플래그를 true로 설정
// {stats: {int: 1}}                       지력 영구 성장 +1 (wil/int/cha만 가능)
// {merit: 1}                              일반 소속의 공적 추가(약지 별도)
// {journal: '작은 소포를 전달했다.'}      생활 일지 기록
//
// 주의: req는 누를 수 있을지 검사하고, test는 선택 후 성공/실패 판정.
// test 실패 시 fail 객체로 선택지 내용 전체를 대체하므로 필요한 효과/활동량을 적는다.
// failFx는 전투 패배 또는 도주 결과의 추가 효과이고 test.fail과 다르다.
// next에 넣는 ID는 반드시 등록되어 있어야 한다. next 대상의 gate는 직접 이동 시 검사하지 않는다.
// 활동량은 누적이 아니라 마지막으로 지정한 값이 사용되며 사건 종료 시 소모된다.

// 아래부터 자신의 인카운트 코드를 작성한다.
