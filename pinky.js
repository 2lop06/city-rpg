// ============================================================
// pinky.js — 소지 특수 소속
// 별·표식 계승 자격, 전용 장비/임무, 소지 상태 동기화.
// 제작용 안내: CREATOR_GUIDE.md 참고
// ============================================================

// Independent star inheritance, separate from ordinary employment.
// 소지 별 및 해당 장비의 데이터.
const starProfiles = {
    starWisdom: ['천기성', '천기성도', 22, '관통', 1.45, '파열', '기략', 5, 34],
    starForce: ['천력성', '천력성도', 44, '타격', .55, '진동', '괴력', 9, 82],
    starSpeed: ['지속성', '지속성도', 19, '참격', 1.8, '호흡', '질풍', 4, 28],
    starFlame: ['지화성', '지화성도', 27, '참격', 1.05, '화상', '화광', 6, 45]
};
for (const[id, p] of Object.entries(starProfiles)) {
    gear[id] = {
        name: p[1],
        slot: 'weapon',
        atk: p[2],
        type: p[3],
        kw: p[5],
        price: 0,
        factionIssue: true,
        placements: id === 'starForce' ? [['right', 'left']]: [['right'], ['left']],
        skill: skill(p[6], p[7], 'auto', `${p[3]} ${p[8]} 피해 · ${p[5]} 강화`, {damage: p[8], type: p[3], keywordRules: [{keyword:p[5],power:p[5]==='호흡'?3:5,count:2},...(p[5]==='진동'?[{burst:true}]:[])]}),
        ...(id === 'starSpeed' ? {passive: passive('신속', '공격 속도 +15%', {speed: 1.15})}: {})
    };
    enemies['bearer_' + id] = {name: '이름을 밝히지 않은 검사', hp: 240, atk: 34, kw: p[5], res: {출혈: .7} };
}
const starGearOriginal = Object.fromEntries(Object.keys(starProfiles).map(id => [id, {...gear[id]}]));

function pinkyState() {
    return s.life.pinky ??= {star: null, pending: null, stage: null, due: 0, missions: 0};
}

// 소지 희귀 계승 자격 조건.
function pinkyEligible() {
    const a = s.life.social;
    return (['thumb', 'index', 'ring'].includes(a.member) && a.rank >= 1) || (a.member === 'middle' && a.rank >= 2) || (occupation() === '해결사' && hasLicense() && s.grade <= 3);
}

// 소지 장비·특성 동기화.
function syncPinky() {
    const d = pinkyState();
    const retired = 'starKilling';
    if (d.star === retired) {
        d.star = null;
        d.stage = null;
        d.due = 0;
    }
    if (d.pending === retired) {
        d.pending = null;
        d.stage = null;
        d.due = 0;
    }
    delete s.items[retired];
    s.loadout = s.loadout.filter(x => x.id !== retired);
    if (s.weapon === retired) s.weapon = null;
    if (s.event?.endsWith('_' + retired) || s.life.root?.endsWith('_' + retired)) {
        s.battle = null;
        s.event = null;
        s.life.root = null;
        s.phase = 'idle';
        s.story = [];
    }
    if (s.life.social.member === 'pinky') {
        s.life.social.member = null;
        s.life.social.rank = 0;
        s.life.social.merit = 0;
        syncOccupation();
    }
    for (const[id, p] of Object.entries(starProfiles)) {
        rates[id] = p[4];
        const hidden = d.pending === id && d.stage === 'claim' && !d.revealed;
        Object.assign(gear[id], starGearOriginal[id]);
        if (hidden) {
            gear[id].name = '???';
            gear[id].skill = undefined;
            gear[id].passive = undefined;
            gear[id].lore = undefined;
            gear[id].description = undefined;
        } else {
            gear[id].lore = factionEquipmentLore[id];
            gear[id].description = '별의 이름과 함께 계승되는 소지의 유물.';
        }
        if (d.star === id || d.pending === id && d.stage === 'claim') s.items[id] = 1;
        else if (!s.battle) {
            delete s.items[id];
            s.loadout = s.loadout.filter(x => x.id !== id);
        }
    }
}

function pinkyEffect(f) {
    const d = pinkyState();
    if (f.starLoot) {
        d.pending = f.starLoot;
        d.stage = 'claim';
        d.revealed = false;
        d.due = s.day + 3;
        syncPinky();
    }
    if (f.starAccept && d.pending === f.starAccept) {
        d.star = d.pending;
        d.pending = null;
        d.stage = null;
        d.due = s.day + 12;
        journalAdd('소지 · ' + starProfiles[d.star][0] + ' 계승');
    }
    if (f.starReject) {
        d.pending = null;
        d.stage = null;
        syncPinky();
    }
    if (f.starCall) {
        d.stage = 'mission';
        d.due = s.day + 2;
    }
    if (f.starDone) {
        d.stage = null;
        d.due = s.day + 12;
        if (f.starDone === 'win') d.missions++;
    }
}

for (const[id, p] of Object.entries(starProfiles)) {
    put({
        id: 'star_duel_' + id,
        title: '낯선 검객',
        story: '인적 드문 거리에서 낯선 검객이 길을 막는다. 그는 이름도 소속도 밝히지 않은 채 검을 뽑는다.',
        choices: [
            {
                text: '맞서 싸운다',
                battle: 'bearer_' + id,
                fx: {starLoot: id},
                result: '검객이 쓰러졌다. 그가 남긴 정체불명의 무기를 챙겼다.'
            },
            {text: '자리를 피한다', result: '낯선 검객과 거리를 두었다.'}
        ]
    });
    for (const mode of ['claim', 'offer']) put({
        id: 'star_' + mode + '_' + id,
        title: '별의 이름',
        story: mode === 'claim' ? `며칠 뒤 낯선 사람들이 찾아왔다. 그들은 당신이 얻은 검의 주인이 소지였다고 밝힌다. “그 무기는 ${p[1]}입니다. ${p[0]}의 이름과 함께 이어 주십시오.”`: `낯선 인물이 찾아와 빈 별의 자리를 맡아 달라고 청한다. 그는 ${p[1]}을 내밀며 ${p[0]}의 이름을 건넨다.`,
        choices: [
            {
                text: p[0] + '의 이름을 계승한다',
                fx: {starAccept: id},
                result: '별의 이름을 받아들였다. 몸에 낙인이 새겨졌다.'
            },
            {
                text: mode === 'claim' ? '거부한다 (획득한 검을 회수당함)': '거부한다 (무기를 받지 않음)',
                fx: {starReject: true},
                result: '그들은 검과 함께 떠났다.'
            }
        ]
    });
}
put({
    id: 'star_call',
    title: '뜨거워지는 낙인',
    story: '몸에 새겨진 낙인이 뜨겁게 달아오른다. 별들이 모일 장소가 전해진다. 소집이다.',
    choices: [{text: '소집에 응한다', fx: {starCall: true}, result: '약속된 장소로 향할 준비를 한다.'}]
});
// 소지 전용 임무 데이터.
const starMissions = [
    ['봉인된 회수품', '모인 별들은 봉인된 물품을 회수하기로 한다. 동료들이 통로를 확보하는 동안 당신은 경비를 상대한다.'],
    ['별들의 호위', '소집된 별들과 함께 이름 없는 의뢰인을 호위한다. 동료들이 의뢰인을 보호하는 동안 추격자를 막는다.'],
    ['침묵의 약속', '별들이 폐건물에 모였다. 각자 맡은 구역을 정리하기로 하고 당신은 마지막 방을 지킨다.']
];
enemies.starMission = {name: '임무의 방해자', hp: 210, atk: 30, kw: '파열'};
starMissions.forEach(([title, story], i) => put({
    id: 'star_mission_' + i,
    title,
    story,
    choices: [
        {
            text: '다른 별들과 임무를 수행한다',
            battle: 'starMission',
            fx: {starDone: 'win', money: 12000},
            failFx: {starDone: 'fail'},
            result: '동료들과 임무를 마쳤다.'
        },
        {text: '이번 임무에서 물러난다', fx: {starDone: 'fail'}, result: '다른 별들이 임무를 이어간다.'}
    ]
}));

// 소지 관련 특별 사건 실행.
function pinkyAdvance() {
    const d = pinkyState();
    if (d.stage === 'claim' && s.day >= d.due) {
        start('star_claim_' + d.pending);
        return true;
    }
    if (d.star) {
        if (d.stage === 'mission' && s.day >= d.due) {
            start('star_mission_' + Math.floor(Math.random() * starMissions.length));
            return true;
        }
        if (!d.stage && s.day >= d.due && Math.random() < .06) {
            start('star_call');
            return true;
        }
        return false;
    }
    if (d.pending || !pinkyEligible() || Math.random() >= .0002) return false;
    const ids = Object.keys(starProfiles), id = ids[Math.floor(Math.random() * ids.length)];
    if (Math.random() < .5) start('star_duel_' + id);
    else {
        d.pending = id;
        d.stage = 'offer';
        start('star_offer_' + id);
    }
    return true;
}

function pinkyPanel(parent) {
    const d = pinkyState();
    if (!d.star) return;
    const box = el('section', null, parent, 'hud-affiliation');
    el('strong', '소지 · ' + starProfiles[d.star][0], box);
    el('small', '완료한 소집 임무 ' + d.missions + '회', box);
    if (d.stage === 'mission') el('small', '소집 임무 진행 대기 중', box);
}
