// ============================================================
// battle.js — 실시간 전투 엔진
// 공속(rates), 전투 자원·타격·내성·상태이상·스킬 진행·결과 처리, 전투 화면.
// 제작용 안내: CREATOR_GUIDE.md 참고
// ============================================================

// 일반 HP/SP 손실의 절반을 전투 시작 자원 비율에 반영.
function battleStartValue(max, real) {
    return Math.round(max * (1 - (1 - clamp(real, 0, dailyResourceMax) / dailyResourceMax) / 2));
}

gear.unarmed = {name: '맨손', atk: 2, type: '타격'};
const selfKeywords = ['호흡', '충전'];
// 무기 ID별 초당 공격 횟수. 새 상점 무기의 marketWeaponRates를 이 선언에서 복사한다.
const rates = {
    ...marketWeaponRates,
    ...ruinWeaponRates,
    chrysolyre: 1.39,
    thyrsus: 1.2,
    syncBlade: 1.05,
    neuralKnife: 1.8,
    impactCannon: .45,
    powerBlade: .9,
    bioBlade: 1.2,
    knife: 1.6,
    blade: 1,
    hammer: .6,
    fire: 1.1,
    shock: 1.2,
    rapier: 1.8,
    mind: .9
};
Object.assign(gear.hammer, {atk: 22});
Object.assign(gear.rapier, {atk: 10});
Object.assign(gear.mind, {atk: 12});

// 전투 참가자의 HP/SP/키워드/게이지 객체를 만든다.
function unit(hp, sp) {
    return {hp, max: hp, sp, k: {}, gauge: 0, stun: 0, attacks: 0}
}

// 적 ID로 새 전투 시작. 장비·최종 밸런스·전투 능력치와 전용 스킬 초기화.
function newBattle(c) {
    syncBalance();
    const e = enemies[c.battle];
    const b = {
        version: 9,
        id: c.battle,
        choice: c,
        ruinBattle: !!c.ruinBattle || ruinActive(),
        p: unit(battleStartValue(statEffects().hp, s.hp), battleStartValue(statEffects().sp, s.sp)),
        q: unit(e.hp, 100),
        speed: 1,
        paused: false,
        logs: [],
        done: null,
        time: 0,
        burnClock: 0
    };
    b.stats = totalStats();
    b.attributes = statEffects();
    b.p.max = b.attributes.hp;
    b.p.spMax = b.attributes.sp;
    b.q.spMax = 100;
    initSkills(b);
    b.mods.speed *= b.attributes.speed;
    b.weapons = weaponIds();
    if (!b.weapons.length) b.weapons = ["unarmed"];
    b.weaponGauges = b.weapons.map(() => 0);
    b.defense = defense();
    b.ringArt = ringCombat();
    b.chainCounter = chainGuard() ? chainProfile().counter: 0;
    if (b.weapons.includes("caduceus")) caduceusState(b);
    if (b.weapons.includes("thyrsus")) thyrsusState(b);
    if (b.weapons.includes("chrysolyre")) chrysoState(b);
    initSkillRuntime(b);
    zweiAttachBattle(b,c);
    shiAttachBattle(b,c);
    cinqAttachBattle(b,c);
    liuAttachEmotion(b);
    liuAttachBattle(b,c);
    return b
}

let frame = 0, last = 0, lastSave = 0, view = null;

function blog(b, t) {
    b.logs.push(t);
    if (b.logs.length > 80) b.logs.shift();
    if (view?.battle === b) {
        const l = el('div', t, view.log);
        while (view.log.children.length > 60) view.log.firstChild.remove();
        view.log.scrollTop = view.log.scrollHeight
    }
}

// 피해 유형 또는 상태이상의 대상 내성 배율(기본 1).
function resist(b, u, k) {
    return (u === b.q||b.liuGroup?.enemies.includes(u)) ? (enemies[b.id].res?.[k] ?? 1):u===b.p?(b.mods?.res?.[k] ?? 1):1
}

function fx(b,u,n,kind){
    if(view?.battle!==b)return;
    if(b.liuGroup){liuGroupFlash(b,u);if(u!==b.p&&u.id!==b.liuGroup.focus)return;}
    const side=u===b.p?view.p:view.q;
    const message=typeof n==='string',miss=message&&/빗나감|회피/.test(n);
    releaseVisualBudget(side.effects,'.damage-float,.impact',20);
    const node=el('span',String(n),side.effects,'damage-float '+kind+(miss?' release-miss':''));
    node.style.setProperty('--drift',`${Math.random()*24-12}px`);
    node.addEventListener('animationend',()=>node.remove(),{once:true});setTimeout(()=>node.remove(),1400);
    // Recoveries, status labels and evades must not flash as if they suffered damage.
    if(message){
        if(miss){side.actor.classList.remove('release-evade');void side.actor.offsetWidth;side.actor.classList.add('release-evade');}
        return;
    }
    if(!(n>0))return;
    side.actor.classList.remove('hit-flash');void side.actor.offsetWidth;side.actor.classList.add('hit-flash');
    const spark=el('i',null,side.effects,'impact '+kind);
    spark.addEventListener('animationend',()=>spark.remove(),{once:true});setTimeout(()=>spark.remove(),1000);
}

// Visual-only choreography. Never changes combat clocks or damage.
const motionAnimations = new WeakMap();

function motion(node, frames, options, priority=1) {
    if(!node?.animate)return;
    const prev=motionAnimations.get(node);
    if(prev?.animation?.playState==='running'&&prev.priority>priority)return prev.animation;
    prev?.animation?.cancel();
    const animation=node.animate(frames,options);
    motionAnimations.set(node,{animation,priority});
    return animation;
}

function combatImpact(arena, attacker, target, type, critical = false, speed = 1, burst = false, meta={}) {
    if (!arena || !attacker || !target || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ar = attacker.getBoundingClientRect(), tr = target.getBoundingClientRect(), rr = arena.getBoundingClientRect();
    const dir = ar.left < tr.left ? 1: -1, distance = Math.abs((tr.left + tr.width / 2) - (ar.left + ar.width / 2));
    const ranged=!!meta.ranged||rangedWeaponIds.has(meta.weapon), reach = Math.max(0, distance - Math.min(ar.width,tr.width)*.45), push = Math.min(28, rr.width * .065) * (critical ? 1.4: 1), duration = (burst ? 205: 440) / Math.sqrt(speed);
    const x = dir * reach, y = dir * push;
    const dragging=!!attacker.querySelector('.player-drag-pose');
    if(!meta.skill){
        let frames;
        if(ranged)frames=[{translate:'0px 0px'},{translate:(-dir*8)+'px -2px',offset:.16},{translate:'0px 0px'}];
        else if(dragging)frames=[{translate:'0px 0px',rotate:'0deg'},{translate:`${-dir*5}px 2px`,rotate:`${-dir*7}deg`,offset:.18},{translate:`${x*.84}px -3px`,rotate:`${dir*7}deg`,offset:.44},{translate:`${x*.68}px 0px`,offset:.61},{translate:'0px 0px',rotate:'0deg'}];
        else if(type==='관통')frames=[{translate:'0px 0px'},{translate:`${x}px -3px`,offset:.24},{translate:`${x*.9}px -3px`,offset:.4},{translate:'0px 0px'}];
        else if(type==='참격')frames=[{translate:'0px 0px',rotate:'0deg'},{translate:`${-dir*5}px 0px`,rotate:`${-dir*9}deg`,offset:.12},{translate:`${x}px -4px`,rotate:`${dir*8}deg`,offset:.31},{translate:`${x*.55}px 0px`,rotate:`${dir*2}deg`,offset:.55},{translate:'0px 0px',rotate:'0deg'}];
        else frames=[{translate:'0px 0px',scale:'1'},{translate:`${x*.2}px -6px`,scale:'1.035',offset:.2},{translate:`${x*.87}px 0px`,offset:.4},{translate:'0px 0px',scale:'1'}];
        motion(attacker,frames,{duration:duration*(dragging?1.1:.95),easing:'ease-out'});
    }
    if(ranged){
        // Tracer and muzzle flash remain in arena coordinates, not at the target's body.
        const line=el('div',null,arena,'release-shot-trail');
        const sw=attacker.querySelector?.('[data-weapon="'+meta.weapon+'"],[data-enemy-weapon="gun"]');
        const sr=sw?.getBoundingClientRect?.()||ar;
        const ax=dir===1?sr.right:sr.left,ay=sr.top+sr.height*.35;
        const tx=tr.left+tr.width/2,ty=tr.top+tr.height*.47;
        const length=Math.hypot(tx-ax,ty-ay),angle=Math.atan2(ty-ay,tx-ax)*180/Math.PI;
        if(Number.isFinite(length)&&length>0){
            line.style.left=(ax-rr.left)+'px';line.style.top=(ay-rr.top)+'px';line.style.width=length+'px';line.style.rotate=angle+'deg';
        }else line.remove();
        setTimeout(()=>line.remove(),260);
    }
    motion(
        target,
        [
            {translate: '0px 0px', offset: 0},
            {translate: '0px 0px', offset: .18},
            {translate: `${y}px -5px`, offset: .30},
            {translate: `${y}px -5px`, offset: .40},
            {translate: '0px 0px', offset: 1}
        ],
        {duration, easing: 'ease-out'}
    );
    const kind = ranged?'stab':type === '참격' ? 'cut': type === '관통' ? 'stab': 'smash';
    releaseVisualBudget(arena,'.cinematic-hit',12);
    const hit = el('div', null, arena, 'cinematic-hit distinct-hit ' + kind + (critical ? ' heavy': ''));
    hit.style.left = `${tr.left+tr.width*.5-rr.left}px`;
    hit.style.top = `${tr.top+tr.height*.48-rr.top}px`;
    hit.style.setProperty('--direction', dir);
    hit.style.setProperty('--delay', `${meta.skill||ranged?0:duration*.18}ms`);
    hit.style.setProperty('--fx-time', `${(burst?240:420)/Math.sqrt(speed)}ms`);
    const shapes = {
        cut: '<path class="edge" d="M18 106 Q38 25 145 17 Q73 45 36 119Z"/><path class="core" d="M18 106 Q49 35 145 17"/><path class="trail" d="M10 96 Q45 15 132 12"/>',
        stab: '<path class="edge" d="M0 70 L116 60 L154 70 L116 80Z"/><path class="core" d="M5 70H154"/><path class="trail" d="M15 57L112 65 M15 83L112 75"/>',
        smash: '<path class="edge" d="M80 30L91 54L117 43L108 65L143 70L108 81L119 105L91 91L80 120L69 91L41 105L52 81L17 70L52 65L43 43L69 54Z"/><circle class="ring" cx="80" cy="70" r="40"/><circle class="ring outer" cx="80" cy="70" r="57"/><path class="core" d="M80 49V91M59 70H101"/>'
    };
    hit.innerHTML = `<svg viewBox="0 0 160 140" aria-hidden="true">${shapes[kind]}</svg>`;
    for (let i = 0; i < (kind === 'smash' ? 12: kind === 'stab' ? 4: 5); i++) {
        const spark = el('i', null, hit, 'cinematic-spark');
        spark.style.setProperty('--angle', `${kind==='stab'?(dir===1?0:180)+(i-1.5)*13:kind==='cut'?(-65+i*18)*dir:i*30}deg`);
        spark.style.setProperty('--length', `${kind==='stab'?38:18+Math.random()*24}px`);
    }
    setTimeout(() => hit.remove(), duration + 650);
    const shake = meta.skill?1:kind === 'smash' ? 4: kind === 'stab' ? 1.5: 2;
    motion(
        arena,
        [
            {transform: 'translateX(0)'},
            {transform: `translateX(${dir*shake*(critical?1.4:1)}px)`},
            {transform: `translateX(${-dir*shake*.6}px)`},
            {transform: 'translateX(0)'}
        ],
        {duration: 150 / Math.sqrt(speed), delay: duration * .18}
    );
}

function battleImpact(b, u, v, type, critical = false, burst = false, meta={}) {
    if (view?.battle !== b) return;
    if(b.liuGroup){liuGroupStrikeFlash(b,u);if((u!==b.p&&u.id!==b.liuGroup.focus)||(v!==b.p&&v.id!==b.liuGroup.focus))return;}
    combatImpact(view.p.actor.closest('.arena'),(u === b.p ? view.p: view.q).actor,(v === b.p ? view.p: view.q).actor, type, critical, b.speed, burst,{...meta,ranged:u===b.q?enemyUsesRanged(b.id,b.liuGroup?b.liuGroup.enemies.indexOf(u):0):rangedWeaponIds.has(meta.weapon)});
}

function previewBattleImpact() {
    const d = document.createElement('dialog');
    d.className = 'zone-confirm';
    document.body.append(d);
    el('h3', '전투 타격 연출 미리보기', d);
    const arena = el('div', null, d, 'arena realtime-arena');
    const p = fighter(arena, false), q = fighter(arena, true);
    for (const type of ['참격', '관통', '타격']) for (const reverse of [false, true]) {
        const button = el('button',(reverse ? '적': '아군') + ' · ' + type, d);
        button.onclick = () => combatImpact(arena, reverse ? q.actor: p.actor, reverse ? p.actor: q.actor, type, false);
    }
    const close = el('button', '닫기', d);
    close.onclick = () => d.close();
    d.addEventListener('close',() => d.remove(), {once: true});
    d.showModal();
}

// 보호막·피해 감소 등을 적용한 실제 전투 피해.
function hurt(b, u, n, kind = 'physical') {
    if(b.done&&b.cinqMode==='nonlethal')return 0;
    let d = Math.max(0, Math.round(n * skillMod(b,u,'damageTaken',u === b.p ? (b.mods?.damageTaken ?? 1): enemyDamageFactor(b))));
    const absorbed = Math.min(u.shield || 0, d);
    u.shield = (u.shield || 0) - absorbed;
    d -= absorbed;
    if (b.training && u === b.q) {
        b.damageTotal = (b.damageTotal || 0) + d;
        (b.damageWindow ??= []).push([b.time, d]);
    } else {
        if(b.cinqMode==='nonlethal')d=Math.min(d,Math.max(0,u.hp-cinqHalf(b,u)));
        u.hp = Math.max(0, u.hp - d);
        cinqJudge(b,u);
    }
    if (u === b.p && b.thyrsus?.version === 2) {
        b.thyrsus.received += d;
        if (b.thyrsus.expose && d) {
            b.thyrsus.expose = false;
            b.thyrsus.received += d;
        }
    }
    if (d) {fx(b, u, '−' + d, kind);if(u===b.p)liuEmotionGain(b,7);}
    return d
}

// 출혈/화상/진동 등 키워드를 부여한다.
function applyKw(b, u, k, power = 0, count = 0) {
    if (!keywordNames.includes(k) || !u.hp) return false;
    power = Math.max(0, Math.floor(Number(power)||0));
    count = Math.max(0, Math.floor(Number(count)||0));
    if (k === '충전') {
        if (!power) return false;
        const old=u.k[k]?.power||0;u.k[k] = {power: Math.min(keywordPowerCap,old+power), count: 0};
        if(b.skillEngineVersion===1&&u.k[k].power>old)emitSkillEvent(b,u,'keywordApplied',{source:'status',keyword:k});
        return true;
    }
    if (power && u === b.q) power += b.mods?.[{'화상': 'burn', '출혈': 'bleed', '진동': 'tremor'}[k]] || 0;
    const old = u.k[k] || {power:0,count:0};
    const next = {power:Math.min(keywordPowerCap,old.power+power), count:Math.min(keywordCountCap,old.count+count)};
    if (keywordEmpty(k,next)) return false;
    u.k[k] = next;
    if(b.skillEngineVersion===1&&(next.power>old.power||next.count>old.count))emitSkillEvent(b,u,'keywordApplied',{source:'status',keyword:k});
    return true;
}

// 키워드 스택 소모.
function consume(u, k) {
    if (u.k[k] &&-- u.k[k].count <= 0) delete u.k[k]
}

// 피격 시 파열·침잠 소비. 스킬은 triggerKeywords:true인 경우에만 사용.
function triggerHitKeywords(b,v,only=null) {
    const enabled=k=>!Array.isArray(only)||only.includes(k);
    if(enabled('파열')&&v.k.파열) {
        const d=hurt(b,v,v.k.파열.power*resist(b,v,'파열'),'rupture');
        consume(v,'파열');skillStatusEvent(b,v,'파열',d);
    }
    if(v.hp&&enabled('침잠')&&v.k.침잠) {
        const n=Math.round(v.k.침잠.power*resist(b,v,'침잠'));
        v.sp=Math.max(0,v.sp-n);consume(v,'침잠');skillStatusEvent(b,v,'침잠',n);
    }
}

// 기본 공격: 무기 공격력, 배율, 내성 및 키워드 처리.
function attack(b, u, v, weaponId, form, sourceKey) {
    const player = u === b.p, e = enemies[b.id], w = form ? {
        ...gear[weaponId],
        type: form.type,
        keywordRules: form.keywordRules ?? (form.kw ? keywordRules({kw:form.kw}) : []),
        atk: gear[weaponId].atk * form.mult
    }: gear[weaponId || b.weapons[0]];
    const event={source:form?.skill?'skill':'basic',weapon:player?(weaponId||b.weapons[0]):b.id,damageType:player?w.type:(['참격','관통','타격'].includes(e.type)?e.type:'타격')};
    const miss=(evaded=false)=>{skillAttemptEvents(b,u,v,event,false,0,false,false,evaded);return false;};
    if (!form?.subhit) u.attacks++;
    emitSkillEvent(b,u,'beforeAttack',event);
    if(!u.hp||!v.hp||b.done)return false;
    if (player && !form?.subhit && enemyProfile(b)?.before?.(b, enemyState(b)) === false) return miss(true);
    if (!form?.subhit && u.k.출혈) {
        const bleed=hurt(b, u, u.k.출혈.power * resist(b, u, '출혈'), 'bleed');
        consume(u, '출혈');skillStatusEvent(b,u,'출혈',bleed);
        if (!u.hp||b.done) return
    }
    if (!attackConnects(b,u,v)) return miss();
    if (!player && !form?.skill && zweiRedirectAttack(b)) return true;
    emitSkillEvent(b,v,'targeted',event);
    if(!u.hp||!v.hp||b.done)return false;
    if(skillEvasion(b,v))return miss(true);
    if (!player && v.thyrsusEvade) {
        v.thyrsusEvade = 0;
        fx(b,v,'회피','stagger');thyrsusGesture(b,'evade');
        blog(b,'티르소스 · 지령에 따른 회피');
        return miss(true);
    }
    let guard=1;
    if(!player){
        const factor=chrysoDefend(b);
        if(factor===0)return miss(true);
        if(factor!=null)guard=factor;
    }
    emitSkillEvent(b,u,'beforeHit',event);
    if(!u.hp||!v.hp||b.done)return false;
    let n = player ? w.atk * attackBonus(b) * weaponHandling(w,b.stats) * directiveMultiplier(b,weaponId||b.weapons[0]) : e.atk * enemyPower(b) * b.attributes.enemy * 100/(100+b.defense) * (b.liuIncomingFactor||1);
    const crit=gameRandom()<skillCritChance(b,u),type=event.damageType;
    if(crit)n*=1.6;
    if(player&&e.trait==='guard'&&u.attacks%3===0)n*=.65;
    if(!player&&e.trait==='rage'&&u.hp<u.max/2)n*=1.5;
    if(player)n*=ringMultiplier(b,type);
    n*=guard;
    const blocked=guard<1;
    if (crit && u.k.호흡) consume(u, '호흡');
    const oldShield=v.shield||0;
    const d = hurt(b, v, n * resist(b, v, type) * (.85 + gameRandom() * .3), crit ? 'critical': type === '참격' ? 'slash': type === '관통' ? 'pierce': 'physical');
    battleImpact(b,u,v,type,crit,!!form&&(!!b.caduceus?.burst||!!form.burst),{weapon:player?(weaponId||b.weapons[0]):b.id});
    blog(b, `${player?'해결사':b.liuGroup?u.name:e.name} · ${crit?'치명타 ':''}${d} 피해`);
    if (b.done) return true;
    if (!form?.subhit) triggerHitKeywords(b,v);
    applyKeywordRules(b,u,v,keywordRules(player?w:e), sourceKey ?? form?.sourceKey ?? (player?'weapon:'+weaponId:'enemy:basic'), {normal:!form?.skill});
    if(player)liuOnHit(b,weaponId||b.weapons[0],v);
    if (player && d > 0 && !form?.subhit) {
        ringOnHit(b);
        enemyProfile(b)?.normalHit?.(b, enemyState(b));
        enemyProfile(b)?.hit?.(b, enemyState(b));
    }
    if (!player) chainRetaliate(b, d);
    skillAttemptEvents(b,u,v,event,true,d,crit,blocked||oldShield>(v.shield||0));
    return true;
}

// 일반 패배와 도주는 동일한 2칸, 생결에서 패배했을 때만 1칸.
function battleDailyLoss(b, result = b.done) {
    if (result === 'win') return 0;
    if (result === 'lose' && b.cinqMode === 'nonlethal') return 1;
    return 2;
}

function battleResultLog(b, result) {
    if (b.ruinBattle && result === 'lose') return '패배 · 유적에서 사망';
    if (b.cinqMode === 'nonlethal' && result !== 'escape') {
        return result === 'win' ? '생결 승리 · 상대 체력 50% 이하' : '생결 패배 · 체력 50% 이하 · 일상 체력 -' + battleDailyLoss(b, result) + '칸';
    }
    return result === 'win' ? '승리' : (result === 'lose' ? '패배' : '도주') + ' · 일상 체력 -' + battleDailyLoss(b, result) + '칸';
}

// 승리/패배/도주 상태 기록 및 결과 버튼 갱신.
function resolveBattle(b, result) {
    if (b.done) return;
    if(b.ruinBattle && result==='escape')return;
    b.done = result;
    b.paused = true;
    blog(b, battleResultLog(b, result));
    if(!b.sandbox)save();
    if (view?.battle === b) controls(b)
}

function outcome(b) {
    if(b.done)return true;
    if(b.liuGroup)return liuGroupOutcome(b);
    if(cinqJudge(b,b.p)||cinqJudge(b,b.q))return true;
    if (b.training) {
        b.p.hp = Math.max(1, b.p.hp);
        return !!b.done;
    }
    if (b.p.hp <= 0) resolveBattle(b, 'lose');
    else if (b.q.hp <= 0) resolveBattle(b, 'win');
    return !!b.done
}

// 전투 시간 단위 갱신. 키워드·적 스킬·공격 게이지·전용 스킬 진행.
function step(b, dt) {
    if(b.liuGroup)liuBindTarget(b);
    if((b.liuGroup||b.cinqMode==='nonlethal')&&outcome(b))return;
    skillStart(b);
    b.time += dt;
    skillTick(b);
    if(outcome(b))return;
    if(!b.liuGroup)enemySkillTick(b);
    if (outcome(b)) return;
    b.burnClock += dt;
    while (b.burnClock >= 1) {
        b.burnClock -= 1;
        if(b.liuGroup)liuGroupBurn(b);
        else for (const u of [b.p, b.q]) if (u.k.화상) {
            const d = hurt(b, u, u.k.화상.power * resist(b, u, '화상'), 'burn');
            if(b.done)return;
            consume(u, '화상');skillStatusEvent(b,u,'화상',d);
            blog(b, `${u===b.p?'아군':'적'} 화상 · ${d} 피해`)
        }
        if (outcome(b)) return
    }
    const bursting = b.p.stun <= 0 && !skillLocked(b,b.p) && b.weapons.includes('caduceus') && caduceusBurst(b, dt);
    const thyrsusBursting = b.p.stun <= 0 && !skillLocked(b,b.p) && thyrsusSequence(b, dt);
    if(!skillLocked(b,b.p))chrysoTick(b, dt);
    if (b.done) return;
    if (b.p.stun > 0) b.p.stun = Math.max(0, b.p.stun - dt);
    else if(!skillLocked(b,b.p)) {
        for (let i = 0; i < b.weapons.length; i++) {
            if(b.p.stun>0||skillLocked(b,b.p)||b.done)break;
            if (b.weapons[i] === 'chrysolyre') continue;
            if ((bursting && b.weapons[i] === 'caduceus') || (thyrsusBursting && b.weapons[i] === 'thyrsus')) continue;
            b.weaponGauges[i] += dt * (b.weapons[i] === 'caduceus' ? caduceusRate(b): rates[b.weapons[i]] || 1) * skillMod(b,b.p,'speed',b.mods.speed) * enemyPlayerRate(b) * weaponHandling(gear[b.weapons[i]], b.stats);
            if (b.weaponGauges[i] >= 1) {
                b.weaponGauges[i] -= 1;
                if (b.weapons[i] === 'caduceus') caduceusNormal(b);
                else if (b.weapons[i] === 'thyrsus') thyrsusAttack(b);
                else attack(b, b.p, b.q, b.weapons[i], undefined, 'weapon:'+i);
                if (outcome(b)) return
            }
        }
        b.p.gauge = Math.max(...b.weaponGauges)
    }
    if(b.liuGroup)liuGroupTick(b,dt);
    else if (b.q.stun > 0) b.q.stun = Math.max(0, b.q.stun - dt);
    else if (b.training && !b.reactiveTraining) {}
    else if (!skillLocked(b,b.q) && b.time >= enemyState(b).coolUntil) {
        b.q.gauge += dt * (enemyRates[b.id] || 1) * enemyRate(b);
        if (b.q.gauge >= 1) {
            b.q.gauge -= 1;
            attack(b, b.q, b.p);
            if (outcome(b)) return
        }
    }
    if (!b.training && b.time >= 180) resolveBattle(b, 'escape')
}

function tick(now) {
    frame = 0;
    const b = s.battle;
    if (tutorialMode || !inGame || !b || b.done || b.paused || document.hidden) {
        last = 0;
        return
    }
    const dt = last ? Math.min(.1,(now - last) / 1000) * b.speed: 0;
    last = now;
    b.tickRemainder = (b.tickRemainder || 0) + dt;
    while (b.tickRemainder + 1e-9 >= .025 && !b.done) {
        b.tickRemainder = Math.max(0, b.tickRemainder - .025);
        step(b, .025);
    }
    updateBattle(b);
    if (now - lastSave > 1000) {
        save();
        lastSave = now
    }
    if (!b.done && !b.paused) frame = requestAnimationFrame(tick)
}

function schedule() {
    cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
    if (!tutorialMode && inGame && s.battle && !s.battle.done && !s.battle.paused && !document.hidden) frame = requestAnimationFrame(tick)
}

document.addEventListener('visibilitychange',() => {
    save();
    schedule()
});

// 전투 종료 처리. 승리 시 선택지 fx/result/next 적용, 패배·도주는 일반 HP 등에 반영.
function closeBattle() {
    const b = s.battle;
    if (!b?.done) return;
    if (b.training) {
        s.battle = null;
        render();
        return;
    }
    const c = b.choice, beforeGear = encounterGearSnapshot();
    // 업적용 전투 승수는 결과 확인 시 한 번만 기록한다. 훈련 전투는 제외한다.
    recordBattleAchievement(b);
    zweiBattleComplete(b);
    liuGroupComplete(b);
    s.battle = null;
    if (b.ruinBattle && (b.done !== 'win' || !ruinBattleWin(b))) {
        if(!s.ending)ruinDeath();
        finish();page='story';save();render();return;
    }
    if (b.done === 'win') {
        line(b.cinqMode==='nonlethal'?'입회인이 생결의 승리를 선언했다. 상대는 검을 거두었다.':enemies[b.id].name + '을(를) 제압했다.');
        const before = [s.hp, s.sp];
        effect(c.fx);
        if (c.result) line(c.result);
        dailyChangeLine(before);
        reportEncounterGearGains(beforeGear);
        if (c.next && !s.ending) start(c.next, true);
        else finish()
    } else {
        const before = [s.hp, s.sp];
        effect({hp: -battleDailyLoss(b)});
        effect(c.failFx);
        line(b.done === 'lose' ? (b.cinqMode==='nonlethal'?'생결에서 패배했다. 입회인의 판정에 따라 양측이 물러났다.':'전투에서 패배했다. 부상을 입고 현장을 벗어났다.'): '전투에서 도주했다.');
        dailyChangeLine(before);
        reportEncounterGearGains(beforeGear);
        finish()
    }
    check();
    recordBattleSurvival(b);
    page = 'story';
    save();
    render()
}

function fighter(parent, enemy, id,variant=0,leader=false) {
    const wrap = el('div', null, parent, 'combatant ' + (enemy ? 'enemy': 'player'));
    const actor = el('div', null, wrap, 'actor');
    actor.innerHTML = enemy ? enemySprite(id||'thug',variant,leader):currentPlayerSprite();
    const effects = el('div', null, wrap, 'effects');
    return {actor, effects}
}

function meter(parent, label, cls) {
    const row = el('div', null, parent, 'meter-label');
    el('span', label, row);
    const text = el('span', '', row);
    const track = el('div', null, parent, 'meter ' + cls);
    const fill = el('div', null, track);
    return {text, fill}
}

function side(parent, name, sub, enemy, weapons = []) {
    const box = el('div', null, parent, 'combat-card');
    const nameNode=el('strong', name, box);
    el('div', sub, box, 'muted');
    return {
        name:nameNode,
        hp: meter(box, '전투 체력', enemy ? 'red': 'green'),
        sp: meter(box, '정신력', 'blue'),
        gauge: enemy ? meter(box, '공격 준비', 'gold'): null,
        weaponMeters: enemy ? []: weapons.map((id, i) => meter(box, '공격 준비 · ' + (weapons.length > 1 ? `${i+1}. `: '') + gear[id].name, 'gold')),
        kw: el('div', null, box, 'status-chips')
    }
}

function controls(b) {
    const c = view.controls;
    c.replaceChildren();
    const button = (t, fn, active = false) => {
        const x = el('button', t, c, active ? 'current': '');
        x.onclick = () => {
            fn();
            save();
            if (s.battle === b) {
                controls(b);
                updateBattle(b);
                schedule()
            }
        }
    };
    if (b.done) {
        button('결과 확인 · 이야기로 돌아가기', closeBattle);
        return
    }
    button(b.paused ? '재개': '일시정지',() => b.paused = !b.paused);
    button('속도 ×' + b.speed,() => b.speed = b.speed === 1 ? 2: b.speed === 2 ? 4: 1);
    if(!b.ruinBattle || b.training)button(b.training ? '테스트 종료': '도주',() => resolveBattle(b, 'escape'))
}

function updateBattle(b) {
    if (view?.battle !== b) return;
    if (view.escort && b.escort) {
        view.escort.fill.style.width = (100*b.escort.hp/b.escort.maxHp)+'%';
        view.escort.text.textContent = b.escort.hp+' / '+b.escort.maxHp;
        view.escortActor?.classList.toggle('fallen',b.escort.hp<=0);
    }
    liuGroupUpdate(b);
    liuEmotionUpdate(b);
    updateEnemySkills(b);
    updateSkills(b);
    updateCaduceus(b);
    updateThyrsus(b);
    updateChryso(b);
    if (b.training && view.dps) {
        const a = b.damageWindow ??= [];
        while (a.length && a[0][0] <= b.time - 10) a.shift();
        view.dps.textContent = `최근 10초 DPS ${(a.reduce((n,x)=>n+x[1],0)/Math.max(.001,Math.min(10,b.time))).toFixed(1)} · 전체 DPS ${((b.damageTotal||0)/Math.max(.001,b.time)).toFixed(1)} · 누적 ${(b.damageTotal||0).toLocaleString()} 피해`;
    }
    view.clock.textContent = `${b.time.toFixed(1)}초 · ${b.done?({win:'승리',lose:'패배',escape:'도주'})[b.done]:b.paused?'정지':'실시간 전투'}`;
    for (const[u, v, rate] of [
        [
            b.p,
            view.p,
            b.weapons.reduce((n, id) => n + (id === 'caduceus' ? caduceusRate(b): rates[id] || 1) * weaponHandling(gear[id], b.stats), 0) * skillMod(b,b.p,'speed',b.mods.speed)
        ],
        [b.q, view.q, b.q.rate || enemyRates[b.id] || 1]
    ]) {
        for (const[m, n, max, t] of [
            [v.hp, u.hp, u.max, `${u.hp} / ${u.max}${u.shield?" + 보호막 "+u.shield:""}`],
            [v.sp, u.sp, u.spMax, `${u.sp} / ${u.spMax} · 명중률 ${Math.round(attackChance(u,b)*100)}%`],
            ...(v.gauge ? [[v.gauge, u.gauge, 1, u.stun > 0 ? '경직': skillLocked(b,u)?'스킬 준비': `${(rate*enemyRate(b)).toFixed(1)}회/초`]]: [])
        ]) {
            m.fill.style.width = `${Math.min(100,Math.max(0,n/max*100))}%`;
            m.text.textContent = t
        }
        if (u === b.p) v.weaponMeters.forEach((m, i) => {
            const id = b.weapons[i], r = (id === 'caduceus' ? caduceusRate(b): rates[id] || 1) * skillMod(b,b.p,'speed',b.mods.speed) * enemyPlayerRate(b) * weaponHandling(gear[id], b.stats);
            const g = clamp(b.weaponGauges[i] || 0, 0, 1);
            m.fill.style.width = `${g*100}%`;
            m.text.textContent = u.stun > 0 ? '경직': skillLocked(b,u)?'스킬 준비': id === 'chrysolyre' ? '악보 진행': `${Math.max(0,(1-g)/Math.max(.001,r)).toFixed(2)}초`;
        });
        const status = [...Object.entries(u.k).map(([k,x])=>k==='충전'?`충전 ${x.power}/${keywordPowerCap}`:`${k} ${x.power}/${x.count}`),...activeSkillBuffs(b,u).map(a=>`${a.name}${a.stacks>1?' ×'+a.stacks:''} ${(a.until-b.time).toFixed(1)}초`),...(u.skillEvadeUntil>b.time&&u.skillEvade?['회피 '+u.skillEvade+'회']:[])].join(' · ')||'상태 이상 없음';
        if (v.kw.textContent !== status) v.kw.textContent = status;
        v.actor.classList.toggle('release-stunned',u.stun>0);
        v.actor.classList.toggle('release-shielded',(u.shield||0)>0);
        v.actor.classList.toggle('burning', !!u.k.화상);
        v.actor.classList.toggle('fallen', u.hp <= 0)
    }
}

// 전투 모달과 HUD, 스킬 버튼, 전투 반복 실행 구성.
function renderBattle() {
    let root = $('battle-overlay');
    if (!s.battle) {
        cancelAnimationFrame(frame);
        root?.remove();
        view = null;
        return
    }
    if (s.battle.version !== 9) {
        const old = s.battle, b = newBattle(old.choice);
        if (old.p && old.q) {
            for (const k of ['p', 'q']) {
                b[k].hp = clamp(Math.round(old[k].hp / Math.max(1, old[k].max || b[k].max) * b[k].max), 0, b[k].max);
                b[k].sp = clamp(old[k].sp, 0, b[k].spMax);
                b[k].k = old[k].k || {}
            }
        }
        b.done = old.done || null;
        b.paused = true;
        b.logs = old.logs || [];
        s.battle = b
    }
    const b = s.battle, e = enemies[b.id];
    liuBindTarget(b);
    initSkillRuntime(b);
    if (view?.battle === b && root) {
        updateBattle(b);
        return
    }
    root?.remove();
    root = el('div', null, document.body, 'battle-overlay');
    root.id = 'battle-overlay';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    const panel = el('div', null, root, 'battle-panel realtime');
    const head = el('div', null, panel, 'battle-head');
    el('strong', b.liuGroup?'GROUP COMBAT / 집단 전투':b.cinqMode?'DUEL / '+cinqDuelModes[b.cinqMode].name:'COMBAT / 교전', head);
    if(b.cinqMode)el('p',cinqDuelModes[b.cinqMode].rule,panel,'cinq-rule');
    const clock = el('span', '', head);
    const groupPanel=liuGroupPanel(b,panel);
    const emotionPanel=liuEmotionPanel(b,panel);
    const sides = el('div', null, panel, 'battle-sides');
    const p = side(sides, s.life.name, b.weapons.map(id => gear[id].name).join(" / ") + (b.chainCounter ? " · 의리사슬 방어": ""), false, b.weapons), q = side(sides, e.name, Object.entries(e.res || {}).map(([k, v]) => `${k} ×${v}`).join(' · ') || '일반', true);
    if(b.shiOpening) el('p','시 협회 암살 '+b.shiOpening.label+(b.shiOpening.lost?' · 선제 일격 '+b.shiOpening.lost+' 피해':' · 일반 교전'),panel,'shi-opening');
    if(b.cinqMode==='nonlethal'){
        p.hp.fill.parentNode.classList.add('cinq-threshold');
        q.hp.fill.parentNode.classList.add('cinq-threshold');
    }
    const escort = b.escort ? el('section',null,panel,'escort-combat') : null;
    if (escort) {
        el('strong','전담 보호 대상 · '+b.escort.name,escort);
        el('small','적의 공격을 보호막으로 가로막으세요.',escort);
    }
    const escortMeter = escort ? meter(escort,'보호 대상 체력','gold'):null;
    const arena = el('div', null, panel, 'arena realtime-arena');
    const escortActor = b.escort ? el('div',null,arena,'escort-client'):null;
    if(escortActor){
        escortActor.innerHTML=playerSprite('civilian',0,false,'point',null,6,spriteSeed(b.escort.name)%4).replace('viewBox="-66 -25 252 185"','viewBox="0 0 120 150"');
        el('small',b.escort.name,escortActor);
    }
    Object.assign(p, fighter(arena, false));
    Object.assign(q,fighter(arena,true,b.id,b.liuGroup?b.liuGroup.enemies.indexOf(b.q):0,!!b.q.leader));
    const log = el('div', null, panel, 'battle-log');
    for (const t of b.logs.slice(-60)) {
        const oldPenalty = (t === '패배 · 일상 체력 -3칸' && b.done === 'lose') ||
            (t === '도주 · 일상 체력 -1칸' && b.done === 'escape');
        el('div', oldPenalty ? battleResultLog(b, b.done) : t, log);
    }
    const c = el('div', null, panel, 'battle-controls');
    view = {
        battle: b,
        liuGroup:groupPanel,
        liuEmotion:emotionPanel,
        escort: escortMeter,
        escortActor,
        p,
        q,
        clock,
        log,
        controls: c,
        enemySkills: enemySkillPanel(b, panel),
        skills: skillPanel(b, panel),
        oracle: caduceusPanel(b, panel),
        thyrsus: thyrsusPanel(b, panel),
        chryso: chrysoPanel(b, panel),
        dps: b.training ? el('div', '', panel, 'training-dps'): null
    };
    if (view.thyrsus) p.actor.parentNode.append(view.thyrsus.bubble);
    controls(b);
    updateBattle(b);
    schedule()
}

render();
