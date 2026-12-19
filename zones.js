// ============================================================
// zones.js — 둥지·뒷골목 이동
// 구역 내부 위치, 출입 조건 및 통행, 이동 연출, 위치별 사건 등록. 일반 새 사건은 custom-encounters.js에서 gate.area를 쓴다.
// 제작용 안내: CREATOR_GUIDE.md 참고
// ============================================================

// District-local access. Permits are separate from map information.

// 둥지/뒷골목 저장 상태 보정.
function normalizeZones() {
    if (!s.zones) s.zones = {
        area: s.life.background === 'nest' ? 'nest': 'backstreet',
        permits: s.life.background === 'nest' ? [s.region]: []
    };
}

function areaName() {
    return s.zones?.area === 'nest' ? '둥지': '뒷골목';
}

function locationName() {
    return ruinActive() ? s.region+'구 지하 · '+ruinLayers[ruinState().depth].name : s.region + '구 ' + areaName();
}

// 해당 장소 이동 불가 사유.
function zoneReason() {
    return ruinActive() ? '유적에서는 귀환로를 통해서만 빠져나갈 수 있습니다.': zweiEscortActive() ? '전담 보호 중에는 의뢰인을 떠날 수 없습니다.': shiActive()?'암살 의뢰를 마친 뒤 이동할 수 있습니다.': !safe() || s.battle || s.ending || s.life.reportQueue.length ? '사건을 마친 뒤 이용할 수 있습니다.': s.destination ? '구역 이동을 취소하거나 완료하세요.': '';
}

// 구역 내부 이동 시작.
function enterArea(area) {
    if (zoneReason() || s.zones.pending || area === s.zones.area) return false;
    s.zones.pending = area;
    s.zones.travelDue = s.day + 3;
    return true;
}

function zoneAdvance() {
    if (!s.zones.pending || s.day < (s.zones.travelDue ?? s.day)) return false;
    start(s.zones.pending === 'nest' ? 'zoneEnterNest': 'zoneEnterBack');
    return true;
}

// 목적지 도착 및 위치 확정.
function completeArea(area) {
    if (area !== 'cancel') {
        s.zones.area = area;
        record(locationName() + ' 이동');
    }
    delete s.zones.pending;
    delete s.zones.travelDue;
}

// 둥지/뒷골목 선택 화면.
function zonePanel(parent) {
    const box = el('div', null, parent, 'item-card');
    el('h3', locationName(), box);
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 640 250');
    svg.setAttribute('class', 'zone-illustration zone-gold');
    box.append(svg);
    const windows = (x, y, cols, rows, dx, dy) => Array.from({length: cols * rows},(_, i) => `<rect x="${x+i%cols*dx}" y="${y+Math.floor(i/cols)*dy}" width="9" height="12"/>`).join('');
    svg.innerHTML = `<path class="zone-ground" d="M28 207H612"/><g data-area="nest" role="button" tabindex="0" aria-label="둥지로 이동"><rect class="zone-hit" x="22" y="10" width="225" height="230"/><g class="zone-lines"><path d="M38 207V77H102V207 M75 77V24H151V207 M151 207V105H215V207 M87 24V15H139V24 M113 15V5 M38 77H102 M151 105H215 M75 38H151 M102 207V92H125V207"/>${windows(49,92,2,5,24,20)}${windows(88,45,3,1,19,20)}${windows(130,68,1,6,19,20)}${windows(164,120,2,4,25,20)}<path d="M61 207V187H80V207 M173 207V191H193V207"/></g><text x="125" y="233">둥지</text></g><g data-area="backstreet" role="button" tabindex="0" aria-label="뒷골목으로 이동"><rect class="zone-hit" x="393" y="70" width="225" height="170"/><g class="zone-lines"><path d="M410 207V159H460V207 M446 159V115H524V139 M476 207V139H598V207 M405 159H465 M441 115H529 M471 139H603 M486 149H588 M486 157H588 M420 170H450 M420 179H450 M455 126H514 M455 134H476 M493 207V177H516V207 M538 172H570V190H538Z M554 172V190 M538 181H570 M575 139V111H584V139 M462 115V98 M451 104H473 M432 207V188H445V207"/></g><text x="510" y="233">뒷골목</text></g>`;
    const x = s.zones.area === 'nest' ? 240: 385;
    const g = document.createElementNS(ns, 'g');
    g.setAttribute('class', 'zone-person');
    g.setAttribute('transform', `translate(${x} 207)`);
    g.innerHTML = '<path d="M-9 -69Q-13 -83 0 -85Q13 -83 9 -69L6 -64H-6Z M-9 -75Q0 -79 9 -75 M-5 -64V-59 M5 -64V-59 M-5 -59L-18 -53L-22 -30L-15 -27L-11 -44L-12 -17L-9 -17L-9 -3L-15 0H-3L0 -26L3 -3L3 0H15L9 -5L12 -17L11 -44L15 -27L22 -30L18 -53L5 -59 M-5 -59L0 -47L5 -59 M0 -47V-17 M-12 -17H12 M-10 -35L-3 -30 M10 -35L3 -30"/>';
    svg.append(g);
    if (s.zones.pending) {
        const arrows = document.createElementNS(ns, 'g');
        arrows.setAttribute('class', 'zone-chevrons');
        arrows.setAttribute('transform', `translate(320 158) scale(${s.zones.pending==='nest'?-1:1} 1)`);
        arrows.innerHTML = [-19, 0, 19].map((x, i) => `<path style="animation-delay:${i*.18}s" d="M${x-5} -9L${x+4} 0L${x-5} 9"/>`).join('');
        svg.append(arrows);
    }
    for (const node of svg.querySelectorAll('[data-area]')) {
        const area = node.dataset.area;
        const current = area === s.zones.area;
        const cancelling = current && !!s.zones.pending;
        const disabled = !!zoneReason() || (s.zones.pending ? !cancelling: current);
        node.setAttribute('aria-disabled', String(disabled));
        node.classList.toggle('current', current);
        if (cancelling) node.setAttribute('aria-label', '이동 취소');
        node.onclick = () => {
            if (disabled) return;
            const name = area === 'nest' ? '둥지': '뒷골목';
            zoneConfirm(
                cancelling ? '이동을 취소하시겠습니까?': name + '로 이동하시겠습니까?',
                () => {
                    if (zoneReason()) return;
                    if (cancelling) {
                        if (s.zones.pending && s.zones.area === area) completeArea('cancel');
                    } else enterArea(area);
                    save();
                    render();
                },
                node
            );
        };
        node.onkeydown = e => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                node.onclick();
            }
        };
    }
    el(
        'p',
        s.zones.pending ? (s.zones.pending === 'nest' ? '둥지': '뒷골목') + '로 이동 중 · 현재 지역을 선택하면 이동을 취소할 수 있습니다.': zoneReason() || '건물을 선택하여 이동합니다.',
        box,
        'muted'
    );
}

events.push(
    {
        id: 'zoneEnterNest',
        title: '둥지의 검문소',
        story: '높은 장벽 아래 검문소가 보인다. 경비원이 통행 목적을 묻고 신분을 확인한다. 방문객은 임시 통행 절차를 거쳐야 한다.',
        choices: [
            {text: '방문 목적을 설명한다', next: 'zoneNestCheck'},
            {text: '뒷골목으로 돌아간다', fx: {area: 'cancel'}, activity: 5, result: '검문소를 떠났다.'}
        ]
    },
    {
        id: 'zoneNestCheck',
        title: '통행 심사',
        story: '경비원은 기록을 확인한 뒤 임시 통행료 2,000 안을 요구한다. 통행을 포기하고 돌아갈 수도 있다.',
        choices: [
            {
                text: '통행료 2,000 안을 지불한다',
                req: {money: 2000},
                fx: {money: -2000, area: 'nest'},
                activity: 10,
                result: '차단기가 올라가고 둥지에 들어섰다.'
            },
            {text: '돌아간다', fx: {area: 'cancel'}, activity: 5, result: '뒷골목으로 돌아왔다.'}
        ]
    },
    {
        id: 'zoneEnterBack',
        title: '장벽 너머로',
        story: '정돈된 거리의 끝에서 출구를 발견한다. 경비원이 출구를 가리킨다. 장벽 너머로 낡은 지붕과 골목이 이어진다.',
        choices: [
            {
                text: '출구를 지나 뒷골목으로 향한다',
                fx: {area: 'backstreet'},
                activity: 5,
                result: '뒷골목에 도착했다.'
            },
            {text: '둥지에 남는다', fx: {area: 'cancel'}, activity: 5, result: '발길을 돌렸다.'}
        ]
    }
);

// 지역 내부 사건 후보.
function zonePool() {
    return s.zones.area === 'nest' ? ['nestMarket', 'nestInspection', 'nestWork', 'nestResearch', 'nestRest', ...districtPool()]: ['ambush', 'rest', ...districtPool(), 'backstreetTrade', 'backstreetNeighbor'];
}

function zoneAffiliationAllowed(id) {
    return id === 'company' ? s.zones.area === 'nest':(id === 'gang' || Object.hasOwn(fingers, id)) ? s.zones.area === 'backstreet': true;
}

events.push(
    {
        id: 'nestMarket',
        title: '상업 거리',
        story: '상점가의 유리창에는 같은 간격으로 조명이 반사된다. 한 상인이 진열대 아래의 상자를 끌어내다가 당신에게 말을 건다. 개점 전에 물건을 정리해야 하는데 혼자서는 시간이 모자란 모양이다. 그는 일의 범위와 보수를 차분히 설명한다.',
        choices: [
            {text: '일을 돕는다', fx: {money: 2200}, activity: 15, result: '보수를 받았다.'},
            {text: '거리를 둘러본다', activity: 5, result: '상점가를 지나쳤다.'}
        ]
    },
    {
        id: 'nestInspection',
        title: '정기 검문',
        story: '거리의 흐름이 검문 지점에서 잠시 끊긴다. 경비원은 사람들을 한 명씩 세우고 방문 허가를 확인한다. 앞사람이 통과하자 그의 시선이 당신에게 향한다. 익숙한 절차라는 듯 주변 사람들은 말없이 차례를 기다린다.',
        choices: [{text: '허가를 제시한다', activity: 5, result: '검문을 통과했다.'}]
    },
    {
        id: 'nestWork',
        title: '기업의 단기 일자리',
        story: '책상 위에 쌓인 서류가 창문에서 들어오는 빛을 가린다. 사무 직원은 분류되지 않은 자료를 가리키며 단기 업무를 제안한다. 종이마다 다른 번호가 찍혀 있고, 그는 같은 번호끼리 정리하는 것이 오늘의 일이라고 설명한다.',
        choices: [
            {text: '자료를 정리한다', fx: {money: 3200}, activity: 20, result: '업무를 마쳤다.'},
            {text: '거절한다', activity: 5, result: '자리를 떠났다.'}
        ]
    },
    {
        id: 'nestResearch',
        title: '봉인된 연구 시설',
        story: '연구 시설의 문에는 내부를 들여다볼 수 있는 창이 없다. 직원은 봉인된 서류를 품에 안고 나와 지정된 곳까지 운반해 달라고 한다. 서류의 내용에 대해서는 아무 설명도 하지 않는다. 그는 봉인이 훼손되지 않는 것이 중요하다는 말만 되풀이한다.',
        choices: [
            {
                text: '서류를 운반한다',
                fx: {money: 4500, sp: -8},
                activity: 20,
                result: '서류를 전달했지만 불길한 기분이 남았다.'
            },
            {text: '거절한다', activity: 5, result: '시설에서 멀어졌다.'}
        ]
    },
    {
        id: 'nestRest',
        title: '작은 휴식',
        story: '광장의 벤치에는 오후의 빛이 따뜻하게 내려앉아 있다. 일정한 간격으로 물을 뿜는 분수 소리가 먼 거리의 소음을 가린다. 아무것도 하지 않는 시간이 낯설게 느껴진다. 잠시 앉아 있는다고 해서 당장 무언가를 잃지는 않을 것 같다.',
        choices: [{text: '휴식한다', fx: {hp: 12, sp: 18}, activity: 10, result: '마음이 한결 편안해졌다.'}]
    },
    {
        id: 'backstreetTrade',
        title: '골목의 노점',
        story: '노점의 천막이 바람에 펄럭인다. 주인은 한 손으로 천막을 붙잡고 다른 손으로 상자를 밀어 보다가 지나가는 당신을 부른다. 물건을 옮기는 데 잠깐 손을 빌려 달라는 부탁이다. 그는 상자 위에 놓인 동전 몇 개를 가리킨다.',
        choices: [
            {text: '도와준다', fx: {money: 1500}, activity: 10, result: '작은 보수를 받았다.'},
            {text: '지나간다', activity: 5, result: '길을 계속 걸었다.'}
        ]
    },
    {
        id: 'backstreetNeighbor',
        title: '이웃의 식사',
        story: '골목의 작은 창문에서 따뜻한 음식 냄새가 흘러나온다. 한 주민이 그릇을 들고 나와 오늘은 양을 잘못 맞췄다며 당신에게 내민다. 거창한 호의도 약속도 아니다. 식기 전에 먹으라는 짧은 말이 오히려 오래 남는다.',
        choices: [{text: '감사히 받는다', fx: {hp: 8, sp: 10}, activity: 5, result: '따뜻한 식사를 마쳤다.'}]
    }
);
for (let i = 1; i <= 25; i++) events.push({
    id: 'nestDistrict' + i,
    title: i + '구 둥지의 일상',
    story: i + '구의 정돈된 거리에서 주민이 배달을 부탁한다.',
    choices: [
        {text: '배달을 돕는다', fx: {money: 1800 + i * 100}, activity: 15, result: '배달을 마쳤다.'},
        {text: '지나간다', activity: 5, result: '거리를 계속 걸었다.'}
    ]
});

function zoneConfirm(message, onConfirm, trigger) {
    const dialog = document.createElement('dialog');
    dialog.className = 'zone-confirm';
    dialog.setAttribute('aria-labelledby', 'zone-confirm-title');
    const heading = el('h3', message, dialog);
    heading.id = 'zone-confirm-title';
    const actions = el('div', null, dialog, 'zone-confirm-actions');
    const no = el('button', '취소', actions);
    const yes = el('button', '확인', actions);
    yes.className = 'zone-confirm-yes';
    dialog.addEventListener('close',() => {
        dialog.remove();
        if (trigger?.isConnected) trigger.focus();
    });
    no.onclick = () => dialog.close();
    yes.onclick = () => {
        dialog.close();
        onConfirm();
    };
    document.body.append(dialog);
    dialog.showModal();
    no.focus();
}
