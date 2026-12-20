// ============================================================
// debug.js — 개발자 모드
// 콘솔 debugMode()에서 실행. 인카운트·아이템·적 선택 목록은 실제 데이터에서 만들기 때문에 새 콘텐츠도 자동 표시된다.
// 제작용 안내: CREATOR_GUIDE.md 참고
// ============================================================

// Developer tools: deliberately opened only through the browser console.
// 최근 사용한 패널은 세션 메모리에만 남긴다(캐릭터 저장과 별개).
let debugLastPanel = '캐릭터';

// 브라우저 F12 콘솔에서 호출. 실제 저장에 영향을 주는 조작이 있으므로 별도 테스트 캐릭터 권장.
function debugMode() {
    if (!inGame || s.phase === 'create') {
        console.warn('먼저 캐릭터를 생성하고 게임에 들어가세요.');
        return;
    }
    document.getElementById('debug-dialog')?.remove();
    const d = el('dialog', null, document.body, 'debug-dialog');
    d.id = 'debug-dialog';
    const header = el('div', null, d, 'debug-header');
    const titleRow = el('div', null, header, 'debug-title-row');
    el('h2', '개발자 모드', titleRow);
    const close = el('button', '닫기', titleRow, 'debug-close');
    close.type = 'button';
    close.onclick = () => d.close();
    const summary = el('p', '', header, 'debug-summary');
    el('small', '테스트 조작은 실제 저장에 반영됩니다. 테스트 전 백업을 권장합니다.', header, 'debug-warning');
    const searchBar = el('div', null, header, 'debug-search-row');
    const finder = el('input', null, searchBar, 'debug-search');
    finder.type = 'search';
    finder.placeholder = '전체 기능 검색 (예: 급여, 암살, SVG)';
    finder.setAttribute('aria-label', '개발자 기능 검색');
    const resetSearch = el('button', '초기화', searchBar);
    resetSearch.type = 'button';
    const nav = el('nav', null, header, 'debug-tabs');
    nav.setAttribute('aria-label', '개발자 기능 분류');
    const body = el('div', null, d, 'debug-body');
    const subnav = el('nav', null, body, 'debug-subtabs');
    subnav.setAttribute('aria-label', '상세 기능');
    const content = el('div', null, body, 'debug-content');
    const msg = el('p', '테스트할 기능을 선택하세요.', d, 'debug-status');
    msg.setAttribute('role', 'status');
    msg.setAttribute('aria-live', 'polite');
    const sections = [];
    // 새 도구를 넣을 때 section(이름, 분류, 짧은 이름, 검색어)를 호출.
    // 분류를 생략해도 '기타' 탭에 표시되어 누락되지 않는다.
    function section(name, category = '기타', short = name, aliases = '') {
        const p = el('section', null, content, 'debug-panel');
        el('h3', name, p);
        sections.push({name, category, short, aliases, p});
        return p;
    }
    // 장비 상세 및 공방 미리보기. gear에 추가된 신규 장비도 자동 목록에 포함된다.
    const eqPreview = section('장비 미리보기', '미리보기', '장비·공방', '아이템 상점 장비 상세');
    const marketPreview = el('button', '공방거리 미리보기', eqPreview);
    marketPreview.onclick = previewWorkshopMarket;
    const eqPick = searchable(eqPreview, '장비', Object.entries(gear).filter(([id,g])=>g.placements).map(([id,g])=>[id,g.name+' · '+id]));
    const eqView = el('div', null, eqPreview, 'inv-detail');
    const eqDraw = () => {
        eqView.replaceChildren();
        const g = gear[eqPick.value];
        if (g) {
            el('h3', g.name, eqView);
            placementInfo(g, eqView);
            renderItemDetails(g, eqView, true)
        }
    };
    eqPick.onchange = eqDraw;
    eqDraw();

    function select(p, label, options) {
        const l = el('label', label, p);
        const x = el('select', null, l);
        for (const[v, t] of options) {
            const o = el('option', t, x);
            o.value = v;
        }
        return x;
    }
    function searchable(p, label, options) {
        const filterBox = el('input', null, p, 'debug-local-search');
        filterBox.type = 'search';
        filterBox.placeholder = label + ' 이름 또는 ID 검색';
        filterBox.setAttribute('aria-label', filterBox.placeholder);
        const pick = select(p, label, options);
        filterBox.oninput = () => {
            const previous = String(pick.value);
            const q = filterBox.value.trim().toLowerCase();
            pick.replaceChildren();
            let match = false;
            for (const [id, name] of options) {
                if (!String(name + ' ' + id).toLowerCase().includes(q)) continue;
                const o = el('option', name, pick);
                o.value = id;
                if (String(id) === previous) match = true;
            }
            if (match) pick.value = previous;
            if (pick.onchange) pick.onchange();
        };
        return pick;
    }
    function num(p, label, value, min, max) {
        const l = el('label', label, p), x = el('input', null, l);
        x.type = 'number';
        x.min = min;
        x.max = max;
        x.step = 1;
        x.value = value;
        return x;
    }
    function val(x) {
        const n = Number(x.value);
        if (x.value === '' || !Number.isInteger(n) || n < Number(x.min) || n > Number(x.max)) throw Error('입력 범위를 확인하세요.');
        return n;
    }
    function action(p, label, fn, {battle = false, close = false} = {}) {
        const b = el('button', label, p);
        b.type = 'button';
        b.onclick = () => {
            try {
                if (!inGame) throw Error('게임을 먼저 시작하세요.');
                if (s.battle && !battle) throw Error('전투를 먼저 종료하세요.');
                fn();
                render();
                save();
                msg.textContent = '완료: ' + label;
                if (close) d.close();
                else {
                    staffList();
                    jobList();
                    updateSummary();
                }
            } catch (e) {
                msg.textContent = e.message;
            }
        };
        return b;
    }
    // 독립 키워드 실험: 실제 게임 저장/인벤토리/전투에 영향을 주지 않는다.
    const kwLab = section('키워드 테스트', '장비·전투', '키워드', '상태이상 호흡 진동 침잠 화상 출혈');
    el('p','실제 부여 규칙을 별도 모의 전투에서 적용합니다. SP를 변경해 명중률 및 치명타 확률을 확인할 수 있습니다.',kwLab,'muted');
    const kwPick = select(kwLab,'공격원',[
        ...Object.entries(gear).filter(([id,g])=>g.slot==='weapon').map(([id,g])=>['gear:'+id,g.name+' · 기본 공격']),
        ...Object.entries(gear).flatMap(([id,g])=>skillDefs(g).filter(k=>skillKeywordRules(k).length).map(k=>['skill:'+id+':'+k.key,g.name+' · '+k.name])),
        ...Object.entries(enemies).map(([id,e])=>['enemy:'+id,e.name+' · 기본 공격']),
        ...caduceusForms.map((f,i)=>['form:'+i,'카두세우스 · '+f[0]]),
        ...Object.keys(chrysoKeywordRules).map(k=>['note:'+k,'크뤼소뤼르 · '+k])
    ]);
    const kwSelfSp = num(kwLab,'아군 SP (0~100)',100,0,100);
    const kwEnemySp = num(kwLab,'적 SP (0~100)',100,0,100);
    const kwCount = num(kwLab,'반복 공격 횟수',1,1,100);
    const kwStatus = select(kwLab,'대상 사전 키워드',keywordNames.map(k=>[k,k]));
    const kwPower = num(kwLab,'사전 위력',0,0,keywordPowerCap);
    const kwStacks = num(kwLab,'사전 횟수',0,0,keywordCountCap);
    const kwReport = el('div','',kwLab,'inv-detail');
    let kwTrial;
    function resetKwTrial(){
        kwTrial={id:'thug',p:unit(1000,100),q:unit(1000,100),mods:{res:{}},logs:[],time:0};
        for(const u of [kwTrial.p,kwTrial.q]) u.spMax=100;
    }
    resetKwTrial();
    function labRules(){
        const [kind,id,key]=kwPick.value.split(':');
        return {kind,id,rules: kind==='gear'?keywordRules(gear[id]):kind==='skill'?skillKeywordRules(skillDefs(gear[id]).find(k=>k.key===key)||{effects:[]}):kind==='enemy'?keywordRules(enemies[id]):kind==='form'?caduceusKeywordRules[Number(id)]:chrysoKeywordRules[id]};
    }
    function showKwTrial(note=''){
        kwReport.replaceChildren();
        const {kind,id,rules}=labRules();
        el('div',note,kwReport);
        for(const r of rules||[]) el('div',keywordRuleText(r),kwReport,'muted');
        for(const [label,u] of [['아군',kwTrial.p],['적',kwTrial.q]]){
            const states=Object.entries(u.k).map(([k,x])=>k+' '+x.power+'/'+x.count).join(' · ')||'없음';
            el('div',label+' | SP '+u.sp+'/100 · 명중률 '+Math.round(attackChance(u)*100)+'% · 호흡 치명타 '+Math.min(100,(u.k.호흡?.power||0)*5)+'% · 경직 '+u.stun.toFixed(2)+'초',kwReport);
            el('div',states,kwReport,'muted');
        }
        for(const line of kwTrial.logs.slice(-8)) el('div',line,kwReport,'muted');
    }
    const kwRun=el('button','명중 판정 및 키워드 부여',kwLab);
    kwRun.onclick=()=>{
        try{
            kwTrial.p.sp=val(kwSelfSp); kwTrial.q.sp=val(kwEnemySp);
            const {kind,id,rules}=labRules(), u=kind==='enemy'?kwTrial.q:kwTrial.p, v=u===kwTrial.p?kwTrial.q:kwTrial.p;
            if(val(kwPower)>0 || (kwStatus.value==='호흡'&&val(kwStacks)>0)) { delete v.k[kwStatus.value];applyKw(kwTrial,v,kwStatus.value,val(kwPower),val(kwStacks)); }
            let landed=0,crit=0;
            for(let i=0,n=val(kwCount);i<n;i++){
                if(!attackConnects(kwTrial,u,v)) continue;
                landed++;
                if(kind!=='skill' && Math.random()<Math.min(1,(u.k.호흡?.power||0)*.05)){crit++;consume(u,'호흡');}
                applyKeywordRules(kwTrial,u,v,rules,kwPick.value,{normal:kind!=='skill'});
            }
            kwSelfSp.value=kwTrial.p.sp; kwEnemySp.value=kwTrial.q.sp;
            showKwTrial('명중 '+landed+'/'+kwCount.value+'회 · 치명타 '+crit+'회 (직접 피해/시간 경과 제외)');
        }catch(e){kwReport.textContent=e.message;}
    };
    const kwReset=el('button','모의 전투 초기화',kwLab);
    kwReset.onclick=()=>{resetKwTrial();kwSelfSp.value=100;kwEnemySp.value=100;kwPower.value=0;kwStacks.value=0;showKwTrial('초기화 완료');};
    kwPick.onchange=()=>showKwTrial();
    // 새 스킬 설계/시뮬레이션. 별도 전투 객체 사용: 실제 캐릭터나 저장에 영향 없음.
    const skillLab=section('스킬 설계 테스트', '장비·전투', '스킬 설계', 'JSON 기술 발동 효과 모의 전투');
    el('p','장비/적 스킬의 설정을 불러온 뒤 JSON을 수정하여 실제 공통 엔진으로 실험할 수 있습니다. 시간 진행은 자동 스킬과 예약 효과만 처리합니다.',skillLab,'muted');
    const skillChoices=[
        ...Object.entries(gear).flatMap(([id,g])=>skillDefs(g).map(k=>({owner:'player',id,k,label:g.name+' · '+k.name}))),
        ...Object.entries(enemies).flatMap(([id,g])=>skillDefs(g).map(k=>({owner:'enemy',id,k,label:g.name+' · '+k.name})))
    ];
    const skillPick=select(skillLab,'스킬',skillChoices.map((q,i)=>[String(i),q.label]));
    const editor=el('textarea',null,skillLab,'skill-json-editor');
    editor.rows=14;editor.spellcheck=false;
    const labHp=num(skillLab,'아군 HP (최대 1000)',1000,1,1000),labSp=num(skillLab,'아군 SP',100,0,100);
    const labEnemyHp=num(skillLab,'적 HP (최대 1000)',1000,1,1000),labEnemySp=num(skillLab,'적 SP',100,0,100);
    const labKeyword=select(skillLab,'초기 키워드',keywordNames.map(k=>[k,k]));
    const labKeywordSide=select(skillLab,'초기 키워드 대상',[['self','스킬 사용자'],['enemy','상대']]);
    const labPower=num(skillLab,'위력',0,0,keywordPowerCap),labStacks=num(skillLab,'횟수',0,0,keywordCountCap);
    const labSeconds=num(skillLab,'시간 진행(초)',5,1,60),labOutput=el('div','',skillLab,'inv-detail');
    let trial=null,trialEntry=null;
    function selectedSkill(){return skillChoices[Number(skillPick.value)]||skillChoices[0];}
    function loadSkill(){
        const q=selectedSkill();if(!q)return;
        editor.value=JSON.stringify(q.k,null,4);
        trial=null;trialEntry=null;labOutput.textContent='설정을 수정한 뒤 모의 전투 초기화를 누르세요.';
    }
    skillPick.onchange=loadSkill;
    loadSkill();
    function drawSkillLab(){
        if(!trial){labOutput.textContent='먼저 모의 전투를 초기화하세요.';return;}
        const b=trial,x=trialEntry,k=x.spec;
        labOutput.replaceChildren();
        el('strong',k.name+' · '+b.time.toFixed(2)+'초',labOutput);
        el('div',skillTriggerText(k)+' / 발동 '+x.uses+'회 / 이벤트 '+x.events+'회 / 쿨다운 '+Math.max(0,x.ready-b.time).toFixed(2)+'초'+(x.pending?' / 시전 중':''),labOutput);
        for(const [label,u] of [['아군',b.p],['적',b.q]]){
            el('div',label+' HP '+u.hp+'/'+u.max+' · SP '+u.sp+'/'+u.spMax+' · 보호막 '+(u.shield||0)+' · 경직 '+u.stun.toFixed(2)+'초 · 명중률 '+Math.round(attackChance(u,b)*100)+'%',labOutput);
            el('div',[...Object.entries(u.k).map(([key,a])=>key+' '+a.power+'/'+a.count),...activeSkillBuffs(b,u).map(a=>a.name+' '+(a.until-b.time).toFixed(2)+'초')].join(' · ')||'상태 없음',labOutput,'muted');
        }
        el('div','예약 효과 '+b.skillQueue.length+'개'+(b.done?' · '+b.done:''),labOutput);
        for(const line of b.logs.slice(-35))el('div',line,labOutput,'muted');
    }
    function labAction(label,fn){
        const button=el('button',label,skillLab);
        button.onclick=()=>{try{fn();drawSkillLab();}catch(e){labOutput.textContent=e.message;}};
    }
    labAction('스킬 모의 전투 초기화',()=>{
        const q=selectedSkill(),k=validateSkillDefinition(JSON.parse(editor.value));
        const b={id:q.owner==='enemy'?q.id:'thug',sandbox:true,p:unit(val(labHp),val(labSp)),q:unit(val(labEnemyHp),val(labEnemySp)),time:0,logs:[],speed:1,paused:false,done:null,
            attributes:{attackMultiplier:1,cd:1,enemy:1,speed:1},mods:{res:{},crit:0,speed:1,damageTaken:1},stats:baseStats(),defense:0,ringArt:null,
            weapons:[gear[q.id]?.slot==='weapon'?q.id:'unarmed'],weaponGauges:[0],loadout:[],skillEngineVersion:1,skills:[],foeSkills:[],skillQueue:[]};
        for(const u of [b.p,b.q]){u.max=1000;u.spMax=100;}
        const x={id:q.id,key:q.id+':lab',owner:q.owner,spec:k,ready:k.trigger.event==='start'?0:(k.firstDelay??k.cd),uses:0,events:0};
        (q.owner==='enemy'?b.foeSkills:b.skills).push(x);
        if(val(labPower)>0||(labKeyword.value==='호흡'&&val(labStacks)>0)){const t=labKeywordSide.value==='enemy'?skillOpponent(b,x):skillOwner(b,x);applyKw(b,t,labKeyword.value,val(labPower),val(labStacks));}
        trial=b;trialEntry=x;skillStart(b);outcome(b);
    });
    labAction('아군 기본 공격',()=>{if(!trial||trial.done)return;attack(trial,trial.p,trial.q,trial.weapons[0]);outcome(trial);});
    labAction('적 기본 공격',()=>{if(!trial||trial.done)return;attack(trial,trial.q,trial.p);outcome(trial);});
    labAction('수동 스킬 사용',()=>{if(!trial||trial.done)return;if(trialEntry.spec.trigger.event!=='manual')throw Error('수동 발동 스킬을 선택하세요.');if(!castSkill(trial,trialEntry))blog(trial,'조건 또는 비용/쿨다운 부족');outcome(trial);});
    labAction('시간 진행',()=>{if(!trial||trial.done)return;for(let i=0;i<val(labSeconds)*20&&!trial.done;i++){trial.time+=.05;skillTick(trial);for(const u of [trial.p,trial.q])u.stun=Math.max(0,u.stun-.05);outcome(trial);}});
    const ux = section('화면 및 사건 테스트', '미리보기', '이야기·화면', '텍스트 타이핑 출생 선택 UI');
    const tutorialPreview = el('button','튜토리얼 미리보기',ux);
    tutorialPreview.type='button';
    tutorialPreview.onclick=()=>{d.close();showTutorial();};
    const typingPreview = el('button', '이야기 타이핑 미리보기', ux);
    typingPreview.onclick = previewStoryTyping;
    const choicePreview = el('button', '선택 기록 미리보기', ux);
    choicePreview.onclick = previewStoryChoices;
    const birthPreview = el("button", "출생별 첫 이야기 미리보기", ux);
    birthPreview.onclick = previewBirthStories;
    action(ux, '현재 화면 및 제한 진단',() => {
        console.table(uiTestStatus());
    });
    action(ux, '현재 화면 다시 그리기',() => {
        console.log('갱신 전', uiTestStatus());
        requestAnimationFrame(() => console.log('갱신 후', uiTestStatus()));
    });
    const backup = section('저장 데이터', '기본', '백업·복원', '세이브 저장 복구');
    action(backup, '테스트 전 백업',() => localStorage.setItem(key + '-debug-backup', JSON.stringify(s)), {battle: true});
    action(
        backup,
        '백업 복원',
        () => {
            const raw = localStorage.getItem(key + '-debug-backup');
            if (!raw) throw Error('백업이 없습니다.');
            if (!confirm('현재 진행을 백업으로 교체할까요?')) throw Error('취소됨');
            s = JSON.parse(raw);
            page = 'story';
        },
        {battle: true, close: true}
    );
    const c = section('캐릭터', '기본', '캐릭터', '돈 체력 정신력 활동량 스탯');
    const money = num(c, '추가할 돈', 1000000, 0, 100000000);
    action(c, '돈 추가',() => s.money += val(money));
    action(c, '체력·정신력 회복',() => {
        s.hp = dailyResourceMax;
        s.sp = dailyResourceMax;
    });
    const hpCoins = num(c, '일상 체력 (0~10칸)', 10, 0, 10);
    const spCoins = num(c, '일상 정신력 (0~10칸)', 10, 0, 10);
    action(c, '일상 자원 설정',() => {
        s.hp = Math.max(0, Math.min(dailyResourceMax, Math.round(val(hpCoins))));
        s.sp = Math.max(0, Math.min(dailyResourceMax, Math.round(val(spCoins))));
        check();
    });
    action(c, '활동량 초기화',() => s.life.activity = 0);
    const stat = select(c, '능력치', mentalStats.map(k => [k, statNames[k]]));
    const amount = num(c, '기본 능력치', 10, 1, 100);
    action(c, '능력치 설정',() => {
        s.stats[stat.value] = val(amount);
        s.growth[stat.value] = 0;
    });
    action(c, '성장 포인트 +3',() => {
        normalizeStats();
        s.life.statPoints += 3;
    });
    action(c, '다음 해 성장 테스트',() => {
        const n = 4 - s.life.quarter % 4;
        for (let i = 0; i < n; i++) closeQuarter();
    });
    const f = section('소속 및 직위', '기본', '소속·등급', '가입 승진 공적 해결사 등급');
    const member = select(
        f,
        '소속',
        [
            ['', '무소속'],
            ...Object.entries(affiliations).filter(([k,v]) => (!v.scoutOnly && !['pinky', 'gang', ...inactiveRecruitment].includes(k)) || k === s.life.social.member).map(([k, v]) => [k, v.name])
        ]
    );
    member.value = s.life.social.member || '';
    const rank = select(f, '직위', []);
    function ranks() {
        rank.replaceChildren();
        (member.value === 'thumb' ? affiliations.thumb.ranks.slice(0, 3): member.value === 'index' ? affiliations.index.ranks.slice(0, 2):(affiliations[member.value]?.ranks || ['없음'])).forEach((t, i) => {
            const o = el('option', t, rank);
            o.value = i;
        });
    }
    member.onchange = ranks;
    ranks();
    rank.value = s.life.social.rank;
    const school = select(f, '약지 사조', [['point', '점묘파'], ['beast', '야수파'], ['body', '신체파']]);
    school.value = ringState().school || 'point';
    action(
        f,
        '소속·직위 적용',
        () => {
            const id = member.value;
            if (associationActive() && id === s.life.social.member) throw Error('협회 직위는 협회 공통 시스템 테스트에서 변경하세요.');
            if (id !== s.life.social.member) {
                if (s.life.social.member) leaveAffiliation();
                if (id) {
                    s.zones.area = id === 'company' ? 'nest': 'backstreet';
                    s.zones.pending = null;
                    if (id === 'index') {
                        directiveState().expelled = false;
                        directiveState().hunt = false;
                    }
                    joinAffiliation(id);
                    if (s.life.social.member !== id) throw Error(joinReason(id));
                }
            }
            s.life.social.rank = Number(rank.value);
            if (id === 'index' && s.life.social.rank < 2) oracleState().terminal = null;
            if (id === 'ring') ringState().school = school.value;
        }
    );
    const merit = num(f, '공적', 100, 0, 100000);
    action(f, '공적 설정',() => s.life.social.merit = val(merit));
    const grade = select(f, '해결사 등급', Array.from({length: 9},(_, i) => [9 - i,(9 - i) + '급']));
    grade.value = s.grade;
    action(
        f,
        '해결사 자격·등급 설정',
        () => {
            s.life.social.license = true;
            s.grade = Number(grade.value);
            if (s.grade !== 1) delete fixerState().colorTitle;
            syncOccupation();
        }
    );
    function ready() {
        if (s.ending || s.life.reportQueue.length) throw Error('결말 또는 분기 보고를 먼저 처리하세요.');
        page = 'story';
    }
    const time = section('시간 및 연간 결산', '기본', '시간·분기', '나이 시간 분기');
    const quarters = num(time, '넘길 분기 수', 1, 1, 40);
    action(
        time,
        '분기 진행',
        () => {
            ready();
            if (!safe()) throw Error('인카운트를 먼저 종료하세요.');
            for (let i = 0; i < val(quarters); i++) spendLife(50 - s.life.activity);
        },
        {close: true}
    );
    const activity = num(time, '현재 활동량', 0, 0, 49);
    action(time, '활동량 설정',() => s.life.activity = val(activity));
    const fx = section('해결사 및 특색', '해결사', '등급·특색', '해결사 실적 승급 특색');
    function requireFixer() {
        if (!fixerActive()) throw Error('해결사로 활동 중이어야 합니다.');
    }
    const fm = num(fx, '개인 실적', 100, 0, 100000);
    action(fx, '해결사 실적 설정',() => {
        requireFixer();
        fixerState().merit = val(fm);
    });
    action(
        fx,
        '승급 인카운트',
        () => {
            ready();
            requireFixer();
            if (s.grade <= 1) throw Error('이미 1급 이상입니다.');
            fixerState().merit = Math.max(fixerState().merit, fixerCost());
            start('fixer_promotion');
        },
        {close: true}
    );
    action(
        fx,
        '특색 부여 인카운트',
        () => {
            ready();
            requireFixer();
            if (colorTitle()) throw Error('이미 특색입니다. 먼저 초기화하세요.');
            s.grade = 1;
            fixerState().merit = Math.max(colorMeritCost, fixerState().merit);
            start('fixer_color_offer');
        },
        {close: true}
    );
    const alias = el('input', null, fx);
    alias.placeholder = '특색 별호';
    alias.maxLength = 24;
    alias.value = colorTitle();
    action(
        fx,
        '특색 직접 설정',
        () => {
            requireFixer();
            const name = alias.value.trim();
            if (!name) throw Error('별호를 입력하세요.');
            s.grade = 1;
            fixerState().colorTitle = name;
        }
    );
    action(fx, '특색 초기화',() => {
        requireFixer();
        delete fixerState().colorTitle;
    });
    const office = section('사무소 테스트', '해결사', '사무소', '직원 고용 사무소');
    const target = select(office, '가입할 사무소', officeCatalog.map(o => [o.id, o.name + ' · ' + o.grade + '급']));
    function officeClear() {
        ready();
        if (fixerState().active || management().jobs.length) throw Error('진행 중이거나 미처리된 의뢰를 먼저 정리하세요.');
        if (s.life.social.member) leaveAffiliation();
        s.life.social.license = true;
        syncOccupation();
        s.life.management = {
            key: null,
            boss: false,
            staff: [],
            jobs: [],
            results: [],
            serial: management().serial
        };
    }
    action(office, '1인 사무소 개설',() => {
        officeClear();
        managementSync();
    });
    action(
        office,
        '선택 사무소 가입',
        () => {
            officeClear();
            const o = officeCatalog.find(o => o.id === target.value);
            s.zones.area = 'backstreet';
            s.zones.pending = null;
            s.life.social.officeId = o.id;
            s.grade = o.grade;
            joinAffiliation('office');
            managementSync();
        }
    );
    action(
        office,
        '사장 승계 테스트',
        () => {
            const o = officeCatalog.find(o => o.id === target.value);
            if (o.grade === 1) throw Error('2급 이하 사무소를 선택하세요.');
            officeClear();
            s.zones.area = 'backstreet';
            s.zones.pending = null;
            s.life.social.officeId = o.id;
            s.grade = o.grade;
            joinAffiliation('office');
            managementSync();
            s.grade = o.grade - 1;
            managementSync();
        }
    );
    const sg = num(office, '직원 등급', 9, 1, 9);
    const focus = select(office, '특화 분야', [['random', '무작위'], ...managementSpecialties.map(i => [i, managementFields[i]])]);
    action(
        office,
        '직원 1명 생성',
        () => {
            requireFixer();
            managementSync();
            const m = management();
            if (!managementBoss()) throw Error('정식 사무소의 사장이 되어야 합니다.');
            if (m.staff.length >= 12) throw Error('직원 정원 초과');
            m.staff.push(managementHire(Math.max(s.grade, val(sg)), focus.value === 'random' ? undefined: Number(focus.value)));
        }
    );
    const staff = select(office, '직원', []);
    function staffList() {
        staff.replaceChildren();
        for (const p of management().staff) {
            const o = el('option', p.name + ' · ' + p.grade + '급', staff);
            o.value = p.id;
        }
    }
    staffList();
    const sm = num(office, '직원 실적', 100, 0, 100000);
    action(
        office,
        '직원 실적 설정 및 승급',
        () => {
            requireFixer();
            const p = management().staff.find(p => p.id === staff.value);
            if (!p) throw Error('직원을 선택하세요.');
            p.merit = val(sm);
            managementPromote(p);
            staffList();
        }
    );
    action(office, '직원 목록 갱신', staffList);
    const ruinTest=section('유적 탐험 테스트','해결사','유적 탐험','심연 유물 귀환 원정 사망');
    const ruinDepth=select(ruinTest,'심도',ruinLayers.map((x,i)=>[i,x.name]));
    const ruinThemeSelect=select(ruinTest,'유적 테마',Object.entries(ruinThemes).map(([id,t])=>[id,t.name]));
    action(ruinTest,'유적 입구 열기',()=>{ready();if(!ruinOffer(fixerState().active?.type===FIXER_RUIN))throw Error('먼저 진행 중인 임무를 정리하세요.');},{close:true});
    action(ruinTest,'탐험 중 심도 변경',()=>{if(!ruinActive()||s.battle)throw Error('유적에 먼저 진입하세요.');const r=ruinState();r.depth=Number(ruinDepth.value);r.deepest=Math.max(r.deepest,r.depth);r.theme=r.depth?ruinThemeSelect.value:null;ruinPrepareApproach(r);ruinBuildEvent();start('ruin_scene');page='story';},{close:true});
    action(ruinTest,'갈림길 장면 열기',()=>{if(!ruinActive()||s.battle)throw Error('유적에 먼저 진입하세요.');const r=ruinState();r.depth=0;r.theme=null;ruinSetPhase('route');ruinBuildEvent();start('ruin_scene');page='story';},{close:true});
    action(ruinTest,'파수꾼 장면 열기',()=>{if(!ruinActive())throw Error('유적에 먼저 진입하세요.');ruinSetPhase('guardian');ruinBuildEvent();start('ruin_scene');page='story';},{close:true});
    action(ruinTest,'귀환 전투 장면 열기',()=>{if(!ruinActive())throw Error('유적에 먼저 진입하세요.');ruinSetPhase('return');ruinBuildEvent();start('ruin_scene');page='story';},{close:true});
    action(ruinTest,'유적 전투 패배 테스트',()=>{if(!s.battle?.ruinBattle)throw Error('유적 전투를 시작하세요.');resolveBattle(s.battle,'lose');},{battle:true,close:true});
    const jobs = section('의뢰 테스트', '해결사', '의뢰', '게시판 암살 유적 의뢰');
    const jt = select(jobs, '게시판 의뢰 종류', fixerPublicTypes.map(i => [i, fixerTypes[i][0]]));
    const jd = select(jobs, '재해 등급', fixerDanger.map((x, i) => [i, x]));
    const jp = select(jobs, '장소', fixerPlaces.map(x => [x, x]));
    action(
        jobs,
        '게시판에 테스트 의뢰 추가',
        () => {
            requireFixer();
            if (associationActive()) throw Error('협회에서는 발령받은 의뢰만 수행합니다.');
            const f = fixerState();
            fixerBoard();
            const type = Number(jt.value);
            if (!fixerPublicTypes.includes(type)) throw Error('공개 의뢰 종류를 선택하세요.');
            const a = fixerContract(type, 'debug-' + s.life.quarter + '-' + Date.now(), Number(jd.value));
            if (type !== FIXER_RUIN) a.place = jp.value;
            f.board.unshift(a);
        }
    );
    const job = select(jobs, '수행 중인 직원 의뢰', []);
    function jobList() {
        job.replaceChildren();
        for (const j of management().jobs.filter(j => !j.completed && j.team?.length && !j.team.includes('self'))) {
            const o = el('option', j.place + ' · ' + fixerTypes[j.type][1], job);
            o.value = j.id;
        }
    }
    jobList();
    action(jobs, '의뢰 목록 갱신', jobList);
    for (const ok of [true, false]) action(
        jobs,
        ok ? '직원 의뢰 성공 처리': '직원 의뢰 실패 처리',
        () => {
            const j = management().jobs.find(j => j.id === job.value && !j.completed && j.team?.length && !j.team.includes('self'));
            if (!j) throw Error('수행 중인 직원 의뢰를 선택하세요.');
            managementComplete(j, ok);
            jobList();
        }
    );
    action(
        jobs,
        '개인 의뢰 인카운트 진행',
        () => {
            ready();
            requireFixer();
            const a = fixerState().active;
            if (!a) throw Error('개인 의뢰를 먼저 수락하거나 자신을 배정하세요.');
            a.due = s.day;
            if(a.type===FIXER_RUIN)ruinOffer(true);else fixerAdvance();
        },
        {close: true}
    );
    action(jobs, '비공개 암살 의뢰 제안', () => {
        ready();
        requireFixer();
        if (!safe() || !fixerOpenPrivate(Number(jd.value))) throw Error('진행 중인 사건 또는 의뢰를 먼저 마치세요.');
    }, {close: true});
    const ac = section('협회 스카웃 테스트', '협회', '스카웃', '가입 협회 스카웃 실적');
    el('p', '스카웃은 개인 의뢰 성공 기록을 기준으로 추첨합니다. 테스트용 기록은 실제 저장에 추가됩니다.', ac, 'muted');
    const assoc = select(ac, '협회', Object.entries(associationCatalog).map(([id,a]) => [id,a.name]));
    const historyType = select(ac, '누적할 의뢰 종류', fixerTypes.map((t,i) => [i,t[0]]));
    const historyCount = num(ac, '추가 성공 건수', 5, 1, 1000);
    const assocReport = el('div', '', ac, 'inv-detail');
    function showAssocReport() {
        assocReport.replaceChildren();
        const counts = associationHistory();
        el('p', counts.map((n,i) => fixerTypes[i][0] + ' ' + n + '건').join(' · '), assocReport);
        const list = associationWeights(counts), total = list.reduce((n,x) => n + x.weight,0);
        for (const x of list) el('p', associationCatalog[x.id].name + ' · ' + (100*x.weight/total).toFixed(2) + '%', assocReport);
        el('small', '위 수치는 스카웃 발생 후 어느 협회가 오는지의 확률입니다.', assocReport, 'muted');
    }
    showAssocReport();
    action(ac, '의뢰 성공 기록 추가', () => {
        requireFixer();
        const type = Number(historyType.value);
        if (!fixerTypes[type]) throw Error('의뢰 종류를 선택하세요.');
        for(let i=0;i<val(historyCount);i++) fixerState().history.push({
            ...fixerContract(type, 'debug-history-' + Date.now() + '-' + i),
            status: 'done', ok:true, gain:0, date:lifeDate(), debug:true
        });
        showAssocReport();
    });
    action(ac, '스카웃 가중치 갱신', showAssocReport);
    function scoutTestReady() {
        ready();
        if (s.grade > 7) throw Error('해결사 등급을 7급 이상으로 설정하세요.');
        if (!safe() || !associationScoutAllowed()) throw Error('의뢰·사무소 운영을 정리한 뒤 해결사 상태에서 테스트하세요.');
        s.life.associationScoutQuarter = s.life.quarter;
    }
    action(ac, '선택 협회의 스카웃 제안', () => {
        scoutTestReady();
        if (!associationCatalog[assoc.value]) throw Error('협회를 선택하세요.');
        start('association_scout_' + assoc.value);
    }, {close: true});
    action(ac, '실적 가중치로 스카웃 추첨', () => {
        scoutTestReady();
        start('association_scout_' + associationPick());
    }, {close: true});
    const assocCareer = section('협회 공통 시스템 테스트', '협회', '공통·인사·급여', '승진 1과 부장 부원 공적 의뢰 월급');
    el('p', '협회 가입 상태에서 과·직위·공적, 발령과 인사 심사를 테스트할 수 있습니다.', assocCareer, 'muted');
    const asSection = select(assocCareer, '과', [6,5,4,3,2,1].map(n => [n,n+'과']));
    const asRole = select(assocCareer, '직위', [['member','부원'],['head','부장']]);
    const asMerit = num(assocCareer, '협회 공적', 100, 0, 100000);
    if (associationActive()) {
        asSection.value = associationState().section;
        asRole.value = associationState().head ? 'head': 'member';
        asMerit.value = s.life.social.merit;
    }
    function assocCareerReady() {
        ready();
        if (!associationActive()) throw Error('협회에 먼저 가입하세요.');
        if (!safe() || !associationLeaveAllowed()) throw Error('진행 중인 사건이나 발령 의뢰를 먼저 마치세요.');
    }
    action(assocCareer, '과·직위·공적 설정', () => {
        assocCareerReady();
        const a = associationState(), n = Number(asSection.value), head = asRole.value === 'head';
        const config = associationSections[n];
        if (!config || s.grade > (head ? config.headMax: config.memberMax)) throw Error('해결사 등급이 해당 과·직위의 요건보다 낮습니다.');
        a.section = n;
        a.head = head;
        s.life.social.rank = head ? 1: 0;
        s.life.social.merit = val(asMerit);
        a.nextReviewDay = s.day;
        a.nextGradeDay = s.day;
        a.nextDutyDay = s.day;
    });
    action(assocCareer, '현재 분기 종료 · 급여 지급 확인', () => {
        ready();
        if (!safe() || !associationActive()) throw Error('협회 가입 후 현재 사건을 마치세요.');
        // 실제 시간 진행을 사용하여 중복 지급 또는 가짜 급여 기록을 만들지 않는다.
        spendLife(50 - s.life.activity);
    });
    action(assocCareer, '협회 공적만 설정', () => {
        assocCareerReady();
        s.life.social.merit = val(asMerit);
        associationState().nextReviewDay = s.day;
    });
    action(assocCareer, '선택형 의뢰 발령 바로 발생', () => {
        assocCareerReady();
        if (!associationOpenDuty()) throw Error('의뢰 발령 불가');
    }, {close:true});
    action(assocCareer, '협회 인사 심사 바로 발생', () => {
        assocCareerReady();
        if (!associationOpenReview()) throw Error('진급 요건을 충족하지 못했습니다.');
    }, {close:true});
    for (const ok of [true,false]) action(assocCareer, ok ? '발령 의뢰 성공 처리': '발령 의뢰 실패 처리', () => {
        ready();
        if (!safe() || !associationActive() || fixerState().active?.association !== s.life.social.member)
            throw Error('발령 의뢰를 수락하고 현재 사건을 마친 뒤 사용하세요.');
        fixerEffect({fixerResult: ok ? 'win': 'fail'});
    });
    const zw = section('츠바이 전담 보호 테스트', '협회', '츠바이', '전담보호 보호 대피');
    el('p','츠바이 가입 후 사용. 전담 보호 발령, 교전 분기, 사전 대비/의뢰인 체력을 테스트합니다.',zw,'muted');
    const zwClient = select(zw,'보호 대상',zweiClients.map((x,i)=>[String(i),x.name+' · '+x.role]));
    const zwDanger=select(zw,'위험도',[['auto','과 기준'],...fixerDanger.map((v,i)=>[String(i),v])]);
    const zwVariant=select(zw,'전담 보호 장면',zweiEscortTitles.flatMap((v,i)=>zweiEscortVariants[i]?
        zweiEscortVariants[i].map((r,j)=>[i+':'+j,'단계 '+(i+1)+' · '+r[0]]):[[i+':0','단계 '+(i+1)+' · '+v]]));
    const zwPrep = num(zw,'사전 대비',4,0,40);
    const zwHp = num(zw,'보호 대상 체력 비율(%)',100,1,100);
    function zwReady() {
        ready();
        if (!safe() || s.life.social.member!=='assoc_zwei') throw Error('츠바이 소속으로 현재 사건을 마치세요.');
    }
    function zwSetOffer(c) {
        c.zweiClient=Number(zwClient.value)||0;
        if (zwDanger.value && zwDanger.value!=='auto') {
            c.d=Number(zwDanger.value);
            c.money=Math.round(fixerReward(c.d,c.type)*2.5*(c.head?1.15:1)/100)*100;
        }
        return c;
    }
    function zwStartTest() {
        if(!zweiEscortActive()){
            if(!associationLeaveAllowed())throw Error('기존 임무를 먼저 종료하세요.');
            const offer=zwSetOffer(associationGenerateDuty()[0]);
            fixerState().active={...offer,status:'accepted',stage:0,due:s.day};
            zweiBeginEscort(offer);
        }
        return zweiEscortState();
    }
    action(zw,'전담 보호 발령 바로 발생',()=>{
        zwReady();
        if (!associationLeaveAllowed()) throw Error('기존 임무를 먼저 종료하세요.');
        const a=associationState();a.offer=associationGenerateDuty();
        zwSetOffer(a.offer[0]);
        associationOpenDuty();
    },{close:true});
    action(zw,'전담 보호 상태 수치 설정',()=>{
        zwReady();const a=zweiEscortState();
        if(!a)throw Error('전담 보호 의뢰를 먼저 수락하세요.');
        a.prep=val(zwPrep);a.hp=Math.max(1,Math.round(a.maxHp*val(zwHp)/100));
    });
    for(const evacuated of [false,true]) action(zw,evacuated?'대피 후 교전 장면 테스트':'의뢰인 동행 교전 장면 테스트',()=>{
        zwReady();
        const a=zwStartTest();a.step=a.version===2?4:2;a.evacuated=evacuated;a.prep=val(zwPrep);
        a.hp=Math.max(1,Math.round(a.maxHp*val(zwHp)/100));
        fixerState().active.stage=a.step;
        zweiProtectionAdvance();
    },{close:true});
    action(zw,'선택한 전담 보호 장면 테스트 (진행 건너뛰기)',()=>{
        zwReady();
        const a=zwStartTest();
        if(a.version!==2)throw Error('이전 버전 계약은 완료 후 새 계약에서 테스트하세요.');
        const [i,j]=(zwVariant.value||'0:0').split(':').map(Number);
        a.step=i;a.prep=val(zwPrep);a.hp=Math.max(1,Math.round(a.maxHp*val(zwHp)/100));
        if(zweiEscortVariants[i])a.variants[i]=j;
        fixerState().active.stage=i;
        zweiProtectionAdvance();
    },{close:true});
    const zwEvent=select(zw,'일반 전용 인카운트',zweiGeneralStories.map(x=>[x[0],x[1]]));
    action(zw,'선택한 츠바이 인카운트 발생',()=>{
        zwReady();if(zweiEscortActive())throw Error('전담 보호 계약을 먼저 종료하세요.');
        const id='zwei_general_'+(zwEvent.value||zweiGeneralStories[0][0]);
        start(id);
    },{close:true});
    const sh=section('시 협회 · 암살 테스트', '협회', '시 협회', '암살 판단 집중 각오');
    el('p','시 협회 가입 후 사용. 위험도/준비 수치/장면 지정 또는 발령 즉시 발생.',sh,'muted');
    const shDanger=select(sh,'위험도',[['auto','과 기준'],...fixerDanger.map((name,i)=>[String(i),name])]);
    const shStage=select(sh,'준비 장면',shiVariants.flatMap((v,i)=>v.map((r,j)=>[i+':'+j,'단계 '+(i+1)+' · '+r[0]])).concat([['4:0','최종 전투']]));
    const shJ=num(sh,'판단',3,0,6),shF=num(sh,'집중',3,0,6),shR=num(sh,'각오',3,0,6);
    function shReady(){ready();if(!safe()||s.life.social.member!=='assoc_shi')throw Error('시 협회 소속으로 현재 사건을 마치세요.');}
    function shRisk(c){if(shDanger.value!=='auto'&&shDanger.value!==''){c.d=Number(shDanger.value);c.money=Math.round(fixerReward(c.d,c.type)*1.35*(c.head?1.15:1)/100)*100;}return c;}
    function shTest(){
        if(!shiActive()){
            if(!associationLeaveAllowed())throw Error('기존 임무를 먼저 종료하세요.');
            const c=shRisk(associationGenerateDuty()[0]);fixerState().active={...c,status:'accepted',stage:0,due:s.day};
            shiBeginAssassination(c);
        }
        return shiPlan();
    }
    action(sh,'전용 암살 발령 바로 발생',()=>{shReady();if(!associationLeaveAllowed())throw Error('기존 임무를 먼저 종료하세요.');const a=associationState();a.offer=associationGenerateDuty();shRisk(a.offer[0]);associationOpenDuty();},{close:true});
    action(sh,'준비 상태 수치 설정',()=>{shReady();if(!shiActive())throw Error('암살 의뢰를 먼저 수락하세요.');Object.assign(shiPlan(),{judgment:val(shJ),focus:val(shF),resolve:val(shR)});});
    action(sh,'선택한 암살 장면 테스트',()=>{shReady();const p=shTest(),[i,j]=(shStage.value||'0:0').split(':').map(Number);Object.assign(p,{stage:i,judgment:val(shJ),focus:val(shF),resolve:val(shR)});if(i<4)p.variants[i]=j;fixerState().active.stage=i;shiAssassinationAdvance();},{close:true});
    const shEvent=select(sh,'일반 전용 인카운트',shiGeneralStories.map(x=>[x[0],x[1]]));
    action(sh,'선택한 시 협회 인카운트 발생',()=>{shReady();if(fixerState().active)throw Error('진행 중인 계약을 먼저 마치세요.');start('shi_general_'+(shEvent.value||shiGeneralStories[0][0]));},{close:true});
    const cq=section('섕크 협회 · 결투 테스트','협회','섕크 협회','생결 생사결 결투 펜싱 공증');
    el('p','섕크 협회 소속에서 선택한 위험도와 결투 규칙을 테스트합니다.',cq,'muted');
    const cqMode=select(cq,'결투 규칙',[['nonlethal','생결 (50%)'],['lethal','생사결 (0%)']]);
    const cqRisk=select(cq,'위험도',fixerDanger.map((v,i)=>[String(i),v]));
    function cqReady(){ready();if(!safe()||s.life.social.member!=='assoc_cinq'||fixerState().active)throw Error('섕크 소속에서 기존 의뢰와 사건을 먼저 마치세요.');}
    function cqTest(stage){
        cqReady();
        const c=fixerContract(FIXER_DUEL,'debug-cinq-'+s.day,Number(cqRisk.value)||0);
        c.association='assoc_cinq';c.section=associationState().section;c.head=associationState().head;
        cinqMarkContract(c,cqMode.value||'nonlethal');
        associationState().offer=null;
        fixerState().active={...c,status:'accepted',stage,due:s.day};
        fixerEvents(fixerState().active);start(stage?'fixer_task_end':'fixer_task_start');
    }
    action(cq,'결투 발령 발생',()=>{cqReady();associationState().offer=associationGenerateDuty();associationOpenDuty();},{close:true});
    action(cq,'공증부터 테스트',()=>cqTest(0),{close:true});
    action(cq,'결투장 바로 테스트',()=>cqTest(1),{close:true});
    const cqEvent=select(cq,'일반 전용 인카운트',cinqGeneralStories.map(x=>[x[0],x[1]]));
    action(cq,'선택한 섕크 인카운트 발생',()=>{cqReady();start('cinq_general_'+(cqEvent.value||cinqGeneralStories[0][0]));},{close:true});
    const li=section('리우 협회 · 집단 전투 테스트','협회','리우 협회','리우 화상 감정 집단 전투');
    el('p','리우 협회 소속에서 선택한 위험도와 현재 과의 부대로 테스트합니다.',li,'muted');
    const liRisk=select(li,'위험도',fixerDanger.map((v,i)=>[String(i),v]));
    function liReady(){ready();if(!safe()||s.life.social.member!=='assoc_liu'||fixerState().active)throw Error('리우 소속에서 기존 의뢰와 사건을 먼저 마치세요.');}
    function liTest(stage){
        liReady();
        const c=fixerContract(0,'debug-liu-'+s.day,Number(liRisk.value)||0),a=associationState();
        Object.assign(c,{association:'assoc_liu',section:a.section,head:a.head});liuMarkContract(c);
        a.offer=null;fixerState().active={...c,status:'accepted',stage,due:s.day};
        fixerEvents(fixerState().active);start(stage?'fixer_task_end':'fixer_task_start');
    }
    action(li,'집단 의뢰 발령 발생',()=>{liReady();associationState().offer=associationGenerateDuty();associationOpenDuty();},{close:true});
    action(li,'전열 구성부터 테스트',()=>liTest(0),{close:true});
    action(li,'집단 전투 바로 테스트',()=>liTest(1),{close:true});
    const liEvent=select(li,'일반 전용 인카운트',liuGeneralStories.map(x=>[x[0],x[1]]));
    action(li,'선택한 리우 인카운트 발생',()=>{liReady();start('liu_general_'+(liEvent.value||liuGeneralStories[0][0]));},{close:true});
    const p = section('소지 테스트', '손가락', '소지', '별 낙인');
    const star = select(p, '별', Object.entries(starProfiles).map(([k, v]) => [k, v[0]]));
    function starReady() {
        ready();
        if (pinkyState().star) throw Error('이미 소지입니다. 백업 복원 후 계승을 테스트하세요.');
    }
    action(p, '검객 전투 인카운트',() => {
        starReady();
        pinkyState().pending = null;
        pinkyState().stage = null;
        start('star_duel_' + star.value);
    }, {close: true});
    action(
        p,
        '직접 계승 제안',
        () => {
            starReady();
            pinkyState().pending = star.value;
            pinkyState().stage = 'offer';
            start('star_offer_' + star.value);
        },
        {close: true}
    );
    action(
        p,
        '계승 후속 인카운트',
        () => {
            ready();
            const x = pinkyState();
            if (x.stage !== 'claim' || !x.pending) throw Error('먼저 검객 전투에서 승리하세요.');
            start('star_claim_' + x.pending);
        },
        {close: true}
    );
    action(p, '소집 발생',() => {
        ready();
        if (!pinkyState().star) throw Error('먼저 소지에 가입하세요.');
        start('star_call');
    }, {close: true});
    const mission = select(p, '소집 임무', starMissions.map((v, i) => [i, v[0]]));
    action(
        p,
        '소집 임무 실행',
        () => {
            ready();
            if (!pinkyState().star) throw Error('먼저 소지에 가입하세요.');
            pinkyState().stage = 'mission';
            start('star_mission_' + mission.value);
        },
        {close: true}
    );
    // 신규 인카운트, 장비, 적, 허수아비를 실제 데이터 목록에서 선택하는 테스트 영역.
    const e = section('인카운트 강제 실행', '인카운트', '인카운트 실행', '사건 이벤트 강제 실행');
    const search = el('input', null, e);
    search.placeholder = '인카운트 이름 또는 ID 검색';
    const ev = select(e, '인카운트', []);
    function filter() {
        ev.replaceChildren();
        const q = search.value.toLowerCase();
        for (const x of events.filter(x => !inactiveRecruitment.some(k => x.id === 'join_' + k)).filter(x => (x.title + ' ' + x.id).toLowerCase().includes(q))) {
            const o = el('option', x.title + ' · ' + x.id, ev);
            o.value = x.id;
        }
    }
    search.oninput = filter;
    filter();
    action(e, '인카운트 강제 실행',() => {
        ready();
        if (!event(ev.value)) throw Error('인카운트를 선택하세요.');
        start(ev.value);
    }, {close: true});
    el('small', '일반 강제 실행은 선행 상태를 자동 설정하지 않습니다. 소지는 위 전용 버튼을 사용하세요.', e);
    const items = section('아이템 지급', '장비·전투', '아이템 지급', '무기 장비 지급 인벤토리');
    const item = searchable(items, '장비·아이템', Object.entries(gear).filter(([k, v]) => k !== 'unarmed' && !v.factionIssue).map(([k, v]) => [k, v.name + ' · ' + k]));
    action(items, '아이템 지급',() => {if(!gear[item.value]) throw Error('아이템을 선택하세요.'); add(item.value);});
    const combat = section('테스트 전투 및 DPS', '장비·전투', '전투·DPS', '적 전투 허수아비 승리 패배');
    const balancePreview = el('button', '현재 장비 · 예상 기본 DPS', combat);
    balancePreview.onclick = () => {
        const a = statEffects(), m = mods();
        msg.textContent = '전투 체력 ' + a.hp + ' / 기본 DPS ' + weaponIds().reduce((n, id) => n + gear[id].atk * (rates[id] || 1) * (a.attackMultiplier + m.attackMultiplier) * a.speed * m.speed, 0).toFixed(1) + ' (스킬·내성 제외)';
    };
    const dummy = el('button', '무한 허수아비 · DPS 측정', combat);
    dummy.onclick = () => {
        if (s.battle) {
            msg.textContent = '전투를 먼저 종료하세요.';
            return;
        }
        s.battle = unseededPreview(() => newBattle({battle: 'oracleDummy'}));
        s.battle.training = true;
        s.battle.damageTotal = 0;
        s.battle.damageWindow = [];
        d.close();
        renderBattle();
    };
    const specialWeapons = section('신탁단말기 전투 테스트', '장비·전투', '신탁단말기', '티르소스 크뤼소뤼르 지령 카드 악보');
    const tc = select(specialWeapons, '티르소스 테스트 카드', Array.from({length: 54},(_, i) => [i, thyrsusLabel(i) + (i < 52 ? ' · ' + thyrsusRule(i)[0]: ' · 지령 없음')]));
    const tp = el('button', '티르소스 지령 미리보기', specialWeapons);
    tp.onclick = () => {
        const c = Number(tc.value);
        msg.textContent = thyrsusSpeech(c, {history: c >= 52 ? [0, 1, 2, 3]: [], prep: 0, received: 0});
    };
    const jokerPick = select(specialWeapons, '조커 기술 테스트', [['0', '예정된 참극'], ['1', '허락된 기적'], ['2', '각본 없는 연극'], ['3', '필연의 일격'], ['4', '바쿠스의 연회']]);
    const tj = el('button', '티르소스 허수아비 · 지정 카드', specialWeapons);
    tj.onclick = () => {
        if (s.battle || !weaponIds().includes('thyrsus')) {
            msg.textContent = '전투 종료 후 티르소스를 장착하세요.';
            return;
        }
        const b = unseededPreview(() => newBattle({battle: 'oracleDummy'}));
        b.training = true;
        b.damageTotal = 0;
        b.damageWindow = [];
        const t = thyrsusState(b);
        t.current = Number(tc.value);
        if (t.current >= 52) {
            const k = Number(jokerPick.value);
            t.history = k === 4 ? [0, 1, 13, 14, 26, 27, 39, 40]: Array.from({length: 6},(_, i) => k * 13 + i);
            t.prep = k === 3 ? 18: 0;
            t.received = k === 1 ? 300: 0;
        }
        s.battle = b;
        d.close();
        renderBattle();
    };
    const cs = select(specialWeapons, '크뤼소뤼르 악보', chrysoScores.map((x, i) => [i, x.name]));
    el('small', '조율 개편: 가상 적 공격 1초 간격 · 실제 전투에서는 적 공격으로 수행', specialWeapons);
    const cb = el('button', '크뤼소뤼르 · 지정 악보 허수아비', specialWeapons);
    cb.onclick = () => {
        if (s.battle || !weaponIds().includes('chrysolyre')) {
            msg.textContent = '전투 종료 후 크뤼소뤼르를 장착하세요.';
            return;
        }
        const b = unseededPreview(() => newBattle({battle: 'oracleDummy'}));
        b.training = true;
        chrysoState(b).score = Number(cs.value);
        s.battle = b;
        d.close();
        renderBattle();
    };
    const enemy = searchable(combat, '적', Object.entries(enemies).map(([k, v]) => [k, v.name + ' · ' + k]));
    action(
        combat,
        '테스트 전투 시작',
        () => {
            ready();
            if (!enemies[enemy.value]) throw Error('적을 선택하세요.');
            s.story = [];
            s.life.cost = 0;
            s.battle = newBattle({battle: enemy.value, result: '테스트 전투 종료.'});
            s.phase = 'battle';
        },
        {close: true}
    );
    action(combat, '현재 전투 승리 처리',() => {
        if (!s.battle) throw Error('진행 중인 전투가 없습니다.');
        resolveBattle(s.battle, 'win');
    }, {battle: true, close: true});
    action(combat, '현재 전투 패배 처리',() => {
        if (!s.battle) throw Error('진행 중인 전투가 없습니다.');
        resolveBattle(s.battle, 'lose');
    }, {battle: true, close: true});
    const th = section('엄지 · 언더보스', '손가락', '엄지', '신의 특별명령 승계 카포');
    function thumbDebugReady() {
        ready();
        if (!safe()) throw Error('현재 사건을 먼저 마치세요.');
        if (!thumbActive() || s.life.social.rank !== 1) throw Error('소속 탭에서 엄지 카포로 설정하세요.');
        s.zones.area = 'backstreet';
        s.zones.pending = null;
    }
    const special = select(th, '특별 명령', thumbSpecial.map(t => [t.id, t.title]));
    const trust = num(th, '신의 개수', 0, 0, 3);
    trust.value = thumbActive() ? thumbState().trust: 0;
    action(
        th,
        '신의 설정',
        () => {
            thumbDebugReady();
            const t = thumbState();
            if (t.pending) throw Error('진행 중인 명령을 먼저 마치세요.');
            t.trust = val(trust);
            t.completed = thumbSpecial.slice(0, t.trust).map(x => x.id);
            s.life.social.merit = Math.max(30, s.life.social.merit);
        }
    );
    action(
        th,
        '특별 명령 수령',
        () => {
            thumbDebugReady();
            const t = thumbState();
            if (t.pending || t.trust >= 3 || t.completed.includes(special.value)) throw Error('이미 수행한 명령이거나 새 명령을 받을 수 없습니다.');
            s.life.social.merit = Math.max(30, s.life.social.merit);
            start('order_' + special.value);
        },
        {close: true}
    );
    action(
        th,
        '현재 명령 진행',
        () => {
            thumbDebugReady();
            const t = thumbState();
            if (!t.pending) throw Error('먼저 명령을 수령하세요.');
            t.pending.due = s.day;
            thumbAdvance();
        },
        {close: true}
    );
    action(
        th,
        '특별 명령 성공 보고 테스트',
        () => {
            thumbDebugReady();
            const t = thumbState();
            if (!t.pending || !thumbSpecial.some(x => x.id === t.pending.id)) throw Error('특별 명령을 먼저 수령하세요.');
            t.pending.stage = 'report';
            t.pending.success = true;
            t.pending.due = s.day;
            thumbAdvance();
        },
        {close: true}
    );
    action(
        th,
        '후계 인카운트 준비 및 실행',
        () => {
            thumbDebugReady();
            const t = thumbState();
            if (t.pending) throw Error('진행 중인 명령을 먼저 마치세요.');
            s.life.social.merit = Math.max(30, s.life.social.merit);
            t.trust = 3;
            t.completed = thumbSpecial.slice(0, 3).map(x => x.id);
            start('thumb_succession');
        },
        {close: true}
    );
    const ix = section('검지 · 대행자', '손가락', '검지', '지령 수행자 신탁대행자');
    function indexDebugReady() {
        ready();
        if (!safe() || !isIndex()) throw Error('검지 소속으로 사건을 먼저 종료하세요.');
    }
    const successes = num(ix, '지령 성공 횟수', 60, 0, 160);
    action(
        ix,
        '지령 성장 설정',
        () => {
            indexDebugReady();
            const d = directiveState();
            d.history = d.history.filter(x => !x.ok);
            for (let i = 0; i < val(successes); i++) d.history.push({id: 'bridge', ok: true, quarter: s.life.quarter});
        }
    );
    const it = select(ix, '지령', directives.filter(t => t.id !== indexPromotionId).map(t => [t.id, t.text]));
    action(
        ix,
        '선택 지령 수령',
        () => {
            indexDebugReady();
            const t = directives.find(t => t.id === it.value);
            if ((t.rank || 0) > s.life.social.rank || directiveState().pending.length >= 2 || directiveState().pending.some(p => p.id === t.id)) throw Error('현재 수령할 수 없는 지령입니다.');
            start('directive_receive_' + t.id);
        },
        {close: true}
    );
    action(
        ix,
        '대행자 지령 발생',
        () => {
            indexDebugReady();
            if (s.life.social.rank !== 0 || directiveState().pending.length) throw Error('수행자이며 대기 지령이 없어야 합니다.');
            s.life.social.merit = Math.max(indexPromotionMerit, s.life.social.merit);
            start('directive_receive_' + indexPromotionId);
        },
        {close: true}
    );
    action(
        ix,
        '현재 지령 진행',
        () => {
            indexDebugReady();
            const p = directiveState().pending[0];
            if (!p) throw Error('받은 지령이 없습니다.');
            p.day = s.day;
            p.quarter = s.life.quarter;
            const t = directives.find(t => t.id === p.id);
            if (t.area) s.zones.area = t.area;
            directiveAdvance();
        },
        {close: true}
    );
    const terminal = select(ix, '신탁단말기', oracleIds.map(id => [id, gear[id].name]));
    action(
        ix,
        '신탁단말기 획득 인카운트',
        () => {
            indexDebugReady();
            s.life.social.rank = 1;
            oracleState().terminal = null;
            const d = directiveState();
            while (directiveSuccesses() <= 50) d.history.push({id: 'bridge', ok: true, quarter: s.life.quarter});
            start('oracle_offer_' + terminal.value);
        },
        {close: true}
    );
    action(
        ix,
        '카두세우스 2초 가변 간격 연격 테스트 준비',
        () => {
            indexDebugReady();
            if (s.life.social.rank !== 2 || oracleState().terminal !== 'caduceus') throw Error('카두세우스를 먼저 획득하세요.');
            syncOracle();
            if (!equipAt('caduceus', ['right', 'left'])) throw Error('장착 실패');
            s.battle = newBattle({battle: 'oracleDummy', result: '테스트 종료'});
            s.phase = 'battle';
            s.battle.caduceus = {next: 8, used: [0, 1, 2, 3, 4, 5, 6, 7], bursts: 0};
        },
        {close: true}
    );
    const rg = section('약지 · 갤러리', '손가락', '약지 · 갤러리', '전시 작품 제작');
    const gr = select(rg, '미리보기 직위', [[0, '스튜던트'], [1, '도슨트'], [2, '마에스트로']]);
    const gs = select(rg, '미리보기 유파', Object.entries(ringSchools).map(([id, v]) => [id, v.name]));
    const gb = el('button', '갤러리 미리보기 (저장 변경 없음)', rg);
    gb.onclick = () => previewRingGallery(Number(gr.value), gs.value);
    const gp = el('button', '작품 제작 미리보기 (저장 변경 없음)', rg);
    gp.onclick = () => previewRingProduction(gs.value);
    const ra = section('약지 · 예술품 생성', '손가락', '약지 · 작품 지급', '예술품 생성 등급');
    el('p', '실제 갤러리에 지급됩니다. 승진 실적 및 예술성에 반영됩니다.', ra);
    const ras = select(ra, '유파', Object.entries(ringSchools).map(([id, v]) => [id, v.name]));
    ras.value = ringState().school || 'point';
    const ran = el('input', null, ra);
    ran.placeholder = '작품명 (비우면 테스트 작품)';
    ran.maxLength = 40;
    const rac = num(ra, '완성도', 90, 0, 100), rao = num(ra, '독창성', 90, 0, 100), rae = num(ra, '표현력', 90, 0, 100), rar = num(ra, '위험 선택 성공 횟수', 3, 0, 4), raq = num(ra, '지급 수량', 1, 1, 30);
    const rap = select(ra, '등급 프리셋', [['fail', '실패'], ['normal', '범작'], ['good', '수작'], ['master', '명작']]);
    rap.value = 'master';
    const preset = el('button', '프리셋 점수 적용', ra);
    preset.onclick = () => {
        const[n, r] = ({fail: [10, 0], normal: [45, 0], good: [70, 1], master: [90, 3]})[rap.value];
        rac.value = rao.value = rae.value = n;
        rar.value = r;
        drawGrade();
    };
    const rag = el('p', '', ra);
    function drawGrade() {
        try {
            rag.textContent = '예상 등급 · ' + ringGrade([val(rac), val(rao), val(rae)], ras.value, val(rar));
        } catch (e) {
            rag.textContent = e.message;
        }
    }
    for (const x of [rac, rao, rae, rar, ras]) x.addEventListener('input', drawGrade);
    drawGrade();
    const raeMode = select(ra, '전시 방식', [['store', '보관함에 지급'], ['add', '빈 전시 공간에 자동 전시'], ['replace', '기존 전시를 교체 (작품은 보관)']]);
    action(
        ra,
        '예술품 지급',
        () => {
            ready();
            if (!safe() || s.life.social.member !== 'ring') throw Error('약지 소속으로 현재 사건을 먼저 마치세요.');
            const scores = [val(rac), val(rao), val(rae)], success = val(rar), count = val(raq), school = ras.value, grade = ringGrade(scores, school, success), rd = ringState(), name = ran.value.trim() || '테스트 작품', gain = ({'실패': 0, '범작': 1, '수작': 3, '명작': 6})[grade];
            if (raeMode.value === 'replace') rd.display = [];
            for (let i = 0; i < count; i++) {
                const index = rd.works.length;
                rd.works.push({
                    name: count === 1 ? name: name + ' ' + (i + 1),
                    school,
                    grade,
                    date: lifeDate(),
                    scores: [...scores],
                    success,
                    debug: true
                });
                rd.art += gain;
                if (raeMode.value !== 'store') ringExhibit(rd, index, s.life.social.rank);
            }
        }
    );
    const rl = section('약지 · 인생작 테스트', '손가락', '약지 · 인생작', '명작 인생작 마에스트로');
    const rs = select(rl, '유파', Object.entries(ringSchools).map(([id, v]) => [id, v.name]));
    const rb = el('button', '인생작 테스트실 열기 (저장 변경 없음)', rl);
    rb.onclick = () => previewRingLife(rs.value);
    const mb = el('button', '마에스트로 최종 심사 테스트', rl);
    mb.onclick = () => previewRingMaster(rs.value);
    const mid = section('중지 · 의리 순례', '손가락', '중지', '큰형님 큰누님 의리사슬');
    const reactive = el('button', '의리사슬 · 반격 허수아비', mid);
    reactive.onclick = () => {
        if (s.battle || !chainGuard()) {
            msg.textContent = '전투 종료 후 특수 슬롯에 의리사슬을 장착하세요.';
            return;
        }
        enemies.chainDummy = {
            name: '반격 테스트 표적',
            hp: 100000,
            atk: Math.round(([300, 450, 750, 2000][s.life.social.rank] || 300) / 15)
        };
        enemyRates.chainDummy = 1;
        const b = unseededPreview(() => newBattle({battle: 'chainDummy'}));
        b.training = true;
        b.reactiveTraining = true;
        b.damageTotal = 0;
        b.damageWindow = [];
        s.battle = b;
        d.close();
        renderBattle();
    };
    const grudge = num(mid, '누적 앙갚음 수치', revengeState().points, 0, 1000000);
    action(mid, '앙갚음 수치 설정',() => {
        ready();
        if (!revengeMember()) throw Error('중지 소속에서 설정하세요.');
        revengeState().points = val(grudge);
        syncTattoo();
    });
    action(
        mid,
        '순례 진행 상태 진단',
        () => {
            const p = pilgrimageState(), id = 'pilgrimage_' + p.active + '_' + p.stage;
            console.log({
                eligible: pilgrimageEligible(),
                day: s.day,
                pilgrimage: p,
                eventId: id,
                eventRegistered: !!event(id),
                advanceSource: advance.toString()
            });
        }
    );
    function pilgrimageDebugReady() {
        ready();
        if (!safe() || !pilgrimageEligible()) throw Error('작은형님/누님 상태에서 사건을 먼저 마치세요.');
        s.zones.area = 'backstreet';
        s.zones.pending = null;
    }
    action(
        mid,
        '의리 순례 수령 인카운트',
        () => {
            pilgrimageDebugReady();
            if (pilgrimageState().accepted || revengeState().active) throw Error('진행 중인 과업을 확인하세요.');
            s.life.social.merit = Math.max(s.life.social.merit, pilgrimageMerit);
            start('pilgrimage_offer');
        },
        {close: true}
    );
    const pt = select(mid, '순례 과업', pilgrimageTasks.map((t, i) => [i, t.name]));
    action(
        mid,
        '선택 과업 보스 전투 테스트',
        () => {
            ready();
            if (s.battle) throw Error('전투를 먼저 종료하세요.');
            s.battle = newBattle({battle: 'pilgrimage_enemy_' + pt.value, result: '테스트 종료'});
            s.phase = 'battle';
        },
        {close: true}
    );
    action(
        mid,
        '선택 과업 추적 시작',
        () => {
            pilgrimageDebugReady();
            const p = pilgrimageState();
            if (p.accepted && !p.done.length && p.active === null && !p.offered.includes(Number(pt.value))) p.offered[0] = Number(pt.value);
            if (!pilgrimageSelect(Number(pt.value))) throw Error('순례를 수령하고 다른 추적을 종료하세요.');
            pilgrimageState().due = s.day;
            pilgrimageAdvance();
        },
        {close: true}
    );
    action(
        mid,
        '현재 과업 다음 단계',
        () => {
            pilgrimageDebugReady();
            if (pilgrimageState().active === null) throw Error('과업을 먼저 선택하세요.');
            pilgrimageState().due = s.day;
            pilgrimageAdvance();
        },
        {close: true}
    );
    action(
        mid,
        '순례 완료 및 승진 테스트',
        () => {
            pilgrimageDebugReady();
            const p = pilgrimageState();
            if (!p.accepted) throw Error('순례를 먼저 수령하세요.');
            p.done = [p.offered[0]];
            p.active = null;
            start('pilgrimage_finish');
        },
        {close: true}
    );
    const achievementsPreview=section('업적 미리보기','미리보기','업적 도감','삶 전투 해결사 손가락 난이도 달성');
    const achievementsButton=el('button','업적 도감 열기',achievementsPreview);
    achievementsButton.type='button';
    achievementsButton.onclick=()=>{d.close();showAchievements();};
    const scenes = section('연출 미리보기', '미리보기', '승진 연출', '애니메이션 로고 1과');
    const sprites = section('SVG 미리보기', '미리보기', '캐릭터·무기 SVG', '적 아군 직위 무기 스프라이트');
    const fxScenes = section('전투 효과 미리보기', '미리보기', '전투 효과', '스킬 참격 관통 타격 이펙트');
    const gallery = el('button', '적 SVG 전체 미리보기', sprites);
    gallery.type = 'button';
    gallery.onclick = previewEnemySprites;
    const playerGallery = el('button', '아군 직위별 SVG 미리보기', sprites);
    playerGallery.type = 'button';
    playerGallery.onclick = previewPlayerSprites;
    const weaponGallery = el("button", "아군 무기 SVG 미리보기", sprites);
    weaponGallery.type = "button";
    weaponGallery.onclick = previewPlayerWeapons;
    const poseGallery = el('button', '무기 전용 잡기 자세 미리보기', sprites);
    poseGallery.type = 'button';
    poseGallery.onclick = () => previewPlayerWeapons('right',true);
    el('small', '실제 승진이나 저장 데이터 변경 없이 재생합니다.', scenes);
    const preview = el('button', '엄지 · 언더보스 승계 연출', scenes);
    preview.type = 'button';
    preview.onclick = () => {
        try {
            thumbSuccessionScene();
        } catch (e) {
            msg.textContent = e.message;
        }
    };
    const enemyFxPreview = el('button', '적 고유 스킬 연출 미리보기', fxScenes);
    enemyFxPreview.type = 'button';
    enemyFxPreview.onclick = previewEnemyEffects;
    const weaponFxPreview = el('button', '장비 고유 스킬 연출 미리보기', fxScenes);
    weaponFxPreview.type = 'button';
    weaponFxPreview.onclick = previewWeaponEffects;
    const impactPreview = el('button', '전투 · 참격·관통·타격 비교', fxScenes);
    impactPreview.type = 'button';
    impactPreview.onclick = () => previewBattleImpact();
    const zwScene = el('button', '츠바이 협회 · 1과 진입 연출', scenes);
    zwScene.type = 'button';
    zwScene.onclick = () => zweiAscensionScene();
    const shScene = el('button', '시 협회 · 1과 진입 연출', scenes);
    shScene.type = 'button';
    shScene.onclick = () => shiAscensionScene();
    const cqScene = el('button', '섕크 협회 · 1과 진입 연출', scenes);
    cqScene.type = 'button';
    cqScene.onclick = () => cinqAscensionScene();
    const liScene = el('button', '리우 협회 · 1과 진입 연출', scenes);
    liScene.type = 'button';
    liScene.onclick = () => liuAscensionScene();
    const mp = el('button', '중지 · 큰형님/큰누님 승진 연출', scenes);
    mp.type = 'button';
    mp.onclick = () => middleAscensionScene();
    const rp = el('button', '약지 · 마에스트로 승진 연출', scenes);
    rp.type = 'button';
    rp.onclick = ringMaestroScene;
    const ip = el('button', '검지 · 대행자 연출', scenes);
    ip.type = 'button';
    ip.onclick = () => indexProxyScene();
    for (const id of oracleIds) {
        const ob = el('button', '신탁대행자 · ' + gear[id].name + ' 연출', scenes);
        ob.type = 'button';
        ob.onclick = () => oracleAscensionScene(id);
    }
    function updateSummary() {
        const affiliation = s.life.social.member ? affiliations[s.life.social.member]?.name || '무소속' : '무소속';
        summary.textContent = lifeDate() + ' · ' + s.life.name + ' · ' + affiliation + (associationActive() ? ' / ' + associationRole() : '') + ' · ' + s.grade + '급 · ' + s.money.toLocaleString() + '안';
    }
    // 카테고리는 표기 순서만 정한다. 등록된 모든 section은 자동으로 접근 가능.
    const priority = ['기본','장비·전투','인카운트','해결사','협회','손가락','미리보기'];
    const panelOrder = {
        '기본':['캐릭터','소속·등급','시간·분기','백업·복원'],
        '장비·전투':['아이템 지급','전투·DPS','키워드','스킬 설계','신탁단말기'],
        '손가락':['엄지','검지','중지','약지 · 갤러리','약지 · 작품 지급','약지 · 인생작','소지'],
        '미리보기':['캐릭터·무기 SVG','승진 연출','전투 효과','장비·공방','이야기·화면']
    };
    const sortRank=x=>{const i=(panelOrder[x.category]||[]).indexOf(x.short);return i<0?99:i;};
    sections.sort((a,b)=>priority.indexOf(a.category)-priority.indexOf(b.category)||sortRank(a)-sortRank(b));
    const categories = [...new Set([...priority, ...sections.map(x=>x.category)])].filter(g=>sections.some(x=>x.category===g));
    // 같은 분류 내에서도 한 패널만 표시한다. 폼 입력과 실험 상태는 유지된다.
    let chosen = sections.find(x=>x.name===debugLastPanel) || sections.find(x=>x.name==='캐릭터') || sections[0];
    let active = chosen.category;
    const lastByCategory = new Map([[active,chosen.name]]);
    const tabs = new Map();
    function panelText(x) {
        // 대량의 select option 대신 조작 이름과 설명을 검색한다.
        const labels = Array.from(x.p.querySelectorAll('button,label,input,textarea,small,p'));
        return [x.name,x.category,x.short,x.aliases,...labels.map(n=>{
            if(n.tagName.toLowerCase()==='label') return Array.from(n.childNodes).filter(c=>c.nodeType===3).map(c=>c.textContent).join(' ');
            if(n.tagName.toLowerCase()==='input'||n.tagName.toLowerCase()==='textarea') return n.placeholder || '';
            return n.textContent;
        })].join(' ').toLowerCase();
    }
    const searchIndex = new Map(sections.map(x=>[x,panelText(x)]));
    function activate(x, clear = false) {
        chosen=x; active=x.category; debugLastPanel=x.name;
        lastByCategory.set(active,x.name);
        if (clear) finder.value='';
        show();
        content.scrollTop=0;
    }
    for (const category of categories) {
        const b = el('button',category,nav);
        b.type='button';
        b.onclick=()=>activate(sections.find(x=>x.category===category&&x.name===lastByCategory.get(category)) || sections.find(x=>x.category===category), true);
        tabs.set(category,b);
    }
    function show() {
        const q = finder.value.trim().toLowerCase();
        const tokens = q.split(/\s+/).filter(Boolean);
        const matches = q ? sections.filter(x=>tokens.every(t=>searchIndex.get(x).includes(t))) : sections.filter(x=>x.category===active);
        const shown = matches.includes(chosen) ? chosen : matches[0];
        subnav.replaceChildren();
        if(q) el('small', '검색 결과 '+matches.length+'개', subnav, 'debug-result-count');
        for(const x of matches) {
            const b=el('button',q ? x.category+' / '+x.short : x.short,subnav);
            b.type='button';
            b.setAttribute('aria-pressed',String(x===shown));
            b.onclick=()=>activate(x);
        }
        if(!matches.length) el('p','일치하는 기능이 없습니다. 다른 검색어를 입력하세요.',subnav,'muted');
        for(const x of sections) x.p.hidden=x!==shown;
        tabs.forEach((b,g)=>b.setAttribute('aria-pressed',String(!q&&g===active)));
    }
    finder.oninput=()=>{show(); content.scrollTop=0;};
    resetSearch.onclick=()=>{finder.value=''; show(); content.scrollTop=0;};
    show();
    updateSummary();
    d.addEventListener('close',()=>d.remove());
    d.showModal();
}
