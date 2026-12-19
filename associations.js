// ============================================================
// associations.js — 협회 스카웃 및 회원 소속
// 협회별 의뢰 성공 이력 가중치, 스카웃 제안/수락/거절. 의뢰 번호는 fixer.js 순서와 일치.
// ============================================================

// 가중치는 [전투, 보호, 조사, 회수, 추적, 대결, 암살, 유적] 순서.
// 기본 가중치 2를 공통으로 더하여 어느 협회에도 스카웃 가능성이 남는다.
const associationCatalog = {
    assoc_zwei: {name: '츠바이 협회', weights: [.15, 3, 0, 0, 0, 0, 0, 0], story: '당신을 찾아온 해결사는 계약서 대신 지금까지의 의뢰 기록을 펼쳤다. 위험 앞에서 얼마나 많은 사람을 무사히 돌려보냈는지, 그리고 불리한 상황에서도 임무를 지켜냈는지를 묻는다. “혼자 살아 돌아오는 것과 누군가를 데리고 돌아오는 것은 다르지요. 당신에게 그 차이를 맡겨 보고 싶습니다.”'},
    assoc_shi: {name: '시 협회', weights: [.7, 0, 0, 0, 2.5, 0, 3.5, 0], story: '한 해결사가 약속도 없이 당신을 방문한다. 그는 화려한 성과보다 아무도 기억하지 않는 일들의 결말에 관심을 보였다. 기록 속에 남은 추적과 비공개 의뢰, 조용히 끝맺은 몇 번의 임무를 짚으며 말했다. “말보다 결과가 필요한 곳이 있습니다. 함께 일할 의향이 있습니까?”'},
    assoc_cinq: {name: '섕크 협회', weights: [.8, 0, 0, 0, 0, 3.5, 0, 0], story: '단정한 차림의 해결사가 인사를 건넨다. 그는 승리의 횟수뿐 아니라 당신이 스스로 책임졌던 싸움에 대해 질문한다. “상대와 마주하고 물러서지 않는 일은 누구나 할 수 있는 것이 아닙니다. 당신의 이름으로 맡길 일이 있기에 찾아왔습니다.”'},
    assoc_liu: {name: '리우 협회', weights: [2.6, 0, 0, 0, .1, .3, 0, 0], story: '낯선 해결사가 당신의 실적 명세를 책상 위에 내려놓는다. 위험을 마주한 횟수와 완수한 전투가 여러 장에 걸쳐 빼곡하다. “동료들이 지고 가야 할 무게를 함께 짊어질 사람이 필요합니다. 당신의 전투 기록을 보니 한번 만나 봐야겠더군요.”'},
    assoc_seven: {name: '세븐 협회', weights: [0, 0, 3.5, 0, .7, 0, 0, 0], story: '상대는 먼저 당신이 해결한 사건 중 가장 이해하기 힘들었던 것을 이야기해 달라고 부탁했다. 같은 사실을 두 가지 방향에서 해석하던 그는 이윽고 서류를 접었다. “결말보다 그 결말에 이르는 과정이 중요할 때가 있죠. 당신의 눈과 판단을 우리 쪽에서 빌리고 싶습니다.”'},
    assoc_devjat: {name: '제뱌찌 협회', weights: [0, 0, 0, 3.5, 0, 0, 0, 2], story: '의뢰인의 손에서 물건이 떠나고 다시 돌아오기까지, 그 사이의 모든 책임은 누군가의 몫이다. 방문한 해결사는 당신이 반환한 물품들의 기록을 확인하고 계약서를 내민다. “물건의 값만으로는 그 여정의 무게를 다 말할 수 없지요. 그 무게를 감당할 사람이 필요한 참입니다.”'}
};
const associationScoutMinimum = 5;
const associationScoutChance = .35;

function associationActive() {
    return Object.hasOwn(associationCatalog, s.life.social?.member);
}

function associationHistory() {
    const counts = Array(fixerTypes.length).fill(0);
    for (const h of fixerState().history || []) {
        // 사무소 직원만 완료한 의뢰와 실패한 의뢰는 개인 실적으로 반영하지 않는다.
        if (h.ok && (!h.team || h.team.includes('self')) && Number.isInteger(h.type) && counts[h.type] != null)
            counts[h.type]++;
    }
    return counts;
}

function associationWeights(counts = associationHistory()) {
    return Object.entries(associationCatalog).map(([id, a]) => ({
        id, weight: 2 + a.weights.reduce((sum, v, i) => sum + v * (counts[i] || 0), 0)
    }));
}

function associationPick(random = Math.random()) {
    const list = associationWeights();
    let remaining = random * list.reduce((sum, a) => sum + a.weight, 0);
    for (const a of list) {
        remaining -= a.weight;
        if (remaining < 0) return a.id;
    }
    return list.at(-1).id;
}

function associationScoutAllowed() {
    return fixerActive() && (!s.life.social.member || s.life.social.member === 'office') &&
        !directiveState().hunt && !fixerState().active && !management().jobs.length &&
        !management().staff.length && !managementBoss();
}

function associationAdvance() {
    if (!associationScoutAllowed() || s.zones.pending || s.destination != null) return false;
    if (associationHistory().reduce((a, b) => a + b, 0) < associationScoutMinimum) return false;
    if (s.life.associationScoutQuarter === s.life.quarter) return false;
    // 조건 충족 후 분기당 1번 추첨. 실패와 거절 모두 다음 분기부터 다시 가능.
    s.life.associationScoutQuarter = s.life.quarter;
    if (Math.random() >= associationScoutChance) return false;
    start('association_scout_' + associationPick());
    return true;
}

function associationEffect(f) {
    const id = f.associationJoin;
    if (!Object.hasOwn(associationCatalog, id) || !associationScoutAllowed() ||
        s.event !== 'association_scout_' + id) return;
    if (s.life.social.member === 'office') leaveAffiliation();
    const a = s.life.social;
    a.member = id;
    a.rank = 0;
    a.merit = 0;
    a.trust = 0;
    a.history.push({id, from: lifeDate(), to: null});
    syncOccupation();
    // 기존 해결사 등급 및 의뢰 기록/실적 유지. 사무소 운영은 협회 소속에서 숨긴다.
    journalAdd(associationCatalog[id].name + ' 스카웃 수락');
    record(associationCatalog[id].name + ' 가입');
    line(associationCatalog[id].name + ' 소속 해결사가 되었다.');
}

// 기존 일반 가입/진급 장면 생성이 끝난 후에 등록한다.
for (const [id, a] of Object.entries(associationCatalog)) {
    affiliations[id] = {name: a.name, job: '해결사', ranks: ['협회 해결사'], scoutOnly: true};
    put({
        id: 'association_scout_' + id,
        title: a.name + '의 스카웃',
        story: a.story,
        choices: [
            {text: '스카웃을 받아들인다', req: {associationScout: true}, fx: {associationJoin: id}, activity: 10},
            {text: '제안을 거절한다', result: '당신은 계약서를 돌려주었다. 아직은 지금의 길을 계속 걸어갈 생각이다.', activity: 5}
        ]
    });
    put({
        id: 'leave_' + id,
        title: a.name + ' 탈퇴',
        story: '협회에 계약 종료 의사를 전한다. 개인 해결사 등급과 그동안의 의뢰 기록은 그대로 남는다.',
        choices: [
            {text: '협회를 떠난다', req: {associationLeave: true}, fx: {leave: id}, activity: 5, result: '독립 해결사로 돌아왔다.'},
            {text: '생각을 바꾼다', activity: 0}
        ]
    });
}
