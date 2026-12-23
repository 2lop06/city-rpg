// ============================================================
// tutorial.js — 실제 게임 UI 스포트라이트 안내
// 일반 화면은 그대로 두고, 동일한 index.html을 샌드박스 iframe으로 실행한다.
// iframe은 원래 브라우저 저장소에 접근할 수 없으며, 전용 시드/임시 캐릭터를 사용한다.
// ============================================================

const tutorialParams = typeof URLSearchParams === 'function' && window.location
    ? new URLSearchParams(window.location.search) : null;
const tutorialMode = tutorialParams?.get('cityTutorial') === '1';

function tutorialButton(selector, text) {
    return Array.from(document.querySelectorAll(selector)).find(node=>node.textContent.trim().startsWith(text));
}
const tutorialTarget = selector=>()=>document.querySelector(selector);
const tutorialTextTarget = (selector,text)=>()=>tutorialButton(selector,text);

const tutorialSteps = [
    {scene:'title',title:'캐릭터 생성',target:tutorialTarget('#title-background'),
        text:'이름, 성별, 시작 구역, 출신 배경을 선택합니다. 출신 배경에 따라 초기 능력치와 소지금이 달라집니다.'},
    {scene:'title',title:'게임 시드',target:tutorialTarget('#title-seed'),
        text:'같은 시드와 시작 조건, 같은 선택 순서라면 난수 흐름을 재현할 수 있습니다. 비워두면 자동으로 만들어집니다.'},
    {scene:'title',title:'시작하기',target:tutorialTarget('#start-game'),
        text:'새로운 삶을 시작합니다. 기존 진행이 있으면 이어서 하기와 새 게임이 표시됩니다. 새 게임을 확정하면 이전 진행을 덮어씁니다.'},
    {scene:'title',title:'메인 메뉴',target:tutorialTarget('.title-tools'),
        text:'설정에서는 표시 방식과 저장을 관리합니다. 업적은 달성 기록을, 튜토리얼은 지금 보고 있는 안내를 엽니다.'},
    {scene:'story',title:'게임 메뉴',target:tutorialTarget('#nav'),
        text:'이야기, 정보, 소지품, 장비, 지도, 기록을 오가는 메뉴입니다. 각 화면의 버튼을 차례로 살펴보겠습니다.'},
    {scene:'story',title:'활동량',target:tutorialTarget('#status .hud-meter.activity'),
        text:'사건이나 행동으로 활동량이 늘어납니다. 50에 도달하면 다음 분기로 넘어갑니다.'},
    {scene:'story',title:'체력과 정신력',target:()=>Array.from(document.querySelectorAll('#status .daily-coins')),
        text:'초록 하트는 일상 체력, 파란 뇌는 일상 정신력입니다. 각각 10칸으로, 사건과 전투의 결과에 따라 달라집니다.'},
    {scene:'story',title:'선택지',target:tutorialTarget('#screen .choices'),
        text:'선택지를 눌러 이야기를 진행합니다. 능력치 조건이나 성공률이 적혀 있을 수 있습니다. 글자가 출력되는 도중 본문을 누르면 전체 문장이 표시됩니다.'},
    {scene:'result',title:'모험을 계속하기',target:tutorialTextTarget('#screen .choices button','모험을 계속하기'),
        text:'현재 사건을 마쳤다면 이 버튼으로 다음 인카운트나 진행 중인 임무로 나아갑니다.'},
    {scene:'quarter',title:'이번 분기를 넘기기',target:tutorialTarget('#screen .quarter-menu'),
        text:'남은 활동량을 소비해 다음 분기로 넘어갑니다. 평범한 일상을 보내거나, 휴식으로 회복하거나, 일을 해서 돈을 벌 수 있습니다.'},
    {scene:'profile',title:'정보',target:tutorialTextTarget('#nav button','정보'),
        text:'이 메뉴에서 인물 정보, 나이, 현재 위치, 소속, 능력치를 확인할 수 있습니다. 자격을 갖추려면 해결사 자격 취득 버튼을 이용합니다.'},
    {scene:'profile',title:'능력치 성장',target:tutorialTarget('#screen .item-card'),
        text:'연간 성장 포인트를 정신력, 지력, 매력에 나누어 투자할 수 있습니다. 장비 등에 의한 능력치 보정은 아래에서 확인합니다.'},
    {scene:'inventory',title:'소지품',target:tutorialTarget('#screen .inventory-filters'),
        text:'보유한 아이템을 종류별로 확인합니다. 검색과 정렬로 원하는 아이템을 찾을 수 있습니다. 장착 중인 아이템에는 E가 표시됩니다.'},
    {scene:'inventory',title:'아이템 사용',target:tutorialTextTarget('#screen .inv-detail button','사용'),
        text:'아이템을 누르면 상세 정보가 열립니다. 회복제와 안정제는 일상 체력과 정신력을 각각 3칸 회복합니다. 사건을 마친 뒤 사용하세요.'},
    {scene:'equipment',title:'장비 슬롯',target:tutorialTarget('#screen [data-eq-slot="right"]'),
        text:'인체 모형 또는 슬롯을 선택하면 해당 부위에 장착 가능한 장비가 아래에 나옵니다. 양손 무기는 두 손을 함께 차지합니다.'},
    {scene:'equipment',title:'장착과 해제',target:tutorialTextTarget('#screen .inv-detail button','무기 / 특수'),
        fallback:tutorialTarget('#screen .inv-detail .inv-action button'),
        text:'아이템을 선택해 장착 버튼을 누릅니다. 현재 장비는 해제 버튼으로 빼거나 PC에서 드래그해 관리할 수 있습니다. 조건에 맞아야 장착됩니다.'},
    {scene:'map',title:'지도',target:tutorialTextTarget('#nav button','지도'),
        text:'지도에서 현재 구역을 확인합니다. 도시 지도에서 금색으로 표시된 곳이 현재 구역입니다. 다른 구역으로 이동하는 기능은 아직 제공되지 않습니다.'},
    {scene:'map',title:'둥지와 뒷골목',target:tutorialTarget('#screen .zone-illustration'),
        text:'하단의 건물 그림을 눌러 같은 구역 안에서 이동할 수 있습니다. 이동을 결정한 뒤 이야기 화면에서 진행하고, 현재 위치를 다시 선택하면 이동을 취소할 수 있습니다.'},
    {scene:'record',title:'기록',target:tutorialTextTarget('#nav button','기록'),
        text:'특정 장기 의뢰의 단서와 진행 상황을 확인합니다. 관련 의뢰가 없다면 비어 있을 수 있습니다. 삶의 주요 사건은 상태창 아래 일지에 남습니다.'},
    {scene:'career',title:'진로 및 소속 알아보기',target:tutorialTextTarget('#status button','진로 및 소속 알아보기'),
        text:'무소속일 때 가입하거나 진로를 선택하는 인카운트를 시작합니다. 소속마다 직위와 공적, 전용 활동이 달라집니다.'},
    {scene:'fixer',title:'직업별 업무',target:()=>tutorialButton('#status button','의뢰 게시판')?.parentElement,
        text:'이곳에서 자신의 직업과 소속에 따른 업무를 확인하고 진행할 수 있습니다. 해결사의 의뢰, 검지의 지령, 중지의 앙갚음처럼 소속마다 고유한 업무가 있으며 표시되는 내용과 버튼도 달라집니다.'},
    {scene:'shop',title:'공방 살펴보기',target:tutorialTextTarget('#screen .choices button','무기 공방 살펴보기'),
        text:'공방 거리 인카운트에서 무기, 의체, 강화 시술, 의복을 선택하고 원하는 공방에 들어갑니다.'},
    {scene:'purchase',title:'상품 구매',target:tutorialTarget('#screen .market-product-detail button'),
        text:'상품 이름을 눌러 가격, 효과와 장착 조건을 확인합니다. 구매한 장비는 소지품에 들어가므로 별도로 장착해야 합니다.'},
    {scene:'combat',title:'전투 상태',target:tutorialTarget('#battle-overlay .combat-card'),
        text:'전투 체력, 정신력과 공격 준비 상태를 보여줍니다. 공격 게이지가 차면 자동으로 공격합니다. 일상 체력과는 별도입니다.'},
    {scene:'combat',title:'전투 조작',target:tutorialTarget('#battle-overlay .battle-controls'),
        text:'일시정지와 재개, 1·2·4배속 전환, 도주를 할 수 있습니다. 일반 전투의 패배 또는 도주는 일상 체력 2칸을 소모합니다.'},
    {scene:'combat',title:'고유 스킬',target:tutorialTextTarget('#battle-overlay .skill-panel button','회피 보법'),
        fallback:tutorialTarget('#battle-overlay .skill-panel button'),
        text:'장비의 고유 스킬을 표시합니다. 수동 스킬은 조건을 갖추면 직접 누를 수 있고 자동 스킬은 정해진 조건에서 발동합니다.'},
    {scene:'victory',title:'전투 결과 확인',target:tutorialTarget('#battle-overlay .battle-controls button'),
        text:'전투가 끝나면 결과 확인 버튼을 눌러 결과를 확정하고 이야기로 돌아갑니다.'},
    {scene:'result',title:'유적 입장',target:tutorialTarget('#nav .ruin-entry-button'),
        text:'현재 사건을 마친 뒤 유적 입구로 향합니다. 진행 중인 의뢰나 전담 임무가 있다면 먼저 해결해야 할 수 있습니다.'},
    {scene:'ruin',title:'유적 진입 결정',target:tutorialTextTarget('#screen .choices button','위험을 감수하고 진입한다'),
        text:'유적에 들어가면 전용 인카운트만 발생하고, 전투 패배는 곧 사망입니다. 전투 중 도주할 수 없으며 유물은 살아서 귀환해야 획득합니다.'},
    {scene:'result',title:'설정',target:tutorialTarget('#return-title'),
        text:'우측 상단의 톱니바퀴를 눌러 언제든 화면 모드, 글자 크기, 출력 속도와 저장 등을 관리할 수 있습니다. 전투 중에는 이용할 수 없습니다.'},
    {scene:'settings',title:'저장과 메인 화면',target:tutorialTextTarget('#screen button','저장 파일 내보내기'),
        text:'게임은 같은 브라우저에 자동 저장됩니다. 파일로 내보내 백업하고 메인 화면의 설정에서 불러올 수 있습니다. 설정에서 메인 화면으로 돌아가거나 새 게임을 시작할 수도 있습니다.'}
];

// 부모: 원래 DOM과 게임 진행을 전혀 바꾸지 않고 별도의 제한된 게임 문서를 연다.
function showTutorial() {
    if(tutorialMode || document.getElementById('tutorial-host')) return;
    const launcher=document.activeElement;
    const host=el('dialog',null,document.body,'tutorial-host');
    host.id='tutorial-host';
    host.setAttribute('aria-label','게임 튜토리얼');
    const iframe=el('iframe',null,host,'tutorial-frame');
    iframe.title='튜토리얼 전용 게임 화면';
    // allow-same-origin을 부여하지 않는다. 내부 게임은 실제 저장소에 접근할 수 없다.
    iframe.setAttribute('sandbox','allow-scripts');
    const loading=el('div',null,host,'tutorial-host-loading');
    const status=el('p','튜토리얼을 불러오는 중…',loading);
    const close=el('button','종료',loading);
    close.type='button';close.onclick=()=>host.close();
    let timeout=0;
    const onMessage=e=>{
        if(e.source!==iframe.contentWindow || !e.data || e.data.channel!=='CITY-RPG-TUTORIAL')return;
        if(e.data.type==='ready'){
            clearTimeout(timeout);
            loading.hidden=true;
            iframe.focus();
        }else if(e.data.type==='close')host.close();
        else if(e.data.type==='error'){
            loading.hidden=false;status.textContent='튜토리얼을 열지 못했습니다. 종료 후 다시 시도하세요.';
        }
    };
    window.addEventListener('message',onMessage);
    timeout=setTimeout(()=>{status.textContent='튜토리얼 화면 로딩이 지연되고 있습니다. 종료할 수 있습니다.';},12000);
    host.addEventListener('close',()=>{
        clearTimeout(timeout);
        window.removeEventListener('message',onMessage);
        host.remove(); // iframe을 제거하여 임시 실행 자체를 폐기.
        launcher?.focus?.();
    },{once:true});
    const url=new URL(window.location.href);
    url.searchParams.set('cityTutorial','1');
    url.searchParams.set('tutorialTheme',displayPrefs.theme);
    url.searchParams.set('tutorialSize',String(displayPrefs.size));
    url.hash='';
    host.showModal();
    iframe.src=url.href;
}

function tutorialPost(type){
    if(window.parent!==window) window.parent.postMessage({channel:'CITY-RPG-TUTORIAL',type},'*');
}
function tutorialExit(){
    if(window.parent!==window) tutorialPost('close');
    else {
        const url=new URL(window.location.href);
        for(const key of ['cityTutorial','tutorialTheme','tutorialSize']) url.searchParams.delete(key);
        window.location.replace(url.href);
    }
}

// 내부 게임 화면을 준비한다. 장면마다 동일한 시드와 임시 상태로 재현하므로 뒤로 가기도 결정적이다.
function tutorialScene(scene) {
    stopStoryTyping();
    s.battle=null;
    renderBattle(); // 이전 전투 DOM, 프레임 제거
    s=fresh();
    s.rng=newGameRng('CITY-RPG-TUTORIAL');
    titleNewGamePending=false;
    invCategory='all';invQuery='';invSort='default';invSelected=null;
    selectedSlot=null;bodyMode='body';candidateId=null;
    uiLastView=null;uiScrollPositions.clear();
    inGame=scene!=='title';
    $('title-screen').hidden=inGame;
    $('game-shell').hidden=!inGame;
    page='story';
    if(inGame){
        createLife('튜토리얼 시민','orphan',11,'male');
        s.money=150000;s.hp=8;s.sp=7;s.life.activity=25;
        s.items={knife:1,coat:1,med:2,tea:1,blade:1,marketSabre:1};
        s.life.statPoints=3;
        s.life.quarter=8;
        s.phase='result';
        s.story=['당신은 골목에서 하루의 일을 마쳤다.'];
        switch(scene){
            case 'story':start('rest');break;
            case 'profile':page='profile';break;
            case 'inventory':page='inventory';invSelected='med';break;
            case 'equipment':
                page='equipment';selectEquipmentSlot('right');candidateId='blade';break;
            case 'map':page='map';break;
            case 'record':
                page='quest';s.flags.contract=true;s.flags.clueA=true;s.life.social.license=true;break;
            case 'fixer':s.life.social.license=true;break;
            case 'shop':start('market_backstreet');break;
            case 'purchase':
                start('workshop_shop_alleySteel');s.marketSelected='blade';break;
            case 'combat':
            case 'victory': {
                // 실제 무기 스킬이 포함된 정지 전투. 튜토리얼 모드의 schedule은 진행하지 않는다.
                s.loadout=[{id:'marketSabre',slots:['right']},{id:'coat',slots:['top']}];
                const b=newBattle({battle:'thug'});
                b.time=12;b.p.hp=Math.round(b.p.max*.8);b.p.sp=Math.round(b.p.spMax*.75);
                b.q.hp=Math.round(b.q.max*.6);b.weaponGauges=b.weapons.map(()=>.65);
                b.q.gauge=.4;
                if(scene==='victory'){b.done='win';b.q.hp=0;}
                s.battle=b;s.phase='battle';break;
            }
            case 'ruin':ruinOffer(false);break;
            case 'settings':page='settings';break;
        }
    }
    // 부모와 완전히 독립된 게임 UI를 그대로 생성.
    render();
    if(scene==='quarter') tutorialButton('#screen .quarter-controls > button','이번 분기를 넘기기')?.onclick();
    for(const id of ['title-screen','game-shell','battle-overlay']){
        const node=$(id);if(node)node.inert=true; // 안내 버튼 외 조작 및 포커스 방지
    }
}

function tutorialBounds(nodes,w,h) {
    if(!nodes.length)return null;
    const rs=nodes.map(n=>n.getBoundingClientRect()).filter(r=>r.width>0&&r.height>0);
    if(!rs.length)return null;
    const left=Math.max(5,Math.min(...rs.map(r=>r.left))-6);
    const top=Math.max(5,Math.min(...rs.map(r=>r.top))-6);
    const right=Math.min(w-5,Math.max(...rs.map(r=>r.right))+6);
    const bottom=Math.min(h-5,Math.max(...rs.map(r=>r.bottom))+6);
    return right>left && bottom>top?{left,top,right,bottom,width:right-left,height:bottom-top}:null;
}

// 설명 카드와 밝은 영역이 겹치지 않는 위치를 고른다.
// 폭이 좁으면 위/아래를 우선하고, 공간이 짧으면 설명만 스크롤한다.
function tutorialPlacement(r,w,h,wantedW,wantedH){
    const edge=10,gap=18;
    if(!r)return {side:'center',width:Math.min(wantedW,w-2*edge),maxHeight:h-2*edge};
    const candidates=[
        {side:'right',space:r.right<w?r.right:0,width:w-r.right-gap-edge,maxHeight:h-2*edge},
        {side:'left',space:r.left,width:r.left-gap-edge,maxHeight:h-2*edge},
        {side:'below',width:w-2*edge,maxHeight:h-r.bottom-gap-edge},
        {side:'above',width:w-2*edge,maxHeight:r.top-gap-edge}
    ];
    const miniW=Math.min(wantedW,280,w-2*edge);
    for(const c of candidates){
        c.width=Math.min(wantedW,c.width);
        const horiz=c.side==='left'||c.side==='right';
        c.score=(c.width>=miniW?10000:0)+(c.maxHeight>=135?5000:0)
            +Math.min(Math.max(c.maxHeight,0),wantedH)*3+Math.max(0,c.width)
            +(horiz&&w>=760?50:0);
        if(c.width<miniW || c.maxHeight<78)c.score-=20000;
    }
    candidates.sort((a,b)=>b.score-a.score);
    const best=candidates[0];
    if(best.width<miniW || best.maxHeight<78)return {side:'center',width:Math.min(wantedW,w-2*edge),maxHeight:h-2*edge};
    return best;
}
function tutorialCardPosition(r,side,w,h,cw,ch){
    const edge=10,gap=18,clampLocal=(v,lo,hi)=>Math.min(Math.max(v,lo),Math.max(lo,hi));
    if(!r||side==='center')return {left:(w-cw)/2,top:(h-ch)/2};
    const mx=(r.left+r.right)/2,my=(r.top+r.bottom)/2;
    const x=side==='right'?r.right+gap:side==='left'?r.left-gap-cw:mx-cw/2;
    const y=side==='below'?r.bottom+gap:side==='above'?r.top-gap-ch:my-ch/2;
    return {left:clampLocal(x,edge,w-edge-cw),top:clampLocal(y,edge,h-edge-ch)};
}
function tutorialArrow(r,side,pos,cw,ch){
    const clampLocal=(v,a,b)=>Math.max(a,Math.min(b,v));
    const mx=(r.left+r.right)/2,my=(r.top+r.bottom)/2;
    if(side==='right')return [pos.left,clampLocal(my,pos.top+12,pos.top+ch-12),r.right+3,my];
    if(side==='left')return [pos.left+cw,clampLocal(my,pos.top+12,pos.top+ch-12),r.left-3,my];
    if(side==='below')return [clampLocal(mx,pos.left+12,pos.left+cw-12),pos.top,mx,r.bottom+3];
    if(side==='above')return [clampLocal(mx,pos.left+12,pos.left+cw-12),pos.top+ch,mx,r.top-3];
    return null;
}

// iframe 안에서 실제 노드를 찾아 조명 사각형, 설명 박스, 화살표를 화면 좌표로 배치한다.
function initTutorialSession(){
    const root=el('div',null,document.body,'tutorial-coach');
    root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');
    root.setAttribute('aria-label','게임 조작 안내');
    const hole=el('div',null,root,'tutorial-spotlight');
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('class','tutorial-pointer');svg.setAttribute('aria-hidden','true');
    svg.innerHTML='<defs><marker id="tutorial-point" viewBox="0 0 9 9" refX="8" refY="4.5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 9 4.5 0 9Z" fill="#f4d99d"/></marker></defs><path class="tutorial-arrow-line" fill="none" stroke="#f4d99d" stroke-width="2.5" stroke-linecap="round" marker-end="url(#tutorial-point)"/>';
    root.append(svg);
    const arrow=svg.querySelector('.tutorial-arrow-line');
    const card=el('section',null,root,'tutorial-callout');
    const head=el('div',null,card,'tutorial-callout-head');
    const title=el('h2','',head);
    const exit=el('button','종료',head);exit.type='button';exit.onclick=tutorialExit;
    const message=el('p','',card,'tutorial-callout-message');message.setAttribute('aria-live','polite');
    const select=el('select',null,card,'tutorial-step-select');select.setAttribute('aria-label','설명 항목 선택');
    tutorialSteps.forEach((step,i)=>{const o=el('option',(i+1)+'. '+step.title,select);o.value=String(i);});
    const foot=el('div',null,card,'tutorial-callout-foot');
    const prev=el('button','‹ 이전',foot);prev.type='button';
    const progress=el('span','',foot,'tutorial-step-count');
    const next=el('button','다음 ›',foot);next.type='button';
    let index=0,nodes=[],pending=0,booted=false,reflowTried=false;
    const place=()=>{
        pending=0;
        const w=window.innerWidth,h=window.innerHeight;
        // Fixed overlay는 실제 viewport만 가린다.
        const r=tutorialBounds(nodes,w,h);
        hole.hidden=!r;
        root.classList.toggle('no-target',!r);
        if(r)Object.assign(hole.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});
        svg.setAttribute('viewBox','0 0 '+w+' '+h);
        card.style.width=Math.min(370,w-20)+'px';card.style.maxHeight=Math.max(80,h-20)+'px';
        let placement=tutorialPlacement(r,w,h,Math.min(370,w-20),card.getBoundingClientRect().height);
        // 화면 중앙에 대상이 너무 크게 보이는 경우, 스크롤 가능한 장면을
        // 위에 붙여 설명용 여백을 한 번 더 확보한다.
        if(r&&placement.side==='center'&&!reflowTried){
            reflowTried=true;
            nodes[0]?.scrollIntoView({block:'start',inline:'nearest',behavior:'instant'});
            requestPlace();return;
        }
        card.style.width=placement.width+'px';card.style.maxHeight=placement.maxHeight+'px';
        const cr=card.getBoundingClientRect(),pos=tutorialCardPosition(r,placement.side,w,h,cr.width,cr.height);
        card.style.left=pos.left+'px';card.style.top=pos.top+'px';
        const a=r?tutorialArrow(r,placement.side,pos,cr.width,cr.height):null;
        arrow.setAttribute('d',a?'M'+a[0]+' '+a[1]+' L'+a[2]+' '+a[3]:'');
        card.classList.add('positioned');
        root.classList.add('positioned');
        if(!booted){booted=true;tutorialPost('ready');next.focus({preventScroll:true});}
    };
    const requestPlace=()=>{if(!pending)pending=requestAnimationFrame(place);};
    const draw=()=>{
        const step=tutorialSteps[index];
        reflowTried=false;
        card.classList.remove('positioned');root.classList.remove('positioned');
        // 같은 장면에서는 기존 실제 화면을 유지해 이동만 자연스럽게 이루어지게 한다.
        if(root.dataset.scene!==step.scene){tutorialScene(step.scene);root.dataset.scene=step.scene;}
        title.textContent=step.title;message.textContent=step.text;
        select.value=String(index);progress.textContent=(index+1)+' / '+tutorialSteps.length;
        prev.disabled=index===0;next.textContent=index===tutorialSteps.length-1?'완료':'다음 ›';
        const hit=step.target()||step.fallback?.();
        nodes=(Array.isArray(hit)?hit:[hit]).filter(Boolean);
        if(!nodes.length) {
            console.warn('튜토리얼 위치를 찾지 못했습니다:',step.title);
            nodes=[];
        } else {
            // 긴 모바일 화면/전투의 내부 스크롤에서도 실제 버튼까지 자동 이동.
            nodes[0].scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
        }
        requestPlace();
    };
    const move=delta=>{const i=index+delta;if(i>=0&&i<tutorialSteps.length){index=i;draw();}};
    prev.onclick=()=>move(-1);
    next.onclick=()=>index===tutorialSteps.length-1?tutorialExit():move(1);
    select.onchange=()=>{const i=Number(select.value);if(Number.isInteger(i)&&i>=0&&i<tutorialSteps.length){index=i;draw();}};
    window.addEventListener('resize',requestPlace);
    window.addEventListener('scroll',requestPlace,true);
    window.visualViewport?.addEventListener('resize',requestPlace);
    root.addEventListener('wheel',e=>{if(!card.contains(e.target))e.preventDefault();},{passive:false});
    root.addEventListener('touchmove',e=>{if(!card.contains(e.target))e.preventDefault();},{passive:false});
    document.addEventListener('keydown',e=>{
        if(e.key==='Escape'){e.preventDefault();tutorialExit();return;}
        if(e.target?.tagName==='SELECT'||e.altKey||e.ctrlKey||e.metaKey)return;
        if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowLeft'?-1:1);}
    });
    try{draw();}catch(error){console.error(error);tutorialPost('error');}
}
if(tutorialMode)window.addEventListener('DOMContentLoaded',initTutorialSession,{once:true});
