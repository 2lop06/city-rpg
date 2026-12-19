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
            art.innerHTML=u===b.p?currentPlayerSprite():ally?playerSprite('assoc_liu',u.leader?1:0,[{id:weapon,slots:liuWeaponSlots(weapon)}],'point',null,g.section,spriteSeed(u.id)%4):enemySprite(b.id,g.enemies.indexOf(u),u.leader);
            art.innerHTML=art.innerHTML.replace('viewBox="-66 -25 252 185"','viewBox="-20 -5 160 160"');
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
    if(view.q.actor&&view.q.actor.dataset.focus!==g.focus){view.q.actor.dataset.focus=g.focus;view.q.actor.innerHTML=enemySprite(b.id,g.enemies.indexOf(b.q),b.q.leader);}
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

// 리우 협회 1과 입성 — 사용자가 채팅으로 제공한 SVG 코드의 두 경로를 그대로 사용.
// 마스크와 일시적인 불씨만 추가하고, 완성 문장의 경로와 색은 변경하지 않는다.
function liuAscensionEmblem(staticArt=false) {
    const fire = `<g class="lia-fire-main"><path fill="#AF0904" fill-rule="evenodd" d="M130.44 162.86C129.62 162.99 126.90 164.00 126.31 164.46C124.96 165.52 124.07 169.11 125.21 170.56C125.94 171.50 127.22 171.51 128.06 172.21C128.81 172.81 129.36 173.86 130.44 173.73C136.67 172.96 137.85 161.63 130.44 162.86ZM44.44 96.19C42.48 100.64 44.76 101.89 45.81 105.44C45.26 106.10 44.71 106.68 44.31 107.44C44.65 107.94 50.50 112.69 51.06 112.89C51.80 113.15 52.02 112.95 52.56 112.56C52.56 111.04 51.83 109.49 51.58 107.94C51.21 105.67 51.84 101.63 50.84 99.69C50.27 98.59 45.48 96.01 44.44 96.19ZM58.56 66.19C57.33 67.61 57.46 69.48 56.89 71.19C56.62 71.99 55.83 72.66 55.44 73.44C56.44 75.24 57.77 76.85 58.71 78.69C59.37 79.97 60.16 88.93 63.19 86.89C64.51 86.00 63.61 81.38 64.11 79.81C64.39 78.93 65.15 78.12 65.56 77.31C64.53 74.53 62.51 72.60 61.03 70.06C60.44 69.04 60.15 67.77 59.51 66.81C59.24 66.41 58.95 66.38 58.56 66.19ZM136.19 59.81C134.85 61.49 135.27 63.33 134.92 65.31C134.75 66.27 133.76 66.96 133.58 67.94C133.38 69.05 133.88 70.06 133.81 71.19C133.74 72.16 133.13 73.06 133.07 74.06C132.91 76.38 133.52 82.91 136.81 82.44C137.47 81.13 137.55 79.76 138.07 78.44C138.48 77.40 139.60 76.36 139.68 75.19C139.84 72.83 137.40 67.57 136.95 64.81C136.69 63.19 137.15 61.13 136.19 59.81ZM89.56 61.56C89.02 60.94 88.66 60.30 88.49 59.44C88.35 58.76 88.73 57.80 88.68 57.06C88.48 54.02 87.10 45.72 85.44 43.44C83.52 46.07 84.44 57.25 82.56 59.06C81.75 58.95 81.31 58.98 80.56 59.31C79.76 61.35 79.08 65.36 80.13 67.44C80.95 69.08 82.32 70.32 82.18 72.56C82.02 75.23 79.37 77.89 78.95 80.44C78.72 81.85 79.03 83.38 78.93 84.81C78.82 86.47 78.17 88.07 78.07 89.69C77.90 92.29 78.06 94.96 78.06 97.56C78.06 99.80 78.52 109.72 75.69 109.44C75.22 108.13 73.05 103.49 73.21 102.44C73.57 99.93 76.52 98.60 76.68 96.06C76.85 93.46 76.52 90.90 76.69 88.31C76.79 86.78 77.27 85.32 77.42 83.81C77.53 82.67 76.64 81.51 76.83 80.31C77.57 75.71 79.11 66.68 76.56 62.56C75.18 64.65 75.34 68.01 74.64 70.44C74.02 72.62 72.68 74.57 72.11 76.69C71.96 77.22 72.19 77.80 71.96 78.31C71.44 79.52 70.30 80.33 70.08 81.69C69.79 83.45 71.03 85.70 70.51 87.31C69.12 91.68 67.12 91.88 64.33 94.36C64.09 94.57 63.96 95.00 63.94 95.31C63.86 96.48 66.80 104.36 66.94 106.69C64.16 108.83 59.64 100.07 57.31 100.86C55.75 101.39 57.04 106.14 57.06 107.56C57.10 110.12 57.81 112.61 57.81 115.19C57.81 116.53 56.95 117.44 57.20 118.81C57.81 122.15 60.52 124.92 60.44 128.44C60.08 128.53 59.99 128.80 59.56 128.59C58.95 128.28 58.76 127.54 58.31 127.06C56.70 125.35 47.12 114.09 46.31 113.81C45.84 114.64 45.62 122.34 45.99 123.44C46.82 125.92 49.01 128.07 49.89 130.81C50.45 132.55 50.12 134.58 51.04 136.19C52.71 139.13 56.10 141.20 57.31 144.44C56.32 144.93 55.74 144.41 54.69 144.56C53.87 145.54 54.26 149.61 55.08 150.69C56.28 152.24 69.22 161.32 71.19 162.06C71.61 162.22 72.18 161.85 72.56 161.69C73.04 162.19 73.37 163.10 73.94 163.51C74.96 164.25 76.36 164.51 77.44 165.24C79.03 166.31 80.37 168.09 82.06 168.96C82.57 169.22 82.94 169.19 83.44 169.19C84.94 166.65 82.39 162.27 84.19 159.94C85.67 161.50 85.44 164.37 86.41 166.31C86.91 167.29 88.11 167.85 88.79 168.69C89.60 169.66 89.62 171.18 90.44 172.06C91.95 173.68 98.70 176.21 100.94 176.06C103.06 175.92 108.39 169.46 110.56 170.19C110.92 171.27 110.58 172.95 111.24 173.94C113.70 177.65 119.12 172.22 115.81 169.45C115.13 168.88 114.07 168.83 113.31 168.44C115.55 165.11 117.03 168.67 118.81 167.29C119.88 166.46 120.22 164.67 121.44 164.04C123.05 163.21 125.73 163.76 127.31 162.18C128.20 161.30 129.41 157.45 131.31 156.50C132.40 155.95 133.58 156.98 134.81 156.44C135.30 154.65 135.24 152.65 136.10 150.94C136.79 149.55 137.98 148.67 138.56 147.19C139.18 145.59 139.17 143.89 140.23 142.44C140.86 141.57 141.93 141.06 142.51 140.19C143.29 139.02 143.48 137.49 144.12 136.31C144.58 135.48 145.53 134.95 145.89 134.06C146.16 133.40 146.17 132.97 146.06 132.31C145.26 131.67 144.00 131.58 143.61 130.44C143.48 130.06 144.32 127.58 144.05 125.94C143.35 121.72 141.76 117.67 141.08 113.44C140.63 110.63 140.50 107.74 140.05 104.94C139.89 103.98 139.12 103.34 138.96 102.44C138.69 100.96 138.91 99.35 138.44 97.94C136.31 99.14 136.32 102.85 135.92 105.06C135.45 107.66 133.08 111.65 132.94 113.69C132.84 115.28 133.70 116.25 134.05 117.69C134.83 120.90 135.23 126.43 132.31 128.69C130.57 128.07 130.84 126.70 130.35 125.19C128.81 120.35 128.41 121.36 129.77 116.31C129.97 115.57 129.68 114.79 130.04 114.06C130.62 112.90 131.57 112.06 132.07 110.81C132.34 110.13 132.92 109.59 132.94 108.81C132.95 107.85 132.35 107.33 132.20 106.44C131.62 102.89 131.12 99.17 131.06 95.56C131.04 94.24 131.56 93.54 131.89 92.31C132.51 90.04 132.26 86.92 131.51 84.69C131.24 83.88 130.50 83.23 130.16 82.44C129.87 81.76 130.13 80.91 129.89 80.19C129.55 79.17 128.73 77.80 128.21 76.81C127.71 75.84 126.43 76.02 126.11 74.81C125.43 72.32 124.14 60.70 123.56 59.69C120.93 63.30 123.13 73.00 123.06 77.31C123.03 79.11 122.19 80.99 122.19 82.81C122.18 85.38 123.03 88.99 121.56 91.19C120.93 90.25 120.47 83.18 120.57 81.69C120.66 80.19 121.16 78.71 121.06 77.19C120.88 74.52 118.94 71.68 117.98 69.19C117.47 67.85 117.44 66.29 116.56 65.19C114.83 67.57 116.61 73.79 113.06 75.06C110.81 73.52 110.57 66.57 110.96 63.94C111.12 62.80 111.74 61.82 111.92 60.69C112.36 57.99 111.82 55.25 111.82 52.56C111.82 51.92 112.15 51.35 112.05 50.69C111.87 49.61 110.80 49.24 110.49 48.31C109.92 46.65 110.08 44.80 109.80 43.06C109.44 40.91 108.43 39.20 107.86 37.19C107.51 35.98 107.39 34.71 106.56 33.81C105.19 35.53 104.98 39.28 105.33 41.44C105.43 42.09 105.98 42.93 105.92 43.56C105.84 44.33 105.29 44.99 105.21 45.81C105.09 47.04 105.13 51.85 105.33 53.06C105.51 54.15 106.79 54.93 106.81 55.94C106.84 57.30 105.66 58.52 105.57 59.94C105.41 62.37 105.42 67.79 103.44 69.31C102.12 66.95 103.57 60.23 103.56 57.19C103.55 53.62 101.31 51.11 101.31 47.56C101.31 46.68 101.88 45.93 101.93 45.06C102.07 42.99 101.81 40.86 101.94 38.81C102.03 37.41 102.93 36.01 102.79 34.56C102.60 32.52 101.39 26.66 100.64 24.81C100.29 23.94 99.42 23.28 99.00 22.44C98.34 21.13 98.33 19.26 97.31 18.31C96.97 18.49 96.59 18.43 96.46 18.94C96.09 20.41 94.89 32.78 95.11 33.94C95.36 35.27 96.72 36.24 96.81 37.56C96.99 40.45 93.84 42.01 93.11 44.56C92.44 46.87 94.35 48.97 93.92 51.31C93.66 52.77 91.66 53.39 91.00 54.56C89.79 56.70 90.87 59.54 89.56 61.56ZM124.69 144.44C125.69 142.96 129.17 142.07 126.56 140.31C124.34 141.46 119.80 146.32 117.44 145.69C118.99 143.67 121.28 142.32 122.59 139.94C123.70 137.92 123.13 135.27 125.44 133.86C127.99 132.29 132.76 133.74 132.93 137.31C132.97 138.03 131.17 142.70 130.67 143.31C129.45 144.80 126.14 145.77 124.69 144.44ZM81.81 148.06C75.75 150.05 75.39 140.57 72.44 139.29C69.72 138.11 65.54 142.74 68.32 144.76C69.78 145.83 71.37 144.87 72.69 146.44C69.93 150.01 64.31 149.67 64.31 144.56C63.45 143.88 62.31 143.42 61.58 142.56C60.07 140.79 60.48 138.11 62.56 137.04C63.45 136.58 64.62 136.50 65.18 135.56C66.31 133.68 65.75 130.52 68.81 129.96C70.88 129.58 74.15 130.67 75.02 132.81C75.38 133.72 75.03 134.61 75.71 135.44C76.50 136.40 78.24 136.01 79.68 137.56C80.52 138.46 80.64 143.55 80.95 145.31C81.15 146.40 81.92 147.00 81.81 148.06ZM103.94 115.44C102.68 117.39 101.34 119.49 103.69 121.30C104.21 121.70 104.88 122.08 105.56 121.89C109.60 120.79 109.67 112.22 116.69 118.81C118.01 118.57 119.17 117.98 120.56 118.20C125.35 118.98 126.96 124.28 123.94 127.69C124.19 129.35 124.86 130.19 123.44 131.44C123.18 132.95 122.18 133.28 121.54 134.56C120.72 136.20 121.84 138.17 119.56 138.81C119.40 137.27 120.00 135.64 119.39 134.06C114.94 122.56 107.01 133.08 100.69 127.80C96.19 124.03 99.58 114.11 103.94 115.44ZM95.56 75.19C96.97 76.42 96.42 78.78 98.44 80.02C100.69 81.40 104.40 80.14 106.01 82.56C108.17 85.81 106.10 85.50 106.46 87.44C106.65 88.50 108.16 89.06 108.04 90.31C107.89 91.91 106.65 92.37 105.86 93.56C105.29 94.42 105.99 95.56 104.89 97.06C101.58 101.60 97.61 102.13 93.06 104.34C91.89 104.91 90.91 105.93 89.69 106.19C89.59 103.47 99.00 99.40 101.02 96.56C103.37 93.26 103.55 85.74 97.69 87.94C94.03 85.58 91.77 78.39 95.56 75.19ZM89.44 63.19C89.67 63.93 89.41 64.56 89.58 65.31C89.79 66.23 90.52 66.93 90.67 67.94C90.82 69.00 89.72 77.88 89.31 78.56C88.82 77.95 88.58 77.39 88.46 76.56C88.29 75.43 88.71 73.89 88.69 72.69C88.66 71.03 87.70 65.24 87.98 64.19C88.20 63.39 88.74 63.28 89.44 63.19Z"/></g>`;
    const six = `<g class="lia-gold-six"><path fill="#F7C01A" d="M101.69 132.69C103.67 135.48 108.38 132.52 109.59 134.94C109.92 135.60 109.53 136.34 109.06 136.81C106.76 139.16 103.68 139.55 100.56 139.05C94.42 138.05 91.58 130.45 91.56 124.94C91.55 120.35 91.83 118.57 95.31 115.31C96.67 114.04 98.09 112.91 99.81 112.16C101.24 111.54 102.84 111.51 103.92 110.19C105.18 108.65 104.44 106.92 105.16 105.31C106.30 102.79 109.10 98.86 107.44 96.06C105.25 97.52 104.08 101.17 101.44 103.14C97.61 105.99 91.84 106.18 89.29 110.69C86.93 114.84 89.79 118.56 88.14 121.31C86.10 124.72 81.68 121.96 79.44 128.56C78.70 130.74 79.62 134.20 81.08 135.94C81.67 136.65 82.59 137.19 82.96 138.06C83.47 139.23 82.43 142.60 83.53 145.06C85.23 148.84 88.64 150.70 92.69 150.43C93.48 150.38 94.25 149.93 95.06 150.08C97.15 150.45 97.26 152.06 101.06 151.81C103.09 151.67 104.61 149.89 106.31 149.04C108.36 148.01 110.70 148.07 112.56 146.55C116.83 143.05 119.01 134.09 112.56 131.29C110.24 130.28 106.90 132.17 104.56 132.55C103.62 132.70 102.63 132.53 101.69 132.69Z"/></g>`;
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
    prepareReleaseCeremony(d,art,b,"liu");
    d.showModal();
}
