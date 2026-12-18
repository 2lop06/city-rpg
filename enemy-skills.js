// ============================================================
// enemy-skills.js — 적 고유 스킬·패시브 동작
// 적 ID별 특성/발동 조건·공격 속도 보정·피해·회복·상태 UI.
// 제작용 안내: CREATOR_GUIDE.md 참고
// ============================================================

// Reusable enemy hooks; all timers use simulation time and persist with battle.
// 적 ID별 고유 스킬 및 특성. 일반 적은 이 목록 없이도 전투 가능.
const enemySkillProfiles = {
    ember: {
        name: '열기',
        tick(b, x) {
            x.heat = Math.min(30, Math.floor(b.time));
        },
        power(b, x) {
            return (1 + x.heat * .02);
        },
        rate: b => b.q.hp <= b.q.max * .5 ? 1.25: 1,
        hit(b) {
            applyKw(b, b.p, '화상', b.q.hp <= b.q.max * .5 ? 2: 1, 1)
        },
        skills: [{name: '분출', cd: 5, mult: 1.8, keywordRules: [{keyword:'화상',power:5,count:2}]}]
    },
    siege: {
        name: '복합 장갑',
        damage(b, x) {
            return b.q.hp > b.q.max * .3 && b.time >= x.coolUntil ? .65: 1
        },
        rate: b => b.q.hp <= b.q.max * .3 ? 1.6: 1,
        skills: [{
            name: '공성추',
            cd: 6,
            mult: 2.5,
            keywordRules: [{keyword:'진동',power:8,count:2},{burst:true}],
            after(b, x) {
                x.coolUntil = b.time + 2;
            }
        }]
    },
    memory: {
        name: '기억의 침식',
        playerRate: b => b.p.sp <= b.p.spMax * .5 ? .8: 1,
        skills: [
            {
                name: '익숙한 목소리',
                cd: 3,
                run(b) {
                    b.p.sp = Math.max(0, b.p.sp - 10);
                    fx(b, b.p, '정신력 −10', 'skill')
                }
            },
            {name: '잊혀진 이름', cd: 5, mult: 1.5, keywordRules: [{keyword:'침잠',power:5,count:2}]},
            {
                name: '너도 잊혀질 것이다',
                when: b => b.p.sp <= 0,
                mult: 3.5,
                after(b) {
                    b.p.sp = Math.min(b.p.spMax, 30)
                }
            }
        ]
    },
    veteran: {
        name: '노련한 대응',
        rate: b => b.q.hp <= b.q.max * .25 ? 1.35: 1,
        before(b, x) {
            const limit = b.q.hp <= b.q.max * .25 ? 3: 5;
            if (x.hits >= limit) {
                x.hits = 0;
                fx(b, b.q, '회피', 'stagger');
                enemySkillStrike(b, {name: '받아치기', mult: 1.2, type: '참격'});
                return false;
            }
            return true;
        },
        normalHit(b, x) {
            x.hits++;
        },
        skills: [{name: '사선 베기', cd: 5, mult: .65, hits: 3, type: '참격', keywordRules: [{keyword:'출혈',power:2,count:1}]}]
    },
    growth: {
        name: '세포 증식',
        power: b => b.q.hp <= b.q.max * .3 ? 1.5: 1,
        rate: b => b.q.hp <= b.q.max * .3 ? 1.25: 1,
        tick(b, x) {
            if (b.time >= x.healAt) {
                x.healAt += 1;
                enemyHeal(b, b.q.max * .01)
            }
        },
        skills: [{name: '포식', cd: 6, mult: 1.8, after(b, x, d) {
            enemyHeal(b, d * .5)
        } }]
    }
};

function enemyProfile(b) {
    return enemySkillProfiles[enemies[b.id]?.boss]
}

function enemyState(b) {
    return b.enemySkills ??= {heat: 0, hits: 0, coolUntil: 0, healAt: 1, ready: {}, queue: []}
}

function enemyPower(b) {
    return skillMod(b,b.q,'attack',enemyProfile(b)?.power?.(b, enemyState(b)) ?? 1)
}

function enemyRate(b) {
    return enemyProfile(b)?.rate?.(b) ?? 1
}

function enemyPlayerRate(b) {
    return enemyProfile(b)?.playerRate?.(b) ?? 1
}

function enemyDamageFactor(b) {
    return enemyProfile(b)?.damage?.(b, enemyState(b)) ?? 1
}

function enemyHeal(b, n) {
    const d = Math.min(b.q.max - b.q.hp, Math.round(n * (b.q.k.화상 ? .2: 1)));
    if (d > 0) {
        b.q.hp += d;
        fx(b, b.q, '+' + d, 'skill')
    }
}

function enemySkillStrike(b, k, hit = 0) {
    if (!b.p.hp || !b.q.hp) return 0;
    const type=k.type||'타격', context={source:'skill',weapon:b.id,damageType:type};
    emitSkillEvent(b,b.q,'beforeAttack',context);
    if(!b.p.hp||!b.q.hp)return 0;
    const miss=evaded=>{skillAttemptEvents(b,b.q,b.p,context,false,0,false,false,evaded);return 0;};
    if(!attackConnects(b,b.q,b.p))return miss(false);
    emitSkillEvent(b,b.p,'targeted',context);
    if(!b.p.hp||!b.q.hp)return 0;
    if(skillEvasion(b,b.p))return miss(true);
    let n = enemies[b.id].atk * enemyPower(b) * k.mult * b.attributes.enemy * 100 / (100 + b.defense);
    if (b.p.thyrsusEvade) {
        b.p.thyrsusEvade = 0;
        fx(b, b.p, '회피', 'stagger');
        return miss(true);
    }
    const guard = chrysoDefend(b);
    if (guard === 0) return miss(true);
    if (guard !== null) n *= guard;
    emitSkillEvent(b,b.q,'beforeHit',context);
    if(!b.p.hp||!b.q.hp)return 0;
    const oldShield=b.p.shield||0;
    const d = hurt(b, b.p, n * resist(b, b.p, type), 'skill');
    if (!enemySkillEffect(b, k.name, hit)) battleImpact(b, b.q, b.p, type, true, true);
    applyKeywordRules(b,b.q,b.p,keywordRules(k),'enemy:skill:'+k.name,{normal:false});
    chainRetaliate(b, d);
    skillAttemptEvents(b,b.q,b.p,context,true,d,false,(guard!=null&&guard<1)||oldShield>(b.p.shield||0));
    return d;
}

// 적 능력 발동 주기와 상태 갱신.
function enemySkillTick(b) {
    const p = enemyProfile(b);
    if (!p || b.training || !b.q.hp || !b.p.hp) return;
    const x = enemyState(b);
    p.tick?.(b, x);
    if (b.q.stun > 0 || skillLocked(b,b.q) || b.time < x.coolUntil) return;
    while (x.queue.length && x.queue[0].at <= b.time) {
        const queued = x.queue.shift();
        enemySkillStrike(b, queued.skill, queued.hit || 0);
        if (!b.p.hp) return;
    }
    for (const k of (enemies[b.id].skills?.length?[]:p.skills||[])) {
        if (k.when ? !k.when(b): b.time < (x.ready[k.name] ?? k.cd)) continue;
        x.ready[k.name] = b.time + (k.cd || 1);
        blog(b, '적 고유 스킬 · ' + k.name);
        fx(b, b.q, k.name, 'skill');
        let d = 0;
        if (k.run) {
            k.run(b, x);
            enemySkillEffect(b, k.name);
        } else {
            d = enemySkillStrike(b, k);
            for (let i = 1; i < (k.hits || 1); i++) x.queue.push({at: b.time + i * .22, skill: k, hit: i});
        }
        k.after?.(b, x, d);
        if (!b.p.hp) break;
    }
}

function enemySkillPanel(b, parent) {
    if (!enemyProfile(b)) return null;
    return el('div', '', parent, 'enemy-skill-panel');
}

function updateEnemySkills(b) {
    if (!view?.enemySkills) return;
    const p = enemyProfile(b), x = enemyState(b);
    const detail = {
        ember: `열기 ${x.heat}/30`,
        siege: b.q.hp <= b.q.max * .3 ? '안전장치 해제': b.time < x.coolUntil ? '긴급 냉각': '장갑 가동',
        memory: '기억의 침식',
        veteran: `대응 ${x.hits}/${b.q.hp<=b.q.max*.25?3:5}`,
        growth: '세포 증식'
    }[enemies[b.id].boss];
    view.enemySkills.textContent = detail + ' · ' + (enemies[b.id].skills?.length?[]:p.skills).filter(k => k.cd).map(k => `${k.name} ${Math.max(0,(x.ready[k.name]??k.cd)-b.time).toFixed(1)}초`).join(' / ');
}
