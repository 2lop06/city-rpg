// ============================================================
// fingers.js — 손가락 공통 설정
// 손가락 조직의 이름·직위·규율·탈퇴 이야기. 직위 ID는 0부터 시작한다.
// 제작용 안내: CREATOR_GUIDE.md 참고
// ============================================================

// Shared faction templates; local characters and branches can be added by district.
// 각 손가락의 조직 이름과 직위·특성 정의.
const fingers = {
    thumb: {
        name: '엄지',
        job: '조직원',
        ranks: ['솔다토', '카포', '언더보스', '대부'],
        theme: '위계와 예절',
        intro: '상급자에 대한 예절과 명령 준수를 요구하는 엄지의 연락책을 만났다.',
        task: '상급자의 물자 전달 명령',
        detail: '정해진 절차에 따라 물자를 전달한다.'
    },
    index: {
        name: '검지',
        job: '조직원',
        ranks: ['수행자', '대행자', '신탁대행자'],
        theme: '지령',
        intro: '검지의 연락책이 지령을 따르는 삶에 대해 이야기한다.',
        task: '도착한 지령',
        detail: '지정된 장소에 봉투를 전달한다.'
    },
    middle: {
        name: '중지',
        job: '조직원',
        ranks: ['작은아우', '큰아우', '작은형님/누님', '큰형님/누님'],
        theme: '가족과 복수',
        intro: '중지의 조직원이 가족의 결속과 원한에 대해 이야기한다.',
        task: '가족의 부탁',
        detail: '동료의 물품을 되찾는 일을 돕는다.'
    },
    ring: {
        name: '약지',
        job: '조직원',
        ranks: ['스튜던트', '도슨트', '마에스트로'],
        theme: '예술',
        intro: '약지의 연락책이 작품과 예술적 성취에 대해 이야기한다.',
        task: '작품의 준비',
        detail: '작품에 필요한 재료를 조사한다.'
    },
    pinky: {
        name: '소지',
        job: '조직원',
        ranks: ['조직원', '간부'],
        theme: '비밀스러운 활동',
        intro: '정체를 드러내지 않는 소지의 연락책이 접근한다.',
        task: '봉인된 연락',
        detail: '내용을 알 수 없는 봉투를 전달한다.'
    }
};
for (const[id, f] of Object.entries(fingers)) {
    affiliations[id] = {...f, common: true};
    events.push(
        {
            id: 'join_' + id,
            title: f.name + '의 연락책',
            story: f.intro,
            choices: [
                {
                    text: '가입한다',
                    req: {join: id},
                    fx: {join: id},
                    activity: 15,
                    result: f.name + '의 일원이 되었다.'
                },
                {text: '거절한다', activity: 5, result: '연락책과 헤어졌다.'}
            ]
        },
        {
            id: 'job_' + id,
            title: f.task,
            story: f.detail,
            choices: [
                {
                    text: '업무를 맡는다',
                    fx: {money: 3500, trust: 1},
                    activity: 20,
                    result: '업무를 마치고 보수를 받았다.'
                },
                {text: '이번에는 거절한다', activity: 5, result: '자리에서 떠났다.'}
            ]
        },
        {
            id: 'job2_' + id,
            title: f.name + '의 모임',
            story: f.theme + '에 관한 이야기를 나누는 자리에 초대받았다.',
            choices: [
                {
                    text: '참석한다',
                    fx: {trust: 1},
                    activity: 10,
                    result: '조직의 문화를 조금 더 이해하게 되었다.'
                },
                {text: '떠난다', activity: 5, result: '거리를 걸었다.'}
            ]
        }
    );
}

// Departure events are addressable but never added to the random encounter pool.
// 각 소속을 떠날 때 나오는 내용.
const departureStories = {
    office: '사무소의 책임자가 남은 의뢰와 장비를 확인하며 당신의 퇴사 의사를 묻는다.',
    workshop: '공방장이 작업대 앞에서 마지막으로 당신의 결정을 확인한다.',
    company: '관리자가 퇴직 서류를 내밀고 사원증 반납을 요청한다.',
    thumb: '상급자가 당신을 불러 조직을 떠나겠다는 말의 무게를 알고 있느냐고 묻는다.',
    index: '연락책은 당신이 지령을 따르는 삶을 그만두겠다는 말을 조용히 듣는다.',
    middle: '동료가 가족을 떠나려는 이유를 묻는다.',
    ring: '공방의 선배가 당신이 더 이상 작품 활동에 참여하지 않을 것인지 확인한다.',
    pinky: '연락책이 당신의 결정을 다시 한번 확인한다.'
};
for (const[id, a] of Object.entries(affiliations)) {
    events.push({
        id: 'leave_' + id,
        title: a.name + ' — 떠나는 길',
        story: departureStories[id] || '책임자에게 소속을 떠나겠다는 뜻을 전한다.',
        activity: 5,
        choices: [
            {text: '탈퇴 의사를 확정한다', fx: {leave: id}, result: a.name + '에서 떠났다.'},
            {text: '생각을 바꾼다', result: '당신은 소속에 남기로 했다.'}
        ]
    });
}
