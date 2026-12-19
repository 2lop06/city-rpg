// ============================================================
// ruins.js — 모든 소속이 참여하는 독립 지하 원정
// 상태는 life.ruin에 저장. 원정 중에는 도시 인카운트와 상점·이동을 차단한다.
// 탐사 사건은 아래 ruinApproaches와 ruinLayers에서 확장할 수 있다.
// ============================================================
const ruinLayers = [
    {name:'초입', danger:'도시 질병', hp:600, atk:40, rate:1, guardian:'석피 포식체', pursuer:'굴절하는 외피', salvage:9000},
    {name:'침식층', danger:'도시 악몽', hp:1200, atk:80, rate:1, guardian:'공동의 파수꾼', pursuer:'잔향의 사냥개', salvage:35000},
    {name:'심층', danger:'도시의 별', hp:2500, atk:150, rate:1.05, guardian:'역류하는 거신', pursuer:'붕괴의 추적자', salvage:90000},
    {name:'심연', danger:'도시의 별 이상', hp:4200, atk:195, rate:1.1, guardian:'별 없는 수면의 주인', pursuer:'무명의 역류', salvage:260000}
];
// 각각 3종의 진입 사건. 판정 실패는 부상 또는 정신력 손실이며
// 이후 각 층의 파수꾼 전투는 반드시 거친다.
const ruinApproaches = [
    [
        ['금이 간 계단','오래된 계단의 이음새에서 바람이 올라온다. 석판 아래에는 아무것도 보이지 않는다.','균열을 피해 건넌다','agi',10,-16,-4],
        ['버려진 캠프','낡은 탐사 장비가 그대로 남아 있다. 누군가 남긴 표식들은 서로 반대 방향을 가리킨다.','기록을 대조해 길을 찾는다','int',10,-8,-12],
        ['움직이는 벽','벽의 경계가 천천히 안쪽으로 밀린다. 통로가 사라지기 전에 빠져나가야 한다.','무너지는 틈을 통과한다','str',10,-18,0]
    ],
    [
        ['거꾸로 매달린 회랑','천장이라 생각한 곳에 흔적이 남아 있다. 발을 디딜 때마다 중력의 방향이 바뀐다.','균형을 유지하며 전진한다','agi',14,-22,-8],
        ['울리는 배관','손을 대자 자신의 목소리가 몇 초 앞서 들린다. 다른 목소리도 섞여 있다.','소리의 규칙을 파악한다','int',14,-8,-20],
        ['검은 물웅덩이','물이 발밑에서 기어오른다. 오래 머무를수록 움직임이 둔해진다.','잔해를 딛고 건넌다','str',14,-22,-6]
    ],
    [
        ['접힌 지평선','끝이 보이지 않는 복도가 한순간 눈앞에서 접힌다. 이곳의 거리에는 도시의 법칙이 통하지 않는다.','공간의 반복을 분석한다','int',18,-15,-25],
        ['숨 쉬는 석문','석문이 폐처럼 부풀었다 수축한다. 틈이 열리는 순간은 매우 짧다.','열리는 순간을 노린다','agi',18,-30,-8],
        ['잊힌 이름','벽에 새겨진 글자 중 자신의 이름과 닮은 것이 보인다. 그것을 읽을수록 기억이 흐려진다.','자신의 기억을 붙든다','wil',18,-5,-30]
    ],
    [
        ['별빛의 수면','바닥도 천장도 알 수 없는 공간에 흐릿한 별구름이 떠 있다. 수면에 비친 모습은 자신보다 먼저 움직인다.','환영을 외면한다','wil',23,-10,-35],
        ['닿지 않는 기둥','기둥은 손을 내밀 때마다 더 멀어진다. 그 너머에서 되돌아갈 길의 마지막 흔적이 보인다.','방향과 거리의 모순을 푼다','int',23,-25,-25],
        ['침묵의 둑','소리도 발자국도 사라진다. 한 발만 잘못 디뎌도 수면 아래로 떨어질 듯하다.','흔들리는 둑을 건넌다','agi',23,-35,-15]
    ]
];
// 유물은 도시의 기존 장비와 별개의 창작 장비. 적성은 착용 조건으로 적용.
Object.assign(gear,{
    ruinEchoPendant:{name:'메아리의 추',price:0,slot:'accessory',placements:[['special']],requirements:{wil:10},combat:{sp:35},passive:passive('잔향의 장막','받는 피해 12% 감소',{damageTaken:.88}),modeDescription:'침식층 유물 · 고유 장신구'},
    ruinStillBlade:{name:'정적의 쐐기',price:0,slot:'weapon',type:'관통',atk:185,requirements:{str:10},placements:[['right','left']],skill:skill('고요한 균열',7,'auto','관통 100 피해 및 파열 부여',{damage:100,type:'관통',keywordRules:[{keyword:'파열',power:6,count:4}]}),modeDescription:'침식층 유물 · 양손 무기'},
    ruinDuskMantle:{name:'황혼의 외피',price:0,slot:'armor',placements:[['top','bottom']],def:95,requirements:{wil:15},combat:{hp:3900},passive:passive('역류 차단','받는 피해 18% 감소',{damageTaken:.82}),modeDescription:'심층 유물 · 방어구'},
    ruinNullEdge:{name:'무명의 첨두',price:0,slot:'weapon',type:'참격',atk:255,requirements:{wil:20},placements:[['right','left']],skill:skill('경계의 절단',6,'auto','참격 220 피해 및 진동 폭발',{damage:220,type:'참격',keywordRules:[{keyword:'진동',power:8,count:5},{burst:true}]}),modeDescription:'심연 유물 · 양손 무기'}
});
const ruinRelicPools = [[],['ruinEchoPendant','ruinStillBlade'],['ruinDuskMantle'],['ruinNullEdge']];
for (const [i,l] of ruinLayers.entries()) {
    for (const back of [false,true]) {
        const id='ruinEnemy'+i+(back?'Return':'');
        enemies[id]={name:back?l.pursuer:l.guardian,hp:Math.round(l.hp*(back?.70:1)),atk:Math.round(l.atk*(back?.80:1)),type:i%2?'관통':'타격',res:i>=2?{화상:.75,출혈:.8}:{}};
        enemyRates[id]=l.rate;
    }
}
// 새 테마별 21개 층·42개 유물·42개 적을 기존 공통 스킬 엔진에 등록한다.
const ruinWeaponRates={}, ruinThemedRelics={}, ruinThemedEnemies={};
function ruinThemedId(theme,depth,kind){return 'ruin_'+theme+'_'+depth+'_'+kind;}
function ruinThemeRules(key,depth,strong=false){
    if(key==='충전')return [{keyword:key,power:strong?5+depth:2+depth}];
    if(key==='호흡')return [{keyword:key,power:strong?3+depth:2,count:strong?3+depth:1,...(!strong?{every:2}:{})}];
    if(key==='침잠')return strong?[{keyword:key,power:3+depth,count:2}]:[{keyword:key,power:2,count:1,chance:20,every:3}];
    const rules=[{keyword:key,power:strong?3+depth*2:2+depth,count:strong?3:1}];
    if(key==='진동')rules.push({burst:true,...(!strong?{every:4}:{})});
    return rules;
}
// 각 테마별 보조 효과. depth는 1~3, 필요 적성·내성·기본 성능은 별도 필드.
function ruinSupportData(theme,d){
    const k=theme.keyword;let mods={},desc='',sk=null,combat={};
    if(k==='화상'){mods={res:{화상:.55},burn:d};desc='화상 내성 0.55 · 화상 위력 +'+d;}
    if(k==='출혈'){mods={res:{출혈:.55},bleed:d};desc='출혈 내성 0.55 · 출혈 위력 +'+d;}
    if(k==='진동'){mods={res:{진동:.55},tremor:d,damageTaken:1-.035*d};desc='진동 내성 0.55 · 진동 위력 +'+d+' · 피해 감소';}
    if(k==='파열'){mods={res:{파열:.55},damageTaken:1-.05*d};desc='파열 내성 0.55 · 받는 피해 '+Math.round(d*5)+'% 감소';}
    if(k==='침잠'){mods={res:{침잠:.45}};combat.sp=20*d;desc='침잠 내성 0.45 · 정신력 증가';}
    if(k==='충전'){mods={speed:1+.045*d};desc='공격 속도 '+(4.5*d)+'% 증가';sk=combatSkill({name:'축전의 막',trigger:'start',maxUses:1,effects:[{type:'keywords',rules:[{keyword:'충전',power:3*d}]},{type:'shield',amount:35*d}]});}
    if(k==='호흡'){mods={crit:.025*d};desc='치명타 확률 '+(2.5*d)+'%p 증가';sk=combatSkill({name:'고요의 숨',trigger:'start',maxUses:1,effects:[{type:'keywords',rules:[{keyword:'호흡',power:2*d,count:2*d}]}]});}
    return {mods,desc,sk,combat};
}
for(const [id,t] of Object.entries(ruinThemes)){
    ruinThemedRelics[id]=[[]];
    for(let d=1;d<=3;d++){
        const [guardian,pursuer,weapon,support,skillName]=t.levels[d-1], l=ruinLayers[d], k=t.keyword;
        const w=ruinThemedId(id,d,'weapon'),a=ruinThemedId(id,d,'support');
        const damage=[0,70,135,220][d], baseRules=ruinThemeRules(k,d), strong=ruinThemeRules(k,d,true);
        let effects=[{type:'damage',amount:damage,damageType:t.type,keywordRules:strong}], costs=[],condition={}, trigger={event:'timer'};
        if(k==='충전'){costs=[{resource:'power',keyword:'충전',amount:6}];condition={selfKeyword:{keyword:'충전',power:6}};effects=[{type:'damage',amount:Math.round(damage*1.45),damageType:t.type,onHit:[{type:'stun',seconds:.35+d*.15}]}];}
        if(k==='호흡'){effects=[{type:'keywords',rules:strong},{type:'damage',amount:damage,damageType:t.type,critical:true}];}
        if(k==='출혈'){trigger={event:'hit',source:'basic',weapon:'own',every:4};}
        if(k==='침잠'){effects=[{type:'damage',amount:damage,damageType:t.type,keywordRules:strong},{type:'spirit',target:'enemy',amount:-3*d}];}
        if(k==='파열'){condition={targetKeyword:{keyword:'파열',power:3}};effects[0].amount=Math.round(damage*1.2);}
        if(k==='진동'){effects[0].keywordRules=strong;}
        gear[w]={name:weapon,price:0,slot:'weapon',type:t.type,atk:Math.round([0,105,180,255][d]/t.rate),placements:[['right','left']],
            requirements:{[t.stat]:[0,8,11,15][d]},keywordRules:baseRules,
            skills:[combatSkill({name:skillName,description:k==='충전'?'충전 6 소모, '+t.type+' '+Math.round(damage*1.45)+' 피해 및 경직':k==='호흡'?'호흡 위력 '+(3+d)+' / 횟수 '+(3+d)+' 획득 후 치명타 가능 공격':k==='침잠'?t.type+' '+damage+' 피해, 침잠 부여 및 상대 정신력 '+(3*d)+' 감소':t.type+' '+(k==='파열'?Math.round(damage*1.2):damage)+' 피해 · '+strong.map(keywordRuleText).join(' / '),cd:k==='출혈'?5:7,trigger,condition,costs,effects})],
            modeDescription:t.name+' · '+l.name+' 유물',ruinTheme:id,ruinDepth:d,ruinShape:t.shape};
        ruinWeaponRates[w]=t.rate;
        const sd=ruinSupportData(t,d), armor=d>=2 && !(id==='still'&&d===3);
        gear[a]={name:support,price:0,slot:armor?'armor':'accessory',placements:armor?[['top','bottom']]:[['special']],
            requirements:{[t.stat]:[0,8,11,15][d]},combat:{...sd.combat,...(armor?{hp:[0,0,1750,3350][d]}:{})},
            ...(armor?{def:[0,0,55,90][d]}:{}),passive:passive(t.name+'의 가호',sd.desc,sd.mods),
            ...(sd.sk?{skills:[sd.sk]}:{}),modeDescription:t.name+' · '+l.name+' 유물',ruinTheme:id,ruinDepth:d};
        ruinThemedRelics[id][d]=[w,a];
        for(const back of [false,true]){
            const enemyId=ruinThemedId(id,d,back?'return':'guardian');
            // 위험 등급에 맞는 공통 예산, 테마 효과 자체만 차별화.
            const kRules=k==='침잠'?[]:ruinThemeRules(k,d).map(x=>({...x,...(x.burst?{every:5}:x.keyword==='호흡'?{every:3}:{power:Math.max(1,x.power-1)})}));
            const foeSkill=k==='충전'?combatSkill({name:'축전 충돌',cd:9,condition:{selfKeyword:{keyword:'충전',power:5}},costs:[{resource:'power',keyword:'충전',amount:5}],effects:[{type:'damage',amount:Math.round(l.atk*.85),damageType:t.type}]}):
                combatSkill({name:skillName,cd:10,trigger:{event:'timer'},effects:[{type:'damage',amount:Math.round(l.atk*.65),damageType:t.type,keywordRules:ruinThemeRules(k,d,true)}]});
            enemies[enemyId]={name:back?pursuer:guardian,hp:Math.round(l.hp*(back?.70:1)),atk:Math.round(l.atk*(back?.73:.92)),type:t.type,
                keywordRules:kRules,skills:[foeSkill],res:['호흡','충전'].includes(k)?{}:{[k]:.68},ruinTheme:id,ruinDepth:d,ruinReturn:back};
            enemyRates[enemyId]=l.rate;ruinThemedEnemies[enemyId]=true;
        }
    }
}
// 이전 네 유물도 새 원정의 해당 기운에서 다시 얻을 수 있다.
for(const [id,theme,d] of [['ruinEchoPendant','echo',1],['ruinStillBlade','rift',2],['ruinDuskMantle','oblivion',3],['ruinNullEdge','echo',3]]){
    ruinThemedRelics[theme][d].push(id);
    gear[id].modeDescription=ruinThemes[theme].name+' · '+ruinLayers[d].name+' 유물';
}
function ruinTheme(r=ruinState()){return ruinThemes[r?.theme]||null;}
function ruinPool(r){return r.depth&&ruinTheme(r)?ruinThemedRelics[r.theme][r.depth]:ruinRelicPools[r.depth];}
function ruinEventsAt(r){
    const theme=ruinTheme(r);
    return r.depth&&theme?theme.levels[r.depth-1][5].map(([title,story,action,stat])=>[title,story,action,stat,[0,11,15,19][r.depth],-[0,12,17,22][r.depth],-[0,7,10,13][r.depth]]):ruinApproaches[r.depth];
}
function ruinPrepareApproach(r){
    const pool=ruinEventsAt(r);
    const order=Array.from({length:pool.length},(_,i)=>i);
    for(let i=order.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
    r.approachOrder=order.slice(0,r.depth&&ruinTheme(r)?2:1);r.approachIndex=0;r.variant=r.approachOrder[0];
    r.phase='approach';
}
function ruinEnemyId(r,back=false){
    return r.depth&&ruinTheme(r)?ruinThemedId(r.theme,r.depth,back?'return':'guardian'):'ruinEnemy'+r.depth+(back?'Return':'');
}
function ruinState(){return s.life.ruin || null;}
function ruinActive(){return !!ruinState() && !s.ending;}
function ruinEntryReason(contract=false){
    if (!safe() || s.battle || s.ending || s.life.reportQueue.length) return '현재 사건 또는 결산을 마쳐야 합니다.';
    if (s.destination!=null || s.zones?.pending) return '이동을 먼저 마쳐야 합니다.';
    if (zweiEscortActive() || shiActive()) return '전담 임무를 먼저 마쳐야 합니다.';
    if (directiveState().hunt) return '추적 사건을 먼저 해결해야 합니다.';
    const a=fixerState().active;
    if (a && (!contract || a.type!==FIXER_RUIN)) return '진행 중인 의뢰를 먼저 마쳐야 합니다.';
    if (associationState()?.offer) return '발령 의뢰를 먼저 선택해야 합니다.';
    return '';
}
function ruinOffer(contract=false){
    if(ruinEntryReason(contract)) return false;
    put({id:'ruin_entry',title:'봉쇄된 지하 입구',
        story:'도시의 바닥 아래로 내려가는 통로가 열려 있다. 돌아온 탐사자는 이곳에서 한 걸음 더 나아가면 무사히 돌아온다는 보장이 없다고 경고했다.\n\n전투에서 패배하면 즉시 사망한다. 전투 중 도주할 수 없으며, 후퇴하려면 지나온 층을 다시 통과해야 한다. 발견한 유물과 전리품은 지상으로 살아 돌아왔을 때만 획득한다.'+(contract?'\n의뢰 목표: '+(ruinLayers[Math.max(0,Math.min(2,fixerState().active.d-3))].name)+'의 지정 물품 회수 및 귀환.':''),
        choices:[{text:'위험을 감수하고 진입한다',fx:{ruinEnter:true,ruinContract:contract},activity:5},
                 {text:contract?'아직 출발하지 않는다':'발걸음을 돌린다',activity:0}]});
    start('ruin_entry'); return true;
}
function ruinEnter(contract=false){
    if(ruinActive() || s.event!=='ruin_entry')return;
    const a=contract?fixerState().active:null;
    if(contract && a?.type!==FIXER_RUIN)return;
    s.life.ruin={schema:2,theme:null,depth:0,deepest:0,phase:'approach',loot:[],salvage:0,
        contract:a?.id||null,target:a?Math.max(0,Math.min(2,a.d-3)):null,secured:false,rested:false,origin:s.region};
    ruinPrepareApproach(ruinState());
    record('유적 원정 시작');journalAdd('유적에 진입했다.');
    line('입구의 빛이 보이지 않게 되었다. 이제 돌아가려면 퇴로를 개척해야 한다.');
}
function ruinSetPhase(phase){const r=ruinState();r.phase=phase;}
function ruinFind(){
    const r=ruinState(), pool=ruinPool(r).filter(id=>!count(id)&&!r.loot.includes(id));
    r.salvage+=ruinLayers[r.depth].salvage;
    // 침식층부터 유물 후보가 존재. 깊은 층은 파수꾼을 쓰러뜨리면 확정.
    if(pool.length && (r.depth>=2 || Math.random()<.65)){
        const id=pool[Math.floor(Math.random()*pool.length)];
        r.loot.push(id);line('봉인된 유물 발견 · '+gear[id].name+' (귀환 후 획득)');
    }else line('귀중한 유적 잔해를 확보했다.');
    if(r.contract && r.depth>=r.target && !r.secured){r.secured=true;line('의뢰의 지정 물품을 확보했다. 이제 귀환해야 한다.');}
}
function ruinExit(){
    const r=ruinState();if(!r||r.phase!=='return'||r.depth!==0)return;
    for(const id of r.loot)if(!count(id))add(id);
    s.money+=r.salvage;
    if(r.contract&&fixerState().active?.id===r.contract)fixerEffect({fixerResult:r.secured?'win':'fail'});
    const summary='유적 귀환 · '+(ruinTheme(r)?ruinTheme(r).name+' · ':'')+ruinLayers[r.deepest].name+' · 전리품 '+r.salvage.toLocaleString()+'안';
    line(summary);if(r.loot.length)line('획득한 유물: '+r.loot.map(id=>gear[id].name).join(', '));
    journalAdd(summary);
    (s.life.ruinHistory??=[]).push({theme:r.theme,depth:r.deepest,loot:[...r.loot],salvage:r.salvage,date:lifeDate()});
    delete s.life.ruin;
}
function ruinDeath(){
    if(!ruinState())return;
    const r=ruinState();if(r.contract&&fixerState().active?.id===r.contract)fixerEffect({fixerResult:'fail'});
    r.loot=[];r.salvage=0;
    s.hp=0;s.ending='유적에 묻힌 이름';s.phase='ending';s.battle=null;
    line('당신은 지상으로 돌아오지 못했다. 확보했던 유물 또한 어둠 속에 남았다.');
    record('유적 원정 중 사망');
}
function ruinEffect(f){
    if(f.ruinEnter)ruinEnter(!!f.ruinContract);
    const r=ruinState();if(!r||!f.ruinAction||s.ending)return;
    if(s.hp<=0 || s.sp<=0){ruinDeath();return;}
    switch(f.ruinAction){
        case 'approach':
            if(r.phase==='approach'){
                r.approachIndex++;
                if(r.approachIndex>=r.approachOrder.length)ruinSetPhase('guardian');
                else r.variant=r.approachOrder[r.approachIndex];
            }break;
        case 'theme':
            if(r.phase==='route'&&Object.hasOwn(ruinThemes,f.ruinTheme)){
                r.theme=f.ruinTheme;r.depth=1;r.deepest=Math.max(r.deepest,1);r.rested=false;ruinPrepareApproach(r);
                line(ruinTheme(r).name+'으로 향한다. 이 길은 유적 깊은 곳까지 이어진다.');
            }break;
        case 'guardian': if(r.phase==='guardian'){ruinFind();ruinSetPhase('camp');}break;
        case 'heal': if(r.phase==='camp'&&!r.rested&&count('med')){add('med',-1);s.hp=Math.min(maxResource('hp'),s.hp+30);r.rested=true;line('회복제를 소비했다.');}break;
        case 'stabilize': if(r.phase==='camp'&&!r.rested&&count('tea')){add('tea',-1);s.sp=Math.min(maxResource('sp'),s.sp+30);r.rested=true;line('안정제를 소비했다.');}break;
        case 'deeper':
            if(r.phase==='camp'&&r.depth<ruinLayers.length-1){
                if(r.depth===0&&!r.theme){ruinSetPhase('route');break;}
                r.depth++;r.deepest=Math.max(r.deepest,r.depth);r.rested=false;ruinPrepareApproach(r);
            }break;
        case 'retreat': if(r.phase==='camp'||r.phase==='approach'||r.phase==='route'){ruinSetPhase('return');line('지상으로 방향을 틀었다. 그러나 지나온 길은 이미 달라져 있다.');}break;
        case 'return': if(r.phase==='return'){if(r.depth===0)ruinExit();else {r.depth--;line('한 층을 벗어났다. 아직 지상에 도착하지 않았다.');}}break;
    }
}
function ruinBuildEvent(){
    const r=ruinState();if(!r)return;
    const l=ruinLayers[r.depth],theme=ruinTheme(r);let title,story,choices;
    if(r.phase==='route'){
        title='침식층으로 향하는 갈림길';
        story='벽이 일곱 갈래로 갈라지며 서로 다른 기운이 흘러나온다. 한 길을 택하면 더 깊은 곳까지 그 기운이 계속된다. 어느 곳으로 내려갈 것인가?\n\n'+Object.values(ruinThemes).map(t=>t.name+' — '+t.omen).join('\n\n');
        choices=[...Object.entries(ruinThemes).map(([id,t])=>({text:t.name+' ('+t.keyword+')으로 향한다',fx:{ruinAction:'theme',ruinTheme:id},activity:3})),{text:'더 내려가지 않고 귀환한다',fx:{ruinAction:'retreat'},activity:3}];
    }else if(r.phase==='approach'){
        const [t,desc,action,stat,target,hp,sp]=ruinEventsAt(r)[r.variant];
        title=t;story=desc;
        choices=[{text:action,test:{stat,target,base:60,step:5},fx:{ruinAction:'approach',sp:theme?-1:-3},activity:5,fail:{fx:{hp,sp,ruinAction:'approach'},activity:5,result:'예상하지 못한 위험에 휘말렸다.'}},
            {text:theme?theme.shelter:'더 안전한 길을 돌아간다',fx:{ruinAction:'approach',hp:theme?-2:-5,sp:theme?-3:-8},activity:8,result:'시간과 체력을 소모해 길을 찾았다.'},
            {text:'탐사를 중단하고 퇴로를 찾는다',fx:{ruinAction:'retreat'},activity:3}];
    }else if(r.phase==='guardian'){
        title='길을 막는 존재';story=enemies[ruinEnemyId(r)].name+'이 나타났다. 물러설 수 있는 통로가 이미 닫혔다.';
        choices=[{text:'파수꾼에게 맞선다',battle:ruinEnemyId(r),ruinBattle:true,fx:{ruinAction:'guardian'},activity:10}];
    }else if(r.phase==='camp'){
        title='잠깐의 공백';story='위협이 사라졌다. 이곳에서는 잠시 숨을 돌릴 수 있다. 더 깊이 나아갈수록 귀환 길이 길어진다.';
        choices=[...(!r.rested?[{text:'회복제를 사용한다',req:{item:'med'},fx:{ruinAction:'heal'},activity:3},{text:'안정제를 사용한다',req:{item:'tea'},fx:{ruinAction:'stabilize'},activity:3}]:[]),
            ...(r.depth<ruinLayers.length-1?[{text:'더 깊은 곳으로 내려간다',fx:{ruinAction:'deeper'},activity:3}]:[]),
            {text:'지상으로 귀환하기로 한다',fx:{ruinAction:'retreat'},activity:3}];
    }else{
        title='돌아가는 길';story=enemies[ruinEnemyId(r,true)].name+'이 퇴로를 막는다. 지상에 도착하려면 이 층을 반드시 통과해야 한다.';
        choices=[{text:'퇴로를 확보한다',battle:ruinEnemyId(r,true),ruinBattle:true,fx:{ruinAction:'return'},activity:8}];
    }
    put({id:'ruin_scene',title:'유적 · '+l.name+(theme?' · '+theme.name:'')+' · '+title,story,choices});
}
function ruinRestore(){
    // 구 버전의 임시 6단계 장면에서 로드할 경우 새 엔진으로 전환한다.
    if(!ruinState() && /^fixer_ruin_/.test(s.event||'') && fixerState().active?.type===FIXER_RUIN){
        const a=fixerState().active;
        if(s.battle){
            const depth=(a.stage||0)>=3?1:0;
            s.life.ruin={depth,deepest:depth,phase:'guardian',variant:0,loot:[],salvage:0,
                contract:a.id,target:a.d===5?2:1,secured:false,rested:false,origin:s.region};
            s.battle.ruinBattle=true;s.battle.choice={battle:s.battle.id,ruinBattle:true,fx:{ruinAction:'guardian'},activity:10};
            s.event='ruin_scene';
        }else if(s.phase==='event'){
            s.phase='result';s.event=null;s.story=['기존 유적 의뢰는 별도의 유적 입장 버튼에서 이어갈 수 있다.'];
        }
    }
    if(ruinActive()){
        const r=ruinState();
        if(r.schema!==2){
            r.schema=2;r.theme=r.depth>0?'legacy':null;
            r.approachOrder=[r.variant??0];r.approachIndex=0;
        }
        if(s.phase==='event'||!event('ruin_scene'))ruinBuildEvent();
        if(!s.battle&&s.phase==='event'&&s.event!=='ruin_scene'){s.event='ruin_scene';s.story=[event('ruin_scene').story];}
    }else if(s.event==='ruin_entry'&&s.phase==='event'&&!event('ruin_entry')){
        // 저장된 입구 제안 복구. 진입 직전 상태는 아직 도시다.
        const pending=fixerState().active?.type===FIXER_RUIN;
        s.phase='result';ruinOffer(pending);
    }
}
function ruinAdvance(){
    if(!ruinActive())return false;
    s.day++;ruinBuildEvent();start('ruin_scene');return true;
}
function ruinBattleWin(b){
    // 전투 HP는 매번 재생성되므로 일반 자원에 실제 소모를 남긴다.
    const loss=Math.round(5+18*(1-Math.max(0,b.p.hp)/Math.max(1,b.p.max)));
    const spirit=Math.round(3+10*(1-Math.max(0,b.p.sp)/Math.max(1,b.p.spMax)));
    s.hp=Math.max(0,s.hp-loss);s.sp=Math.max(0,s.sp-spirit);
    line('전투 후유증 · 체력 -'+loss+' · 정신력 -'+spirit);
    if(!s.hp||!s.sp){ruinDeath();return false;}return true;
}
function ruinHud(parent){
    if(!ruinActive())return;const r=ruinState(),l=ruinLayers[r.depth];
    const box=el('section',null,parent,'hud-affiliation ruin-hud');
    el('strong','유적 · '+l.name,box);el('small',l.danger+' · '+(r.phase==='return'?'귀환 중':'탐사 중'),box);
    if(ruinTheme(r))el('small',ruinTheme(r).name+' · '+ruinTheme(r).keyword,box);
    el('small','임시 확보: '+r.salvage.toLocaleString()+'안'+(r.loot.length?' · 유물 '+r.loot.length+'개':''),box);
    if(r.contract)el('small',r.secured?'의뢰 물품 확보 · 귀환 필요':'지정 물품 미확보',box);
}
function ruinEntryButton(parent){
    if(ruinActive()||s.ending||s.phase==='create')return;
    const contract=fixerState().active?.type===FIXER_RUIN;
    const reason=ruinEntryReason(contract);
    const b=btn(contract?'유적 의뢰 입장':'유적 입장',()=>{if(ruinOffer(contract))page='story';},!!reason,parent);
    b.classList.add('ruin-entry-button');b.title=reason||'유적 입구로 이동';
}
