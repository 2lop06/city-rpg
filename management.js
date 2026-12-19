// ============================================================
// management.js — 사무소 등 소속 운영
// 직원 고용·관리·의뢰 위임·성과·승급, 운영 UI. 일반 콘텐츠 작성 시 건드릴 필요 없음.
// 제작용 안내: CREATOR_GUIDE.md 참고
// ============================================================

// Persistent office roster, queued contracts and dispatch.

// 소속 운영 상태의 저장/조회.
function management() {
    const m = s.life.management ??= {key: null, boss: false, staff: [], jobs: [], results: [], serial: 0};
    m.candidates ??= [];
    m.staff.forEach(p => {
        managementTraits(p);
        p.merit ??= 0;
    });
    return m;
}

function managementKey() {
    return fixerActive() && !associationActive() ? (currentOffice()?.id || 'independent'): null;
}

function managementSync() {
    const m = management(), key = managementKey();
    if (!key) return;
    if (m.key !== key) {
        m.key = key;
        m.boss = key === 'independent';
        m.staff = [];
        m.jobs = [];
        m.candidates = [];
        m.customName = null;
        m.initialRecruitDone = false;
        m.initialPicks = [];
        m.nameDraft = null;
        m.hiredQuarter = false;
        m.candidateQuarter = -1;
    }
    const o = currentOffice();
    if (o && !m.boss && s.grade < o.grade) {
        m.boss = true;
        for (let i = 0; i < 3; i++) m.staff.push(managementHire(Math.min(9, o.grade + i)));
        journalAdd(o.name + ' 사장 취임');
        record(o.name + ' 사장 취임');
    }
}

const managementFields = fixerTypes.map(t => t[0]);
const managementSpecialties = fixerPublicTypes;

function managementTraits(p, focus) {
    if (!Number.isInteger(p.focus)) p.focus = Number.isInteger(focus) ? focus: managementSpecialties[Math.floor(Math.random() * managementSpecialties.length)];
    if (!Number.isInteger(p.weak) || p.weak === p.focus) {
        const pool = managementSpecialties.filter(i => i !== p.focus);
        p.weak = pool[Math.floor(Math.random() * pool.length)];
    }
    return p;
}

// 직원 고용 처리.
function managementHire(grade, focus, extra = []) {
    const m = management();
    const gender = Math.random() < .5 ? 'male': 'female';
    const used = [s.life.name, ...[...m.staff, ...m.candidates, ...(m.initialPicks || []), ...extra].map(p => p.name)];
    return managementTraits({
        id: 'staff' + (++ m.serial),
        name: randomCitizenName(gender, used),
        gender,
        grade,
        merit: 0
    }, focus);
}

// 채용 후보자 목록.
function managementCandidates(grade, focus) {
    const result = [];
    for (let i = 0; i < 3; i++) result.push(managementHire(grade, focus, result));
    return result;
}

function managementBoss() {
    const m = management();
    return fixerActive() && !associationActive() && m.boss && m.key === managementKey() && (m.key !== 'independent' || m.initialRecruitDone || m.staff.length > 0 || m.jobs.length > 0);
}

function managementRecruitable() {
    return fixerActive() && !associationActive() && managementKey() === 'independent' && !managementBoss();
}

function managementBusy(id) {
    return management().jobs.some(j => !j.completed && j.team?.includes(id));
}

function managementFactor(p, j) {
    return p.focus === j.type ? 1.5: p.weak === j.type ? .65: 1;
}

function managementChance(j, team) {
    const m = management();
    const power = [...new Set(team)].reduce(
        (sum, id) => {
            const p = id === 'self' ? {grade: s.grade}: m.staff.find(x => x.id === id);
            return sum + (p ? Math.pow(1.5, 9 - p.grade) * managementFactor(p, j): 0);
        },
        0
    );
    return power ? Math.round(clamp(100 * power / (power + Math.pow(1.5, j.d * 1.7)), 5, 98)): 0;
}

function managementFinish(j, ok) {
    const m = management(), f = fixerState();
    const gain = j.completed?.gain ?? (ok && j.team.includes('self') ? fixerGain(j.d): 0);
    if (ok) {
        s.money += j.money;
        f.merit += gain;
    }
    const msg = `${j.place} · ${fixerTypes[j.type][1]} ${ok?'성공 · '+j.money.toLocaleString()+'안 · 실적 +'+gain:'실패'}`;
    m.results.unshift(msg);
    m.results = m.results.slice(0, 30);
    record(msg);
    f.history.push({...j, ok, gain, date: lifeDate()});
    const b = f.board.find(x => x.id === j.id);
    if (b) b.status = ok ? 'done': 'failed';
    m.jobs = m.jobs.filter(x => x.id !== j.id);
}

function managementPromote(p) {
    while (p.grade > s.grade && p.grade > 1 && p.merit >= fixerCosts[9 - p.grade]) {
        p.merit -= fixerCosts[9 - p.grade];
        p.grade--;
        record(p.name + ' · ' + p.grade + '급 승급');
    }
}

function managementComplete(j, ok) {
    if (j.completed) return;
    if (ok) for (const p of management().staff.filter(p => j.team.includes(p.id))) {
        p.merit += fixerMerit[9 - p.grade][j.d];
        managementPromote(p);
    }
    j.completed = {ok, gain: ok && j.team.includes('self') ? fixerGain(j.d): 0};
}

function managementPending() {
    return management().jobs.filter(j => j.completed).length;
}

// 시간 진행에 따른 직원·위임 의뢰 상태 갱신.
function managementTick() {
    if (!managementBoss()) return;
    for (const p of management().staff) managementPromote(p);
    for (const j of management().jobs) {
        if (j.completed || !j.team?.length) continue;
        if (j.team.includes('self')) {
            if (!fixerState().active) fixerState().active = {...j, managed: true, stage: 0, due: s.day};
            continue;
        }
        if (j.due <= s.day) managementComplete(j, Math.random() * 100 < j.chance);
    }
}

// 소속 운영 화면.
function managementWindow(trigger) {
    if ((!managementBoss() && !managementRecruitable()) || document.querySelector('.management-book')) return;
    const dialog = el('dialog', null, document.body, 'zone-confirm management-book');
    dialog.setAttribute('aria-label', '사무소 운영');
    dialog.addEventListener('close',() => {
        dialog.remove();
        if (trigger?.isConnected) trigger.focus();
        render();
    });
    const m = management(), selected = {};
    let tab = managementRecruitable() ? 'hire': 'jobs', focus = -1;
    const expanded = new Set();
    const allowed = () => (managementBoss() || managementRecruitable()) && safe() && !s.battle && !s.ending && !s.life.reportQueue.length;
    const busy = p => managementBusy(p.id) || (p.id === 'self' && !!fixerState().active);
    const roster = () => [{id: 'self', name: s.life.name, grade: s.grade}, ...m.staff];
    function button(t, fn, p, disabled = false, cls = '') {
        const b = el('button', t, p, cls);
        b.disabled = disabled;
        b.onclick = fn;
        return b;
    }
    function nameFields(parent, draft) {
        el('label', '이름을 정해주세요.', parent);
        const row = el('div', null, parent, 'mg-row');
        const input = el('input', null, row);
        input.maxLength = 30;
        input.placeholder = '이름';
        input.value = draft.base;
        const suffix = el('select', null, row);
        for (const[v, t] of [['사무소', '사무소'], ['단', '단'], ['', '없음']]) {
            const o = el('option', t, suffix);
            o.value = v;
        }
        suffix.value = draft.suffix;
        input.oninput = () => {
            draft.base = input.value;
            save();
        };
        suffix.onchange = () => {
            draft.suffix = suffix.value;
            save();
        };
        return () => input.value.trim() ? input.value.trim() + (suffix.value === '사무소' ? ' 사무소': suffix.value): '';
    }
    function traits(p, parent) {
        const r = el('div', null, parent, 'mg-traits');
        if (p.id === 'self') el('span', '사장 · 기본 전력', r);
        else {
            el('span', '특화 · ' + managementFields[p.focus], r, 'mg-good');
            el('span', '취약 · ' + managementFields[p.weak], r, 'mg-bad');
        }
    }
    function refresh() {
        const scroll = dialog.scrollTop;
        dialog.replaceChildren();
        const header = el('header', null, dialog, 'mg-header');
        const h = el('div', null, header);
        el('small', 'OFFICE MANAGEMENT', h, 'mg-kicker');
        el('h2', managementName(), h);
        el('small', '사무소 운영 · ' + lifeDate(), h);
        button('닫기 ×',() => dialog.close(), header);
        const metrics = el('div', null, dialog, 'mg-metrics');
        metrics.hidden = managementRecruitable();
        for (const[label, value] of [
            ['소속 해결사', roster().length + '명'],
            ['대기 의뢰', m.jobs.filter(j => !j.team?.length).length + '건'],
            ['수행 중', m.jobs.filter(j => j.team?.length && !j.completed).length + '건'],
            ['완료 대기', managementPending() + '건']
        ]) {
            const c = el('div', null, metrics);
            el('small', label, c);
            el('strong', value, c);
        }
        const nav = el('nav', null, dialog, 'mg-tabs');
        for (const[id, label] of [['jobs', '의뢰 배정'], ['staff', '소속 해결사'], ['hire', '해결사 모집'], ['results', '수행 기록']]) {
            if (managementRecruitable() && id !== 'hire') continue;
            const b = button(label,() => {
                tab = id;
                refresh();
            }, nav, false, tab === id ? 'mg-active': '');
            b.setAttribute('aria-pressed', String(tab === id));
        }
        const body = el('div', null, dialog, 'mg-body');
        if (tab === 'staff') {
            for (const p of roster()) {
                const c = el('article', null, body, 'mg-card');
                const row = el('div', null, c, 'mg-row');
                el('strong', p.name + (p.id === 'self' ? ' · 사장': ''), row);
                el('span', p.grade + '급 · ' + (busy(p) ? '수행 중': '대기'), row, 'mg-grade');
                traits(p, c);
                if (p.id !== 'self') {
                    el('small', '개인 실적 ' + p.merit + (p.grade <= s.grade ? ' · 승급 한계': ' / ' + fixerCosts[9 - p.grade]), c);
                    button(
                        '퇴출',
                        () => {
                            if (!allowed() || busy(p) || !confirm(p.name + ' 해결사를 퇴출하시겠습니까?')) return;
                            m.staff = m.staff.filter(x => x.id !== p.id);
                            save();
                            refresh();
                        },
                        c,
                        !allowed() || busy(p)
                    );
                }
            }
            const settings = el('article', null, body, 'mg-card');
            el('h3', '사무소 관리', settings);
            const oldName = managementName();
            const ending = oldName.endsWith(' 사무소') ? '사무소': oldName.endsWith('단') ? '단': '';
            const getName = nameFields(settings, {
                base: ending === '사무소' ? oldName.slice(0, -4): ending === '단' ? oldName.slice(0, -1): oldName,
                suffix: ending
            });
            button('이름 변경',() => {
                if (!allowed() || !getName()) return;
                m.customName = getName();
                save();
                refresh();
            }, settings, !allowed());
            el('p', '위임시 사무소를 탈퇴하며 개인 사무소를 열게 됩니다.', settings);
            for (const p of m.staff) button(
                p.name + '에게 위임',
                () => {
                    if (!allowed() || m.jobs.length || fixerState().active || !confirm('위임시 사무소를 탈퇴하며 개인 사무소를 열게 됩니다.')) return;
                    managementDelegate(p);
                    dialog.close();
                    save();
                    render();
                },
                settings,
                !allowed() || !!m.jobs.length || !!fixerState().active
            );
        }
        if (tab === 'hire') {
            const initial = managementRecruitable(), grade = Math.min(9, s.grade + 1), fee = 3000 + (9 - grade) * 2000;
            m.initialPicks ??= [];
            const picks = m.initialPicks;
            if (m.candidateQuarter !== s.life.quarter) {
                m.candidates = [];
                m.candidateQuarter = s.life.quarter;
                m.hiredQuarter = false;
            }
            if (initial) {
                m.nameDraft ??= {base: '', suffix: '사무소'};
                const getName = nameFields(body, m.nameDraft);
                el('h3', '초기 직원 선택 ' + picks.length + ' / 3', body);
                for (const p of picks) {
                    const c = el('article', null, body, 'mg-card');
                    el('strong', p.name + ' · ' + p.grade + '급', c);
                    traits(p, c);
                }
                const total = picks.reduce((a, p) => a + 3000 + (9 - p.grade) * 2000, 0);
                if (picks.length === 3) {
                    button(
                        '사무소 개설 · ' + total.toLocaleString() + '안',
                        () => {
                            if (!allowed() || !getName() || s.money < total || fixerState().active) {
                                alert('이름, 자금 및 진행 중인 의뢰를 확인하세요.');
                                return;
                            }
                            m.customName = getName();
                            s.money -= total;
                            m.staff.push(...picks);
                            m.initialPicks = [];
                            m.nameDraft = null;
                            m.candidates = [];
                            m.initialRecruitDone = true;
                            m.hiredQuarter = true;
                            journalAdd(m.customName + ' 개설');
                            tab = 'jobs';
                            save();
                            refresh();
                        },
                        body,
                        !allowed() || s.money < total,
                        'mg-primary'
                    );
                }
            }
            if ((!initial || picks.length < 3) && !m.candidates.length && (!m.hiredQuarter || initial)) {
                const r = el('div', null, body, 'mg-row');
                const sel = el('select', null, r);
                for (const[v, t] of [[-1, '전체 분야'], ...managementSpecialties.map(i => [i, managementFields[i] + ' 특화'])]) {
                    const o = el('option', t, sel);
                    o.value = v;
                }
                sel.value = focus;
                sel.onchange = () => focus = Number(sel.value);
                button(
                    '지원자 모집',
                    () => {
                        if (!allowed()) return;
                        m.candidates = managementCandidates(grade, focus < 0 ? undefined: focus);
                        save();
                        refresh();
                    },
                    r,
                    !allowed() || m.staff.length >= 12
                );
            }
            if (!initial && m.hiredQuarter) el('p', '이번 분기 모집을 완료했습니다.', body);
            for (const p of m.candidates) {
                const c = el('article', null, body, 'mg-card');
                const r = el('div', null, c, 'mg-row');
                el('strong', p.name, r);
                el('span', p.grade + '급', r, 'mg-grade');
                traits(p, c);
                const cost = 3000 + (9 - p.grade) * 2000;
                button(
                    (initial ? '선택 · ': '영입 · ') + cost.toLocaleString() + '안',
                    () => {
                        if (!allowed() || !m.candidates.includes(p)) return;
                        if (initial) {
                            if (picks.length >= 3) return;
                            picks.push(p);
                        } else {
                            if (s.money < cost || m.staff.length >= 12) return;
                            s.money -= cost;
                            m.staff.push(p);
                            m.initialRecruitDone = true;
                            m.hiredQuarter = true;
                        }
                        m.candidates = [];
                        save();
                        refresh();
                    },
                    c,
                    !allowed() || (!initial && (s.money < cost || m.staff.length >= 12)),
                    'mg-primary'
                );
            }
            el('small', '보유 자금 ' + s.money.toLocaleString() + '안 · 직원 ' + m.staff.length + '/12', body);
        }
        if (tab === 'jobs') {
            if (!m.jobs.length) el('p', '의뢰 게시판에서 의뢰를 수락하면 이곳에 표시됩니다.', body, 'mg-empty');
            for (const j of m.jobs) {
                const c = el('article', null, body, 'mg-card');
                el('small', fixerDanger[j.d] + ' / ' + managementFields[j.type], c, 'mg-kicker');
                el('h3', j.place + ' · ' + fixerTypes[j.type][1], c);
                el('small', '보수 ' + j.money.toLocaleString() + '안', c);
                const toggle = button(
                    (expanded.has(j.id) ? '접기 ▲': '펼치기 ▼') + (j.completed ? ' · 결과 확인': j.team?.length ? ' · 수행 중': ' · 배정 대기'),
                    () => {
                        if (expanded.has(j.id)) expanded.delete (j.id);
                        else expanded.add(j.id);
                        refresh();
                    },
                    c,
                    false,
                    'mg-toggle'
                );
                toggle.setAttribute('aria-expanded', String(expanded.has(j.id)));
                if (!expanded.has(j.id)) continue;
                if (j.completed) {
                    el('p', j.completed.ok ? '의뢰 성공 · 보수 수령 대기': '의뢰 실패 · 결과 확인 대기', c, j.completed.ok ? 'mg-good': 'mg-bad');
                    button(
                        '의뢰 완료',
                        () => {
                            if (!allowed() || !m.jobs.includes(j)) return;
                            managementFinish(j, j.completed.ok);
                            save();
                            refresh();
                        },
                        c,
                        !allowed(),
                        'mg-primary'
                    );
                    continue;
                }
                if (j.team?.length) {
                    el(
                        'p',
                        '수행 중 · ' + j.team.map(id => roster().find(p => p.id === id)?.name || id).join(', ') + (j.team.includes('self') ? ' · 직접 수행': ' · 성공률 ' + j.chance + '%'),
                        c
                    );
                    continue;
                }
                const team = (selected[j.id] || []).filter(id => roster().some(p => p.id === id && !busy(p)));
                selected[j.id] = team;
                const list = el('div', null, c, 'mg-team');
                for (const p of roster()) {
                    const label = el('label', null, list, 'mg-person');
                    const input = el('input', null, label);
                    input.type = 'checkbox';
                    input.checked = team.includes(p.id);
                    input.disabled = !allowed() || busy(p);
                    const info = el('div', null, label);
                    el('strong', p.name + ' · ' + p.grade + '급', info);
                    const factor = managementFactor(p, j);
                    el('small', busy(p) ? '수행 중': factor > 1 ? '특화 ×1.50': factor < 1 ? '취약 ×0.65': '기본 전력', info, factor > 1 ? 'mg-good': factor < 1 ? 'mg-bad': '');
                    input.onchange = () => {
                        selected[j.id] = input.checked ? [...team, p.id]: team.filter(x => x !== p.id);
                        refresh();
                    };
                }
                if (j.type === FIXER_RUIN) el('small', '유적 의뢰는 사장이 직접 참여해야 합니다.', c);
                const chance = managementChance(j, team);
                const r = el('div', null, c, 'mg-row');
                el('small', team.length + '명 선택', r);
                el('strong', team.includes('self') ? '직접 수행': '성공률 ' + chance + '%', r);
                const bar = el('div', null, c, 'mg-bar');
                el('div', null, bar).style.width = chance + '%';
                const actions = el('div', null, c, 'mg-row');
                button(
                    '인원 투입',
                    () => {
                        if (!allowed() || !team.length || (j.type === FIXER_RUIN && !team.includes('self')) || team.some(id => busy({id}))) return;
                        j.team = [...team];
                        j.chance = managementChance(j, team);
                        j.due = s.day + 2 + j.d;
                        if (team.includes('self')) fixerState().active = {...j, managed: true, stage: 0, due: s.day + 1};
                        save();
                        refresh();
                    },
                    actions,
                    !allowed() || !team.length || (j.type === FIXER_RUIN && !team.includes('self')),
                    'mg-primary'
                );
                button(
                    '의뢰 포기',
                    () => {
                        if (!allowed()) return;
                        const item = fixerState().board.find(x => x.id === j.id);
                        if (item) item.status = 'failed';
                        m.jobs = m.jobs.filter(x => x.id !== j.id);
                        save();
                        refresh();
                    },
                    actions,
                    !allowed()
                );
            }
        }
        if (tab === 'results') {
            if (!m.results.length) el('p', '아직 수행 기록이 없습니다.', body, 'mg-empty');
            for (const r of m.results) el('p', r, body, 'mg-card');
        }
        dialog.scrollTop = scroll;
    }
    refresh();
    save();
    dialog.showModal();
}

function managementName() {
    return management().customName || currentOffice()?.name || '1인 사무소';
}

// 직원에게 의뢰를 위임하는 흐름.
function managementDelegate(p) {
    const m = management();
    if (!m.staff.includes(p) || m.jobs.length || fixerState().active) return;
    const old = managementName();
    if (s.life.social.member === 'office') leaveAffiliation();
    journalAdd(old + ' 사장직을 ' + p.name + '에게 위임');
    s.life.management = {
        key: 'independent',
        boss: true,
        staff: [],
        jobs: [],
        results: [],
        serial: m.serial,
        candidates: [],
        initialRecruitDone: false
    };
    syncOccupation();
}
