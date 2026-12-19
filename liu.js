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

// 리우 협회 1과 입성 — 사용자가 제공한 이미지 원본을 그대로 참조한다.
// 로고의 그림은 재작성하지 않는다. SVG 마스크/색상 필터만 애니메이션에 사용한다.
// 원본 데이터는 200×200 WebP (알파 채널 포함), 아래 데이터 URI는 원본과 바이트 단위로 동일.
const liuAscensionSource = 'data:image/webp;base64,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';

function liuAscensionEmblem(staticArt=false) {
    const img=(extra='')=>`<image x="0" y="0" width="200" height="200" href="${liuAscensionSource}" ${extra}/>`;
    if(staticArt)return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="24 0 152 190" role="img" aria-label="리우 협회 로고">${img()}</svg>`;
    // 금색 부분만 감추는 필터. G-B 채널의 차이를 이용하며 완성 시에는 필터 레이어를 제거한다.
    // 원본 그림은 언제나 아래쪽에 있고, 일시적으로만 숫자 부분 위에 붉은빛을 덮는다.
    const defs=`<defs>
        <mask id="lia-source-rise" maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="200">
            <rect x="0" y="0" width="200" height="200" fill="#fff" class="lia-source-rise-window"/>
        </mask>
        <filter id="lia-gold-cover" x="72" y="87" width="54" height="73" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
            <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 5 -5 0 -.25" result="goldAlpha"/>
            <feComposite in="goldAlpha" in2="SourceAlpha" operator="in" result="goldOnly"/>
            <feFlood flood-color="#ad140b" result="red"/>
            <feComposite in="red" in2="goldOnly" operator="in"/>
        </filter>
        <mask id="lia-six-reveal" maskUnits="userSpaceOnUse" x="70" y="84" width="60" height="80">
            <rect x="70" y="84" width="60" height="80" fill="#fff" class="lia-source-gold-window"/>
        </mask>
    </defs>`;
    // 원래 로고의 외부에 나타났다 사라지는 연출용 입자. 완성된 그림에는 남지 않는다.
    const sparks=[[50,142,-10,-53],[56,99,-22,-45],[75,72,-18,-58],[105,52,2,-63],[131,92,16,-51],[143,147,18,-61],[125,166,22,-40],[69,160,-23,-45],[95,118,3,-75]];
    const fx=`<g class="lia-source-kindling" fill="#ffb34c"><ellipse cx="98" cy="173" rx="12" ry="3"/><path d="M83 172Q100 155 113 172Q103 171 98 178Q91 173 83 172Z"/></g>
        <g class="lia-flying-embers">${sparks.map(([x,y,dx,dy],i)=>`<g transform="translate(${x} ${y})"><path class="lia-flying-ember" style="--dx:${dx}px;--dy:${dy}px;--ember-delay:${(.12+i*.08).toFixed(2)}s" d="M0 -3L2 0L0 3L-1.5 0Z" fill="${i%3?'#ffb353':'#ffebad'}"/></g>`).join('')}</g>`;
    const flames=`<g class="lia-source-flame" mask="url(#lia-source-rise)">
        <g class="lia-fire-main">${img()}</g>
        <g class="lia-source-gold-cover" mask="url(#lia-six-reveal)">${img('filter="url(#lia-gold-cover)"')}</g>
    </g>`;
    // 금색 획이 보이는 시점만 일시적으로 발광. 완료 이후 원본 이미지와 동일하다.
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="24 0 152 190" role="img" aria-label="리우 협회 로고">${defs}${fx}${flames}<g class="lia-source-flash" fill="none" stroke="#ffdc8a" stroke-width="1.1" stroke-linecap="round"><path d="M108 92L113 82M109 94L122 91M107 90L106 80"/></g></svg>`;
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
