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
    return fixerActive() && s.grade <= 7 && (!s.life.social.member || s.life.social.member === 'office') &&
        !directiveState().hunt && !fixerState().active && !management().jobs.length &&
        !management().staff.length && !managementBoss();
}

function associationAdvance() {
    if (associationActive()) return associationCareerAdvance();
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
    if (f.associationDuty != null) associationAcceptDuty(f.associationDuty);
    if (f.associationPromotion) associationPromote(f.associationPromotion);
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
    // 새 소속마다 과 배치·부장 여부·공적은 초기화한다. 기존 해결사 실적은 그대로.
    s.life.association = newAssociationState(id);
    // 기존 해결사 등급 및 의뢰 기록/실적 유지. 사무소 운영은 협회 소속에서 숨긴다.
    journalAdd(associationCatalog[id].name + ' 스카웃 수락');
    record(associationCatalog[id].name + ' 가입');
    line(associationCatalog[id].name + ' ' + associationRole() + '으로 배치되었다.');
    // 1과로 직접 스카웃된 경우도 1과 진입이다.
    associationSectionEntryScene(id, null);
}

// 기존 일반 가입/진급 장면 생성이 끝난 후에 등록한다.
for (const [id, a] of Object.entries(associationCatalog)) {
    affiliations[id] = {name: a.name, job: '해결사', ranks: ['부원', '부장'], scoutOnly: true};
    put({
        id: 'association_scout_' + id,
        title: a.name + '의 스카웃',
        story: a.story + '\n\n협회는 7급 이상의 해결사를 직접 채용한다. 개인 해결사 등급에 맞춰 과에 배치되며, 입사 시에는 부원으로 시작한다.',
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

// ============================================================
// 협회 진급 및 발령 공통 엔진.
// section은 숫자가 작을수록 상위 과. memberMax/headMax는 허용되는 가장 낮은 해결사 등급.
// 고등급 해결사가 낮은 과에 남을 수 있으므로 등급 범위 상단은 강제하지 않는다.
// move: 다음 상위 과 부원 이동 공적, head: 현재 과 부장 취임 공적.
// ============================================================
const associationSections = {
    1: {memberMax: 3, headMax: 1, memberRange: '2~3급', head: 85, move: null, dangers: [4, 5, 5]},
    2: {memberMax: 4, headMax: 1, memberRange: '2~4급', head: 65, move: 75, dangers: [3, 4, 5]},
    3: {memberMax: 4, headMax: 2, memberRange: '3~4급', head: 45, move: 50, dangers: [3, 4, 4]},
    4: {memberMax: 5, headMax: 3, memberRange: '4~5급', head: 30, move: 35, dangers: [2, 3, 4]},
    5: {memberMax: 6, headMax: 4, memberRange: '5~6급', head: 20, move: 25, dangers: [2, 3, 3]},
    6: {memberMax: 7, headMax: 5, memberRange: '6~7급', head: 15, move: 20, dangers: [1, 2, 3]}
};

// 분기 급여표 — 월급 3개월분을 분기 종료 시 한 번 지급한다.
// 의뢰 수행 보수와는 별개이며 모든 협회에 같은 기준을 적용한다.
// 협회 지급 장비 공통 성장 예산. 과 이동 및 부장 승진 후 바로 재계산.
const associationIssueBudget = {1:2000,2:1500,3:1000,4:750,5:450,6:300};
function associationEquipmentBudget(a, factor=1) {
    return Math.round((associationIssueBudget[a?.section] || associationIssueBudget[6])*(a?.head?1.10:1)*factor);
}
function associationIssuedWeapon(id,a,budget,share,rate) {
    rates[id]=rate;
    gear[id].atk=Math.round(budget/15*share/rate);
    gear[id].modeDescription=(a ? a.section+'과 '+(a.head?'부장':'부원') : '6과 부원')+' 지급 규격 · 공격력 '+gear[id].atk;
}

const associationSalaryRates = {
    1: 120000,
    2: 75000,
    3: 45000,
    4: 25000,
    5: 15000,
    6: 8000
};
const associationHeadSalaryMultiplier = 1.3;

function associationSalary(a = associationState()) {
    if (!a) return 0;
    return Math.round((associationSalaryRates[a.section] || 0) * (a.head ? associationHeadSalaryMultiplier : 1));
}

// 분기 결산(closeQuarter)에서만 호출. 소속 상태와 분기 ID를 확인해 중복 지급 방지.
// 현재 과·직위 기준으로 지급하며 수행 중인 의뢰/의뢰 실패는 정기 급여에 영향을 주지 않는다.
function associationPayQuarterSalary() {
    const a = associationState(), l = s.life;
    if (!a || s.ending || (l.associationSalaryLast?.quarter ?? -1) >= l.quarter) return 0;
    const amount = associationSalary(a);
    if (!amount) return 0;
    l.associationSalaryLast = {quarter: l.quarter, association: a.id, section: a.section, head: a.head, amount};
    l.associationSalaryYear = (l.associationSalaryYear || 0) + amount;
    s.money += amount;
    const message = associationCatalog[a.id].name + ' · ' + associationRole() + ' 분기 급여 +' + amount.toLocaleString() + '안';
    line(message);
    record(message);
    return amount;
}

// 협회별 전용 임무 분포. 3개의 발령 목록 중 첫 의뢰는 협회 대표 분야를 보장.
const associationMissionProfiles = {
    assoc_zwei: {primary: 1, pool: [1, 1, 1, 0, 0, 4]},
    assoc_shi: {primary: FIXER_ASSASSINATION, pool: [FIXER_ASSASSINATION, FIXER_ASSASSINATION, 4, 0]},
    assoc_cinq: {primary: FIXER_DUEL, pool: [FIXER_DUEL]},
    assoc_liu: {primary: 0, pool: [0]},
    assoc_seven: {primary: 2, pool: [2, 2, 2, 4, 0]},
    assoc_devjat: {primary: 3, pool: [3, 3, 3, 4, FIXER_RUIN]}
};

// 입사할 때의 배치. 기존 등급은 바꾸지 않고, 경력에 맞는 과의 부원으로 시작한다.
function associationInitialSection(grade = s.grade) {
    return grade >= 6 ? 6: grade === 5 ? 5: grade === 4 ? 4: grade === 3 ? 3: grade === 2 ? 2: 1;
}

function newAssociationState(id) {
    return {id, section: associationInitialSection(), head: false, offer: null, serial: 0,
        nextDutyDay: s.day + 1, nextReviewDay: s.day, nextGradeDay: s.day, wins: 0, losses: 0};
}

function associationState() {
    if (!associationActive()) return null;
    const id = s.life.social.member;
    // v1.47.5의 협회 가입자도 기존 해결사 등급과 공적을 그대로 가져온다.
    let a = s.life.association;
    if (!a || a.id !== id || !associationSections[a.section]) a = s.life.association = newAssociationState(id);
    a.offer ??= null;
    a.serial ??= 0;
    a.nextDutyDay ??= s.day + 1;
    a.nextReviewDay ??= s.day;
    a.nextGradeDay ??= s.day;
    a.wins ??= 0;
    a.losses ??= 0;
    s.life.social.rank = a.head ? 1: 0;
    return a;
}

function associationRole() {
    const a = associationState();
    return a ? a.section + '과 ' + (a.head ? '부장': '부원'): '';
}

function associationLeaveAllowed() {
    return associationActive() && !fixerState().active && !associationState().offer;
}

// 부장과 상위 과 이동은 별개의 선택지다. 부장으로 이동하지 않고 현 과에 남아도 된다.
function associationPromotionOptions() {
    const a = associationState();
    if (!a) return [];
    const current = associationSections[a.section], next = associationSections[a.section - 1];
    const out = [];
    if (!a.head) out.push({id: 'head', text: a.section + '과 부장 취임', grade: current.headMax, cost: current.head});
    if (next) out.push({id: 'move', text: (a.section - 1) + '과 부원으로 이동', grade: next.memberMax, cost: current.move});
    return out.map(o => ({...o, ready: s.grade <= o.grade && s.life.social.merit >= o.cost}));
}

function associationPromotionAllowed(kind) {
    return associationLeaveAllowed() && associationPromotionOptions().some(o => o.id === kind && o.ready);
}

function associationReviewEvents() {
    const a = associationState();
    if (!a) return;
    const options = associationPromotionOptions();
    put({
        id: 'association_review',
        title: '협회 인사 심사',
        story: associationCatalog[a.id].name + '의 인사 담당자가 당신의 의뢰 기록을 살핀다. “지금까지 해낸 일의 무게를 고려하면 새로운 자리를 제안해도 되겠군요.”\n\n' +
            '현재 ' + associationRole() + ' · ' + fixerRankName() + ' · 공적 ' + s.life.social.merit,
        choices: [
            ...options.filter(o => o.ready).map(o => ({
                text: o.text + ' (공적 ' + o.cost + ' 소모)' + (a.head && o.id === 'move' ? ' · 부장직 반납': ''),
                req: {associationPromotion: o.id}, fx: {associationPromotion: o.id}, activity: 5
            })),
            {text: '현재 직위를 유지한다', fx: {associationPromotion: 'stay'}, activity: 0,
                result: '당신은 아직 지금의 자리에서 해야 할 일이 남아 있다고 답했다.'}
        ]
    });
}

function associationOpenReview() {
    if (!associationLeaveAllowed() || !associationPromotionOptions().some(o => o.ready)) return false;
    associationReviewEvents();
    start('association_review');
    return true;
}

function associationPromote(kind) {
    const a = associationState();
    if (!a || s.event !== 'association_review' || !associationLeaveAllowed()) return;
    a.nextReviewDay = s.day + 5;
    if (kind === 'stay') return;
    const o = associationPromotionOptions().find(o => o.id === kind && o.ready);
    if (!o) return;
    const before = associationRole();
    const beforeSection = a.section;
    s.life.social.merit -= o.cost;
    if (kind === 'head') a.head = true;
    else if (kind === 'move') { a.section--; a.head = false; }
    s.life.social.rank = a.head ? 1: 0;
    line(before + ' → ' + associationRole() + ' · 공적 -' + o.cost);
    record(associationCatalog[a.id].name + ' · ' + associationRole() + ' 발령');
    journalAdd(associationCatalog[a.id].name + ' · ' + associationRole() + ' 발령');
    associationSectionEntryScene(a.id, beforeSection);
}

// 협회 공통 1과 진입 연출 연결점. 나머지 협회는 개별 연출이 완성될 때 이 목록에 추가한다.
// 새 스카웃 배치 또는 상위 과 이동으로 1과에 들어갈 때만 호출된다. 1과 부장 취임은 제외.
function associationSectionEntryScene(id, previousSection) {
    const a = associationState();
    if (!a || a.id !== id || a.section !== 1 || previousSection === 1) return;
    const scenes = {assoc_zwei: zweiAscensionScene, assoc_shi: shiAscensionScene, assoc_cinq: cinqAscensionScene, assoc_liu: liuAscensionScene};
    scenes[id]?.();
}


// 실제 임무를 끝냈을 때만 협회 공적 지급. 개인 등급 실적 계산은 fixer.js에서 유지한다.
function associationDutyMerit(a) {
    return 3 + a.d * 2 + (a.type === FIXER_RUIN ? 3: 0) + (a.zweiEscort ? 4: 0) + (a.shiAssassination ? 2:0);
}

function associationDutyComplete(contract, ok) {
    const a = associationState();
    if (!a || contract.association !== a.id) return 0;
    const gain = ok ? associationDutyMerit(contract): 0;
    if (ok) {
        a.wins++;
        s.life.social.merit += gain;
        line('협회 공적 +' + gain + ' · 누적 ' + s.life.social.merit);
    } else {
        a.losses++;
        line('협회 의뢰 실패 · 공적 획득 없음');
    }
    // 임무 직후에도 일반 인카운트 및 장비 정비 기회를 남긴다.
    a.nextDutyDay = s.day + 3;
    return gain;
}

function associationDutyEvents() {
    const a = associationState();
    if (!a || !a.offer?.length) return;
    for(const c of a.offer) {shiMarkContract(c);cinqMarkContract(c);liuMarkContract(c);}
    put({
        id: 'association_duty',
        title: associationCatalog[a.id].name + ' · 의뢰 발령',
        story: '협회에서 ' + associationRole() + '인 당신에게 세 건의 의뢰가 전달되었다. 담당자는 서류를 펼쳐 보이며 하나를 골라 맡으라고 한다. 어느 일이든 선택한 이상 끝까지 책임져야 한다.',
        choices: a.offer.map(c => ({
            text: fixerTypes[c.type][0] + ' · ' + (c.zweiEscort ? '전담 보호 (한 분기)' : c.shiAssassination?'전용 암살 (준비 4단계)':cinqMode(c)?cinqMode(c).name:c.liuGroup?liuTeamSize(c)+' 대 '+liuTeamSize(c)+' 집단 전투':fixerTypes[c.type][1]) + ' / ' + c.place + ' / ' + fixerDanger[c.d] +
                ' / ' + c.money.toLocaleString() + '안 / 공적 +' + associationDutyMerit(c) + (c.zweiEscort?' / 대피 대비 '+zweiPreparationByDanger[c.d]:c.shiAssassination?' / 준비 '+shiNeed(c):''),
            req: {associationDuty: c.id}, fx: {associationDuty: c.id}, activity: 5
        }))
    });
}

function associationGenerateDuty() {
    const a = associationState(), profile = associationMissionProfiles[a.id];
    const used = new Set();
    // 과 위험도로 발령하되, 낮은 등급으로 기존 버전에서 가입한 저장은 난이도를 완화한다.
    const dangers = s.grade > associationSections[a.section].memberMax ? fixerRange(): associationSections[a.section].dangers;
    a.serial++;
    return Array.from({length: 3}, (_, i) => {
        // 전담 보호도 같은 과의 허용 위험도에서 드물게 상위 위험도 발령.
        const roll = a.id==='assoc_zwei' && i===0 ? Math.random():0;
        const d = a.id==='assoc_zwei' && i===0 ? dangers[roll<.70?0:roll<.92?1:2] : dangers[i % dangers.length];
        const pool = profile.pool.filter(t => t !== FIXER_RUIN || d >= 4);
        const type = i === 0 ? profile.primary: pool[Math.floor(Math.random() * pool.length)];
        const c = fixerContract(type, 'association-' + a.id + '-' + s.day + '-' + a.serial + '-' + i, d);
        // 같은 종류와 동일한 장소가 겹치지 않도록 하여 목록을 구분한다.
        if (type !== FIXER_RUIN) {
            const places = fixerPlaces.filter(p => !used.has(p));
            c.place = places[Math.floor(Math.random() * places.length)];
        } else if (used.has(c.place)) c.place += ' · 별도 구역';
        used.add(c.place);
        c.association = a.id;
        c.section = a.section;
        c.head = a.head;
        if (a.id === 'assoc_zwei' && i === 0) {
            c.zweiEscort = true;
            c.zweiClient = Math.floor(Math.random()*zweiClients.length);
            c.money = Math.round(c.money*2.5/100)*100;
        }
        shiMarkContract(c);
        liuMarkContract(c);
        cinqMarkContract(c, a.id==='assoc_cinq'?(i===0?'nonlethal':i===1?'lethal':undefined):undefined);
        if (a.head) c.money = Math.round(c.money * 1.15 / 100) * 100;
        return c;
    });
}

function associationOpenDuty() {
    const a = associationState();
    if (!a || fixerState().active) return false;
    if (!a.offer) a.offer = associationGenerateDuty();
    associationDutyEvents();
    start('association_duty');
    return true;
}

function associationDutyAllowed(id) {
    return associationActive() && s.event === 'association_duty' && !fixerState().active &&
        associationState().offer?.some(c => c.id === id);
}

function associationAcceptDuty(id) {
    if (!associationDutyAllowed(id)) return;
    const a = associationState(), c = a.offer.find(x => x.id === id);
    fixerState().active = {...c, status: 'accepted', stage: 0, due: s.day + 1};
    a.offer = null;
    if (c.zweiEscort) {zweiBeginEscort(c); return;}
    if (c.shiAssassination) {shiBeginAssassination(c); return;}
    line('발령 확정 · ' + fixerTypes[c.type][1] + ' · ' + fixerDanger[c.d] + '. 다음 탐색부터 의뢰를 수행한다.');
}

function associationCareerAdvance() {
    const a = associationState();
    if (!a || fixerState().active || s.zones.pending || s.destination != null) return false;
    if (a.offer) return associationOpenDuty();
    // 개인 해결사 등급 심사 → 협회 내부 인사 심사 → 일반 의뢰 순으로 진행.
    if (fixerReady() && s.day >= a.nextGradeDay) {
        a.nextGradeDay = s.day + 5;
        start('fixer_promotion');
        return true;
    }
    if (s.day >= a.nextReviewDay && associationPromotionOptions().some(o => o.ready)) return associationOpenReview();
    if (s.day >= a.nextDutyDay) return associationOpenDuty();
    return false;
}

// 새로고침 후에도 발령받은 3건과 인사 심사 선택지를 복원한다.
function restoreAssociationEvents() {
    if (!associationActive()) return;
    associationState();
    if (associationState().offer) associationDutyEvents();
    if (s.event === 'association_review') associationReviewEvents();
}

// 결과 화면의 사건 제목 또한 저장을 불러온 뒤 유지한다.
put({id: 'association_duty', title: '협회 의뢰 발령', story: '', choices: []});
put({id: 'association_review', title: '협회 인사 심사', story: '', choices: []});

function associationHud(parent) {
    const a = associationState();
    if (!a) return;
    el('strong', associationCatalog[a.id].name + ' · ' + associationRole(), parent);
    el('small', fixerRankName() + ' · 협회 공적 ' + s.life.social.merit, parent);
    el('small', '분기 급여 ' + associationSalary(a).toLocaleString() + '안', parent);
    const receipt = s.life.associationSalaryLast;
    if (receipt?.association === a.id)
        el('small', '최근 급여 · ' + lifeDate(receipt.quarter) + ' · +' + receipt.amount.toLocaleString() + '안', parent, 'muted');
    if (s.grade > associationSections[a.section].memberMax)
        el('small', '기존 가입자 · 등급 보완 후 인사 심사 가능', parent, 'muted');
    for (const o of associationPromotionOptions())
        el('small', o.text + ' · ' + o.grade + '급 이상 · 공적 ' + o.cost + (o.ready ? ' · 자격 충족': ''), parent);
    if (!associationPromotionOptions().length) el('small', '최고 직위', parent);
    if (zweiEscortActive()) zweiEscortHud(parent);
    else if (shiActive()) shiHud(parent);
    else if (cinqMode(fixerState().active)) cinqHud(parent);
    else if (fixerState().active?.liuGroup) el('small','집단 전투 · '+liuTeamSize(fixerState().active)+'인 부대 · '+(fixerState().active.stage?'교전 대기':'전열 구성 대기'),parent);
    else if (fixerState().active) el('small', '의뢰 수행 중', parent);
    else if (a.offer) el('small', '발령받은 의뢰 1건을 선택해야 합니다.', parent);
    else el('small', '다음 의뢰 발령 대기 · 성공 ' + a.wins + '건 / 실패 ' + a.losses + '건', parent);
}
