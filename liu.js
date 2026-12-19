// 리우 협회 — 지급 장비, 전용 스킬, 감정 고조, 집단 의뢰 및 전투.
// 장비는 과별로 해금되며 기존 지급 규격과 함께 성장한다.
const liuWeapons = {liuGloves:6,liuHanSword:3,liuGlaive:2,liuTwinSwords:1};
const liuIssue = {...liuWeapons,liuUniform:6,liuCoat:4};
const liuWeaponSlots = id => id==='liuHanSword'?['right']:['right','left'];
const liuDefaultWeapon = section => section<=1?'liuTwinSwords':section===2?'liuGlaive':section===3?'liuHanSword':'liuGloves';
for(const [id,name,type,description] of [
    ['liuGloves','리우 협회 제식 장갑','타격','팔극권을 위한 한 쌍의 강화 장갑. 감정이 고조될수록 불꽃이 피어난다.'],
    ['liuHanSword','리우 협회 제식 한검','참격','곧게 뻗은 양날과 열전도 장치가 있는 검. 3과부터 지급.'],
    ['liuGlaive','리우 협회 제식 언월도','참격','긴 자루와 달처럼 휘어진 검신을 가진 중량 무기. 2과부터 지급.'],
    ['liuTwinSwords','리우 협회 제식 쌍검','참격','두 자루가 한 조를 이루는 고위 과의 제식 무기. 1과부터 지급.']
]) gear[id]={name,slot:'weapon',type,atk:10,price:0,factionIssue:true,placements:id==='liuHanSword'?[['right'],['left']]:[['right','left']],description};
gear.liuUniform={name:'리우 협회 제복',slot:'armor',def:7,price:0,factionIssue:true,placements:[['top','bottom']],description:'흰 셔츠, 붉은 넥타이, 검은 정장.'};
gear.liuCoat={name:'리우 협회 적색 외투 제복',slot:'armor',def:12,price:0,factionIssue:true,placements:[['top','bottom']],description:'4과 이상에게 추가 지급되는 적색 외투를 갖춘 제복. 기본 제복과 중복 착용하지 않는다.'};
function syncLiuIssue(){
    const a=s.life.social.member==='assoc_liu'?associationState():null;
    for(const [id,section] of Object.entries(liuIssue)){
        if(a&&a.section<=section)s.items[id]=Math.max(1,s.items[id]||0);
        else if(!s.battle){delete s.items[id];s.loadout=s.loadout.filter(x=>x.id!==id);}
    }
    const hp=associationEquipmentBudget(a,.93);
    for(const id of ['liuUniform','liuCoat']){
        const g=gear[id],strong=id==='liuCoat';
        g.def=Math.round(hp/(strong?37:45));
        g.combat={hp:Math.round(hp*(strong?1:.94))-100};
        g.skill=combatSkill({key:'resolve',name:'동료의 신뢰',trigger:'start',cd:0,maxUses:1,description:'전투 시작 시 6초간 피해량 10% 감소.',effects:[{type:'buff',name:'동료의 신뢰',duration:6,mods:{damageTaken:.9}}]});
    }
    for(const [id,share,rate] of [['liuGloves',.78,1.7],['liuHanSword',.83,1.2],['liuGlaive',.86,.85],['liuTwinSwords',.84,1.55]]){
        const g=gear[id];
        associationIssuedWeapon(id,a,hp,share,rate);
        g.keywordRules=[{keyword:'화상',power:id==='liuGlaive'?3:2,count:1,every:2}];
        const moves={
            liuGloves:['팔극 · 진각','타격',2.2,6],
            liuHanSword:['한검 · 홍련','참격',2.6,7],
            liuGlaive:['언월 · 염파','참격',2.8,8],
            liuTwinSwords:['쌍검 · 연화','참격',2.4,6]
        };
        const [name,type,mult,cd]=moves[id];
        g.skill=combatSkill({key:'liuStrike',name,cd,firstDelay:2,trigger:'timer',description:'공격력 '+Math.round(mult*100)+'% 피해. 명중 시 화상 위력 3, 횟수 2 부여.',effects:[{type:'damage',damageType:type,multiplier:mult,onHit:[{type:'keywords',rules:[{keyword:'화상',power:3,count:2}]}]}]});
        g.skills=[];
        if((a?.section??6)<=4&&id==='liuGloves')g.skills.push(combatSkill({key:'liuHandblade',name:'수도 · 열단',cd:8,firstDelay:0,trigger:'manual',condition:{liuEmotionAbove:30},description:'수동 · 감정 30 이상. 공격력 300% 참격, 화상 위력 4, 횟수 2.',effects:[{type:'damage',damageType:'참격',multiplier:3,onHit:[{type:'keywords',rules:[{keyword:'화상',power:4,count:2}]}]}]}));
        if(id==='liuGlaive')g.skills.push(combatSkill({key:'liuSweep',name:'언월 · 화륜',cd:13,firstDelay:0,trigger:'manual',condition:{liuEmotionAbove:60},description:'수동 · 감정 60 이상. 집중 대상 260% 참격. 집단전에서는 명중 시 다른 적에게도 공격력 110% 피해와 화상 위력 2, 횟수 1을 확산한다.',effects:[{type:'damage',damageType:'참격',multiplier:2.6,onHit:[{type:'liuSplash',multiplier:1.1,power:2,count:1}]}]}));
        if(id!=='liuGloves'&&id!=='liuGlaive')g.skills.push(combatSkill({key:'liuBlaze',name:'홍염의 공세',cd:11,firstDelay:0,trigger:'manual',condition:{liuEmotionAbove:60},description:'수동 · 감정 60 이상. 공격력 320% 피해, 명중 시 화상 위력 5, 횟수 3.',effects:[{type:'damage',damageType:type,multiplier:3.2,onHit:[{type:'keywords',rules:[{keyword:'화상',power:5,count:3}]}]}]}));
    }
}
function liuAttachEmotion(b){
    if(b.weapons.some(id=>Object.hasOwn(liuWeapons,id)))b.liuEmotion=0;
}
function liuEmotionLevel(b){return Math.min(3,Math.floor((b.liuEmotion||0)/30));}
function liuEmotionFactor(b){return 1+.08*liuEmotionLevel(b);}
function liuEmotionGain(b,amount){
    if(b.liuEmotion==null||b.done)return;
    const before=liuEmotionLevel(b);
    b.liuEmotion=Math.min(100,b.liuEmotion+amount);
    if(liuEmotionLevel(b)>before)blog(b,'리우 · 감정 '+liuEmotionLevel(b)+'단계 · 불꽃이 거세진다.');
}
function liuOnHit(b,id,target){
    if(!Object.hasOwn(liuWeapons,id)||b.liuEmotion==null)return;
    liuEmotionGain(b,5);
    const level=liuEmotionLevel(b);
    if(level&&target.hp&&target.k.화상)applyKw(b,target,'화상',level,0);
}

// 전투 의뢰를 집단 계약으로 선언. 저장된 발령 목록은 복원 시에도 변환한다. 이미 진행 중인 일반 의뢰는 건드리지 않는다.
function liuMarkContract(c){
    if(c.association!=='assoc_liu'||c.type!==0||c.liuGroup)return c;
    c.liuGroup=true;c.money=Math.round(c.money*1.3/100)*100;
    return c;
}
function liuTeamSize(c){return c.section<=3?4:3;}
function liuDutyEvents(c){
    if(!c.liuGroup)return false;
    put({id:'fixer_task_start',title:'전열의 구성',story:c.place+'에서 조직적인 적대 세력이 포착되었다. 같은 과의 동료들이 함께 배치되었다. 지휘관은 상대의 지휘관과 마주하고, 나머지는 서로 빈틈을 메우며 전진한다. 누구도 혼자 살아 돌아오는 것을 온전한 승리라 부르지 않는다.\n\n'+liuTeamSize(c)+' 대 '+liuTeamSize(c)+' 집단 교전 예정.',choices:[{text:'동료들과 전열을 맞춘다',fx:{fixerResult:'stage'},activity:10,result:'동료들의 위치와 각자의 역할을 확인했다. 부대는 다음 교전 지점으로 향한다.'}]});
    put({id:'fixer_task_end',title:'불꽃이 번지는 전선',story:'적과 아군의 대열이 '+c.place+'에서 서로 마주했다. 앞선 대원의 뒤를 또 다른 대원이 잇는다. 지휘관의 깃발이 흔들리는 순간, 양측의 긴장이 마침내 불꽃처럼 번지기 시작했다.\n\n전원 제압 시 승리. 당신이 쓰러지면 패배. 지휘관이 쓰러지면 해당 진영의 사기가 하락한다.',choices:[{text:'동료들과 함께 돌격한다',battle:'liuEnemy'+c.d,liuContract:c.id,activity:20,fx:{fixerResult:'win'},failFx:{fixerResult:'fail'},result:'전투 종료 후 동료들의 생존을 확인하고 부대의 임무 보고서를 작성했다.'}]});
    return true;
}
for(let d=0;d<6;d++)enemies['liuEnemy'+d]={...enemies['fixerEnemy'+d],name:'적대 전투 부대'};
const liuAllyNames=['선임 협회원','동료 협회원','후위 협회원'];
function liuAttachBattle(b,choice){
    const c=fixerState().active;
    if(!c?.liuGroup||choice.liuContract!==c.id||choice.battle!=='liuEnemy'+c.d)return;
    const n=liuTeamSize(c),e=enemies[b.id];
    const ownHP=associationEquipmentBudget({section:c.section},.76);
    const npc=(id,name,leader,hp,atk,rate)=>({...unit(Math.round(hp),100),spMax:100,id,name,leader,atk,rate});
    b.p.id='player';b.p.name=s.life.name;b.p.leader=!!c.head;
    b.liuGroup={
        allies:Array.from({length:n-1},(_,i)=>npc('ally'+i,!c.head&&i===0?'리우 분대장':liuAllyNames[i],!c.head&&i===0,ownHP*(i===0&&!c.head?1.14:1),ownHP/17*(i===0&&!c.head?1.16:1),1.0+i*.08)),
        enemies:Array.from({length:n},(_,i)=>npc('enemy'+i,i===0?'적 지휘관':'적 전투원 '+i,i===0,e.hp*(i===0?.82:.64),e.atk*(i===0?1:.70),.95+i*.06)),
        focus:null,allyBroken:false,enemyBroken:false,section:c.section
    };
    liuSelectTarget(b,b.liuGroup.enemies[c.head?0:1].id,false);
    blog(b,'리우 협회 · '+n+' 대 '+n+' 집단전 · '+(c.head?'당신은 지휘관이다.':'분대장의 지휘에 따라 싸운다.'));
}
function liuGroupUnits(b){return [b.p,...b.liuGroup.allies,...b.liuGroup.enemies];}
function liuBindTarget(b){
    const g=b.liuGroup;if(!g)return;
    b.q=g.enemies.find(x=>x.id===g.focus)||g.enemies[0];
}
function liuSelectTarget(b,id,announce=true){
    const g=b.liuGroup;
    const target=g?.enemies.find(x=>x.id===id&&x.hp>0);
    if(!target||b.done)return false;
    g.focus=id;b.q=target;
    if(announce)blog(b,'집중 공격 대상 · '+target.name);
    return true;
}
function liuGroupOutcome(b){
    const g=b.liuGroup;if(b.done)return true;
    const allies=[b.p,...g.allies];
    for(const [list,key,label] of [[allies,'allyBroken','아군'],[g.enemies,'enemyBroken','적군']]){
        if(!g[key]&&list.some(x=>x.leader&&x.hp<=0)){
            g[key]=true;
            for(const u of list.filter(x=>x.hp>0)){u.sp=Math.max(0,u.sp-25);u.stun=Math.max(u.stun,1.5);}
            blog(b,label+' 지휘관 전투 불능 · 남은 대원의 정신력 -25, 경직 1.5초, 공격력 -20%');
        }
    }
    if(!b.p.hp){resolveBattle(b,'lose');return true;}
    if(g.enemies.every(x=>!x.hp)){resolveBattle(b,'win');return true;}
    if(!b.q.hp)liuSelectTarget(b,g.enemies.find(x=>x.hp).id);
    return false;
}
function liuNpcDamage(b,u,n,kind='physical'){
    if(u===b.p||u===b.q)return hurt(b,u,n,kind);
    const d=Math.max(0,Math.round(n*skillMod(b,u,'damageTaken',1)));
    const shield=Math.min(u.shield||0,d);u.shield=(u.shield||0)-shield;
    const actual=Math.min(u.hp,d-shield);u.hp-=actual;
    if(actual)liuGroupFlash(b,u);
    return actual;
}
function liuGroupBurn(b){
    for(const u of liuGroupUnits(b)){
        if(!u.hp||!u.k.화상)continue;
        const d=liuNpcDamage(b,u,u.k.화상.power*resist(b,u,'화상'),'burn');consume(u,'화상');
        if(u===b.p||u===b.q)skillStatusEvent(b,u,'화상',d);
        if(d)blog(b,u.name+' · 화상 '+d+' 피해');
    }
}
function liuNpcTarget(b,u,other){
    const live=other.filter(x=>x.hp>0);
    if(u.leader)return live.find(x=>x.leader)||live[0];
    const nonleaders=live.filter(x=>!x.leader),pool=nonleaders.length?nonleaders:live;
    return pool.find(x=>x.id===u.target)||pool[(Number(u.id.slice(-1))||0)%pool.length];
}
function liuGroupTick(b,dt){
    const g=b.liuGroup,all=[b.p,...g.allies];
    for(const u of [...g.allies,...g.enemies]){
        if(!u.hp||b.done)continue;
        if(u.stun>0){u.stun=Math.max(0,u.stun-dt);continue;}
        if(skillLocked(b,u))continue;
        const ally=g.allies.includes(u),v=liuNpcTarget(b,u,ally?g.enemies:all);
        if(!v)continue;u.target=v.id;
        u.gauge+=dt*u.rate;
        if(u.gauge<1)continue;
        u.gauge-=1;u.attacks++;
        if(u.k.출혈){liuNpcDamage(b,u,u.k.출혈.power,'bleed');consume(u,'출혈');if(!u.hp){if(liuGroupOutcome(b))return;continue;}}
        if(v!==b.p&&Math.random()>=attackChance(u,b)){blog(b,u.name+' · 빗나감');continue;}
        const factor=(ally?g.allyBroken:g.enemyBroken) ? .8 : 1;
        if(v===b.p){
            // 플레이어에게 향하는 공격은 기존 방어·회피·반격 엔진을 그대로 사용한다.
            const focused=g.focus;
            b.q=u;b.liuIncomingFactor=u.atk/enemies[b.id].atk*factor;
            try{u.attacks--;attack(b,u,b.p);}finally{delete b.liuIncomingFactor;g.focus=focused;liuBindTarget(b);}
        }else{
            let amount=u.atk*factor*(.9+Math.random()*.2);
            if(u.k.호흡&&Math.random()<Math.min(1,u.k.호흡.power*.05)){amount*=1.6;consume(u,'호흡');}
            const d=liuNpcDamage(b,v,amount);
            if(v.hp&&v.k.파열){liuNpcDamage(b,v,v.k.파열.power,'rupture');consume(v,'파열');}
            if(v.hp&&v.k.침잠){v.sp=Math.max(0,v.sp-v.k.침잠.power);consume(v,'침잠');}
            liuGroupStrikeFlash(b,u);
            if(ally&&v.hp&&u.attacks%2===0)applyKw(b,v,'화상',2,1);
            if(ally&&d>0)liuEmotionGain(b,1);
            blog(b,u.name+' → '+v.name+' · '+d+' 피해');
        }
        if(liuGroupOutcome(b))return;
    }
}
function liuGroupComplete(b){
    if(!b.liuGroup)return;
    const g=b.liuGroup,c=fixerState().active;
    if(c?.id===b.choice.liuContract)c.liuReport={allies:[b.p,...g.allies].filter(x=>x.hp>0).length,total:g.allies.length+1,enemies:g.enemies.filter(x=>!x.hp).length};
    line('집단 전투 결과 · 아군 생존 '+[b.p,...g.allies].filter(x=>x.hp>0).length+'/'+(g.allies.length+1)+' · 적 제압 '+g.enemies.filter(x=>!x.hp).length+'/'+g.enemies.length);
}
function liuGroupPanel(b,parent){
    if(!b.liuGroup)return null;
    const g=b.liuGroup,box=el('section',null,parent,'liu-formation'),cards={};
    const title=el('strong','집단 교전',box);
    const grid=el('div',null,box,'liu-grid');
    for(const [name,list,ally] of [['아군',[b.p,...g.allies],true],['적군',g.enemies,false]]){
        const col=el('div',null,grid,'liu-team');el('small',name,col);
        for(const u of list){
            const card=el(ally?'div':'button',null,col,'liu-unit '+(ally?'friendly':'hostile'));
            if(!ally){card.type='button';card.onclick=()=>{if(liuSelectTarget(b,u.id)){save();updateBattle(b);}};}
            const art=el('div',null,card,'liu-unit-art');
            const weapon=liuDefaultWeapon(g.section);
            art.innerHTML=u===b.p?currentPlayerSprite():ally?playerSprite('assoc_liu',u.leader?1:0,[{id:weapon,slots:liuWeaponSlots(weapon)}],'point',null,g.section):enemySprite(b.id);
            const info=el('div',null,card,'liu-unit-info');
            el('strong',u.name+(u.leader?' · 지휘관':''),info);
            const hp=meter(info,'HP',ally?'green':'red'),status=el('small','',info);
            cards[u.id]={card,hp,status};
        }
    }
    return {title,cards};
}
function liuGroupStrikeFlash(b,u){
    const c=view?.battle===b&&view.liuGroup?.cards[u.id]?.card;
    if(c){c.classList.remove('liu-strike');void c.offsetWidth;c.classList.add('liu-strike');}
}
// 범위 기술: 기존 집중 대상 외의 살아 있는 적에게만 적용한다.
function liuSplash(b,x,e){
    if(!b.liuGroup||b.done||x.owner==='enemy')return;
    const selected=b.q;
    for(const u of b.liuGroup.enemies){
        if(u===selected||!u.hp)continue;
        const damage=liuNpcDamage(b,u,(gear[x.id]?.atk||1)*attackBonus(b)*(e.multiplier||1),'burn');
        if(u.hp)applyKw(b,u,'화상',e.power||2,e.count||1);
        blog(b,x.spec.name+' · '+u.name+'에게 확산 '+damage+' 피해');
    }
}
function liuGroupFlash(b,u){
    const c=view?.battle===b&&view.liuGroup?.cards[u.id]?.card;
    if(c){c.classList.remove('liu-hit');void c.offsetWidth;c.classList.add('liu-hit');}
}
function liuGroupUpdate(b){
    if(!view.liuGroup)return;
    const g=b.liuGroup,p=view.liuGroup;
    p.title.textContent='집단 교전 · '+[b.p,...g.allies].filter(x=>x.hp>0).length+' 대 '+g.enemies.filter(x=>x.hp>0).length+(g.allyBroken?' · 아군 사기 저하':'')+(g.enemyBroken?' · 적군 사기 저하':'');
    for(const u of liuGroupUnits(b)){
        const c=p.cards[u.id];if(!c)continue;
        c.hp.fill.style.width=100*u.hp/u.max+'%';c.hp.text.textContent=u.hp+' / '+u.max;
        c.status.textContent=u.hp?'정신력 '+u.sp+' · '+(u.stun>0?'경직':u.k.화상?'화상 '+u.k.화상.power+'/'+u.k.화상.count:'준비 '+Math.floor(u.gauge*100)+'%'):'전투 불능';
        c.card.classList.toggle('fallen',!u.hp);c.card.classList.toggle('focused',u.id===g.focus);
        if(g.enemies.includes(u))c.card.disabled=!u.hp||!!b.done;
    }
    if(view.q.name)view.q.name.textContent=b.q.name+' · 집중 교전';
}
function liuEmotionPanel(b,parent){
    if(b.liuEmotion==null)return null;
    const box=el('section',null,parent,'liu-emotion');return meter(box,'감정 고조','red');
}
function liuEmotionUpdate(b){
    if(!view.liuEmotion)return;
    view.liuEmotion.fill.style.width=b.liuEmotion+'%';
    view.liuEmotion.text.textContent=b.liuEmotion+'/100 · '+['평정','점화','격정','홍염'][liuEmotionLevel(b)]+' · 공격력 +'+liuEmotionLevel(b)*8+'%';
    view.p.actor.classList.toggle('liu-ignited',liuEmotionLevel(b)>0);
    view.p.actor.dataset.liuLevel=String(liuEmotionLevel(b));
}
const liuGeneralStories=[
 ['meal','한 식탁의 온기','훈련이 끝난 뒤 동료들이 같은 식탁으로 모여든다. 누구도 오늘의 실수를 먼저 들추지 않는다. 대신 김이 피어오르는 그릇을 서로 앞으로 밀어 주며 내일도 같은 자리에서 만날 수 있기를 바란다.','동료와 함께 식사한다','하루의 피로가 국물의 온기와 함께 조금씩 사라졌다.'],
 ['stance','발을 딛는 법','선임은 팔극권의 한 동작을 반복하도록 한다. 주먹에 힘을 싣는 것보다 중요한 것은 발을 딛고 온몸의 중심을 잃지 않는 일이라고 설명한다.','기본 자세부터 반복한다','흔들리던 중심이 단단해졌다.'],
 ['fire','열기의 이유','정비대에서 장갑의 열전도 장치를 점검하는 동안, 동료는 불꽃을 강함의 증거라고 생각하느냐고 묻는다. 그는 불꽃이 피어나기 전 자신의 마음이 어디를 향하는지부터 알아야 한다고 말한다.','감정과 무기의 관계를 돌아본다','불꽃을 이해하는 일이 자신을 이해하는 일과 다르지 않음을 깨달았다.'],
 ['lead','빈 자리의 무게','작전회의에서 분대장은 동료의 이름을 차례로 부른다. 한 자리의 의자가 비어 있다. 그는 지휘는 자신의 기량을 과시하는 일이 아니라 그 빈자리를 다시 만들지 않도록 책임지는 일이라 말한다.','동료들의 역할을 다시 점검한다','전열을 짜는 데 필요한 것은 신뢰였다.'],
 ['formations','한 걸음 뒤의 동료','대련 중 앞줄과 뒷줄의 간격이 벌어졌다. 교관은 각자가 뛰어나다 해도 부대가 서로를 잃는 순간 싸움은 기울어진다고 지적한다.','동료와 간격을 맞춰 다시 훈련한다','서로 다른 호흡이 하나의 리듬을 이루었다.'],
 ['coat','외투의 무게','상위 과의 협회원이 붉은 외투를 접어 정돈한다. 그는 그 옷이 더 강한 자라는 선언이 아니라 자신보다 어린 협회원에게 보여 주어야 하는 태도라고 이야기한다.','선배의 이야기를 듣는다','붉은 천에 담긴 책임을 생각했다.'],
 ['repair','불꽃이 식은 뒤','작업대 위에 다 식은 장갑과 검이 놓여 있다. 상대와 마주할 때보다 그 뒤에 도구를 돌보는 시간이 길 수 있다는 사실을 누구보다 잘 아는 이들이 손을 움직인다.','장비 정비를 돕는다','다음 전투를 위해 서로의 장비를 확인했다.'],
 ['return','돌아오는 대열','작전을 마친 부대가 복도를 지나간다. 상처가 깊은 대원에게 다른 동료가 어깨를 내어준다. 그들이 남긴 발자국은 누구 하나 앞서려 하지 않듯 천천히 이어진다.','부상자의 귀환을 돕는다','전투의 끝이 승리 선언만으로 이루어지지 않음을 느꼈다.']
];
for(const [id,title,story,text,result] of liuGeneralStories)root({id:'liu_general_'+id,title,story,gate:{member:'assoc_liu'},weight:3,activity:10,choices:[{text,result,fx:{sp:2}},{text:'조용히 지켜본다',result:'당신은 동료들의 모습을 마음에 남겼다.',fx:{sp:1}}]});
function liuGeneralAdvance(){
    if(s.life.social.member!=='assoc_liu'||fixerState().active||s.zones.pending||s.destination!=null||Math.random()>=.5)return false;
    const fresh=liuGeneralStories.filter(x=>!(s.life.recent||[]).includes('liu_general_'+x[0])),pool=fresh.length?fresh:liuGeneralStories;
    start('liu_general_'+pool[Math.floor(Math.random()*pool.length)][0]);return true;
}

// 리우 협회 1과 입성 — 낮게 피어나는 불씨, 솟구치는 붉은 화염,
// 중심의 황금빛 6 획, 마지막 잔불. 디자인/연출은 개별 레이어로 편집 가능.
function liuAscensionEmblem(staticArt=false) {
    // 기존 게임의 미술 소재를 복제하지 않고 화염과 숫자 6의 모티프를 새롭게 구성.
    const silhouette='M118 18 C136 46 129 61 143 81 C146 68 148 59 146 48 C172 72 161 97 177 116 C181 103 186 97 185 83 C209 116 190 136 199 153 C204 146 208 140 209 132 C225 172 204 204 184 224 C166 241 141 254 120 256 C96 254 68 241 50 222 C26 197 19 172 32 145 C35 160 43 166 49 171 C42 138 52 121 59 107 C60 125 66 135 73 137 C67 108 78 89 85 70 C88 87 90 94 98 100 C94 71 114 50 118 18Z';
    const numeral='M141 111 C143 129 129 143 111 158 C100 167 94 176 96 187 C104 174 120 170 134 176 C153 184 158 204 145 218 C133 232 110 232 95 220 C79 207 77 187 86 169 C95 151 111 141 126 129 C133 123 138 117 141 111 Z M116 189 C107 187 102 193 102 203 C103 211 113 217 122 213 C132 209 133 199 126 193 C123 190 120 189 116 189Z';
    const defs=staticArt?'':`<defs>
      <mask id="lia-rise-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="240" height="280"><rect class="lia-rise-window" x="0" y="0" width="240" height="280" fill="white"/></mask>
      <mask id="lia-six-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="240" height="280">
        <path class="lia-six-trace" d="M141 111 C139 141 104 153 92 177 C80 203 105 229 130 216 C151 204 143 182 121 183 C106 183 101 193 104 204" pathLength="100" fill="none" stroke="white" stroke-width="31" stroke-linecap="round" stroke-linejoin="round"/>
      </mask>
    </defs>`;
    const flames=`<g class="lia-fire-main" ${staticArt?'':'mask="url(#lia-rise-mask)"'}>
      <path d="${silhouette}" fill="#a81b12" stroke="#fff0d4" stroke-width="1.9" stroke-linejoin="round"/>
      <path d="M116 32 C123 67 105 85 113 109 C108 95 103 89 101 82 C104 64 112 50 116 32Z" fill="#f46b32"/>
      <path d="M150 72 C164 100 153 113 169 139 C153 130 143 110 148 92Z" fill="#e7461d"/>
      <path d="M58 122 C58 151 78 157 71 184 C63 171 46 156 58 122Z" fill="#ed5c24"/>
      <path d="M198 148 C211 181 181 215 161 227 C176 203 190 187 190 169Z" fill="#e4481e"/>
      <path d="M36 173 C45 199 74 231 108 248 C83 240 62 229 49 213Z" fill="#6f1715"/>
      <path d="M78 219 C100 241 137 248 171 226 C154 244 138 252 120 254 C100 250 88 239 78 219Z" fill="#6f1715"/>
      <path d="M119 42 C130 68 119 81 127 103 M85 92 C76 114 84 127 89 138 M183 120 C194 143 177 157 183 171 M38 181 Q48 205 65 216" fill="none" stroke="#ffbb74" stroke-width="1.25" stroke-linecap="round"/>
      <path d="M120 82 C129 95 123 106 116 118 C109 104 114 94 120 82Z M159 144 Q173 153 164 172 Q150 164 159 144Z M67 201 Q77 197 81 210 Q73 215 67 201Z" fill="#7f1914"/>
      <g class="lia-gold-six" ${staticArt?'':'mask="url(#lia-six-mask)"'}>
        <path d="${numeral}" fill="#ffd15b" fill-rule="evenodd" stroke="#752314" stroke-width="1.25" stroke-linejoin="round"/>
        <path d="M138 119 C134 135 113 148 104 160 C96 170 92 179 93 185" stroke="#fff0a4" stroke-width="1.1" stroke-linecap="round" fill="none"/>
        <path d="M98 219 Q117 230 137 218" stroke="#ee8e29" stroke-width="2" stroke-linecap="round" fill="none"/>
      </g>
    </g>`;
    // 각 조각을 별도로 띄워 주염의 실루엣과 길이가 다른 작은 잔불을 만든다.
    const sparks=[
        [47,126,-18,-72,1.0],[69,79,-8,-88,.65],[151,39,17,-54,.85],
        [197,106,20,-73,.9],[28,198,-24,-54,.62],[205,214,24,-63,.92],
        [92,42,-13,-85,.6],[173,69,17,-70,.62],[124,21,4,-64,.5]
    ];
    const emberArt=sparks.map(([x,y,dx,dy,size],i)=>`<g transform="translate(${x} ${y})"><path d="M0 -5 Q4 0 1 5 Q-3 2 0 -5Z" transform="scale(${size})" fill="${i%2?'#ffc269':'#d13618'}" stroke="#fff0c8" stroke-width=".8"/></g>`).join('');
    const fx=staticArt?'':`<g class="lia-kindling" fill="#ff9d3d" pointer-events="none">
        <ellipse cx="120" cy="251" rx="20" ry="4" fill="#ffd677"/>
        <path d="M96 245 Q119 224 144 245 Q128 243 120 256 Q112 243 96 245Z"/>
      </g>
      <g class="lia-eruption-rays" stroke="#ffbc70" stroke-width="1.5" stroke-linecap="round">
        <path d="M115 248L90 200M128 246L152 196M103 250L54 230M142 249L194 225M119 242L121 171" fill="none"/>
      </g>
      <g class="lia-flying-embers">${sparks.map(([x,y,dx,dy,size],i)=>`<g transform="translate(${x} ${y})"><path class="lia-flying-ember" style="--dx:${dx}px;--dy:${dy}px;--ember-delay:${(.2+i*.08).toFixed(2)}s" d="M0 -4 L3 0 L0 4 L-2 0Z" fill="${i%3?'#ffb353':'#ffebad'}"/></g>`).join('')}</g>
`;
    const flare=staticArt?'':`      <g class="lia-six-flare" fill="none" stroke="#ffe29a" stroke-width="1.8" stroke-linecap="round">
        <path d="M145 112L157 91M146 113L170 109M143 108L145 86M134 126L153 124" />
      </g>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 280" role="img" aria-label="붉은 화염과 황금빛 숫자 6">${defs}${fx}${flames}${flare}<g class="lia-settled-embers">${emberArt}</g></svg>`;
}

function liuAscensionScene() {
    if(document.querySelector('.liu-ascension'))return;
    const d=document.createElement('dialog');
    d.className='oracle-ascension liu-ascension';
    d.setAttribute('aria-label','리우 협회 1과 진입 연출');
    const art=el('div',null,d,'oracle-ascension-art liu-ascension-art');
    const logo=el('div',null,art,'liu-ascension-logo');
    logo.innerHTML=liuAscensionEmblem();
    el('div','LIU ASSOCIATION',art,'lia-kicker');
    el('h2','리우 협회',art,'lia-title');
    el('p','함께 타오르는 불꽃',art,'lia-subtitle');
    const b=el('button','계속',art,'lia-continue');
    b.type='button';
    b.onclick=()=>d.close();
    d.addEventListener('close',()=>d.remove(),{once:true});
    document.body.append(d);
    d.showModal();
}
