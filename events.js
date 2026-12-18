// ============================================================
// events.js — 기본 데이터 저장소
// gear(아이템), enemies(적), enemyRates(적 초당 공격 횟수), events(이야기 장면)의 최초 정의. 일부 값은 뒤 파일에서 덮어쓴다. 기존 기본 아이템/적을 찾을 때 참고하고 새 것은 custom-items.js에 추가한다.
// 제작용 안내: CREATOR_GUIDE.md 참고
// ============================================================

// 적 ID별 초당 기본 공격 횟수. 0.5는 2초에 1회.
const enemyRates = {thug: 1.1, guard: .75, agent: 1, echo: .85, iron: .65, flame: 1.2, shi: 1.6};
// 모든 아이템은 고유 ID를 키로 갖는 객체다. 초기 정의이므로 다른 파일의 덮어쓰기 여부를 확인한다.
const gear = {
    knife: {name: '낡은 단검', atk: 3, price: 0},
    blade: {name: '공방제 장검', atk: 9, price: 12000},
    hammer: {name: '충격 망치', atk: 15, price: 26000},
    coat: {name: '낡은 코트', def: 1, price: 0},
    armor: {name: '강화 방호복', def: 6, price: 15000},
    implant: {name: '근력 강화 시술', atk: 5, price: 22000},
    med: {name: '회복제', price: 2500},
    tea: {name: '안정제', price: 2000},
    pass: {name: '구역 통행증', price: 0}
};
// 적 ID별 이름/전투 HP/공격력. 후속 Object.assign 및 balance.js의 최종 조정도 확인한다.
const enemies = {
    thug: {name: '골목의 습격자', hp: 32, atk: 8},
    guard: {name: '무장 경비', hp: 48, atk: 12},
    agent: {name: '회수 담당자', hp: 65, atk: 15},
    echo: {name: '기록의 잔향', hp: 90, atk: 18}
};
// 인카운트 장면 목록. 여기에 넣는 것만으로 일반 무작위 등장 대상이 되는 것은 아니다.
const events = [
    {
        id: 'bag',
        title: '비에 젖은 가방',
        story: '빗물이 골목을 타고 흐른다. 쓰러진 남자가 가방을 끌어안고 있다. 당신을 본 그는 입술을 움직인다.\n“기록을… 사무소에.”',
        choices: [
            {text: '남자를 돕는다', next: 'bagHelp', fx: {hp: -5} },
            {text: '가방을 조사한다', next: 'bagLook', req: {stat: '관찰', min: 2} },
            {text: '지나간다', result: '당신은 발걸음을 돌렸다.'}
        ]
    },
    {
        id: 'bagHelp',
        title: '비에 젖은 가방',
        story: '남자는 당신에게 작은 기록 조각을 건넨다. 누군가가 이 기록을 찾고 있다는 말만 남긴다.',
        choices: [{text: '기록을 보관한다', result: '기록을 확보했다.', fx: {flag: 'clueA', money: 2500} }]
    },
    {
        id: 'bagLook',
        title: '비에 젖은 가방',
        story: '가방의 잠금쇠를 열자 젖은 천 사이에서 통행증이 드러난다. 그 아래에는 작은 기록 조각이 끼워져 있다. 겉보기에는 흔한 물건들이지만 남자가 쓰러지면서까지 가방을 놓지 않았던 이유가 있을 것이다.',
        choices: [{
            text: '기록과 통행증을 챙긴다',
            result: '물건을 챙겼다.',
            fx: {flag: 'clueA', item: 'pass'}
        }]
    },
    {
        id: 'ambush',
        title: '골목의 통행료',
        story: '골목의 폭이 좁아지는 곳에서 두꺼운 외투를 입은 자가 길을 막는다. 그는 당신의 얼굴보다 허리춤과 주머니를 먼저 살핀다. 뒤쪽으로는 지나온 길이 이어져 있다.\n“지나가려면 돈을 내.”\n그는 마치 오래전부터 이 길의 주인이었던 것처럼 말한다.',
        choices: [
            {text: '맞서 싸운다', battle: 'thug', fx: {money: 4500} },
            {
                text: '통행료를 낸다',
                req: {money: 1500},
                result: '그는 길을 비켜 주었다.',
                fx: {money: -1500}
            },
            {text: '협상한다', req: {stat: '협상', min: 2}, result: '그는 귀찮다는 듯 물러났다.', fx: {} },
            {text: '다른 길로 간다', result: '먼 길을 돌아갔다.', fx: {sp: -5} }
        ]
    },
    {
        id: 'office',
        title: '사무소의 일거리',
        story: '작은 사무소의 책상에는 처리되지 않은 의뢰서가 쌓여 있다. 직원은 그중 한 장을 꺼내 분실된 서류를 찾아 달라고 부탁한다. 그는 서류의 내용보다 그것이 제때 돌아오지 않았다는 사실을 더 걱정하는 눈치다. 다른 단기 일거리도 남아 있다고 덧붙인다.',
        choices: [
            {
                text: '의뢰를 맡는다',
                result: '장기 의뢰를 수락했다. 11구의 연락책을 찾아야 한다.',
                req: {notFlag: 'contract'},
                fx: {flag: 'contract'}
            },
            {text: '단기 심부름을 한다', result: '서류를 전달했다.', fx: {money: 3500} },
            {text: '거절한다', result: '사무소를 나왔다.'}
        ]
    },
    {
        id: 'contact',
        title: '연락책',
        story: '낡은 공중전화의 수화기는 제자리에 걸려 있지만 선은 오래전에 끊어진 듯하다. 그 옆에 서 있던 연락책이 당신을 알아보고 주변을 살핀다. 그는 지나가는 사람들의 발소리가 멀어질 때까지 기다렸다가 낮은 목소리로 말을 건다.',
        choices: [
            {
                text: '의뢰의 증거를 받는다',
                req: {flag: 'contract', notFlag: 'clueB'},
                result: '두 번째 기록 조각을 받았다.',
                fx: {flag: 'clueB'}
            },
            {
                text: '소문을 구입한다',
                req: {money: 1000},
                result: '도시 곳곳에서 기록이 사라지고 있다고 한다.',
                fx: {money: -1000}
            },
            {text: '떠난다', result: '연락책과 헤어졌다.'}
        ]
    },
    {
        id: 'wing',
        title: '회수 명령',
        story: '날개의 하청 직원이 봉인된 상자를 회수해 달라고 한다. 상자 안에서 희미한 진동이 느껴진다.',
        choices: [
            {
                text: '상자를 전달한다',
                result: '보수를 받았지만 불쾌한 감각이 남았다.',
                fx: {money: 6500, sp: -10}
            },
            {text: '상자를 조사한다', next: 'wingOpen', req: {stat: '관찰', min: 2} },
            {text: '거절한다', result: '직원은 당신의 이름을 기록했다.', fx: {} }
        ]
    },
    {
        id: 'wingOpen',
        title: '회수 명령',
        story: '봉인 아래에는 작은 기록 장치가 놓여 있다. 희미한 진동은 기계의 소음만이 아니었다. 서로 다른 사람들의 목소리가 끊어졌다 이어지기를 반복한다. 당신은 잠시 귀를 기울이다가 이 상자가 왜 회수 대상이 되었는지 생각한다.',
        choices: [{text: '기록을 복사한다', result: '세 번째 기록을 얻었다.', fx: {flag: 'clueC', sp: -12} }, {text: '닫는다', result: '상자를 내려놓았다.'}]
    },
    {
        id: 'assoc',
        title: '협회의 시험',
        story: '훈련장 바닥에는 오래된 발자국과 무기가 스친 흔적이 남아 있다. 협회 소속 해결사는 당신의 장비를 훑어본 뒤 가볍게 대련해 보겠느냐고 묻는다. 그는 승패보다 상대의 움직임을 읽는 것이 중요하다고 말하며 훈련장 안쪽을 가리킨다.',
        choices: [
            {text: '훈련 대련', battle: 'guard', fx: {money: 5000} },
            {text: '훈련을 관찰한다', result: '전투의 기본을 배웠다.', fx: {} },
            {text: '떠난다', result: '훈련장을 나왔다.'}
        ]
    },
    {
        id: 'rest',
        title: '잠시의 정적',
        story: '폐업한 가게의 간판은 글자가 반쯤 지워져 있다. 처마 아래로 들어서자 거리의 소음이 조금 멀어진다. 아무도 당신에게 일을 맡기거나 돈을 요구하지 않는다. 벽에 등을 기대고 잠시 숨을 고를 만한 자리다.',
        choices: [
            {text: '잠시 쉰다', result: '숨을 고르고 상처를 정리했다.', fx: {hp: 15, sp: 12} },
            {text: '주변을 수색한다', result: '버려진 회복제를 발견했다.', fx: {item: 'med'} },
            {text: '계속 걷는다', result: '다시 거리로 나섰다.'}
        ]
    },
    {
        id: 'final',
        title: '기록 보관소',
        story: '세 조각이 하나의 주소를 가리킨다. 보관소의 문이 열리자 수많은 목소리가 밀려온다. 회수 담당자가 당신의 앞을 가로막는다.',
        choices: [
            {text: '기록을 지키기 위해 싸운다', battle: 'agent', next: 'finalChoice', fx: {} },
            {text: '협상으로 통과한다', req: {stat: '협상', min: 4}, next: 'finalChoice'},
            {text: '기록을 넘긴다', result: '당신은 살아남았지만 기록은 사라졌다.', fx: {ending: '침묵의 대가'} }
        ]
    },
    {
        id: 'finalChoice',
        title: '기록의 마지막 페이지',
        story: '장치가 당신에게 묻는다. 이 목소리들을 어떻게 할 것인가?',
        choices: [
            {
                text: '기록을 공개한다',
                result: '도시의 작은 균열에 목소리가 울려 퍼졌다.',
                fx: {ending: '남겨진 목소리'}
            },
            {
                text: '기록을 파괴한다',
                result: '누구도 다시 이 장치를 이용하지 못할 것이다.',
                fx: {ending: '잿빛 새벽'}
            },
            {
                text: '기록을 품고 나아간다',
                req: {flag: 'ego'},
                battle: 'echo',
                result: '당신은 목소리를 짊어지고 자신의 길을 선택했다.',
                fx: {ending: '자신의 이름'}
            }
        ]
    }
];
// 각 구역 초기 이야기 생성에 쓰이는 지역 명칭.
const districtHooks = [
    '검문소',
    '고가도로',
    '폐공장',
    '시장',
    '주거 골목',
    '운송 창고',
    '공방 거리',
    '지하 통로',
    '사무소 거리',
    '폐역',
    '상업 거리',
    '연구 시설 외곽',
    '수로',
    '숙박 거리',
    '정비 구역',
    '광장',
    '물류 터미널',
    '폐건물',
    '노점 거리',
    '외곽 도로',
    '보급소',
    '고층 건물 아래',
    '환승 통로',
    '격리 시설 외곽',
    '철거 현장',
    '도시 경계'
];
for (let i = 1; i <= 26; i++) events.push({
    id: 'district' + i,
    title: i + '구의 ' + districtHooks[i - 1],
    story: `${i}구의 ${districtHooks[i-1]}에 도착했다. 현지 주민이 분실된 물자를 찾아 달라고 한다. 주변에는 낯선 발자국이 남아 있다.`,
    choices: [
        {text: '물자를 찾아준다', result: '주민은 작은 보수를 건넸다.', fx: {money: 1800 + i * 100} },
        {text: '발자국을 추적한다', battle: i > 15 ? 'guard': 'thug', fx: {money: 2500 + i * 100} },
        {text: '지나간다', result: '당신은 길을 계속 걸었다.'}
    ]
});
Object.assign(
    gear,
    {
        fire: {name: '발열검', atk: 13, price: 18000, type: '참격', kw: '화상'},
        shock: {name: '전기 충격봉', atk: 11, price: 14000, type: '타격', kw: '충전'},
        rapier: {name: '공방제 레이피어', atk: 12, price: 16000, type: '관통', kw: '호흡', extra: '파열'},
        mind: {name: '정신 교란 무기', atk: 10, price: 15000, type: '타격', kw: '침잠'}
    }
);
Object.assign(gear.knife, {atk: 8, type: '관통', kw: '출혈'});
Object.assign(gear.blade, {atk: 14, type: '참격', kw: '출혈'});
Object.assign(gear.hammer, {atk: 17, type: '타격', kw: '진동'});
Object.assign(
    enemies,
    {
        thug: {name: '골목의 습격자', hp: 65, atk: 12, kw: '출혈'},
        guard: {name: '츠바이 협회 해결사', hp: 90, atk: 16, res: {참격: .6, 관통: 1.4}, trait: 'guard'},
        agent: {name: '회수 담당자', hp: 125, atk: 23, res: {화상: .5}, kw: '충전'},
        echo: {name: '기록의 잔향', hp: 150, atk: 24, res: {침잠: .3, 파열: 1.5}, kw: '침잠'},
        iron: {name: '철의 형제 조직원', hp: 90, atk: 17, res: {화상: .4, 출혈: .4, 타격: 1.5}, kw: '진동'},
        flame: {name: '화염 공방 용병', hp: 85, atk: 17, res: {화상: .2, 침잠: 1.5}, kw: '화상'},
        shi: {name: '시 협회 해결사', hp: 80, atk: 16, trait: 'rage', kw: '출혈'}
    }
);
for (let i = 1; i <= 26; i++) {
    const c = events.find(e => e.id === 'district' + i).choices[1];
    c.battle = ['thug', 'iron', 'flame', 'shi', 'guard'][i % 5]
}
