// ============================================================
// oracle.js — 검지 신탁대행자와 카두세우스
// 신탁 승계·획득 조건·카두세우스의 형태/공격/변신 기술/승계 연출.
// 제작용 안내: CREATOR_GUIDE.md 참고
// ============================================================

// Rare Index terminal succession and Caduceus combat forms.
// 신탁대행자 특수 무기 ID.
const oracleIds = ['caduceus', 'thyrsus', 'chrysolyre'];
const oracleNames = ['카두세우스', '티르소스', '크뤼소뤼르'];
const oracleChance = .001;
// 카두세우스의 변신 형태 데이터.
const caduceusForms = [
    ['손도끼', '참격', 1, '출혈', .8],
    ['스틸레토', '관통', .8, '파열', .45],
    ['바스타드 소드', '참격', 1.15, '출혈', 1.05],
    ['레이피어', '관통', .9, '파열', .6],
    ['망치', '타격', 1.25, '진동', 1.3],
    ['대검', '참격', 1.4, '출혈', 1.55],
    ['랜스', '관통', 1.3, '파열', 1.4],
    ['채찍', '타격', .95, '출혈', .7],
    ['대낫', '참격', 1.35, '침잠', 1.2]
];
const caduceusBurstTimes = caduceusForms.map((_, i) => 2 * caduceusForms.slice(0, i + 1).reduce((sum, f) => sum + f[4], 0) / caduceusForms.reduce((sum, f) => sum + f[4], 0));
const furiosoName = 'Furioso [Lacrimosa-Cresendo]';
for (let i = 0; i < 3; i++) gear[oracleIds[i]] = {
    name: oracleNames[i],
    slot: 'weapon',
    atk: 25,
    type: '타격',
    price: 0,
    factionIssue: true,
    placements: [['right', 'left']],
    skill: skill('지령', 5, 'auto', '공격력 25% 증가 · 최대 5회', {directiveBoost: .25, maxUses: 5}),
    modeDescription: i === 0 ? '아홉 형태의 무작위 공격 · 모든 형태 사용 시 ' + furiosoName + ' 자동 발동': '신탁단말기 · 고유 기능은 추후 추가'
};

function oracleState() {
    const o = s.life.oracle ??= {terminal: null};
    if (o.terminal === 'aegis') {
        o.terminal = 'chrysolyre';
        if (s.items.aegis) {
            s.items.chrysolyre = s.items.aegis;
            delete s.items.aegis;
        }
        for (const x of s.loadout) if (x.id === 'aegis') x.id = 'chrysolyre';
    }
    return o;
}

// 신탁대행자 계승 조건.
function oracleEligible() {
    return isIndex() && s.life.social.rank === 1 && directiveSuccesses() > 50 && !oracleState().terminal;
}

function oracleAdvance() {
    if (!oracleEligible() || Math.random() >= oracleChance) return false;
    start('oracle_offer_' + oracleIds[Math.floor(Math.random() * 3)]);
    return true;
}

// 선택한 신탁 및 특수 무기 부여.
function oracleGrant(id) {
    if (!oracleEligible() || !oracleIds.includes(id)) return false;
    oracleState().terminal = id;
    s.life.social.rank = 2;
    record('검지 · 신탁대행자가 됨');
    journalAdd('검지 · 신탁대행자가 됨 · ' + gear[id].name);
    oracleAscensionScene(id);
    return true;
}

for (const id of oracleIds) put({
    id: 'oracle_offer_' + id,
    title: '신탁단말기',
    story: '지령이 가리킨 장소에 봉인된 물건이 놓여 있다. 그 곁의 종이에는 ' + gear[id].name + '이라는 이름과 함께 이를 지니라는 문장이 적혀 있다.',
    choices: [{
        text: '지령에 따라 단말기를 받는다',
        fx: {oracleGrant: id},
        result: '신탁단말기를 받았다.',
        activity: 0
    }]
});

// 신탁 상태에 맞춰 장비 동기화.
function syncOracle() {
    const id = isIndex() && s.life.social.rank === 2 ? oracleState().terminal: null;
    for (const k of oracleIds) {
        gear[k].atk = 25 + Math.floor(indexGrowth(2, directiveSuccesses()).applied / 2);
        if (k === id) s.items[k] = 1;
        else if (!s.battle) {
            delete s.items[k];
            s.loadout = s.loadout.filter(x => x.id !== k);
        }
    }
}

function caduceusState(b) {
    return b.caduceus ??= {next: Math.floor(Math.random() * 9), used: [], bursts: 0};
}

// 카두세우스 기본·형태별 공격 처리.
function caduceusAttack(b, form) {
    b.visualCaduceusForm = form;
    if (typeof view !== 'undefined' && view?.battle === b) {
        const layer = view.p?.actor?.querySelector('[data-part="weapon"]') || document.querySelector('#battle-overlay .player .actor [data-part="weapon"]');
        if (layer) layer.innerHTML = playerWeaponLayer(s.loadout, s.life?.ring?.school, form);
    }
    const[name, type, mult] = caduceusForms[form];
    blog(b, '카두세우스 · ' + name);
    attack(b, b.p, b.q, 'caduceus', {type, mult, keywordRules:caduceusKeywordRules[form], sourceKey:'caduceus:'+form});
}

function caduceusRate(b) {
    return 1 / caduceusForms[caduceusState(b).next][4];
}

function caduceusNormal(b) {
    const c = caduceusState(b), i = c.next;
    caduceusAttack(b, i);
    if (!b.p.hp || !b.q.hp) return;
    if (!c.used.includes(i)) c.used.push(i);
    c.next = Math.floor(Math.random() * 9);
    if (c.used.length === 9) {
        c.burst = {elapsed: 0, hit: 0};
        c.bursts++;
        blog(b, furiosoName);
    }
}

// 카두세우스 변신·연속 공격 진행.
function caduceusBurst(b, dt) {
    const c = caduceusState(b), f = c.burst;
    if (!f) return false;
    f.elapsed += dt;
    while (f.hit < 9 && f.elapsed + 1e-9 >= caduceusBurstTimes[f.hit]) {
        caduceusAttack(b, f.hit++);
        if (outcome(b)) return true;
    }
    if (f.hit === 9) {
        c.used = [];
        delete c.burst;
    }
    return true;
}

function caduceusPanel(b, parent) {
    if (!b.weapons.includes('caduceus')) return null;
    const box = el('div', null, parent, 'oracle-combat');
    el('strong', furiosoName, box);
    const row = el('div', null, box, 'oracle-forms');
    const chips = caduceusForms.map(() => el('span', '', row));
    return {chips};
}

function updateCaduceus(b) {
    if (!view?.oracle) return;
    const c = caduceusState(b);
    view.oracle.chips.forEach((x, i) => x.classList.toggle('used', c.used.includes(i)));
}

enemies.oracleDummy = {name: '신탁단말기 테스트 표적', hp: 100000, atk: 0};

// Equipment combat bonuses are independent of character attributes.
for (const[id, combat] of Object.entries({
    implant: {attackMultiplier: .15},
    arm: {attackMultiplier: .20},
    legs: {speed: .16},
    reflex: {speed: .12},
    lens: {cd: .06},
    armor: {hp: 20},
    fullArmor: {hp: 40},
    fullBody: {hp: 50, attackMultiplier: .30, speed: .20},
    mind: {sp: 20},
    charm: {sp: 20},
    helmet: {hp: 10},
    rapier: {speed: .04},
    egoCore: {sp: 30},
    nestSense: {speed: .08, cd: .03},
    nestCoat: {speed: .04}
})) {
    if (gear[id]) gear[id].combat = combat;
}

// Original vector emblems and independent succession cinematics.

// 신탁대행자 승계 연출.
function oracleAscensionScene(id) {
    if (!oracleIds.includes(id) || document.querySelector('.oracle-ascension')) return;
    const i = oracleIds.indexOf(id), d = document.createElement('dialog');
    d.className = 'oracle-ascension ceremony-rework cr-oracle oracle-scene-' + id;
    d.setAttribute('aria-label', '신탁대행자 · ' + oracleNames[i]);
    const art = el('div', null, d, 'oracle-ascension-art'), logo = el('div', null, art, 'oracle-ascension-logo');
    const frame = '<circle cx="120" cy="120" r="104" pathLength="1" class="oa-ring"/><circle cx="120" cy="120" r="94" class="oa-ring oa-inner"/>';
    const shapes = [
        `<g class="oa-staff"><path d="M120 34L128 51V191L120 207L112 191V51Z" fill="currentColor"/><path d="M120 25L127 34L120 43L113 34Z" fill="currentColor"/></g><g class="oa-wing"><path d="M115 62Q78 20 30 46Q47 82 110 83L79 60L105 68M125 62Q162 20 210 46Q193 82 130 83L161 60L135 68" stroke-width="3"/></g><g class="oa-serpent-flow"><path class="oa-liquid-snake" pathLength="1" d="M120 194C89 170 170 174 170 145S35 116 72 82" stroke-width="8"/><path class="oa-liquid-snake oa-liquid-second" pathLength="1" d="M120 194C151 170 70 174 70 145S205 116 168 82" stroke-width="8"/><g class="oa-liquid-head"><path d="M65 80L77 74L85 86L72 91ZM175 80L163 74L155 86L168 91Z" fill="currentColor"/></g></g><g class="oa-seal"><path d="M120 12V23M120 217V228M12 120H23M217 120H228" stroke-width="3"/></g>`,
        `<g class="oa-card oa-card-left"><rect x="65" y="56" width="80" height="126" rx="7" transform="rotate(-25 105 119)"/><path d="M67 105L78 87L89 105L78 123Z" fill="currentColor"/></g><g class="oa-card oa-card-right"><rect x="95" y="56" width="80" height="126" rx="7" transform="rotate(25 135 119)"/><path d="M151 106Q140 88 130 103Q120 117 151 137Q182 117 172 103Q162 88 151 106Z" fill="currentColor"/></g><g class="oa-card oa-card-center"><rect x="80" y="43" width="80" height="145" rx="6" fill="#101019"/><rect x="87" y="50" width="66" height="131" rx="3" stroke-width="1"/><path d="M94 91L104 65L120 83L136 65L146 91L139 122L120 142L101 122Z" stroke-width="3"/><path d="M104 103L114 109L104 115ZM136 103L126 109L136 115Z" fill="currentColor"/><path d="M109 126Q120 135 131 126" stroke-width="2"/><circle cx="104" cy="65" r="3" fill="currentColor"/><circle cx="136" cy="65" r="3" fill="currentColor"/><path d="M120 151L126 161L120 171L114 161Z" fill="currentColor"/></g>`,
        `<g class="oa-lyre"><path d="M120 18L157 59L151 153L130 181H110L89 153L83 59Z M120 43L139 65L134 146L120 161L106 146L101 65Z" fill="#171820" fill-rule="evenodd" stroke-width="3"/><path d="M77 176H163L151 185H89Z M114 185H126V215L120 222L114 215Z" fill="currentColor"/></g>${[108,114,120,126,132].map((x,j)=>`<path class="oa-string" pathLength="1" style="--n:${j}" d="M${x} ${j===2?48:65}V${j===2?159:145}" stroke-width="2.5"/>`).join('')}<g class="oa-resonance"><circle cx="120" cy="112" r="56"/><circle cx="120" cy="112" r="72"/><path d="M29 112H52M188 112H211M120 26V36" stroke-width="2"/></g>`
    ];
    // 아래 이펙트는 재생 중에만 보이며 기존 상징의 최종 모습은 바꾸지 않는다.
    const accents = [
        `<g class="ceremony-fx cr-oa-liquid-glints" stroke="#f6fcff" stroke-width="2.6" fill="none"><path class="cr-oa-liquid-l" pathLength="1" d="M120 194C89 170 170 174 170 145S35 116 72 82"/><path class="cr-oa-liquid-r" pathLength="1" d="M120 194C151 170 70 174 70 145S205 116 168 82"/></g>
        <g class="ceremony-fx cr-oa-liquid-burst" stroke="#cfedff"><path d="M72 82L48 66M168 82L192 66M120 25V5M120 207V234"/><circle cx="120" cy="120" r="94" opacity=".45"/></g>`,
        `<g class="ceremony-fx cr-oa-card-motion" stroke="#e6c6ff" opacity=".6"><path d="M32 172Q34 66 77 26M208 172Q206 66 163 26" pathLength="1" stroke-width="2"/></g><g class="ceremony-fx cr-oa-card-seal" stroke="#e6c6ff" stroke-width="1.5"><path d="M120 22V3M120 209V232M26 119H7M214 119H233"/><rect x="72" y="35" width="96" height="161" rx="7"/></g>`,
        `<g class="ceremony-fx cr-oa-lyre-waves" stroke="#ffe2a6" stroke-width="1.6"><circle cx="120" cy="112" r="43"/><circle cx="120" cy="112" r="43"/><circle cx="120" cy="112" r="43"/></g><path class="ceremony-fx cr-oa-pluck" d="M91 104Q120 88 149 104" stroke="#fff4cd" stroke-width="4" stroke-linecap="round" pathLength="1"/>`
    ];
    logo.innerHTML = `<svg viewBox="0 0 240 240" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${frame}${shapes[i]}${accents[i]}</svg>`;
    el('div', 'THE INDEX / ORACLE TERMINAL', art, 'oa-kicker');
    el('h2', '신탁대행자', art, 'oa-title');
    el('div', oracleNames[i], art, 'oa-name');
    el('p', ['천의 형상을 지녔으나, 단 하나의 의지도 없었다.', '자유마저 지령의 일부였다.', '대행자 또한 악기의 일부일 뿐이다.'][i], art, 'oa-quote');
    const b = el('button', '계속', art, 'oa-continue');
    b.type = 'button';
    b.onclick = () => d.close();
    d.addEventListener('close',() => d.remove(), {once: true});
    document.body.append(d);
    prepareReleaseCeremony(d,art,b,id);
    d.showModal();
}
