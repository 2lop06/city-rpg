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
// Descriptions are narrative only; combat data remains unchanged.
const equipmentDescriptions={knife:'날이 무뎌지고 손잡이가 닳은 단검. 뒷골목에서 어렵지 않게 구할 수 있다.',blade:'공방에서 제작한 균형 잡힌 장검. 날의 예리함을 유지하기 쉽다.',hammer:'충격을 집중시키는 무거운 망치.',fire:'칼날에 열을 공급하여 베인 자리에 열상을 남기는 검.',shock:'전력을 축적해 충격을 방출하는 곤봉.',rapier:'좁은 틈을 찌르기에 적합한 가늘고 긴 검.',mind:'상대의 정신을 교란하는 파동을 방출하는 무기.',syncBlade:'의체의 구동 신호에 맞춰 진동하는 칼날.',neuralKnife:'의수의 신경 접속부와 연동되는 단검.',impactCannon:'의체의 힘으로 반동을 감당하는 대형 충격포.',powerBlade:'의체의 동력을 공급받아 작동하는 전격검.',bioBlade:'생체 신호에 반응하는 칼날. 일반 신체나 강화 시술을 받은 손으로 사용한다.',gradeWeapon1:'숙련된 해결사를 위해 제작된 정예 공방의 장검.',gradeWeapon2:'고강도 소재와 정밀한 가공을 적용한 상급 장검.',gradeWeapon3:'최상급 공방의 기술을 집약한 양손 장검.',thumbMusket:'엄지 솔다토에게 지급되는 제식 총검.',thumbCarbine:'기동성을 중시한 엄지의 제식 단총.',thumbRifle:'정밀한 사격을 위한 엄지의 제식 장총.',thumbHeavy:'강력한 화력을 위한 엄지의 중총.',indexSword:'지령을 집행하는 수행자에게 지급되는 검.',indexRapier:'정밀한 집행을 위한 검지의 세검.',indexGreat:'묵직한 일격을 위한 검지의 대검.',indexTwin:'빠른 연속 공격에 적합한 검지의 곡검.',ringWeapon:'작품의 제작과 재료의 가공에 쓰이는 약지의 도구.',grudgeTattoo:'가족의 원한을 몸에 새기는 중지의 강화 시술.',loyaltyChain:'공격과 방호에 모두 활용되는 중지의 사슬.'};
for(const [id,description] of Object.entries(equipmentDescriptions))if(gear[id]&&!gear[id].description)gear[id].description=description;
for(const [id,g] of Object.entries(gear))if(g.slot==='weapon'&&!g.description)g.description=g.factionIssue?'소속의 과업을 수행하기 위해 계승되거나 지급되는 무기.':`${g.type||'전투'}에 사용되는 무기.`;
gear.grudgeTattoo.lore='가족이 입은 상처는 그 가족만의 것이 아니다.\n장부에 적힌 이름이 하나씩 지워질 때마다, 몸에 새겨진 원한은 더욱 깊어진다.\n아물어 사라진 상처도, 세월에 잊힌 얼굴도 이 문신은 기억한다.\n가족의 원한을 잊지 않겠다는 약속은 살갗 아래에 남는다.';
gear.loyaltyChain.lore='사슬의 고리 하나하나는 서로를 붙들고 있다.\n어느 하나가 끊어진다면 그 빈자리는 모든 고리에 전해진다.\n가족을 향한 일격을 막아내고, 가족에게 남겨진 상처를 되돌려준다.\n그것이 사슬을 쥔 손이 기억해야 할 의리다.';
