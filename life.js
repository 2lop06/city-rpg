// ============================================================
// life.js — 캐릭터 생성·시간·생활
// 출생 배경, 첫 이야기, 시간·활동량, 분기 연계 사건, 일지·결산. 출생 추가는 backgrounds와 birthStories를 같이 관리한다.
// 제작용 안내: CREATOR_GUIDE.md 참고
// ============================================================

const citizenNames = {
    male: [
        "도윤",
        "이안",
        "시온",
        "현우",
        "카인",
        "레온",
        "유진",
        "하준",
        "루카",
        "태오",
        "지훈",
        "민준",
        "서준",
        "건우",
        "지호",
        "은우",
        "도현",
        "준서",
        "현준",
        "우진",
        "태준",
        "시우",
        "지한",
        "유현",
        "라온",
        "에단",
        "노아",
        "리온",
        "카엘",
        "아론",
        "루안",
        "제온",
        "카일",
        "로건",
        "에릭",
        "루이스",
        "알렌",
        "리안",
        "유리",
        "테오",
        "렌",
        "카이",
        "세온",
        "아벨",
        "이든",
        "로웬",
        "단테",
        "라울",
        "시엘",
        "제이"
    ],
    female: [
        "유나",
        "세린",
        "하린",
        "미라",
        "소연",
        "리아",
        "아린",
        "서윤",
        "엘라",
        "나린",
        "지아",
        "수아",
        "예린",
        "채원",
        "은서",
        "다인",
        "유리나",
        "세아",
        "지유",
        "연우",
        "소은",
        "하윤",
        "아라",
        "이나",
        "루나",
        "리나",
        "에린",
        "엘린",
        "세라",
        "노엘",
        "아델",
        "이리스",
        "클레어",
        "로아",
        "레아",
        "미아",
        "나엘",
        "리엘",
        "에바",
        "루시",
        "벨라",
        "셀린",
        "로제",
        "카라",
        "니아",
        "아샤",
        "유엘",
        "레나",
        "아일라",
        "시아"
    ]
};

function randomCitizenName(gender, excluded = []) {
    const pool = citizenNames[gender] || [...citizenNames.male, ...citizenNames.female];
    const used = new Set(excluded);
    const available = pool.filter(n => !used.has(n));
    if (available.length) return available[Math.floor(gameRandom() * available.length)];
    const base = pool[Math.floor(gameRandom() * pool.length)];
    let i = 2;
    while (used.has(base + " " + i)) i++;
    return base + " " + i;
}

// Quarter clock and background data. No real-time timers.
// 출생 ID별 이름/초기 조건. 새 출생은 life.js의 실제 배열 구조와 birthStories를 함께 확인.
const backgrounds = {
    orphan: ['뒷골목 고아', {agi: 2, wil: 1}, 4000, 9, '차가운 골목에서 눈을 뜬다. 이제 스스로 생계를 찾아야 한다.'],
    resident: ['평범한 뒷골목 주민', {vit: 1, wil: 1}, 9000, 9, '익숙한 골목에서 새로운 삶을 준비한다.'],
    fixer: ['해결사의 자녀', {str: 1, agi: 1}, 12000, 10, '가족에게 배운 전투 기술을 떠올린다.'],
    gang: ['조직원의 자녀', {str: 2, wil: 1}, 8000, 8, '조직의 사람들은 당신의 가족을 기억한다.'],
    workshop: ['공방 기술자의 자녀', {int: 2, str: 1}, 10000, 9, '작업대의 쇳소리와 함께 하루가 시작된다.'],
    nest: ['둥지 주민', {int: 1, cha: 1}, 24000, 8, '둥지에서 보낸 어린 시절을 뒤로하고 미래를 생각한다.'],
    fallen: ['몰락한 둥지 주민', {int: 2, wil: 1}, 6000, 10, '잃어버린 생활을 떠올리며 거리에 나선다.'],
    wanderer: ['떠돌이', {vit: 1, agi: 2}, 7000, 9, '여러 구역을 떠돌던 당신은 새로운 길을 찾는다.']
};
// 출생 ID별 오프닝 문장.
const birthStories = {
    "orphan": "당신에게 생일을 기억해 주는 사람은 없었다. 뒷골목에서 나이를 헤아리는 방법은 지나간 겨울을 세는 것뿐이었다. 비를 피할 처마와 잠들어도 되는 골목을 구별하는 법을 배웠고, 누군가 내민 손이 언제나 호의를 뜻하지는 않는다는 것도 일찍 알았다.\n\n오늘은 열여섯 번째 생일이다. 낡은 코트의 주머니에는 모아 둔 돈이 전부다. 누구도 당신에게 앞으로 무엇이 되라고 말해 주지 않는다. 골목 끝에서 아침 장사를 준비하는 소리가 들려온다. 당신은 몸을 일으킨다. 오늘부터의 삶은 스스로 정해야 한다.",
    "resident": "벽 너머에서 이웃이 수도꼭지를 잠그는 소리가 들린다. 익숙한 계단, 오래된 간판, 아침마다 같은 자리에 놓이는 빈 상자. 당신이 자란 뒷골목은 특별한 곳이 아니었다. 사람들은 일하고, 값을 치르고, 다음 날에도 같은 문을 열기 위해 애썼다.\n\n열여섯이 된 오늘, 당신은 문 앞에서 잠시 멈춘다. 익숙한 생활을 이어갈 수도 있고, 한 번도 들어가 본 적 없는 사무소의 문을 두드릴 수도 있다. 골목은 어제와 다르지 않지만, 그 길을 걷는 당신에게는 이제 조금 다른 선택이 주어져 있다.",
    "fixer": "어릴 적 당신은 현관에 놓인 무기를 보고 가족의 귀가를 알았다. 의뢰가 잘 끝난 날에도 그들은 무용담보다 계약서의 작은 글씨와 돌아오는 길의 중요성을 이야기했다. 칼을 쥐는 법보다 먼저 배운 것은 상대가 칼을 뽑기 전에 거리를 살피는 법이었다.\n\n열여섯 번째 생일을 맞은 당신은 낡은 단검을 챙긴다. 가족의 이름이 당신에게 자격증을 주지는 않는다. 그들이 걸었던 길을 따를지, 전혀 다른 일을 찾아 나설지는 이제 당신의 몫이다. 문 밖에서는 벌써 하루의 의뢰를 찾는 사람들의 발소리가 들린다.",
    "gang": "당신이 자란 곳에서는 사람의 이름보다 그가 누구의 사람인지가 먼저였다. 식탁에 앉은 어른들은 어떤 이름을 입에 올릴 때 목소리를 낮추었고, 어떤 문 앞에서는 먼저 고개를 숙였다. 가족의 소속은 때로 방패였지만, 그 방패가 언제까지 당신을 지켜 줄지는 아무도 약속하지 않았다.\n\n오늘 당신은 열여섯이 되었다. 골목에서 마주친 몇몇 사람은 여전히 가족의 이름으로 당신을 부른다. 그러나 그 이름이 당신의 소속까지 결정하는 것은 아니다. 익숙한 조직의 문을 찾아갈 수도, 그 문을 지나 다른 길로 향할 수도 있다.",
    "workshop": "쇠를 두드리는 소리가 당신에게는 아침을 알리는 종소리였다. 작업대 아래에서 떨어진 나사를 줍던 아이는 어느새 도면의 숫자와 금속의 결을 구별할 만큼 자랐다. 공방에서는 아름다운 물건보다 제 역할을 끝까지 해내는 물건이 먼저 인정받았다.\n\n열여섯 번째 생일에도 작업대 위에는 끝나지 않은 일이 놓여 있다. 당신은 익숙한 기름 냄새 속에서 손을 씻고 코트를 걸친다. 기술을 이어받을 수도 있지만, 세상에는 아직 직접 만져 보지 못한 재료와 알지 못하는 일이 많다. 오늘은 작업대 너머의 거리를 바라본다.",
    "nest": "당신의 어린 시절에는 정해진 시간에 켜지는 가로등과 깨끗하게 닦인 창문이 있었다. 둥지의 규칙은 복잡했지만 그것을 지키는 한 내일도 어제와 비슷할 것이라고 믿을 수 있었다. 장벽 너머의 이야기는 대개 뉴스나 어른들의 낮은 목소리를 통해서만 들려왔다.\n\n열여섯이 된 오늘, 당신은 앞으로 어떤 일을 하며 살아갈지 생각한다. 익숙한 질서 안에 자리를 마련할 수도 있고, 그 바깥을 직접 확인할 수도 있다. 지금까지 누렸던 안정이 앞으로의 모든 선택을 대신해 주지는 않는다. 당신은 처음으로 자신의 미래를 구체적으로 헤아려 본다.",
    "fallen": "한때 당신은 창문 밖의 풍경이 바뀌지 않을 것이라 생각했다. 그러나 생활은 어느 날부터 하나씩 줄어들었다. 익숙한 주소와 물건, 당연하게 여겼던 작은 편의들이 차례로 사라졌다. 남은 것은 그 시절을 기억하는 자신과 얼마 되지 않는 돈이었다.\n\n열여섯 번째 생일, 당신은 낡은 코트의 단추를 채운다. 잃어버린 것을 되찾는 일이 삶의 전부일 필요는 없다. 하지만 무엇을 잃었는지 기억하는 일은 아직 당신의 몫이다. 거리에는 오늘도 일을 구하는 사람과 물건을 파는 사람이 뒤섞여 있다. 당신도 그들 사이로 걸어 들어간다.",
    "wanderer": "당신에게 집은 하나의 주소보다 여러 장소의 기억에 가까웠다. 잠시 머물렀던 방의 천장, 낯선 거리에서 들었던 말투, 떠나는 날 챙겨야 했던 짐의 무게. 새로운 길을 만날 때마다 먼저 돌아갈 길을 확인하는 습관이 생겼다.\n\n열여섯이 된 오늘, 당신은 짐을 다시 살핀다. 이번에도 떠날 준비를 하는 것은 어렵지 않다. 다만 이번에는 어딘가에 머무르는 선택도 가능할지 모른다. 눈앞의 거리는 아직 익숙하지 않다. 그 낯섦이 두려움인지 기대인지는 조금 더 걸어 본 뒤에야 알 수 있을 것이다."
};
for (const b of Object.values(backgrounds)) for (const k of physicalStats) delete b[1][k];

// 새 캐릭터의 나이/분기/소속/기록 상태.
function lifeFresh() {
    return {
        statPoints: 0,
        battleWins: 0,
        battleAchievements: {},
        name: '',
        gender: null,
        background: null,
        quarter: 0,
        activity: 0,
        pending: [],
        seen: {},
        reports: [],
        reportQueue: [],
        baseline: null,
        root: null,
        cost: 0,
        career: null
    };
}

function normalizeLife() {
    if (!s.life) {
        s.life = lifeFresh();
        s.life.name = '이름 없는 해결사';
        s.life.background = 'legacy';
        s.life.career = '해결사';
    }
    normalizeAffiliation();
    normalizeZones();
    normalizeDistrict();
    normalizeJournal();
    if (!s.life.baseline) s.life.baseline = lifeSnapshot();
    if (!s.life.yearBaseline) {
        s.life.yearBaseline = lifeSnapshot();
        s.life.reportQueue = (s.life.reportQueue || []).filter(r => r.year);
        s.life.activity = Math.min(49, Math.floor(s.life.activity / 2));
    }
}

function lifeSnapshot() {
    return {
        stats: Object.fromEntries(Object.keys(statNames).map(k => [k,(s.stats?.[k] ?? 5) + (s.growth?.[k] || 0)])),
        identity: lifeIdentity(),
        journal: s.life.journal?.length || 0,
        staff:(s.life.management?.staff || []).map(p => ({id: p.id, name: p.name, grade: p.grade})),
        office: s.life.management?.customName || s.life.management?.key || null
    };
}

function lifeDate(q = s.life.quarter) {
    return `${16+Math.floor(q/4)}세 ${q%4+1}분기`;
}

function lifeIdentity() {
    if (associationActive()) return membership().name + ' · ' + associationRole() + ' (' + fixerRankName() + ')';
    return (membership() ? (s.life.social.member === 'office' && managementBoss() ? managementName(): membership().name) + (s.life.social.member === 'office' ? ' (' + currentOffice().grade + '급)': '') + ' · ' + (occupation() === '해결사' ? fixerRankName(): rankTitle(s.life.social.member, s.life.social.rank)): null) || (hasLicense() ? `${fixerRankName()} · ${managementBoss()?managementName():'1인 사무소'}`: '무소속');
}

function createLife(name, id, district = 11, gender = 'male') {
    ensureGameRng();
    if (!backgrounds[id]) id = Object.keys(backgrounds)[Math.floor(gameRandom() * Object.keys(backgrounds).length)];
    const b = backgrounds[id];
    s.life = lifeFresh();
    s.life.name = name.trim().slice(0, 30) || randomCitizenName(gender);
    s.life.background = id;
    s.life.gender = gender;
    normalizeAffiliation();
    normalizeJournal();
    s.stats = baseStats();
    for (const[k, v] of Object.entries(b[1])) s.stats[k] += v;
    s.money = b[2];
    s.region = districts[district] ? district: 11;
    s.zones = null;
    normalizeZones();
    s.unlocked = [s.region];
    s.items = {knife: 1, coat: 1, med: 1};
    s.loadout = undefined;
    s.weapon = 'knife';
    s.armor = 'coat';
    s.hp = maxResource('hp');
    s.sp = maxResource('sp');
    s.life.baseline = lifeSnapshot();
    s.life.yearBaseline = lifeSnapshot();
    start('lifeIntro');
}

function creationPage() {
    el('h2', '새로운 삶 · 16세 1분기');
    const region = el('select', null);
    for (const[id, label] of [['random', '무작위 구역'], ...playableDistricts().map(n => [n, n + '구 · ' + districts[n].name])]) {
        const o = el('option', label, region);
        o.value = id;
    }
    el('p', '현재 플레이 가능: 11구 K사');
    const name = el('input', null);
    name.placeholder = '캐릭터 이름 (선택)';
    name.maxLength = 30;
    const select = el('select', null);
    for (const[id, b] of [['random', ['무작위 배경']], ...Object.entries(backgrounds)]) {
        const o = el('option', b[0], select);
        o.value = id;
    }
    const detail = el('p', '출신은 무작위로 결정됩니다.');
    select.onchange = () => {
        const b = backgrounds[select.value];
        detail.textContent = b ? `${b[4]} · ${Object.entries(b[1]).map(([k,v])=>statNames[k]+' +'+v).join(', ')} · ${b[2]} 안`: '출신은 무작위로 결정됩니다.'
    };
    const seed = el('input', null);
    seed.placeholder = '게임 시드 (선택)';
    seed.maxLength = seedMaxLength;
    btn(
        '새로운 삶을 시작한다',
        () => { s.rng = newGameRng(seed.value); createLife(
            name.value,
            select.value,
            region.value === 'random' ? playableDistricts()[Math.floor(gameRandom() * playableDistricts().length)]: Number(region.value)
        ); }
    );
}

// 인카운트 ID를 몇 분기 뒤에 예약한다.
function scheduleLife(id, delay) {
    if (!s.life.seen[id] && !s.life.pending.some(x => x.id === id)) s.life.pending.push({id, due: s.life.quarter + delay});
}

const fixedLife = [{id: 'lifeBirthday', due: 4}, {id: 'lifeAdult', due: 8}];

// 예약 기한과 gate를 만족한 사건을 찾아 실행한다.
function dueLife() {
    const l = s.life;
    const due = [...fixedLife, ...l.pending].filter(x => x.due <= l.quarter && !l.seen[x.id] && eligible(event(x.id))).sort((a, b) => a.due - b.due)[0];
    if (!due) return false;
    l.seen[due.id] = true;
    l.pending = l.pending.filter(x => x.id !== due.id);
    start(due.id);
    return true;
}

// 분기가 끝날 때 성장·연간 기록 등 시간 진행을 처리.
function closeQuarter() {
    const l = s.life;
    // 활동량 소진/수동 분기 넘기기 모두 동일한 결산 경로에서 급여를 지급한다.
    associationPayQuarterSalary();
    if (l.quarter % 4 === 3) {
        normalizeStats();
        l.statPoints += 3;
        const b = l.yearBaseline || lifeSnapshot(), now = lifeSnapshot(), changes = [];
        for (const k of Object.keys(statNames)) {
            const d = now.stats[k] - (b.stats?.[k] ?? now.stats[k]);
            if (d) changes.push(statNames[k] + ' ' + (d > 0 ? '+': '') + d);
        }
        if (b.identity !== now.identity) changes.push('소속 및 직급: ' + b.identity + ' → ' + now.identity);
        for (const p of now.staff) {
            const old = b.staff.find(x => x.id === p.id);
            if (!old) changes.push(p.name + ' 영입 (' + p.grade + '급)');
            else if (old.grade !== p.grade) changes.push(p.name + ' ' + old.grade + '급 → ' + p.grade + '급');
        }
        for (const p of b.staff) if (!now.staff.some(x => x.id === p.id)) changes.push(p.name + ' 소속 종료');
        if (l.associationSalaryYear > 0) {
            changes.push('연간 협회 급여 합계 +' + l.associationSalaryYear.toLocaleString() + '안');
            l.associationSalaryYear = 0;
        }
        const events = [...new Set((l.journal || []).slice(b.journal).map(x => x.text))];
        const r = {year: true, date:(16 + Math.floor(l.quarter / 4)) + '세', changes, events};
        l.reports.push(r);
        l.reportQueue.push(r);
        l.yearBaseline = now;
    }
    l.quarter++;
}

// 활동량 사용 및 초과 여부에 따른 분기 진행.
function spendLife(n) {
    const l = s.life;
    l.activity += Math.max(0, n);
    while (l.activity >= 50) {
        l.activity -= 50;
        closeQuarter();
    }
}

// 현재 인카운트에 기록된 소모 활동량을 최종 처리.
function finishLife() {
    const l = s.life;
    if (l.root === null) return;
    const cost = l.cost;
    l.root = null;
    l.cost = 0;
    spendLife(cost);
}

function manualQuarter(mode) {
    if (!safe() || s.ending || s.life.reportQueue.length || zweiEscortActive() || shiActive()) return;
    const n = 50 - s.life.activity;
    if (mode === 'rest') {
        const recover = n > 0 ? Math.max(1, Math.round(n / 20)) : 0;
        effect({hp: recover, sp: recover});
    }
    if (mode === 'work') effect({money: n * 40});
    spendLife(n);
}

function lifeReport() {
    const r = s.life.reportQueue[0];
    el('h2', r.date + ' · 한 해의 결산');
    for (const t of r.changes || []) el('p', t);
    for (const t of r.events || []) el('p', t);
    if (!r.changes?.length && !r.events?.length) el('p', '특별한 변화 없이 한 해를 보냈다.');
    el('p', '연간 성장 포인트 +3');
    statPointPanel(screen);
    btn('새로운 한 해 시작',() => {
        s.life.reportQueue.shift();
        if (!s.life.reportQueue.length && safe() && !zweiEscortActive() && !shiActive()) dueLife();
    });
}

function lifeControls() {
    if (!safe() || s.ending || zweiEscortActive() || shiActive()) return;
    const b = el('div', null, screen, 'quarter-controls');
    const toggle = el('button', '이번 분기를 넘기기', b);
    toggle.setAttribute('aria-expanded', 'false');
    const menu = el('div', null, b, 'quarter-menu');
    menu.hidden = true;
    toggle.onclick = () => {
        menu.hidden = !menu.hidden;
        toggle.setAttribute('aria-expanded', String(!menu.hidden));
    };
    btn('평범한 일상을 보낸다',() => manualQuarter('idle'), false, menu);
    btn('휴식에 집중한다',() => manualQuarter('rest'), false, menu);
    btn('생계를 위한 일을 한다',() => manualQuarter('work'), false, menu);
    const cancel = el('button', '취소', menu);
    cancel.onclick = () => {
        menu.hidden = true;
        toggle.setAttribute('aria-expanded', 'false');
    };
}

events.push(
    {
        id: 'lifeIntro',
        title: '열여섯 번째 생일',
        story: '새로운 삶이 시작된다.',
        activity: 5,
        choices: [{text: '거리로 나선다', result: '당신은 자신의 길을 찾아 나선다.'}]
    },
    {
        id: 'lifeBirthday',
        title: '열일곱 번째 생일',
        story: '달력의 숫자가 바뀌었다. 열일곱 번째 생일이다. 지난 한 해 동안 걸었던 길과 마주쳤던 얼굴들이 문득 떠오른다. 모든 날에 특별한 일이 있었던 것은 아니지만, 평범하게 지나간 날들 역시 당신이 살아낸 시간이다. 오늘도 거리는 어김없이 하루를 시작한다.',
        activity: 5,
        choices: [{text: '앞으로 나아간다', result: '새로운 한 해가 시작된다.'}]
    },
    {
        id: 'lifeAdult',
        title: '새로운 갈림길',
        story: '열여덟이 된 당신에게 새로운 길이 열렸다.',
        activity: 5,
        choices: [{text: '자신의 길을 찾는다', result: '당신은 미래를 생각한다.'}]
    },
    {
        id: 'lifeFriend',
        title: '골목의 작은 인연',
        story: '계단 중간에 커다란 짐을 내려놓은 주민이 숨을 고르고 있다. 몇 번이나 손잡이를 고쳐 쥐지만 혼자서는 다음 계단을 오르기 어려워 보인다. 그는 당신과 눈이 마주치자 잠시 망설이다가 손을 빌려 줄 수 있겠느냐고 묻는다.',
        activity: 10,
        choices: [
            {
                text: '짐을 옮겨 준다',
                result: '그는 언젠가 보답하겠다고 약속한다.',
                fx: {journal: '골목에서 작은 인연을 맺음', schedule: {id: 'lifeReturn', delay: 2} },
                activity: 15
            },
            {text: '지나간다', result: '각자의 길을 간다.', activity: 5}
        ]
    },
    {
        id: 'lifeReturn',
        title: '다시 만난 주민',
        story: '골목을 걷던 중 누군가 당신을 알아보고 손을 흔든다. 얼마 전 계단에서 짐을 옮기는 일을 도왔던 주민이다. 그는 잊지 않았다는 듯 작은 꾸러미를 내민다. 도시에서 다시 만나는 일이 언제나 나쁜 소식인 것은 아닌 모양이다.',
        activity: 5,
        choices: [{text: '감사의 선물을 받는다', result: '작은 보답을 받았다.', fx: {money: 2500, item: 'med'} }]
    }
);

const journalBirth = {
    orphan: '뒷골목 고아로 자람',
    resident: '뒷골목에서 태어남',
    fixer: '해결사의 자녀로 태어남',
    gang: '조직원의 자녀로 태어남',
    workshop: '공방 기술자의 자녀로 태어남',
    nest: '둥지에서 자람',
    fallen: '둥지에서 몰락함',
    wanderer: '여러 구역을 떠돌며 자람'
};

function normalizeJournal() {
    const l = s.life;
    if (Array.isArray(l.journal)) return;
    l.journal = [];
    if (journalBirth[l.background]) l.journal.push({text: journalBirth[l.background], date: null});
    for (const raw of s.log || []) {
        const split = raw.indexOf(' · ');
        if (split < 0) continue;
        const date = raw.slice(0, split), text = raw.slice(split + 3);
        if (/ (가입|탈퇴|승진)$/.test(text) && Object.values(affiliations).some(a => text.startsWith(a.name + ' '))) l.journal.push({text, date});
    }
    if (l.social?.license) l.journal.push({text: '해결사 자격 취득', date: null});
    if (l.directives?.expelled) l.journal.push({text: '검지에서 제적됨', date: null});
}

// 생활 일지에 기록 항목을 추가한다.
function journalAdd(text) {
    normalizeJournal();
    if (typeof text === 'string' && text.trim()) s.life.journal.push({text: text.trim(), date: lifeDate()});
}

function journalPanel(parent) {
    normalizeJournal();
    const box = el('section', null, parent, 'life-journal');
    el('h3', '일지', box);
    const list = el('ul', null, box, 'life-journal-list');
    for (const entry of s.life.journal) {
        const li = el('li', null, list);
        const title = entry.text.match(/^특색 · (.+) 부여$/);
        if (title) {
            el('span', '특색 · ', li);
            paintColorTitle(el('span', title[1], li), title[1]);
            el('span', ' 부여', li);
        } else el('span', entry.text, li);
        if (entry.date) li.title = entry.date;
    }
    if (!s.life.journal.length) el('small', '아직 기록된 삶의 사건이 없습니다.', box);
}
