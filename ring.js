// ============================================================
// ring.js — 약지 예술·갤러리·인생작
// 유파/작품 제작/등급/전시/심사/인생작 발견/미술 SVG/마에스트로 최종 심사와 연출. 약지 핵심 콘텐츠 전용.
// 제작용 안내: CREATOR_GUIDE.md 참고
// ============================================================

// Ring: saved school, staged works, promotion and passive special equipment.
// 유파 ID(point/beast/body)와 이름·전투 관련 특징.
const ringSchools = {
    point: {
        name: '점묘파',
        weights: [.5, .25, .25],
        stats: ['agi', 'int', 'agi', 'int'],
        titles: ['색채와 구도', '안료 준비', '점의 반복', '세부 묘사'],
        stories: ['작은 점들이 모여 만들어낼 구도를 설계한다.', '안료의 색과 입자를 비교한다.', '캔버스에 정교한 점을 쌓아 올린다.', '빛과 색의 균형을 마지막으로 확인한다.']
    },
    beast: {
        name: '야수파',
        weights: [.2, .3, .5],
        stats: ['cha', 'wil', 'cha', 'wil'],
        titles: ['감정의 구상', '색채 준비', '본능의 표현', '감정의 극대화'],
        stories: ['작품에 담을 감정을 떠올린다.', '강렬한 색과 재료를 고른다.', '규칙을 벗어난 표현을 시도한다.', '마지막 붓질에 감정을 담는다.']
    },
    body: {
        name: '신체파',
        weights: [.3, .5, .2],
        stats: ['int', 'agi', 'int', 'agi'],
        titles: ['형태 연구', '소재 준비', '형태 재구성', '구조의 완성'],
        stories: ['인체 모형의 새로운 형태를 구상한다.', '모형과 조형 재료를 준비한다.', '소재를 재구성하여 새로운 형태를 만든다.', '구조와 표현의 균형을 점검한다.']
    }
};
gear.ringSuit = {
    name: '약지의 흰 정장',
    slot: 'armor',
    def: 4,
    price: 0,
    factionIssue: true,
    placements: [['top', 'bottom']]
};
gear.ringArt = {
    name: '나의 예술',
    slot: 'weapon',
    atk: 0,
    price: 0,
    factionIssue: true,
    placements: [['special']]
};

// 약지의 유파·작품·심사·인생작 상태와 기존 저장 보정.
function ringState() {
    const d = s.life.ring ??= {school: null, art: 0, works: [], work: null, since: 0};
    d.prep ??= [0, 0, 0, 0];
    d.works ??= [];
    d.display ??= [];
    d.display = [...new Set(d.display)].filter(i => Number.isInteger(i) && i >= 0 && i < d.works.length);
    if (d.work) {
        d.work.prep ??= [0, 0, 0, 0];
        d.work.success ??= 0;
    }
    return d;
}

// 약지 작품/진행에 따른 특성 프로필.
function ringProfile(rank, art) {
    const cap = [6, 18, 36][rank] || 6, a = Math.min(cap, Math.max(0, art));
    return {
        cap,
        a,
        damage: Math.floor(5 + (a <= 6 ? a * 5 / 6: a <= 18 ? 5 + (a - 6) * 10 / 12: 15 + (a - 18) * 10 / 18)),
        bleed: 1 + (a >= 18 ? 1: 0) + (a >= 36 ? 1: 0),
        random: Math.floor(a <= 6 ? a * 10 / 6: a <= 18 ? 10 + (a - 6) * 10 / 12: 20 + (a - 18) * 10 / 18),
        rage: Math.floor(a <= 6 ? a * 15 / 6: a <= 18 ? 15 + (a - 6) * 15 / 12: 30 + (a - 18) * 15 / 18),
        step: Math.floor(a <= 6 ? a * 2 / 6: a <= 18 ? 2 + (a - 6) * 2 / 12: 4 + (a - 18) * 2 / 18)
    };
}

// 약지의 예술 관련 전투 특성.
function ringCombat() {
    if (s.life.social.member !== 'ring' || !s.loadout.some(x => x.id === 'ringArt' && x.slots.includes('special'))) return null;
    const d = ringState();
    return {...ringProfile(s.life.social.rank, d.art), school: d.school};
}

function ringMultiplier(b, type) {
    const a = b.ringArt;
    if (!a) return 1;
    const match = {point: '관통', beast: '타격', body: '참격'}[a.school];
    let extra = 0;
    if (a.school === 'beast' && b.p.hp / b.p.max <= .4) extra = a.rage;
    if (a.school === 'body') extra = Math.min(9, Math.max(0, Math.floor((b.q.max - b.q.hp) * 10 / b.q.max))) * a.step;
    return (1 + extra / 100) * (1 + (type === match ? a.damage: 0) / 100);
}

function ringOnHit(b) {
    const a = b.ringArt;
    if (!a || b.q.hp <= 0) return;
    applyKw(b, b.q, '출혈', a.bleed, 1);
    if (a.school === 'beast' && Math.random()<.25) applyKw(b, b.q, '침잠', a.bleed, 1);
    if (a.school === 'point' && Math.random() * 100 < a.random) {
        const k = ['화상', '출혈', '파열', '진동'][Math.floor(Math.random() * 4)];
        applyKw(b, b.q, k, a.bleed, 1);
        blog(b, '나의 예술 · ' + k);
    }
}

function syncRing() {
    const d = ringState(), active = s.life.social.member === 'ring', r = s.life.social.rank || 0, p = ringProfile(r, d.art);
    gear.ringSuit.def = [4, 8, 12][r] || 4;
    gear.ringArt.lore = ringArtLore[d.school] || null;
    gear.ringArt.modeDescription = `${ringSchools[d.school]?.name||'미선택'} · 예술성 ${p.a}/${p.cap} (누적 ${d.art}) · 유형 피해 +${p.damage}% · 출혈 ${p.bleed}` + (d.school === 'point' ? ` · 무작위 디버프 ${p.random}%`: d.school === 'beast' ? ` · 25% 확률로 침잠 위력 ${p.bleed}/횟수 1 · 저체력 공격력 +${p.rage}%`: ` · 적 체력 10% 감소당 공격력 +${p.step}%`);
    for (const id of ['ringSuit', 'ringArt']) {
        if (active) s.items[id] = 1;
        else if (!s.battle) {
            delete s.items[id];
            s.loadout = s.loadout.filter(x => x.id !== id);
        }
    }
}

// Gallery reviews are explicit; ordinary promotion encounters are disabled.

// 약지 진급 관련 조건 확인.
function ringReady() {
    return false;
}

// 일반 갤러리의 작품 평가와 심사 결과.
function ringReview(d, rank) {
    const works = [...new Set(d.display || [])].map(i => d.works[i]).filter(Boolean), own = works.filter(w => w.school === d.school), core = {point: 0, beast: 2, body: 1}[d.school];
    const scored = own.filter(w => Array.isArray(w.scores) && Number.isFinite(w.scores[core]));
    const avg = scored.length ? scored.reduce((n, w) => n + w.scores[core], 0) / scored.length: 0;
    const checks = [
        {label: '같은 유파의 작품 3개 전시', ok: works.length === 3 && own.length === 3},
        {
            label: '모든 작품 범작 이상',
            ok: works.length === 3 && works.every(w => ['범작', '수작', '명작'].includes(w.grade))
        },
        {
            label: '수작 이상 2개',
            ok: own.filter(w => ['수작', '명작'].includes(w.grade)).length >= 2
        },
        {
            label: '핵심 평가 항목 평균 65 이상 (세 작품의 기록 필요)',
            ok: scored.length === 3 && avg >= 65
        }
    ];
    return {checks, avg, ok: rank === 0 && checks.every(c => c.ok)};
}

function ringReviewPanel(parent, d, rank, preview = false) {
    const box = el('section', null, parent, 'ring-gallery-detail');
    el('h3', '갤러리 심사', box);
    if (rank !== 0) {
        ringMasterPanel(box, d, rank);
        return;
    }
    const result = ringReview(d, rank);
    for (const c of result.checks) el('p',(c.ok ? '충족 · ': '미충족 · ') + c.label, box);
    el('small', '핵심 항목 평균 ' + result.avg.toFixed(1), box);
    if (preview) {
        const b = el('button', '심사 결과 미리보기', box);
        b.onclick = () => {
            el('p', result.ok ? '합격 · 도슨트 승진': '불합격 · 미충족 항목을 보완하세요.', box);
            b.disabled = true;
        };
    }
}

put({
    id: 'ring_review_student',
    title: '갤러리 심사',
    story: '도슨트가 당신의 전시 공간을 찾았다. 그는 작품 앞에 멈춰 서서 구도와 표현을 살피고, 당신이 추구하는 사조에 대해 묻는다. 재료의 사연은 묻지 않는다.',
    choices: [
        {text: '작품과 예술관을 설명한다', fx: {ringReviewFinish: true}, activity: 10},
        {text: '심사를 철회한다', fx: {ringReviewCancel: true}, activity: 0}
    ]
});

// 작품 점수를 등급으로 환산.
function ringGrade(scores, school, success = 0) {
    const avg = scores.reduce((n, v, i) => n + v * ringSchools[school].weights[i], 0), low = Math.min(...scores);
    return avg >= 80 && low >= 60 && success >= 3 ? '명작': avg >= 60 && low >= 30 && success >= 1 ? '수작': avg >= 35 ? '범작': '실패';
}

// 일반 제작의 성공 확률.
function ringChance(w) {
    return Math.round(clamp(55 + (totalStats()[ringSchools[w.school].stats[w.stage]] - 5) * 7 + (w.prep[w.stage] || 0), 15, 95));
}

// 선택지의 약지 전용 fx 처리. 일반 효과는 game.js에서 처리된다.
function ringEffect(f) {
    const d = ringState();
    if (f.ringSchool && s.life.social.member === 'ring' && ringSchools[f.ringSchool]) d.school = f.ringSchool;
    if (s.life.social.member !== 'ring') return;
    if (f.ringLifeChoice && d.lifeWork && d.school === d.lifeWork.school && s.life.social.rank === 1) ringLifeChoose(d.lifeWork, ...f.ringLifeChoice);
    if (f.ringMasterAnswer) ringMasterAnswer(d, ...f.ringMasterAnswer);
    if (f.ringMasterPromote && s.life.social.rank === 1 && ringMasterRequirements(d).ok && ringMasterDone(d) && d.master?.active) {
        s.life.social.rank = 2;
        d.master.active = false;
        line('세 마에스트로가 당신의 예술을 인정했다. 마에스트로로 승진했다.');
        record('약지 · 마에스트로 승진');
        journalAdd('약지 · 마에스트로 승진');
        ringMaestroScene();
    }
    if (f.ringReviewCancel) d.review = null;
    if (f.ringReviewFinish) {
        const pending = d.review;
        d.review = null;
        if (pending && s.life.social.rank === 0) {
            const r = ringReview(d, 0);
            for (const c of r.checks) if (!c.ok) line('비평 · ' + c.label);
            if (r.ok) {
                s.life.social.rank = 1;
                d.since = d.works.length;
                line('도슨트는 당신의 작품에 담긴 예술적 가능성을 인정했다. 도슨트로 승진했다.');
                record('약지 · 도슨트 승진');
                journalAdd('약지 · 도슨트 승진');
            } else line('도슨트는 부족한 부분을 보완한 뒤 다시 전시하라고 말한다.');
        }
    }
    if (f.ringPrep && !d.work) {
        const[i, n] = f.ringPrep, old = d.prep[i];
        d.prep[i] = Math.min(20, old + n);
        line(`제작 준비 · ${ringStageNames[i]} 성공률 +${d.prep[i]-old}%p (누적 ${d.prep[i]}/20%p)`);
    }
    if (f.ringStart && !d.work && d.school) {
        d.work = {
            school: d.school,
            stage: 0,
            scores: [24, 24, 24],
            success: 0,
            prep: [...d.prep],
            theme: ringThemes[d.school]?.find(t => t[0] === f.ringStart)?.[0] || null,
            name:(ringThemes[d.school]?.find(t => t[0] === f.ringStart)?.[1] || ringSchools[d.school].name + ' 작품') + ' ' + (d.works.length + 1)
        };
        d.prep = [0, 0, 0, 0];
    }
    if (f.ringCancel) d.work = null;
    if (f.ringStep && d.work) {
        const w = d.work, option = ringWorkOption(w), risk = f.ringStep === 'risk', ok = !risk || Math.random() * 100 < ringChance(w);
        const delta = ok ? (risk ? option.risk: option.safe): [-5, -5, -5];
        if (risk && ok) w.success++;
        w.scores = w.scores.map((v, i) => clamp(v + delta[i], 0, 100));
        w.stage++;
        line(ok ? (risk ? option.good: option.steady): '실험이 뜻대로 진행되지 않아 작품의 균형이 흐트러졌다.');
        if (w.stage === 4) {
            const grade = ringGrade(w.scores, w.school, w.success), gain = {'실패': 0, '범작': 1, '수작': 3, '명작': 6}[grade];
            d.art += gain;
            d.works.push({
                name: w.name,
                school: w.school,
                theme: w.theme,
                grade,
                date: lifeDate(),
                scores: [...w.scores],
                success: w.success
            });
            d.work = null;
            line(`작품 평가: ${grade} · 예술성 +${gain}`);
            record(w.name + ' · ' + grade);
        }
    }
}

const ringStageNames = ['구상', '재료', '제작', '마무리'];
// Each row: safe text, risky text, safe delta, risky delta, safe result, risky result.
// 일반 작품 제작 과정의 데이터.
const ringRows = {
    point: [
        [
            '익숙한 구도를 따라 그린다',
            '색의 대비를 계산해 새로운 구도를 설계한다',
            [12, 8, 10],
            [24, 19, 15],
            '균형 잡힌 구도를 잡았다.',
            '색의 대비가 새로운 깊이를 만들었다.'
        ],
        ['검증된 안료를 사용한다', '서로 다른 입자의 안료를 직접 배합한다', [12, 10, 8], [20, 22, 16], '안료를 안정적으로 준비했다.', '독특한 색의 조합을 발견했다.'],
        ['일정한 간격으로 점을 찍는다', '점의 밀도와 크기를 과감하게 변화시킨다', [14, 8, 8], [26, 16, 18], '정교한 점들이 쌓였다.', '점의 밀도가 생동감을 만들었다.'],
        ['흐릿한 부분을 정리한다', '빛의 착시를 노려 색을 재배치한다', [10, 8, 12], [20, 17, 23], '세부 묘사를 정돈했다.', '빛의 착시가 작품을 완성했다.']
    ],
    beast: [
        ['익숙한 감정을 주제로 삼는다', '상반된 감정을 하나의 주제로 결합한다', [8, 10, 12], [15, 19, 24], '주제가 명확해졌다.', '감정의 충돌이 강렬한 주제를 만들었다.'],
        ['익숙한 색을 준비한다', '강렬한 보색을 실험한다', [10, 8, 12], [16, 22, 20], '색채를 안정적으로 준비했다.', '보색이 강한 긴장감을 만들었다.'],
        ['기존 붓질을 따른다', '본능에 따라 형식을 깨뜨린다', [8, 8, 14], [18, 16, 26], '감정을 차분히 표현했다.', '자유로운 붓질이 감정을 드러냈다.'],
        ['색의 균형을 정리한다', '마지막 붓질로 감정을 극대화한다', [12, 8, 10], [23, 17, 20], '화면을 정리했다.', '마지막 표현이 작품에 힘을 더했다.']
    ],
    body: [
        ['검증된 인체 모형을 연구한다', '새로운 형태와 비례를 고안한다', [10, 12, 8], [19, 24, 15], '형태를 안정적으로 설계했다.', '새로운 비례를 발견했다.'],
        ['익숙한 조형 재료를 고른다', '서로 다른 소재를 결합해 실험한다', [10, 12, 8], [22, 20, 16], '소재를 준비했다.', '새로운 재료 조합을 발견했다.'],
        ['기존 형태를 정교하게 다듬는다', '모형의 구조를 새롭게 재구성한다', [8, 14, 8], [16, 26, 18], '형태가 정돈되었다.', '새로운 구조가 모습을 드러냈다.'],
        ['구조의 균형을 확인한다', '낯선 형태에 통일된 의미를 부여한다', [8, 10, 12], [17, 20, 23], '구조를 안정적으로 완성했다.', '형태와 의미가 하나로 이어졌다.']
    ]
};
// 작품 제작 선택 및 제작 과정 효과 데이터.
const ringOptions = Object.fromEntries(Object.entries(ringRows).map(([id, rows]) => [
    id,
    rows.map(([safeText, riskText, safe, risk, steady, good]) => ({safeText, riskText, safe, risk, steady, good}))
]));

// 작품 주제 선택 데이터.
const ringThemes = {
    "point": [
        [
            "emotion",
            "무수한 감정의 집합",
            [
                [
                    "표정의 수집",
                    "작업실에 인간을 소재로 삼은 습작들이 놓여 있다. 도슨트는 이름 대신 각 작품에 담긴 감정만 기록한다.",
                    "각 표정의 의미를 분류한다",
                    "서로 모순되는 감정을 하나의 구도로 묶는다"
                ],
                ["감정의 색", "인간의 피를 안료로 삼은 견본이 도착했다. 동료는 그것을 평범한 색상표처럼 펼쳐 보인다.", "기존 색상표를 참고한다", "색에 담긴 감정의 대비를 구상한다"],
                [
                    "표정의 점",
                    "인간을 재료로 삼은 화면 위에 수많은 점이 쌓인다. 가까이에서는 흔적일 뿐이지만 멀리서는 얼굴이 된다.",
                    "얼굴의 윤곽을 강조한다",
                    "여러 감정이 동시에 보이는 구도를 택한다"
                ],
                [
                    "하나의 얼굴",
                    "완성된 작품에는 재료였던 사람들의 이름이 남아 있지 않다. 도슨트는 오직 화면의 조화만을 논한다.",
                    "전체의 균형을 정돈한다",
                    "이름 없는 군상의 의미를 강조한다"
                ]
            ]
        ],
        [
            "night",
            "도시의 야경",
            [
                ["창문 너머", "둥지와 뒷골목의 불빛을 관찰한다.", "거리의 윤곽을 기록한다", "빛이 없는 공간을 중심에 둔다"],
                ["밤의 안료", "어둠 속에서 살아남는 색을 고른다.", "검증된 어두운 안료를 쓴다", "미세한 보색을 배합한다"],
                ["불빛의 배열", "창문마다 작은 빛을 쌓는다.", "창문의 간격을 맞춘다", "불규칙한 빛으로 도시의 깊이를 만든다"],
                ["새벽 직전", "어둠과 빛의 경계가 남아 있다.", "번진 부분을 정리한다", "잔상을 이용해 새벽을 암시한다"]
            ]
        ],
        [
            "separation",
            "인간관계의 단절",
            [
                ["빈 자리", "서로 등을 돌린 사람들을 구상한다.", "인물 사이의 거리를 그린다", "빈 공간 자체를 주인공으로 삼는다"],
                ["사라진 색", "연결과 단절을 표현할 색을 찾는다.", "제한된 색을 고른다", "서로 섞이지 않는 안료를 시험한다"],
                ["끊긴 선", "점 사이의 간격이 관계를 나타낸다.", "일정한 간격을 유지한다", "끊어진 점의 흐름을 설계한다"],
                ["남겨진 흔적", "관계가 사라진 자리에 흔적이 남는다.", "윤곽을 정리한다", "보이지 않는 연결을 색으로 암시한다"]
            ]
        ],
        [
            "order",
            "질서 속의 무질서",
            [
                ["규칙의 설계", "격자 위에 도시의 질서를 구상한다.", "대칭 격자를 그린다", "규칙 속 예외를 설계한다"],
                ["반복의 색", "같은 색의 미세한 차이를 비교한다.", "표준 안료를 준비한다", "입자별 반사율을 실험한다"],
                ["어긋난 점", "반복되는 점 사이에 변칙이 생긴다.", "격자를 따라 작업한다", "변칙이 새로운 패턴을 만들게 한다"],
                ["숨은 질서", "혼란 속에서 전체의 규칙을 찾는다.", "불필요한 점을 정리한다", "두 가지 규칙이 동시에 보이게 한다"]
            ]
        ]
    ],
    "beast": [
        [
            "instinct",
            "억압된 본능",
            [
                ["닫힌 우리", "억눌린 감정을 떠올린다.", "감정 하나를 고른다", "복종과 반항을 함께 표현한다"],
                ["우리의 색", "차가운 색과 뜨거운 색을 준비한다.", "익숙한 색을 쓴다", "서로 충돌하는 색을 시험한다"],
                ["벗어나는 형상", "정돈된 화면이 답답하게 느껴진다.", "윤곽 안을 채운다", "붓질로 윤곽을 무너뜨린다"],
                ["해방", "마지막 흔적에 본능을 담는다.", "색을 정돈한다", "억눌린 감정을 한 번에 터뜨린다"]
            ]
        ],
        [
            "hunt",
            "포식자와 피식자",
            [
                [
                    "두 시선",
                    "갤러리의 지난 전시에는 인간을 소재로 한 사냥의 군상이 있었다. 당신은 그 작품에서 포식과 공포의 관계를 읽는다.",
                    "두 존재의 대비를 구상한다",
                    "포식자와 피식자의 경계를 흐린다"
                ],
                [
                    "사냥의 재료",
                    "작업실에 인간의 유해와 짐승의 형상을 담은 소재가 준비되어 있다. 동료는 재료의 사연보다 표현력을 묻는다.",
                    "기존 구도에 맞는 소재를 선택한다",
                    "인간과 짐승의 대비를 강조한다"
                ],
                ["추격", "작업이 진행된 뒤, 인간의 유해는 추격을 표현하는 군상의 일부가 되어 있다.", "추격의 방향을 명확히 한다", "관람자도 사냥의 일부처럼 느끼게 구성한다"],
                [
                    "뒤바뀐 역할",
                    "완성된 군상 앞에서 동료는 어느 쪽이 인간이었는지 묻는다. 당신의 작품에는 그 구분이 중요하지 않다.",
                    "두 형상의 대비를 정돈한다",
                    "포식과 공포의 경계를 지운다"
                ]
            ]
        ],
        [
            "anger",
            "원초적인 분노",
            [
                ["분노의 근원", "분노가 시작된 순간을 떠올린다.", "기억을 정리한다", "서로 다른 분노를 결합한다"],
                ["거친 재료", "거친 표면과 강한 색을 비교한다.", "익숙한 붓을 고른다", "거친 재료로 새로운 질감을 만든다"],
                ["폭발", "색이 화면 밖으로 튈 듯하다.", "붓질의 방향을 조절한다", "형식을 깨고 감정을 표현한다"],
                ["남은 열기", "분노가 가라앉은 뒤의 감정을 살핀다.", "색의 균형을 맞춘다", "잔잔한 색으로 분노를 더욱 강조한다"]
            ]
        ],
        [
            "survival",
            "생존에 대한 갈망",
            [
                ["살아남는 형상", "도시에서 버티는 존재를 떠올린다.", "생존의 장면을 그린다", "절망과 갈망을 한 형상에 담는다"],
                ["메마른 색", "낡은 표면과 선명한 색을 준비한다.", "안정된 재료를 고른다", "거친 표면에 강렬한 색을 시험한다"],
                ["몸부림", "형상이 화면을 밀어내듯 움직인다.", "동작을 정돈한다", "거친 붓질로 생명력을 표현한다"],
                ["마지막 숨", "작품에 남은 생명력을 확인한다.", "형태를 정리한다", "작은 색 하나로 생존의 의지를 강조한다"]
            ]
        ]
    ],
    "body": [
        [
            "motion",
            "수축과 이완",
            [
                [
                    "움직임 연구",
                    "신체파의 작업실에는 인간의 유해로 만든 조형 작품들이 늘어서 있다. 스승은 그것을 인체가 지닌 가능성이라 부른다.",
                    "기존 작품의 자세를 연구한다",
                    "정지와 운동이 공존하는 형태를 구상한다"
                ],
                [
                    "인간이라는 소재",
                    "인간의 신체 조직이 작품의 재료로 배정되었다. 재료 목록에는 이름이 아닌 번호만 적혀 있다.",
                    "기존 조형의 구도를 참고한다",
                    "신체 자체가 표현의 주제가 되도록 구상한다"
                ],
                [
                    "움직이는 조형",
                    "작업이 끝난 뒤 인간의 신체로 이루어진 조형물이 작업대에 놓여 있다. 움직이지 않는데도 동작이 느껴진다.",
                    "형태의 균형을 확인한다",
                    "정지된 형상에 운동의 인상을 강조한다"
                ],
                ["정지와 운동", "스승은 완성된 작품을 바라보며 재료의 과거가 아니라 조형의 아름다움을 평가한다.", "전체의 통일성을 강조한다", "관람 각도마다 다른 의미를 부여한다"]
            ]
        ],
        [
            "limit",
            "신체의 한계",
            [
                ["한계의 기록", "인체 모형이 취할 수 있는 자세를 연구한다.", "기본 가동 범위를 기록한다", "기존 비례를 벗어난 구조를 설계한다"],
                ["하중 연구", "모형을 지탱할 재료를 찾는다.", "안정적인 골격을 고른다", "하중을 분산하는 새 구조를 시험한다"],
                ["균형의 경계", "모형이 쓰러질 듯 균형을 잡는다.", "지지점을 늘린다", "최소한의 지지점으로 균형을 잡는다"],
                ["한계 너머", "완성된 형태의 긴장감을 살핀다.", "구조를 보강한다", "불안정해 보이는 안정성을 완성한다"]
            ]
        ],
        [
            "beauty",
            "불완전한 아름다움",
            [
                ["결핍의 형태", "비대칭 모형에서 새로운 아름다움을 찾는다.", "기존 비례를 기록한다", "결핍을 중심으로 형태를 설계한다"],
                ["다른 질감", "매끄러운 소재와 거친 소재를 비교한다.", "익숙한 소재를 고른다", "서로 다른 질감을 결합한다"],
                ["비대칭 조형", "완벽하지 않은 형태가 드러난다.", "표면을 다듬는다", "비대칭을 더욱 강조한다"],
                ["결핍의 의미", "빈 공간이 작품의 일부가 된다.", "구조를 정돈한다", "빈 공간으로 전체의 의미를 바꾼다"]
            ]
        ],
        [
            "life",
            "새로운 생명의 형태",
            [
                [
                    "낯선 생명",
                    "갤러리 한편에 인간의 유해로 이루어진 낯선 조형물이 전시되어 있다. 당신은 인간이라는 형태가 반드시 지켜져야 하는지 의문을 품는다.",
                    "기존 생명의 형상을 참고한다",
                    "인간의 형태를 벗어난 예술을 구상한다"
                ],
                [
                    "복합 소재",
                    "인간의 신체와 인공 소재가 작업실에 배정되었다. 동료는 어느 쪽도 특별하게 취급하지 않는다.",
                    "소재 사이의 조화를 구상한다",
                    "인간과 인공물의 경계를 주제로 삼는다"
                ],
                ["새로운 구조", "제작을 마친 조형물에는 인간의 흔적이 남아 있지만 더 이상 인간의 모습은 아니다.", "형상의 통일성을 확인한다", "낯선 존재라는 인상을 강조한다"],
                [
                    "생명의 인상",
                    "완성된 작품 앞에서 관람객은 불편함을 느낀다. 마에스트로는 그 불편함에 예술적 의미가 있는지를 묻는다.",
                    "작품의 의도를 명확히 한다",
                    "생명과 사물의 경계에 질문을 던진다"
                ]
            ]
        ]
    ]
};

function ringTheme(w) {
    return ringThemes[w.school]?.find(t => t[0] === w.theme);
}

function ringWorkOption(w) {
    const base = ringOptions[w.school][w.stage], row = ringTheme(w)?.[2][w.stage];
    return row ? {
        ...base,
        safeText: row[2],
        riskText: row[3],
        steady: row[2] + '는 방식으로 작업을 진행했다.',
        good: row[3] + '는 시도가 새로운 표현을 만들어냈다.'
    }: base;
}

// 현재 제작 단계에 해당하는 인카운트 생성.
function ringWorkEvent(w) {
    return ringTheme(w) ? `ring_${w.school}_${w.theme}_${w.stage}`: `ring_${w.school}_${w.stage}`;
}

// 작품별 선택지 관련 데이터.
const ringChoices = Object.entries(ringSchools).map(([id, a]) => ({
    text: a.name + '를 선택한다',
    req: {join: 'ring'},
    fx: {join: 'ring', ringSchool: id},
    activity: 15,
    result: a.name + '의 스튜던트가 되었다.'
}));
put({
    id: 'join_ring',
    title: '당신의 예술은 무엇인가?',
    story: '마에스트로가 서로 다른 사조의 작품을 가리킨다. 어떤 예술을 추구할 것인가?',
    choices: [...ringChoices, {text: '입단을 포기한다', activity: 5}]
});
put({
    id: 'ring_school',
    title: '예술 사조 선택',
    story: '서로 다른 작품들이 같은 공간에 놓여 있다. 어느 하나도 다른 작품의 언어로 온전히 설명할 수 없다. 당신은 그 사이를 천천히 걸으며 앞으로 무엇을 보고, 무엇을 표현하며, 무엇을 예술이라 부를 것인지 생각한다.',
    choices: Object.entries(ringSchools).map(([id, a]) => ({text: a.name, fx: {ringSchool: id}, activity: 0}))
});
put({
    id: 'ring_begin',
    title: '새로운 작품',
    story: '작업대를 정리하고 새로운 작품을 준비한다. 재료비는 1000안이다.',
    choices: [
        {
            text: '기존 방식으로 제작을 시작한다',
            req: {money: 1000},
            fx: {money: -1000, ringStart: true},
            activity: 5
        },
        {text: '돌아간다', activity: 0}
    ]
});
put({
    id: 'ring_cancel',
    title: '미완성 작품',
    story: '지금까지의 작업을 포기할 것인가?',
    choices: [{text: '제작을 중단한다', fx: {ringCancel: true}, activity: 0}, {text: '계속 제작한다', activity: 0}]
});
for (const[id, a] of Object.entries(ringSchools)) for (let i = 0; i < 4; i++) {
    const o = ringOptions[id][i];
    put({
        id: `ring_${id}_${i}`,
        title: a.titles[i],
        story: a.stories[i],
        choices: [
            {text: o.safeText, fx: {ringStep: 'safe'}, activity: 10},
            {
                text: o.riskText + ' [' + statNames[a.stats[i]] + ' 판정]',
                fx: {ringStep: 'risk'},
                activity: 15
            }
        ]
    });
}
for (const[id, themes] of Object.entries(ringThemes)) {
    put({
        id: 'ring_theme_' + id,
        title: '작품 주제 선택',
        story: ringSchools[id].name + '의 새로운 작품을 구상한다. 재료비는 1000안이다.',
        choices: [
            ...themes.map(t => ({
                text: t[1],
                req: {money: 1000},
                fx: {money: -1000, ringStart: t[0]},
                activity: 5
            })),
            {text: '돌아간다', activity: 0}
        ]
    });
    for (const t of themes) for (let i = 0; i < 4; i++) {
        const row = t[2][i], o = ringWorkOption({school: id, theme: t[0], stage: i});
        put({
            id: `ring_${id}_${t[0]}_${i}`,
            title: row[0],
            story: row[1],
            choices: [
                {text: o.safeText, fx: {ringStep: 'safe'}, activity: 10},
                {
                    text: o.riskText + ' [' + statNames[ringSchools[id].stats[i]] + ' 판정]',
                    fx: {ringStep: 'risk'},
                    activity: 15
                }
            ]
        });
    }
}
for (const[i, title, story, stat] of [
    [0, '스승의 강의', '스승이 작품의 구상과 주제를 설명한다.', 'int'],
    [1, '재료 연구', '동료가 새로운 조형 재료의 특성을 연구하고 있다.', 'int'],
    [2, '기법 연습', '작업실에서 새로운 표현 기법을 연습할 기회가 생겼다.', 'agi'],
    [3, '작품 비평', '동료들이 완성된 작품의 장단점을 토론한다.', 'cha']
]) root({
    id: 'ring_prep_' + i,
    title,
    story,
    gate: {member: 'ring', area: 'backstreet'},
    weight: 3,
    choices: [
        {text: '차근차근 배운다', fx: {ringPrep: [i, 5]}, activity: 10},
        {
            text: '직접 분석하고 실험한다',
            test: {stat, target: 5, base: 65, step: 7},
            fx: {ringPrep: [i, 10]},
            activity: 15,
            fail: {activity: 15, result: '충분한 성과를 얻지 못했다.'}
        },
        {text: '자리를 떠난다', activity: 5}
    ]
});
for (const[i, stage] of [[0, 0], [1, 1], [2, 3]]) {
    const e = events.find(e => e.id === `career_ring_${i}_scene`);
    if (e) {
        e.choices[0].fx.ringPrep = [stage, 10];
        e.choices[1].fx.ringPrep = [stage, 5];
    }
}

// 약지 전용 인카운트 등장과 우선순위를 처리.
function ringAdvance() {
    if (s.life.social.member !== 'ring') return false;
    const d = ringState();
    if (!d.school) {
        start('ring_school');
        return true;
    }
    if (d.review && s.zones.area === 'backstreet' && s.life.social.rank === 0) {
        start('ring_review_student');
        return true;
    }
    if (ringMasterAdvance(d)) return true;
    if (ringLifeAdvance(d)) return true;
    if (d.work && s.zones.area === 'backstreet') {
        start(ringWorkEvent(d.work));
        return true;
    }
    return false;
}

function ringPanel(parent) {
    const d = ringState(), box = el('section', null, parent, 'hud-affiliation'), reason = !safe() || s.battle || s.life.reportQueue.length ? '현재 사건을 마친 뒤 가능합니다.': s.zones.area !== 'backstreet' ? '뒷골목에서 가능합니다.': '';
    el('strong', '사조 · ' + (ringSchools[d.school]?.name || '미선택'), box);
    el('small', ['명작', '수작', '범작', '실패'].map(g => g + ' ' + d.works.filter(w => w.grade === g).length).join(' · '), box);
    el('small', s.life.social.rank === 2 ? '최고 직위': d.review ? '갤러리 심사 대기 중': s.life.social.rank === 0 ? '승진: 갤러리 심사': '승진: 인생작 및 마에스트로 심사', box);
    if (d.work) {
        el('small', d.work.name + ' · ' + (ringTheme(d.work)?.[2][d.work.stage][0] || ringSchools[d.work.school].titles[d.work.stage]), box);
        actionButton('제작 중단',() => {
            start('ring_cancel');
            page = 'story'
        }, reason, box);
    } else {
        el('small', '다음 작품 준비 · ' + d.prep.map((n, i) => ringStageNames[i] + ' +' + n + '%p').join(' / '), box);
        actionButton(d.school ? '제작을 시작한다': '사조 선택',() => {
            start(d.school ? 'ring_theme_' + d.school: 'ring_school');
            page = 'story'
        }, reason, box);
    }
    actionButton('나의 갤러리',() => page = 'ringWorks', s.battle ? '전투 중입니다.': '', box);
    actionButton('소속 탈퇴',() => {
        start('leave_ring');
        page = 'story'
    }, reason, box);
}

let ringGalleryTab = 'display', ringGallerySelected = null;

function ringCapacity(rank) {
    return [3, 6, 10][rank] || 3;
}

function ringExhibit(d, i, rank) {
    if (!Number.isInteger(i) || !d.works[i] || d.display.includes(i) || d.display.length >= ringCapacity(rank)) return false;
    d.display.push(i);
    return true;
}

// 개인 갤러리 전시·심사·인생작 화면.
function ringGalleryUI(parent, d, rank, preview = false) {
    const cap = ringCapacity(rank), tabs = el('div', null, parent, 'ring-gallery-tabs');
    const redraw = () => {
        if (preview) {
            parent.replaceChildren();
            ringGalleryUI(parent, d, rank, true);
        } else {
            save();
            render();
        }
    };
    const control = (label, fn, disabled = false, host = parent) => {
        const b = el('button', label, host);
        b.disabled = disabled;
        b.onclick = () => {
            fn();
            redraw();
        };
        return b;
    };
    el('h2', '나의 갤러리', parent);
    el('p', `${ringSchools[d.school]?.name||'미선택'} · ${['스튜던트','도슨트','마에스트로'][rank]} · 전시 ${d.display.length}/${cap}`, parent, 'muted');
    for (const[id, label] of [['display', '전시 작품'], ['storage', '보관 작품'], ['life', '인생작']]) {
        const b = control(label,() => {
            ringGalleryTab = id;
            ringGallerySelected = null;
        }, false, tabs);
        b.setAttribute('aria-pressed', String(ringGalleryTab === id));
    }
    if (ringGalleryTab === 'display') ringReviewPanel(parent, d, rank, preview);
    if (ringGalleryTab === 'life') {
        ringLifePanel(parent, d, rank, preview, control);
        if (preview && ringSchools[d.school]) ringArtPreview(parent, d.school);
        return;
    }
    if (ringGalleryTab === 'display' && d.lifeWork?.complete) {
        const w = d.lifeWork;
        const exhibit = el('section', null, parent, 'ring-gallery-detail');
        el('h3', '대표 작품 · ' + w.name, exhibit);
        ringArtShow(exhibit, w);
        el('p', '인생작 · 일반 전시 공간을 차지하지 않음', exhibit, 'muted');
        control('인생작 상세 보기',() => {
            ringGalleryTab = 'life';
        }, false, exhibit);
    }
    const grid = el('div', null, parent, 'ring-gallery-grid'), ids = ringGalleryTab === 'display' ? d.display: d.works.map((_, i) => i);
    for (const i of ids) {
        const w = d.works[i];
        const b = control('',() => ringGallerySelected = i, false, grid);
        b.className = 'ring-gallery-card';
        b.setAttribute('aria-pressed', String(ringGallerySelected === i));
        const art = el('div', null, b, 'ring-gallery-art');
        const colors = {
            point: ['#293846', '#c3a66d', '#789cae'],
            beast: ['#48262e', '#e29b55', '#b84952'],
            body: ['#393a36', '#b5a38b', '#777e76']
        }[w.school] || ['#333', '#aaa', '#777'];
        let shapes = '';
        for (let j = 0; j < 60; j++) {
            const x = 8 + (j * 37 + i * 19 + j * j * 3) % 84, y = 8 + (j * 23 + i * 13 + j * j * 7) % 84;
            shapes += w.school === 'beast' ? `<path d="M${x} ${y}l${j%13-6} ${j%17-8}" stroke="${colors[1+j%2]}" stroke-width="4"/>`: w.school === 'body' ? `<ellipse cx="${x}" cy="${y}" rx="${2+j%7}" ry="${2+j%12}" fill="${colors[1+j%2]}" opacity=".45"/>`: `<circle cx="${x}" cy="${y}" r="${1+j%3}" fill="${colors[1+j%2]}"/>`;
        }
        art.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="${colors[0]}"/>${shapes}</svg>`;
        el('strong', w.name, b);
        el('small', w.grade + (d.display.includes(i) ? ' · 전시 중': ''), b);
    }
    if (ringGalleryTab === 'display') for (let i = ids.length; i < cap; i++) control('＋ 빈 전시 공간',() => {
        ringGalleryTab = 'storage';
        ringGallerySelected = null;
    }, false, grid).className = 'ring-gallery-empty';
    if (!ids.length && ringGalleryTab === 'storage') el('p', '보관된 작품이 없습니다.', parent);
    const i = ringGallerySelected, w = d.works[i];
    if (w && ids.includes(i)) {
        const detail = el('section', null, parent, 'ring-gallery-detail');
        el('h3', w.name, detail);
        el('p', `${w.grade} · ${ringSchools[w.school]?.name||'미상'} · ${w.date}`, detail);
        if (ringTheme(w)) el('p', '주제 · ' + ringTheme(w)[1], detail);
        if (Array.isArray(w.scores)) for (const[j, label] of ['완성도', '독창성', '표현력'].entries()) {
            const row = el('div', null, detail, 'ring-score');
            el('span', label, row);
            const meter = el('progress', null, row);
            meter.max = 100;
            meter.value = w.scores[j];
            el('span', String(w.scores[j]), row);
        } else el('p', '이전 버전 작품 · 세부 평가 기록 없음', detail, 'muted');
        const input = el('input', null, detail);
        input.value = w.name;
        input.maxLength = 40;
        input.setAttribute('aria-label', '작품 이름');
        control('이름 변경',() => {
            const name = input.value.trim();
            if (name) w.name = name;
        }, false, detail);
        const locked = !preview && !!(currentTaskReason('ring_review_') || currentTaskReason('ring_master_'));
        if (d.display.includes(i)) control('전시 해제',() => {
            d.display = d.display.filter(x => x !== i);
        }, locked, detail);
        else control('전시하기',() => ringExhibit(d, i, rank), locked || d.display.length >= cap, detail);
    }
}

function ringWorksPage() {
    if (s.life.social.member !== 'ring') {
        el('p', '약지 소속만 이용할 수 있습니다.');
        btn('돌아가기',() => page = 'story');
        return;
    }
    const d = ringState();
    ringGalleryUI(screen, d, s.life.social.rank);
    const reason = !safe() || s.battle || s.life.reportQueue.length ? '현재 사건을 마친 뒤 가능합니다.': s.zones.area !== 'backstreet' ? '뒷골목에서 가능합니다.': '';
    const reviewReason = currentTaskReason('ring_review_') || currentTaskReason('ring_master_');
    actionButton('작품 제작',() => {
        start(d.school ? 'ring_theme_' + d.school: 'ring_school');
        page = 'story';
    }, reason || (d.work ? '이미 제작 중인 작품이 있습니다.': ''));
    if (s.life.social.rank === 0) {
        if (d.review) actionButton('심사 신청 취소',() => {
            d.review = null;
        }, reviewReason);
        else actionButton('심사 신청',() => {
            d.review = {day: s.day};
        }, reviewReason || (d.work ? '제작 중인 작품을 먼저 마치세요.': !d.school ? '유파를 먼저 선택하세요.': ''));
    } else if (s.life.social.rank === 1) {
        const m = ringMasterState(d);
        if (m.active) actionButton('최종 심사 중단',() => {
            m.active = false;
        }, reviewReason);
        else actionButton('마에스트로 최종 심사 신청',() => {
            m.active = true;
        }, reviewReason || (!ringMasterRequirements(d).ok ? '최종 심사 조건을 충족하세요.': ''));
    }
    btn('돌아가기',() => page = 'story');
}

function previewRingGallery(rank = 1, school = 'point') {
    const dialog = el('dialog', null, document.body, 'debug-dialog');
    const body = el('div', null, dialog);
    const d = {
        school,
        display: [0, 1],
        works: ['명작', '수작', '범작', '실패'].map((grade, i) => ({
            name: '예시 작품 ' + (i + 1),
            grade,
            school,
            date: '19세 2분기',
            scores: [[88, 81, 85], [74, 65, 78], [45, 52, 38], [15, 20, 22]][i]
        }))
    };
    const oldTab = ringGalleryTab, oldSelected = ringGallerySelected;
    ringGalleryTab = 'display';
    ringGallerySelected = null;
    ringGalleryUI(body, d, rank, true);
    const close = el('button', '닫기', dialog);
    close.onclick = () => dialog.close();
    dialog.addEventListener('close',() => {
        ringGalleryTab = oldTab;
        ringGallerySelected = oldSelected;
        dialog.remove();
    });
    dialog.showModal();
}

function previewRingProduction(school = 'point') {
    const dialog = el('dialog', null, document.body, 'debug-dialog'), body = el('div', null, dialog);
    let w = null;
    function draw() {
        body.replaceChildren();
        el('h2', '작품 제작 미리보기 · ' + ringSchools[school].name, body);
        const button = (label, fn) => {
            const b = el('button', label, body);
            b.onclick = fn;
        };
        if (!w) {
            for (const t of ringThemes[school]) button(t[1],() => {
                w = {
                    school,
                    theme: t[0],
                    stage: 0,
                    scores: [24, 24, 24],
                    success: 0,
                    prep: [0, 0, 0, 0]
                };
                draw();
            });
            return;
        }
        el('p', ringTheme(w)[1] + ' · ' + w.scores.join(' / '), body);
        if (w.stage === 4) {
            el('h3', ringGrade(w.scores, school, w.success), body);
            button('다시 제작',() => {
                w = null;
                draw();
            });
            return;
        }
        const row = ringTheme(w)[2][w.stage], o = ringWorkOption(w);
        el('h3', row[0], body);
        el('p', row[1], body);
        for (const[label, delta, success] of [[o.safeText, o.safe, 0], [o.riskText + ' (성공)', o.risk, 1], [o.riskText + ' (실패)', [-5, -5, -5], 0]]) button(label,() => {
            w.scores = w.scores.map((v, i) => clamp(v + delta[i], 0, 100));
            w.success += success;
            w.stage++;
            draw();
        });
    }
    draw();
    const close = el('button', '닫기', dialog);
    close.onclick = () => dialog.close();
    dialog.addEventListener('close',() => dialog.remove());
    dialog.showModal();
}

// Life work: discoveries are persistent, branching and independent of ordinary production.
const ringLifeLegacyEvents = [
    [
        "city",
        "영감",
        "멀리서 바라본 도시",
        "옥상 난간 너머로 도시의 저녁이 펼쳐진다. 지상에서는 저마다의 사정으로 분주하던 사람들이 이 높이에서는 방향과 색만을 가진 작은 점으로 환원된다. 당신은 그들을 하나의 풍경으로 바라보면서도, 풍경이라는 이름이 얼마나 많은 삶을 지워 버리는지 생각한다.",
        null,
        [
            "개개인의 삶에 주목한다",
            "점 하나의 가치",
            "한 사람의 생애를 하나의 점으로 옮긴다고 해서 그 생애가 작아지는 것은 아니다. 당신은 점의 크기가 아니라 그 안에 압축된 시간으로 작품의 밀도를 결정할 수 있으리라 생각한다."
        ],
        [
            "사라진 점에 주목한다",
            "부재의 형태",
            "군중에서 한 사람이 사라져도 거리는 여전히 붐빈다. 그러나 사라진 자리를 알고 있는 눈에는 이전과 같은 풍경이 존재하지 않는다. 당신은 그 차이 자체를 그려 보고자 한다."
        ]
    ],
    [
        "faces",
        "영감",
        "이름 없는 군상",
        "전시장 중앙에는 인간을 소재로 삼은 군상이 놓여 있다. 수많은 존재가 하나의 형상으로 편입되었으나 명패에 새겨진 이름은 작가의 것뿐이다. 당신은 작품이 완성되는 순간 소재의 이름은 어디로 향하는지 자문한다.",
        null,
        [
            "잊힌 이름을 떠올린다",
            "이름 없는 군상",
            "당신은 이름을 잃은 존재들을 단순한 색의 단위로만 바라보지 않기로 한다. 누구였는지 알 수 없다는 사실마저 하나의 공통된 초상으로 남길 수 있을 것이다."
        ],
        [
            "전체의 인상을 살핀다",
            "집합의 질서",
            "개별 형상에서는 발견할 수 없던 질서가 한 걸음 물러서자 모습을 드러낸다. 당신은 전체가 부분의 단순한 합이 아니라 부분 사이에서 태어나는 또 하나의 형상임을 깨닫는다."
        ]
    ],
    [
        "night",
        "영감",
        "꺼진 창문",
        "밤이 내려앉은 건물에는 무수한 창문이 빛난다. 그 가운데 유독 어두운 창 하나가 시선을 붙든다. 아무것도 발산하지 않는 사각형이 오히려 주변의 빛보다 선명하게 다가오는 까닭은 무엇일까.",
        null,
        [
            "어둠을 기억한다",
            "빛의 부재",
            "어둠은 검은 안료의 다른 이름이 아니라 있어야 할 빛이 없다는 감각일지도 모른다. 당신은 기대와 결핍 사이에서 생기는 색을 작품에 담기로 한다."
        ],
        ["불빛을 기억한다", "도시의 리듬", "켜지고 꺼지는 창문들을 바라보자 건물의 외벽이 악보처럼 느껴진다. 당신은 반복되는 빛과 불규칙한 간격에서 도시만의 박자를 발견한다."]
    ],
    [
        "critic",
        "탐구",
        "냉담한 비평",
        "마에스트로는 당신의 습작을 한참 바라보다가 붓질의 정교함에 대해서는 아무 말도 하지 않는다. 대신 이 그림이 존재해야 할 이유를 묻는다. 칭찬을 기대했던 당신에게 그 질문은 빈 캔버스보다 막막하게 다가온다.",
        null,
        [
            "의도를 다시 생각한다",
            "표현의 목적",
            "당신은 무엇을 그렸는지가 아니라 왜 그것을 그려야 했는지부터 다시 적어 내려간다. 표현은 목적을 대신하는 장식이 아니라 목적에 도달하기 위한 언어여야 한다."
        ],
        [
            "기교의 한계를 인정한다",
            "기교 너머",
            "완벽하게 배열된 점들도 아무런 필연성 없이 놓였다면 장식에 머무를 뿐이다. 당신은 숙련된 손이 반드시 깊은 사유를 보증하지는 않는다는 사실을 인정한다."
        ]
    ],
    [
        "archive",
        "탐구",
        "폐기된 기록",
        "창고 구석에는 이미 작품의 재료로 편입된 사람들의 기록이 쌓여 있다. 한때 주소와 직업을 나타냈던 글자들은 이제 재고를 구별하는 표식에 지나지 않는다. 종이 위의 생애와 선반 위의 분류 사이에는 설명되지 않는 간극이 있다.",
        null,
        [
            "기록을 읽는다",
            "소재의 과거",
            "당신은 기록을 읽으며 소재가 작품에 들어오기 전에도 하나의 시간을 지녔음을 되새긴다. 그 시간을 표현에 포함한다면 같은 색이라도 서로 다른 무게를 가질 것이다."
        ],
        ["분류 자체를 연구한다", "분류의 폭력", "분류표는 서로 다른 삶을 동일한 규격 아래 놓는다. 당신은 그 무심한 질서가 도시의 폭력을 드러내는 형식이 될 수 있다고 생각한다."]
    ],
    [
        "color",
        "기법",
        "빛의 거리",
        "동료가 완성한 그림은 가까이에서는 서로 충돌하는 색의 파편처럼 보인다. 몇 걸음 물러서자 파편들은 이전에 없던 빛을 이루며 하나의 풍경으로 나타난다. 그림은 그대로인데 보는 위치만으로 작품이 달라진다.",
        null,
        [
            "거리의 효과를 연구한다",
            "시점의 변화",
            "당신은 관객의 이동 또한 작품을 구성하는 시간으로 받아들인다. 하나의 화면에 여러 거리를 위한 서로 다른 의미를 배치할 수 있을 것이다."
        ],
        ["색의 관계를 연구한다", "색채의 대비", "서로 섞이지 않은 색들이 눈 안에서 새로운 인상을 만든다. 당신은 안료 자체보다 이웃한 색과의 관계를 통해 빛을 설계하기로 한다."]
    ],
    [
        "pigment",
        "소재",
        "안료 견본",
        "작업실에 출처가 다른 안료 견본들이 도착한다. 인간에게서 비롯된 재료와 공방에서 생산된 색은 나란히 놓이면 쉽게 구별되지 않는다. 눈으로 확인할 수 없는 차이도 예술의 일부가 될 수 있는지 고민하게 된다.",
        null,
        [
            "인간 유래 안료를 선택한다",
            "인간의 흔적",
            "당신은 색에 앞서 존재했던 삶의 흔적을 작품의 일부로 받아들인다. 관객이 그 출처를 알게 되는 순간 같은 색도 다른 의미로 읽힐 것이다."
        ],
        [
            "공방 안료를 선택한다",
            "인공의 색",
            "당신은 특정한 과거를 빌리지 않는 색을 선택한다. 색의 의미를 재료의 내력에 의존시키지 않고 화면 속 관계에서 새롭게 태어나게 하고자 한다."
        ]
    ],
    [
        "canvas",
        "소재",
        "버려진 캔버스",
        "폐기된 전시품의 캔버스가 작업실 한쪽에 기대어 있다. 희미한 색과 지워진 구도가 아직 표면에 남아 있다. 새 작품을 시작한다는 것이 반드시 이전의 모든 것을 없애는 일이어야 할까.",
        null,
        ["흔적을 보존한다", "지난 작품의 흔적", "당신은 남겨진 흔적을 결함이 아닌 이전 작가의 시간으로 받아들인다. 새 작품은 그 위에 놓이는 또 하나의 층이 될 것이다."],
        ["빈 화면을 선택한다", "새로운 바탕", "당신은 이전의 형상에 답해야 한다는 의무에서 벗어나기로 한다. 비어 있는 바탕은 과거의 부정이 아니라 아직 결정되지 않은 가능성이다."]
    ],
    [
        "debate",
        "정체성",
        "예술가들의 논쟁",
        "작업실의 긴 탁자를 사이에 두고 동료들의 논쟁이 이어진다. 한쪽은 소재가 지닌 내력이 작품의 본질이라고 주장하고, 다른 쪽은 작가의 구성 없이는 그것도 무의미한 물질에 지나지 않는다고 반박한다. 당신에게도 어느 쪽에 무게를 둘 것인지 질문이 돌아온다.",
        null,
        [
            "소재의 이야기를 중시한다",
            "기억의 예술",
            "당신은 소재가 지닌 고유한 이야기를 작품 속에 녹여 냄으로써 다른 무엇으로도 대체할 수 없는 고유성을 끌어낼 수 있다고 논한다. 작가의 역할은 그 기억을 지우는 것이 아니라 새로운 형식 안에서 다시 발언하게 만드는 것이라 생각한다."
        ],
        [
            "구성의 의미를 중시한다",
            "관계의 예술",
            "당신은 소재의 내력이 아무리 특별하더라도 그것만으로 작품이 성립하지는 않는다고 답한다. 각각의 요소가 맺는 관계를 통해 본래 없었던 의미를 창조하는 것이 작가의 몫이라 논한다."
        ]
    ],
    [
        "silence",
        "정체성",
        "침묵하는 관객",
        "관객 하나가 작품 앞에 오래 머문다. 감탄도 비난도 없이 시선만이 화면을 오간다. 당신은 그 침묵이 무관심인지, 아직 언어를 얻지 못한 감상인지 분간하지 못한다.",
        null,
        [
            "침묵을 존중한다",
            "침묵의 의미",
            "당신은 감상이 반드시 말로 번역되어야 하는 것은 아니라고 생각한다. 작품과 관객 사이에 남겨진 침묵도 표현이 도달한 하나의 장소일 것이다."
        ],
        [
            "불편함을 질문한다",
            "불편한 진실",
            "당신은 관객에게 어떤 부분이 마음을 불편하게 했는지 묻는다. 쉽게 설명되지 않는 거부감 속에도 작품이 건드린 진실이 있을 수 있음을 발견한다."
        ]
    ],
    [
        "absence",
        "탐구",
        "비어 있는 자리",
        "동료의 작품을 바라보다가 색이 놓이지 않은 부분에 시선이 멈춘다. 이전에 도시의 점들을 관찰하며 품었던 질문이 되살아난다. 그려진 형상보다 그려지지 않은 공간이 더 많은 것을 말할 수도 있지 않을까.",
        'city',
        ["여백을 중심에 둔다", "여백의 탐구", "당신은 여백을 남은 공간이 아니라 구도를 지배하는 주체로 삼기로 한다. 점들은 그 침묵의 윤곽을 드러내는 증거가 될 것이다."],
        ["흔적과 여백을 비교한다", "흔적과 여백", "흔적이 없다면 여백도 단순한 빈 공간일 뿐이다. 당신은 존재와 부재가 서로를 증명하는 관계를 탐구하기 시작한다."]
    ],
    [
        "names",
        "탐구",
        "작품의 명패",
        "군상 작품의 명패를 다시 읽는다. 작가의 이름은 또렷하지만 작품을 이루는 존재들의 이름은 어디에도 없다. 하나의 이름이 수많은 이름을 대신하는 이 전시의 관습이 새삼 낯설게 느껴진다.",
        'faces',
        ["간극을 기록한다", "이름의 간극", "당신은 명패와 작품 사이의 불균형 자체를 기록한다. 이름을 가진 자와 이름을 잃은 자의 거리를 표현의 일부로 삼을 수 있을 것이다."],
        ["익명성을 연구한다", "익명의 의미", "익명성은 개별성을 빼앗지만 동시에 서로 다른 존재를 하나의 집단으로 읽게 한다. 당신은 그 양면성을 작품에서 드러내고자 한다."]
    ],
    [
        "shadow",
        "기법",
        "새벽의 잔상",
        "새벽빛이 번지면서 밤의 색들이 서서히 자취를 감춘다. 그러나 눈을 감으면 조금 전까지 보았던 빛의 흔적이 남아 있다. 당신은 화면 밖으로 사라진 색도 감상 속에서는 지속될 수 있음을 생각한다.",
        'night',
        ["잔상을 강조한다", "잔상의 기법", "당신은 실제로 놓인 색과 관객의 눈에 남는 색을 구분한다. 사라진 뒤에도 이어지는 인상을 하나의 표현 기법으로 삼는다."],
        ["대비를 강조한다", "명암의 기법", "밝음은 어둠과 마주할 때 비로소 그 강도를 드러낸다. 당신은 두 영역의 경계에서 생기는 긴장으로 화면의 깊이를 만들기로 한다."]
    ],
    [
        "revision",
        "기법",
        "비평 이후",
        "마에스트로의 질문을 떠올리며 습작들을 다시 펼친다. 어제까지 만족스러웠던 구도가 오늘은 자신의 의도를 가리고 있는 듯하다. 당신은 익숙한 아름다움을 버리는 일부터 시작해야 할지도 모른다.",
        'critic',
        [
            "구도를 바꾼다",
            "구도의 재해석",
            "당신은 중심과 주변의 위치를 바꾸며 같은 요소들이 다른 의미를 만드는 과정을 살핀다. 구도는 사물을 담는 그릇이 아니라 의미를 결정하는 문법임을 깨닫는다."
        ],
        ["표현을 절제한다", "절제의 기법", "당신은 의도를 흐리는 장식들을 덜어 낸다. 표현의 강도는 요소의 수가 아니라 남겨진 요소의 필연성에서 비롯될 수 있다."]
    ],
    [
        "ledger",
        "정체성",
        "번호와 이름",
        "창고에서 보았던 기록의 번호가 좀처럼 잊히지 않는다. 서로 다른 사람에게 부여된 숫자는 질서정연하지만 그 질서 속에는 각자의 생애가 없다. 당신은 기록을 읽는 행위와 작품을 보는 행위가 얼마나 닮았는지 생각한다.",
        'archive',
        [
            "기록을 작품에 남긴다",
            "기억의 기록",
            "당신은 기록의 일부를 작품의 언어로 남기기로 한다. 그림이 기억을 대신할 수는 없더라도 기억이 사라졌다는 사실을 증언할 수는 있을 것이다."
        ],
        ["번호의 의미를 묻는다", "번호의 의미", "번호는 존재를 구별하면서 동시에 그 존재의 차이를 지운다. 당신은 그 모순을 반복되는 점의 형식으로 표현하고자 한다."]
    ],
    [
        "distance",
        "기법",
        "두 개의 시선",
        "당신은 습작 앞에서 가까워졌다가 멀어지기를 반복한다. 가까이에서는 개별적인 점이, 멀리에서는 그 점들이 이룬 형상이 눈에 들어온다. 어느 쪽도 다른 쪽을 완전히 설명하지 못한다.",
        'color',
        ["두 시점을 연결한다", "이중 시점", "당신은 두 거리에서 얻는 감상이 서로를 보완하도록 구도를 설계한다. 관객의 이동이 작품의 두 문장을 이어 주는 접속사가 될 것이다."],
        ["차이를 유지한다", "시점의 단절", "당신은 두 시점의 불일치를 굳이 해소하지 않기로 한다. 가까이에서 발견한 진실이 멀리서 본 질서와 충돌하는 순간을 작품에 남긴다."]
    ],
    [
        "sample",
        "탐구",
        "색의 출처",
        "안료 견본 옆에 출처를 적은 작은 표식을 놓아 본다. 표식을 읽기 전과 후의 감상이 달라지는지 스스로 시험한다. 색은 변하지 않았지만 그 색을 바라보는 당신의 생각은 이미 달라져 있다.",
        'pigment',
        ["출처를 드러낸다", "색의 기억", "당신은 출처에 관한 지식도 감상의 일부라는 결론을 내린다. 색이 간직한 기억을 드러내는 장치를 작품에 포함하기로 한다."],
        ["색 자체에 집중한다", "색의 독립성", "당신은 출처를 모르는 관객에게도 성립하는 표현을 추구한다. 색이 화면 안에서 맺는 관계만으로 독립적인 의미를 얻도록 연구한다."]
    ],
    [
        "trace",
        "기법",
        "겹쳐진 시간",
        "바탕 위에 새로운 구도를 상상하자 이전 화면의 존재 여부가 새삼 중요해진다. 무엇을 남기고 무엇을 덮을 것인가 하는 문제는 곧 어떤 시간을 작품에 허락할 것인가 하는 문제처럼 느껴진다.",
        'canvas',
        ["과거를 남긴다", "시간의 중첩", "당신은 이전의 시간을 새로운 형상 아래에서도 읽을 수 있도록 구성한다. 하나의 화면에 서로 다른 시기가 공존하는 방식을 확립한다."],
        ["새로운 화면을 만든다", "시간의 단절", "당신은 과거와 현재를 억지로 연결하지 않기로 한다. 단절 또한 시간의 한 형태이며, 새로운 시작이 지닌 낯섦을 표현할 수 있다."]
    ],
    [
        "answer",
        "정체성",
        "나의 대답",
        "지난 논쟁에 참여했던 동료가 당신의 작업실을 찾아온다. 그는 그날의 주장이 지금도 유효한지 묻는다. 당신은 말로 내세웠던 신념이 실제 작품 앞에서도 견딜 수 있는지 돌아본다.",
        'debate',
        ["관점을 지킨다", "예술관의 확립", "당신은 자신의 관점을 다시 설명하며 그것이 단순한 취향이 아닌 제작의 기준임을 확인한다. 앞으로의 선택을 판단할 하나의 축이 생겼다."],
        ["관점을 넓힌다", "예술관의 확장", "당신은 상대의 주장에도 자신의 관점이 설명하지 못하는 부분이 있음을 인정한다. 예술관을 버리는 대신 그 경계를 넓히기로 한다."]
    ],
    [
        "audience",
        "정체성",
        "두 번째 관객",
        "두 번째 관객은 앞선 관객과 전혀 다른 감상을 남긴다. 같은 점과 같은 색을 보았는데도 그들이 읽어 낸 이야기는 서로 어긋난다. 당신은 작품이 작가의 손을 떠난 이후에도 계속 만들어지는 것인지 고민한다.",
        'silence',
        ["차이를 받아들인다", "해석의 다양성", "당신은 서로 다른 해석을 작품의 실패로 여기지 않는다. 관객마다 다른 경험이 화면에 더해지면서 작품의 의미가 확장될 수 있다."],
        ["의도를 돌아본다", "작가의 의도", "당신은 해석의 차이 속에서도 자신이 전달하려던 핵심이 남아 있는지 살핀다. 자유로운 감상과 작가의 의도가 공존할 방법을 찾고자 한다."]
    ],
    [
        "compose",
        "기법",
        "흩어진 점들",
        "지금까지의 발견들을 작업대 위에 펼쳐 놓는다. 각각은 독립된 의미를 지니지만 한 화면에 모았을 때에는 서로의 목소리를 가리기도 한다. 당신은 발견을 모으는 일과 작품을 만드는 일이 다르다는 사실을 실감한다.",
        'absence',
        ["여백을 살린다", "여백의 구성", "당신은 모든 발견을 화면에 채워 넣는 대신 비워 둘 자리를 먼저 결정한다. 여백이 나머지 점들의 방향을 정하도록 구도를 확립한다."],
        ["점의 관계를 살린다", "관계의 구성", "당신은 각각의 점이 다른 점에 어떤 의미를 부여하는지 살핀다. 개별 요소의 아름다움보다 관계의 필연성을 기준으로 구도를 완성한다."]
    ],
    [
        "palette",
        "소재",
        "마지막 색상표",
        "작업대에 늘어놓은 색상표는 지금까지의 탐구를 압축한 듯하다. 그러나 가능한 모든 색을 사용한다면 오히려 작품의 목소리가 흐려질 수도 있다. 당신은 색을 고르는 일이 무엇을 포기할지 정하는 일이기도 함을 깨닫는다.",
        'sample',
        ["제한된 색을 택한다", "절제된 팔레트", "당신은 소수의 색만 남겨 그 사이의 미묘한 차이를 강조한다. 제한된 언어 안에서 더 많은 의미를 말할 수 있는 팔레트를 마련한다."],
        ["다양한 색을 택한다", "다채로운 팔레트", "당신은 서로 다른 출처와 인상을 가진 색들을 함께 남긴다. 이질적인 색들이 충돌하면서도 하나의 화면을 이루도록 팔레트를 구성한다."]
    ],
    [
        "study",
        "탐구",
        "습작의 벽",
        "작업실 벽을 습작들이 가득 채우고 있다. 처음에는 무관해 보였던 그림들 사이에서 반복되는 질문과 형상이 눈에 들어온다. 당신은 자신이 의식하지 못했던 예술적 습관을 마주한다.",
        'revision',
        ["공통점을 찾는다", "습작의 통일성", "당신은 습작들을 관통하는 공통된 질문을 찾아낸다. 그것을 인생작의 중심에 두어 흩어진 시도들이 하나의 탐구였음을 드러내기로 한다."],
        ["차이를 찾는다", "습작의 다양성", "당신은 습작마다 달라진 관점과 표현을 살핀다. 변화의 과정 자체가 자신의 예술을 설명하는 중요한 증거가 될 수 있다."]
    ],
    [
        "statement",
        "정체성",
        "작가의 선언",
        "당신은 작품 옆에 놓일 선언문을 쓰기 위해 빈 종이를 펼친다. 지금까지 얻은 발견을 모두 나열하는 것만으로는 자신의 예술을 설명할 수 없다. 수많은 문장 가운데 무엇을 끝까지 남길 것인지 결정해야 한다.",
        'answer',
        [
            "기억을 중심에 둔다",
            "기억의 선언",
            "당신은 사라진 존재와 남겨진 흔적을 작품의 중심에 두겠다고 선언한다. 점 하나하나는 잊힌 시간에 부여하는 새로운 자리라는 생각을 글로 남긴다."
        ],
        [
            "관계를 중심에 둔다",
            "관계의 선언",
            "당신은 독립된 요소들이 서로를 변화시키는 관계를 작품의 중심에 두겠다고 선언한다. 의미는 어느 한 점에 갇히지 않고 그 사이에서 태어난다는 관점을 정리한다."
        ]
    ],
    [
        "finalstudy",
        "기법",
        "마지막 습작",
        "마지막 습작 앞에서 당신은 한동안 손을 움직이지 않는다. 이제 무엇을 더할 수 있는가보다 무엇을 더하지 않아야 하는가가 중요해졌다. 완성이란 모든 가능성을 실현하는 것이 아니라 하나의 가능성을 선택하는 일일지도 모른다.",
        'distance',
        [
            "전체를 정돈한다",
            "최종 구도",
            "당신은 화면 전체의 흐름을 정돈하며 각각의 요소가 있어야 할 자리를 확정한다. 더 이상 개별적인 발견들이 아니라 하나의 작품으로 읽히는 구도를 얻는다."
        ],
        [
            "세부를 강조한다",
            "최종 세부",
            "당신은 전체에 묻혀 있던 작은 차이들을 다시 살린다. 관객이 가까이 다가왔을 때에도 작품이 새로운 이야기를 건넬 수 있도록 마지막 세부를 확립한다."
        ]
    ]
];
// 인생작 발견의 첫 단계 관련 데이터.
const ringLifeRoots = ['city', 'critic', 'color', 'pigment', 'debate'];
// 발견 분류 및 분류별 관리 정보.
const ringLifeKinds = ['영감', '탐구', '기법', '소재', '정체성'];
// 첫 분기 선택에 대응하는 후속 발견 데이터.
const ringLifeBranches = [
    ['city', 0, 'names', '대체될 수 없는 점'],
    ['city', 1, 'absence', '비어 있는 자리'],
    ['critic', 0, 'study', '표현의 필연성'],
    ['critic', 1, 'revision', '기교의 침묵'],
    ['color', 0, 'distance', '두 개의 시선'],
    ['color', 1, 'shadow', '색과 색 사이'],
    ['pigment', 0, 'sample', '색의 출처'],
    ['pigment', 1, 'palette', '인공의 팔레트'],
    ['debate', 0, 'ledger', '기억의 기록'],
    ['debate', 1, 'statement', '관계의 선언']
];
// 인생작 관련 인카운트 데이터.
const ringLifeEvents = ringLifeRoots.map(id => ringLifeLegacyEvents.find(e => e[0] === id)).concat(ringLifeBranches.map(([root, i, source, title]) => {
    const r = ringLifeLegacyEvents.find(e => e[0] === root), e = ringLifeLegacyEvents.find(e => e[0] === source);
    return [root + '_' + i, r[1], title, r[5 + i][2] + '\n\n' + e[3], [root, i], ...e.slice(5)];
}));
ringLifeEvents.push([
    'synthesis',
    '종합',
    '하나의 화폭',
    '작업실에 쌓인 기록과 습작을 펼친다. 서로 다른 순간에 얻은 발견들은 이제 하나의 화면 안에서 서로의 의미를 바꾸기 시작한다.\n\n당신은 모든 점을 놓을 자리가 정해졌음을 느낀다. 작품은 더 이상 발견의 목록이 아니라 당신이 도시를 바라보는 방식 그 자체다.',
    null,
    [
        '발견들을 하나의 작품으로 종합한다',
        '',
        '당신은 각 발견이 서로를 가리지 않고 새로운 의미를 낳도록 화면을 정돈한다. 마지막 점이 놓이자 비로소 작품은 당신의 손을 떠날 준비를 마친다.'
    ]
]);

// 추가 유파의 인생작 데이터.
const ringExtraLifeEvents = [
    [
        "beast_0",
        "영감",
        "우리 안의 울음",
        "폐쇄된 전시실에서 짐승의 울음이 녹음된 음반을 듣는다. 소리가 멎은 뒤에도 관객들의 얼굴에는 불안이 남아 있다.\n\n당신은 익숙한 해석을 잠시 거두고, 눈앞의 작품이 무엇을 감추고 무엇을 드러내는지 생각한다.",
        null,
        [
            "억눌린 야성에 주목한다",
            "억눌린 야성",
            "당신은 억눌린 야성이라는 관점에서 작품을 다시 바라본다. 드러난 공포만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ],
        [
            "드러난 공포에 주목한다",
            "드러난 공포",
            "당신은 드러난 공포이라는 관점에서 작품을 다시 바라본다. 억눌린 야성만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ]
    ],
    [
        "beast_0_0",
        "영감",
        "침묵의 포효",
        "이전에 기록한 「억눌린 야성」를 다시 펼친다. 폐쇄된 전시실에서 짐승의 울음이 녹음된 음반을 듣는다. 소리가 멎은 뒤에도 관객들의 얼굴에는 불안이 남아 있다.\n\n같은 광경도 이전과는 다른 질문을 던진다. 당신은 그 발견을 단순한 주장으로 남겨 두지 않고 작품의 형식으로 옮기려 한다.",
        ["beast_0", 0],
        [
            "절제된 분노에 주목한다",
            "절제된 분노",
            "당신은 절제된 분노이라는 관점에서 작품을 다시 바라본다. 파열의 충동만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ],
        [
            "파열의 충동에 주목한다",
            "파열의 충동",
            "당신은 파열의 충동이라는 관점에서 작품을 다시 바라본다. 절제된 분노만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ]
    ],
    [
        "beast_0_1",
        "영감",
        "도망치는 그림자",
        "이전에 기록한 「드러난 공포」를 다시 펼친다. 폐쇄된 전시실에서 짐승의 울음이 녹음된 음반을 듣는다. 소리가 멎은 뒤에도 관객들의 얼굴에는 불안이 남아 있다.\n\n같은 광경도 이전과는 다른 질문을 던진다. 당신은 그 발견을 단순한 주장으로 남겨 두지 않고 작품의 형식으로 옮기려 한다.",
        ["beast_0", 1],
        [
            "생존의 감각에 주목한다",
            "생존의 감각",
            "당신은 생존의 감각이라는 관점에서 작품을 다시 바라본다. 공포의 역전만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ],
        [
            "공포의 역전에 주목한다",
            "공포의 역전",
            "당신은 공포의 역전이라는 관점에서 작품을 다시 바라본다. 생존의 감각만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ]
    ],
    [
        "beast_1",
        "탐구",
        "포식자의 눈",
        "동료가 인간과 짐승의 초상을 나란히 전시했다. 어느 쪽이 포식자인지 설명하는 명패는 없다.\n\n당신은 익숙한 해석을 잠시 거두고, 눈앞의 작품이 무엇을 감추고 무엇을 드러내는지 생각한다.",
        null,
        [
            "욕망의 본질에 주목한다",
            "욕망의 본질",
            "당신은 욕망의 본질이라는 관점에서 작품을 다시 바라본다. 피식자의 시선만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ],
        [
            "피식자의 시선에 주목한다",
            "피식자의 시선",
            "당신은 피식자의 시선이라는 관점에서 작품을 다시 바라본다. 욕망의 본질만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ]
    ],
    [
        "beast_1_0",
        "탐구",
        "굶주림의 초상",
        "이전에 기록한 「욕망의 본질」를 다시 펼친다. 동료가 인간과 짐승의 초상을 나란히 전시했다. 어느 쪽이 포식자인지 설명하는 명패는 없다.\n\n같은 광경도 이전과는 다른 질문을 던진다. 당신은 그 발견을 단순한 주장으로 남겨 두지 않고 작품의 형식으로 옮기려 한다.",
        ["beast_1", 0],
        [
            "끝없는 결핍에 주목한다",
            "끝없는 결핍",
            "당신은 끝없는 결핍이라는 관점에서 작품을 다시 바라본다. 충족의 허상만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ],
        [
            "충족의 허상에 주목한다",
            "충족의 허상",
            "당신은 충족의 허상이라는 관점에서 작품을 다시 바라본다. 끝없는 결핍만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ]
    ],
    [
        "beast_1_1",
        "탐구",
        "뒤집힌 시선",
        "이전에 기록한 「피식자의 시선」를 다시 펼친다. 동료가 인간과 짐승의 초상을 나란히 전시했다. 어느 쪽이 포식자인지 설명하는 명패는 없다.\n\n같은 광경도 이전과는 다른 질문을 던진다. 당신은 그 발견을 단순한 주장으로 남겨 두지 않고 작품의 형식으로 옮기려 한다.",
        ["beast_1", 1],
        [
            "응시의 저항에 주목한다",
            "응시의 저항",
            "당신은 응시의 저항이라는 관점에서 작품을 다시 바라본다. 연약함의 권위만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ],
        [
            "연약함의 권위에 주목한다",
            "연약함의 권위",
            "당신은 연약함의 권위이라는 관점에서 작품을 다시 바라본다. 응시의 저항만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ]
    ],
    [
        "beast_2",
        "기법",
        "붓이 남긴 상처",
        "습작의 거친 붓자국과 매끈한 표면을 비교한다. 같은 분노가 서로 다른 표면에서 전혀 다른 목소리를 낸다.\n\n당신은 익숙한 해석을 잠시 거두고, 눈앞의 작품이 무엇을 감추고 무엇을 드러내는지 생각한다.",
        null,
        [
            "격렬한 필치에 주목한다",
            "격렬한 필치",
            "당신은 격렬한 필치이라는 관점에서 작품을 다시 바라본다. 억제된 색채만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ],
        [
            "억제된 색채에 주목한다",
            "억제된 색채",
            "당신은 억제된 색채이라는 관점에서 작품을 다시 바라본다. 격렬한 필치만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ]
    ],
    [
        "beast_2_0",
        "기법",
        "흔들리는 손",
        "이전에 기록한 「격렬한 필치」를 다시 펼친다. 습작의 거친 붓자국과 매끈한 표면을 비교한다. 같은 분노가 서로 다른 표면에서 전혀 다른 목소리를 낸다.\n\n같은 광경도 이전과는 다른 질문을 던진다. 당신은 그 발견을 단순한 주장으로 남겨 두지 않고 작품의 형식으로 옮기려 한다.",
        ["beast_2", 0],
        [
            "불규칙한 리듬에 주목한다",
            "불규칙한 리듬",
            "당신은 불규칙한 리듬이라는 관점에서 작품을 다시 바라본다. 폭발하는 색만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ],
        [
            "폭발하는 색에 주목한다",
            "폭발하는 색",
            "당신은 폭발하는 색이라는 관점에서 작품을 다시 바라본다. 불규칙한 리듬만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ]
    ],
    [
        "beast_2_1",
        "기법",
        "정적의 긴장",
        "이전에 기록한 「억제된 색채」를 다시 펼친다. 습작의 거친 붓자국과 매끈한 표면을 비교한다. 같은 분노가 서로 다른 표면에서 전혀 다른 목소리를 낸다.\n\n같은 광경도 이전과는 다른 질문을 던진다. 당신은 그 발견을 단순한 주장으로 남겨 두지 않고 작품의 형식으로 옮기려 한다.",
        ["beast_2", 1],
        [
            "압축된 감정에 주목한다",
            "압축된 감정",
            "당신은 압축된 감정이라는 관점에서 작품을 다시 바라본다. 차가운 대비만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ],
        [
            "차가운 대비에 주목한다",
            "차가운 대비",
            "당신은 차가운 대비이라는 관점에서 작품을 다시 바라본다. 압축된 감정만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ]
    ],
    [
        "beast_3",
        "소재",
        "짐승의 유산",
        "갤러리의 재료 보관실에는 인간과 짐승의 흔적이 작품 번호로만 분류되어 있다. 그 옆에는 공방에서 제작한 모조 재료가 놓여 있다.\n\n당신은 익숙한 해석을 잠시 거두고, 눈앞의 작품이 무엇을 감추고 무엇을 드러내는지 생각한다.",
        null,
        [
            "유기적 흔적에 주목한다",
            "유기적 흔적",
            "당신은 유기적 흔적이라는 관점에서 작품을 다시 바라본다. 인공의 야성만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ],
        [
            "인공의 야성에 주목한다",
            "인공의 야성",
            "당신은 인공의 야성이라는 관점에서 작품을 다시 바라본다. 유기적 흔적만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ]
    ],
    [
        "beast_3_0",
        "소재",
        "남겨진 가죽",
        "이전에 기록한 「유기적 흔적」를 다시 펼친다. 갤러리의 재료 보관실에는 인간과 짐승의 흔적이 작품 번호로만 분류되어 있다. 그 옆에는 공방에서 제작한 모조 재료가 놓여 있다.\n\n같은 광경도 이전과는 다른 질문을 던진다. 당신은 그 발견을 단순한 주장으로 남겨 두지 않고 작품의 형식으로 옮기려 한다.",
        ["beast_3", 0],
        [
            "기억의 질감에 주목한다",
            "기억의 질감",
            "당신은 기억의 질감이라는 관점에서 작품을 다시 바라본다. 퇴색한 온기만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ],
        [
            "퇴색한 온기에 주목한다",
            "퇴색한 온기",
            "당신은 퇴색한 온기이라는 관점에서 작품을 다시 바라본다. 기억의 질감만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ]
    ],
    [
        "beast_3_1",
        "소재",
        "금속의 울음",
        "이전에 기록한 「인공의 야성」를 다시 펼친다. 갤러리의 재료 보관실에는 인간과 짐승의 흔적이 작품 번호로만 분류되어 있다. 그 옆에는 공방에서 제작한 모조 재료가 놓여 있다.\n\n같은 광경도 이전과는 다른 질문을 던진다. 당신은 그 발견을 단순한 주장으로 남겨 두지 않고 작품의 형식으로 옮기려 한다.",
        ["beast_3", 1],
        [
            "차가운 본능에 주목한다",
            "차가운 본능",
            "당신은 차가운 본능이라는 관점에서 작품을 다시 바라본다. 모조의 진실만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ],
        [
            "모조의 진실에 주목한다",
            "모조의 진실",
            "당신은 모조의 진실이라는 관점에서 작품을 다시 바라본다. 차가운 본능만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ]
    ],
    [
        "beast_4",
        "정체성",
        "가면 아래의 얼굴",
        "비평회에서 한 도슨트가 인간의 예절은 짐승에게 씌운 가면일 뿐이라고 선언한다. 당신은 그 말이 자신의 작품에도 적용되는지 고민한다.\n\n당신은 익숙한 해석을 잠시 거두고, 눈앞의 작품이 무엇을 감추고 무엇을 드러내는지 생각한다.",
        null,
        [
            "본능의 긍정에 주목한다",
            "본능의 긍정",
            "당신은 본능의 긍정이라는 관점에서 작품을 다시 바라본다. 본능과의 대립만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ],
        [
            "본능과의 대립에 주목한다",
            "본능과의 대립",
            "당신은 본능과의 대립이라는 관점에서 작품을 다시 바라본다. 본능의 긍정만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ]
    ],
    [
        "beast_4_0",
        "정체성",
        "벗겨진 가면",
        "이전에 기록한 「본능의 긍정」를 다시 펼친다. 비평회에서 한 도슨트가 인간의 예절은 짐승에게 씌운 가면일 뿐이라고 선언한다. 당신은 그 말이 자신의 작품에도 적용되는지 고민한다.\n\n같은 광경도 이전과는 다른 질문을 던진다. 당신은 그 발견을 단순한 주장으로 남겨 두지 않고 작품의 형식으로 옮기려 한다.",
        ["beast_4", 0],
        [
            "자아의 해방에 주목한다",
            "자아의 해방",
            "당신은 자아의 해방이라는 관점에서 작품을 다시 바라본다. 욕망의 인정만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ],
        [
            "욕망의 인정에 주목한다",
            "욕망의 인정",
            "당신은 욕망의 인정이라는 관점에서 작품을 다시 바라본다. 자아의 해방만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ]
    ],
    [
        "beast_4_1",
        "정체성",
        "두 목소리",
        "이전에 기록한 「본능과의 대립」를 다시 펼친다. 비평회에서 한 도슨트가 인간의 예절은 짐승에게 씌운 가면일 뿐이라고 선언한다. 당신은 그 말이 자신의 작품에도 적용되는지 고민한다.\n\n같은 광경도 이전과는 다른 질문을 던진다. 당신은 그 발견을 단순한 주장으로 남겨 두지 않고 작품의 형식으로 옮기려 한다.",
        ["beast_4", 1],
        [
            "내면의 균열에 주목한다",
            "내면의 균열",
            "당신은 내면의 균열이라는 관점에서 작품을 다시 바라본다. 의지의 경계만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ],
        [
            "의지의 경계에 주목한다",
            "의지의 경계",
            "당신은 의지의 경계이라는 관점에서 작품을 다시 바라본다. 내면의 균열만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ]
    ],
    [
        "beast_synthesis",
        "종합",
        "내면의 형상",
        "오랜 탐구 끝에 흩어진 발견들이 하나의 형상으로 모인다.\n\n당신은 그것이 더 이상 습작이 아니라 자신의 예술관을 증언하는 작품임을 깨닫는다.",
        null,
        ["발견들을 하나의 작품으로 종합한다", "", "마지막 형식을 확정한다. 이제 작품에 이름을 부여할 차례다."]
    ],
    [
        "body_0",
        "영감",
        "정지된 몸",
        "전시장 중앙에는 인간의 형상을 닮았으나 어느 방향에서도 완전한 인체로 보이지 않는 조형물이 놓여 있다.\n\n당신은 익숙한 해석을 잠시 거두고, 눈앞의 작품이 무엇을 감추고 무엇을 드러내는지 생각한다.",
        null,
        [
            "움직임의 기억에 주목한다",
            "움직임의 기억",
            "당신은 움직임의 기억이라는 관점에서 작품을 다시 바라본다. 형태의 해방만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ],
        [
            "형태의 해방에 주목한다",
            "형태의 해방",
            "당신은 형태의 해방이라는 관점에서 작품을 다시 바라본다. 움직임의 기억만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ]
    ],
    [
        "body_0_0",
        "영감",
        "멈춘 동작",
        "이전에 기록한 「움직임의 기억」를 다시 펼친다. 전시장 중앙에는 인간의 형상을 닮았으나 어느 방향에서도 완전한 인체로 보이지 않는 조형물이 놓여 있다.\n\n같은 광경도 이전과는 다른 질문을 던진다. 당신은 그 발견을 단순한 주장으로 남겨 두지 않고 작품의 형식으로 옮기려 한다.",
        ["body_0", 0],
        [
            "잔류하는 운동에 주목한다",
            "잔류하는 운동",
            "당신은 잔류하는 운동이라는 관점에서 작품을 다시 바라본다. 시간의 조각만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ],
        [
            "시간의 조각에 주목한다",
            "시간의 조각",
            "당신은 시간의 조각이라는 관점에서 작품을 다시 바라본다. 잔류하는 운동만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ]
    ],
    [
        "body_0_1",
        "영감",
        "낯선 윤곽",
        "이전에 기록한 「형태의 해방」를 다시 펼친다. 전시장 중앙에는 인간의 형상을 닮았으나 어느 방향에서도 완전한 인체로 보이지 않는 조형물이 놓여 있다.\n\n같은 광경도 이전과는 다른 질문을 던진다. 당신은 그 발견을 단순한 주장으로 남겨 두지 않고 작품의 형식으로 옮기려 한다.",
        ["body_0", 1],
        [
            "비대칭의 미에 주목한다",
            "비대칭의 미",
            "당신은 비대칭의 미이라는 관점에서 작품을 다시 바라본다. 새로운 기관만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ],
        [
            "새로운 기관에 주목한다",
            "새로운 기관",
            "당신은 새로운 기관이라는 관점에서 작품을 다시 바라본다. 비대칭의 미만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ]
    ],
    [
        "body_1",
        "탐구",
        "인간의 경계",
        "공방의 의체와 조각품이 같은 진열대에 놓여 있다. 하나는 사용하기 위해, 다른 하나는 바라보기 위해 만들어졌다.\n\n당신은 익숙한 해석을 잠시 거두고, 눈앞의 작품이 무엇을 감추고 무엇을 드러내는지 생각한다.",
        null,
        [
            "기능의 의미에 주목한다",
            "기능의 의미",
            "당신은 기능의 의미이라는 관점에서 작품을 다시 바라본다. 형태의 독립만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ],
        [
            "형태의 독립에 주목한다",
            "형태의 독립",
            "당신은 형태의 독립이라는 관점에서 작품을 다시 바라본다. 기능의 의미만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ]
    ],
    [
        "body_1_0",
        "탐구",
        "쓸모의 잔해",
        "이전에 기록한 「기능의 의미」를 다시 펼친다. 공방의 의체와 조각품이 같은 진열대에 놓여 있다. 하나는 사용하기 위해, 다른 하나는 바라보기 위해 만들어졌다.\n\n같은 광경도 이전과는 다른 질문을 던진다. 당신은 그 발견을 단순한 주장으로 남겨 두지 않고 작품의 형식으로 옮기려 한다.",
        ["body_1", 0],
        [
            "기능의 재해석에 주목한다",
            "기능의 재해석",
            "당신은 기능의 재해석이라는 관점에서 작품을 다시 바라본다. 불필요의 가치만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ],
        [
            "불필요의 가치에 주목한다",
            "불필요의 가치",
            "당신은 불필요의 가치이라는 관점에서 작품을 다시 바라본다. 기능의 재해석만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ]
    ],
    [
        "body_1_1",
        "탐구",
        "이름 없는 구조",
        "이전에 기록한 「형태의 독립」를 다시 펼친다. 공방의 의체와 조각품이 같은 진열대에 놓여 있다. 하나는 사용하기 위해, 다른 하나는 바라보기 위해 만들어졌다.\n\n같은 광경도 이전과는 다른 질문을 던진다. 당신은 그 발견을 단순한 주장으로 남겨 두지 않고 작품의 형식으로 옮기려 한다.",
        ["body_1", 1],
        [
            "낯섦의 질서에 주목한다",
            "낯섦의 질서",
            "당신은 낯섦의 질서이라는 관점에서 작품을 다시 바라본다. 형태의 자율만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ],
        [
            "형태의 자율에 주목한다",
            "형태의 자율",
            "당신은 형태의 자율이라는 관점에서 작품을 다시 바라본다. 낯섦의 질서만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ]
    ],
    [
        "body_2",
        "기법",
        "곡선의 문법",
        "습작을 여러 각도에서 바라보자 하나의 곡면이 시선에 따라 서로 다른 형상으로 변한다.\n\n당신은 익숙한 해석을 잠시 거두고, 눈앞의 작품이 무엇을 감추고 무엇을 드러내는지 생각한다.",
        null,
        [
            "연속된 곡면에 주목한다",
            "연속된 곡면",
            "당신은 연속된 곡면이라는 관점에서 작품을 다시 바라본다. 분절된 구조만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ],
        [
            "분절된 구조에 주목한다",
            "분절된 구조",
            "당신은 분절된 구조이라는 관점에서 작품을 다시 바라본다. 연속된 곡면만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ]
    ],
    [
        "body_2_0",
        "기법",
        "이어지는 선",
        "이전에 기록한 「연속된 곡면」를 다시 펼친다. 습작을 여러 각도에서 바라보자 하나의 곡면이 시선에 따라 서로 다른 형상으로 변한다.\n\n같은 광경도 이전과는 다른 질문을 던진다. 당신은 그 발견을 단순한 주장으로 남겨 두지 않고 작품의 형식으로 옮기려 한다.",
        ["body_2", 0],
        [
            "유동하는 윤곽에 주목한다",
            "유동하는 윤곽",
            "당신은 유동하는 윤곽이라는 관점에서 작품을 다시 바라본다. 긴장의 곡률만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ],
        [
            "긴장의 곡률에 주목한다",
            "긴장의 곡률",
            "당신은 긴장의 곡률이라는 관점에서 작품을 다시 바라본다. 유동하는 윤곽만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ]
    ],
    [
        "body_2_1",
        "기법",
        "관절의 간격",
        "이전에 기록한 「분절된 구조」를 다시 펼친다. 습작을 여러 각도에서 바라보자 하나의 곡면이 시선에 따라 서로 다른 형상으로 변한다.\n\n같은 광경도 이전과는 다른 질문을 던진다. 당신은 그 발견을 단순한 주장으로 남겨 두지 않고 작품의 형식으로 옮기려 한다.",
        ["body_2", 1],
        [
            "반복의 구조에 주목한다",
            "반복의 구조",
            "당신은 반복의 구조이라는 관점에서 작품을 다시 바라본다. 단절의 리듬만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ],
        [
            "단절의 리듬에 주목한다",
            "단절의 리듬",
            "당신은 단절의 리듬이라는 관점에서 작품을 다시 바라본다. 반복의 구조만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ]
    ],
    [
        "body_3",
        "소재",
        "재료의 몸",
        "작업실에는 인간의 유해를 소재로 삼은 오래된 작품과 합성 재료로 만든 모형이 함께 보관되어 있다. 작가는 두 작품에 같은 이름을 붙였다.\n\n당신은 익숙한 해석을 잠시 거두고, 눈앞의 작품이 무엇을 감추고 무엇을 드러내는지 생각한다.",
        null,
        [
            "유기적 질감에 주목한다",
            "유기적 질감",
            "당신은 유기적 질감이라는 관점에서 작품을 다시 바라본다. 인공적 표면만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ],
        [
            "인공적 표면에 주목한다",
            "인공적 표면",
            "당신은 인공적 표면이라는 관점에서 작품을 다시 바라본다. 유기적 질감만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ]
    ],
    [
        "body_3_0",
        "소재",
        "기억하는 표면",
        "이전에 기록한 「유기적 질감」를 다시 펼친다. 작업실에는 인간의 유해를 소재로 삼은 오래된 작품과 합성 재료로 만든 모형이 함께 보관되어 있다. 작가는 두 작품에 같은 이름을 붙였다.\n\n같은 광경도 이전과는 다른 질문을 던진다. 당신은 그 발견을 단순한 주장으로 남겨 두지 않고 작품의 형식으로 옮기려 한다.",
        ["body_3", 0],
        [
            "시간의 흔적에 주목한다",
            "시간의 흔적",
            "당신은 시간의 흔적이라는 관점에서 작품을 다시 바라본다. 불완전한 질감만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ],
        [
            "불완전한 질감에 주목한다",
            "불완전한 질감",
            "당신은 불완전한 질감이라는 관점에서 작품을 다시 바라본다. 시간의 흔적만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ]
    ],
    [
        "body_3_1",
        "소재",
        "공방의 피부",
        "이전에 기록한 「인공적 표면」를 다시 펼친다. 작업실에는 인간의 유해를 소재로 삼은 오래된 작품과 합성 재료로 만든 모형이 함께 보관되어 있다. 작가는 두 작품에 같은 이름을 붙였다.\n\n같은 광경도 이전과는 다른 질문을 던진다. 당신은 그 발견을 단순한 주장으로 남겨 두지 않고 작품의 형식으로 옮기려 한다.",
        ["body_3", 1],
        [
            "금속의 유연성에 주목한다",
            "금속의 유연성",
            "당신은 금속의 유연성이라는 관점에서 작품을 다시 바라본다. 이질적 결합만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ],
        [
            "이질적 결합에 주목한다",
            "이질적 결합",
            "당신은 이질적 결합이라는 관점에서 작품을 다시 바라본다. 금속의 유연성만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ]
    ],
    [
        "body_4",
        "정체성",
        "완전한 인간",
        "동료들은 완벽한 인체의 비례를 논한다. 그러나 전시실을 채운 작품 중 어느 것도 그 기준을 충족하지 않는다.\n\n당신은 익숙한 해석을 잠시 거두고, 눈앞의 작품이 무엇을 감추고 무엇을 드러내는지 생각한다.",
        null,
        [
            "불완전의 긍정에 주목한다",
            "불완전의 긍정",
            "당신은 불완전의 긍정이라는 관점에서 작품을 다시 바라본다. 새로운 완전성만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ],
        [
            "새로운 완전성에 주목한다",
            "새로운 완전성",
            "당신은 새로운 완전성이라는 관점에서 작품을 다시 바라본다. 불완전의 긍정만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ]
    ],
    [
        "body_4_0",
        "정체성",
        "결여의 형상",
        "이전에 기록한 「불완전의 긍정」를 다시 펼친다. 동료들은 완벽한 인체의 비례를 논한다. 그러나 전시실을 채운 작품 중 어느 것도 그 기준을 충족하지 않는다.\n\n같은 광경도 이전과는 다른 질문을 던진다. 당신은 그 발견을 단순한 주장으로 남겨 두지 않고 작품의 형식으로 옮기려 한다.",
        ["body_4", 0],
        [
            "결핍의 균형에 주목한다",
            "결핍의 균형",
            "당신은 결핍의 균형이라는 관점에서 작품을 다시 바라본다. 비대칭의 존엄만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ],
        [
            "비대칭의 존엄에 주목한다",
            "비대칭의 존엄",
            "당신은 비대칭의 존엄이라는 관점에서 작품을 다시 바라본다. 결핍의 균형만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ]
    ],
    [
        "body_4_1",
        "정체성",
        "다른 기준",
        "이전에 기록한 「새로운 완전성」를 다시 펼친다. 동료들은 완벽한 인체의 비례를 논한다. 그러나 전시실을 채운 작품 중 어느 것도 그 기준을 충족하지 않는다.\n\n같은 광경도 이전과는 다른 질문을 던진다. 당신은 그 발견을 단순한 주장으로 남겨 두지 않고 작품의 형식으로 옮기려 한다.",
        ["body_4", 1],
        [
            "재구성된 질서에 주목한다",
            "재구성된 질서",
            "당신은 재구성된 질서이라는 관점에서 작품을 다시 바라본다. 인체 너머의 미만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ],
        [
            "인체 너머의 미에 주목한다",
            "인체 너머의 미",
            "당신은 인체 너머의 미이라는 관점에서 작품을 다시 바라본다. 재구성된 질서만으로는 설명되지 않는 부분이 오히려 작품의 중심을 이루고 있음을 깨닫는다. 이 발견을 습작의 여백에 기록한다."
        ]
    ],
    [
        "body_synthesis",
        "종합",
        "새로운 육체",
        "오랜 탐구 끝에 흩어진 발견들이 하나의 형상으로 모인다.\n\n당신은 그것이 더 이상 습작이 아니라 자신의 예술관을 증언하는 작품임을 깨닫는다.",
        null,
        ["발견들을 하나의 작품으로 종합한다", "", "마지막 형식을 확정한다. 이제 작품에 이름을 부여할 차례다."]
    ]
];
ringLifeEvents.push(...ringExtraLifeEvents);

function ringLifeSchoolEvents(school) {
    return ringLifeEvents.filter(e => school === 'point' ? !/^(beast|body)_/.test(e[0]): e[0].startsWith(school + '_'));
}

function ringLifeSynthesis(id) {
    return id === 'synthesis' || id.endsWith('_synthesis');
}

function ringLifeNew(school, date) {
    return {school, date, findings: [], complete: false, name: '', branchVersion: 2};
}

function ringLifeNormalize(w) {
    if (w.branchVersion === 2 || w.complete) return;
    const old = w.findings || [];
    w.legacyFindings = old.slice();
    w.findings = ringLifeKinds.flatMap(k => old.filter(f => f.kind === k).slice(0, 2).map(f => ({...f})));
    for (const f of w.findings) {
        const root = ringLifeEvents.find(e => e[0] === f.id && ringLifeRoots.includes(e[0]));
        if (root) f.choice = root.slice(5).findIndex(c => c[1] === f.name);
    }
    w.branchVersion = 2;
}

function ringLifeAvailable(w) {
    ringLifeNormalize(w);
    if (w.complete || w.synthesized) return [];
    return ringLifeSchoolEvents(w.school).filter(e => {
        if (ringLifeSynthesis(e[0])) return ringLifeKinds.every(k => w.findings.filter(f => f.kind === k).length === 2);
        const fs = w.findings.filter(f => f.kind === e[1]);
        if (!fs.length) return !e[4];
        if (fs.length !== 1 || !e[4]) return false;
        const f = fs[0], root = ringLifeSchoolEvents(w.school).find(x => x[1] === e[1] && !x[4])?.[0];
        return e[4][0] === root && e[4][1] === (f.choice === 1 ? 1: 0);
    });
}

function ringLifeReady(w) {
    return !!w && !w.complete && !!w.synthesized && ringLifeKinds.every(k => w.findings.filter(f => f.kind === k).length === 2);
}

// 선택한 발견을 인생작 진행에 기록.
function ringLifeChoose(w, id, i) {
    const e = ringLifeAvailable(w).find(e => e[0] === id);
    if (!e || !e[5 + i] || w.complete) return false;
    if (ringLifeSynthesis(id)) {
        w.synthesized = true;
        return true;
    }
    w.findings.push({id, kind: e[1], name: e[5 + i][1], choice: i});
    return true;
}

for (const e of ringLifeEvents) put({
    id: 'ring_life_' + e[0],
    title: e[2],
    story: e[3],
    choices: [
        ...e.slice(5).map((c, i) => ({
            text: c[0],
            fx: {ringLifeChoice: [e[0], i]},
            activity: 10,
            ...(ringLifeSynthesis(e[0]) ? {next: 'ring_life_name'}: {}),
            result: c[2] + (c[1] ? '\n\n발견 · ' + c[1]: '')
        })),
        {text: '지금은 지나친다', activity: 5}
    ]
});
put({
    id: 'ring_life_name',
    title: '작품의 명명',
    story: '마지막 작업을 마친 뒤에도 당신은 한동안 작품 앞을 떠나지 못한다. 지금까지 마주했던 질문과 그때마다 내렸던 답이 눈앞의 형태 속에 남아 있다. 이제 이 작품은 당신의 손을 떠나 다른 이들의 시선과 마주하게 될 것이다. 그들이 처음 읽게 될 이름을 정할 차례다.',
    choices: []
});

// 최종 작품을 완성하고 갤러리에 등록.
function ringLifeComplete(w, name, preview = false) {
    name = String(name || '').trim();
    if (!ringLifeReady(w) || !name || name.length > 40) return false;
    w.name = name;
    w.complete = true;
    w.finished = preview ? '23세 2분기': lifeDate();
    w.artwork = ringArtSpec(w);
    if (!preview) journalAdd('인생작 완성 · ' + name);
    return true;
}

function ringLifeNameField(parent, w, onConfirm) {
    const input = el('input', null, parent);
    input.type = 'text';
    input.placeholder = '인생작 이름';
    input.maxLength = 40;
    const b = el('button', '이름을 정하고 작품을 완성한다', parent);
    b.disabled = true;
    input.oninput = () => {
        b.disabled = !input.value.trim();
    };
    b.onclick = () => {
        if (!b.disabled) onConfirm(input.value.trim());
    };
    input.onkeydown = e => {
        if (e.key === 'Enter' && !b.disabled) {
            e.preventDefault();
            b.click();
        }
    };
}

function ringLifeNaming(box) {
    const w = ringState().lifeWork;
    if (s.life.social.member !== 'ring' || s.life.social.rank !== 1 || !ringLifeReady(w)) {
        btn('돌아간다',() => finish(), false, box);
        return;
    }
    ringLifeNameField(
        box,
        w,
        name => {
            if (!ringLifeComplete(w, name)) return;
            line('당신은 작품에 「' + w.name + '」이라는 이름을 부여했다.\n\n인생작 「' + w.name + '」 완성 · 갤러리에 대표 작품으로 전시되었다.');
            finish();
            save();
            render();
        }
    );
}

function ringLifeStatus(d = ringState()) {
    const w = d.lifeWork;
    const reason = s.life.social.member !== 'ring' ? '약지 소속 아님': !w ? '제작 미시작': w.complete ? '완성됨': !ringSchools[w.school] || d.school !== w.school ? '유파 불일치 또는 미지원': s.life.social.rank !== 1 ? '도슨트 아님': s.zones.area !== 'backstreet' ? '뒷골목 아님': s.zones.pending ? '이동 중': '';
    const pool = reason ? []: ringLifeAvailable(w).filter(e => event('ring_life_' + e[0]));
    return {
        reason: reason || (!pool.length ? '등장 가능한 사건 없음': ''),
        available: pool.map(e => e[0]),
        misses: w?.misses || 0,
        started: !!w?.encounterSeen
    };
}

// 인생작 전용 인카운트 출현 및 후속 사건 연결.
function ringLifeAdvance(d) {
    const w = d.lifeWork, status = ringLifeStatus(d);
    if (w && ringLifeReady(w) && s.life.social.member === 'ring' && s.life.social.rank === 1 && d.school === w.school && s.zones.area === 'backstreet' && !s.zones.pending) {
        start('ring_life_name');
        return true;
    }
    if (status.reason) return false;
    if (w.encounterSeen && (w.misses || 0) < 3 && Math.random() >= .25) {
        w.misses = (w.misses || 0) + 1;
        return false;
    }
    const id = status.available[Math.floor(Math.random() * status.available.length)];
    start('ring_life_' + id);
    w.encounterSeen = true;
    w.misses = 0;
    return true;
}

function ringLifePanel(parent, d, rank, preview, control) {
    const w = d.lifeWork;
    if (w) ringLifeNormalize(w);
    if (!w) {
        if (rank === 1) for (const c of ringLifeRequirements(d).checks) el('p',(c.ok ? '충족 · ': '미충족 · ') + c.label, parent);
        el('p', rank !== 1 ? '도슨트가 된 뒤 인생작을 제작할 수 있습니다.': !ringSchools[d.school] ? '이 유파의 인생작은 아직 준비 중입니다.': '도시에서 얻은 발견을 하나의 작품으로 모으세요.', parent);
        control(
            '인생작 제작 시작',
            () => {
                d.lifeWork = ringLifeNew(d.school, preview ? '23세 2분기': lifeDate());
            },
            rank !== 1 || !ringSchools[d.school] || (!preview && !ringLifeRequirements(d).ok) || (!preview && !!backgroundActionReason())
        );
        return;
    }
    el('h3', w.complete ? w.name: '제작 중인 인생작', parent);
    el('p', '제작 시작 · ' + w.date, parent);
    if (w.complete) {
        el('p', '완성 · ' + (w.finished || '기록 없음') + ' · ' + (ringSchools[w.school]?.name || '미상'), parent);
        ringArtShow(parent, w);
    }
    for (const k of ['영감', '탐구', '기법', '소재', '정체성']) {
        el('h4', k, parent);
        const fs = w.findings.filter(f => f.kind === k);
        if (!fs.length) el('p', '아직 발견하지 못했다.', parent, 'muted');
        for (const f of fs) el('p', f.name, parent);
    }
    if (w.complete) {
        el('p', '대표 작품으로 전시 중', parent);
        ringMasterPanel(parent, d, rank);
        return;
    }
    if (ringLifeReady(w)) {
        if (preview) {
            el('h4', '하나의 화폭 · 작품 명명', parent);
            el('p', event('ring_life_name').story, parent);
            ringLifeNameField(parent, w, name => {
                if (ringLifeComplete(w, name, true)) {
                    parent.replaceChildren();
                    ringGalleryUI(parent, d, rank, true);
                }
            });
        } else el('p', '작품의 이름을 정할 때가 왔다. 뒷골목에서 모험을 계속하면 최종 제작 인카운트가 이어진다.', parent, 'muted');
    } else el(
        'p',
        ringLifeKinds.every(k => w.findings.filter(f => f.kind === k).length === 2) ? '발견들을 하나의 작품으로 종합할 때가 왔다.': '아직 발견들을 하나의 작품으로 묶기에는 부족하다.',
        parent,
        'muted'
    );
    if (preview) {
        const last = w.findings[w.findings.length - 1];
        if (last) {
            const e = ringLifeEvents.find(e => e[0] === last.id);
            const c = e?.slice(5).find(c => c[1] === last.name);
            if (c) {
                el('h4', '최근 선택 결과', parent);
                el('p', c[2], parent);
                el('p', '발견 · ' + c[1], parent);
            }
        }
        for (const e of ringLifeAvailable(w)) {
            el('h4', e[2], parent);
            el('p', e[3], parent);
            e.slice(5).forEach((c, i) => control(c[0],() => ringLifeChoose(w, e[0], i)));
        }
    }
}

// Versioned deterministic pointillist artwork. Only numeric/generated values enter SVG.

function ringArtHash(str) {
    let h = 2166136261;
    for (const c of String(str)) {
        h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    }
    return h >>> 0;
}

// 발견 결과를 바탕으로 작품 SVG의 시각적 구성값 계산.
function ringArtSpec(w) {
    if (w.artwork?.version === 1) return w.artwork;
    const bits = ringLifeKinds.map(k => {
        const f = (w.findings || []).filter(x => x.kind === k);
        return [0, 1].map(i => f[i]?.choice === 0 ? 0: f[i]?.choice === 1 ? 1: ringArtHash(f[i]?.name || k + i) % 2);
    });
    return {
        version: 1,
        bits,
        seed: ringArtHash(JSON.stringify([w.school, w.name, w.date, w.finished, bits,(w.findings || []).map(f => f.name)]))
    };
}

// 작품 데이터를 실제 SVG로 표현.
function ringArtSVG(a) {
    let seed = a.seed >>> 0;
    const rand = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
    };
    const[[g, h], [t, u], [k, l], [m, n], [p, q]] = a.bits;
    const palettes = [
        ['#201b22', '#b85a50', '#d8a17b', '#f2d8ae', '#6f515c'],
        ['#20252b', '#b5a38c', '#d9cbb2', '#777f87', '#e9e0cd'],
        ['#152c35', '#4b9b9c', '#c2c7a0', '#d9a25e', '#56718d'],
        ['#282139', '#b7799e', '#e1b56e', '#789cb0', '#e7d4c3']
    ];
    const c = palettes[m * 2 + n];
    let out = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 420" role="img" aria-label="점묘파 인생작"><rect width="360" height="420" fill="${c[0]}"/>`;
    const dot = (x, y, r, col, o) => {
        if (x > 8 && x < 352 && y > 8 && y < 412) out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}" fill="${col}" opacity="${o.toFixed(2)}"/>`;
    };
    for (let i = 0; i < 900; i++) {
        let x = 12 + rand() * 336, y = 12 + rand() * 396;
        if (t && Math.abs(x - 180) < (u ? 35: 18)) continue;
        dot(x, y, .35 + rand() * (k ? 1.8: 1), c[1 + Math.floor(rand() * 4)], .12 + rand() * .28);
    }
    for (let i = 0; i < (l ? 2400: 1450); i++) {
        let a0 = rand() * Math.PI * 2, r = Math.sqrt(rand()), x, y;
        if (!g) {
            let center = h ? (i % 3 - 1) * 82: 0;
            x = 180 + center + Math.cos(a0) * r * (h ? 40: 65);
            y = 210 + Math.sin(a0) * r * (h ? 100: 155);
        } else if (!h) {
            let angle = a0 + r * 5;
            x = 180 + Math.cos(angle) * r * 151;
            y = 210 + Math.sin(angle) * r * 175;
        } else {
            let j = i % 5, ang = j * 2 * Math.PI / 5;
            x = 180 + Math.cos(ang) * 90 + Math.cos(a0) * r * 65;
            y = 210 + Math.sin(ang) * 110 + Math.sin(a0) * r * 70;
        }
        if (t && Math.abs(x - 180) < (u ? 25: 12)) continue;
        if (!t && u) {
            x += Math.sin(y * .055) * 17;
        }
        let col = c[1 + Math.floor((rand() * .65 + (p ? r: 1 - r) * .35) * 4)];
        dot(x, y,(k ? 1.2: .55) + rand() * (l ? 1.3: 2.4), col, .35 + rand() * .6);
    }
    for (let i = 0; i < 180; i++) {
        let a0 = rand() * 6.283, r = rand() * 1.0;
        let x = q ? 180 + Math.cos(a0) * r * 125: 180 + Math.cos(a0) * r * 19, y = q ? 210 + Math.sin(a0) * r * 145: 210 + Math.sin(a0) * r * 27;
        dot(x, y, .6 + rand() * 1.8, c[p ? 2: 3], .45 + rand() * .5);
    }
    return out + '<rect x="5" y="5" width="350" height="410" fill="none" stroke="' + c[2] + '" stroke-opacity=".5"/></svg>';
}

function ringArtShow(parent, w) {
    const a = ringArtSpec(w), frame = el('div', null, parent, 'ring-life-art');
    frame.style.cssText = 'max-width:420px;margin:12px auto; padding:8px;background:#191919;border:1px solid #9d865b;';
    frame.innerHTML = (w.school === 'point' ? ringArtSVG(a): ringExtraArtSVG(a, w.school));
    frame.firstElementChild.style.cssText = 'display:block;width:100%;height:auto';
    if (w.school !== 'point') {
        el('p', '작품 해설 · ' + (w.findings || []).map(f => f.name).join(' · '), parent);
        return;
    }
    el(
        'p',
        '작품 해설 · ' + (a.bits[0][0] ? '점들의 집합이 이루는 질서': '개별의 존재가 남기는 흔적') + '를 중심으로 ' + (a.bits[1][0] ? '여백': '밀집된 관계') + '과 ' + (a.bits[3][0] ? '이질적인 색채': '기억을 품은 색채') + '를 엮었다.',
        parent
    );
}

function ringArtPreview(parent, school = 'point') {
    const w = {school, name: '미리보기', date: '예시', findings: []}, a = {version: 1, seed: 123456, bits: Array.from({length: 5},() => [0, 0])};
    const box = el('section', null, parent);
    el('h4', '발견 조합별 작품 미리보기', box);
    const art = el('div', null, box);
    const draw = () => {
        art.replaceChildren();
        ringArtShow(art, {...w, artwork: a});
    };
    ringLifeKinds.forEach((kind, i) => {
        const row = el('div', null, box);
        el('strong', kind + ' ', row);
        const select = el('select', null, row);
        const root = ringLifeSchoolEvents(school).find(e => e[1] === kind && !e[4]);
        for (let j = 0; j < 4; j++) {
            const branch = ringLifeEvents.find(e => e[0] === root[0] + '_' + (j >> 1));
            const o = el('option', root[5 + (j >> 1)][1] + ' / ' + branch[5 + (j % 2)][1], select);
            o.value = j;
        }
        select.onchange = () => {
            const j = Number(select.value);
            a.bits[i] = [j >> 1, j % 2];
            draw();
        };
    });
    const b = el('button', '다른 점 배치', box);
    b.onclick = () => {
        a.seed = (a.seed + 1) >>> 0;
        draw();
    };
    draw();
}

function ringExtraArtSVG(a, school) {
    let seed = a.seed >>> 0;
    const r = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
    };
    const[[g, h], [t, u], [k, l], [m, n], [p, q]] = a.bits;
    const palettes = [
        ['#211a20', '#ad473d', '#e5a74f', '#eed9b0'],
        ['#20242c', '#437d88', '#d9bd75', '#d9e0d9'],
        ['#252020', '#956a55', '#d9bda3', '#f1e4cf'],
        ['#191e27', '#697a98', '#a6b7c3', '#e4d8c7']
    ];
    const c = palettes[m * 2 + n];
    let out = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 420"><rect width="360" height="420" fill="${c[0]}"/>`;
    if (school === 'beast') {
        for (let i = 0; i < 360; i++) {
            let x = 180 + (r() - .5) * (g ? 330: 210), y = 210 + (r() - .5) * 350, dx = (r() - .5) * (h ? 160: 75), dy = (r() - .5) * (t ? 180: 85);
            out += `<path d="M${x} ${y} q${dx} ${dy} ${dx*(u?1.8:.7)} ${dy*(u?.7:1.8)}" fill="none" stroke="${c[1+(i+(p?1:0))%3]}" stroke-width="${1+r()*(k?18:7)}" opacity="${.15+r()*.65}" stroke-linecap="${l?'round':'square'}"/>`;
        }
        for (let i = 0; i < (q ? 2: 1); i++) {
            let x = q ? 120 + i * 120: 180;
            out += `<path d="M${x-35} 195 Q${x} 155 ${x+35} 195 Q${x} 225 ${x-35} 195" fill="${c[0]}" stroke="${c[3]}" stroke-width="4"/><ellipse cx="${x}" cy="195" rx="5" ry="14" fill="${c[3]}"/>`;
        }
    } else {
        out += `<rect x="75" y="365" width="210" height="18" fill="${c[1]}"/>`;
        for (let i = 0; i < (l ? 18: 11); i++) {
            let y = 55 + i * 290 / (l ? 17: 10), x = 180 + Math.sin(i * (g ? .9: .45)) * (h ? 65: 30), w = 25 + r() * (t ? 95: 55), z = u ? 35: 65;
            out += `<path d="M${x} ${y-z} C${x+w} ${y-z} ${x+w} ${y+z} ${x} ${y+z} C${x-w} ${y+z} ${x-w} ${y-z} ${x} ${y-z}Z" fill="${c[1+i%3]}" stroke="${c[p?3:0]}" stroke-width="${k?4:1.5}" opacity="${q?.68:.92}"/>`;
        }
    }
    return out + `<rect x="5" y="5" width="350" height="410" fill="none" stroke="${c[2]}"/></svg>`;
}

// Isolated life-work laboratory; never writes to the live character or save.

function ringLifeDebugFill(w, random = false) {
    let guard = 0;
    while (!w.synthesized && guard++ < 11) {
        const e = ringLifeAvailable(w)[0];
        if (!e || !ringLifeChoose(w, e[0], random ? Math.floor(Math.random() * e.slice(5).length): 0)) break;
    }
    return w;
}

function previewRingLife(school = 'point') {
    const dialog = el('dialog', null, document.body, 'debug-dialog');
    let w = ringLifeNew(school, '23세 2분기'), mode = 'play', last = '';
    const bar = el('div', null, dialog, 'debug-tabs'), body = el('div', null, dialog);
    const button = (host, label, fn) => {
        const b = el('button', label, host);
        b.type = 'button';
        b.onclick = fn;
        return b;
    };
    const reset = () => {
        w = ringLifeNew(school, '23세 2분기');
        last = '';
    };
    const sel = el('select', null, bar);
    for (const[id, v] of Object.entries(ringSchools)) {
        const o = el('option', v.name, sel);
        o.value = id;
    }
    sel.value = school;
    sel.onchange = () => {
        school = sel.value;
        reset();
        draw();
    };
    for (const[id, label] of [['play', '분기 진행'], ['catalog', '전체 사건 열람'], ['art', '작품 조합'], ['gallery', '완성 갤러리']]) button(bar, label,() => {
        mode = id;
        draw();
    });
    button(dialog, '닫기',() => dialog.close());
    dialog.addEventListener('close',() => dialog.remove());
    function draw() {
        body.replaceChildren();
        el('h2', ringSchools[school].name + ' · 인생작 테스트', body);
        el('p', '독립 테스트 데이터 · 실제 저장 변경 없음', body, 'muted');
        if (mode === 'art') {
            ringArtPreview(body, school);
            return;
        }
        if (mode === 'catalog') {
            const select = el('select', null, body), detail = el('div', null, body);
            for (const e of ringLifeSchoolEvents(school)) {
                const o = el('option', e[1] + ' · ' + e[2], select);
                o.value = e[0];
            }
            const show = () => {
                detail.replaceChildren();
                const e = ringLifeSchoolEvents(school).find(x => x[0] === select.value);
                el('h3', e[2], detail);
                el('p', e[3], detail);
                if (e[4]) el('p', '선행 조건 · ' + e[4][0] + ' / 선택 ' + (e[4][1] + 1), detail);
                for (const c of e.slice(5)) {
                    el('h4', c[0], detail);
                    el('p', c[2], detail);
                    if (c[1]) el('p', '발견 · ' + c[1], detail);
                }
            };
            select.onchange = show;
            show();
            return;
        }
        if (mode === 'gallery') {
            if (!w.complete) {
                ringLifeDebugFill(w);
                ringLifeComplete(w, '테스트 인생작', true);
            }
            if (!w.complete) {
                el('p', '완성 조건 오류', body);
                return;
            }
            button(body, '무작위 완성작 다시 생성',() => {
                reset();
                ringLifeDebugFill(w, true);
                ringLifeComplete(w, '테스트 인생작', true);
                draw();
            });
            button(
                body,
                '실제 갤러리 UI 미리보기',
                () => {
                    const oldTab = ringGalleryTab, oldSelected = ringGallerySelected;
                    const sub = el('dialog', null, document.body, 'debug-dialog');
                    const host = el('div', null, sub);
                    ringGalleryTab = 'display';
                    ringGallerySelected = null;
                    ringGalleryUI(host, {school, works: [], display: [], lifeWork: JSON.parse(JSON.stringify(w))}, 1, true);
                    button(sub, '닫기',() => sub.close());
                    sub.addEventListener('close',() => {
                        ringGalleryTab = oldTab;
                        ringGallerySelected = oldSelected;
                        sub.remove();
                    });
                    sub.showModal();
                }
            );
            ringLifePanel(body, {school, lifeWork: w}, 1, true,() => {});
            return;
        }
        button(body, '처음부터',() => {
            reset();
            draw();
        });
        button(body, '발견 자동 획득 · 명명 직전',() => {
            if (w.complete) reset();
            ringLifeDebugFill(w, true);
            draw();
        });
        for (const k of ringLifeKinds) el('p', k + ' (' + w.findings.filter(f => f.kind === k).length + '/2) · ' + w.findings.filter(f => f.kind === k).map(f => f.name).join(' / '), body);
        if (last) el('p', last, body);
        if (w.complete) {
            ringArtShow(body, w);
            return;
        }
        if (ringLifeReady(w)) {
            el('h3', '작품의 명명', body);
            ringLifeNameField(body, w, name => {
                if (ringLifeComplete(w, name, true)) draw();
            });
            return;
        }
        for (const e of ringLifeAvailable(w)) {
            const section = el('section', null, body);
            section.style.display = 'block';
            el('h3', e[2], section);
            el('p', e[3], section);
            e.slice(5).forEach((c, i) => button(section, c[0],() => {
                if (ringLifeChoose(w, e[0], i)) {
                    last = c[2] + (c[1] ? '\n\n발견 · ' + c[1]: '');
                    draw();
                }
            }));
        }
    }
    draw();
    dialog.showModal();
}

// Maestro review: docent-era works, independent jurors, persistent critiques.

// 인생작에 착수하기 위한 일반 작품 요건.
function ringLifeRequirements(d) {
    const w = d.works.slice(d.since ?? 0).filter(x => x.school === d.school && x.grade !== '실패');
    const checks = [
        {label: '도슨트 이후 범작 이상 5개', ok: w.length >= 5},
        {
            label: '도슨트 이후 수작 이상 3개',
            ok: w.filter(x => ['수작', '명작'].includes(x.grade)).length >= 3
        },
        {label: '도슨트 이후 명작 1개', ok: w.some(x => x.grade === '명작')}
    ];
    return {checks, ok: checks.every(c => c.ok)};
}

// 마에스트로 최종 심사에 필요한 전시·인생작 등 기준.
function ringMasterRequirements(d) {
    const ids = [...new Set(d.display || [])], w = ids.map(i => d.works[i]).filter(Boolean), core = {point: 0, beast: 2, body: 1}[d.school], avg = w.reduce((a, x) => a + (x.scores?.[core] || 0), 0) / Math.max(1, w.length);
    const checks = [
        {
            label: '도슨트 이후 같은 유파 작품 6개 전시',
            ok: ids.length === 6 && w.length === 6 && ids.every(i => i >= (d.since ?? 0)) && w.every(x => x.school === d.school)
        },
        {
            label: '전시 작품 모두 수작 이상',
            ok: w.length === 6 && w.every(x => ['수작', '명작'].includes(x.grade))
        },
        {label: '전시 명작 3개 이상', ok: w.filter(x => x.grade === '명작').length >= 3},
        {
            label: '핵심 평가 평균 80 이상',
            ok: w.length === 6 && w.every(x => Number.isFinite(x.scores?.[core])) && avg >= 80
        },
        {
            label: '인생작 완성 및 전시',
            ok: !!d.lifeWork?.complete && d.lifeWork.school === d.school
        }
    ];
    return {checks, avg, ok: checks.every(c => c.ok)};
}

// 최종 심사를 맡는 마에스트로들의 데이터.
const ringMasterJurors = {
    point: {
        kind: '탐구',
        title: '점 하나의 무게',
        story: '마에스트로는 작품의 일부를 가리킨다.\n\n“이 부분을 다른 것으로 바꾸어도 작품은 같은 작품인가? 그대가 발견한 관계와 구성의 원리를 설명해 보게.”',
        good: '“부분과 전체의 관계를 스스로 탐구했다는 사실은 분명하군. 그대의 구성에는 이유가 있어.”',
        bad: '“구성에 대한 설명이 없군. 작품을 다시 바라보고 오게.”'
    },
    beast: {
        kind: '정체성',
        title: '작가의 내면',
        story: '마에스트로는 작품 앞에서 한동안 침묵한다.\n\n“기교는 충분히 보았네. 그러나 이 작품에서 그대 자신을 발견할 수 있는 이유는 무엇인가?”',
        good: '“타인의 형식을 흉내 낸 것이 아니라 그대 자신의 관점을 드러냈군. 그 목소리를 인정하지.”',
        bad: '“작가 자신이 빠진 설명이군. 그대의 목소리를 들려주게.”'
    },
    body: {
        kind: '기법',
        title: '형태의 필연성',
        story: '마에스트로는 작품의 윤곽을 따라 시선을 옮긴다.\n\n“그대가 선택한 구현 방식은 무엇을 가능하게 했나? 다른 형태로는 얻을 수 없는 것을 말해 보게.”',
        good: '“형태와 구현 방식이 서로를 뒷받침하고 있군. 그대의 탐구를 인정하겠네.”',
        bad: '“형태를 선택한 이유가 아직 들리지 않는군. 다시 설명할 준비를 하게.”'
    }
};

function ringMasterState(d) {
    return d.master ??= {active: false, results: {}, history: []};
}

function ringMasterDone(d) {
    return Object.keys(ringMasterJurors).every(k => d.master?.results?.[k]?.ok);
}

function ringMasterQuestion(d, k) {
    const j = ringMasterJurors[k], fs = (d.lifeWork?.findings || []).filter(f => f.kind === j.kind);
    const choices = fs.map(f => ({
        text: '「' + f.name + '」을 통해 확립한 관점과 작품의 관계를 설명한다',
        ok: true,
        detail: '당신은 ' + f.name + '에 도달했던 경험을 되짚으며 그 발견이 작품의 표현에 어떤 의미를 부여했는지 논한다.'
    }));
    choices.push({
        text: '작품은 설명할 필요가 없다고 답한다',
        ok: false,
        detail: '당신은 작품의 형식만으로 충분하다고 답했다.'
    });
    return {title: j.title, story: j.story, choices};
}

function ringMasterResult(d, k, i, day) {
    const m = ringMasterState(d), c = ringMasterQuestion(d, k).choices[i];
    if (!c || m.results[k]?.ok) return null;
    const j = ringMasterJurors[k], r = {
        ok: c.ok,
        day,
        answer: c.text,
        critique: c.detail + '\n\n' + (c.ok ? j.good: j.bad)
    };
    m.results[k] = r;
    m.history.push({juror: k, ...r});
    return r;
}

// 최종 심사 질문 답변 기록·평가.
function ringMasterAnswer(d, k, i) {
    if (s.life.social.rank !== 1 || !d.master?.active || !ringMasterRequirements(d).ok) return;
    const r = ringMasterResult(d, k, i, s.day);
    if (r) {
        line(r.critique);
        line(ringSchools[k].name + ' 마에스트로 · ' + (r.ok ? '인정': '불합격 · 3일 뒤 재심사'));
    }
}

// 최종 심사 전용 인카운트 연결.
function ringMasterAdvance(d) {
    if (s.life.social.rank !== 1 || s.zones.area !== 'backstreet' || s.zones.pending || !d.master?.active || !ringMasterRequirements(d).ok) return false;
    if (ringMasterDone(d)) {
        start('ring_master_promote');
        return true;
    }
    const keys = Object.keys(ringMasterJurors).filter(k => !d.master.results[k]?.ok && (!d.master.results[k] || s.day - d.master.results[k].day >= 3));
    if (!keys.length) return false;
    const k = keys[Math.floor(Math.random() * keys.length)], q = ringMasterQuestion(d, k), id = 'ring_master_' + k;
    const e = event(id);
    e.story = q.story;
    e.choices = q.choices.map((c, i) => ({text: c.text, fx: {ringMasterAnswer: [k, i]}, activity: 10}));
    start(id);
    return true;
}

for (const[k, j] of Object.entries(ringMasterJurors)) put({id: 'ring_master_' + k, title: j.title, story: j.story, choices: []});
put({
    id: 'ring_master_promote',
    title: '예술가의 이름',
    story: '세 마에스트로가 다시 당신의 갤러리에 모였다.\n\n그들은 더 이상 기법이나 소재에 대해 묻지 않았다. 각자의 관점에서 당신의 예술을 이해하고 인정했기 때문이다. 이제 당신의 예술은 다른 이들이 탐구할 하나의 기준이 되었다.',
    choices: [{text: '마에스트로의 이름을 받아들인다', fx: {ringMasterPromote: true}, activity: 10}]
});

function ringMasterPanel(parent, d, rank) {
    const m = ringMasterState(d), r = ringMasterRequirements(d);
    el('h3', '마에스트로 최종 심사', parent);
    if (rank === 2) el('p', '마에스트로로 인정받았습니다.', parent);
    else for (const c of r.checks) el('p',(c.ok ? '충족 · ': '미충족 · ') + c.label, parent);
    for (const k of Object.keys(ringMasterJurors)) {
        const x = m.results[k];
        el('p', ringSchools[k].name + ' · ' + (x?.ok ? '인정': x ? '재심사 대기': '심사 대기'), parent);
    }
    for (const x of m.history) {
        el('h4', ringSchools[x.juror].name + ' · ' + (x.ok ? '인정': '불합격'), parent);
        el('p', x.critique, parent);
    }
}

function previewRingMaster(school = 'point') {
    const dialog = el('dialog', null, document.body, 'debug-dialog'), host = el('div', null, dialog);
    let d;
    function reset() {
        const w = ringLifeNew(school, '23세 1분기');
        ringLifeDebugFill(w, true);
        ringLifeComplete(w, '심사 예시 작품', true);
        d = {
            school,
            since: 0,
            lifeWork: w,
            works: Array.from({length: 6},(_, i) => ({school, grade: i < 3 ? '명작': '수작', scores: [85, 85, 85]})),
            display: [0, 1, 2, 3, 4, 5]
        };
    }
    function draw() {
        host.replaceChildren();
        ringMasterPanel(host, d, ringMasterDone(d) ? 2: 1);
        for (const k of Object.keys(ringMasterJurors)) {
            if (d.master.results[k]?.ok) continue;
            const q = ringMasterQuestion(d, k);
            el('h3', q.title, host);
            el('p', q.story, host);
            q.choices.forEach((c, i) => {
                const b = el('button', c.text, host);
                b.onclick = () => {
                    ringMasterResult(d, k, i, 0);
                    draw();
                };
            });
        }
        if (ringMasterDone(d)) el('p', event('ring_master_promote').story, host);
        const b = el('button', '초기화 및 새 발견 조합', host);
        b.onclick = () => {
            reset();
            draw();
        };
        const fail = el('button', '전시 조건 미충족 테스트', host);
        fail.onclick = () => {
            d.display = d.display.length === 6 ? [0, 1]: [0, 1, 2, 3, 4, 5];
            draw();
        };
    }
    reset();
    draw();
    const close = el('button', '닫기', dialog);
    close.onclick = () => dialog.close();
    dialog.addEventListener('close',() => dialog.remove());
    dialog.showModal();
}

// 마에스트로 승급 SVG 연출. SVG 원문과 좌표는 유지한다.
function ringMaestroScene() {
    if (document.querySelector('.ring-ascension')) return;
    const d = document.createElement('dialog');
    d.className = 'oracle-ascension ring-ascension ceremony-rework cr-ring';
    d.setAttribute('aria-label', '마에스트로 승진 연출');
    const art = el('div', null, d, 'oracle-ascension-art'), logo = el('div', null, art, 'ring-ascension-logo');
    logo.innerHTML = `<svg viewBox="0 0 500 399" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><mask id="ring-paint-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="500" height="399"><path class="ra-paint-track" d="M130 17 Q128 85 148 145 Q151 179 125 232" fill="none" stroke="white" stroke-width="82" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/></mask></defs><g class="ra-stamp"><path fill="#ed161b" d="M38 278L109 268 92 226 143 239 170 210 207 198 235 233 270 270 248 299 273 307 247 329 257 349 220 354 211 376 177 364 144 377 133 362 66 389 89 340 76 322 96 307Z"/></g><g mask="url(#ring-paint-mask)"><polygon fill="#ed151b" points="88,211 119,192 119,226"/><polygon fill="#ff7d12" points="125,178 166,229 123,233"/><polygon fill="#ff9811" points="148,156 179,156 175,195 144,180"/><polygon fill="#ffc400" points="102,143 151,163 103,190"/><polygon fill="#ffba12" points="113,119 131,145 101,136"/><polygon fill="#ffb900" points="108,100 136,75 131,132"/><polygon fill="#0878ed" points="146,103 187,153 137,151"/><polygon fill="#0877e9" points="151,54 177,82 138,107"/><polygon fill="#0761c9" points="152,101 177,86 172,117"/><polygon fill="#00a832" points="117,49 144,38 127,76"/><polygon fill="#00a832" points="120,17 137,20 136,40"/></g><g class="ra-brush"><path d="M289 143 L350 204 Q309 249 260 293 Q207 344 182 348 Q166 351 150 337 L110 295 Q137 291 163 265 L289 143Z" fill="#f8f7f4" stroke="#deddd8" stroke-width="1.5"/>
<g class="ra-glass-panes"><path data-pane="gold-upper" fill="#ffb000" d="M 289 148 L 289 175 L 257 178 Z"/><path data-pane="green-upper" fill="#0ac523" d="M 294 148 L 316 172 L 295 175 Z"/><path data-pane="red" fill="#e90012" d="M 253 182 L 270 181 L 244 241 L 197 240 Z"/><path data-pane="yellow-sliver" fill="#f7b923" d="M 276 182 L 250 244 L 262 245 Z"/><path data-pane="gray-center" fill="#d5d5d5" d="M 278 180 L 290 179 L 292 247 L 264 245 Z"/><path data-pane="gray-right" fill="#858585" d="M 295 179 L 321 175 L 347 202 L 297 246 Z"/><path data-pane="gray-left" fill="#d5d5d5" d="M 188 247 L 244 247 L 233 270 L 201 287 L 180 271 L 175 260 Z"/><path data-pane="gray-middle" fill="#898989" d="M 249 249 L 289 252 L 275 266 L 238 270 Z"/><path data-pane="cyan" fill="#12b9df" d="M 120 298 Q 143 291 170 264 L 177 275 L 147 303 L 145 307 L 132 310 Z"/><path data-pane="yellow-diamond" fill="#f2be4c" d="M 180 276 L 211 303 L 179 330 Q 177 332 174 329 L 151 307 Q 148 304 151 301 Z"/><path data-pane="green-lower" fill="#009b13" d="M 205 291 L 234 275 L 234 303 L 213 322 L 203 316 L 216 303 Z"/><path data-pane="blue-lower" fill="#176de5" d="M 240 275 L 268 273 L 240 299 Z"/><path data-pane="gray-tip" fill="#d5d5d5" d="M 135 312 L 147 309 L 175 336 Q 179 338 183 334 L 201 318 L 211 325 Q 185 346 171 343 Q 158 340 135 312 Z"/></g>
<path d="M296 139L385 45 443 102 352 195Z" fill="#473a25" stroke="#30291d" stroke-width="5"/>
<circle cx="372" cy="116" r="52" fill="#b99b52"/><circle cx="372" cy="116" r="43" fill="#473a25"/><circle cx="372" cy="116" r="30" fill="none" stroke="#f7e6a4" stroke-width="8"/><path d="M350 137L394 94" stroke="#f7e6a4" stroke-width="8"/>
<path d="M296 133L357 196M388 33L454 100" stroke="#30291d" stroke-width="29" stroke-linecap="round"/><path d="M296 133L357 196M388 33L454 100" stroke="#bba05c" stroke-width="22" stroke-linecap="round"/><path d="M319 157L334 173M413 59L428 74" stroke="#f8e8a6" stroke-width="22"/></g><g class="ceremony-fx cr-ring-drops" fill="#ed161b"><path d="M42 295L17 280L30 305Z M237 250L262 226L256 248Z M65 354L32 371L57 374Z M238 344L269 361L258 341Z"/><circle cx="277" cy="282" r="5"/><circle cx="43" cy="330" r="4"/></g>
 <path class="ceremony-fx cr-ring-gleam" d="M167 339L330 173L403 85" stroke="#fff6db" stroke-width="4" stroke-linecap="round" pathLength="1" fill="none"/></svg>`;
    el('div', 'THE RING', art, 'ra-kicker');
    el('h2', '마에스트로', art, 'ra-title');
    el('div', '예술가의 이름', art, 'ra-subtitle');
    const b = el('button', '계속', art, 'ra-continue');
    b.type = 'button';
    b.onclick = () => d.close();
    d.addEventListener('close',() => d.remove(), {once: true});
    document.body.append(d);
    prepareReleaseCeremony(d,art,b,"ring");
    d.showModal();
}
