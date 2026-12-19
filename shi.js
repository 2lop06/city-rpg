// ============================================================
// shi.js — 시 협회 제식 장비, 전용 암살 계약 및 일반 인카운트.
// 계약 데이터 안에 준비 상태를 보존하므로 새로고침에도 진행이 유지된다.
// ============================================================
const shiPreparationKeys = ['judgment','focus','resolve'];
const shiPreparationNames = {judgment:'판단',focus:'집중',resolve:'각오'};
const shiPreparationNeed = [4,5,6,8,9,10];
const shiPreparationStages = ['의뢰의 무게','흔들리지 않는 집중','침묵의 시험','마지막 결의'];
const shiPreparationStats = ['int','agi','wil','int'];
// 단계마다 하나씩 뽑고 계약에 저장. 각 변형은 제목/본문/세 선택지·결과로 구성.
const shiVariants = [
    [
        ['봉인된 서류','검은 표지의 계약서가 책상 위에 놓인다. 서명은 없고, 짧은 문장과 협회의 인장만이 남아 있다. 당신에게 허락된 것은 계약을 완수할 책임뿐이다.','계약의 의미를 차분히 되짚는다','문장에 담긴 책임을 명확히 이해했다.','서류에 담긴 모순을 검토한다','쉽게 지나칠 수 있었던 불일치를 정리했다.','잠시 마음을 가다듬는다','짧은 침묵이 정신을 맑게 했다.'],
        ['서로 다른 평가','두 선임이 같은 의뢰를 두고 전혀 다른 의견을 낸다. 한 사람은 계약의 명료함을, 다른 사람은 그 이면의 불확실성을 이야기한다. 어느 쪽이든 결과에 대한 책임은 당신에게 남는다.','두 의견을 차분히 정리한다','상반된 판단을 하나의 기준으로 정리했다.','스스로의 해석을 제출한다','선임이 말없이 서류에 확인인을 찍었다.','판단을 잠시 보류한다','마음의 동요를 가라앉혔다.'],
        ['지워진 이름','의뢰서의 이름이 검은 선으로 지워져 있다. 담당자는 불필요한 사정까지 떠안지 말라며 문서를 돌려준다. 비어 있는 자리가 오히려 무겁게 느껴진다.','문서의 규정을 다시 확인한다','업무의 경계를 분명히 했다.','윤리적 갈등을 정리해 기록한다','스스로 감당해야 할 질문에 답을 내렸다.','서류를 덮고 호흡을 가다듬는다','잠시나마 불안이 줄었다.'],
        ['과장된 소문','사무실에 의뢰를 둘러싼 여러 소문이 돈다. 담당자는 소문에는 책임도 서명도 없다며 고개를 젓는다. 당신은 무엇을 믿을 것인지 정해야 한다.','확정된 사실만 분류한다','모호한 이야기를 걷어내자 판단이 선명해졌다.','기록의 불일치를 검토한다','불확실한 부분을 명확하게 표시했다.','소문에서 거리를 둔다','불필요한 긴장을 덜었다.']
    ],
    [
        ['새벽의 검집','정비실에는 금속을 닦는 소리만이 울린다. 옆자리의 동료는 검을 내려놓고 숨을 고른다. 고도의 집중력은 재능이라기보다 매일 반복하는 습관에 가깝다고 한다.','기본 훈련을 반복한다','흐트러졌던 감각이 차분해졌다.','고난도 모의 훈련을 수행한다','긴장 속에서도 집중을 유지했다.','동료와 잠시 쉰다','서로 한숨을 돌릴 여유를 얻었다.'],
        ['붉은 선','제복의 붉은 실밥 하나가 풀렸다. 작은 흠결에 마음이 걸리는 자신을 보고 선임은 모든 판단을 완벽하게 할 수는 없다고 말한다.','장비 점검을 마친다','하나씩 정리하면서 마음도 안정되었다.','집중력 시험을 치른다','산만함을 떨쳐 내고 시험을 마쳤다.','정비를 맡기고 쉰다','불필요하게 신경 쓰던 일을 내려놓았다.'],
        ['멈추지 않는 초침','대기실의 시계는 유난히 크게 울린다. 한 동료는 조급함이 가장 먼저 자신을 무너뜨린다고 이야기한다. 아무것도 하지 않는 시간이 오히려 어렵다.','정해진 훈련을 마친다','초조함을 한결 가라앉혔다.','고도의 정신 집중 시험에 도전한다','혼란 속에서도 주의를 잃지 않았다.','조용히 휴식한다','잠깐의 정적이 피로를 덜었다.'],
        ['반복의 무게','훈련 기록이 수십 장 쌓여 있다. 똑같은 시험을 다시 치른다는 사실에 지친 동료가 투덜댄다. 선임은 어제의 자신과 오늘의 자신은 같지 않다고 답한다.','기초 평가를 다시 받는다','작은 실수를 바로잡으며 균형을 찾았다.','상위 등급 모의 평가에 응한다','한계를 조금 더 넓힐 수 있었다.','오늘은 회복에 집중한다','지친 마음에 여유가 생겼다.']
    ],
    [
        ['공평이라는 말','식당의 오래된 문구를 두고 동료들이 논쟁한다. 죽음 앞에서 누구를 더 중요하게 여길 수 있느냐는 말은 쉽지만, 그 책임을 질 사람에게는 결코 가볍지 않다.','스스로 지킬 원칙을 정리한다','흔들릴 때 돌아갈 기준을 세웠다.','선임과 어려운 질문을 논의한다','정답은 없었지만 책임을 회피하지 않았다.','논쟁에서 물러나 쉰다','오래 남을 질문을 마음에 담았다.'],
        ['빈 의자','늘 같은 시간에 앉던 동료의 의자가 비어 있다. 아무도 그 까닭을 입에 올리지 않는다. 사소한 농담조차 이제는 그 사람의 기억을 떠올리게 한다.','동료의 몫을 기억한다','남아 있는 사람으로서 책임을 되새겼다.','자신의 감정을 글로 정리한다','혼란스러운 생각을 마주하고 정리했다.','잠시 자리를 비운다','차분히 슬픔을 받아들였다.'],
        ['되돌릴 수 없는 문장','계약의 결재란 앞에서 펜이 멈춘다. 동료는 결재 하나가 모든 책임을 없애는 것은 아니라고 말한다. 당신은 자신이 내릴 판단의 무게를 느낀다.','계약에 대한 책임을 되새긴다','결정을 남의 탓으로 돌리지 않겠다고 마음먹었다.','스스로의 결의를 보고한다','말로 표현한 결심이 한층 단단해졌다.','서류를 잠시 닫는다','마음을 다독이며 숨을 골랐다.'],
        ['낮은 목소리','신입이 당신에게 이 일을 오래 할 수 있느냐고 묻는다. 어느 누구도 손쉽게 답하지 못한다. 침묵은 무관심과 닮았지만, 때로는 지나치게 무거운 질문에 대한 답이기도 하다.','신입과 차분히 이야기한다','서로 지탱할 수 있는 생각을 나누었다.','자신의 직업관을 정리한다','불편한 질문도 외면하지 않았다.','오늘만은 말을 아낀다','잠깐의 고요가 생각을 가라앉혔다.']
    ],
    [
        ['마지막 서명','수많은 준비 끝에 남은 것은 한 장의 확인서다. 담당자는 일의 결과와 돌아오는 사람 모두가 중요하다고 말한다. 당신은 이제 스스로의 결단을 마주한다.','준비 기록을 검토한다','지금까지 내린 판단을 한데 모았다.','최종 모의 심사에 도전한다','결정 앞에서도 집중을 유지했다.','마지막으로 휴식한다','마음속의 불필요한 소음을 줄였다.'],
        ['말없이 건넨 차','동료가 아무 말 없이 따뜻한 차를 건넨다. 오늘도 각자 다른 계약을 맡고 돌아오겠지만, 이 짧은 순간만큼은 업무가 아닌 평범한 동료로 마주 앉는다.','남은 기록을 함께 확인한다','결정에 필요한 기준을 다시 정리했다.','차가 식기 전 마지막 평가를 받는다','감각을 흐리지 않고 시험을 마쳤다.','차를 천천히 마신다','짧지만 소중한 휴식을 누렸다.'],
        ['잠잠해진 대기실','사람들이 하나씩 대기실을 나선다. 남은 것은 정돈된 책상과 잠겨 있는 서류함뿐이다. 당신 역시 자신에게 맡겨진 일의 결말을 생각한다.','판단 기준을 마지막으로 정리한다','마지막 순간에 흔들리지 않을 기준을 확보했다.','집중을 요구하는 심사를 마친다','압박 속에서도 결의를 지켰다.','준비를 멈추고 쉰다','피로를 덜어 마음을 정돈했다.'],
        ['붉은 불빛','검은 창문에 제복의 붉은 선이 비친다. 화려한 승리도, 박수도 없는 일. 동료는 이곳에서는 결과보다 살아 돌아온 얼굴을 먼저 확인한다고 한다.','준비를 최종 점검한다','지금까지 겪은 일을 차분하게 정리했다.','자신의 결의를 심사받는다','끝까지 냉정을 유지해 시험을 통과했다.','눈을 감고 숨을 고른다','고요하게 마음을 가다듬었다.']
    ]
];
function shiActive() {
    return s.life.social.member==='assoc_shi' && !!fixerState().active?.shiAssassination;
}
function shiMarkContract(c) {
    if(c.association!=='assoc_shi'||c.type!==FIXER_ASSASSINATION||c.shiAssassination) return c;
    c.shiAssassination=true;
    c.money=Math.round(c.money*1.35/100)*100;
    return c;
}
function shiPlan(c=fixerState().active) {
    if(!c?.shiAssassination) return null;
    return c.shiPlan??={stage:0,judgment:0,focus:0,resolve:0,variants:shiVariants.map(v=>Math.floor(Math.random()*v.length)),results:[]};
}
function shiNeed(c=fixerState().active) {return shiPreparationNeed[c?.d]??5;}
function shiScore(p) {return shiPreparationKeys.reduce((n,k)=>n+(p?.[k]||0),0);}
function shiTier(c=fixerState().active) {
    const p=shiPlan(c); if(!p) return 'none';
    const distinct=shiPreparationKeys.filter(k=>p[k]>0).length;
    if(shiScore(p)>=shiNeed(c)&&distinct===3) return 'full';
    if(shiScore(p)>=Math.ceil(shiNeed(c)*.6)&&distinct>=2) return 'partial';
    return 'none';
}
const shiOpeningProfiles = {
    full:{label:'완전 성공',ratio:.30,stun:1.25},partial:{label:'부분 성공',ratio:.12,stun:.45},none:{label:'실패',ratio:0,stun:0}
};
function shiBeginAssassination(c) {
    // active는 발령 수락 시 복제된 객체다.
    shiPlan();
    line('시 협회 전용 암살 발령 · 준비 4단계 후 전투 · 완전 성공 기준 '+shiNeed(c)+'점 및 세 요소 확보.');
}
function shiAssassinationEvents(c=fixerState().active) {
    const p=shiPlan(c); if(!p) return;
    const keys=[['judgment','focus','resolve'],['focus','resolve','judgment'],['resolve','judgment','focus'],['judgment','resolve','focus']];
    for(let i=0;i<shiVariants.length;i++){
        const variant=shiVariants[i][p.variants[i]]||shiVariants[i][0], [title,story,normal,normalResult,risk,riskResult,rest,restResult]=variant;
        const [a,b,z]=keys[i], prep=(key,amount)=>({shiPrepare:{stage:i,key,amount}});
        const base={activity:5};
        const desc='\n\n준비 '+(i+1)+'/4 · '+shiPreparationStages[i]+' · '+shiPreparationKeys.map(k=>shiPreparationNames[k]+' '+p[k]).join(' / ')+' · 합계 '+shiScore(p)+' / '+shiNeed(c);
        put({id:'shi_prepare_'+i,title,story:story+desc,choices:[
            {...base,text:normal+' ('+shiPreparationNames[a]+' +2)',fx:prep(a,2),result:normalResult},
            {...base,text:risk+' (판정 · '+shiPreparationNames[b]+' +3 / 실패 +1)',test:{stat:shiPreparationStats[i],target:[4,6,8,11,15,20][c.d],base:72,step:5},fx:{...prep(b,3),sp:-3},result:riskResult,
                fail:{...base,fx:{...prep(b,1),sp:-3},result:'시험이 기대만큼 순조롭지는 않았다. 얻은 교훈만은 마음에 남겼다.'}},
            {...base,text:rest+' ('+shiPreparationNames[z]+' +1 · 정신력 +3)',fx:{...prep(z,1),sp:3},result:restResult}
        ]});
    }
    const tier=shiTier(c), opening=shiOpeningProfiles[tier];
    put({id:'shi_execute',title:'침묵의 종결',story:'모든 준비가 끝났다. 더 이상의 검토도, 미룰 수 있는 질문도 없다. 당신은 오롯이 협회의 해결사로서 의뢰의 결말을 맞이한다.\n\n'+fixerDanger[c.d]+' · 준비 '+shiScore(p)+' / '+shiNeed(c)+' · '+opening.label+' 예상 · 적의 시작 체력 '+Math.round((1-opening.ratio)*100)+'%',
        choices:[{text:'계약을 완수한다',battle:'fixerAssassinationEnemy'+c.d,shiContract:c.id,activity:15,fx:{fixerResult:'win'},failFx:{fixerResult:'fail'},result:'협회에 결과를 보고했다. 계약이 종결되었다.'}]});
}
function shiEffect(f) {
    if(!shiActive()||!f.shiPrepare)return;
    const c=fixerState().active,p=shiPlan(c),x=f.shiPrepare;
    if(p.stage!==x.stage||s.event!=='shi_prepare_'+p.stage||!shiPreparationKeys.includes(x.key)||![1,2,3].includes(x.amount))return;
    const before=p[x.key];
    p[x.key]=Math.min(6,before+x.amount);
    const gained=p[x.key]-before;
    p.results.push({stage:p.stage,key:x.key,amount:gained,variant:p.variants[p.stage]});
    p.stage++; c.stage=p.stage; c.due=s.day+1;
    line('준비 · '+shiPreparationNames[x.key]+' +'+gained+' · 합계 '+shiScore(p)+' / '+shiNeed(c));
}
function shiAssassinationAdvance() {
    if(!shiActive())return false;
    const c=fixerState().active,p=shiPlan(c);
    shiAssassinationEvents(c);
    start(p.stage<4?'shi_prepare_'+p.stage:'shi_execute');
    return true;
}
function shiRestoreEvents() {
    if(shiActive()) shiAssassinationEvents();
    else if(s.phase==='result'&&/^shi_(prepare_|execute)/.test(s.event||'')){
        const c=fixerState().history.at(-1);if(c?.shiAssassination)shiAssassinationEvents(c);
    }
}
function shiAttachBattle(b,choice) {
    if(!shiActive()||s.event!=='shi_execute'||b.shiOpening)return;
    const c=fixerState().active;
    if(choice.shiContract!==c.id||choice.battle!=='fixerAssassinationEnemy'+c.d||shiPlan(c).stage!==4)return;
    const tier=shiTier(c),v=shiOpeningProfiles[tier];
    const lost=Math.min(b.q.max-1,Math.round(b.q.max*v.ratio));
    b.q.hp=Math.max(1,b.q.max-lost); b.q.stun=v.stun;
    b.shiOpening={tier,label:v.label,lost,stun:v.stun};
    c.shiOpening={...b.shiOpening};
    blog(b,'암살 '+v.label+(lost?' · 선제 일격 '+lost+' 피해 · '+v.stun+'초 경직':' · 정상 상태로 전투 시작'));
}
function shiHud(parent) {
    const c=fixerState().active,p=shiPlan(c); if(!p)return;
    el('small','암살 · '+(p.stage<4?shiPreparationStages[p.stage]+' '+(p.stage+1)+'/4':'최종 판정'),parent);
    el('small',shiPreparationKeys.map(k=>shiPreparationNames[k]+' '+p[k]).join(' / '),parent);
    el('small','준비 '+shiScore(p)+' / '+shiNeed(c)+' · 세 요소 모두 필요',parent,'muted');
    if(p.stage>=4)el('small','예상 결과 · '+shiOpeningProfiles[shiTier(c)].label,parent);
}

// 제식 장비: 독자적인 적색 일본도와 검은 제복. 과/부장에 따라 성능 변경.
gear.shiKatana={name:'시 협회 제식도',slot:'weapon',atk:15,type:'참격',price:0,factionIssue:true,placements:[['right','left']],description:'검은 손잡이와 은은하게 붉은빛을 띠는 곡선 검신. 빠른 판단과 집중된 일격을 위한 제식도.'};
gear.shiUniform={name:'시 협회 제복',slot:'armor',def:7,price:0,factionIssue:true,placements:[['top','bottom']],description:'검은 외투와 바지에 목·손목·허리·발목을 잇는 붉은 식별선을 두른 제복.'};
function syncShiIssue() {
    const a=s.life.social.member==='assoc_shi'?associationState():null;
    for(const id of ['shiKatana','shiUniform']){
        if(a)s.items[id]=1;
        else if(!s.battle){delete s.items[id];s.loadout=s.loadout.filter(x=>x.id!==id);}
    }
    const hp=associationEquipmentBudget(a,.92);
    gear.shiUniform.combat={hp:hp-100};gear.shiUniform.def=Math.round(hp/40);
    associationIssuedWeapon('shiKatana',a,hp,.82,1.07);
    gear.shiKatana.keywordRules=[{keyword:'호흡',power:2,count:1,every:3}];
    gear.shiKatana.skill=combatSkill({key:'moment',name:'찰나',cd:7.5,firstDelay:0,trigger:'timer',condition:{targetGaugeAbove:.75},description:'적 공격 준비 75% 이상일 때 공격력 250% 참격. 명중 시 공격 준비 45% 감소.',effects:[{type:'damage',damageType:'참격',multiplier:2.5,onHit:[{type:'gauge',target:'enemy',amount:-.45}]}]});
    gear.shiKatana.skills=[combatSkill({key:'red-line',name:'적선',cd:12,firstDelay:0,trigger:'manual',condition:{any:[{targetStunned:true},{targetHpBelow:.38}]},description:'수동 · 적이 경직 상태이거나 체력 38% 이하일 때 공격력 320% 참격.',effects:[{type:'damage',damageType:'참격',multiplier:3.2,critical:true}]})];
    gear.shiUniform.skill=combatSkill({key:'still-breath',name:'흐트러지지 않는 호흡',cd:0,maxUses:1,trigger:'start',description:'전투 시작 시 호흡 횟수 8 획득. 6초 동안 명중률 +12%p 및 치명타 확률 +10%p.',effects:[{type:'keywords',rules:[{keyword:'호흡',power:0,count:8,target:'self'}]},{type:'buff',name:'흐트러지지 않는 호흡',duration:6,mods:{accuracy:.12,crit:.10}}]});
}
const shiGeneralStories=[
    ['equal','죽음의 무게','선임은 신분에 따라 계약의 무게를 달리하는 순간 이곳의 원칙이 무너진다고 말한다. 그러나 그 원칙이 모든 고민을 없애 주는 것은 아니다. 비어 있는 의자에는 아직 돌아오지 못한 동료의 외투가 걸려 있다.',['원칙과 책임에 대해 이야기한다','자신이 감당해야 할 책임을 돌아보았다.',{sp:2}],['말없이 이야기를 듣는다','그 말이 항상 쉬운 것은 아님을 이해했다.',{}]],
    ['sealed','봉인된 이름','입사한 지 얼마 되지 않은 동료가 기록에 남지 않는 이름의 의미를 묻는다. 불빛 아래 봉인된 문서를 바라보며 당신도 한때 같은 질문을 했음을 기억한다.',['비밀 유지의 규정을 설명한다','동료는 더 이상의 질문을 하지 않았다.',{sp:2}],['그 질문의 무게를 함께 생각한다','두 사람은 한동안 말없이 앉아 있었다.',{sp:1}]],
    ['overwork','끝나지 않는 발령','문서 더미가 끝없이 늘어나는데 담당자는 빈 책상을 찾지 못한다. 동료가 대답 대신 깊은 한숨을 내쉬었다. 일의 완수와 사람이 버틸 수 있는 한계가 언제나 일치하는 것은 아니다.',['휴식을 권하고 업무를 나눈다','서로의 부담을 조금 덜었다.',{hp:-2,sp:3}],['상부에 과중한 업무를 보고한다','누적된 피로에 대한 기록을 남겼다.',{}]],
    ['redseam','낡은 붉은 실','제복의 손목에 붉은 실이 풀려 있다. 정비 담당자는 헐거워진 장식 하나에도 사람의 생활이 드러난다고 웃으며 바늘을 찾는다.',['정비를 함께 돕는다','평범한 대화를 나누며 긴장을 덜었다.',{sp:3}],['장비를 맡기고 기다린다','새로 수선된 제복을 돌려받았다.',{}]],
    ['silence','조용한 식당','늘 분주하던 식당이 오늘은 조용하다. 협회의 사람들이 한 사람씩 앉아 있지만 누구도 업무에 대한 이야기를 시작하지 않는다. 그 침묵이 묘하게 편안하다.',['동료들과 따뜻한 식사를 한다','짧은 식사가 몸과 마음에 여유를 주었다.',{hp:2,sp:2}],['조용히 차를 마신다','정신을 잠시 쉴 수 있었다.',{sp:3}]],
    ['rookie','처음 지급받은 검','신입이 지급받은 검을 두 손에 올린 채 선임의 말을 듣고 있다. 그에게 제식 장비는 소속의 증명인 동시에 감당해야 할 책임처럼 보인다.',['기초 훈련에 함께 참여한다','신입과 함께 기본기를 되새겼다.',{sp:2}],['장비 담당자를 소개한다','신입은 정비실에 인사를 하러 갔다.',{}]],
    ['report','결과와 빈칸','보고서에는 완료 여부와 의뢰 번호만 정갈하게 적혀 있었다. 보고서를 닫으려던 당신은 그 몇 줄 밖에 존재하는 일들을 떠올렸다.',['동료의 컨디션을 기록한다','사람의 상태라는 사실도 업무의 일부로 남겼다.',{sp:2}],['정해진 형식으로 제출한다','서류가 접수되었다.',{}]],
    ['rumor','소문의 값','누군가 협회에 대한 소문을 길게 늘어놓다가 당신의 제복을 보고 말을 멈춘다. 불안과 호기심이 섞인 표정이다.',['불필요한 소문을 바로잡는다','확인된 내용만 간단히 설명했다.',{sp:1}],['침묵한 채 지나간다','당신은 별다른 말을 보태지 않았다.',{}]],
    ['desk','돌아오지 않은 사람','동료의 책상에 오래된 찻잔이 놓여 있다. 며칠 전부터 아무도 그 자리를 사용하지 않는다. 발령은 계속되지만 누군가를 기억하는 시간도 필요하다.',['책상을 정돈하고 인사를 남긴다','그 사람이 함께 일했던 시간을 떠올렸다.',{sp:2}],['잠시 묵념한다','조용한 시간을 보냈다.',{sp:1}]],
    ['spar','훈련장의 판정','모의 전투 평가가 끝났다. 선임은 무조건 공격을 반복하는 것보다 적절한 판단을 내리는 것이 중요하다고 평가한다.',['판정 기록을 함께 검토한다','집중과 판단의 균형을 되새겼다.',{sp:3}],['기초 훈련을 반복한다','몸은 피로했지만 정신은 한결 맑아졌다.',{hp:-3,sp:4}]],
    ['dispute','의뢰의 경계','새로 들어온 서류의 요구사항이 계약서와 맞지 않아 담당자 두 사람이 논쟁 중이다. 돈을 더 지급하겠다는 말만으로 모든 책임을 덮을 수는 없다.',['계약의 문구를 검토한다','해석의 불일치를 분명히 정리했다.',{sp:2}],['정식 심사로 넘긴다','담당자에게 검토를 요청했다.',{}]],
    ['redclock','늦은 귀환','동료가 뒤늦게 사무실로 돌아온다. 지친 표정으로도 그는 먼저 자신이 맡은 문서를 정리한다. 일상이 이어진다는 사실이 곧 무사함의 증거인 듯하다.',['함께 마무리하고 휴식을 권한다','동료가 짧게 감사의 말을 남겼다.',{sp:3}],['돌아온 것을 맞이한다','그는 가볍게 고개를 숙이고 자리에 앉았다.',{sp:1}]]
];
for(const [id,title,story,...options] of shiGeneralStories)root({id:'shi_general_'+id,title,story,gate:{member:'assoc_shi'},weight:3,activity:10,choices:options.map(([text,result,fx])=>({text,result,fx}))});
function shiGeneralAdvance() {
    if(s.life.social.member!=='assoc_shi'||fixerState().active||s.zones.pending||s.destination!=null||Math.random()>=.5)return false;
    const fresh=shiGeneralStories.filter(x=>!(s.life.recent||[]).includes('shi_general_'+x[0])),pool=fresh.length?fresh:shiGeneralStories;
    start('shi_general_'+pool[Math.floor(Math.random()*pool.length)][0]);return true;
}

// 시 협회 1과 입성 — 먹물의 번짐, 느린 흰 붓획, 마지막의 붉은 일필.
// SVG 자체의 채움과 붓의 이동을 별개로 편집한다. staticArt=true는 완성 인장만 반환.
// 검은 인장과 물방울을 마스크 및 독립 레이어로 분리하여 필터 없이 표현한다.
function shiAscensionEmblem(staticArt = false) {
    const strokes = [
        {
            key:'white-head', color:'#faf7f1', delay:.91, duration:.65, width:42,
            track:'M66 83C105 88 157 77 205 63',
            ink:`<path d="M59 80Q83 84 115 77Q147 69 176 60Q190 55 199 60Q207 64 208 72Q186 73 166 80Q123 94 100 94Q72 93 59 80Z"/>
<path d="M65 84Q91 92 116 88L103 91Q83 93 65 84Z" fill="#111010" opacity=".5"/>`
        },
        {
            key:'white-sweep', color:'#faf7f1', delay:1.68, duration:.48, width:38,
            track:'M177 98Q194 100 180 118Q165 132 146 137',
            ink:`<path d="M172 94Q185 90 194 100Q199 110 183 122Q166 135 144 140Q162 128 174 114Q185 102 172 94Z"/>`
        },
        {
            key:'white-hook', color:'#faf7f1', delay:2.29, duration:1.05, width:46,
            track:'M154 86C147 116 141 161 151 184C164 205 209 196 230 171',
            ink:`<path d="M145 87Q159 82 166 92C162 108 154 136 154 158Q153 183 165 191Q183 201 209 189Q226 181 233 161Q235 179 224 192Q204 213 173 209Q151 207 141 190Q131 172 134 147Q137 111 145 87Z"/>
<path d="M149 101Q142 136 143 158L141 145Q141 120 149 101Z" fill="#171314" opacity=".4"/>
<path d="M165 200Q186 207 208 196Q192 208 173 204Z" fill="#171314" opacity=".4"/>`
        },
        {
            // 붉은 획 전체가 하나의 연속된 마스크로 순간적으로 드러난다.
            key:'red-strike', color:'#f3273c', delay:3.52, duration:.24, width:46,
            track:'M119 91Q109 123 75 146Q99 159 136 140Q134 119 133 98Q131 148 105 177Q87 199 56 217',
            ink:`<path d="M115 90Q122 83 133 91Q131 104 119 119Q103 139 89 145Q109 154 137 139L143 144Q121 165 88 157Q70 156 66 148Q91 128 103 110Z"/>
<path d="M129 95Q138 92 145 101Q140 128 127 153C115 184 85 207 53 220Q83 197 99 177Q120 151 124 125Q128 106 129 95Z"/>
<path d="M98 151L114 151L128 145L117 153Z" fill="#64111b" opacity=".48"/>`
        }
    ];
    const defs=staticArt?'':`<defs>
<mask id="sha-disc-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="280" height="280" style="mask-type:luminance">
  <ellipse class="sha-pool" cx="139" cy="143" rx="157" ry="151" fill="#fff"/>
  <circle class="sha-pool-lobe" style="--sha-lobe-delay:.12s" cx="79" cy="112" r="70" fill="#fff"/>
  <circle class="sha-pool-lobe" style="--sha-lobe-delay:.18s" cx="193" cy="165" r="70" fill="#fff"/>
</mask>
${strokes.map(q=>`<mask id="sha-${q.key}" maskUnits="userSpaceOnUse" x="0" y="0" width="280" height="280" style="mask-type:luminance"><path class="sha-ink-track${q.key==='red-strike'?' sha-fast-track':''}" style="--sha-delay:${q.delay}s;--sha-duration:${q.duration}s" d="${q.track}" fill="none" stroke="#fff" stroke-width="${q.width}" stroke-linecap="round" stroke-linejoin="round" pathLength="100"/></mask>`).join('')}
</defs>`;
    const ink=strokes.map(q=>`<g class="sha-stroke sha-${q.key}" fill="${q.color}" ${staticArt?'':`mask="url(#sha-${q.key})"`}>${q.ink}</g>`).join('');
    // 최종적으로 남는 둥근 물방울. 각기 다른 거리와 크기로 튀도록 독립 움직임을 준다.
    const drops=[
        [34,104,8,10,-23,.16], [45,69,5,7,28,.20], [28,135,4,5,15,.18],
        [61,48,3,5,38,.22], [232,68,6,8,-35,.19], [251,104,5,6,23,.23],
        [251,160,8,11,18,.18], [236,196,4,6,-18,.22], [29,184,3,4,-24,.26],
        [77,239,3,5,39,.27], [210,231,4,5,-31,.26]
    ];
    const splats=drops.map(([x,y,rx,ry,rot,delay])=>`<g class="sha-drop" style="--sha-x:${(140-x)*.7}px;--sha-y:${(142-y)*.7}px;--sha-drop-delay:${delay}s"><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${rot} ${x} ${y})" fill="#070609" stroke="#b8b0a8" stroke-width="1.2"/></g>`).join('');
    return `<svg viewBox="0 0 280 280" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
${defs}
${staticArt?'':`<g class="sha-impact" fill="#060508">
  <path d="M140 25Q155 57 152 78Q149 98 138 101Q125 97 125 79Q125 56 140 25Z"/>
</g>
<g class="sha-black-fx" fill="#080709" stroke="#7e6a70" stroke-width=".6">
  <path d="M140 140Q61 79 8 61Q72 102 107 145Z"/><path d="M142 137Q214 56 267 34Q209 79 173 153Z"/>
  <path d="M136 145Q50 184 9 237Q76 197 141 170Z"/><path d="M144 145Q229 160 279 215Q228 183 170 160Z"/>
  <circle cx="13" cy="113" r="3"/><circle cx="263" cy="58" r="4"/><circle cx="260" cy="224" r="3"/><circle cx="52" cy="245" r="2"/>
</g>`}
<g class="sha-disc" ${staticArt?'':'mask="url(#sha-disc-mask)"'}>
  <path d="M140 24C177 24 207 38 228 62C242 78 245 93 249 109Q254 119 249 128Q256 152 248 171C245 190 232 211 214 226Q189 245 158 249Q128 257 99 245C68 238 44 217 32 191Q23 172 27 152Q18 131 30 113C34 85 46 65 69 47Q102 24 140 24Z" fill="#070609" stroke="#bab5af" stroke-width="1.6" stroke-linejoin="round"/>
  <g fill="none" stroke="#f1ece2" stroke-linecap="round">
    <path d="M78 43Q111 24 140 27Q178 25 205 45" stroke-width="1.4" opacity=".7"/>
    <path d="M38 87Q27 108 28 124M30 143Q26 171 39 193" stroke-width="1.2" opacity=".62"/>
    <path d="M69 226Q94 244 118 247M164 247Q197 242 219 218" stroke-width="1.3" opacity=".65"/>
    <path d="M240 82Q249 101 249 117M251 143Q254 154 247 172" stroke-width="1.05" opacity=".65"/>
  </g>
</g>
${splats}
${ink}
${staticArt?'':`<g class="sha-red-fx" fill="#ff3449" pointer-events="none">
   <path d="M57 218L115 165L64 215Z" opacity=".8"/>
   <path d="M51 219L42 225L48 225Z"/><circle cx="43" cy="213" r="2"/>
   <circle cx="58" cy="232" r="2.4"/><circle cx="147" cy="142" r="2"/>
   <path d="M139 145L160 137L150 145Z" opacity=".6"/>
</g>`}
</svg>`;
}

function shiAscensionScene() {
    if(document.querySelector('.shi-ascension'))return;
    const d=document.createElement('dialog');
    d.className='oracle-ascension shi-ascension';
    d.setAttribute('aria-label','시 협회 1과 진입 연출');
    const art=el('div',null,d,'oracle-ascension-art shi-ascension-art');
    const logo=el('div',null,art,'shi-ascension-logo');
    logo.innerHTML=shiAscensionEmblem();
    el('div','SHI ASSOCIATION',art,'sha-kicker');
    el('h2','시 협회',art,'sha-title');
    el('p','죽음 앞에 차등은 없다',art,'sha-subtitle');
    const b=el('button','계속',art,'sha-continue');
    b.type='button';
    b.onclick=()=>d.close();
    d.addEventListener('close',()=>d.remove(),{once:true});
    document.body.append(d);
    prepareReleaseCeremony(d,art,b,"shi");
    d.showModal();
}
