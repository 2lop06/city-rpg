// Equipment definitions: effects are data, not item-specific combat branches.
const skill=(name,cd,mode,description,fx,condition={},once=false)=>({name,cd,mode,description,fx,condition,once});
const passive=(name,description,mods)=>({name,description,mods});
Object.assign(gear,{
 charm:{name:'응급 보호 장치',price:9000,slot:'accessory',passive:passive('충격 완화','받는 피해 8% 감소',{damageTaken:.92}),skill:skill('응급 차폐',12,'conditional','전투 체력 40% 이하에서 보호막 18', {shield:18},{hpBelow:.4},true)},
 lens:{name:'정밀 조준 렌즈',price:11000,slot:'accessory',passive:passive('정밀 조준','치명타 확률 +10%', {crit:.1})},
 reflex:{name:'반사 신경 강화 시술',price:18000,slot:'implant',passive:passive('가속 신경','공격 속도 15% 증가',{speed:1.15})},
 egoCore:{name:'의지의 형상',slot:'ego',price:0,skill:skill('의지의 일격',8,'manual','정신력 12 소모, 30 피해',{damage:30,spCost:12})}
});
for(const id of ['knife','blade','hammer','fire','shock','rapier','mind'])gear[id].slot='weapon';
for(const id of ['coat','armor'])gear[id].slot='armor';gear.implant.slot='implant';
Object.assign(gear.blade,{passive:passive('예리한 날','출혈 부여 위력 +1',{bleed:1}),skill:skill('연속 절단',6,'auto','참격 24 피해 및 출혈 4',{damage:24,type:'참격',kw:'출혈',power:4})});
Object.assign(gear.hammer,{passive:passive('중량 충격','진동 부여 위력 +2',{tremor:2}),skill:skill('분쇄',8,'auto','타격 38 피해 및 진동 6',{damage:38,type:'타격',kw:'진동',power:6})});
Object.assign(gear.fire,{passive:passive('잔열','화상 부여 위력 +2',{burn:2}),skill:skill('열 폭발',7,'auto','참격 22 피해 및 화상 6',{damage:22,type:'참격',kw:'화상',power:6})});
Object.assign(gear.shock,{passive:passive('전력 순환','공격 속도 10% 증가',{speed:1.1}),skill:skill('과전류',7,'conditional','충전 6 소모, 타격 32 피해 및 경직 1초',{damage:32,type:'타격',charge:6,stun:1},{charge:6})});
Object.assign(gear.rapier,{passive:passive('정교한 찌르기','치명타 확률 +8%',{crit:.08}),skill:skill('관통 연격',5,'auto','관통 20 피해 및 파열 4',{damage:20,type:'관통',kw:'파열',power:4})});
Object.assign(gear.mind,{passive:passive('정신 차폐','침잠 피해 배율 0.6',{res:{침잠:.6}}),skill:skill('정신 파동',7,'auto','타격 18 피해 및 침잠 5',{damage:18,type:'타격',kw:'침잠',power:5})});
Object.assign(gear.armor,{passive:passive('충격 흡수','받는 피해 10% 감소',{damageTaken:.9}),skill:skill('긴급 방호',10,'conditional','전투 체력 50% 이하에서 보호막 25',{shield:25},{hpBelow:.5})});
gear.implant.passive=passive('강화 근육','공격력 +5',{attack:5});
function mods(){const m={attack:0,crit:0,speed:1,damageTaken:1,burn:0,bleed:0,tremor:0,res:{}};for(const id of equipped()){const p=gear[id].passive?.mods||{};for(const k of ['attack','crit','burn','bleed','tremor'])m[k]+=p[k]||0;for(const k of ['speed','damageTaken'])m[k]*=p[k]??1;for(const [k,v] of Object.entries(p.res||{}))m.res[k]=(m.res[k]??1)*v}return m}
function itemDetails(g){return [...compatibilityDetails(g),...requirementDetails(g),...Object.entries(g.stats||{}).map(([k,v])=>statNames[k]+" +"+v),g.atk&&g.slot==='weapon'?`공격력 ${g.atk} · ${g.type} · ${rates[Object.keys(gear).find(k=>gear[k]===g)]||1}회/초`:null,g.def?`방어력 ${g.def}`:null,g.kw?`기본 공격: ${g.kw}`:null,g.passive?`패시브 — ${g.passive.name}: ${g.passive.description}`:null,g.skill?`스킬 — ${g.skill.name} (${g.skill.cd}초 / ${ {auto:'자동',manual:'수동',conditional:'조건부'}[g.skill.mode]}${g.skill.once?' / 전투당 1회':''}): ${g.skill.description}`:null].filter(Boolean)}
function initSkills(b){b.loadout=equipped();b.mods=mods();b.skills=b.loadout.filter(id=>gear[id].skill).map(id=>({id,ready:gear[id].skill.cd*b.attributes.cd,used:false}));b.p.shield=0;}
function skillReady(b,x){const g=gear[x.id].skill,c=g.condition,f=g.fx;return !b.done&&!b.paused&&b.p.stun<=0&&b.p.hp>0&&b.q.hp>0&&b.time+1e-6>=x.ready&&!(g.once&&x.used)&&(!c.hpBelow||b.p.hp/b.p.max<=c.hpBelow)&&(!c.charge||(b.p.k.충전?.power||0)>=c.charge)&&b.p.sp>=(f.spCost||0)}
function castSkill(b,x){if(!skillReady(b,x))return false;const g=gear[x.id].skill,f=g.fx;x.ready=b.time+g.cd*b.attributes.cd;x.used=true;b.p.sp-=f.spCost||0;if(f.charge){b.p.k.충전.power-=f.charge;if(!b.p.k.충전.power)delete b.p.k.충전}blog(b,'고유 스킬 · '+g.name);if(f.shield){b.p.shield=Math.min(50,(b.p.shield||0)+f.shield);fx(b,b.p,'보호막 +'+f.shield,'skill')}if(f.damage){hurt(b,b.q,f.damage*(f.type?b.attributes.attackMultiplier*weaponHandling(gear[x.id],b.stats):1)*resist(b,b.q,f.type||'타격'),'skill');if(b.q.hp>0&&f.kw)applyKw(b,b.q,f.kw,f.power);if(f.stun)b.q.stun=Math.max(b.q.stun,f.stun)}outcome(b);return true}
function autoSkills(b){for(const x of b.skills){if(gear[x.id].skill.mode!=='manual')castSkill(b,x);if(b.done)return}}
function skillPanel(b,parent){const box=el('div',null,parent,'skill-panel');el('strong','장비 고유 스킬',box);const entries=b.skills.map(x=>{const g=gear[x.id].skill,card=el('div',null,box,'skill-card');const button=el('button',g.name,card);button.title=g.description;button.onclick=()=>{if(g.mode==='manual'){castSkill(b,x);save();updateBattle(b)}};const label=el('small','',card);const track=el('div',null,card,'meter gold');const fill=el('div',null,track);return {x,g,button,label,fill}});if(!entries.length)el('p','장착된 고유 스킬 없음',box,'muted');return entries}
function updateSkills(b){for(const {x,g,button,label,fill} of view.skills||[]){const left=Math.max(0,x.ready-b.time);const spent=g.once&&x.used;button.disabled=g.mode!=='manual'||!skillReady(b,x);label.textContent=spent?'사용 완료':`${{auto:'자동',manual:'수동',conditional:'조건부'}[g.mode]} · ${left>0?left.toFixed(1)+'초':skillReady(b,x)?'준비 완료':'조건 대기'}`;fill.style.width=(spent?0:Math.max(0,1-left/(g.cd*b.attributes.cd))*100)+'%'}}
