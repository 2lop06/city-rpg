// ============================================================
// title-menu.js — 메인 화면 메뉴, 초보자 팁, 브라우저 업적 및 저장 백업.
// 튜토리얼은 이후 별도 제작할 수 있도록 빈 진입점만 제공한다.
// ============================================================

const newcomerTips = [
    ['체력과 정신력', '초록 하트 10칸은 일상 체력, 파란 뇌 아이콘 10칸은 일상 정신력입니다. 칸이 줄면 전투 시작 상태도 불리해집니다. 회복제와 안정제는 각각 3칸을 회복합니다.'],
    ['시간과 활동량', '활동량 50이 차면 다음 분기가 됩니다. 위험한 사건만 반복하기보다는 휴식과 성장, 자금 확보에도 신경 쓰세요.'],
    ['선택에는 결과가 있습니다', '성공률이 표시되는 선택은 실패할 수 있습니다. 관련 능력치와 위험도를 보고 행동하세요. 반드시 싸워야 하는 것은 아닙니다.'],
    ['장비와 소지품', '아이템을 사는 것만으로 착용되지는 않습니다. 소지품의 장비를 장착하고, 무기의 사용 조건과 키워드, 방어구를 확인하세요.'],
    ['자동 전투', '기본 공격은 공격 준비 게이지에 따라 자동으로 실행됩니다. 일부 고유 스킬은 수동으로 사용해야 하며, 조건과 쿨다운이 있습니다.'],
    ['의뢰와 소속', '해결사는 의뢰를 수행하고, 조직원은 자신이 속한 조직의 일을 하며 살아갑니다. 자신의 역할을 다한다면 더 높은 자리까지 올라갈 수 있을 것입니다.'],
    ['유적은 마지막 선택지', '유적에 들어가면 일반 사건 대신 전용 사건이 발생하며 돌아오는 과정도 필요합니다. 유적에서의 전투 패배는 죽음으로 이어집니다.'],
    ['저장과 시드', '진행 상황은 이 브라우저에 저장됩니다. 기기를 바꾸기 전 설정에서 저장 파일을 백업하세요. 같은 시드라도 선택을 다르게 하면 이후 결과가 달라집니다.']
];

// 업적 정의와 전투 기록은 achievements.js에서 관리한다.
const achievementStorageKey = 'city-rpg-achievements-v1';
let achievementRecords = Object.create(null);

function mergeAchievementRecords(records) {
    if (!records || typeof records!=='object') return;
    for (const a of achievementCatalog) {
        const r = records[a.id];
        if (!achievementRecords[a.id] && r && typeof r.name==='string' && typeof r.date==='string') {
            achievementRecords[a.id] = {name:r.name.slice(0,30),date:r.date.slice(0,60)};
        }
    }
}
try {mergeAchievementRecords(JSON.parse(localStorage.getItem(achievementStorageKey)));} catch(e) {}

function persistAchievements() {
    try {localStorage.setItem(achievementStorageKey,JSON.stringify(achievementRecords));}catch(e){}
}

function achievementTotal() {
    return achievementCatalog.filter(a=>!!achievementRecords[a.id]).length;
}

function updateAchievements() {
    if (s.phase==='create'||s.battle?.training||!s.life?.name) return;
    let changed=false;
    for (const a of achievementCatalog) {
        if (!achievementRecords[a.id] && a.test(s)) {
            achievementRecords[a.id]={name:s.life.name,date:lifeDate()};
            changed=true;
        }
    }
    if (changed) persistAchievements();
}

function refreshTitleAchievements() {
    const node=document.getElementById('title-achievement-summary');
    if(node) node.textContent=achievementTotal()+' / '+achievementCatalog.length+' 달성';
}

function titleDialog(title) {
    const previous=document.getElementById('title-menu-dialog');
    if(previous?.open) previous.close();
    previous?.remove();
    const d=el('dialog',null,document.body,'title-menu-dialog');
    d.id='title-menu-dialog';
    d.setAttribute('aria-labelledby','title-menu-heading');
    const head=el('div',null,d,'title-dialog-head');
    const h=el('h2',title,head);h.id='title-menu-heading';
    const close=el('button','닫기',head,'title-dialog-close');
    close.type='button';close.onclick=()=>d.close();
    const body=el('div',null,d,'title-dialog-body');
    d.addEventListener('close',()=>{d.remove();refreshTitleAchievements();},{once:true});
    return {d,body};
}

function showAchievements() {
    updateAchievements();
    const {d,body}=titleDialog('업적');
    d.classList.add('achievement-dialog');
    const n=achievementTotal();
    const overview=el('div',null,body,'achievement-overview');
    el('strong',n+' / '+achievementCatalog.length+' 달성',overview);
    const progress=el('progress',null,overview);
    progress.max=achievementCatalog.length;progress.value=n;progress.setAttribute('aria-label','전체 업적 달성률');
    el('p','달성 기록은 새 게임을 시작해도 유지됩니다. 미달성 업적의 수치는 현재 캐릭터 기준입니다.',body,'muted');

    let category='all', rarity='all', status='all';
    const categoryTabs=el('div',null,body,'achievement-category-tabs');
    categoryTabs.setAttribute('role','group');categoryTabs.setAttribute('aria-label','업적 종류');
    const tabs=[];
    for(const [id,label] of [['all','전체'],...achievementCategories]){
        const entries=achievementCatalog.filter(a=>id==='all'||a.category===id);
        const b=el('button',null,categoryTabs);
        b.type='button';el('strong',label,b);
        el('small',entries.filter(a=>achievementRecords[a.id]).length+' / '+entries.length,b);
        tabs.push([id,b]);b.onclick=()=>{category=id;draw();};
    }
    const filters=el('div',null,body,'achievement-filters');
    function selectFilter(label,values,change){
        const wrap=el('label',null,filters);el('span',label,wrap);
        const select=el('select',null,wrap);
        for(const [id,name] of values){const option=el('option',name,select);option.value=id;}
        select.value='all';select.onchange=()=>{change(select.value);draw();};
        return select;
    }
    selectFilter('난이도',[['all','전체 난이도'],...achievementRarities],v=>rarity=v);
    selectFilter('달성 여부',[['all','전체'],['done','달성'],['locked','미달성']],v=>status=v);
    const summary=el('p','',body,'achievement-filter-summary');
    const list=el('div',null,body,'achievement-groups');
    function draw(){
        tabs.forEach(([id,b])=>b.setAttribute('aria-pressed',String(id===category)));
        list.replaceChildren();
        const relevant=achievementCatalog.filter(a=>(category==='all'||a.category===category)&&(rarity==='all'||a.rarity===rarity));
        const found=relevant.filter(a=>status==='all'||(status==='done')===!!achievementRecords[a.id]);
        summary.textContent=relevant.filter(a=>achievementRecords[a.id]).length+' / '+relevant.length+' 달성 · '+found.length+'개 표시';
        for(const [cat,catName] of achievementCategories){
            const group=found.filter(a=>a.category===cat);
            if(!group.length)continue;
            const section=el('section',null,list,'achievement-group');
            el('h3',catName,section);
            for(const [tier,tierName] of achievementRarities){
                const entries=group.filter(a=>a.rarity===tier);
                if(!entries.length)continue;
                const rarityGroup=el('div',null,section,'achievement-tier');
                rarityGroup.dataset.rarity=tier;
                el('h4',tierName,rarityGroup);
                const grid=el('div',null,rarityGroup,'achievement-grid');
                for(const a of entries){
                    const record=achievementRecords[a.id];
                    const card=el('article',null,grid,'achievement-card'+(record?' is-earned':''));
                    card.dataset.rarity=tier;
                    el('span',record?'✓':'○',card,'achievement-mark');
                    const content=el('div',null,card);
                    el('strong',a.name,content);el('p',a.desc,content);
                    if(!record && a.measure && s.life?.name && s.phase!=='create'){
                        const current=Math.max(0,Math.min(a.target,Number(a.measure(s))||0));
                        el('small',current.toLocaleString()+' / '+a.target.toLocaleString(),content,'achievement-progress-text');
                        const bar=el('progress',null,content,'achievement-card-progress');
                        bar.max=a.target;bar.value=current;bar.setAttribute('aria-label',a.name+' 현재 진행도');
                    }
                    el('small',record?record.name+' · '+record.date:'미달성',content,'achievement-record');
                }
            }
        }
        if(!found.length)el('p','표시할 업적이 없습니다.',list,'muted');
    }
    draw();d.showModal();
}

function renderTipCards(parent, tips) {
    for(const [name,description] of tips){
        const c=el('article',null,parent,'title-tip');
        el('strong',name,c);el('p',description,c);
    }
}

function showAllTips() {
    const {d,body}=titleDialog('도시에서 살아남기');
    renderTipCards(body,newcomerTips);d.showModal();
}

function showTutorial() {
    const {d,body}=titleDialog('튜토리얼');
    // 추후 이곳에 실제 튜토리얼 콘텐츠를 연결한다.
    el('p','튜토리얼은 준비 중입니다.',body,'muted');
    const b=el('button','초보자 팁 보기',body);b.onclick=()=>{d.close();showAllTips();};
    d.showModal();
}

function renderDisplaySettings(parent) {
    const panel=el('div',null,parent,'title-settings-display');
    function draw(){
        panel.replaceChildren();
        const groups=[
            ['화면 모드','theme',[['dark','블랙'],['light','화이트']]],
            ['글자 크기','size',[[14,'작게'],[16,'기본'],[18,'크게'],[20,'매우 크게']]],
            ['이야기 출력 속도','typing',[[45,'느리게'],[25,'기본'],[12,'빠르게'],[0,'즉시']]]
        ];
        for(const [name,prop,options] of groups){
            el('h3',name,panel);
            const row=el('div',null,panel,'settings-options');
            for(const [value,label] of options){
                const b=el('button',label,row);
                b.setAttribute('aria-pressed',String(displayPrefs[prop]===value));
                b.onclick=()=>{displayPrefs[prop]=value;applyDisplay();draw();};
            }
        }
        el('p','미리보기 — 도시에서 당신만의 삶을 살아간다.',panel,'muted');
    }
    draw();
}

function renderSeedInfo(parent) {
    if(s.phase==='create')return;
    const rng=ensureGameRng();
    const box=el('div',null,parent,'title-seed-info');
    el('span','현재 게임 시드',box);
    const row=el('div',null,box,'title-seed-row');
    const input=el('input',null,row);
    input.value=rng.seed;input.readOnly=true;input.setAttribute('aria-label','현재 게임 시드');
    const copy=el('button','복사',row);
    copy.onclick=async()=>{
        try{
            if(typeof navigator==='undefined'||!navigator.clipboard?.writeText)throw Error('clipboard');
            await navigator.clipboard.writeText(rng.seed);copy.textContent='복사됨';
        }catch(e){input.focus?.();input.select?.();copy.textContent='직접 복사';}
    };
    if(rng.legacy)el('small','기존 저장에 새로 부여된 시드입니다. 이전 진행까지 재현하지는 않습니다.',box,'muted');
}

// JSON 백업은 현재 캐릭터, 시드와 난수 진행 상태, 업적을 담는다.
const titleSaveFormat = 'CITY-RPG-SAVE';
function createTitleBackup() {
    if(s.phase==='create'||s.battle?.training)throw Error('저장할 진행이 없습니다.');
    ensureGameRng();updateAchievements();
    return {format:titleSaveFormat,version:1,gameVersion:'1.47.45',game:JSON.parse(JSON.stringify(s)),achievements:JSON.parse(JSON.stringify(achievementRecords))};
}

function exportTitleSave() {
    const data=createTitleBackup();
    const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');
    a.href=url;a.download='CITY-RPG-save-'+new Date().toISOString().slice(0,10)+'.json';
    document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
}

function parseTitleBackup(raw) {
    const doc=JSON.parse(raw);
    if(doc?.format!==titleSaveFormat||doc.version!==1)throw Error('CITY-RPG 저장 파일 형식이 아닙니다.');
    const x=doc.game, obj=v=>v&&typeof v==='object'&&!Array.isArray(v);
    if(!obj(x)||!obj(x.stats)||!obj(x.growth)||!obj(x.items)||!obj(x.flags)||!obj(x.life)||
        !['event','result','idle','crisis','ending','battle'].includes(x.phase)||
        !Array.isArray(x.story)||!Array.isArray(x.log)||!Array.isArray(x.unlocked)||
        !Array.isArray(x.life.reportQueue)||!Array.isArray(x.life.pending)||!obj(x.life.seen)||
        !Number.isFinite(x.hp)||!Number.isFinite(x.sp)||!Number.isFinite(x.money)||
        !Number.isInteger(x.day)||x.day<1||!Number.isInteger(x.life.quarter)||x.life.quarter<0||
        !Number.isFinite(x.life.activity)||!Number.isInteger(x.grade)||x.grade<1||x.grade>9||
        typeof x.life.name!=='string'||!x.life.name||!validGameRng(x.rng)||
        (x.phase==='battle'&&!x.battle)||x.battle?.training||
        (x.battle&&(!obj(x.battle)||!obj(x.battle.choice)||!obj(x.battle.p)||!obj(x.battle.q)||!enemies[x.battle.id])))
        throw Error('저장 데이터가 손상되었거나 지원하지 않는 버전입니다.');
    return doc;
}

async function importTitleSave(file, status, d) {
    if(!file)return;
    try{
        if(file.size>30*1024*1024)throw Error('저장 파일이 너무 큽니다.');
        const backup=parseTitleBackup(await file.text());
        if(!d.open)return;
        if(s.phase!=='create'&&!confirm('현재 게임 진행을 가져온 저장 데이터로 교체할까요? 기존 저장을 먼저 백업하는 것을 권장합니다.')){status.textContent='불러오기를 취소했습니다.';return;}
        const old=s, pending=titleNewGamePending;
        // 불러오는 동안 정규화/화면 확인에 실패하면 현재 진행 상태를 되돌린다.
        try {
            titleImporting=true;
            s=backup.game;titleNewGamePending=false;
            // 저장 여부는 정상적으로 정규화한 다음 결정한다.
            render();
            localStorage.setItem(key,JSON.stringify(s));
            titleImporting=false;
        } catch(e) {
            titleImporting=false;s=old;titleNewGamePending=pending;render();throw Error('저장을 적용하지 못했습니다. 기존 진행은 유지됩니다.');
        }
        mergeAchievementRecords(backup.achievements);persistAchievements();
        updateAchievements();refreshTitleAchievements();titleSummary();
        status.textContent='저장을 불러왔습니다. 창을 닫고 이어서 하기를 누르세요.';
    }catch(e){status.textContent=e.message||'저장 파일을 불러올 수 없습니다.';}
}

function renderSaveControls(parent, dialog=null) {
    el('h3','저장 관리',parent);
    const row=el('div',null,parent,'settings-options');
    const status=el('p','',parent,'title-settings-status');status.setAttribute('role','status');
    const exportButton=el('button','저장 파일 내보내기',row);
    exportButton.disabled=s.phase==='create'||!!s.battle?.training;
    exportButton.onclick=()=>{try{exportTitleSave();status.textContent='백업 파일을 다운로드했습니다.';}catch(e){status.textContent=e.message;}};
    if(dialog){
        const input=el('input',null,parent);input.type='file';input.accept='.json,application/json';input.hidden=true;
        const importButton=el('button','저장 파일 불러오기',row);importButton.onclick=()=>input.click();
        input.onchange=async()=>{
            const file=input.files?.[0];input.value='';
            await importTitleSave(file,status,dialog);
            exportButton.disabled=s.phase==='create'||!!s.battle?.training;
            if(dialog.seedPanel){dialog.seedPanel.replaceChildren();renderSeedInfo(dialog.seedPanel);}
        };
    }
    el('p','진행과 설정은 브라우저에 저장됩니다. 기기를 바꾸거나 저장을 지우기 전 백업하세요.',parent,'muted');
}

function showTitleSettings() {
    const {d,body}=titleDialog('설정');
    renderDisplaySettings(body);
    d.seedPanel=el('div',null,body);renderSeedInfo(d.seedPanel);renderSaveControls(body,d);
    d.showModal();
}

function initTitleMenu() {
    document.getElementById('title-settings').onclick=showTitleSettings;
    document.getElementById('title-achievements').onclick=showAchievements;
    document.getElementById('title-tutorial').onclick=showTutorial;
    document.getElementById('title-all-tips').onclick=showAllTips;
    const root=document.getElementById('title-tip-list');
    root.replaceChildren();
    renderTipCards(root,[newcomerTips[0],newcomerTips[5],newcomerTips[3]]);
    refreshTitleAchievements();
}
