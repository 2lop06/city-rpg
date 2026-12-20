// ============================================================
// game.js — 게임 실행과 화면·저장
// 플레이어 상태, 선택지 조건/효과, 인카운트 실행·진행 순서, 스토리 타이핑·선택 기록·저장·메뉴.
// 제작용 안내: CREATOR_GUIDE.md 참고
// ============================================================

const $ = id => document.getElementById(id), screen = $('screen'), key = 'city-rpg-v1';
// 새 게임 저장 구조. s는 실제 플레이어 저장 상태이며 항목 변경 시 기존 저장 호환성을 고려한다.
const fresh = () => ({
    // 일상 자원은 0~10 정수 칸. 전투 자원과 별개.
    resourceVersion: 1,
    hp: 10,
    sp: 10,
    money: 18000,
    grade: 9,
    stats: baseStats(),
    growth: {},
    items: {knife: 1, coat: 1, med: 2, tea: 1},
    weapon: 'knife',
    armor: 'coat',
    flags: {},
    region: 11,
    unlocked: [11],
    destination: null,
    travel: 0,
    day: 1,
    log: [],
    phase: 'create',
    life: lifeFresh(),
    event: null,
    story: [],
    battle: null,
    ending: null,
    rng: null,
    crisisUsed: false
});
// localStorage의 저장을 불러온 현재 게임 상태.
let s = fresh();
try {
    const saved = tutorialMode ? null : JSON.parse(localStorage.getItem(key));
    if (saved && saved.stats && saved.phase) s = saved
} catch (e) {}
let page = 'story';
// 숫자를 범위 안에 제한한다. 같은 선언 부근 event(id), count(id), add(id,n), save() 공용 도우미가 있다.
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const event = id => events.find(e => e.id === id);
const count = id => s.items[id] || 0;
const add = (id, n = 1) => s.items[id] = count(id) + n;
const save = () => {
    if (tutorialMode || s.battle?.training || titleImporting) return;
    syncResources();
    if (s.phase !== 'create') { ensureGameRng(); updateAchievements(); }
    try {
        localStorage.setItem(key, JSON.stringify(s))
    } catch (e) {}
};

// HTML 엘리먼트를 생성하는 공용 함수. textContent로 텍스트를 넣는다.
function el(tag, txt, parent = screen, cls) {
    const x = document.createElement(tag);
    if (txt != null) x.textContent = playerRankText(txt);
    if (cls) x.className = cls;
    parent.append(x);
    return x
}

// 버튼을 만들고 실행 후 저장 및 화면 갱신.
function btn(txt, fn, disabled = false, parent = screen) {
    const b = el('button', txt, parent);
    b.disabled = disabled;
    b.onclick = () => {
        fn();
        save();
        render()
    };
    return b
}

function choices() {
    return el('div', null, screen, 'choices')
}

function line(t) {
    s.story.push(playerRankText(t))
}

// 선택한 문구를 스토리 기록에 추가한다.
function storyChoice(t) {
    if (typeof t === 'string' && t.trim()) s.story.push({choice: playerRankText(t)});
}

function storyParagraph(t, parent = screen) {
    const selected = t && typeof t === 'object' && typeof t.choice === 'string';
    const reward = typeof t === 'string' && t.startsWith('+');
    return el('p', selected ? '<' + t.choice + '>': t, parent, selected ? 'story selected-story-choice': reward ? 'story gear-reward-story': 'story');
}

function record(t) {
    s.log.push(lifeDate() + ' · ' + t)
}

// 선택지 req 조건: 스탯, 소지금, 아이템, 플래그, 가입 요건 등.
function allowed(r = {}) {
    return (!r.zweiEvacuate || zweiCanEvacuate()) && (!r.zweiHandoff || zweiCanHandoff()) && (!r.privateContract || fixerPrivateAllowed()) && (!r.associationScout || associationScoutAllowed()) && (!r.associationLeave || associationLeaveAllowed()) && (!r.associationDuty || associationDutyAllowed(r.associationDuty)) && (!r.associationPromotion || associationPromotionAllowed(r.associationPromotion)) && (!r.office || officeCatalog.some(o => o.id === r.office && officeEligible(o))) && (!r.officeGrade || officeCatalog.some(o => o.grade === r.officeGrade && officeEligible(o)))
        && (!r.join || !joinReason(r.join))
        && (!r.flag || s.flags[r.flag])
        && (!r.notFlag || !s.flags[r.notFlag])
        && (!r.stat || totalStats()[r.stat] >= r.min)
        && (!r.stats || Object.entries(r.stats).every(([k, v]) => totalStats()[k] >= v))
        && (!r.money || s.money >= r.money)
        && (!r.item || count(r.item) > 0)
}

// 선택 결과 fx 적용: 일반 hp/sp, money, item, flag, stats, journal, schedule 및 소속별 전용 효과.
function effect(f = {}) {
    for (const k of ['hp', 'sp']) changeResource(k, f[k]);
    for (const[k, v] of Object.entries(f.stats || {})) if (mentalStats.includes(k)) s.growth[k] = (s.growth[k] || 0) + v;
    s.money = Math.max(0, s.money + (f.money || 0));
    if (f.flag) s.flags[f.flag] = true;
    if (f.journal) journalAdd(f.journal);
    if (f.item) add(f.item);
    if (f.area) completeArea(f.area);
    affiliationEffect(f);
    directiveEffect(f);
    if (f.oracleGrant) oracleGrant(f.oracleGrant);
    thumbEffect(f);
    revengeEffect(f);
    pilgrimageEffect(f);
    issueEffect(f);
    ringEffect(f);
    pinkyEffect(f);
    fixerEffect(f);
    zweiEscortEffect(f);
    shiEffect(f);
    associationEffect(f);
    ruinEffect(f);
    officeEffect(f);
    if (f.schedule) scheduleLife(f.schedule.id, f.schedule.delay);
    if (f.ending) {
        s.ending = f.ending;
        s.phase = 'ending'
    }
}

// 일반 체력 소진 및 정신력 위기/결말 여부 검사.
function check() {
    if (ruinState() && (s.hp <= 0 || s.sp <= 0)) { if(!s.ending) ruinDeath(); return; }
    if (ruinActive()) return;
    if (s.hp <= 0) {
        s.ending = '도시의 이름 없는 희생자';
        s.phase = 'ending';
        s.battle = null
    } else if (!s.ending && s.sp <= 2 && !s.crisisUsed && !s.battle) {
        s.resume = s.phase;
        s.phase = 'crisis';
        s.crisisUsed = true;
        line('귓가에 낯선 목소리가 들린다. 당신은 자신의 이름을 떠올리려 애쓴다.')
    }
}

// 사건 ID로 장면을 시작. append=true는 이전 이야기와 선택 기록을 유지하는 후속 장면.
function start(id, append = false) {
    if (ruinActive() && id!=='ruin_scene') return;
    const e = event(id);
    if (!e) return;
    if (id.startsWith('star_claim_') && pinkyState().pending === id.slice(11)) {
        pinkyState().revealed = true;
        syncPinky();
    }
    s.event = id;
    s.phase = 'event';
    if (!append) {
        uiEncounterSerial++;
        s.story = [];
        rememberEncounter(id);
        s.life.root = id;
        s.life.cost = e.activity ?? 10;
    }
    line(id === 'lifeIntro' ? (birthStories[s.life.background] || e.story): e.story);
    record(e.title);
    if (e.journal) journalAdd(e.journal)
}

// 소속에 따른 자동 지급/회수와 장비 수치를 화면 갱신 전에 동기화한다.
function syncEncounterEquipment() {
    syncTattoo();
    syncChain();
    syncIssue();
    syncOracle();
    syncRing();
    syncPinky();
    syncBalance();
}

// 인카운트 선택 또는 전투 보상 처리 전후의 실제 장비 수량을 비교한다.
// 일반 소모품은 slot이 없으므로 제외한다. 기존 소지품이나 성능 향상은 획득으로 표시하지 않는다.
function encounterGearSnapshot() {
    return {...s.items};
}

function reportEncounterGearGains(before) {
    // 가입, 승진, 제식 장비 선택 등의 지급도 결과 문구 바로 뒤에 표시할 수 있게 확정한다.
    syncEncounterEquipment();
    const gained = Object.entries(gear).flatMap(([id, g]) => {
        const n = count(id) - (before[id] || 0);
        return g.slot && n > 0 ? [g.name + (n > 1 ? ' ×' + n : '')] : [];
    });
    if (gained.length) line('+' + gained.join(', '));
}

// 사건의 실제 칸 변화를 결과에 남긴다(최대치 등으로 인해 적용되지 않은 변화는 제외).
function dailyChangeLine(before) {
    const changes = ['hp','sp'].flatMap((k,i) => {
        const d = s[k] - before[i];
        return d ? [(k === 'hp' ? '일상 체력 ' : '일상 정신력 ') + (d > 0 ? '+' : '') + d + '칸'] : [];
    });
    if (changes.length) line(changes.join(' · '));
}

// 사건을 결과 상태로 끝내고 일반 체력·정신력 및 활동량 처리.
function finish() {
    if (!s.ending) s.phase = 'result';
    check();
    finishLife()
}

// req 검사 → 선택 기록 → test 확률 판정 → 전투 또는 효과 → 결과/next 장면 이동.
function choose(c) {
    if (!allowed(c.req)) return;
    storyChoice(c.text);
    if (c.test) {
        const ok = gameRandom() * 100 < chance(c.test);
        line(ok ? "능력 판정 성공": "능력 판정 실패");
        if (!ok) c = c.fail || {};
    }
    if (c.activity != null) s.life.cost = c.activity;
    if (c.battle) {
        const e = enemies[c.battle];
        s.battle = newBattle(c);
        s.phase = 'battle';
        line(s.battle.liuGroup?'양 진영이 전열을 갖추었다.':e.name + '이(가) 앞을 가로막았다.');
        return
    }
    const before = [s.hp, s.sp], beforeGear = encounterGearSnapshot();
    effect(c.fx);
    if (c.result) line(c.result);
    dailyChangeLine(before);
    reportEncounterGearGains(beforeGear);
    if (c.next && !s.ending) start(c.next, true);
    else finish();
    check()
}

// 전용 콘텐츠·예약 사건·이동을 먼저 처리하고 마지막에 일반 랜덤 인카운트를 선택한다.
function advance() {
    if (s.ending) return;
    if (ruinAdvance()) return;
    if (s.life.reportQueue.length) return;
    s.day++;
    if (zweiProtectionAdvance()) return;
    if (shiAssassinationAdvance()) return;
    managementTick();
    if (pilgrimagePriority()) return;
    if (issueAdvance()) return;
    if (directiveAdvance()) return;
    if (oracleAdvance()) return;
    if (dueLife()) return;
    if (zoneAdvance()) return;
    if (thumbAdvance()) return;
    if (pilgrimageAdvance()) return;
    if (revengeAdvance()) return;
    if (ringAdvance()) return;
    if (pinkyAdvance()) return;
    if (fixerAdvance()) return;
    if (associationAdvance()) return;
    if (fixerPrivateAdvance()) return;
    if (officeAdvance()) return;
    if (zweiGeneralAdvance()) return;
    if (shiGeneralAdvance()) return;
    if (cinqGeneralAdvance()) return;
    if (liuGeneralAdvance()) return;
    if (cityStep()) {
        spendLife(5);
        return;
    }
    const pool = encounterPool();
    if (pool.length) start(pool[Math.floor(gameRandom() * pool.length)]);
}

let inGame = false, titleNewGamePending = false, titleImporting = false;

function titleSummary() {
    const creating = s.phase === 'create' || titleNewGamePending;
    $('title-play-heading').textContent = creating ? '새로운 삶' : '계속하기';
    $('save-summary').textContent = creating ? (titleNewGamePending ? '기존 저장은 새 게임을 확정할 때까지 유지됩니다.' : '16세 1분기부터 시작합니다.') : `${s.life.name || '시민'} · ${lifeDate()} · ${locationName()}`;
    $('title-create').hidden = !creating;
    $('new-game-title').hidden = creating;
    $('cancel-new-game').hidden = !titleNewGamePending;
    $('start-game').textContent = creating ? '시작하기' : '이어서 하기';
    if (creating && !$('title-create').children.length) buildTitleForm();
    const seedBox = $('title-saved-seed');
    seedBox.replaceChildren();
    seedBox.hidden = creating;
    if (!creating) renderSeedInfo(seedBox);
    refreshTitleAchievements();
}

function buildTitleForm() {
    const root = $('title-create');
    root.replaceChildren();
    function field(label, id, options) {
        const wrap = el('label', label, root);
        const input = el(options ? 'select': 'input', null, wrap);
        input.id = id;
        if (options) for (const[v, t] of options) {
            const o = el('option', t, input);
            o.value = v;
        }
        return input;
    }
    const name = field('이름', 'title-name');
    name.maxLength = 30;
    name.placeholder = '캐릭터 이름 (미입력 시 무작위)';
    field('성별', 'title-gender', [['male', '남'], ['female', '여']]);
    field('시작 구역', 'title-region', [['random', '무작위 구역'], ...playableDistricts().map(n => [n, n + '구 · ' + districts[n].name])]);
    const bg = field('출신 배경', 'title-background', [['random', '무작위 배경'], ...Object.entries(backgrounds).map(([id, b]) => [id, b[0]])]);
    const detail = el('p', '출신은 무작위로 결정됩니다.', root, 'muted');
    bg.onchange = () => {
        const b = backgrounds[bg.value];
        detail.textContent = b ? b[4] + ' · ' + Object.entries(b[1]).map(([k, v]) => statNames[k] + ' +' + v).join(', ') + ' · ' + b[2].toLocaleString() + ' 안': '출신은 무작위로 결정됩니다.';
    };
    const seedLabel = el('label', '게임 시드 (선택)', root);
    seedLabel.htmlFor = 'title-seed';
    const row = el('div', null, root, 'title-seed-row');
    const seedInput = el('input', null, row);
    seedInput.id = 'title-seed'; seedInput.maxLength = seedMaxLength;
    seedInput.placeholder = '미입력 시 무작위 생성';
    const random = el('button', '무작위', row);
    random.type = 'button';
    random.onclick = () => { seedInput.value = randomGameSeed(); };
    el('p','같은 시드와 시작 조건, 같은 선택 순서라면 난수 흐름이 같아집니다.',root,'muted');
}

function beginTitleNewGame() {
    titleNewGamePending = s.phase !== 'create';
    buildTitleForm();
    titleSummary();
}
$('new-game-title').onclick = beginTitleNewGame;
$('cancel-new-game').onclick = () => {
    titleNewGamePending = false;
    $('title-create').replaceChildren();
    titleSummary();
};
$('start-game').onclick = () => {
    if (s.phase === 'create' || titleNewGamePending) {
        if (titleNewGamePending && !confirm('기존 진행을 덮어쓰고 새로운 삶을 시작할까요?')) return;
        const name = $('title-name').value, bg = $('title-background').value, r = $('title-region').value, gender = $('title-gender').value, seed = $('title-seed').value;
        s = fresh();
        s.rng = newGameRng(seed);
        titleNewGamePending = false;
        createLife(name, bg,
            r === 'random' ? playableDistricts()[Math.floor(gameRandom() * playableDistricts().length)] : Number(r),
            gender
        );
        $('title-create').replaceChildren();
    }
    inGame = true;
    page = 'story';
    $('title-screen').hidden = true;
    $('game-shell').hidden = false;
    render();
};

function returnToTitle() {
    if (s.battle) return;
    stopStoryTyping();
    save();
    inGame = false;
    titleNewGamePending = false;
    closeItemMenu();
    hideEquipTip();
    $('game-shell').hidden = true;
    $('title-screen').hidden = false;
    titleSummary();
}

$('return-title').onclick = () => {
    if (s.battle) return;
    page = 'settings';
    render();
};

function statusMeter(parent, label, value, max, kind) {
    const box = el('div', null, parent, 'hud-meter ' + kind);
    const row = el('div', null, box, 'hud-label');
    el('span', label, row);
    el('strong', `${value}/${max}`, row);
    const bar = el('progress', null, box);
    bar.max = max;
    bar.value = clamp(value, 0, max);
    bar.setAttribute('aria-label', label);
}

// 일상 자원 아이콘: 전투 수치/능력치와 별도로 10개의 채움/빈칸을 표시한다.
// 경로는 자체 제작한 하트와 뇌의 단순 벡터 형태이며 외부 에셋이 필요 없다.
const dailyCoinArt = {
    health: '<path class="coin-shape" d="M12 21.2 3.7 13.1C-2.6 6.9 5.4-.1 12 6.4 18.6-.1 26.6 6.9 20.3 13.1Z"/>',
    spirit: '<path class="coin-shape" d="M12 4.2C10.7 1.9 7.2 1.6 5.9 4.2 3.5 4.1 2 6 2.5 8.2.3 9.5.4 12.7 2.5 14.1 1.9 17 4.2 19 6.8 18.4 8 21 11 20.9 12 18.8 13 20.9 16 21 17.2 18.4 19.8 19 22.1 17 21.5 14.1 23.6 12.7 23.7 9.5 21.5 8.2 22 6 20.5 4.1 18.1 4.2 16.8 1.6 13.3 1.9 12 4.2Z"/><path class="coin-fold" d="M12 4.2V18.8M5.9 4.2c-.1 2 .8 3.1 2.5 3.4M2.5 8.2c2.4-.4 3.7.6 3.9 2.4M2.5 14.1c2.1-1.5 4.1-.8 4.7 1.3m11-11.2c.1 2-.8 3.1-2.5 3.4m5.8.6c-2.4-.4-3.7.6-3.9 2.4m3.9 3.5c-2.1-1.5-4.1-.8-4.7 1.3M8.4 10.5c1.6.6 2.3 1.9 2 3.2m5.2-3.2c-1.6.6-2.3 1.9-2 3.2"/>'
};
function statusCoins(parent, label, value, kind) {
    const box = el('div', null, parent, 'hud-meter daily-coins ' + kind);
    const heading = el('div', null, box, 'hud-label');
    el('span', label, heading);
    const rack = el('div', null, box, 'coin-rack');
    // 숫자는 화면에 노출하지 않지만 마우스 설명과 스크린 리더에는 현재 칸 수를 전달.
    rack.setAttribute('role','img');
    rack.setAttribute('aria-label', label + ' ' + value + '/' + dailyResourceMax + '칸');
    rack.title = label + ' ' + value + '/' + dailyResourceMax + '칸';
    for (let i = 0; i < dailyResourceMax; i++) {
        const icon = el('span', null, rack, 'daily-coin ' + (i < value ? 'is-filled' : 'is-empty'));
        icon.setAttribute('aria-hidden', 'true');
        icon.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + dailyCoinArt[kind] + '</svg>';
    }
}

// 저장 정규화·밸런스 적용·현재 메뉴별 UI 생성.
function renderContent() {
    syncResources(); // 기존 100점 저장은 다른 시스템이 읽기 전에 10칸으로 변환
    if (s.phase !== 'create') ensureGameRng();
    delete s.xp;
    delete s.rep;
    normalizeLife();
    ruinRestore();
    managementSync();
    normalizeStats();
    syncEncounterEquipment();
    restoreRevenge();
    if (fixerActive()) {
        fixerBoard();
        const f = fixerState();
        if (f.active && !f.active.zweiEscort && !f.active.shiAssassination) fixerEvents(f.active);
        else if (s.phase === 'result' && /^fixer_(task_|ruin_)/.test(s.event || '')) {
            const last = f.history.at(-1) || management().jobs.find(j => j.completed && j.team?.includes('self'));
            if (last) fixerEvents(last);
        }
        if (f.privateOffer) fixerPrivateEvents();
        restoreAssociationEvents();
        zweiRestoreEvents();
        shiRestoreEvents();
    }
    closeItemMenu();
    hideEquipTip();
    if (!inGame) {
        titleSummary();
        return;
    }
    $('return-title').disabled = !!s.battle;
    const status = $('status');
    status.replaceChildren();
    status.hidden = s.phase === 'create';
    $('game-shell').classList.toggle('creating', s.phase === 'create');
    const identity = el('div', null, status, 'hud-identity');
    el('strong', s.life.name || '시민', identity);
    el('span', `${lifeDate()} · ${locationName()}`, identity);
    const meters = el('div', null, status, 'hud-meters');
    statusMeter(meters, '활동량', s.life.activity, 50, 'activity');
    statusCoins(meters, '체력', s.hp, 'health');
    statusCoins(meters, '정신력', s.sp, 'spirit');
    const summary = el('div', null, status, 'hud-summary');
    el('span', lifeIdentity(), summary);
    el('strong', `${s.money.toLocaleString()} 안`, summary);
    const attrs = el('div', null, status, 'hud-attributes');
    const totals = totalStats();
    for (const[k, label] of Object.entries(statNames)) {
        const cell = el('div', null, attrs);
        el('span', label, cell);
        el('strong', totals[k], cell);
    }
    if(!ruinActive()) {
        affiliationHud(status);
        directivePanel(status);
        thumbPanel(status);
        revengePanel(status);
        pinkyPanel(status);
        fixerHud(status);
    }
    ruinHud(status);
    journalPanel(status);
    $('nav').replaceChildren();
    for (const[p, t] of [
        ['story', '이야기'],
        ['profile', '정보'],
        ['inventory', '소지품'],
        ['equipment', '장비'],
        ['map', '지도'],
        ['quest', '기록']
    ]) {
        const b = btn(t,() => page = p, ruinActive() && ['map','quest'].includes(p), $('nav'));
        b.classList.toggle('active', page === p);
        if (page === p) b.setAttribute('aria-current', 'page');
    }
    ruinEntryButton($('nav'));
    screen.replaceChildren();
    screen.className = 'panel';
    if (s.phase === 'create') {
        $('nav').replaceChildren();
        creationPage();
        return;
    }
    if (s.life.reportQueue.length && safe() && !s.battle && !ruinActive() && !s.ending) {
        renderBattle();
        lifeReport();
        return;
    }
    if (page === 'story') storyPage();
    else if (page === 'profile') profile();
    else if (page === 'inventory') inventory();
    else if (page === 'equipment') equipmentPage();
    else if (page === 'map') mapPage();
    else if (page === 'quest') {
        if (s.flags.contract) quest();
        else el('h2', '기록');
    } else if (page === 'legacyQuest') quest();
    else if (page === 'ringWorks') ringWorksPage();
    else settings();
    renderBattle()
}

// Preserve scroll across destructive UI redraws, not across new encounters.
const uiScrollPositions = new Map();
let uiLastView = null, uiEncounterSerial = 0;

function uiViewKey() {
    return page === 'ringWorks' ? page + ':' + ringGalleryTab: page;
}

// 화면 갱신 및 스크롤 위치 보존을 담당.
function render() {
    stopStoryTyping();
    const old = uiLastView;
    if (old) uiScrollPositions.set(old.key, window.scrollY);
    const journal = $('status').querySelector('.life-journal-list')?.scrollTop || 0;
    const next = {
        key: uiViewKey(),
        serial: uiEncounterSerial,
        story: s.story.length,
        report: s.life.reportQueue.length,
        phase: s.phase
    };
    renderContent();
    if (s.phase !== 'create' && !titleImporting) save();
    if (!inGame) {
        refreshTitleAchievements();
        uiLastView = null;
        uiScrollPositions.clear();
        return;
    }
    uiLastView = next;
    const list = $('status').querySelector('.life-journal-list');
    if (list) list.scrollTop = journal;
    let y = uiScrollPositions.get(next.key) || 0;
    if (next.key === 'story' && old) {
        if (old.serial !== next.serial || old.report !== next.report) y = 0;
        else if (old.key === 'story' && next.story > old.story) {
            const paragraphs = screen.querySelectorAll('.story');
            const added = paragraphs[old.story];
            if (added) y = Math.max(y, added.getBoundingClientRect().top + window.scrollY - 100);
        }
    }
    window.scrollTo({top: y, behavior: 'instant'});
    updateStoryTyping();
}

function backgroundActionReason() {
    return !townAccess() || s.life.reportQueue.length ? '전투, 위기 또는 결산을 먼저 마치세요.': '';
}

function currentTaskReason(prefix) {
    return backgroundActionReason() || (!safe() && String(s.event || '').startsWith(prefix) ? '해당 사건의 진행을 먼저 마치세요.': '');
}

function uiTestStatus() {
    return {
        phase: s.phase,
        event: s.event,
        page,
        scrollY: window.scrollY,
        backgroundReason: backgroundActionReason(),
        savedScroll: Object.fromEntries(uiScrollPositions)
    };
}

// Story typing is presentation-only; saved narrative remains complete.
let storyTypingTimer = null, storyTypingFinish = null, storySeen = {owner: null, serial: -1, lines: []};

function stopStoryTyping() {
    if (storyTypingFinish) storyTypingFinish();
}

// 문자를 시간 간격으로 표시하는 타이핑 효과.
function animateStory(root, paragraphs, from, speed) {
    const pending = paragraphs.slice(from).filter(p => !p.classList.contains('selected-story-choice'));
    if (!pending.length || !speed) return;
    const entries = pending.map(p => ({p, text: p.textContent, chars: Array.from(p.textContent), i: 0}));
    const controls = Array.from(root.children).filter(x => x !== root.firstElementChild && !paragraphs.includes(x));
    const visibility = controls.map(x => x.hidden);
    controls.forEach(x => x.hidden = true);
    entries.forEach(e => {
        e.p.textContent = '';
        e.p.classList.add('typing-story');
    });
    let index = 0, timer = null, done = false;
    const finish = () => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        entries.forEach(e => {
            e.p.textContent = e.text;
            e.p.classList.remove('typing-story');
        });
        controls.forEach((x, i) => x.hidden = visibility[i]);
        root.removeEventListener('click', skip);
        root.removeEventListener('keydown', keySkip);
        if (storyTypingFinish === finish) {
            storyTypingFinish = null;
            storyTypingTimer = null;
        }
    };
    const skip = e => {
        if (e.target.closest('button,input,select,textarea,a')) return;
        finish();
    };
    const keySkip = e => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            finish();
        }
    };
    root.addEventListener('click', skip);
    root.addEventListener('keydown', keySkip);
    pending.forEach(p => {
        p.tabIndex = 0;
        p.title = '클릭하면 이야기 전체 표시';
    });
    const tick = () => {
        if (!root.isConnected) {
            finish();
            return;
        }
        const e = entries[index];
        if (!e) {
            finish();
            return;
        }
        e.p.textContent += e.chars[e.i++] || '';
        if (e.i >= e.chars.length) index++;
        timer = setTimeout(tick, speed);
        if (storyTypingFinish === finish) storyTypingTimer = timer;
    };
    storyTypingFinish = finish;
    tick();
}

// 새로운 문장만 타이핑하도록 이전 표시 기록과 비교.
function updateStoryTyping() {
    if (tutorialMode || !inGame || page !== 'story' || s.battle || (s.life.reportQueue.length && !ruinActive())) return;
    const paragraphs = Array.from(screen.querySelectorAll(':scope > p.story'));
    if (!paragraphs.length) return;
    const lines = paragraphs.map(p => p.textContent);
    let from = 0;
    if (storySeen.owner === s && storySeen.serial === uiEncounterSerial) {
        while (from < lines.length && lines[from] === storySeen.lines[from]) from++;
    }
    storySeen = {owner: s, serial: uiEncounterSerial, lines};
    animateStory(screen, paragraphs, from, displayPrefs.typing);
}

function previewStoryTyping() {
    stopStoryTyping();
    document.getElementById('story-typing-preview')?.remove();
    const d = el('dialog', null, document.body);
    d.id = 'story-typing-preview';
    el('h2', '이야기 출력 테스트', d);
    const p = el('p', '도시의 거리에 어둠이 내려앉았다.\n멀리서 희미한 불빛이 흔들린다.', d, 'story');
    const b = el('button', '닫기', d);
    b.onclick = () => d.close();
    d.addEventListener('close',() => {
        stopStoryTyping();
        d.remove();
    });
    d.showModal();
    animateStory(d, [p], 0, displayPrefs.typing);
}

// 진행 중 이야기/선택지/상점 및 진행 버튼 표시.
function storyPage() {
    el('h2', s.phase === 'ending' ? '결말': s.phase === 'crisis' ? '마음의 균열': event(s.event)?.title || (s.event === 'fixer_private_offer' ? '공개되지 않는 계약': '도시의 아침'));
    for (const t of s.story) storyParagraph(t);
    if (!ruinActive() && marketScreen()) return;
    const box = choices();
    if (s.phase === 'idle' && ruinActive()) {
        btn('탐험을 계속한다',()=>advance(),false,box);
    } else if (s.phase === 'idle') {
        el('p', '오늘도 도시에서 살아남기 위해 거리로 나선다.');
        btn(zweiEscortActive()?'전담 보호 계속하기':shiActive()?'암살 의뢰 계속하기':'모험을 시작한다',() => (zweiEscortActive()||shiActive())?advance():start('careerHub'), false, box)
    } else if (s.phase === 'event') {
        if (s.event === 'ring_life_name') {
            ringLifeNaming(box);
            return;
        }
        if (s.event === 'fixer_color_name') {
            colorNaming(box);
            return;
        }
        if (/^ring_master_(point|beast|body)$/.test(s.event)) {
            const k = s.event.slice(12);
            event(s.event).choices = ringMasterQuestion(ringState(), k).choices.map((c, i) => ({text: c.text, fx: {ringMasterAnswer: [k, i]}, activity: 10}));
        }
        for (const c of event(s.event).choices) btn(choiceLabel(c),() => choose(c), !allowed(c.req), box)
    } else if (s.phase === 'battle') {
        el('p', '전투 진행 중', box)
    } else if (s.phase === 'crisis') {
        btn(
            '나는 나의 선택을 믿는다',
            () => {
                storyChoice('나는 나의 선택을 믿는다');
                s.flags.ego = true;
                s.sp = 5;
                s.phase = s.resume;
                line('당신의 의지가 형체를 얻었다. E.G.O가 발현했다.')
            },
            false,
            box
        );
        btn(
            '정신을 집중해 목소리를 밀어낸다 [정신력 8 이상]',
            () => {
                storyChoice('정신을 집중해 목소리를 밀어낸다');
                s.sp = 4;
                s.phase = s.resume;
                line('당신은 자신의 의지로 목소리를 밀어냈다.')
            },
            totalStats().wil < 8,
            box
        );
        btn(
            '목소리에 자신을 맡긴다',
            () => {
                storyChoice('목소리에 자신을 맡긴다');
                s.flags.distorted = true;
                s.ending = '뒤틀린 이름';
                s.phase = 'ending';
                line('당신의 모습은 더 이상 이전과 같지 않았다.')
            },
            false,
            box
        )
    } else if (s.phase === 'ending') {
        el('h3', s.ending, box);
        btn('새로운 이야기', reset, false, box)
    } else btn(ruinActive()?'유적 탐험 계속하기':zweiEscortActive()?'전담 보호 계속하기':shiActive()?'암살 의뢰 계속하기':'모험을 계속하기',() => advance(), false, box);
    lifeControls()
}

// 장착 등 상태 변경 가능한 상황. townAccess는 이벤트 중에도 일부 UI 접근을 허용.
const safe = () => !ruinActive() && ['idle', 'result'].includes(s.phase);
const townAccess = () => !ruinActive() && ['idle', 'result', 'event'].includes(s.phase) && !s.battle && !s.ending;

function blockedReason() {
    return townAccess() ? '': '현재 전투, 위기 또는 결말 진행 중에는 이용할 수 없습니다.'
}

function actionButton(label, fn, reason, parent = screen) {
    const b = btn(label, fn, !!reason, parent);
    if (reason) {
        b.title = reason;
        el('small', reason, parent, 'action-reason')
    }
    return b
}

function citizenCard() {
    const card = el('section', null, screen, 'citizen-id');
    const head = el('div', null, card, 'citizen-head');
    const title = el('div', null, head);
    el('strong', '시민 신분증', title);
    el('small', 'THE CITY / CITIZEN IDENTITY', title);
    el('span', String.fromCharCode(64 + s.region), head, 'citizen-district');
    const body = el('div', null, card, 'citizen-body');
    const portrait = el('div', null, body, 'citizen-portrait');
    portrait.innerHTML = `<svg viewBox="0 0 110 135" aria-hidden="true"><defs><linearGradient id="id-silhouette" x2="0" y2="1"><stop stop-color="#bda16b"/><stop offset="1" stop-color="#675638"/></linearGradient></defs><g fill="none" stroke="#8c754d" opacity=".45"><circle cx="55" cy="51" r="38"/><path d="M8 12H22M8 12V26M102 12H88M102 12V26M8 123H22M8 123V109M102 123H88M102 123V109"/></g><g fill="url(#id-silhouette)">${s.life.gender==='female'?'<path d="M28 75Q20 35 32 22Q55 2 78 22Q90 35 82 75L70 83H40Z"/>':''}<path d="M34 43Q33 17 55 17Q77 17 76 43L73 60Q68 75 62 79V87L82 94Q97 100 101 124H9Q13 100 28 94L48 87V79Q42 75 37 60Z"/></g><path d="M48 87L55 101L62 87M28 94L43 112L55 101L67 112L82 94M55 101V124" fill="none" stroke="#191b1e" stroke-width="2" stroke-linejoin="round"/></svg>`;
    el('small', 'CITIZEN PROFILE', portrait);
    const details = el('div', null, body, 'citizen-details');
    el('small', 'NAME / 이름', details);
    el('h3', s.life.name || '시민', details);
    const fields = el('div', null, details, 'citizen-fields');
    for (const[label, value] of [
        ['성별', s.life.gender === 'male' ? '남': s.life.gender === 'female' ? '여': '미설정'],
        ['나이', lifeDate()],
        ['현재 위치', locationName()],
        ['자격', hasLicense() ? fixerRankName(): '없음']
    ]) {
        const field = el('div', null, fields);
        el('small', label, field);
        el('strong', value, field);
    }
    const foot = el('div', null, card, 'citizen-foot');
    el('small', '소속 및 직위', foot);
    el('strong', lifeIdentity(), foot);
    const stripe = el('div', null, card, 'citizen-stripe');
    stripe.setAttribute('aria-hidden', 'true');
}

function profile() {
    el('h2', '인물 정보');
    citizenCard();
    if (!hasLicense()) actionButton('해결사 자격 취득',() => {
        start('join_office');
        page = 'story'
    }, membership() ? '현재 소속에서 먼저 탈퇴해야 합니다.': blockedReason());
    const totals = totalStats();
    statPointPanel(screen);
    const grid = el('div', null, screen, 'attribute-grid');
    for (const[k, label] of Object.entries(statNames)) {
        const box = el('div', null, grid, 'item-card');
        el('strong', label + ' ' + totals[k], box);
        el('small', `기본 ${s.stats[k]} · 영구 +${s.growth[k]||0} · 장비 +${totals[k]-s.stats[k]-(s.growth[k]||0)}`, box);
        el('p', physicalStats.includes(k) ? '장비로 상승 · 선택지 및 착용 조건': '인카운트 및 성장 포인트 · 선택지 판정', box, 'muted');
    }
    el('p', s.flags.ego ? 'E.G.O 발현 상태': 'E.G.O 미발현')
}

function inventory() {
    inventoryGridPage()
}

function mapPage() {
    cityMapPage()
}

function quest() {
    el('h2', '장기 의뢰 — 사라진 기록');
    for (const[f, t] of [['contract', '사무소에서 의뢰 수락'], ['clueA', '첫 번째 기록 조각'], ['clueB', '11구 연락책의 기록'], ['clueC', '날개 회수품의 기록']]) el('p',(s.flags[f] ? '✓ ': '○ ') + t);
    const ready = ['contract', 'clueA', 'clueB', 'clueC'].every(f => s.flags[f]);
    btn('기록 보관소로 향한다',() => {
        start('final');
        page = 'story'
    }, !safe() || !ready || occupation() !== '해결사');
    el('p', '첫 기록은 가방 사건, 두 번째는 11구의 연락책, 세 번째는 날개의 회수 명령에서 얻을 수 있다.', screen, 'muted')
}

function reset() {
    if (s.battle) return;
    returnToTitle();
    beginTitleNewGame();
}

const preferenceKey = 'city-rpg-display';
let displayPrefs = {theme: 'dark', size: 16, typing: 25};
try {
    const p = tutorialMode ? null : JSON.parse(localStorage.getItem(preferenceKey));
    if (p) {
        displayPrefs.theme = p.theme === 'light' ? 'light': 'dark';
        displayPrefs.size = [14, 16, 18, 20].includes(p.size) ? p.size: 16;
        displayPrefs.typing = [0, 12, 25, 45].includes(p.typing) ? p.typing: 25;
    }
} catch (e) {}

if(tutorialMode){
    displayPrefs.theme=tutorialParams.get('tutorialTheme')==='light'?'light':'dark';
    const size=Number(tutorialParams.get('tutorialSize'));
    if([14,16,18,20].includes(size))displayPrefs.size=size;
    displayPrefs.typing=0;
}

function applyDisplay() {
    document.documentElement.dataset.theme = displayPrefs.theme;
    document.documentElement.style.fontSize = displayPrefs.size + 'px';
    try {
        if(!tutorialMode)localStorage.setItem(preferenceKey, JSON.stringify(displayPrefs))
    } catch (e) {}
}

applyDisplay();
initTitleMenu();

// 설정/저장 및 화면 표시 방식 관련 UI.
function settings() {
    el('h2', '설정');
    renderDisplaySettings(screen);
    renderSeedInfo(screen);
    renderSaveControls(screen);
    el('h3', '게임');
    const actions = el('div', null, screen, 'settings-options');
    btn('메인 화면으로 이동', returnToTitle, !!s.battle, actions);
    btn('저장', save, false, actions);
    btn('새 게임', reset, !!s.battle, actions);
    el('button','업적',actions).onclick=showAchievements;
    el('button','튜토리얼',actions).onclick=showTutorial;
    el('button','초보자 팁',actions).onclick=showAllTips;
}

function previewStoryChoices() {
    stopStoryTyping();
    document.getElementById('story-choice-preview')?.remove();
    const d = el('dialog', null, document.body);
    d.id = 'story-choice-preview';
    el('h2', '선택 기록 테스트', d);
    const paragraphs = [storyParagraph('낯선 사람이 골목에서 당신을 부른다.', d)];
    const controls = el('div', null, d, 'choices');
    let stage = 0;
    function options() {
        controls.replaceChildren();
        if (stage < 2) {
            for (const[label, result] of (stage === 0 ? [['다가간다', '그가 조용히 손을 내민다.'], ['거리를 유지한다', '그는 당신을 바라보며 말을 건넨다.']]: [['이야기를 듣는다', '당신은 그의 이야기를 끝까지 들었다.'], ['자리를 떠난다', '당신은 다시 거리로 나섰다.']])) {
                const b = el('button', label, controls);
                b.onclick = () => {
                    const from = paragraphs.length;
                    for (const t of [{choice: label}, result]) {
                        const p = storyParagraph(t, d);
                        d.insertBefore(p, controls);
                        paragraphs.push(p);
                    }
                    stage++;
                    options();
                    animateStory(d, paragraphs, from, displayPrefs.typing);
                };
            }
        }
        const close = el('button', '닫기', controls);
        close.onclick = () => d.close();
    }
    options();
    d.addEventListener('close',() => {
        stopStoryTyping();
        d.remove();
    });
    d.showModal();
    animateStory(d, paragraphs, 0, displayPrefs.typing);
}

function previewBirthStories() {
    document.getElementById("birth-story-preview")?.remove();
    const d = el("dialog", null, document.body);
    d.id = "birth-story-preview";
    el("h2", "출생별 첫 이야기", d);
    const select = el("select", null, d);
    for (const[id, b] of Object.entries(backgrounds)) {
        const o = el("option", b[0], select);
        o.value = id;
    }
    const body = el("div", null, d);
    const draw = () => {
        body.replaceChildren();
        for (const t of birthStories[select.value].split("\n\n")) storyParagraph(t, body);
    };
    select.onchange = draw;
    draw();
    const close = el("button", "닫기", d);
    close.onclick = () => d.close();
    d.onclose = () => d.remove();
    d.showModal();
}
