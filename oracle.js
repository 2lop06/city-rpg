// Rare Index terminal succession and Caduceus combat forms.
const oracleIds=['caduceus','thyrsus','aegis'];
const oracleNames=['카두세우스','티르소스','아이기스'];
const oracleChance=.001;
const caduceusForms=[['검','참격',1,'출혈'],['창','관통',1.1,'파열'],['망치','타격',1.25,'진동'],['단검','관통',.8,'출혈'],['낫','참격',1.15,'침잠'],['도끼','참격',1.2,'출혈'],['철퇴','타격',1.1,'진동'],['세검','관통',.9,'파열'],['건틀릿','타격',.95,'충전']];
const furiosoName='Furioso [Lacrimosa-Cresendo]';
for(let i=0;i<3;i++)gear[oracleIds[i]]={name:oracleNames[i],slot:'weapon',atk:25,type:'타격',price:0,factionIssue:true,placements:[['right','left']],skill:skill('지령',5,'auto','공격력 25% 증가 · 최대 5회',{directiveBoost:.25,maxUses:5}),modeDescription:i===0?'아홉 형태의 무작위 공격 · 모든 형태 사용 시 '+furiosoName+' 자동 발동':'신탁단말기 · 고유 기능은 추후 추가'};
function oracleState(){return s.life.oracle??={terminal:null};}
function oracleEligible(){return isIndex()&&s.life.social.rank===1&&directiveSuccesses()>50&&!oracleState().terminal;}
function oracleAdvance(){if(!oracleEligible()||Math.random()>=oracleChance)return false;start('oracle_offer_'+oracleIds[Math.floor(Math.random()*3)]);return true;}
function oracleGrant(id){if(!oracleEligible()||!oracleIds.includes(id))return false;oracleState().terminal=id;s.life.social.rank=2;record('검지 · 신탁대행자가 됨');journalAdd('검지 · 신탁대행자가 됨 · '+gear[id].name);return true;}
for(const id of oracleIds)put({id:'oracle_offer_'+id,title:'신탁단말기',story:'지령이 가리킨 장소에 봉인된 물건이 놓여 있다. 그 곁의 종이에는 '+gear[id].name+'이라는 이름과 함께 이를 지니라는 문장이 적혀 있다.',choices:[{text:'지령에 따라 단말기를 받는다',fx:{oracleGrant:id},result:'신탁단말기를 받았다.',activity:0}]});
function syncOracle(){const id=isIndex()&&s.life.social.rank===2?oracleState().terminal:null;for(const k of oracleIds){gear[k].atk=25+Math.floor(indexGrowth(2,directiveSuccesses()).applied/2);if(k===id)s.items[k]=1;else if(!s.battle){delete s.items[k];s.loadout=s.loadout.filter(x=>x.id!==k);}}}
function caduceusState(b){return b.caduceus??={next:Math.floor(Math.random()*9),used:[],bursts:0};}
function caduceusAttack(b,form){const [name,type,mult,kw]=caduceusForms[form];blog(b,'카두세우스 · '+name);attack(b,b.p,b.q,'caduceus',{type,mult,kw});}
function caduceusNormal(b){const c=caduceusState(b),i=c.next;caduceusAttack(b,i);if(!b.p.hp||!b.q.hp)return;if(!c.used.includes(i))c.used.push(i);c.next=Math.floor(Math.random()*9);if(c.used.length===9){c.used=[];c.bursts++;blog(b,furiosoName);for(let j=0;j<9;j++){if(!b.p.hp||!b.q.hp)break;caduceusAttack(b,j);}}}
function caduceusPanel(b,parent){if(!b.weapons.includes('caduceus'))return null;const box=el('div',null,parent,'oracle-combat');el('strong',furiosoName,box);const next=el('p','',box);const row=el('div',null,box,'oracle-forms');const chips=caduceusForms.map(f=>el('span',f[0],row));return {next,chips};}
function updateCaduceus(b){if(!view?.oracle)return;const c=caduceusState(b);view.oracle.next.textContent=`다음 형태: ${caduceusForms[c.next][0]} · ${c.used.length}/9 · 연격 ${c.bursts}회`;view.oracle.chips.forEach((x,i)=>x.classList.toggle('used',c.used.includes(i)));}
enemies.oracleDummy={name:'신탁단말기 테스트 표적',hp:100000,atk:0};
