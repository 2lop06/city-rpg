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

// 리우 협회 1과 입성 — 사용자가 제공한 flame-logo.svg의 두 경로를 그대로 사용.
// 마스크와 일시적인 불씨만 추가하고, 완성 문장의 경로와 색은 변경하지 않는다.
function liuAscensionEmblem(staticArt=false) {
    const fire = `<g class="lia-fire-main"><path fill="#AF0904" fill-rule="evenodd" d="M133.44 162.94 131.81 162.69 131.69 162.81 130.44 162.81 130.31 162.94 129.81 162.94 129.06 163.19 127.81 164.06 126.44 164.31 125.94 164.81 125.31 165.81 125.31 166.19 124.81 167.56 124.81 168.31 124.69 168.44 125.06 170.44 125.56 170.94 126.31 171.31 126.69 171.69 127.94 172.06 128.44 172.44 129.44 173.56 130.06 173.81 130.94 173.69 133.19 172.56 134.31 171.19 135.44 169.31 135.69 168.56 135.69 166.44 135.56 166.31 135.56 165.69 134.81 164.19ZM44.69 96.06 44.31 96.31 44.06 96.94 43.94 98.44 43.81 98.56 43.81 99.56 43.69 99.69 43.81 99.81 43.81 100.81 43.94 100.94 44.06 102.19 45.19 104.19 45.56 104.56 45.81 105.06 45.81 105.56 45.69 105.81 44.56 106.81 44.31 107.19 44.31 107.69 45.56 108.81 46.31 108.94 47.81 110.06 49.56 111.94 49.94 112.06 50.81 112.81 51.56 113.06 52.31 112.94 52.69 112.44 52.69 112.06 52.44 111.56 52.44 111.19 52.06 110.06 52.06 109.56 51.56 108.06 51.44 104.81 51.31 104.69 51.31 103.19 51.19 103.06 51.19 100.69 50.81 99.56 49.31 98.19 47.69 97.69 47.06 97.19 46.69 97.06 45.56 96.06ZM58.44 66.19 58.06 66.56 57.94 67.19 57.56 67.94 57.56 68.44 57.31 68.81 57.31 69.19 57.06 69.69 56.94 71.19 55.69 72.81 55.44 73.56 56.31 74.94 57.06 75.81 57.31 76.44 57.94 77.19 58.31 78.19 58.81 78.81 59.44 81.44 59.56 81.56 59.56 81.94 59.69 82.06 59.69 82.44 59.81 82.56 59.81 83.31 59.94 83.44 59.94 84.19 60.06 84.31 60.19 85.31 61.94 86.94 62.94 87.06 63.69 86.44 63.69 86.06 63.81 85.94 63.81 84.44 63.94 84.31 63.94 82.19 63.81 82.06 63.81 81.69 63.94 81.56 64.06 79.81 64.69 78.69 65.56 77.56 65.56 77.06 65.19 76.44 65.06 75.81 64.69 75.06 63.94 74.19 63.81 73.81 62.31 72.19 61.69 70.94 60.69 69.56 60.06 68.31 59.56 66.81 59.06 66.31ZM136.06 59.81 135.44 60.81 135.19 61.69 135.06 63.94 134.94 64.06 134.94 65.44 133.56 67.81 133.44 68.81 133.81 70.06 133.81 71.44 133.19 72.94 133.06 75.31 133.19 75.44 133.19 76.94 133.69 78.44 134.06 80.56 134.44 81.31 135.31 82.19 135.94 82.56 136.69 82.56 137.06 82.19 137.19 81.56 137.69 80.44 137.94 78.69 138.31 77.94 138.69 77.56 138.94 76.81 139.69 75.44 139.69 73.81 138.94 72.56 138.69 70.81 138.31 70.19 138.31 69.81 138.19 69.69 138.06 68.31 137.19 66.06 137.06 65.06 136.94 64.94 136.94 63.94 136.81 63.81 136.69 60.44 136.56 60.31 136.56 59.94 136.44 59.81ZM96.94 18.31 96.56 18.56 96.44 18.81 96.44 19.44 96.31 19.56 96.19 23.19 96.06 23.31 96.06 24.44 95.69 25.56 95.56 29.31 95.44 29.44 95.44 30.94 95.31 31.06 95.31 32.31 95.19 32.44 95.19 33.56 95.06 33.69 95.19 34.56 96.69 36.94 96.81 38.06 96.56 38.69 96.56 39.31 96.19 40.06 95.06 41.31 93.94 43.19 93.44 43.69 92.94 45.06 93.06 46.81 93.81 48.94 93.94 51.44 93.44 52.19 90.94 54.56 90.81 55.31 90.56 55.69 90.56 56.44 90.44 56.56 90.44 57.31 90.31 57.44 90.06 60.94 89.81 61.44 89.44 61.56 89.06 61.19 88.44 59.44 88.69 58.56 88.69 56.81 88.44 55.94 88.44 54.81 88.31 54.69 88.19 53.69 87.81 52.56 87.81 51.94 87.69 51.81 87.44 48.94 86.81 47.31 86.81 46.81 86.06 45.19 86.06 44.56 85.81 43.69 85.56 43.44 85.31 43.44 84.94 44.06 84.81 45.81 84.69 45.94 84.69 46.69 84.56 46.81 84.44 49.44 84.19 49.94 84.19 50.31 83.81 51.44 83.81 51.94 83.69 52.06 83.56 56.19 83.44 56.31 83.31 58.31 83.19 58.56 82.56 59.06 81.31 58.94 80.69 59.19 80.31 59.56 80.19 60.81 80.06 60.94 79.94 62.94 79.69 63.81 79.69 65.19 79.81 65.31 79.81 66.06 79.94 66.19 80.06 67.44 80.31 67.81 81.19 68.56 81.31 68.81 81.31 69.44 81.94 70.69 82.06 71.94 82.19 72.06 82.19 72.81 82.06 72.94 82.06 73.44 81.81 74.19 81.31 74.94 80.69 76.44 80.44 76.69 80.06 77.81 80.06 78.31 79.31 79.44 78.94 80.31 78.94 85.06 78.81 85.19 78.81 86.44 78.69 86.56 78.69 87.56 78.06 89.44 78.19 95.44 78.06 95.56 78.06 98.69 77.94 98.81 77.94 106.31 77.19 107.69 77.19 108.44 76.94 109.19 76.56 109.56 75.81 109.56 75.56 109.31 75.31 108.44 75.31 107.94 74.94 106.81 74.56 106.19 74.44 105.69 74.06 105.19 73.81 104.19 73.31 103.31 73.31 102.94 73.19 102.81 73.19 102.31 73.56 101.44 75.06 99.06 75.94 98.19 76.56 97.19 76.56 96.44 76.69 96.31 76.69 92.56 76.81 92.44 76.81 91.44 76.69 91.31 76.69 88.06 76.81 87.94 76.94 85.56 77.44 83.94 77.44 83.44 76.94 81.94 76.81 80.19 77.44 78.06 77.44 76.81 77.56 76.69 77.56 73.81 77.69 73.69 77.69 71.69 77.81 71.56 77.81 67.56 77.69 67.44 77.69 66.56 77.56 66.44 77.56 65.81 77.31 65.31 76.94 62.94 76.69 62.56 76.44 62.56 76.19 62.81 76.19 63.19 75.94 63.81 75.81 65.19 75.56 65.81 75.56 66.31 75.31 66.81 74.94 69.44 74.44 70.94 74.44 71.31 74.19 71.69 74.06 72.44 73.19 73.81 73.19 74.19 72.94 74.69 72.94 75.31 72.19 76.31 72.06 76.69 72.06 78.19 70.69 80.31 70.31 80.69 70.06 81.56 70.06 83.69 70.19 83.81 70.31 85.69 70.56 86.44 70.56 87.31 69.94 88.81 69.31 89.56 68.94 90.44 68.31 91.31 66.69 92.94 65.94 93.31 65.44 93.81 64.31 94.31 63.94 95.06 64.06 96.69 64.94 98.19 65.19 98.94 65.19 99.44 65.69 100.69 66.19 104.31 67.06 106.31 66.94 106.81 66.56 107.19 65.94 107.19 64.31 106.06 63.56 105.81 63.06 105.31 62.56 105.06 60.81 103.19 58.44 100.94 57.19 100.81 56.56 101.44 56.44 101.81 56.44 102.81 56.56 102.94 56.56 103.56 56.69 103.69 56.81 104.94 56.94 105.06 57.06 108.44 57.19 108.56 57.19 109.31 57.31 109.44 57.31 110.19 57.44 110.31 57.44 111.06 57.56 111.19 57.56 112.31 57.69 112.44 57.69 113.19 57.81 113.31 57.81 116.06 57.56 116.69 57.31 116.94 57.06 117.69 57.06 118.31 57.19 118.44 57.31 119.31 58.06 120.56 58.19 121.31 58.94 122.81 59.19 123.94 60.06 125.56 60.31 127.06 60.44 127.19 60.56 128.44 60.31 128.69 59.56 128.69 58.94 128.06 58.56 127.31 55.56 124.19 54.81 123.19 52.06 120.44 51.81 119.94 51.19 119.31 50.06 117.69 46.69 113.69 46.31 113.69 45.94 114.31 45.94 115.31 46.06 115.44 46.06 119.44 45.94 119.56 45.94 120.81 45.81 120.94 45.81 121.94 45.69 122.19 45.81 122.31 45.94 123.44 46.31 124.19 46.81 124.69 47.19 125.44 47.94 126.44 49.19 128.81 49.19 129.19 49.94 130.81 50.31 133.56 50.44 133.69 50.44 134.44 50.56 134.56 50.56 135.31 51.06 136.31 51.94 137.19 52.44 137.94 53.81 139.44 54.06 139.94 54.81 140.69 55.06 141.19 56.94 143.44 57.31 144.19 57.31 144.56 56.69 144.94 56.19 144.81 55.56 144.44 54.81 144.44 54.19 144.94 54.06 145.31 54.06 146.31 54.19 146.44 54.19 147.06 54.69 148.81 54.81 150.19 54.94 150.56 55.81 151.44 56.81 152.06 57.81 152.94 58.06 152.94 60.44 154.81 61.19 155.19 61.81 155.81 62.19 155.94 63.06 156.69 63.44 156.81 64.69 157.81 65.44 158.19 66.06 158.81 66.69 159.06 67.56 159.81 68.19 160.06 68.94 160.69 69.81 161.06 71.06 162.06 71.69 162.19 72.19 161.69 72.69 161.56 72.94 161.81 73.44 162.94 73.94 163.56 74.69 163.94 75.44 164.06 76.06 164.56 77.44 165.19 77.94 165.69 78.69 166.06 81.94 168.94 82.81 169.31 83.56 169.31 83.81 168.81 83.69 160.44 83.81 160.06 84.19 159.81 84.69 160.31 84.94 160.81 85.31 163.06 85.69 163.69 86.44 166.44 88.94 168.81 89.94 170.81 89.94 171.31 90.19 171.81 90.94 172.56 91.56 172.94 92.31 173.06 92.69 173.44 93.69 173.94 94.44 174.06 95.69 174.81 97.06 175.06 97.69 175.44 99.19 175.94 101.19 176.06 101.56 175.94 102.69 174.81 104.44 174.06 105.56 172.81 106.31 172.56 107.94 171.06 108.44 170.81 109.44 169.94 110.31 169.94 110.56 170.06 110.81 170.44 110.94 173.31 111.56 174.44 112.44 174.94 112.81 174.94 112.94 175.06 114.56 175.06 115.19 174.81 116.19 173.81 116.56 173.19 116.81 170.94 116.44 170.06 115.69 169.31 114.81 168.94 113.56 168.81 113.31 168.56 113.31 168.31 113.56 167.94 114.44 167.06 114.69 166.94 116.06 166.94 117.81 167.56 118.69 167.44 119.31 166.81 120.06 165.56 121.44 163.94 124.19 163.69 125.56 162.94 126.31 162.81 127.06 162.44 127.56 161.94 127.94 161.06 127.94 160.56 128.31 159.94 129.81 158.31 130.06 157.56 130.94 156.69 131.69 156.31 132.56 156.44 133.56 156.81 134.06 156.81 134.69 156.56 135.06 155.69 135.06 154.31 135.56 152.94 135.94 151.19 136.19 150.69 136.69 150.19 136.94 149.69 137.94 148.69 138.19 148.19 138.31 147.56 138.56 147.31 138.81 146.56 139.06 144.81 139.94 143.06 139.94 142.81 140.19 142.44 142.56 140.19 143.06 138.69 143.81 137.69 144.06 136.31 145.81 134.31 146.19 133.31 146.19 132.31 145.56 131.81 144.44 131.56 143.56 130.56 143.56 129.56 144.06 128.81 144.31 128.06 144.19 126.56 144.06 126.44 144.06 125.81 143.94 125.69 143.69 124.06 142.94 121.81 142.81 120.69 142.06 118.44 141.69 115.94 141.19 114.19 140.69 109.56 140.56 109.44 140.56 108.81 140.44 108.69 140.31 107.44 140.19 107.31 140.06 104.81 139.81 103.94 138.94 102.56 138.81 100.31 138.69 100.19 138.69 98.31 138.44 97.81 137.69 98.31 137.19 99.06 136.94 100.44 136.31 102.06 135.94 105.19 135.69 105.69 135.56 106.44 135.31 106.81 134.94 108.81 134.31 109.94 134.31 110.31 134.06 110.69 133.94 111.31 133.31 112.19 132.94 113.44 133.06 115.44 133.31 116.31 134.06 117.56 134.31 119.06 134.44 119.19 134.44 119.81 134.56 119.94 134.56 120.94 134.69 121.06 134.56 123.31 134.44 123.44 134.44 123.94 134.19 124.69 134.06 125.94 133.06 127.69 132.94 128.31 132.56 128.69 131.81 128.69 131.06 127.94 130.56 126.69 130.56 126.19 130.44 126.06 130.56 125.94 130.44 125.81 130.44 125.31 130.19 124.56 129.44 123.19 129.44 122.69 129.06 122.06 129.06 121.69 128.81 121.06 128.81 118.81 129.19 117.56 129.44 117.31 129.81 116.31 129.81 115.56 129.94 115.44 129.81 114.69 129.94 114.56 129.94 114.19 131.56 112.06 131.94 111.31 132.06 110.69 132.56 110.06 132.94 109.19 132.94 107.94 132.56 107.44 132.19 106.56 132.19 105.44 132.06 105.31 131.94 103.44 131.81 103.31 131.81 102.56 131.69 102.44 131.69 101.56 131.31 100.31 131.31 99.31 131.19 99.19 131.06 94.06 131.94 92.31 131.94 91.81 132.19 91.06 132.19 90.06 132.31 89.94 132.19 88.44 132.06 88.31 132.06 87.81 131.69 86.56 131.56 84.69 130.06 82.31 130.06 80.69 129.94 80.56 129.94 80.19 129.69 79.69 129.06 79.06 128.69 78.31 128.56 77.56 128.19 76.69 127.81 76.31 126.69 75.81 126.31 75.44 126.06 74.81 126.06 72.94 125.94 72.81 125.94 72.19 125.44 71.19 125.44 70.81 124.94 69.44 124.81 67.31 124.44 66.06 124.31 64.56 124.19 64.44 124.06 60.94 123.94 60.81 123.81 59.81 123.56 59.56 123.31 59.69 122.94 60.81 122.81 62.56 122.69 62.69 122.69 63.44 122.56 63.56 122.56 64.31 122.44 64.44 122.44 65.56 122.31 65.69 122.31 70.69 122.44 70.81 122.44 72.06 122.56 72.19 122.94 75.94 123.06 76.06 123.06 77.69 122.94 77.81 122.94 78.31 122.56 79.06 122.56 80.31 122.69 80.56 122.19 82.31 122.19 85.44 122.44 86.31 122.44 87.31 122.31 87.44 122.31 88.31 122.19 88.44 122.06 90.44 121.69 91.31 121.44 91.31 121.19 91.06 121.19 90.69 121.06 90.56 120.94 85.06 120.81 84.94 120.81 83.94 120.56 83.19 120.56 81.44 120.81 80.81 120.94 78.31 121.06 78.19 120.94 75.94 120.31 74.56 120.06 74.31 119.94 73.69 119.56 72.94 118.94 72.06 118.69 71.31 118.69 70.81 117.81 68.81 117.69 67.94 117.19 66.56 117.06 65.56 116.69 65.19 116.44 65.19 116.06 65.81 115.94 68.31 115.81 68.44 115.81 69.06 115.56 69.81 115.56 70.56 115.06 71.94 114.94 72.69 114.31 73.69 114.06 74.56 113.56 75.06 112.81 75.06 112.44 74.81 112.06 74.31 111.94 72.94 111.56 71.81 111.19 71.19 111.06 70.06 110.94 69.94 110.94 69.19 110.81 69.06 110.81 67.69 110.94 67.56 110.94 66.69 111.06 66.56 111.06 64.44 110.94 64.31 110.94 63.81 111.06 63.69 111.19 62.81 111.81 61.44 111.81 60.94 111.94 60.81 111.94 59.19 112.06 59.06 112.06 54.44 111.94 54.31 111.94 52.94 111.81 52.81 111.81 52.31 112.06 51.56 112.06 50.56 111.69 49.69 110.44 48.31 110.44 47.56 110.06 46.69 110.06 44.44 109.94 44.31 109.81 42.94 109.56 42.31 109.31 40.69 109.06 40.19 109.06 39.69 108.69 38.69 108.31 38.31 107.94 37.56 107.56 35.94 107.31 35.44 107.19 34.44 106.94 33.94 106.44 33.81 106.06 34.31 105.94 35.31 105.81 35.44 105.69 36.44 105.31 37.69 105.19 40.56 105.31 40.69 105.44 42.31 105.81 42.94 105.94 43.69 105.31 44.81 105.31 45.44 105.19 45.56 105.31 46.94 105.44 47.06 105.19 51.31 105.31 51.44 105.31 53.19 105.94 54.56 106.81 55.56 106.81 56.56 106.06 57.94 105.69 59.06 105.69 59.56 105.56 59.69 105.56 63.31 104.81 65.56 104.69 67.31 104.44 67.81 104.44 68.19 104.06 68.94 103.69 69.31 103.31 69.31 103.06 68.94 103.06 68.56 102.94 68.44 102.94 64.44 103.06 64.31 103.06 63.44 103.44 62.31 103.44 58.81 103.56 58.69 103.44 54.81 102.94 53.06 101.94 51.69 101.44 50.31 101.44 48.06 101.31 47.94 101.44 46.56 101.69 46.19 101.94 45.31 101.94 43.56 102.06 43.44 102.06 39.56 101.94 39.44 101.94 38.56 102.44 37.19 102.81 34.44 102.69 34.31 102.69 33.56 102.06 31.94 102.06 30.69 101.94 30.56 101.81 29.19 101.69 29.06 101.69 28.56 101.06 27.06 100.94 25.69 100.69 24.81 98.94 22.44 98.81 21.69 98.06 19.94 97.81 18.56 97.56 18.31ZM132.06 135.44 132.81 136.69 132.94 137.69 132.81 137.81 132.81 138.19 132.44 138.69 132.06 139.56 132.06 139.94 131.31 141.69 131.06 142.69 130.81 143.19 130.06 143.94 128.31 144.81 126.81 144.94 126.69 145.06 125.19 145.06 124.69 144.69 124.69 144.19 125.81 143.19 126.81 142.81 127.44 142.19 127.69 141.69 127.69 141.31 127.31 140.69 126.69 140.31 126.44 140.31 125.06 141.19 123.31 142.81 122.56 143.19 121.69 143.94 120.81 144.31 119.94 145.06 118.94 145.31 118.19 145.94 117.56 145.94 117.31 145.69 117.81 145.06 118.44 144.81 118.56 144.44 119.06 143.94 119.44 143.81 121.69 141.44 122.81 139.56 122.94 138.69 123.06 138.56 123.06 137.81 123.44 136.56 123.69 136.31 123.69 136.06 124.19 135.06 125.06 134.06 126.81 133.06 127.44 133.06 127.56 132.94 128.81 133.06 130.56 133.94ZM60.81 138.69 60.94 138.44 62.44 137.06 63.94 136.56 65.06 135.81 65.31 135.44 65.31 134.94 65.44 134.81 65.56 133.56 65.81 133.06 65.81 132.69 66.44 131.69 67.19 130.94 68.69 129.94 70.56 129.81 70.69 129.94 71.56 130.06 72.69 130.81 73.44 131.06 74.94 132.56 75.19 133.19 75.19 134.56 75.56 135.31 76.19 135.94 76.44 136.06 77.81 136.06 78.69 136.56 79.94 137.81 80.56 139.19 80.56 139.94 80.31 140.44 80.31 142.31 80.44 142.44 80.44 143.06 80.56 143.19 80.69 144.31 80.94 144.94 81.19 146.44 81.94 147.31 81.94 148.06 81.69 148.31 80.81 148.31 80.19 148.06 79.56 148.06 78.81 147.81 77.44 146.94 76.06 145.56 75.69 144.69 75.31 144.31 74.81 142.94 74.81 142.56 74.31 141.56 74.19 140.81 73.94 140.31 73.44 139.81 72.31 139.19 70.56 139.19 69.44 139.69 68.19 140.81 67.56 142.31 67.56 143.44 68.06 144.56 68.31 144.81 69.31 145.19 70.19 145.19 70.31 145.06 71.06 145.19 72.44 145.94 72.81 146.56 72.56 146.94 71.56 147.31 71.06 147.81 69.44 148.94 69.06 149.06 67.69 148.94 65.94 147.94 64.81 146.81 64.31 145.81 64.31 145.44 64.19 145.31 64.31 145.19 64.31 144.56 64.19 144.31 62.56 143.44 61.44 142.44 61.19 142.06 60.69 140.56 60.69 139.19 60.81 139.06ZM101.31 116.19 102.19 115.69 102.69 115.56 103.06 115.19 103.44 115.06 104.06 115.44 103.31 116.31 102.94 117.19 102.44 117.81 102.31 119.44 103.06 120.81 104.19 121.69 104.81 121.94 105.56 121.94 106.31 121.56 107.81 120.06 108.19 119.31 109.81 117.56 110.69 116.94 111.44 116.81 112.19 116.44 113.44 116.44 115.06 117.06 115.81 117.81 116.06 118.31 116.69 118.81 117.56 118.69 118.69 118.19 120.69 118.19 122.31 118.69 123.31 119.19 123.94 119.81 124.81 120.94 125.19 121.81 125.19 122.19 125.56 122.94 125.56 123.56 125.69 123.69 125.56 125.06 125.06 126.56 123.94 127.56 123.94 128.19 124.44 129.56 124.44 130.44 124.06 130.94 123.31 131.44 123.31 132.56 121.44 134.69 121.31 136.56 121.19 136.69 121.06 137.69 120.44 138.56 119.81 138.94 119.56 138.94 119.31 138.56 119.69 137.56 119.69 135.19 119.56 135.06 119.56 134.44 119.06 133.44 118.94 132.81 117.69 130.81 115.94 129.31 115.19 128.94 114.69 128.94 113.19 128.31 110.69 128.31 108.06 129.06 106.56 129.31 105.69 129.69 104.69 129.69 104.19 129.44 103.81 129.44 103.44 129.19 102.69 129.06 101.94 128.69 100.81 127.94 99.44 126.44 98.94 125.44 98.94 125.06 98.44 123.44 98.31 121.94 98.44 121.81 98.56 120.69 99.19 118.81 99.56 118.44 100.06 117.56ZM95.81 75.19 96.19 75.69 96.31 77.19 96.69 77.81 96.69 78.06 97.19 78.94 98.06 79.81 99.31 80.44 99.56 80.69 99.94 80.69 100.06 80.81 101.06 80.81 101.19 80.94 102.44 80.94 102.56 81.06 103.81 81.06 103.94 81.19 104.31 81.19 104.94 81.69 105.31 81.81 106.06 82.56 106.19 83.06 106.94 84.19 107.19 85.06 107.06 85.81 106.56 86.56 106.31 87.31 106.56 87.81 107.19 88.44 107.94 89.56 107.94 89.94 108.06 90.06 107.94 91.19 107.19 92.31 105.81 93.56 105.69 93.81 105.81 95.56 104.94 97.06 104.06 98.06 102.06 99.94 101.56 100.19 100.56 101.06 99.94 101.31 99.44 101.81 98.69 102.06 97.19 102.94 95.81 103.19 94.94 103.69 94.69 103.69 94.44 103.94 93.31 104.19 92.56 104.56 92.19 104.94 91.19 105.31 90.69 105.94 89.56 106.31 89.44 105.94 89.81 105.06 90.81 103.94 91.31 103.69 92.19 102.94 93.06 102.56 93.69 102.06 94.44 101.81 95.44 101.06 96.44 100.56 96.94 100.06 97.31 99.94 97.94 99.31 98.94 98.69 100.69 97.06 101.94 95.19 102.56 92.56 102.69 92.44 102.69 90.94 102.44 90.44 102.31 89.69 101.69 88.44 99.81 87.31 99.06 87.31 97.94 87.94 97.31 87.81 96.69 87.31 95.19 85.69 94.06 83.44 93.94 82.44 93.81 82.31 93.81 81.56 93.69 81.44 93.69 79.94 93.81 79.81 93.81 79.06 93.94 78.94 94.06 77.69 94.69 76.56 95.06 75.44 95.31 75.19ZM89.19 63.06 89.69 63.44 89.56 65.44 90.44 66.81 90.44 67.19 90.69 67.81 90.56 69.44 90.44 69.56 90.44 70.31 90.31 70.44 90.31 71.31 90.19 71.44 90.19 72.56 90.06 72.69 90.06 74.06 89.94 74.19 89.94 75.44 89.81 75.56 89.81 77.31 89.69 77.44 89.69 78.31 89.44 78.69 88.94 78.31 88.44 76.81 88.44 76.19 88.69 75.44 88.69 72.31 88.56 72.19 88.56 70.19 88.44 70.06 88.31 66.69 88.19 66.56 88.19 65.94 87.94 65.19 87.94 64.19 88.06 63.81 88.56 63.31Z"/></g>`;
    const six = `<g class="lia-gold-six"><path fill="#F7C01A" fill-rule="evenodd" d="M107.56 96.06 107.19 96.06 106.19 97.06 105.94 97.94 103.69 101.19 101.44 103.19 98.31 105.19 95.19 106.06 92.81 107.19 91.56 108.06 89.31 110.56 88.44 112.44 88.19 113.56 88.19 116.94 88.81 118.94 88.69 120.06 88.19 121.31 86.69 122.81 85.81 123.19 84.19 123.31 82.44 124.19 80.81 125.69 80.19 126.56 79.44 128.44 79.19 129.44 79.19 131.31 79.81 132.94 80.06 134.19 80.94 135.81 82.81 137.69 83.06 138.19 83.06 139.06 82.81 139.69 82.81 142.56 83.44 144.94 84.19 146.44 85.19 147.69 86.69 149.06 87.94 149.81 90.19 150.44 92.94 150.44 94.19 150.06 95.19 150.06 96.56 151.06 98.69 151.81 101.81 151.69 103.94 150.69 106.44 148.94 107.69 148.69 111.31 147.44 113.06 146.19 114.31 144.94 115.56 143.19 115.81 142.56 116.69 138.44 116.56 136.69 115.69 134.19 114.94 133.19 113.19 131.56 111.94 131.06 110.31 131.06 105.44 132.44 101.81 132.56 101.69 132.94 102.19 133.44 103.31 133.94 103.94 134.06 108.31 133.94 108.69 134.06 109.56 134.81 109.69 135.94 109.44 136.44 108.06 137.81 105.69 138.94 104.06 139.31 100.44 139.06 98.94 138.69 96.81 137.44 94.69 135.31 92.94 131.94 91.94 128.69 91.81 126.56 91.56 125.44 91.56 123.44 91.69 123.31 91.69 120.44 92.19 118.81 93.69 116.81 96.56 114.06 97.81 113.19 99.94 112.06 101.31 111.81 102.69 111.19 104.06 110.06 104.81 108.44 105.06 105.44 106.81 102.44 106.94 101.69 107.56 100.19 107.81 98.19 107.81 96.44Z"/></g>`;
    const header='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" role="img" aria-label="리우 협회 로고">';
    if(staticArt)return header+fire+six+'</svg>';
    const defs=`<defs>
        <mask id="lia-rise-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="200">
            <rect x="0" y="0" width="200" height="200" fill="#fff" class="lia-rise-window"/>
        </mask>
        <mask id="lia-six-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="200">
            <rect x="0" y="85" width="200" height="90" fill="#fff" class="lia-six-window"/>
            <rect x="0" y="0" width="200" height="200" fill="#fff" class="lia-six-complete"/>
        </mask>
    </defs>`;
    const sparks=[[50,142,-10,-53],[56,99,-22,-45],[75,72,-18,-58],[105,52,2,-63],[131,92,16,-51],[143,147,18,-61],[125,166,22,-40],[69,160,-23,-45],[95,118,3,-75]];
    return header+defs+`<g class="lia-kindling" fill="#ffb34c">
        <ellipse cx="100" cy="177" rx="12" ry="2.5"/>
        <path d="M87 177 Q101 158 114 177 Q104 173 100 181 Q95 176 87 177Z"/>
    </g>
    <g class="lia-flying-embers">${sparks.map(([x,y,dx,dy],i)=>`<g transform="translate(${x} ${y})"><path class="lia-flying-ember" style="--dx:${dx}px;--dy:${dy}px;--ember-delay:${(.12+i*.08).toFixed(2)}s" d="M0 -3L2 0L0 4L-2 1Z" fill="${i%2?'#ffb44d':'#de5226'}"/></g>`).join('')}</g>
    <g class="lia-flame" mask="url(#lia-rise-mask)">${fire}</g>
    <g class="lia-six-reveal" mask="url(#lia-six-mask)">${six}</g>
    </svg>`;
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
