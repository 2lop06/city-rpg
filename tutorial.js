// ============================================================
// tutorial.js — 슬라이드형 버튼 안내서
// 각 항목의 title, topics(버튼 이름/설명), preview(예시 화면)를 바꾸면 된다.
// 예시는 실제 조작 버튼 대신 span/div를 사용한다. 게임 상태와 저장은 건드리지 않는다.
// ============================================================

function tutorialMockButton(parent, label, active = false, disabled = false) {
    return el('span', label, parent, 'tutorial-mock-button' + (active ? ' highlighted' : '') + (disabled ? ' unavailable' : ''));
}

function tutorialMockButtons(parent, labels, active = -1, columns = 1) {
    const row = el('div', null, parent, 'tutorial-mock-buttons tutorial-cols-' + columns);
    labels.forEach((label, i) => tutorialMockButton(row, label, i === active));
    return row;
}

function tutorialMockText(parent, label, value) {
    const row = el('div', null, parent, 'tutorial-mock-field');
    el('span', label, row);
    el('strong', value, row);
}

function tutorialMockHeading(parent, title) {
    el('strong', title, parent, 'tutorial-mock-heading');
}

// 실제 메뉴의 명칭을 그대로 사용해 어느 버튼을 찾아야 하는지 확인할 수 있다.
// topics: [[화면에 표시된 이름, 기능 설명], ...]
const tutorialSlides = [
    {
        title: '메인 화면',
        topics: [
            ['시작하기 / 이어서 하기', '이름, 성별, 구역, 출신 배경을 정해 시작하거나 저장된 삶을 이어갑니다.'],
            ['새 게임', '다른 캐릭터로 새롭게 시작합니다. 시작을 확정하면 이전 진행이 덮어써집니다.'],
            ['게임 시드 · 무작위', '시드를 입력하거나 무작위로 만듭니다. 같은 버전과 시작 조건, 같은 선택 순서에서 난수 흐름을 재현할 수 있습니다.'],
            ['설정 / 업적 / 튜토리얼', '화면과 저장을 관리하거나 달성한 기록, 이 안내서를 확인합니다.']
        ],
        preview(parent) {
            tutorialMockHeading(parent, '도시 생존기');
            tutorialMockText(parent, '이름', '미입력 시 무작위');
            tutorialMockText(parent, '출신 배경', '무작위 배경');
            tutorialMockText(parent, '게임 시드 (선택)', '미입력 시 무작위 생성');
            tutorialMockButtons(parent, ['무작위', '시작하기'], 1, 2);
            tutorialMockButtons(parent, ['설정', '업적', '튜토리얼'], 2, 3);
        }
    },
    {
        title: '이야기와 선택지',
        topics: [
            ['이야기', '현재 만난 사건과 선택의 결과를 읽는 화면입니다.'],
            ['선택지', '원하는 행동을 선택합니다. 성공률이나 능력치 조건이 적혀 있을 수 있으며 어두운 버튼은 현재 선택할 수 없습니다.'],
            ['모험을 계속하기', '다음 사건이나 진행 중인 임무로 나아갑니다. 이동 중이라면 이동도 함께 진행됩니다.'],
            ['이야기 본문', '글자가 출력되는 도중 본문을 클릭하거나 터치하면 문장 전체를 바로 표시합니다.']
        ],
        preview(parent) {
            tutorialMockHeading(parent, '골목의 낯선 사람');
            el('p', '거리에서 한 사람이 당신에게 말을 걸어왔다.', parent, 'tutorial-mock-story');
            tutorialMockButton(parent, '이야기를 듣는다', true);
            tutorialMockButton(parent, '상황을 파악한다 [지력 · 성공 65%]');
            tutorialMockButton(parent, '힘으로 제압한다 [근력 8 이상] [조건 부족]', false, true);
            el('div', null, parent, 'tutorial-rule');
            tutorialMockButton(parent, '모험을 계속하기', true);
        }
    },
    {
        title: '상태와 분기',
        topics: [
            ['활동량', '사건과 행동으로 증가하며 50에 도달하면 다음 분기로 넘어갑니다.'],
            ['체력 / 정신력', '각각 10칸의 일상 자원입니다. 초록 하트는 체력, 파란 뇌는 정신력을 의미합니다. 전투 패배 및 사건 등에 주의하세요.'],
            ['이번 분기를 넘기기', '남은 활동량을 모두 소비해 시간을 보냅니다. 사건을 마친 뒤 사용할 수 있습니다.'],
            ['평범한 일상 / 휴식 / 생계를 위한 일', '그대로 시간을 보내거나, 체력과 정신력을 회복하거나, 돈을 벌며 분기를 넘깁니다.']
        ],
        preview(parent) {
            const hud = el('div', null, parent, 'tutorial-mock-hud');
            statusMeter(hud, '활동량', 25, 50, 'activity');
            statusCoins(hud, '체력', 8, 'health');
            statusCoins(hud, '정신력', 6, 'spirit');
            tutorialMockButton(parent, '이번 분기를 넘기기', true);
            tutorialMockButtons(parent, ['평범한 일상을 보낸다', '휴식에 집중한다', '생계를 위한 일을 한다']);
        }
    },
    {
        title: '정보와 기록',
        topics: [
            ['정보', '시민 신분증, 나이, 현재 위치, 소속과 직위, 능력치를 확인합니다.'],
            ['해결사 자격 취득', '무소속이고 자격이 없다면 해결사가 되는 사건을 시작합니다.'],
            ['정신력 +1 / 지력 +1 / 매력 +1', '한 해를 마칠 때 얻는 성장 포인트를 사용해 정신 능력치를 성장시킵니다.'],
            ['기록', '특정 장기 의뢰의 진행 상태와 단서를 확인하는 메뉴입니다. 관련 의뢰 전에는 비어 있을 수 있습니다.'],
            ['일지', '상태창에서 가입, 승진 등 삶에 일어난 중요한 사건을 살펴봅니다.']
        ],
        preview(parent) {
            tutorialMockButtons(parent, ['이야기', '정보', '소지품', '장비', '지도', '기록'], 1, 3);
            tutorialMockHeading(parent, '시민 신분증');
            tutorialMockText(parent, '나이', '16세 1분기');
            tutorialMockText(parent, '소속 및 직위', '무소속');
            tutorialMockHeading(parent, '정신 능력치 성장');
            tutorialMockText(parent, '남은 성장 포인트', '3');
            tutorialMockButtons(parent, ['정신력 +1', '지력 +1', '매력 +1'], 1, 3);
        }
    },
    {
        title: '소지품',
        topics: [
            ['소지품', '보유 장비와 소모품을 확인합니다. 종류별 필터, 검색, 정렬을 이용할 수 있습니다.'],
            ['아이템 선택', '아이템을 눌러 능력치, 효과, 장착 조건을 확인합니다. E 표시는 이미 장착된 장비입니다.'],
            ['사용', '회복제는 일상 체력 3칸, 안정제는 일상 정신력 3칸을 회복합니다. 사건 종료 후 사용할 수 있습니다.'],
            ['아이템 우클릭 메뉴', '장착, 해제, 즐겨찾기, 잠금, 폐기 등 가능한 행동을 확인합니다. 모바일에서 메뉴가 열리지 않으면 아이템을 터치해 상세 정보의 버튼을 사용할 수 있습니다.']
        ],
        preview(parent) {
            tutorialMockButtons(parent, ['전체', '무기 / 특수', '소모품'], 0, 3);
            tutorialMockText(parent, '아이템 검색', '이름으로 검색');
            const grid = el('div', null, parent, 'inv-grid tutorial-inventory-grid');
            for (const [id, type, qty, used, selected] of [['knife','weapon',1,true,false], ['coat','clothes',1,false,false], ['med','consumable',2,false,true], ['tea','consumable',1,false,false]]) {
                const cell = el('div', null, grid, 'inv-cell' + (used ? ' equipped' : '') + (selected ? ' selected' : ''));
                invIcon(id,type,cell);
                el('span',gear[id].name,cell,'inv-name');
                el('span',String(qty),cell,'inv-qty');
                if(used) el('span','E',cell,'inv-equipped');
            }
            const detail = el('div',null,parent,'tutorial-mock-detail');
            tutorialMockHeading(detail,gear.med.name);
            el('p','일상 체력 3칸 회복',detail);
            tutorialMockButton(detail,'사용',true);
        }
    },
    {
        title: '장비',
        topics: [
            ['장비', '현재 장착한 무기, 의복, 의체와 강화 시술 등을 관리합니다.'],
            ['인체 모형 / 장착 슬롯', '모형의 부위 또는 슬롯을 선택하면 해당 부위에 장착 가능한 장비가 아래에 표시됩니다.'],
            ['장착', '보유 장비를 선택하고 장착 버튼을 누릅니다. PC에서는 슬롯으로 드래그할 수도 있습니다.'],
            ['해제', '현재 장비의 해제 버튼을 누릅니다. PC에서는 아래 격자로 끌어도 됩니다. 장착과 해제는 사건 종료 후 가능합니다.']
        ],
        preview(parent) {
            tutorialMockHeading(parent,'무기 / 특수');
            tutorialMockButtons(parent,['오른손 · '+gear.knife.name,'왼손 · 빈 슬롯'],1,2);
            tutorialMockButton(parent,'특수 · 빈 슬롯');
            tutorialMockHeading(parent,'무기 / 특수 · 왼손');
            const detail=el('div',null,parent,'tutorial-mock-detail tutorial-gear-detail');
            invIcon('blade','weapon',detail);
            tutorialMockHeading(detail,gear.blade.name);
            tutorialMockButton(detail,'왼손 장착',true);
            tutorialMockButton(parent,'해제 · '+gear.knife.name);
        }
    },
    {
        title: '상점과 공방',
        topics: [
            ['공방 살펴보기', '이야기에서 공방 거리를 만났을 때 무기, 의체, 강화 시술, 의복 중 원하는 종류를 선택합니다.'],
            ['공방에 들어간다', '선택한 공방의 상품 목록을 엽니다.'],
            ['상품 이름', '아이템을 눌러 가격, 능력치, 공격 효과와 장착 조건을 확인합니다.'],
            ['구매', '소지금이 충분하고 구매 조건을 충족하면 아이템을 소지품에 추가합니다. 구매 후 장착은 장비 메뉴에서 따로 해야 합니다.']
        ],
        preview(parent) {
            tutorialMockHeading(parent,'공방 거리');
            tutorialMockButtons(parent,['무기 공방 살펴보기','의체 공방 살펴보기','강화 시술 공방 살펴보기','의복 공방 살펴보기'],0,2);
            tutorialMockHeading(parent,'흑철 공방');
            tutorialMockButton(parent,'공방에 들어간다');
            const detail=el('div',null,parent,'tutorial-mock-detail tutorial-gear-detail');
            invIcon('blade','weapon',detail);
            tutorialMockHeading(detail,gear.blade.name);
            tutorialMockButton(detail,'구매 · '+gear.blade.price.toLocaleString()+' 안',true);
        }
    },
    {
        title: '지도',
        topics: [
            ['지도', '현재 구역을 확인합니다. 도시 지도에서 금색으로 표시된 구역이 현재 위치입니다. 다른 구역으로 이동하는 기능은 아직 제공되지 않습니다.'],
            ['둥지 / 뒷골목', '하단의 건물 그림을 눌러 같은 구역 안에서 이동할 장소를 정합니다.'],
            ['확인 / 취소', '이동 여부를 결정합니다. 이동 중에는 현재 위치의 건물을 다시 눌러 이동을 취소할 수 있습니다.'],
            ['모험을 계속하기', '이야기 화면으로 돌아가 진행하면 이동 과정이 이어집니다.']
        ],
        preview(parent) {
            tutorialMockHeading(parent,'현재 구역 · 11구');
            const city=el('div',null,parent,'tutorial-city-preview');
            el('span','현재 K구',city,'tutorial-city-current');
            el('span','다른 구역 · 이동 불가',city,'muted');
            tutorialMockHeading(parent,'구역 내부 이동');
            const zones=el('div',null,parent,'tutorial-zone-preview');
            const nest=el('div',null,zones,'tutorial-zone');
            el('div',null,nest,'tutorial-buildings nest');
            tutorialMockButton(nest,'둥지',true);
            el('span','‹',zones,'tutorial-zone-arrow');
            const back=el('div',null,zones,'tutorial-zone');
            el('div',null,back,'tutorial-buildings backstreet');
            tutorialMockButton(back,'뒷골목');
            el('p','둥지로 이동하시겠습니까?',parent,'tutorial-mock-story');
            tutorialMockButtons(parent,['취소','확인'],1,2);
        }
    },
    {
        title: '의뢰와 소속',
        topics: [
            ['의뢰 게시판', '해결사로 활동할 때 의뢰를 확인하고 수락합니다. 암살 의뢰는 별도 인카운트로 제안받습니다. 협회에서는 게시판 대신 의뢰 발령 인카운트가 등장합니다.'],
            ['사무소 알아보기 / 다른 진로 알아보기', '해결사 자격을 가진 무소속 상태에서 사무소나 다른 진로를 알아봅니다.'],
            ['영입 / 운영', '독립 해결사는 직원을 영입할 수 있습니다. 사무소 운영 중에는 직원과 의뢰 배정, 완료 보상 등을 관리합니다.'],
            ['소속 전용 버튼', '소속에 따라 명령, 지령, 앙갚음, 작품 등 고유 활동을 확인합니다. 해당 소속이나 조건에서만 나타납니다.']
        ],
        preview(parent) {
            tutorialMockHeading(parent,'해결사 · 9급');
            tutorialMockText(parent,'실적','0 / 15');
            tutorialMockButton(parent,'의뢰 게시판',true);
            tutorialMockButtons(parent,['사무소 알아보기','다른 진로 알아보기']);
            el('div',null,parent,'tutorial-rule');
            tutorialMockHeading(parent,'사무소 운영 시');
            tutorialMockButtons(parent,['영입','운영'],1,2);
        }
    },
    {
        title: '전투 화면',
        topics: [
            ['일시정지 / 재개', '실시간 전투를 멈추거나 다시 진행합니다. 기본 공격은 자동으로 이루어집니다.'],
            ['속도 ×1', '누를 때마다 전투 속도를 1배, 2배, 4배로 바꿉니다.'],
            ['수동 스킬', '수동 발동 장비의 스킬 이름이 버튼으로 표시됩니다. 조건을 만족하고 쿨다운이 끝나면 사용할 수 있습니다.'],
            ['도주', '일반 전투에서 물러납니다. 패배와 도주 모두 일상 체력 2칸을 소모합니다. 생결 패배는 1칸입니다.'],
            ['결과 확인 · 이야기로 돌아가기', '전투가 끝난 후 결과를 확정하고 이야기로 돌아갑니다.']
        ],
        preview(parent) {
            tutorialMockHeading(parent,'전투 중');
            const gauges=el('div',null,parent,'tutorial-mock-hud tutorial-combat-meters');
            statusMeter(gauges,'전투 체력',80,120,'health');
            statusMeter(gauges,'전투 정신력',75,100,'spirit');
            statusMeter(gauges,'공격 준비',65,100,'activity');
            tutorialMockButtons(parent,['일시정지','속도 ×1','도주'],1,3);
            tutorialMockButton(parent,'회피 보법',true);
            el('div',null,parent,'tutorial-rule');
            tutorialMockButton(parent,'결과 확인 · 이야기로 돌아가기',true);
        }
    },
    {
        title: '유적 입장',
        topics: [
            ['유적 입장 / 유적 의뢰 입장', '사건과 진행 중인 일반 임무를 마친 상태에서 유적 입구로 이동합니다.'],
            ['위험을 감수하고 진입한다', '유적 전용 사건을 시작합니다. 전투에서 패배하면 즉시 사망하고 전투 도주도 불가능합니다.'],
            ['유적 탐험 계속하기', '다음 탐험 사건으로 나아갑니다. 돌아갈 때도 지나온 길을 다시 통과해야 합니다.'],
            ['발걸음을 돌린다', '입장하기 전이라면 진입을 취소할 수 있습니다. 유물과 전리품은 무사히 지상으로 돌아왔을 때 획득합니다.']
        ],
        preview(parent) {
            tutorialMockButton(parent,'유적 입장',true);
            tutorialMockHeading(parent,'봉쇄된 지하 입구');
            el('p','유적에서는 전투 중 도주할 수 없습니다.',parent,'tutorial-mock-warning');
            tutorialMockButton(parent,'위험을 감수하고 진입한다');
            tutorialMockButton(parent,'발걸음을 돌린다',true);
            el('div',null,parent,'tutorial-rule');
            tutorialMockButton(parent,'유적 탐험 계속하기');
        }
    },
    {
        title: '설정과 저장',
        topics: [
            ['우측 상단 톱니바퀴 · 설정', '화면 모드, 글자 크기, 이야기 출력 속도를 바꿉니다. 게임 시드도 확인할 수 있습니다.'],
            ['저장 / 메인 화면으로 이동', '진행은 같은 브라우저에 자동 저장됩니다. 설정의 저장 버튼으로 직접 저장하거나 메인으로 돌아갈 수 있습니다.'],
            ['저장 파일 내보내기 / 불러오기', 'JSON 파일로 진행과 업적을 백업합니다. 메인 화면의 설정에서 불러와 다른 기기에서도 이어갈 수 있습니다.'],
            ['새 게임', '현재 삶을 초기화하고 새로 시작할 수 있습니다. 기존 진행을 유지하고 싶다면 먼저 저장 파일을 내보내세요.']
        ],
        preview(parent) {
            const row=el('div',null,parent,'tutorial-settings-head');
            tutorialMockHeading(row,'도시 생존기');
            tutorialMockButton(row,'⚙ 설정',true);
            tutorialMockHeading(parent,'화면 모드');
            tutorialMockButtons(parent,['블랙','화이트'],0,2);
            tutorialMockHeading(parent,'저장 관리');
            tutorialMockButtons(parent,['저장 파일 내보내기','저장 파일 불러오기'],0);
            tutorialMockButtons(parent,['메인 화면으로 이동','저장','새 게임'],0,3);
        }
    }
];

function showTutorial() {
    const {d,body} = titleDialog('튜토리얼');
    d.classList.add('tutorial-dialog');
    let index = 0;

    // 목차 이동과 페이지 진행을 표시. 모두 이 모달 내에서만 상태를 변경한다.
    const navigation = el('div',null,body,'tutorial-navigation');
    const label = el('label','안내 항목',navigation);
    const select = el('select',null,label);
    select.setAttribute('aria-label','튜토리얼 안내 항목');
    tutorialSlides.forEach((slide,i)=>{
        const o=el('option',(i+1)+'. '+slide.title,select);
        o.value=String(i);
    });
    const count = el('span',null,navigation,'tutorial-page-count');
    count.setAttribute('aria-live','polite');
    const bar=el('progress',null,body,'tutorial-progress');
    bar.max=tutorialSlides.length;
    bar.setAttribute('aria-label','튜토리얼 진행');
    const heading=el('h3',null,body,'tutorial-slide-title');
    const layout=el('div',null,body,'tutorial-slide-layout');
    const sample=el('div',null,layout,'tutorial-sample');
    const details=el('div',null,layout,'tutorial-topics');
    // 예시는 설명용이고 하단에 동일한 버튼 설명이 있으므로 중복 읽기 방지.
    sample.setAttribute('aria-hidden','true');

    const footer=el('div',null,body,'tutorial-controls');
    const prev=el('button','‹ 이전',footer);
    const next=el('button','다음 ›',footer);
    prev.type=next.type='button';
    const draw=()=>{
        const slide=tutorialSlides[index];
        heading.textContent=slide.title;
        count.textContent=(index+1)+' / '+tutorialSlides.length;
        bar.value=index+1;
        select.value=String(index);
        sample.replaceChildren();
        const pane=el('div',null,sample,'tutorial-sample-frame');
        el('small','화면 예시 · 조작되지 않음',pane,'tutorial-sample-caption');
        slide.preview(pane);
        details.replaceChildren();
        for(const [name,description] of slide.topics){
            const topic=el('section',null,details,'tutorial-topic');
            el('strong',name,topic);
            el('p',description,topic);
        }
        prev.disabled=index===0;
        next.textContent=index===tutorialSlides.length-1?'완료':'다음 ›';
        d.scrollTop=0;
    };
    function move(delta){
        const target=index+delta;
        if(target<0||target>=tutorialSlides.length)return;
        index=target;
        draw();
    }
    select.onchange=()=>{
        const value=Number(select.value);
        if(Number.isInteger(value)&&value>=0&&value<tutorialSlides.length){index=value;draw();}
    };
    prev.onclick=()=>move(-1);
    next.onclick=()=>index===tutorialSlides.length-1?d.close():move(1);
    d.addEventListener('keydown',e=>{
        if(e.target?.tagName==='SELECT'||e.target?.tagName==='INPUT'||e.altKey||e.ctrlKey||e.metaKey)return;
        if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
            e.preventDefault();
            move(e.key==='ArrowLeft'?-1:1);
        }
    });
    draw();
    d.showModal();
}
