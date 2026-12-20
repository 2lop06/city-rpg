// ============================================================
// rng.js — 게임 시드와 저장 가능한 난수 상태
// 시각 효과 또는 미리보기의 무작위 값은 Math.random()을 사용한다.
// 실제 인카운트, 판정, 생성, 계약, 전투 등은 gameRandom()을 사용한다.
// ============================================================

const gameRngVersion = 1;
const seedMaxLength = 64;

// 입력값의 대소문자와 내부 공백을 보존한다. 앞뒤 공백만 제거한다.
function cleanGameSeed(value) {
    return String(value ?? '').trim().slice(0, seedMaxLength);
}

function randomGameSeed() {
    const bytes = new Uint32Array(2);
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
        crypto.getRandomValues(bytes);
    } else {
        bytes[0] = Math.floor(Math.random() * 4294967296);
        bytes[1] = Math.floor(Math.random() * 4294967296);
    }
    return [...bytes].map(n => n.toString(16).padStart(8, '0').toUpperCase()).join('-');
}

// FNV-1a 기반 해시, UTF-16 코드 단위로 동일한 입력에서 동일한 초기 상태 생성.
function hashGameSeed(seed) {
    let hash = 2166136261;
    for (let i = 0; i < seed.length; i++) {
        hash ^= seed.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
}

function newGameRng(seed, legacy = false) {
    seed = cleanGameSeed(seed) || randomGameSeed();
    return {version: gameRngVersion, seed, state: hashGameSeed(seed), legacy};
}

function validGameRng(rng) {
    return rng && rng.version === gameRngVersion && typeof rng.seed === 'string' &&
        rng.seed === cleanGameSeed(rng.seed) && !!rng.seed &&
        Number.isInteger(rng.state) && rng.state >= 0 && rng.state <= 0xFFFFFFFF;
}

function ensureGameRng(run = s) {
    if (!validGameRng(run.rng)) run.rng = newGameRng('', run.phase !== 'create');
    return run.rng;
}

// Mulberry32: 32비트 상태를 저장하고 다음 호출 시 그대로 이어간다.
function nextSeededRandom(rng) {
    let t = rng.state = (rng.state + 0x6D2B79F5) >>> 0;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
}

let unseededPreviewDepth = 0;
function unseededPreview(fn) {
    unseededPreviewDepth++;
    try { return fn(); }
    finally { unseededPreviewDepth--; }
}

function gameRandom() {
    if (unseededPreviewDepth || s.battle?.training) return Math.random();
    return nextSeededRandom(ensureGameRng());
}
