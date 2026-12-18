// ============================================================
// districts.js — 구별 특화 콘텐츠
// 현재 구현 구역과 구역별 사건 목록. 새 K사 일반 사건은 gate.district: 11로도 등록 가능.
// 제작용 안내: CREATOR_GUIDE.md 참고
// ============================================================

// Only implemented districts are selectable. Future districts own their encounter pools and rules.
// 지역별 둥지/뒷골목 인카운트 ID와 이름. 현재 11구만 구현.
const districts = {
    11: {
        name: 'K사',
        backstreet: ['kCourier', 'kClinic'],
        nest: ['kCheckpoint', 'kSupply'],
        rules: {}
    }
};
const playableDistricts = () => Object.keys(districts).map(Number);

function normalizeDistrict() {
    if (!districts[s.region]) {
        s.region = 11;
        s.zones.area = 'backstreet';
    }
    s.destination = null;
    s.travel = 0;
    s.unlocked = [s.region];
}

// 현재 위치의 지역 사건 ID 목록.
function districtPool() {
    return districts[s.region][s.zones.area === 'nest' ? 'nest': 'backstreet'];
}

events.push(
    {
        id: 'kCourier',
        title: '녹색 상자의 배달',
        story: '골목 벽에 붙은 공고는 빗물에 가장자리가 말려 있었다. 진료소로 보급품을 옮길 사람을 구한다는 내용이다. 공고 아래에는 녹색 상자가 쌓여 있고, 담당자는 손목시계를 확인하며 지나가는 사람들을 살핀다. 상자 하나가 옮겨질 때마다 진료소의 누군가는 조금 덜 기다려도 될 것이다.',
        choices: [
            {text: '배달을 돕는다', activity: 15, fx: {money: 2300}, result: '진료소에 물자를 전달했다.'},
            {text: '지나간다', activity: 5, result: '골목을 따라 걸었다.'}
        ]
    },
    {
        id: 'kClinic',
        title: '골목의 진료소',
        story: '진료소의 문이 열릴 때마다 소독약 냄새가 골목으로 흘러나온다. 부상자들은 저마다 아픈 곳을 감싸고 순서를 기다린다. 직원은 남은 붕대를 세다가 다시 처음부터 세기 시작한다. 물건이 부족한 것도 문제지만, 그것을 정리할 손조차 부족해 보인다.',
        choices: [
            {
                text: '정리를 돕는다',
                activity: 15,
                fx: {money: 1500, item: 'med'},
                result: '직원이 보수와 회복제를 건넸다.'
            },
            {text: '떠난다', activity: 5, result: '길을 계속 걸었다.'}
        ]
    },
    {
        id: 'kCheckpoint',
        title: '보급 시설의 검문',
        story: '보급 시설의 유리문 너머로 녹색 표식이 붙은 상자들이 보인다. 경비원은 앞사람의 허가증을 확인한 뒤 정확히 같은 동작으로 당신에게 손을 내민다. 이곳에서는 사정이나 표정보다 서류에 적힌 한 줄이 더 많은 것을 결정한다.',
        choices: [{text: '허가를 제시한다', activity: 5, result: '검문을 통과했다.'}]
    },
    {
        id: 'kSupply',
        title: '보급 창고의 일손',
        story: '창고 안에는 번호가 붙은 상자들이 선반 끝까지 늘어서 있다. 담당자는 두꺼운 목록을 펼쳐 보이며 실제 수량과 기록을 맞춰 줄 사람이 필요하다고 한다. 눈에 띄는 일은 아니지만, 숫자 하나가 어긋나면 필요한 물자가 엉뚱한 곳으로 갈 수도 있다.',
        choices: [
            {text: '일을 맡는다', activity: 20, fx: {money: 3400}, result: '물자 목록을 정리했다.'},
            {text: '거절한다', activity: 5, result: '창고를 떠났다.'}
        ]
    }
);
