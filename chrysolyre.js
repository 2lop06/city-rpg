// ============================================================
// chrysolyre.js — 특수 무기 크뤼소뤼르
// 악보·조율·공명 공격·받아내기/전용 전투 UI.
// 제작용 안내: CREATOR_GUIDE.md 참고
// ============================================================

// Fixed scores: the terminal selects the score, never the wielder.
// 크뤼소뤼르 악보별 설정.
const chrysoScores = [
    {
        name: '서곡 — 절단',
        notes: ['cut', 'strike', 'wait', 'cut', 'strike'],
        type: '참격',
        power: 5.8
    },
    {
        name: '대위곡 — 상쇄',
        notes: ['guard', 'cut', 'parry', 'strike', 'guard'],
        type: '타격',
        power: 6.5
    },
    {
        name: '야상곡 — 교란',
        notes: ['evade', 'arm', 'wait', 'leg', 'strike'],
        type: '관통',
        power: 6.2
    }
];
// 악보의 음표 관련 데이터.
const chrysoNotes = {
    cut: ['동일한 부위를 네 차례 베어라', 4, '참격', 1.05, '파열'],
    strike: ['다섯 차례 공격하라', 5, '참격', 1.1],
    wait: ['공격하지 않고 상대의 공격을 두 차례 허용하라', 2],
    guard: ['공격하지 않고 세 차례 공격을 받아내라', 3],
    parry: ['상대의 공격과 두 차례 충돌하라', 2],
    evade: ['상대의 공격을 두 차례 흘려내라', 2],
    arm: ['상대의 무장을 세 차례 공격하라', 3, '타격', 1.1, '진동'],
    leg: ['상대의 다리를 세 차례 베어라', 3, '참격', 1.1, '출혈']
};
Object.assign(
    gear.chrysolyre,
    {
        type: '참격',
        description: '지령에 따라 금속 현을 조율하고 공명으로 무장의 성능을 증폭시키는 신탁단말기.',
        modeDescription: '고정 악보 · 다섯 소절 조율 · 완주 시 연쇄 공명',
        lore: `크뤼소뤼르의 현은 연주자의 손길을 필요로 하지 않는다.
지령이 현을 조율하고, 대행자의 행동이 음을 만들어낸다.
때로는 불필요한 상처를 입어야 하며, 때로는 적을 베어낼 수 있는 기회를 흘려보내야 한다. 대행자는 그 행동이 어떠한 결과를 불러올지 알지 못한다.
그러나 모든 음이 제자리를 찾아갔을 때, 비로소 하나의 곡이 완성된다.
연주자는 대행자가 아니다.
대행자 또한 악기의 일부일 뿐이다.`
    }
);
gear.caduceus.lore = '검을 쥐어야 할 때에는 검을, 창을 쥐어야 할 때에는 창을.\n그에게 허락된 무기의 형태는 무수히 많았으나, 그중 어느 하나도 자신의 의지로 선택한 것은 없었다.\n그럼에도 그는 불편함을 느끼지 않았다.\n무엇을 쥐어야 하는지 고민할 필요가 없었으므로.';
gear.thyrsus.lore = '광대에게는 정해진 대본이 없다.\n그는 무대 위에서 자신의 의지로 춤추고, 웃으며, 칼을 휘두른다.\n공연이 끝난 뒤, 광대는 비로소 대본의 마지막 장을 펼쳤다.\n그곳에는 자신이 행했던 모든 행동이 적혀 있었다.';

// 전투별 조율 상태.
function chrysoState(b) {
    return b.chryso ??= {
        score: Math.floor(Math.random() * chrysoScores.length),
        bar: 0,
        count: 0,
        clock: 0,
        cycles: 0
    };
}

function chrysoKey(b) {
    const c = chrysoState(b);
    return chrysoScores[c.score].notes[c.bar];
}

function chrysoAdvance(b) {
    const c = chrysoState(b);
    c.bar++;
    c.count = 0;
    c.clock = 0;
    blog(b, '크뤼소뤼르 · 제' + c.bar + '소절 조율 완료');
    if (c.bar === 5) c.finale = {clock: 0, hit: 0};
}

function chrysoCount(b) {
    const c = chrysoState(b);
    if (++ c.count >= chrysoNotes[chrysoKey(b)][1]) chrysoAdvance(b);
}

// 특수 받아내기 처리.
function chrysoDefend(b) {
    if (!b.weapons.includes('chrysolyre')) return null;
    const key = chrysoKey(b);
    if (!['guard', 'parry', 'evade', 'wait'].includes(key)) return null;
    if (b.p.stun > 0) return null;
    chrysoCount(b);
    if (key === 'wait') return null;
    if (key === 'evade') {
        thyrsusGesture(b, 'evade');
        fx(b, b.p, '회피', 'stagger');
        return 0;
    }
    if (key === 'parry') {
        fx(b, b.p, '상쇄', 'stagger');
        return .1;
    }
    fx(b, b.p, '방어', 'stagger');
    return .4;
}

function chrysoPulse(b) {
    if (view?.battle !== b) return;
    const node = el('i', null, view.q.effects, 'chryso-pulse');
    node.addEventListener('animationend',() => node.remove(), {once: true});
}

// 전투 시간에 맞춘 조율 진행.
function chrysoTick(b, dt) {
    if (!b.weapons.includes('chrysolyre')) return;
    const c = chrysoState(b), score = chrysoScores[c.score];
    if (b.p.stun > 0) {
        if (!c.interrupted && !c.finale) {
            c.interrupted = true;
            if (c.count > 0 || c.bar > 0) {
                c.bar = Math.max(0, c.bar - 1);
                c.count = 0;
                c.clock = 0;
                blog(b, '크뤼소뤼르 · 조율 붕괴');
            }
        }
        return;
    }
    c.interrupted = false;
    if (c.finale) {
        const f = c.finale;
        f.clock += dt;
        while (f.hit < 5 && f.clock >= .15 + f.hit * .23) {
            const i = f.hit++;
            if (i === 0) {
                blog(b, '완주 · ' + score.name);
                attack(b, b.p, b.q, 'chrysolyre', {type: score.type, mult: score.power * .18, skill:true});
            } else {
                const ctx={source:'skill',weapon:'chrysolyre',damageType:score.type};
                emitSkillEvent(b,b.p,'beforeAttack',ctx);
                if(b.p.hp&&b.q.hp&&attackConnects(b,b.p,b.q)){
                    emitSkillEvent(b,b.q,'targeted',ctx);
                    if(skillEvasion(b,b.q))skillAttemptEvents(b,b.p,b.q,ctx,false,0,false,false,true);
                    else if(b.p.hp&&b.q.hp){
                        emitSkillEvent(b,b.p,'beforeHit',ctx);
                        const shield=b.q.shield||0,d=hurt(b,b.q,gear.chrysolyre.atk*attackBonus(b)*directiveMultiplier(b,'chrysolyre')*score.power*[0,.12,.15,.20,.35][i]*resist(b,b.q,score.type),'skill');
                        chrysoPulse(b);
                        skillAttemptEvents(b,b.p,b.q,ctx,true,d,false,shield>(b.q.shield||0));
                    }
                }else skillAttemptEvents(b,b.p,b.q,ctx,false);
            }
            if (outcome(b)) return;
        }
        if (f.hit === 5) {
            c.cycles++;
            c.bar = 0;
            c.count = 0;
            c.clock = 0;
            delete c.finale;
            c.score = Math.floor(Math.random() * chrysoScores.length);
        }
        return;
    }
    const key = chrysoKey(b), note = chrysoNotes[key];
    c.clock += dt;
    if (['guard', 'parry', 'evade', 'wait'].includes(key)) {
        if (b.training && c.clock >= 1) {
            c.clock = 0;
            chrysoDefend(b);
        }
        return;
    }
    if (c.clock >= .72 / skillMod(b,b.p,'speed',b.mods.speed)) {
        c.clock = 0;
        const connected = attack(b, b.p, b.q, 'chrysolyre', {type: note[2], mult: note[3] * (1 + c.bar * .08), keywordRules:chrysoKeywordRules[key]||[], sourceKey:'chryso:'+key});
        if (outcome(b)) return;
        if (connected && key === 'arm') b.q.gauge = Math.max(0, b.q.gauge - .3);
        if (connected && key === 'leg') b.q.gauge = Math.max(0, b.q.gauge - .2);
        chrysoCount(b);
    }
}

// 전투 중 악보 UI.
function chrysoPanel(b, parent) {
    if (!b.weapons.includes('chrysolyre')) return null;
    const box = el('div', null, parent, 'oracle-combat chryso-score');
    const title = el('strong', '', box), strings = el('div', null, box, 'chryso-strings');
    const chips = Array.from({length: 5},() => el('i', null, strings));
    const notes = Array.from({length: 5},() => el('div', '', box, 'chryso-note'));
    return {title, chips, notes};
}

function updateChryso(b) {
    if (!view?.chryso) return;
    const c = chrysoState(b), score = chrysoScores[c.score], v = view.chryso;
    v.title.textContent = score.name + (c.finale ? ' · 완주': '');
    v.chips.forEach((x, i) => x.classList.toggle('tuned', i < c.bar));
    v.notes.forEach((x, i) => {
        const n = chrysoNotes[score.notes[i]];
        x.textContent = `${i+1}소절 · ${n[0]}` + (i < c.bar ? ' ✓': i === c.bar ? ` (${c.count}/${n[1]})`: '');
        x.classList.toggle('active', i === c.bar);
    });
}
