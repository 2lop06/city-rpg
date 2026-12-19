// ============================================================
// affiliation.js — 직업·소속·공적·승진 공통 규칙
// 소속/직위 데이터와 가입/탈퇴, 공적 누적, 진급 요건. 공방/기업 채용 중단은 inactiveRecruitment에서 관리한다.
// 제작용 안내: CREATOR_GUIDE.md 참고
// ============================================================

// Occupation follows membership; licenses are retained. All organizations below are fictional examples.
// 조직 ID와 직위 정보. fingers.js와 연계하는 데이터.
const affiliations = {
    office: {name: '황혼 사무소', job: '해결사', ranks: ['신입 해결사', '정식 해결사', '선임 해결사']},
    gang: {name: '철의 형제', job: '조직원', ranks: ['신입 조직원', '정식 조직원', '간부']},
    workshop: {name: '골목 공방', job: '공방 기술자', ranks: ['견습생', '기술자', '선임 기술자']},
    company: {name: '도시 물류 회사', job: '기업 직원', ranks: ['수습 직원', '정식 직원', '팀장']}
};

function normalizeAffiliation() {
    const l = s.life;
    if (!l.social) l.social = {license: l.career === '해결사', member: null, rank: 0, trust: 0, history: []};
    // 폐지된 협회 저장: 개인 등급·의뢰 실적·재산 유지, 독립 해결사로 전환.
    if (['assoc_seven','assoc_devjat'].includes(l.social.member)) {
        const id=l.social.member;
        const h=(l.social.history||[]).findLast(x=>x.id===id&&!x.to);
        if(h)h.to=lifeDate();
        l.social.member=null;l.social.rank=0;l.social.merit=0;l.social.trust=0;l.social.license=true;
        delete l.association;
        if(l.fixer?.active?.association===id)delete l.fixer.active.association;
        if(l.fixer?.active?.section)delete l.fixer.active.section;
        if(l.fixer?.active?.head)delete l.fixer.active.head;
    }
    if (/^(association_scout_|leave_)assoc_(seven|devjat)$/.test(s.event||'') ||
        (s.phase==='event' && /^association_(duty|review|promotion)/.test(s.event||'') && !associationActive())) {
        s.event=null;s.phase='result';s.story=['현재 소속의 협회 활동이 종료되었다.'];
        l.root=null;l.cost=0;
    }
    if (l.social.member === 'gang') {
        const h = l.social.history[l.social.history.length - 1];
        if (h && !h.to) h.to = lifeDate();
        l.social.member = null;
        l.social.rank = 0;
        l.social.trust = 0;
        l.social.merit = 0;
    }
    if (l.social.merit == null) {
        l.social.merit = l.social.trust || 0;
        if (l.social.member === 'middle' && l.social.rank === 1) l.social.rank = 3;
    }
    if (l.social.member === 'index' && l.social.rank > 1) l.social.rank = oracleIds.includes(l.oracle?.terminal) ? 2: 1;
    if (l.social.member === 'office' && !l.social.license) {
        l.social.license = true;
        s.grade = 9;
    }
    syncOccupation();
}

function hasLicense() {
    return !!s.life.social?.license;
}

function rankTitle(id, rank) {
    const t = affiliations[id]?.ranks[rank] || '';
    return playerRankText(t);
}

function playerRankText(t) {
    return typeof t === 'string' ? t.replace(/(작은|큰)형님\/누님/g,(_, prefix) => prefix + (s.life.gender === 'female' ? '누님': '형님')): t;
}

function membership() {
    return s.life.social?.member === 'office' ? {...affiliations.office, name: currentOffice().name}: affiliations[s.life.social?.member];
}

function occupation() {
    return membership()?.job || (hasLicense() ? '해결사': '무직');
}

function syncOccupation() {
    s.life.career = occupation();
}

// 현재 신규 채용을 비활성화한 소속. 기존 저장은 삭제하지 않는다.
const inactiveRecruitment = ['workshop', 'company'];

function joinReason(id) {
    const a = affiliations[id];
    return a?.scoutOnly ? '협회의 스카웃을 통해서만 가입할 수 있습니다.': fixerState().active ? '진행 중인 의뢰를 먼저 마치세요.': inactiveRecruitment.includes(id) ? '현재 신규 채용을 진행하지 않습니다.': id === 'pinky' ? '소지는 일반 가입이 불가능합니다.': id === 'index' && directiveState().expelled ? '검지에서 제적되어 재가입할 수 없습니다.': directiveState().hunt ? '추적 사건을 먼저 해결해야 합니다.': !a ? '알 수 없는 소속': membership() ? '현재 소속에서 먼저 탈퇴해야 합니다.': !zoneAffiliationAllowed(id) ? '해당 소속의 활동 지역에서 문의하세요.': '';
}

function joinAffiliation(id) {
    if (joinReason(id)) return;
    const a = s.life.social;
    a.member = id;
    if (id === 'ring') {
        const d = ringState();
        d.school = null;
        d.work = null;
        d.prep = [0, 0, 0, 0];
        d.since = d.works.length;
        d.review = null;
        d.master = null;
        d.lifeWork = null;
        d.display = [];
    }
    if (id === 'office' && !a.license) {
        a.license = true;
        s.grade = 9;
        journalAdd("해결사 자격 취득");
    }
    if (id === 'index') {
        const d = directiveState();
        d.failed = 0;
        d.pending = [];
    }
    syncOccupation();
    a.rank = 0;
    a.trust = 0;
    a.merit = 0;
    a.history.push({id, from: lifeDate(), to: null});
    record(membership().name + ' 가입');
    journalAdd(membership().name + ' 가입');
}

function leaveAffiliation() {
    const a = s.life.social;
    if (!membership()) return;
    if (a.member === 'office' && (management().jobs.length || fixerState().active)) return;
    if (associationActive() && !associationLeaveAllowed()) return;
    if (a.member === 'ring') {
        ringState().work = null;
        ringState().review = null;
        ringState().lifeWork = null;
        ringState().prep = [0, 0, 0, 0];
    }
    if (a.member === 'index') {
        directiveState().pending = [];
        oracleState().terminal = null;
    }
    if (a.member === 'thumb') {
        thumbState().pending = null;
        thumbState().trust = 0;
        thumbState().completed = [];
    }
    if (a.member === 'middle') {
        revengeState().active = null;
        delete s.life.pilgrimage;
    }
    record(membership().name + ' 탈퇴');
    journalAdd(membership().name + ' 탈퇴');
    const h = a.history[a.history.length - 1];
    if (h) h.to = lifeDate();
    if (associationActive()) delete s.life.association;
    a.member = null;
    delete a.officeId;
    syncOccupation();
    a.rank = 0;
    a.trust = 0;
    a.merit = 0;
}

// fx.join/leave/merit/promote 등 처리. 약지는 작품 시스템 전용 규칙 사용.
function affiliationEffect(f) {
    const a = s.life.social;
    if (f.join) joinAffiliation(f.join);
    if (f.leave && a.member === f.leave) leaveAffiliation();
    if (a.member) {
        if (a.member !== 'ring' && !associationActive()) a.merit = Math.max(0,(a.merit || 0) + (f.merit ?? f.trust ?? 0));
        if (f.promote === a.member && promotionReady()) {
            if (a.member === 'ring') ringState().since = ringState().works.length;
            else a.merit -= promotionCost();
            a.rank++;
            record(membership().name + ' · ' + rankTitle(a.member, a.rank) + ' 승진');
            journalAdd(membership().name + ' · ' + rankTitle(a.member, a.rank) + ' 승진');
        }
    }
}

// 직위별 진급 공적 기준.
function promotionCost() {
    if (isIndex()) return indexPromotionMerit;
    if (thumbActive() && s.life.social.rank === 1) return 30;
    return [6, 12, 24][s.life.social.rank] ?? Infinity;
}

// 현재 소속의 공적과 각 전용 조건으로 진급 제안 가능 여부 확인.
function promotionReady() {
    const a = s.life.social, m = membership();
    if (associationActive() || a.member === 'office' || a.member === 'index') return false;
    if (a.member === 'thumb' && a.rank >= 1) return false;
    if (a.member === 'middle' && a.rank >= 2) return false;
    if (a.member === 'ring') return zoneAffiliationAllowed('ring') && ringReady();
    return !!m && a.rank < m.ranks.length - 1 && a.merit >= promotionCost() && zoneAffiliationAllowed(a.member);
}

function affiliationHud(parent) {
    if (s.life.social.member === 'ring') {
        ringPanel(parent);
        return;
    }
    const a = s.life.social, m = membership();
    const box = el('section', null, parent, 'hud-affiliation');
    const reason = thumbActive() && thumbState().pending ? '받은 명령을 마친 뒤 가능합니다.': !safe() || s.battle || s.life.reportQueue.length ? '현재 사건을 마친 뒤 가능합니다.': '';
    if (associationActive()) {
        associationHud(box);
        actionButton('협회 탈퇴', () => {
            start('leave_' + a.member);
            page = 'story';
        }, !associationLeaveAllowed() ? '발령받은 의뢰를 먼저 마치세요.': reason, box);
        return;
    }
    if (a.member === 'office') {
        if (managementBoss()) el('small', '사장', box);
        el('strong',(managementBoss() ? managementName(): currentOffice().name) + ' (' + currentOffice().grade + '급)', box);
        actionButton('사무소 탈퇴',() => {
            start('leave_office');
            page = 'story'
        }, management().jobs.length || fixerState().active ? '진행 중인 의뢰를 먼저 마치세요.': reason, box);
        return;
    }
    if (!m && hasLicense()) {
        actionButton(
            '사무소 알아보기',
            () => {
                start('office_list');
                page = 'story'
            },
            management().jobs.length || management().staff.length ? '운영 중인 사무소가 있습니다.': reason,
            box
        );
        actionButton(
            '다른 진로 알아보기',
            () => {
                start('careerHub');
                page = 'story'
            },
            management().jobs.length || management().staff.length ? '운영 중인 사무소가 있습니다.': reason,
            box
        );
        return;
    }
    if (m) {
        el('strong', '공적 ' + a.merit, box);
        el(
            'small',
            (a.member === 'index' && a.rank >= 1) || (a.member === 'thumb' && a.rank >= 2) || a.rank >= m.ranks.length - 1 ? '최고 직위': a.member === 'middle' && a.rank === 2 ? (pilgrimageState().accepted ? '의리 순례 진행 중': a.merit >= pilgrimageMerit ? '의리 순례 수령 대기 중': '의리 순례 필요 공적 ' + pilgrimageMerit): a.merit >= promotionCost() ? (a.member === 'thumb' && a.rank === 1 ? '특별 명령 자격 충족': a.member === 'index' ? '지령 수령 대기 중': '승진 기회 대기 중'): '다음 승진 필요 공적 ' + promotionCost(),
            box
        );
        actionButton('소속 탈퇴',() => {
            start('leave_' + a.member);
            page = 'story'
        }, reason, box);
    } else actionButton('진로 및 소속 알아보기',() => {
        start('careerHub');
        page = 'story'
    }, reason, box);
}

function affiliationPool() {
    const id = s.life.social.member;
    if (associationActive()) return [];
    if (id) return zoneAffiliationAllowed(id) ? ['job_' + id, 'job_' + id, 'job2_' + id]: [];
    return Object.keys(affiliations).filter(x => !joinReason(x)).map(x => 'join_' + x);
}

const jobs = {
    office: ['화물 호위', '의뢰인이 화물을 지켜 달라고 부탁한다.', '호위 임무를 수행한다', 'thug', 4500, '동료의 부탁', '동료 해결사가 서류 전달을 부탁한다.'],
    gang: ['영역 순찰', '조직의 골목에 낯선 사람이 나타났다.', '침입자를 막는다', 'thug', 3500, '조직의 연락', '상급자가 물자 전달을 부탁한다.'],
    workshop: ['공방의 주문', '수리할 장비가 작업대에 쌓여 있다.', '수리를 돕는다', null, 3000, '소재 조사', '기술자가 새로운 소재를 조사해 달라고 한다.'],
    company: ['물류 업무', '창고에 도착한 화물을 정리해야 한다.', '화물을 정리한다', null, 3200, '분실된 서류', '직원이 분실된 서류를 찾아 달라고 한다.']
};
for (const[id, a] of Object.entries(affiliations)) {
    const j = jobs[id];
    events.push(
        {
            id: 'join_' + id,
            title: a.name + '의 모집',
            story: a.name + '에서 새로운 인원을 모집하고 있다.',
            choices: [
                {
                    text: '가입한다',
                    req: {join: id},
                    result: a.name + '의 일원이 되었다.',
                    fx: {join: id},
                    activity: 15
                },
                {text: '아직 결정하지 않는다', result: '다시 거리로 나섰다.', activity: 5}
            ]
        },
        {
            id: 'job_' + id,
            title: j[0],
            story: j[1],
            choices: [
                {
                    text: j[2],
                    ...(j[3] ? {battle: j[3]}: {}),
                    result: '업무를 마쳤다.',
                    fx: {money: j[4], trust: 1},
                    activity: 20
                },
                {text: '이번에는 거절한다', result: '다른 기회를 기다린다.', activity: 5}
            ]
        },
        {
            id: 'job2_' + id,
            title: j[5],
            story: j[6],
            choices: [
                {
                    text: '부탁을 들어준다',
                    result: '업무를 마치고 보수를 받았다.',
                    fx: {money: 1800, trust: 1},
                    activity: 10
                },
                {text: '거절한다', result: '자리에서 떠났다.', activity: 5}
            ]
        }
    );
}
