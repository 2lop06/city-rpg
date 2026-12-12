// Rare Index terminal succession and Caduceus combat forms.
const oracleIds=['caduceus','thyrsus','chrysolyre'];
const oracleNames=['카두세우스','티르소스','크뤼소뤼르'];
const oracleChance=.001;
const caduceusForms=[['손도끼','참격',1,'출혈',.8],['스틸레토','관통',.8,'파열',.45],['바스타드 소드','참격',1.15,'출혈',1.05],['레이피어','관통',.9,'파열',.6],['망치','타격',1.25,'진동',1.3],['대검','참격',1.4,'출혈',1.55],['랜스','관통',1.3,'파열',1.4],['채찍','타격',.95,'출혈',.7],['대낫','참격',1.35,'침잠',1.2]];
const caduceusBurstTimes=caduceusForms.map((_,i)=>2*caduceusForms.slice(0,i+1).reduce((sum,f)=>sum+f[4],0)/caduceusForms.reduce((sum,f)=>sum+f[4],0));
const furiosoName='Furioso [Lacrimosa-Cresendo]';
for(let i=0;i<3;i++)gear[oracleIds[i]]={name:oracleNames[i],slot:'weapon',atk:25,type:'타격',price:0,factionIssue:true,placements:[['right','left']],skill:skill('지령',5,'auto','공격력 25% 증가 · 최대 5회',{directiveBoost:.25,maxUses:5}),modeDescription:i===0?'아홉 형태의 무작위 공격 · 모든 형태 사용 시 '+furiosoName+' 자동 발동':'신탁단말기 · 고유 기능은 추후 추가'};
function oracleState(){const o=s.life.oracle??={terminal:null};if(o.terminal==='aegis'){o.terminal='chrysolyre';if(s.items.aegis){s.items.chrysolyre=s.items.aegis;delete s.items.aegis;}for(const x of s.loadout)if(x.id==='aegis')x.id='chrysolyre';}return o;}
function oracleEligible(){return isIndex()&&s.life.social.rank===1&&directiveSuccesses()>50&&!oracleState().terminal;}
function oracleAdvance(){if(!oracleEligible()||Math.random()>=oracleChance)return false;start('oracle_offer_'+oracleIds[Math.floor(Math.random()*3)]);return true;}
function oracleGrant(id){if(!oracleEligible()||!oracleIds.includes(id))return false;oracleState().terminal=id;s.life.social.rank=2;record('검지 · 신탁대행자가 됨');journalAdd('검지 · 신탁대행자가 됨 · '+gear[id].name);return true;}
for(const id of oracleIds)put({id:'oracle_offer_'+id,title:'신탁단말기',story:'지령이 가리킨 장소에 봉인된 물건이 놓여 있다. 그 곁의 종이에는 '+gear[id].name+'이라는 이름과 함께 이를 지니라는 문장이 적혀 있다.',choices:[{text:'지령에 따라 단말기를 받는다',fx:{oracleGrant:id},result:'신탁단말기를 받았다.',activity:0}]});
function syncOracle(){const id=isIndex()&&s.life.social.rank===2?oracleState().terminal:null;for(const k of oracleIds){gear[k].atk=25+Math.floor(indexGrowth(2,directiveSuccesses()).applied/2);if(k===id)s.items[k]=1;else if(!s.battle){delete s.items[k];s.loadout=s.loadout.filter(x=>x.id!==k);}}}
function caduceusState(b){return b.caduceus??={next:Math.floor(Math.random()*9),used:[],bursts:0};}
function caduceusAttack(b,form){const [name,type,mult,kw]=caduceusForms[form];blog(b,'카두세우스 · '+name);attack(b,b.p,b.q,'caduceus',{type,mult,kw});}
function caduceusRate(b){return 1/caduceusForms[caduceusState(b).next][4];}
function caduceusNormal(b){const c=caduceusState(b),i=c.next;caduceusAttack(b,i);if(!b.p.hp||!b.q.hp)return;if(!c.used.includes(i))c.used.push(i);c.next=Math.floor(Math.random()*9);if(c.used.length===9){c.burst={elapsed:0,hit:0};c.bursts++;blog(b,furiosoName);}}
function caduceusBurst(b,dt){const c=caduceusState(b),f=c.burst;if(!f)return false;f.elapsed+=dt;while(f.hit<9&&f.elapsed+1e-9>=caduceusBurstTimes[f.hit]){caduceusAttack(b,f.hit++);if(outcome(b))return true;}if(f.hit===9){c.used=[];delete c.burst;}return true;}
function caduceusPanel(b,parent){if(!b.weapons.includes('caduceus'))return null;const box=el('div',null,parent,'oracle-combat');el('strong',furiosoName,box);const row=el('div',null,box,'oracle-forms');const chips=caduceusForms.map(()=>el('span','',row));return {chips};}
function updateCaduceus(b){if(!view?.oracle)return;const c=caduceusState(b);view.oracle.chips.forEach((x,i)=>x.classList.toggle('used',c.used.includes(i)));}
enemies.oracleDummy={name:'신탁단말기 테스트 표적',hp:100000,atk:0};

// Equipment combat bonuses are independent of character attributes.
for(const [id,combat] of Object.entries({implant:{attackMultiplier:.15},arm:{attackMultiplier:.20},legs:{speed:.16},reflex:{speed:.12},lens:{cd:.06},armor:{hp:20},fullArmor:{hp:40},fullBody:{hp:50,attackMultiplier:.30,speed:.20},mind:{sp:20},charm:{sp:20},helmet:{hp:10},rapier:{speed:.04},egoCore:{sp:30},nestSense:{speed:.08,cd:.03},nestCoat:{speed:.04}})){if(gear[id])gear[id].combat=combat;}
