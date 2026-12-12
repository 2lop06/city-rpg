// v1.40.5: equipment-based combat budget, nominal neutral TTK 15 seconds.
const balanceHP=[300,450,750,1000,2000];
function attackBonus(b){return b.attributes.attackMultiplier+(b.mods.attackMultiplier||0);}
function directiveMultiplier(b,id){return 1+(b.directiveBoost?.[id]||0);}
function revengeBalance(t){const hp=t.balanceVersion?t.hp:([0,150,300,450,750,2000][t.risk]||300);return {hp,atk:Math.round(hp/15/(t.rate||1))};}
function syncBalance(){
 const r=s.life.social.rank||0, n=directiveSuccesses();
 const weapons={unarmed:6,knife:5,blade:12,hammer:32,fire:10,shock:10,rapier:7,mind:14,syncBlade:18,neuralKnife:10,impactCannon:85,powerBlade:22,bioBlade:16};
 for(const [id,atk] of Object.entries(weapons))gear[id].atk=atk;
 const hp={coat:20,pants:30,helmet:40,armor:160,fullArmor:400,nestCoat:260,fullBody:350,arm:50,legs:60,implant:20};
 for(const [id,v] of Object.entries(hp))gear[id].combat={...gear[id].combat,hp:v};
 for(const [id,v] of Object.entries({coat:2,pants:3,helmet:5,armor:12,fullArmor:30,nestCoat:20}))gear[id].def=v;
 // Issued uniforms supply the rank's reference HP, not rank itself.
 for(const [id,target] of Object.entries({thumbUniform:[300,750,2000][r]||300,indexUniform:[300,1000,2000][r]||300,ringSuit:[300,750,2000][r]||300})){
  gear[id].combat={...gear[id].combat,hp:target-100};gear[id].def=Math.round(target/30);
 }
 gear.indexUniform.combat.hp+=Math.round(gear.indexUniform.combat.hp*.15*Math.min(1,n/([60,160,160][r]||60)));gear.indexUniform.modeDescription='지령 수행 '+n+'회 · 최대 전투 체력 추가 성장 15%';
 for(const [id,p] of Object.entries(issueProfiles)){
  const g=gear[id];if(id.startsWith('thumb')){const target=[20,50,133.3][r]||20;const shot=Math.round(target*.25*p[3]);g.atk=Math.round(target*.75/p[2]);g.skill=skill('제식 사격',p[3],'auto',`관통 ${shot} 피해`,{damage:shot,type:'관통'});}
  else{const target=[20,66.7,133.3][r]||20;const progress=Math.min(1,n/([60,160,160][r]||60));g.atk=Math.round(target*(.55+.18*progress)/p[2]);g.modeDescription='지령 수행 '+n+'회 · 성장 반영 '+Math.round(progress*100)+'%';}
 }
 const chain=chainProfile(), target=[300,450,750,2000][r]||300;
 chain.atk=Math.round(target/15*.65/(2*chain.rate));chain.def=Math.round(target/45);gear.loyaltyChain.atk=chain.atk;gear.loyaltyChain.modeDescription=`손: 타격 ${chain.atk}, ${chain.rate}회/초 · 특수: 방어력 +${chain.def}, 피해 감소 ${Math.round(chain.reduce*100)}%`;
 gear.grudgeTattoo.combat={...gear.grudgeTattoo.combat,hp:target-100+(revengeState().points>=120?30:0)};
 for(const id of oracleIds)gear[id].atk=Math.round((id==='chrysolyre'?80:90)*(.8+.2*Math.min(1,n/160)));
 // 2000 HP / 15 s; 1.2 attacks/s, mean directive 1.25, card multiplier ~1.05, reserve 10 DPS.
 gear.thyrsus.atk=Math.round(78*(.8+.2*Math.min(1,n/160)));
 for(const [id,p] of Object.entries(starProfiles)){const g=gear[id];g.atk=Math.round(65/p[4]);if(g.skill){const damage=Math.round(20*p[7]);g.skill={...g.skill,description:`${p[3]} ${damage} 피해 · ${p[5]} 강화`,fx:{...g.skill.fx,damage}};}}
 // Ring special equipment adds no weapon attack; rank-issued weapon is separate.
 const rg=gear.ringWeapon;rg.atk=Math.round(([20,50,133.3][r]||20)*.82);if(s.life.social.member==='ring')s.items.ringWeapon=1;else if(!s.battle){delete s.items.ringWeapon;s.loadout=s.loadout.filter(x=>x.id!=='ringWeapon');}
 rg.type=({point:'관통',beast:'타격',body:'참격'})[ringState().school]||'참격';
 const fixed={thug:100,guard:150,agent:220,echo:300,iron:180,flame:180,shi:180,directiveCyborg:200,directiveExecutor:1000,index_blockade:250,index_blade:300,index_guard:400,index_executor:650,index_proxy:850,indexFirstTarget:500,thumbTraitor:750,thumbRebel:650,thumbGuard:500,starMission:1000};
 for(let i=0;i<6;i++)fixed['fixerEnemy'+i]=[80,150,300,600,1200,2500][i];for(const id of Object.keys(starProfiles))fixed['bearer_'+id]=1200;
 for(const [id,h] of Object.entries(fixed)){const e=enemies[id];if(e){e.hp=h;e.atk=Math.max(1,Math.round(h/15/(enemyRates[id]||1)));}}
}
gear.ringWeapon={name:'약지의 작업 도구',slot:'weapon',atk:14,type:'참격',price:0,factionIssue:true,placements:[['right','left']]};
// High-grade commercial equipment for fixers and non-faction builds.
for(const [i,h,dps,price] of [[1,500,33.3,90000],[2,1000,66.7,250000],[3,2500,166.7,800000]]){
 const w='gradeWeapon'+i,a='gradeArmor'+i;
 gear[w]={name:['','정예 공방 장검','상급 공방 장검','최상급 공방 장검'][i],slot:'weapon',type:'참격',atk:Math.round(dps*.85),price,placements:[['right','left']]};
 gear[a]={name:['','정예 전투복','상급 전투복','최상급 전투복'][i],slot:'armor',def:Math.round(h/40),price,placements:[['top','bottom','hat']],combat:{hp:h-100}};
 workshops.nestPrecision.items.push(w);workshops.nestCloth.items.push(a);
}
