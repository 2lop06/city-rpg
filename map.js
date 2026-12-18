// ============================================================
// map.js — 도시 지도·구역 이동
// 도시 다각형, 인접 구역, 이동 경로·지도 UI. 지도 SVG 좌표는 그대로 유지한다.
// 제작용 안내: CREATOR_GUIDE.md 참고
// ============================================================

// Boundaries traced approximately from the supplied reference. Shared edges define adjacency.
// 도시 지도 다각형 구성에 사용되는 좌표.
const cityVertices = {
    "a": [598, 485],
    "b": [634, 503],
    "c": [656, 536],
    "d": [577, 632],
    "e": [502, 604],
    "f": [475, 522],
    "g": [490, 433],
    "h": [563, 391],
    "i": [617, 394],
    "j": [666, 395],
    "k": [724, 432],
    "l": [759, 503],
    "m": [743, 536],
    "n": [759, 557],
    "o": [756, 595],
    "p": [743, 648],
    "q": [662, 713],
    "r": [630, 713],
    "s": [606, 713],
    "t": [586, 644],
    "u": [505, 735],
    "w": [470, 716],
    "x": [418, 682],
    "y": [382, 626],
    "z": [354, 578],
    "aa": [340, 510],
    "ab": [355, 396],
    "ac": [360, 386],
    "ad": [395, 321],
    "ae": [459, 290],
    "af": [525, 273],
    "ag": [569, 278],
    "ah": [620, 287],
    "ai": [682, 283],
    "aj": [742, 293],
    "ak": [810, 322],
    "al": [853, 402],
    "am": [888, 444],
    "an": [888, 481],
    "ao": [890, 614],
    "ap": [826, 650],
    "aq": [790, 638],
    "ar": [879, 646],
    "as": [862, 720],
    "at": [847, 764],
    "au": [790, 794],
    "av": [725, 823],
    "aw": [636, 803],
    "ax": [603, 849],
    "ay": [525, 853],
    "az": [420, 826],
    "ba": [366, 783],
    "bb": [299, 735],
    "bc": [266, 638],
    "bd": [203, 589],
    "be": [198, 490],
    "bf": [220, 414],
    "bg": [225, 390],
    "bh": [244, 245],
    "bi": [285, 231],
    "bj": [384, 195],
    "bk": [496, 160],
    "bl": [589, 183],
    "bm": [659, 139],
    "bn": [750, 173],
    "bo": [768, 164],
    "bp": [857, 189],
    "bq": [996, 260],
    "br": [1037, 421],
    "bs": [973, 474],
    "bt": [1096, 500],
    "bu": [1095, 637],
    "bv": [1064, 765],
    "bw": [960, 778],
    "bx": [1063, 787],
    "by": [1002, 894],
    "bz": [903, 916],
    "ca": [786, 916],
    "cb": [752, 949],
    "cc": [600, 956],
    "cd": [523, 968],
    "ce": [345, 958],
    "cf": [294, 888],
    "cg": [245, 869],
    "ch": [151, 764],
    "ci": [123, 663],
    "cj": [65, 615],
    "ck": [13, 484],
    "cl": [30, 385],
    "cm": [117, 354],
    "cn": [43, 272],
    "co": [93, 181],
    "cp": [204, 162],
    "cq": [193, 84],
    "cr": [280, 46],
    "cs": [470, 44],
    "ct": [558, 55],
    "cu": [668, 109],
    "cv": [741, 133]
};
const cityShapes = [
    "a b c d e",
    "g h i a e f",
    "i j k l m c b a",
    "c m n o p q r s t d",
    "e d t s u w x y f",
    "ab ac g f y z aa",
    "ac ad ae af ag ah i h g",
    "ah ai aj ak al k j i",
    "k al am an ao ap aq o n m l",
    "o aq ap ao ar as at au av aw r q p",
    "r aw ax ay az w u s",
    "z y x w az ba bb bc",
    "bg ab aa z bc bd be bf",
    "bh bi bj ae ad ac ab bg",
    "bj bk bl ag af ae",
    "bl bm bn aj ai ah ag",
    "bn bo bp bq br bs an am al ak aj",
    "br bt bu bv bw as ar ao an bs",
    "as bw bv bx by bz ca au at",
    "au ca cb cc ax aw av",
    "ax cc cd ce cf ba az ay",
    "bd bc bb ba cf cg ch ci",
    "cl cm bf be bd ci cj ck",
    "co cp bi bh bg bf cm cl cn",
    "co cq cr cs ct cu cv bo bn bm bl bk bj bi cp"
];
const cityLabelCenters = [
    [584, 555],
    [548, 455],
    [680, 465],
    [670, 619],
    [498, 670],
    [411, 493],
    [500, 347],
    [731, 359],
    [820, 520],
    [747, 733],
    [545, 790],
    [367, 710],
    [284, 499],
    [322, 297],
    [500, 218],
    [660, 219],
    [900, 303],
    [985, 620],
    [897, 840],
    [693, 889],
    [459, 910],
    [235, 737],
    [120, 490],
    [146, 267],
    [391, 111]
];
const cityPolygons = cityShapes.map(x => x.split(' '));
// 도시 구역 인접 관계.
const cityAdj = Object.fromEntries(cityPolygons.map((p, i) => [
    i + 1,
    cityPolygons.flatMap((q, j) => i !== j && p.some((a, k) => {
        const b = p[(k + 1) % p.length];
        return q.some((c, l) => (a === c && b === q[(l + 1) % q.length]) || (b === c && a === q[(l + 1) % q.length]))
    }) ? [j + 1]: [])
]));

// 인접 관계에 따라 구역 간 이동 경로 결정.
function cityRoute(from, to, open) {
    if (from === to) return [from];
    const queue = [[from]], seen = new Set([from]);
    while (queue.length) {
        const p = queue.shift();
        for (const n of cityAdj[p.at(-1)] || []) {
            if (seen.has(n) || !open.includes(n)) continue;
            const next = [...p, n];
            if (n === to) return next;
            seen.add(n);
            queue.push(next)
        }
    }
    return []
}

function cityFrontier() {
    return [...new Set(s.unlocked.flatMap(n => cityAdj[n] || []))].filter(n => !s.unlocked.includes(n)).sort((a, b) => a - b)
}

function normalizeCity() {
    if (!Array.isArray(s.unlocked)) s.unlocked = [s.region];
    if (!s.unlocked.includes(s.region)) s.unlocked.push(s.region);
    if (s.destination != null) {
        const r = cityRoute(s.region, s.destination, s.unlocked);
        if (r.length < 2) {
            s.destination = null;
            s.travel = 0
        } else if (!Number.isFinite(s.travel) || s.travel < 1) s.travel = 2
    }
}

function cityStep() {
    normalizeCity();
    if (s.destination == null) return false;
    const route = cityRoute(s.region, s.destination, s.unlocked);
    if (route.length < 2) return false;
    if (-- s.travel > 0) return false;
    s.region = route[1];
    s.zones.area = 'backstreet';
    const arrived = s.region === s.destination;
    if (arrived) {
        s.destination = null;
        s.travel = 0
    } else s.travel = 2;
    s.story = [s.region + '구의 거리가 눈앞에 펼쳐진다.' + (arrived ? ' 목적지에 도착했다.': ' 다음 구역으로 향하는 길이 이어진다.')];
    s.phase = 'result';
    record('지역 도착');
    return true
}

let citySelected = null;

// 지도 화면 SVG/현재 위치·경로 표시.
function cityMapPage() {
    normalizeDistrict();
    el('h2', s.region + '구 · ' + districts[s.region].name);
    el('p', '현재 ' + locationName());
    const ns = 'http://www.w3.org/2000/svg';
    function node(tag, attrs, parent) {
        const x = document.createElementNS(ns, tag);
        for (const[k, v] of Object.entries(attrs)) x.setAttribute(k, v);
        parent.append(x);
        return x;
    }
    const svg = node('svg', {
        viewBox: '0 0 1110 985',
        class: 'city-map overview-map',
        role: 'img',
        'aria-label': '도시 지도, 현재 ' + s.region + '구'
    }, screen);
    cityPolygons.forEach((poly, i) => {
        const n = i + 1;
        node('polygon', {
            points: poly.map(k => cityVertices[k].join(',')).join(' '),
            class: 'city-district ' + (n === s.region ? 'here': 'locked')
        }, svg);
        const[x, y] = cityLabelCenters[i];
        node('text', {x, y, class: 'city-label'}, svg).textContent = String.fromCharCode(65 + i);
        node('text', {x, y: y + 23, class: 'city-number'}, svg).textContent = n + '구';
    });
    el('p', '금색: 현재 구역 · 다른 구역은 아직 이동할 수 없습니다.', screen, 'muted');
    zonePanel(screen);
}
