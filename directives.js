// Persistent Index directives. Delays count exploration advances, not UI clicks.
const directives=[
{id:'bridge',text:'다리에서 처음 마주친 사람에게 인사하라.',delay:1,story:'지령을 접어 넣고 곧장 다리로 향했다. 난간 아래로 탁한 물이 흐른다. 반대편에서 장바구니를 든 노인이 걸어온다. 당신과 눈이 마주치자 노인은 걸음을 늦춘다.',act:'노인에게 인사한다',result:'노인은 잠시 놀라더니 인사를 돌려준다. 당신은 그 이유를 묻지 않고 길을 떠났다.'},
{id:'prosthetic',text:'처음 만난 전신 의체의 인물을 분해하라.',delay:4,jitter:3,story:'며칠 동안 거리를 오가던 중 금속성 발소리가 들린다. 전신 의체를 사용하는 여행자가 길을 묻는다. 접어 둔 지령이 떠오른다. 상대는 당신의 망설임을 눈치채고 한 걸음 물러선다.',act:'지령을 수행하기 위해 맞선다',result:'교전 끝에 지령을 수행했다. 텅 빈 거리에는 아무런 설명도 남지 않았다.',battle:'directiveCyborg',merit:2},
{id:'envelope',text:'다음 분기에 붉은 문 앞에 빈 봉투를 놓아라.',delay:1,quarter:1,story:'지정된 분기가 되었다. 붉은 문 앞에는 우편함도 이름표도 없다. 안쪽에서 인기척이 들리지만 지령에는 문을 두드리라는 말이 없다.',act:'빈 봉투를 문 앞에 놓는다',result:'봉투를 내려놓고 돌아섰다. 문은 끝내 열리지 않았다.'},
{id:'shop',text:'둥지의 상점에서 가장 싼 물건을 구입하라.',delay:1,area:'nest',story:'둥지 상점의 진열대에는 값비싼 상품 사이에 작은 연필 한 자루가 놓여 있다. 점원은 300 안이라고 말한다. 당신은 지령의 문장을 다시 떠올린다.',act:'연필을 구입한다 (300 안)',result:'연필을 받았다. 평범한 영수증 외에는 아무것도 달라지지 않았다.',money:300},
{id:'crane',text:'종이학을 접어 빈 벤치 위에 놓아라.',delay:1,story:'낡은 벤치가 있는 작은 쉼터에 도착했다. 주머니에서 종이를 꺼내자 바람이 종이 끝을 흔든다. 주변에는 아무도 없다.',act:'종이학을 접는다',scene:'몇 번의 접기 끝에 종이학이 완성됐다. 벤치에는 빗물이 조금 고여 있다. 마른 자리를 찾아 종이학을 내려놓을 수 있다.',final:'종이학을 벤치에 놓는다',result:'종이학을 남겨 두었다. 돌아보니 바람에 날개가 조금 흔들렸다.'},
{id:'clock',text:'시계방에서 세 번째 종소리를 듣고 나오라.',delay:1,story:'시계방의 주인은 수리 중인 시계에서 눈을 떼지 않는다. 첫 번째 종소리가 울리고, 손님이 들어왔다가 나간다. 두 번째 소리 뒤 주인은 문을 닫을 준비를 한다.',act:'세 번째 종소리까지 기다린다',result:'세 번째 종소리가 울렸다. 당신은 약속된 대로 가게를 나왔다.',follow:true},
{id:'water',text:'물을 한 잔 받아 아무 말 없이 돌려주어라.',delay:2,jitter:2,story:'노점 주인이 목이 마르면 물을 마시라고 권한다. 유리잔에 담긴 물이 햇빛을 반사한다. 주변 손님들은 저마다 이야기를 나누고 있다.',act:'물을 받아 말없이 돌려준다',result:'주인은 의아한 표정을 지었지만 잔을 받아 들었다.'},
{id:'ledger',text:'장부의 빈 줄에 자신의 이름을 적어라.',delay:2,rank:1,story:'연락책이 오래된 장부를 펼쳐 보인다. 여러 이름 사이에 한 줄만 비어 있다. 그 줄에 무엇이 기록될 예정이었는지는 알 수 없다.',act:'빈 줄에 이름을 적는다',result:'연락책은 장부를 닫고 떠났다.',merit:2},
{id:'delivery',text:'봉인된 지령을 지정된 수행자에게 전달하라.',delay:2,rank:1,story:'지정된 골목에 수행자가 기다리고 있다. 그는 봉투를 바라보며 자신의 이름을 확인해 준다. 봉인은 온전하다.',act:'봉투를 그대로 전달한다',result:'수행자는 봉투를 받아 떠났다.',merit:2},
{id:'archive',text:'지난 지령의 기록 세 장을 지정된 상자에 보관하라.',delay:1,rank:1,story:'기록 보관실에는 번호가 붙은 상자들이 줄지어 있다. 지정된 상자는 비어 있다. 당신은 전달받은 기록 세 장을 꺼낸다.',act:'기록을 상자에 넣는다',result:'기록을 보관했다. 담당자는 아무 질문도 하지 않았다.',merit:3}
];
const indexCombatMerit=40,indexPromotionMerit=80;
const indexCombat=[
 ['blockade','봉쇄된 골목의 무장 조직을 제압하라.','무장 조직의 집행자',180,25],
 ['blade','흰 천을 두른 검객과 맞서라.','숙련된 검객',230,32],
 ['guard','지정된 창고의 경비를 제압하라.','강화 경비원',270,36],
 ['executor','지령을 거부한 무장 해결사를 제압하라.','무장 해결사',350,44],
 ['proxy','지령을 수행하지 않은 자의 도주를 막아라.','도주한 수행자',440,52]
];
for(const [id,text,name,hp,atk] of indexCombat){const battle='index_'+id;enemies[battle]={name,hp,atk};directives.push({id,text,delay:1,battle,combat:true,rank:['executor','proxy'].includes(id)?1:0,merit:4,story:'지령에 적힌 장소에 도착했다. '+name+'이 길을 막고 있다.',act:'지령을 수행한다',result:'지령을 완수했다.'});}
const indexPromotionId='proxy_first';
enemies.indexFirstTarget={name:'지령 미수행자 · 라온',hp:320,atk:40};
directives.push({id:indexPromotionId,text:'지령을 수행하지 않은 라온의 후두엽을 으깨라.',delay:1,battle:'indexFirstTarget',merit:5,story:'지령에 적힌 이름의 주인을 찾았다. 그는 검을 뽑으며 물러선다.',act:'지령을 수행한다',result:'지령을 완수했다.'});
function indexPromotionReady(){return isIndex()&&s.life.social.rank===0&&s.life.social.merit>=indexPromotionMerit&&directiveState().pending.length===0;}
function directiveState(){return s.life.directives??={failed:0,pending:[],last:null,expelled:false,hunt:false,history:[]};}
function isIndex(){return s.life.social.member==='index';}
function issueDirective(id){const d=directiveState(),t=directives.find(x=>x.id===id);if(!isIndex()||!t||(id===indexPromotionId&&!indexPromotionReady())||d.pending.length>=2||d.pending.some(x=>x.id===id))return;d.pending.push({id,day:s.day+t.delay+Math.floor(Math.random()*((t.jitter||0)+1)),quarter:s.life.quarter+(t.quarter||0)});d.last=id;record('지령 수령: '+t.text);if(id===indexPromotionId){s.life.social.rank=1;record('검지 · 대행자가 됨');journalAdd('검지 · 대행자가 됨');indexProxyScene();}}
function resolveDirective(id,ok){const d=directiveState(),i=d.pending.findIndex(x=>x.id===id);if(!isIndex()||i<0)return;d.pending.splice(i,1);d.history.push({id,ok,quarter:s.life.quarter});const t=directives.find(x=>x.id===id);if(ok){s.life.social.merit+=t.merit||1;record('지령 수행: '+t.text);if(t.follow)scheduleLife('indexClockReturn',2);return;}d.failed++;record('지령 미수행 '+d.failed+'회');line('지령 미수행 횟수: '+d.failed+'/3');if(d.failed>=3){leaveAffiliation();d.expelled=true;journalAdd("검지에서 제적됨");d.hunt=true;d.pending=[];line('검지에서 제적되었다. 당신을 찾아올 대행자가 있다는 소문이 들린다.');}}
function directiveEffect(f){if(f.directiveIssue)issueDirective(f.directiveIssue);if(f.directiveDone)resolveDirective(f.directiveDone,true);if(f.directiveFail)resolveDirective(f.directiveFail,false);if(f.directiveHunt)directiveState().hunt=false;}
function directiveAdvance(){const d=directiveState();if(d.hunt){start('directivePunishment');return true;}if(!isIndex())return false;const p=d.pending.find(p=>{const t=directives.find(x=>x.id===p.id);return t&&s.day>=p.day&&s.life.quarter>=p.quarter&&(!t.area||t.area===s.zones.area)});if(p){start('directive_do_'+p.id);return true;}return false;}
function directivePool(){const d=directiveState();if(!isIndex()||s.zones.area!=='backstreet'||d.pending.length>=2)return [];const rank=s.life.social.rank,merit=s.life.social.merit;const available=directives.filter(t=>t.id!==indexPromotionId&&(t.rank||0)<=rank&&(!t.combat||rank>=1||merit>=indexCombatMerit)&&!d.pending.some(p=>p.id===t.id)&&t.id!==d.last);const pool=available.flatMap(t=>Array(t.combat?5:1).fill('directive_receive_'+t.id));if(indexPromotionReady())pool.push(...Array(5).fill('directive_receive_'+indexPromotionId));return pool.length?[pool[Math.floor(Math.random()*pool.length)]]:[];}
function directivePanel(parent){const d=directiveState();if(!isIndex()&&!d.hunt)return;const box=el('div',null,parent,'directive-panel');el('strong',isIndex()?'검지 · 지령 미수행 '+d.failed+'/3':'검지 제적 · 추적 중',box);if(isIndex()){el('small',d.pending.length?'받은 지령':'받은 지령 없음',box);for(const p of d.pending)el('p',directives.find(t=>t.id===p.id)?.text||p.id,box);}}
for(let i=catalogue.length-1;i>=0;i--)if(catalogue[i].gate?.member==='index')catalogue.splice(i,1);
for(const t of directives){put({id:'directive_receive_'+t.id,title:'접힌 지령',story:'연락책이 접힌 종이를 건네고 말없이 떠난다. 종이를 펼치자 한 문장이 적혀 있다.\n“'+t.text+'”',activity:5,choices:[{text:'지령을 받아 보관한다',fx:{directiveIssue:t.id},result:'지령을 기억해 두었다.'}]});const refuse={text:'지령을 수행하지 않는다',fx:{directiveFail:t.id},result:'당신은 지령을 따르지 않기로 했다.',activity:5};const complete={text:t.final||t.act,fx:{directiveDone:t.id,...(t.money?{money:-t.money}:{})},...(t.money?{req:{money:t.money}}:{}),...(t.battle?{battle:t.battle,failFx:{directiveFail:t.id}}:{}),result:t.result,activity:15};put({id:'directive_do_'+t.id,title:'지령 수행',story:t.story,choices:[t.scene?{text:t.act,next:'directive_step_'+t.id}:complete,refuse]});if(t.scene)put({id:'directive_step_'+t.id,title:'지령 수행',story:t.scene,choices:[complete,refuse]});}
enemies.directiveCyborg={name:'전신 의체 여행자',hp:85,atk:15};enemies.directiveExecutor={name:'검지의 대행자',hp:260,atk:38,res:{출혈:.6,화상:.7}};
put({id:'directivePunishment',title:'세 번째 불이행',story:'골목의 끝에 흰 옷을 입은 대행자가 서 있다. 그는 당신의 이름과 세 번의 불이행을 확인한다. 이미 검지의 일원이 아닌 당신에게 마지막 지령이 내려졌다고 말한다. 검을 뽑는 그의 움직임에는 망설임이 없다.',choices:[{text:'대행자에게 맞선다',battle:'directiveExecutor',fx:{directiveHunt:true},failFx:{directiveHunt:true,ending:'지령의 끝'},result:'대행자를 쓰러뜨리고 살아남았다.',activity:20}]});
// Legacy scheduled follow-up is converted to a new receipt rather than an untracked task.
put({id:'indexClockReturn',title:'멈춘 시계',gate:{member:'index',area:'backstreet'},story:'연락책이 시계방의 이야기를 꺼낸다. 두 분기 전 들었던 종소리가 아직도 기억난다. 그는 그날 이후 가게가 문을 닫았다고 말하고 떠난다.',choices:[{text:'그 말을 기억한다',result:'지령의 의미는 여전히 알 수 없다.',activity:5}]});

function indexProxyScene(){
 if(document.querySelector('.index-proxy-scene'))return;
 const d=document.createElement('dialog');d.className='index-proxy-scene';d.setAttribute('aria-label','대행자');
 const art=el('div',null,d,'index-proxy-art');const logo=el('div',null,art,'index-proxy-logo');
 logo.innerHTML=`<svg viewBox="0 0 220 260" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><radialGradient id="indexBlue78"><stop stop-color="#168cff"/><stop offset="1" stop-color="#073ba8"/></radialGradient></defs>
 <g class="index-moon"><path d="M110 12Q128 12 137 30Q168 29 165 64C203 86 215 130 202 179C188 231 151 249 110 249C56 249 20 214 15 166C8 120 30 82 57 64Q51 32 83 30Q91 12 110 12Z" fill="url(#indexBlue78)" stroke="#369cff" stroke-width="3"/><path d="M55 88C-2 153 47 233 110 232C179 232 222 151 165 88C202 163 157 216 110 216C59 216 18 163 55 88Z" fill="#c6efff"/><path d="M63 94C24 149 62 205 110 205C158 205 196 149 157 94C184 151 151 194 110 194C69 194 36 151 63 94Z" fill="#87d6ff"/></g>
 <g class="index-flower" fill="#70caff" stroke="#1686e9" stroke-width="1.5"><path d="M110 66Q84 43 110 24Q136 43 110 66Z"/><path d="M105 68Q73 43 67 68Q78 87 105 68Z"/><path d="M115 68Q147 43 153 68Q142 87 115 68Z"/><path d="M105 73Q78 76 87 101Q107 103 105 73Z"/><path d="M115 73Q142 76 133 101Q113 103 115 73Z"/><circle cx="110" cy="69" r="5" fill="#d4f5ff"/></g>
 <g class="index-hand" fill="#0754c9" stroke="#d2f3ff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M96 190Q78 173 83 151L91 132Q96 124 100 121L108 66Q110 54 114 67L121 121L130 115Q142 115 137 129L132 137Q147 143 139 157L128 174L124 194Z"/><path d="M100 121L121 121M91 132Q111 125 132 137M85 144Q109 137 132 148M96 190L96 163Q103 149 115 157L126 166M115 157L110 175" fill="none"/></g></svg>`;
 el('div','THE INDEX',art,'index-proxy-kicker');el('h2','대행자',art);el('p','지령이 가리키는 곳',art);const b=el('button','계속',art);b.type='button';b.onclick=()=>d.close();d.addEventListener('close',()=>d.remove(),{once:true});document.body.append(d);d.showModal();
}
