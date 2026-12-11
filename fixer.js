// Fixer contracts: persisted quarterly board and independent grade merit.
const fixerDanger=['뜬소문','도시 괴담','도시 전설','도시 질병','도시 악몽','도시의 별'];
const fixerMerit=[[3,5,10,20,40,80],[2,4,8,16,32,64],[1,3,5,10,20,40],[1,2,4,8,16,32],[0,1,3,5,10,20],[0,1,2,4,8,16],[0,0,1,3,5,10],[0,0,1,2,4,8],[0,0,0,1,3,5]];
const fixerCosts=[15,20,25,32,40,48,60,80];
const fixerTypes=[['전투','골목의 위협 제거','주민들이 위협을 가하는 자를 처리해 달라고 요청했다.','대상의 은신처를 추적한다','대상이 무기를 꺼내 들었다.'],['보호','의뢰인 호위','의뢰인이 위험한 길을 지나야 한다.','의뢰인과 약속 장소에서 만난다','길목에서 습격자가 나타났다.'],['조사','실종 사건 조사','연락이 끊긴 사람의 행방을 확인해야 한다.','마지막 목격 장소를 조사한다','흩어진 기록에서 단서를 찾아야 한다.'],['회수','분실 물품 회수','의뢰인이 잃어버린 물품을 되찾아 달라고 한다.','물품이 있는 장소를 찾아간다','물품을 지키는 자가 앞을 막는다.'],['추적','고립된 시민 구조','위험 지역에 고립된 시민을 구해야 한다.','고립된 시민의 위치를 확인한다','탈출 경로를 확보해야 한다.']];
const fixerPlaces=['폐창고','낡은 주택가','공방 거리','지하 통로','물류 구역','버려진 건물','시장 골목','외곽 도로'];
function fixerState(){return s.life.fixer??={merit:0,quarter:-1,board:[],active:null,history:[]};}
function fixerActive(){return hasLicense()&&occupation()==='해결사';}
function fixerGain(d){return fixerMerit[9-clamp(Number(s.grade)||9,1,9)][d];}
function fixerCost(){return fixerCosts[9-s.grade]??Infinity;}
function fixerReady(){return fixerActive()&&s.grade>1&&fixerState().merit>=fixerCost();}
function fixerRange(){return s.grade>=8?[0,1,2]:s.grade>=6?[1,2,3]:s.grade>=4?[2,3,4]:s.grade>=2?[3,4,5]:[4,5];}
function fixerBoard(){const f=fixerState();if(!fixerActive())return f.board;if(f.quarter===s.life.quarter)return f.board;f.quarter=s.life.quarter;const range=fixerRange();f.board=Array.from({length:15},(_,i)=>{const r=Math.random(),d=range.length===3&&r<.05?range[2]:range[Math.random()<.5?0:1],type=Math.floor(Math.random()*fixerTypes.length),place=fixerPlaces[Math.floor(Math.random()*fixerPlaces.length)];return {id:`${f.quarter}-${i}`,d,type,place,money:Math.round([1800,5000,12000,30000,100000,250000][d]*(.85+Math.random()*.3)/100)*100,status:'open'};});return f.board;}
function fixerEffect(x){const f=fixerState();if(x.fixerPromote&&fixerReady()){f.merit-=fixerCost();s.grade--;journalAdd(s.grade+'급 해결사 승급');record(s.grade+'급 해결사 승급');}if(!x.fixerResult||!f.active)return;const a=f.active;if(x.fixerResult==='stage'){a.stage=1;a.due=s.day+1;return;}const ok=x.fixerResult==='win';if(a.managed){const j=management().jobs.find(j=>j.id===a.id);if(j)managementComplete(j,ok);f.active=null;line('의뢰 결과가 운영 창에 등록되었다.');return;}const gain=ok?fixerGain(a.d):0;if(ok){f.merit+=gain;s.money+=a.money;line(`의뢰 완료 · 보수 ${a.money.toLocaleString()}안 · 실적 +${gain}`);}else line('의뢰 실패 · 보수 및 실적 없음');f.history.push({...a,ok,gain,date:lifeDate()});const item=f.board.find(b=>b.id===a.id);if(item)item.status=ok?'done':'failed';f.active=null;}
for(let d=0;d<6;d++){enemies['fixerEnemy'+d]={name:['골목의 불량배','무장 약탈자','숙련된 조직원','위험한 집행자','도시의 위협','별급 위협'][d],hp:[25,55,100,180,320,550][d],atk:[5,10,17,26,40,60][d]};}
function fixerAdvance(){if(!fixerActive())return false;const a=fixerState().active;if(!a||s.day<a.due)return false;fixerEvents(a);start(a.stage?'fixer_task_end':'fixer_task_start');return true;}
function fixerEvents(a){const t=fixerTypes[a.type];put({id:'fixer_task_start',title:t[1],story:`${a.place}. ${t[2]}${a.managed&&a.team?.length>1?' 동료 해결사들과 함께 현장으로 향한다.':''}`,choices:[{text:t[3],fx:{fixerResult:'stage'},activity:10,result:'현장에 도착했다. 다음 탐색에서 의뢰를 이어간다.'},{text:'의뢰를 포기한다',fx:{fixerResult:'fail'},activity:5}]});const win={fixerResult:'win'},fail={fixerResult:'fail'};const cs=[{text:'위협을 직접 제압한다',battle:'fixerEnemy'+a.d,fx:win,failFx:fail,activity:20}];if(a.type===2||a.type===4||a.type===3)cs.unshift({text:a.type===2?'기록과 증언을 대조한다':a.type===4?'안전한 탈출로를 찾는다':'경비의 빈틈을 이용한다',test:{stat:a.type===2?'int':'agi',target:[4,6,8,11,15,20][a.d],base:55,step:7},fx:win,activity:15,fail:{fx:fail,activity:15,result:'계획이 실패해 의뢰를 완료하지 못했다.'}});cs.push({text:'의뢰를 포기한다',fx:fail,activity:5});put({id:'fixer_task_end',title:t[1],story:t[4],choices:cs});}
put({id:'fixer_promotion',title:'해결사 등급 심사',story:'협회에서 당신의 의뢰 수행 기록을 검토했다. 새로운 등급을 부여하겠다는 통지가 도착했다.',choices:[{text:'승급을 받아들인다',fx:{fixerPromote:true},activity:5},{text:'이번에는 보류한다',activity:5}]});
let fixerPage=0;
function fixerHud(parent){if(!fixerActive())return;const f=fixerState(),b=el('section',null,parent,'hud-affiliation');el('strong',s.grade+'급 해결사',b);el('small',s.grade===1?'실적 '+f.merit+' · 최고 일반 등급':`실적 ${f.merit} / ${fixerCost()}`,b);if(f.active)el('small','진행 중 · '+fixerTypes[f.active.type][1],b);if(managementBoss()){const op=el('button',managementPending()?'운영 · 완료 '+managementPending()+'건':'운영',b,managementPending()?'mg-notice':'');op.onclick=()=>managementWindow(op);el('small','사장 · 직원 '+management().staff.length+'명 · 의뢰 '+management().jobs.length+'건',b);}const trigger=el('button','의뢰 게시판',b);trigger.onclick=()=>fixerQuest(trigger);}
function fixerQuest(trigger){
 if(!fixerActive()||document.querySelector('.fixer-book'))return;
 const dialog=el('dialog',null,document.body,'zone-confirm revenge-book fixer-book');
 dialog.setAttribute('aria-label','의뢰 게시판');
 dialog.addEventListener('close',()=>{dialog.remove();if(trigger?.isConnected)trigger.focus();});
 const reason=()=>!fixerActive()?'해결사로 활동 중일 때 가능합니다.':!safe()||s.battle||s.ending||s.life.reportQueue.length?'현재 사건을 먼저 마치세요.':'';
 function button(text,fn,parent,disabled=false){const b=el('button',text,parent);b.disabled=disabled;b.onclick=fn;return b;}
 function refresh(){
  const f=fixerState(),board=fixerBoard();dialog.replaceChildren();
  el('h3','의뢰 게시판',dialog);button('닫기',()=>dialog.close(),dialog);
  el('p',`${s.grade}급 해결사 · 실적 ${f.merit}${s.grade>1?' / '+fixerCost():''} · ${lifeDate()}`,dialog,'muted');
  if(f.active&&!f.active.managed){const a=f.active,b=el('section',null,dialog,'revenge-entry');el('strong','진행 중 · '+fixerTypes[a.type][1],b);el('p',`${fixerDanger[a.d]} · ${a.place} · ${a.stage?'현장 임무':'현장 탐색'} 대기`,b);button('의뢰 포기',()=>{if(reason()||f.active!==a)return;const item=f.board.find(x=>x.id===a.id);if(item)item.status='failed';f.history.push({...a,ok:false,gain:0,date:lifeDate()});f.active=null;dialog.close();save();render();},b,!!reason());}
  fixerPage=clamp(fixerPage,0,2);const nav=el('div',null,dialog,'fixer-pages');button('‹',()=>{fixerPage--;refresh();},nav,fixerPage===0);el('strong',`${fixerPage+1} / 3`,nav);button('›',()=>{fixerPage++;refresh();},nav,fixerPage===2);
  for(const a of board.slice(fixerPage*5,fixerPage*5+5)){const t=fixerTypes[a.type],b=el('article',null,dialog,'revenge-entry fixer-contract');el('small',fixerDanger[a.d]+' · '+t[0],b,'fixer-danger');el('h3',a.place+' · '+t[1],b);el('p',t[2],b);el('p',`보수 ${a.money.toLocaleString()}안 · 예상 실적 +${fixerGain(a.d)}`,b);const why=a.status!=='open'?({done:'완료',failed:'실패',accepted:'수락됨'}[a.status]):!managementBoss()&&f.active?'이미 진행 중인 의뢰가 있습니다.':reason();button(a.status==='open'?'의뢰 수락':why,()=>{if(reason()||(!managementBoss()&&f.active)||a.status!=='open')return;a.status='accepted';if(managementBoss())management().jobs.push({...a,team:[]});else f.active={...a,stage:0,due:s.day+1};page='story';dialog.close();save();render();},b,!!why);if(why&&a.status==='open')el('small',why,b,'muted');}
  el('p','게시판은 매 분기 갱신됩니다. 수락한 의뢰는 유지됩니다.',dialog,'muted');
 }
 refresh();save();dialog.showModal();
}
