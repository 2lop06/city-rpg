// ============================================================
// keywords.js — 키워드 부여 데이터와 공통 판정 엔진
// 새 무기/적/스킬은 keywordRules 배열을 지정한다. 배열은 위에서부터 차례로 처리.
// every: 해당 공격원의 명중 횟수, chance: 0~100%, drain: 실제 소모 요구.
// 별도 {burst:true} 규칙은 진동폭발만 발동한다. 기본 공격의 호흡 횟수 총합은 최대 1.
// ============================================================
// 모든 키워드 공통 상한. 충전은 위력만 사용.
const keywordPowerCap = 30, keywordCountCap = 30;
// 호흡은 위력 없이 횟수만 미리 저장할 수 있으며, 이후 위력 획득 시 활성화.
function keywordEmpty(k,v) {
    return k==='충전' ? v.power<=0 : v.count<=0 || (k!=='호흡' && v.power<=0);
}
function normalizeBattleKeywords(b) {
    if(!b)return;
    for(const u of b.liuGroup?[b.p,...b.liuGroup.allies,...b.liuGroup.enemies]:[b.p,b.q]) for(const [k,v] of Object.entries(u?.k||{})){
        v.power=Math.max(0,Math.min(keywordPowerCap,Number(v.power)||0));
        v.count=k==='충전'?0:Math.max(0,Math.min(keywordCountCap,Number(v.count)||0));
        if(keywordEmpty(k,v))delete u.k[k];
    }
}
const keywordNames = ['출혈', '화상', '진동', '파열', '침잠', '호흡', '충전'];

// 기본 무기별 초기 부여량. 숫자는 플레이 테스트 후 조정 가능.
const weaponKeywordRules = {
    knife: [{keyword:'출혈', power:2, count:1}],
    blade: [{keyword:'출혈', power:4, count:2}],
    hammer: [{keyword:'진동', power:6, count:2}, {burst:true, every:3}],
    fire: [{keyword:'화상', power:3, count:1}, {keyword:'화상', power:2, count:1, every:3}],
    shock: [{keyword:'충전', power:3}, {keyword:'진동', power:2, count:1, chance:30}],
    rapier: [{keyword:'호흡', power:2, count:1, every:2}, {keyword:'파열', power:2, count:1, chance:40}],
    mind: [{keyword:'침잠', power:4, count:1, chance:50, drain:{resource:'sp',amount:3}}],
    syncBlade: [{keyword:'진동', power:3, count:1}, {burst:true, every:4}],
    neuralKnife: [{keyword:'파열', power:2, count:1}],
    impactCannon: [{keyword:'진동', power:8, count:3}, {burst:true, every:2}],
    powerBlade: [{keyword:'충전', power:4}],
    bioBlade: [{keyword:'출혈', power:3, count:2}],
    marketAxe: [{keyword:'출혈', power:5, count:1}],
    marketSpear: [{keyword:'파열', power:3, count:2}],
    marketSabre: [{keyword:'출혈', power:2, count:2}],
    marketMace: [{keyword:'진동', power:4, count:2}],
    marketMaul: [{keyword:'진동', power:7, count:2}, {burst:true, every:3}],
    marketNeedle: [{keyword:'파열', power:2, count:1, chance:75}],
    loyaltyChain: [{keyword:'출혈', power:2, count:1}],
    starWisdom: [{keyword:'파열', power:5, count:2}],
    starForce: [{keyword:'진동', power:7, count:2}, {burst:true, every:2}],
    starSpeed: [{keyword:'호흡', power:3, count:1, every:2}],
    starFlame: [{keyword:'화상', power:5, count:2}]
};
const enemyKeywordRules = {
    thug: [{keyword:'출혈', power:2, count:1, chance:70}],
    agent: [{keyword:'충전', power:3}],
    echo: [{keyword:'침잠', power:4, count:1, chance:40}],
    iron: [{keyword:'진동', power:4, count:2}, {burst:true, every:4}],
    flame: [{keyword:'화상', power:3, count:2}],
    shi: [{keyword:'출혈', power:3, count:1}],
    thumbTraitor: [{keyword:'출혈', power:3, count:1}],
    thumbRebel: [{keyword:'진동', power:4, count:1}, {burst:true,every:3}],
    thumbGuard: [{keyword:'화상', power:4, count:2}],
    pilgrimage_enemy_0: [{keyword:'화상', power:4, count:2}],
    pilgrimage_enemy_1: [{keyword:'진동', power:5, count:2}],
    pilgrimage_enemy_2: [], // 기억의 침식: 고유 스킬만 침잠 부여
    pilgrimage_enemy_3: [{keyword:'출혈', power:4, count:1}],
    pilgrimage_enemy_4: [{keyword:'파열', power:5, count:2}],
    bearer_starWisdom: [{keyword:'파열', power:4, count:2}],
    bearer_starForce: [{keyword:'진동', power:5, count:2}, {burst:true, every:3}],
    bearer_starSpeed: [{keyword:'호흡', power:3, count:1, every:2}],
    bearer_starFlame: [{keyword:'화상', power:4, count:2}],
    starMission: [{keyword:'파열', power:3, count:1}]
};
const caduceusKeywordRules = [
    [{keyword:'출혈',power:4,count:1}],
    [{keyword:'파열',power:2,count:1}],
    [{keyword:'출혈',power:4,count:2}],
    [{keyword:'파열',power:2,count:1},{keyword:'호흡',power:2,count:1}],
    [{keyword:'진동',power:7,count:2},{burst:true}],
    [{keyword:'출혈',power:6,count:2}],
    [{keyword:'파열',power:5,count:2}],
    [{keyword:'출혈',power:2,count:2}],
    [{keyword:'침잠',power:5,count:1,chance:35}]
];
const chrysoKeywordRules = {
    cut:[{keyword:'파열',power:3,count:1}],
    arm:[{keyword:'진동',power:5,count:2},{burst:true,every:3}],
    leg:[{keyword:'출혈',power:3,count:2}]
};
for (const [id,rules] of Object.entries(weaponKeywordRules)) if (gear[id]) gear[id].keywordRules = rules;
for (const [id,rules] of Object.entries(enemyKeywordRules)) if (enemies[id]) enemies[id].keywordRules = rules;

// 이전 제작 코드도 읽을 수 있지만 신규 콘텐츠에서는 명시적 배열을 권장.
function keywordRules(data) {
    if (!data) return [];
    if (Array.isArray(data.keywordRules)) return data.keywordRules;
    return [data.kw,data.extra].filter(Boolean).map(k=>({
        keyword:k, power:data.power ?? data.amount ?? data.bleedPower ?? 1,
        count:k==='호흡'?1:(data.kwCount??1)
    }));
}
function keywordTarget(rule,u,v) {
    return (rule.target ?? (['호흡','충전'].includes(rule.keyword)?'self':'enemy')) === 'self' ? u : v;
}

// 전투 정신력 100% → 100% 명중, 0% → 75% 명중. 기존 회피는 별도 판정.
function attackChance(u,b) {
    return Math.max(0,Math.min(1,skillMod(b,u,'accuracy',.75 + .25 * Math.max(0, Math.min(1, u.sp / (u.spMax || 100))))));
}
function attackConnects(b,u,v) {
    const chance = attackChance(u,b);
    if (chance >= 1 || Math.random() < chance) return true;
    blog(b, (u===b.p?'아군':'적')+' · 공격 빗나감 (명중률 '+Math.round(chance*100)+'%)');
    fx(b,v,'빗나감','stagger');
    return false;
}

// 진동폭발: 위력은 보존하고 횟수만 1 소모. 내성 1에서 위력 30 = 2초.
function tremorBurst(b,u) {
    const k=u.k.진동;
    if (!k?.count || !k.power || !u.hp) return false;
    const duration = 2 * k.power / 30 * resist(b,u,'진동');
    u.stun = Math.max(u.stun || 0,duration);
    consume(u,'진동');
    if(b.skillEngineVersion===1)skillStatusEvent(b,u,'진동');
    blog(b,'진동폭발 · 경직 '+duration.toFixed(2)+'초');
    fx(b,u,'진동폭발','stagger');
    return true;
}

// 추가 조건: when:{targetHpBelow:.5, selfSpBelow:.3, targetKeyword:{keyword:'화상',power:5,count:1}}
// 전부 만족해야 발동. drain은 대상/자신의 HP, SP, 또는 키워드 위력/횟수를 실제로 소모한다.
function keywordCondition(c,u,v) {
    if (!c) return true;
    for (const [name,unit] of [['self',u],['target',v]]) {
        if (c[name+'HpBelow'] != null && unit.hp/unit.max > c[name+'HpBelow']) return false;
        if (c[name+'SpBelow'] != null && unit.sp/(unit.spMax||100) > c[name+'SpBelow']) return false;
        const req = c[name+'Keyword'];
        if (req && (!(unit.k[req.keyword]) || unit.k[req.keyword].power < (req.power??0) || unit.k[req.keyword].count < (req.count??0))) return false;
    }
    return true;
}
function keywordDrain(b,u,v,d) {
    if (!d) return true;
    const t=d.target==='self'?u:v, n=Math.max(0,Number(d.amount)||0);
    if (!n) return true;
    if (d.resource==='hp'||d.resource==='sp') {
        if (t[d.resource]<n) return false;
        if(d.resource==='hp' && b.training && t===b.q) {
            b.damageTotal=(b.damageTotal||0)+n;
            (b.damageWindow??=[]).push([b.time,n]);
        } else t[d.resource]-=n;
    } else {
        const k=t.k[d.keyword], field=d.resource;
        if (!['power','count'].includes(field)||!k||k[field]<n) return false;
        k[field]-=n;
        if(keywordEmpty(d.keyword,k)) delete t.k[d.keyword];
    }
    blog(b,(t===b.p?'아군':'적')+' · '+(d.keyword||({hp:'체력',sp:'정신력'}[d.resource]))+' '+(d.resource==='count'?'횟수 ':d.resource==='power'?'위력 ':'')+'−'+n);
    return true;
}

// 명중한 타격에서 호출. 공격원(손/형태/스킬)별 명중 횟수를 따로 기록.
function applyKeywordRules(b,u,v,rules,source='basic',{normal=true}={}) {
    u.keywordHits ??= {};
    const hit=u.keywordHits[source]=(u.keywordHits[source]||0)+1;
    let breath=0;
    for (const r of rules || []) {
        if (!r || (!r.burst && !keywordNames.includes(r.keyword))) continue;
        if (r.every && hit % Math.max(1,Math.floor(r.every)) !== 0) continue;
        if (!keywordCondition(r.when,u,v)) continue;
        const chance=Math.max(0,Math.min(100,r.chance??100));
        if (chance===0 || (chance<100 && Math.random()*100>=chance)) continue;
        const t=keywordTarget(r,u,v);
        if (!t.hp) continue;
        const count=Math.max(0,Math.floor(r.count??(r.keyword==='충전'?0:1)));
        const allowed=normal && r.keyword==='호흡'?Math.min(count,1-breath):count;
        if (!keywordDrain(b,u,v,r.drain)) continue;
        if (r.keyword && t.hp) {
            const before=t.k[r.keyword]?.count||0, oldPower=t.k[r.keyword]?.power||0;
            const applied=applyKw(b,t,r.keyword,r.power??0,allowed);
            if(b.skillEngineVersion===1&&t!==u&&((t.k[r.keyword]?.count||0)>before||(t.k[r.keyword]?.power||0)>oldPower))emitSkillEvent(b,u,'keywordInflicted',{source:'status',keyword:r.keyword});
            if(normal && r.keyword==='호흡' && applied) breath+=allowed;
        }
        if (r.burst && v.hp) tremorBurst(b,v);
    }
}

// 상점과 장비 상세에서 실제 부여 규칙을 표시한다.
function keywordRuleText(r) {
    const effects=[];
    if (r.keyword) effects.push(r.keyword+' 위력 '+(r.power??0)+(r.keyword==='충전'?'':' / 횟수 '+(r.count??1))+' ('+((r.target??(['호흡','충전'].includes(r.keyword)?'self':'enemy'))==='self'?'자신':'대상')+')');
    if (r.burst) effects.push('진동폭발');
    const conditions=[];
    if(r.every) conditions.push(r.every+'회 명중마다');
    if(r.chance!=null && r.chance!==100) conditions.push(r.chance+'% 확률');
    const c=r.when||{};
    for(const [key,label] of [['selfHpBelow','자신 체력'],['targetHpBelow','대상 체력'],['selfSpBelow','자신 정신력'],['targetSpBelow','대상 정신력']]) if(c[key]!=null) conditions.push(label+' '+Math.round(c[key]*100)+'% 이하');
    for(const [key,label] of [['selfKeyword','자신'],['targetKeyword','대상']]) if(c[key]) conditions.push(label+' '+c[key].keyword+' 위력 '+(c[key].power??0)+' / 횟수 '+(c[key].count??0)+' 이상');
    if(r.drain) conditions.push((r.drain.target==='self'?'자신':'대상')+' '+(r.drain.keyword||({hp:'체력',sp:'정신력'}[r.drain.resource]))+' '+({power:'위력 ',count:'횟수 '}[r.drain.resource]||'')+r.drain.amount+' 소모');
    return (conditions.length?conditions.join(' · ')+' → ':'')+effects.join(' + ');
}
