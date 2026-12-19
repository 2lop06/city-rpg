// ============================================================
// offices.js — 해결사 사무소
// 사무소 목록, 가입·자격 및 사건. 운영 기능은 management.js.
// 제작용 안내: CREATOR_GUIDE.md 참고
// ============================================================

// Office membership is separate from personal fixer grade.
const officeNames = [
    ['황혼', '새벽길', '회색등불'],
    ['청람', '은빛길', '잔향'],
    ['철문', '백야', '유리벽'],
    ['흑우', '석양', '청동'],
    ['월영', '적철', '서릿길'],
    ['천칭', '백은', '검은별'],
    ['극광', '철의 맹세', '무명'],
    ['여명', '창공', '종언']
];
// 해결사 사무소별 이름·등급 및 가입 조건.
const officeCatalog = officeNames.flatMap((names, i) => names.map((n, j) => ({id: `o${8-i}_${j}`, name: n + ' 사무소', grade: 8 - i})));

function currentOffice() {
    return s.life.social.member === 'office' ? (officeCatalog.find(o => o.id === s.life.social.officeId) || officeCatalog[0]): null;
}

// 특정 사무소 입단 가능 여부.
function officeEligible(o) {
    return !joinReason('office') && o.grade >= Math.min(8, Math.max(1,(hasLicense() ? s.grade - 2: 8)));
}

function officeEffect(f) {
    const a = s.life.social;
    if (f.independent && !a.member && !directiveState().hunt) {
        if (!hasLicense()) {
            a.license = true;
            s.grade = 9;
            journalAdd('해결사 자격 취득');
        }
        syncOccupation();
        journalAdd('1인 사무소 개설');
    }
    if (f.officeJoin) {
        const o = officeCatalog.find(x => x.id === f.officeJoin);
        if (o && officeEligible(o)) {
            a.officeId = o.id;
            joinAffiliation('office');
        }
    }
    if (f.officeScout) s.life.officeScoutDay = s.day;
}

// 사무소의 전용 사건 발생 처리.
function officeAdvance() {
    if (!fixerActive() || fixerState().active || s.life.social.member || management().staff.length || s.day - (s.life.officeScoutDay ?? -20) < 20 || Math.random() >= .04) return false;
    const list = officeCatalog.filter(o => officeEligible(o) && o.grade <= s.grade);
    if (!list.length) return false;
    s.life.officeScoutDay = s.day;
    start('office_scout_' + list[Math.floor(Math.random() * list.length)].id);
    return true;
}

put({
    id: 'join_office',
    title: '해결사의 길',
    story: '해결사로 활동할 방법을 결정한다.',
    choices: [
        {text: '사무소에 들어간다', next: 'office_list'},
        {
            text: '1인 사무소를 연다',
            fx: {independent: true},
            activity: 10,
            result: '독립 해결사로 활동을 시작했다.'
        },
        {text: '다시 생각한다', next: 'careerHub'}
    ]
});
put({
    id: 'office_list',
    title: '사무소 알아보기',
    story: '사무소마다 요구하는 해결사 등급이 다르다. 희망하는 사무소 등급을 선택한다.',
    choices: [
        ...Array.from({length: 8},(_, i) => ({
            text: `${8-i}급 사무소`,
            next: `office_grade_${8-i}`,
            req: {officeGrade: 8 - i}
        })),
        {text: '돌아간다', activity: 0}
    ]
});
for (let g = 8; g >= 1; g--) put({
    id: 'office_grade_' + g,
    title: g + '급 사무소',
    story: '채용 중인 사무소의 명단이다.',
    choices: [
        ...officeCatalog.filter(o => o.grade === g).map(o => ({text: o.name, next: 'office_info_' + o.id, req: {office: o.id} })),
        {text: '다른 등급을 알아본다', next: 'office_list'},
        {text: '돌아간다', activity: 0}
    ]
});
for (const o of officeCatalog) {
    const accept = {
        text: o.name + '에 가입한다',
        req: {office: o.id},
        fx: {officeJoin: o.id},
        activity: 15,
        result: o.name + '의 해결사가 되었다.'
    };
    put({
        id: 'office_info_' + o.id,
        title: o.name,
        story: `${o.grade}급 사무소. 담당자가 채용 계약서를 내민다.`,
        choices: [accept, {text: '다른 사무소를 알아본다', next: 'office_list'}, {text: '돌아간다', activity: 0}]
    });
    put({
        id: 'office_scout_' + o.id,
        title: '사무소의 제안',
        story: `${o.name}(${o.grade}급)의 해결사가 찾아왔다. 당신의 활동을 눈여겨봤다며 함께 일하자고 제안한다.`,
        choices: [accept, {text: '독립 활동을 계속한다', activity: 5, result: '제안을 정중히 거절했다.'}]
    });
}
put({
    id: 'leave_office',
    title: '사무소 탈퇴',
    story: '사무소에 계약을 종료하고 독립적으로 활동하겠다는 뜻을 전한다.',
    choices: [
        {
            text: '사무소를 탈퇴한다',
            fx: {leave: 'office'},
            activity: 5,
            result: '개인 해결사 등급과 실적을 유지한 채 1인 사무소로 돌아왔다.'
        },
        {text: '생각을 바꾼다', activity: 0}
    ]
});
