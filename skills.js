// ============================================================
// skills.js — 데이터 기반 스킬 엔진 (v1.47.4)
// 장비 skill/skills, 적 skills에 공통 사용. 전투 상태는 JSON 저장 가능.
// 스킬 작성법은 SKILL_GUIDE.md, 실제 장비 설계는 skill-presets.js 참고.
// ============================================================

// 신규 스킬은 객체를 작성한다. 기존 skill(name,cd,mode,description,fx,condition,once)도 호환.
function combatSkill(config) {
    return {cd: 0, trigger: {event:'timer'}, effects: [], ...config};
}

const skillEventNames = {
    timer:'자동/조건부', manual:'수동', start:'전투 시작', beforeAttack:'공격 직전',
    attack:'공격 시도 후', targeted:'피격 직전', beforeHit:'명중 직후/피해 직전', hit:'공격 명중', miss:'공격 빗나감', crit:'치명타 명중',
    damaged:'직접 피해를 받음', blocked:'방어·보호막 흡수', evade:'공격 회피',
    cast:'자신의 스킬 발동', enemyCast:'상대 스킬 발동', status:'키워드 발동', keywordApplied:'키워드 획득', keywordInflicted:'상대에게 키워드 부여'
};
const skillEffectNames = {
    damage:'공격', liuSplash:'집단전 화염 확산', heal:'HP 회복', spirit:'SP 변화', resource:'자원 변화',
    shield:'보호막', keywords:'키워드 부여', removeKeyword:'키워드 감소/제거',
    stun:'경직', buff:'일시 효과', removeBuff:'일시 효과 제거', gauge:'공격 준비 변화', cooldown:'쿨다운 변화',
    evade:'회피 횟수', recovery:'공격 후 회복 시간', directive:'무기 공격력 누적 증가', log:'전투 로그'
};

// 기존 fx를 신형 효과 배열로 변환. 특별 스킬의 저장 데이터는 그대로 읽는다.
function normalizeSkill(raw, index=0) {
    const f=raw.fx||{}, c=raw.condition||{};
    let trigger=raw.trigger;
    if(typeof trigger==='string') trigger={event:trigger};
    if(!trigger) trigger={event:f.chainReaction?'damaged':raw.mode==='manual'?'manual':'timer'};
    const conditions={...c};
    if(c.hpBelow!=null) {conditions.selfHpBelow=c.hpBelow; delete conditions.hpBelow;}
    if(c.charge!=null) {conditions.selfKeyword={keyword:'충전',power:c.charge}; delete conditions.charge;}
    const effects=raw.effects ? raw.effects : [
        ...(f.directiveBoost ? [{type:'directive',amount:f.directiveBoost}] : []),
        ...(f.shield ? [{type:'shield',amount:f.shield}] : []),
        ...(f.damage ? [{type:'damage',amount:f.damage,damageType:f.type,legacyFixed:!f.type,
            keywordRules:keywordRules(f),onHit:f.stun?[{type:'stun',seconds:f.stun}]:[]}] : []),
        ...(!f.damage && keywordRules(f).length ? [{type:'keywords',rules:keywordRules(f)}] : []),
        ...(!f.damage && f.stun ? [{type:'stun',seconds:f.stun}] : [])
    ];
    return {
        key: String(raw.key??index), name:raw.name||'스킬', description:raw.description||'',
        cd:Math.max(0,Number(raw.cd)||0), firstDelay:raw.firstDelay,
        maxUses:raw.once?1:(raw.maxUses??f.maxUses), trigger, condition:conditions,
        costs:[...(raw.costs||[]),...(f.spCost?[{resource:'sp',amount:f.spCost}]:[]),
            ...(f.charge?[{resource:'power',keyword:'충전',amount:f.charge}]:[])],
        effects, windup:Math.max(0,Number(raw.windup)||0), interruptible:raw.interruptible!==false,
        priority:Number(raw.priority)||0, lockAttack:raw.lockAttack===true,
        duringStun:raw.duringStun===true
    };
}

function skillDefs(g) {
    return [ ...(g?.skill?[g.skill]:[]), ...(Array.isArray(g?.skills)?g.skills:[]) ].map(normalizeSkill);
}
function skillTriggerText(k) {
    const t=k.trigger||{event:'timer'};
    return (skillEventNames[t.event]||t.event)+(t.keyword?' · '+t.keyword:'')+(t.weapon==='own'?' · 해당 무기':'')+(t.every?' · '+t.every+'회마다':'')+
        (t.chance!=null&&t.chance!==100?' · '+t.chance+'%':'')+
        (t.source&&t.source!=='any'?' · '+({basic:'기본 공격',skill:'스킬',status:'키워드'}[t.source]||t.source):'');
}
function skillRuleRows(k) {
    const rows=[skillTriggerText(k)+' · 쿨다운 '+k.cd+'초'+(k.firstDelay!=null?' · 최초 '+k.firstDelay+'초':'')+
        (k.maxUses!=null?' · 최대 '+k.maxUses+'회':'')+(k.windup?' · 준비 '+k.windup+'초':'')];
    if(k.costs.length) rows.push('소모: '+k.costs.map(c=>({hp:'HP',sp:'SP',power:'위력',count:'횟수'}[c.resource]||c.resource)+' '+(c.keyword||'')+' '+c.amount).join(' / '));
    const c=k.condition||{};
    const labels={selfHpBelow:'자신 HP 이하',selfHpAbove:'자신 HP 이상',targetHpBelow:'상대 HP 이하',targetHpAbove:'상대 HP 이상',selfSpBelow:'자신 SP 이하',selfSpAbove:'자신 SP 이상',targetSpBelow:'상대 SP 이하',targetSpAbove:'상대 SP 이상'};
    for(const [key,label] of Object.entries(labels)) if(c[key]!=null) rows.push(label+' '+Math.round(c[key]*100)+'%');
    for(const key of ['selfKeyword','targetKeyword']) if(c[key]) rows.push((key==='selfKeyword'?'자신 ':'상대 ')+c[key].keyword+' 위력 '+(c[key].power||0)+' / 횟수 '+(c[key].count||0)+' 이상');
    if(c.selfShieldBelow!=null) rows.push('자신 보호막 '+c.selfShieldBelow+' 이하');
    if(c.targetShieldAbove!=null) rows.push('상대 보호막 '+c.targetShieldAbove+' 이상');
    if(c.targetStunned!=null) rows.push('상대 경직 '+(c.targetStunned?'중':'아님'));
    if(c.liuEmotionAbove!=null) rows.push('감정 '+c.liuEmotionAbove+' 이상');
    if(c.damageAtLeast!=null) rows.push('피해 '+c.damageAtLeast+' 이상');
    if(c.all||c.any||c.not) rows.push('복합 조건 (상세 설명 참고)');
    return rows;
}

// 효과의 실제 종류 및 핵심 수치. 상세와 개발자 도구에서 공통 표시.
function skillEffectText(e) {
    const label=skillEffectNames[e.type]||e.type, side=e.target==='self'?'자신':e.target==='enemy'?'상대':'';
    let detail='';
    if(e.type==='damage') detail=(e.damageType||'타격')+' '+(e.amount!=null?e.amount:'')+
        (e.multiplier!=null?' 기본 공격력 ×'+e.multiplier:'')+(e.maxHpRatio?' 최대 HP '+e.maxHpRatio*100+'%':'')+
        (e.missingHpRatio?' 잃은 HP '+e.missingHpRatio*100+'%':'')+(e.lastDamageRatio?' 직전 피해 ×'+e.lastDamageRatio:'')+
        (e.hits>1?' × '+e.hits+'타'+(e.interval?' ('+e.interval+'초 간격)':''):'')+(e.critical?' · 치명타 가능':'');
    else if(e.type==='liuSplash') detail='나머지 적 공격력 ×'+e.multiplier+' · 화상 '+e.power+'/'+e.count;
    else if(e.type==='keywords') detail=(e.rules||[]).map(keywordRuleText).join(' / ');
    else if(e.type==='buff') detail=(e.name||'')+' '+e.duration+'초 · '+Object.entries(e.mods||{}).map(([k,v])=>({attack:'공격력',speed:'공격 속도',damageTaken:'받는 피해',crit:'치명타',accuracy:'명중률',cooldown:'쿨다운',healing:'회복량'}[k]||k)+' '+(skillAddMods.includes(k)?(v>=0?'+':'')+Math.round(v*100)+'%p':'×'+v)).join(', ');
    else if(e.type==='removeBuff') detail=e.name||'전체';
    else if(e.type==='removeKeyword') detail=(e.keyword||'전체')+' '+(e.field||'all')+(e.amount!=null?' '+e.amount:'');
    else if(e.type==='stun'||e.type==='recovery') detail=e.seconds+'초';
    else if(e.type==='evade') detail=(e.count||1)+'회 / '+(e.duration||0)+'초';
    else if(e.type==='cooldown') detail=(e.seconds>0?'+':'')+e.seconds+'초 ('+(e.scope||'all')+')';
    else detail=[e.resource?({hp:'HP',sp:'SP',shield:'보호막'}[e.resource]||e.resource):'',e.amount,e.ratio!=null?'최대치 '+e.ratio*100+'%':'',e.lastDamageRatio!=null?'피해 ×'+e.lastDamageRatio:''].filter(x=>x!==undefined&&x!=='').join(' ');
    return [side,label,detail,(e.triggerKeywords?' · 기존 '+(Array.isArray(e.triggerKeywords)?e.triggerKeywords.join('·'):'피격형 키워드')+' 발동':''),(e.repeat>1?' · '+e.repeat+'회 반복':''),(e.delay?'('+e.delay+'초 후)':''),(e.chance!=null?'('+e.chance+'%)':'')].filter(Boolean).join(' ');
}

function skillEffectRows(e,prefix=''){
    const when=e.when?skillRuleRows({trigger:{event:'timer'},cd:0,costs:[],condition:e.when}).slice(1):[];
    const note=when.length?' ['+when.join(' / ')+']':'';
    const rows=[prefix+skillEffectText(e)+note];
    for(const r of e.keywordRules||[])rows.push(prefix+'명중: '+keywordRuleText(r));
    for(const f of e.onHit||[])rows.push(...skillEffectRows(f,prefix+'명중: '));
    for(const f of e.onMiss||[])rows.push(...skillEffectRows(f,prefix+'불발: '));
    return rows;
}

// 전투 내 저장 가능한 스킬 인스턴스. 동일 장비 ID의 스킬은 공유 (양손 중복 발동 방지).
function skillOwner(b,x) {return x.owner==='enemy'?b.q:b.p;}
function skillOpponent(b,x) {return x.owner==='enemy'?b.p:b.q;}
function skillCooldownFactor(b,x) {
    const u=skillOwner(b,x);
    return Math.max(.1,skillMod(b,u,'cooldown',u===b.p?(b.attributes?.cd||1):1));
}
function initSkillRuntime(b) {
    if(b.skillEngineVersion===1) return;
    const old=b.skills||[], player=[], enemy=[];
    for(const id of [...new Set(b.loadout||[])]) {
        if(id==='loyaltyChain' && !(b.chainCounter || chainGuard())) continue;
        for(const spec of skillDefs(gear[id])) {
            const x={id,owner:'player',key:id+':'+spec.key,spec,uses:0,events:0,ready:0};
            x.ready=(spec.trigger.event==='start'?0:(spec.firstDelay??spec.cd))*skillCooldownFactor(b,x);
            const prev=old.find(y=>y.id===id && !y.spec);
            if(prev&&spec.key==='0'){x.ready=prev.ready??x.ready;x.uses=prev.uses||(prev.used?1:0);}
            player.push(x);
        }
    }
    for(const spec of skillDefs(enemies[b.id])) {
        const x={id:b.id,owner:'enemy',key:b.id+':'+spec.key,spec,uses:0,events:0,ready:0};
        x.ready=(spec.trigger.event==='start'?0:(spec.firstDelay??spec.cd))*skillCooldownFactor(b,x);
        enemy.push(x);
    }
    b.skills=player;b.foeSkills=enemy;b.skillQueue=[];b.skillEngineVersion=1;
    b.skillStarted=b.time>0;
}
function allSkillEntries(b) {initSkillRuntime(b);return [...b.skills,...b.foeSkills];}
function skillSpent(x){return x.spec.maxUses!=null&&x.uses>=x.spec.maxUses;}

// 버프는 원래 능력치를 덮어쓰지 않는다. 공격/공속/받는 피해/쿨다운/회복은 배율,
// crit/accuracy는 확률 가산(0.1 = 10%p). 기간이 지나면 자동 제거.
const skillAddMods=['crit','accuracy'];
function activeSkillBuffs(b,u) {return (u.skillBuffs||[]).filter(a=>a.until>b.time);}
function skillMod(b,u,key,base) {
    if(!b)return base;
    for(const a of activeSkillBuffs(b,u)) {
        const v=a.mods?.[key];
        if(Number.isFinite(v)) base=skillAddMods.includes(key)?base+v*(a.stacks||1):base*Math.pow(v,a.stacks||1);
    }
    return base;
}
function skillLocked(b,u) {return (u.skillLockUntil||0)>b.time;}
function skillEvasion(b,u) {
    if((u.skillEvadeUntil||0)<=b.time || !u.skillEvade) return false;
    u.skillEvade--;fx(b,u,'회피','stagger');blog(b,(u===b.p?'아군':'적')+' · 회피');return true;
}
function skillCondition(c,b,u,v,event={}) {
    if(!c)return true;
    if(c.liuEmotionAbove!=null&&(u!==b.p||(b.liuEmotion||0)<c.liuEmotionAbove))return false;
    if(c.all&&!c.all.every(q=>skillCondition(q,b,u,v,event)))return false;
    if(c.any&&!c.any.some(q=>skillCondition(q,b,u,v,event)))return false;
    if(c.not&&skillCondition(c.not,b,u,v,event))return false;
    if(!keywordCondition(c,u,v))return false;
    for(const [prefix,a] of [['self',u],['target',v]]){
        if(c[prefix+'HpAbove']!=null&&a.hp/a.max<c[prefix+'HpAbove'])return false;
        if(c[prefix+'SpAbove']!=null&&a.sp/(a.spMax||100)<c[prefix+'SpAbove'])return false;
        if(c[prefix+'ShieldBelow']!=null&&(a.shield||0)>c[prefix+'ShieldBelow'])return false;
        if(c[prefix+'ShieldAbove']!=null&&(a.shield||0)<c[prefix+'ShieldAbove'])return false;
        if(c[prefix+'Stunned']!=null&&(a.stun>0)!==c[prefix+'Stunned'])return false;
        if(c[prefix+'Buff']&& !activeSkillBuffs(b,a).some(q=>q.name===c[prefix+'Buff']))return false;
        if(c[prefix+'GaugeAbove']!=null&&a.gauge<c[prefix+'GaugeAbove'])return false;
    }
    if(c.timeAbove!=null&&b.time<c.timeAbove)return false;
    if(c.timeBelow!=null&&b.time>c.timeBelow)return false;
    if(c.damageAtLeast!=null&&(event.damage||0)<c.damageAtLeast)return false;
    if(c.critical!=null&&!!event.critical!==c.critical)return false;
    if(c.damageType&&event.damageType!==c.damageType)return false;
    if(c.keyword&&event.keyword!==c.keyword)return false;
    if(c.weapon&&event.weapon!==c.weapon)return false;
    if(c.lastHit!=null&&!!event.connected!==c.lastHit)return false;
    return true;
}

// 비용을 합산하고 모두 지불 가능할 때만 소비. HP 비용으로 스스로 사망시키지 않는다.
function skillCostPlan(u,costs) {
    const plan={};
    for(const c of costs||[]){
        const amount=Math.max(0,Math.floor(Number(c.amount)||0));
        if(!amount)continue;
        if(c.resource==='hp'||c.resource==='sp')plan[c.resource]=(plan[c.resource]||0)+amount;
        else if(['power','count'].includes(c.resource)&&keywordNames.includes(c.keyword)) {
            const key=c.keyword+':'+c.resource;plan[key]=(plan[key]||0)+amount;
        }else return null;
    }
    for(const [key,n] of Object.entries(plan)){
        if(key==='hp'){if(u.hp<=n)return null;}
        else if(key==='sp'){if(u.sp<n)return null;}
        else {const [k,f]=key.split(':');if((u.k[k]?.[f]||0)<n)return null;}
    }
    return plan;
}
function paySkillCosts(b,u,plan) {
    for(const [key,n] of Object.entries(plan)){
        if(key==='hp'||key==='sp'){u[key]-=n;if(key==='hp')cinqJudge(b,u);}
        else {const [k,f]=key.split(':');u.k[k][f]-=n;}
    }
    for(const [k,v] of Object.entries(u.k))if(keywordEmpty(k,v))delete u.k[k];
    if(Object.keys(plan).length)blog(b,(u===b.p?'아군':'적')+' · 소모 '+Object.entries(plan).map(([k,n])=>k+' '+n).join(' / '));
}
function skillReady(b,x,event={}) {
    const k=x.spec||normalizeSkill(gear[x.id]?.skill||{}),u=skillOwner(b,x),v=skillOpponent(b,x);
    return !b.done&&!b.paused&&u.hp>0&&v.hp>0&&(!u.stun||k.duringStun)&&!x.pending&&!skillSpent({...x,spec:k,uses:x.uses||0})&&
        b.time+1e-6>=(x.ready||0)&&skillCondition(k.condition,b,u,v,event)&&!!skillCostPlan(u,k.costs);
}

// Event source is basic, skill, or status. Reactions use basic by default; source:'any' permits chaining.
// Recursion bounded, and a reaction has a minimum cooldown of 0.15 combat seconds.
function emitSkillEvent(b,u,event,ctx={}) {
    if(b.done||!u.hp||b._skillDepth>=4)return;
    if(b.training&&!b.reactiveTraining&&u===b.q)return;
    const entries=allSkillEntries(b).filter(x=>skillOwner(b,x)===u&&x.spec.trigger.event===event).sort((a,z)=>z.spec.priority-a.spec.priority);
    b._skillDepth=(b._skillDepth||0)+1;
    try{
        for(const x of entries){
            const t=x.spec.trigger, source=ctx.source||'basic';
            if(!['start','cast','enemyCast','status','keywordApplied','keywordInflicted'].includes(event) && (t.source||'basic')!=='any'&&(t.source||'basic')!==source)continue;
            if(t.source&&t.source!=='any'&&t.source!==source)continue;
            if(t.keyword&&ctx.keyword!==t.keyword)continue;
            if(t.weapon==='own'&&ctx.weapon!==x.id)continue;
            if(t.weapon&&t.weapon!=='own'&&ctx.weapon!==t.weapon)continue;
            x.events=(x.events||0)+1;
            if(t.every&&x.events%Math.max(1,Math.floor(t.every)))continue;
            if(!skillReady(b,x,ctx)||!skillRoll(t.chance))continue;
            castSkill(b,x,ctx,true);
            if(!u.hp||!skillOpponent(b,x).hp||b.done)break;
        }
    }finally{b._skillDepth--;}
}
function skillRoll(chance=100) {return chance>=100||(chance>0&&Math.random()*100<chance);}
function skillAttemptEvents(b,u,v,ctx,connected,damage=0,critical=false,blocked=false,evaded=false) {
    const e={...ctx,connected,damage,critical};
    if(connected){
        emitSkillEvent(b,u,'hit',e);
        if(critical)emitSkillEvent(b,u,'crit',e);
        if(damage>0)emitSkillEvent(b,v,'damaged',e);
        if(blocked)emitSkillEvent(b,v,'blocked',e);
    } else {
        emitSkillEvent(b,u,'miss',e);
        if(evaded)emitSkillEvent(b,v,'evade',e);
    }
    emitSkillEvent(b,u,'attack',e);
}
function skillStatusEvent(b,u,keyword,damage=0) {
    emitSkillEvent(b,u,'status',{source:'status',keyword,damage});
}

// Skill effects are ordered and can schedule later hits. All pending jobs use battle time (save-safe).
function enqueueSkill(b,x,delay,effects,ctx={},interruptible=false) {
    (b.skillQueue??=[]).push({at:b.time+Math.max(0,delay),owner:x.owner,key:x.key,effects,ctx,interruptible});
}
function skillValue(e,u,v,ctx) {
    return Math.max(0,(Number(e.amount)||0)+(Number(e.ratio)||0)*u.max+
        (Number(e.lastDamageRatio)||0)*(ctx.damage||0)+(Number(e.maxHpRatio)||0)*v.max+
        (Number(e.missingHpRatio)||0)*(v.max-v.hp));
}
function skillHealth(b,u,n) {
    const d=Math.min(u.max-u.hp,Math.max(0,Math.round(skillMod(b,u,'healing',n)*(u===b.q&&u.k.화상 ? .2 : 1))));
    if(d){u.hp+=d;fx(b,u,'+'+d,'skill');blog(b,'회복 · '+d);}
    return d;
}
function skillTarget(e,u,v) {
    if(e.target==='self')return u;
    if(e.target==='enemy')return v;
    return ['damage','stun','removeKeyword'].includes(e.type)?v:u;
}
function skillDamage(b,x,e,ctx) {
    const u=skillOwner(b,x),v=skillOpponent(b,x);
    if(b.done||!u.hp||!v.hp)return;
    const damageType=e.damageType||'타격', source={source:'skill',weapon:x.id,damageType,skill:x.key};
    emitSkillEvent(b,u,'beforeAttack',source);
    if(b.done||!u.hp||!v.hp)return;
    const miss=evaded=>{skillAttemptEvents(b,u,v,source,false,0,false,false,evaded);runSkillEffects(b,x,e.onMiss||[],{...ctx,...source,connected:false,damage:0});};
    if(!e.accurate&&!attackConnects(b,u,v))return miss(false);
    emitSkillEvent(b,v,'targeted',source);
    if(b.done||!u.hp||!v.hp)return;
    if(skillEvasion(b,v))return miss(true);
    let guard=1;
    if(u===b.q){
        if(v.thyrsusEvade){v.thyrsusEvade=0;fx(b,v,'회피','stagger');return miss(true);}
        const g=chrysoDefend(b);if(g===0)return miss(true);if(g!=null)guard=g;
    }
    emitSkillEvent(b,u,'beforeHit',source);
    if(b.done||!u.hp||!v.hp)return;
    let n=skillValue(e,u,v,ctx)+(Number(e.multiplier)||0)*(u===b.p?(gear[x.id]?.atk||gear[b.weapons?.[0]]?.atk||1):enemies[b.id].atk);
    if(!e.legacyFixed&&e.scale!==false)n*=u===b.p?attackBonus(b)*weaponHandling(gear[x.id],b.stats)*directiveMultiplier(b,x.id)*ringMultiplier(b,damageType):enemyPower(b)*(b.attributes.enemy||1)*100/(100+b.defense);
    const crit=e.critical&&Math.random()<skillCritChance(b,u);
    if(crit){n*=1.6;if(u.k.호흡)consume(u,'호흡');}
    const oldShield=v.shield||0;
    const d=hurt(b,v,n*guard*(e.ignoreResist?1:resist(b,v,damageType)),'skill');
    battleImpact(b,u,v,damageType,!!crit,true,{skill:true,weapon:x.id});
    blog(b,x.spec.name+' · '+(crit?'치명타 ':'')+d+' 피해');
    if(b.done)return;
    if(e.triggerKeywords&&v.hp)triggerHitKeywords(b,v,e.triggerKeywords);
    if(e.keywordRules?.length)applyKeywordRules(b,u,v,e.keywordRules,'skill:'+x.key,{normal:false});
    if(u===b.q)chainRetaliate(b,d);
    const hit={...ctx,...source,damage:d,connected:true,critical:!!crit};
    runSkillEffects(b,x,e.onHit||[],hit);
    if(u===b.p)liuOnHit(b,x.id,v);
    skillAttemptEvents(b,u,v,source,true,d,!!crit,guard<1||oldShield>(v.shield||0));
}
function skillCritChance(b,u) {return Math.min(1,Math.max(0,skillMod(b,u,'crit',(u===b.p?(b.mods?.crit||0):0)+(u.k.호흡?.power||0)*.05)));}

function runSkillEffects(b,x,effects,ctx={}) {
    const u=skillOwner(b,x),v=skillOpponent(b,x);
    for(const e of effects||[]){
        if(b.done||!u.hp||(!v.hp&&!(e.type==='liuSplash'&&ctx.connected)))break;
        if(!skillCondition(e.when,b,u,v,ctx)||!skillRoll(e.chance))continue;
        if(e.delay>0){enqueueSkill(b,x,e.delay,[{...e,delay:0,chance:100,when:undefined}],ctx,!!e.interruptible);continue;}
        // 회복/보호막/키워드 등 모든 효과를 지정 간격으로 반복 가능.
        if(e.repeat>1){
            const repeat=Math.min(30,Math.floor(e.repeat)),interval=Math.max(.05,Number(e.interval)||1);
            for(let i=1;i<repeat;i++)enqueueSkill(b,x,interval*i,[{...e,repeat:1,delay:0}],ctx,!!e.interruptible);
        }
        const t=skillTarget(e,u,v);
        switch(e.type){
            case 'damage': {
                const count=Math.max(1,Math.min(30,Math.floor(e.hits||1))),single={...e,hits:1,delay:0};
                skillDamage(b,x,single,ctx);
                for(let i=1;i<count;i++){
                    if(e.interval>0)enqueueSkill(b,x,e.interval*i,[single],ctx,e.interruptible!==false);
                    else skillDamage(b,x,single,ctx);
                }
                break;
            }
            case 'heal': skillHealth(b,t,skillValue(e,t,v,ctx));break;
            case 'spirit': t.sp=Math.max(0,Math.min(t.spMax,t.sp+Math.round((e.amount||0)+(e.ratio||0)*t.spMax)));fx(b,t,'SP '+(e.amount||'변화'),'skill');break;
            case 'resource': {
                const key=e.resource;
                if(key==='shield'){t.shield=Math.max(0,Math.min(Math.round(t.max*.5),(t.shield||0)+Math.round(e.amount||0)));}
                else if(key==='hp'||key==='sp'){
                    const cap=key==='hp'?t.max:t.spMax,delta=Math.round((e.amount||0)+(e.ratio||0)*cap);
                    if(key==='hp'&&delta<0&&b.training&&t===b.q) {b.damageTotal=(b.damageTotal||0)-delta;(b.damageWindow??=[]).push([b.time,-delta]);}
                    else {t[key]=Math.max(0,Math.min(cap,t[key]+delta));if(key==='hp')cinqJudge(b,t);}
                }
                break;
            }
            case 'shield': t.shield=Math.min(Math.round(t.max*(e.capRatio??.5)),(t.shield||0)+Math.round(skillValue(e,t,v,ctx)));fx(b,t,'보호막 '+t.shield,'skill');break;
            case 'liuSplash': liuSplash(b,x,e);break;
            case 'keywords': applyKeywordRules(b,u,v,e.rules||[],'skill:'+x.key+':'+(e.key||'effect'),{normal:false});break;
            case 'removeKeyword':
                for(const k of (e.keyword==='debuffs'?['출혈','화상','진동','파열','침잠']:e.keyword==='all'?Object.keys(t.k):[e.keyword])){
                    const a=t.k[k];if(!a)continue;
                    if(!e.field||e.field==='all')delete t.k[k];
                    else if(['power','count'].includes(e.field)){a[e.field]-=Math.max(0,e.amount||0);if(keywordEmpty(k,a))delete t.k[k];}
                }
                break;
            case 'stun': t.stun=Math.max(t.stun||0,Math.max(0,e.seconds||0));break;
            case 'buff': {
                const list=t.skillBuffs??=[],key=x.key+':'+(e.key||e.name||'buff'),old=list.find(a=>a.key===key&&a.until>b.time);
                if(old){old.until=b.time+Math.max(0,e.duration||0);old.mods=e.mods||{};old.stacks=e.stack?Math.min(e.maxStacks||3,(old.stacks||1)+1):1;}
                else list.push({key,name:e.name||x.spec.name,until:b.time+Math.max(0,e.duration||0),mods:e.mods||{},stacks:1});
                break;
            }
            case 'removeBuff': t.skillBuffs=(t.skillBuffs||[]).filter(a=>e.name&&a.name!==e.name);break;
            case 'gauge': {
                const change=a=>Math.max(0,Math.min(1,a+(e.amount||0)));
                if(t===b.p&&b.weaponGauges){b.weaponGauges=b.weaponGauges.map(change);t.gauge=Math.max(...b.weaponGauges);}
                else t.gauge=change(t.gauge||0);
                break;
            }
            case 'cooldown': for(const a of allSkillEntries(b))if(skillOwner(b,a)===t&&a!==x&&(e.scope!=='own'||a.id===x.id))a.ready=Math.max(b.time,a.ready+(e.seconds||0));break;
            case 'evade': t.skillEvade=Math.min(10,(t.skillEvadeUntil>b.time?t.skillEvade||0:0)+Math.max(0,e.count||1));t.skillEvadeUntil=b.time+(e.duration||3);break;
            case 'recovery': u.skillLockUntil=Math.max(u.skillLockUntil||0,b.time+(e.seconds||0));if(u===b.q)enemyState(b).coolUntil=Math.max(enemyState(b).coolUntil,b.time+(e.seconds||0));break;
            case 'directive': (b.directiveBoost??={})[x.id]=(b.directiveBoost[x.id]||0)+(e.amount||0);blog(b,'지령 · '+x.uses+'/'+(x.spec.maxUses||'∞'));break;
            case 'log': blog(b,String(e.text||''));break;
        }
    }
}
function castSkill(b,x,event={},fromTrigger=false) {
    // Legacy external calls are accepted only for the old reaction API.
    if(!x.spec){const spec=normalizeSkill(gear[x.id]?.skill||{});if(!gear[x.id]?.skill)return false;x.spec=spec;x.key=x.id+':'+spec.key;x.owner='player';x.uses=x.uses||0;}
    if(event===true){event={source:'basic'};fromTrigger=true;}
    const k=x.spec,u=skillOwner(b,x),v=skillOpponent(b,x);
    if(!fromTrigger&&!['manual','timer'].includes(k.trigger.event))return false;
    if(!skillReady(b,x,event))return false;
    const costs=skillCostPlan(u,k.costs);if(!costs)return false;
    paySkillCosts(b,u,costs);
    x.uses=(x.uses||0)+1;x.used=true;
    x.ready=b.time+Math.max(.15,k.cd*skillCooldownFactor(b,x));
    if(k.windup>0){
        x.pending={at:b.time+k.windup,ctx:event};
        if(k.lockAttack)u.skillLockUntil=Math.max(u.skillLockUntil||0,x.pending.at);
        blog(b,k.name+' · 준비 '+k.windup+'초');
        releaseSkillWindup(b,x);
    }else finishSkill(b,x,event);
    return true;
}
function finishSkill(b,x,ctx) {
    const k=x.spec,u=skillOwner(b,x),v=skillOpponent(b,x);
    delete x.pending;releaseClearWindup(x);
    if(!u.hp||!v.hp||b.done)return;
    blog(b,(u===b.p?'고유 스킬 · ':'적 고유 스킬 · ')+k.name);
    if(u===b.p)weaponSkillEffect(b,k.name,k,x.id);else enemySkillEffect(b,k.name,0,k,x.id);
    runSkillEffects(b,x,k.effects,ctx);
    emitSkillEvent(b,u,'cast',{source:'skill',skill:x.key,weapon:x.id});
    emitSkillEvent(b,v,'enemyCast',{source:'skill',skill:x.key,weapon:x.id});
}
function skillStart(b) {
    initSkillRuntime(b);if(b.skillStarted)return;b.skillStarted=true;
    emitSkillEvent(b,b.p,'start',{source:'start'});
    emitSkillEvent(b,b.q,'start',{source:'start'});
}
function skillTick(b) {
    initSkillRuntime(b);skillStart(b);
    for(const u of [b.p,b.q])if(u.skillBuffs)u.skillBuffs=activeSkillBuffs(b,u);
    for(const x of allSkillEntries(b)){
        if(b.done||!b.p.hp||!b.q.hp)break;
        if(x.owner==='enemy'&&b.training&&!b.reactiveTraining)continue;
        const u=skillOwner(b,x),k=x.spec;
        if(x.pending){
            if(k.interruptible&&u.stun>0){delete x.pending;releaseClearWindup(x);u.skillLockUntil=b.time;blog(b,k.name+' · 경직으로 시전 취소');}
            else if(b.time+1e-6>=x.pending.at)finishSkill(b,x,x.pending.ctx);
        }
    }
    const jobs=b.skillQueue||[], remaining=[];
    b.skillQueue=remaining;
    for(const j of jobs.sort((a,z)=>a.at-z.at)){
        const x=allSkillEntries(b).find(y=>y.key===j.key&&y.owner===j.owner);
        if(!x||!skillOwner(b,x).hp||b.done)continue;
        if(j.interruptible&&skillOwner(b,x).stun>0){blog(b,x.spec.name+' · 후속 타격 취소');continue;}
        if(j.at>b.time+1e-6){remaining.push(j);continue;}
        runSkillEffects(b,x,j.effects,j.ctx);
    }
    for(const x of allSkillEntries(b).sort((a,z)=>z.spec.priority-a.spec.priority)){
        if(b.done||!b.p.hp||!b.q.hp)break;
        if(x.owner==='enemy'&&b.training&&!b.reactiveTraining)continue;
        if(x.spec.trigger.event==='timer'&&skillReady(b,x)){
            if(skillRoll(x.spec.trigger.chance))castSkill(b,x,{},true);
            else x.ready=b.time+Math.max(.15,x.spec.cd*skillCooldownFactor(b,x));
        }
    }
}

// 스킬 배열에서 부여 규칙만 추출 (기존 키워드 미리보기와 연결).
function skillKeywordRules(spec) {
    const collect=effects=>(effects||[]).flatMap(e=>[
        ...(e.keywordRules||[]),...(e.type==='keywords'?e.rules||[]:[]),
        ...collect(e.onHit),...collect(e.onMiss)
    ]);
    return collect(spec.effects);
}

// 개발자 입력용 구조 검사. 실제로 지원하는 종류만 허용하고 오타를 알린다.
function validateSkillDefinition(raw) {
    if(!raw||typeof raw!=='object'||Array.isArray(raw)||typeof raw.name!=='string'||!raw.name.trim())throw Error('name을 문자열로 지정하세요.');
    const k=normalizeSkill(raw);
    if(!Object.hasOwn(skillEventNames,k.trigger.event))throw Error('지원하지 않는 발동 시점: '+k.trigger.event);
    if(!Array.isArray(k.effects)||!k.effects.length)throw Error('effects 배열에 효과를 하나 이상 작성하세요.');
    function check(list){
        if(!Array.isArray(list))throw Error('효과는 배열이어야 합니다.');
        for(const e of list){
            if(!e||!Object.hasOwn(skillEffectNames,e.type))throw Error('지원하지 않는 효과: '+e?.type);
            for(const key of ['amount','multiplier','ratio','seconds','duration','delay','hits','repeat','interval','chance','lastDamageRatio','maxHpRatio','missingHpRatio'])if(e[key]!=null&&!Number.isFinite(e[key]))throw Error(e.type+'의 '+key+'는 숫자여야 합니다.');
            if(e.onHit)check(e.onHit);
            if(e.onMiss)check(e.onMiss);
        }
    }
    check(k.effects);return k;
}
