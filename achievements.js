// CITY-RPG — 업적 데이터 및 전투 기록
// 종류/난이도/고유 ID는 배포 후 유지한다. 판정은 저장 상태를 읽기만 한다.
// milestone: 누적 수치와 목표. feat: 특정 조건을 만족하면 달성.
const achievementCategories = [['life','삶'],['combat','전투'],['fixer','해결사'],['finger','손가락']];
const achievementRarities = [['common','흔함'],['uncommon','고급'],['rare','희귀'],['heroic','영웅'],['legendary','전설'],['mythic','신화']];
const feat = (id,category,rarity,name,desc,test) => ({id,category,rarity,name,desc,test});
const milestone = (id,category,rarity,name,desc,measure,target) => ({
    id,category,rarity,name,desc,measure,target,test:x=>measure(x)>=target
});
const achievedContracts = x => (x.life?.fixer?.history||[]).filter(c=>c.ok===true);
const personalContracts = x => achievedContracts(x).filter(c=>!c.team||c.team.includes('self'));
const wonContracts = (x,predicate) => personalContracts(x).filter(predicate).length;
const ownGearCount = (x,slot) => Object.keys(x.items||{}).filter(id=>x.items[id]>0 && gear[id]?.slot && (!slot||gear[id].slot===slot)).length;
const returnedRuins = x => x.life?.ruinHistory||[];
const uniqueRelics = x => new Set(returnedRuins(x).flatMap(r=>r.loot||[])).size;
const visitedThemes = x => new Set(returnedRuins(x).map(r=>r.theme).filter(t=>Object.hasOwn(ruinThemes,t))).size;
const lifeSeen = x => Object.values(x.life?.seen||{}).filter(Boolean).length;
const quarter = x => x.life?.quarter||0;
const wins = x => x.life?.battleWins||0;
const battleMetric = key => x=>x.life?.battleAchievements?.[key]||0;
const member = id => x=>x.life?.social?.member===id;
const rank = (id,n) => x=>member(id)(x)&&(x.life.social.rank||0)>=n;
const assoc = x => Object.hasOwn(associationCatalog,x.life?.social?.member);
const section = (n,head=false) => x=>assoc(x)&&x.life?.association?.section<=n&&(!head||x.life.association.head===true);
const directiveWins = x => (x.life?.directives?.history||[]).filter(d=>d.ok===true).length;
const ringWorks = x => x.life?.ring?.works||[];
const masterpieces = x => ringWorks(x).filter(w=>w.grade==='명작').length;

const achievementCatalog = [
    // 삶 — 시간, 인카운트, 소지품, 유적과 정신.
    feat('newLife','life','common','첫발을 내딛다','캐릭터를 만들어 새로운 삶 시작',x=>!!x.life?.name),
    milestone('firstEncounter','life','common','거리의 이야기','인카운트 1종 경험',lifeSeen,1),
    milestone('firstYear','life','common','살아남은 한 해','17세에 도달',quarter,4),
    milestone('adult','life','uncommon','도시의 어른','18세에 도달',quarter,8),
    milestone('age20','life','rare','스무 번째 생일','20세에 도달',quarter,16),
    milestone('age30','life','heroic','도시의 중견','30세에 도달',quarter,56),
    milestone('age40','life','legendary','세월의 증인','40세에 도달',quarter,96),
    milestone('age50','life','mythic','반세기를 살아온 자','50세에 도달',quarter,136),
    milestone('seen10','life','common','낯익은 거리','서로 다른 인카운트 10종 경험',lifeSeen,10),
    milestone('seen25','life','uncommon','거리의 이야기꾼','서로 다른 인카운트 25종 경험',lifeSeen,25),
    milestone('seen50','life','rare','골목의 기억','서로 다른 인카운트 50종 경험',lifeSeen,50),
    milestone('seen100','life','heroic','도시의 연대기','서로 다른 인카운트 100종 경험',lifeSeen,100),
    feat('affiliated','life','common','나의 자리','소속에 가입',x=>!!x.life?.social?.member),
    milestone('savings','life','uncommon','쌓아 올린 자산','소지금 100,000안 보유',x=>x.money||0,100000),
    milestone('wealth500k','life','rare','여유로운 생활','소지금 500,000안 보유',x=>x.money||0,500000),
    milestone('wealth1m','life','heroic','백만장자','소지금 1,000,000안 보유',x=>x.money||0,1000000),
    milestone('wealth5m','life','legendary','황금의 무게','소지금 5,000,000안 보유',x=>x.money||0,5000000),
    milestone('gear5','life','common','준비된 시민','서로 다른 장비 5종 동시 보유',ownGearCount,5),
    milestone('gear15','life','rare','개인 무기고','서로 다른 장비 15종 동시 보유',ownGearCount,15),
    milestone('gear30','life','legendary','수집가의 방','서로 다른 장비 30종 동시 보유',ownGearCount,30),
    feat('ego','life','heroic','자신을 마주하다','E.G.O 발현',x=>!!x.flags?.ego),
    feat('distortion','life','rare','뒤틀린 이름','뒤틀림 결말에 도달',x=>!!x.flags?.distorted),
    milestone('ruinReturn','life','rare','지상으로','유적 탐험에서 생환',x=>returnedRuins(x).length,1),
    milestone('relic','life','rare','잊힌 시대의 유산','유물을 확보하고 지상으로 귀환',uniqueRelics,1),
    feat('deepRuin','life','legendary','심연에서 돌아온 자','유적 최심층을 탐험하고 생환',x=>returnedRuins(x).some(r=>r.depth>=3)),
    milestone('ruin5','life','heroic','돌아오는 길을 아는 자','유적에서 5회 생환',x=>returnedRuins(x).length,5),
    milestone('relic10','life','legendary','유물 수집가','서로 다른 유물 10종을 가져와 생환',uniqueRelics,10),
    milestone('relic25','life','mythic','잊힌 문명의 계승자','서로 다른 유물 25종을 가져와 생환',uniqueRelics,25),
    milestone('ruinAllThemes','life','mythic','일곱 갈래의 심연','7가지 유적 테마를 탐험하고 각각 생환',visitedThemes,7),

    // 전투 — 훈련 전투를 제외한 결과 기록.
    milestone('firstVictory','combat','common','첫 승리','실제 전투에서 1회 승리',wins,1),
    milestone('tenVictories','combat','uncommon','단련된 손','한 삶에서 실제 전투 10회 승리',wins,10),
    milestone('win25','combat','rare','싸움에 익숙한 자','실제 전투 25회 승리',wins,25),
    milestone('win50','combat','heroic','백전의 전조','실제 전투 50회 승리',wins,50),
    milestone('win100','combat','legendary','백전노장','실제 전투 100회 승리',wins,100),
    milestone('win200','combat','mythic','전장을 걷는 전설','실제 전투 200회 승리',wins,200),
    milestone('firstLoss','combat','common','쓰라린 교훈','전투 패배 후 생존',battleMetric('survivedLosses'),1),
    milestone('firstEscape','combat','common','전략적 후퇴','전투 도주 후 생존',battleMetric('survivedEscapes'),1),
    milestone('streak3','combat','uncommon','연전연승','3연승 달성',battleMetric('bestStreak'),3),
    milestone('streak10','combat','rare','멈추지 않는 기세','10연승 달성',battleMetric('bestStreak'),10),
    milestone('streak25','combat','legendary','연승의 기록','25연승 달성',battleMetric('bestStreak'),25),
    milestone('streak50','combat','mythic','꺾이지 않는 의지','50연승 달성',battleMetric('bestStreak'),50),
    milestone('fullHpWin','combat','rare','완벽한 마무리','전투 종료 시 전투 체력 100%로 승리',battleMetric('fullHpWins'),1),
    milestone('fullHp10','combat','heroic','빈틈없는 전투','전투 체력 100%로 10회 승리',battleMetric('fullHpWins'),10),
    milestone('clutchWin','combat','rare','한 걸음의 기적','전투 체력 10% 이하로 승리',battleMetric('clutchWins'),1),
    milestone('clutch5','combat','legendary','사선을 넘어서','전투 체력 10% 이하로 5회 승리',battleMetric('clutchWins'),5),
    milestone('unarmedWin','combat','uncommon','두 주먹','맨손 상태로 전투 승리',battleMetric('unarmedWins'),1),
    milestone('unarmed10','combat','heroic','맨손의 달인','맨손 상태로 10회 승리',battleMetric('unarmedWins'),10),
    milestone('enemy10','combat','rare','다양한 적수','서로 다른 적 10종을 제압',x=>x.life?.battleAchievements?.enemyIds?.length||0,10),
    milestone('enemy25','combat','heroic','전투 도감','서로 다른 적 25종을 제압',x=>x.life?.battleAchievements?.enemyIds?.length||0,25),
    milestone('enemy50','combat','legendary','도시의 사냥꾼','서로 다른 적 50종을 제압',x=>x.life?.battleAchievements?.enemyIds?.length||0,50),
    milestone('strongWin','combat','heroic','거대한 벽','최대 전투 체력 1,000 이상인 적에게 승리',battleMetric('strongWins'),1),
    milestone('bossWin','combat','legendary','벽을 넘어','최대 전투 체력 2,500 이상인 적에게 승리',battleMetric('bossWins'),1),
    milestone('boss10','combat','mythic','괴물들의 악몽','최대 전투 체력 2,500 이상인 적에게 10회 승리',battleMetric('bossWins'),10),

    // 해결사 — 일반 의뢰, 등급, 협회 및 전용 의뢰. 팀의 대리 수행은 별도 업적으로 둔다.
    feat('license','fixer','common','해결사의 길','해결사 자격 취득',x=>!!x.life?.social?.license),
    milestone('firstContract','fixer','common','첫 의뢰','해결사 의뢰 1건 성공',x=>achievedContracts(x).length,1),
    milestone('tenContracts','fixer','uncommon','신뢰의 증명','한 삶에서 해결사 의뢰 10건 성공',x=>achievedContracts(x).length,10),
    milestone('contracts30','fixer','rare','일 잘하는 해결사','직접 의뢰 30건 성공',x=>personalContracts(x).length,30),
    milestone('contracts60','fixer','heroic','믿고 맡기는 이름','직접 의뢰 60건 성공',x=>personalContracts(x).length,60),
    milestone('contracts100','fixer','legendary','도시의 의뢰인들','직접 의뢰 100건 성공',x=>personalContracts(x).length,100),
    milestone('contracts200','fixer','mythic','끝없는 계약서','직접 의뢰 200건 성공',x=>personalContracts(x).length,200),
    feat('gradeSeven','fixer','uncommon','한 사람 몫','7급 이상 도달',x=>!!x.life?.social?.license&&x.grade<=7),
    feat('gradeFive','fixer','rare','거리의 실력자','5급 이상의 해결사 도달',x=>!!x.life?.social?.license&&x.grade<=5),
    feat('gradeThree','fixer','heroic','이름이 알려지다','3급 이상 도달',x=>!!x.life?.social?.license&&x.grade<=3),
    feat('gradeOne','fixer','legendary','정점에 가까이','1급 해결사 도달',x=>!!x.life?.social?.license&&x.grade<=1),
    feat('color','fixer','mythic','색을 부여받은 자','특색 해결사 이명 획득',x=>!!x.life?.fixer?.colorTitle),
    ...[[0,'흔적의 끝'],[1,'당신의 방패'],[2,'진실을 찾아서'],[3,'잃어버린 물건'],[4,'발자취를 따라'],[5,'검의 약속'],[6,'그림자 속 계약'],[7,'지하로 향하는 길']].map(([type,name])=>
        milestone('contractType'+type,'fixer',type>=5?'rare':'uncommon',name,fixerTypes[type][0]+' 의뢰 5건 직접 성공',x=>wonContracts(x,c=>c.type===type),5)),
    milestone('allContractTypes','fixer','heroic','만능 해결사','8가지 의뢰 유형을 각각 1건 이상 직접 성공',x=>new Set(personalContracts(x).map(c=>c.type).filter(t=>Number.isInteger(t)&&t>=0&&t<8)).size,8),
    milestone('nightmare','fixer','heroic','악몽을 해결하다','도시 악몽 이상 의뢰 1건 직접 성공',x=>wonContracts(x,c=>c.d>=4),1),
    milestone('starContract','fixer','legendary','별을 떨어뜨리다','도시의 별 의뢰 1건 직접 성공',x=>wonContracts(x,c=>c.d===5),1),
    milestone('starContract10','fixer','mythic','별이 사라진 하늘','도시의 별 의뢰 10건 직접 성공',x=>wonContracts(x,c=>c.d===5),10),
    feat('officeMember','fixer','common','명함 한 장','사무소에 가입',member('office')),
    feat('officeHead','fixer','rare','내 이름의 사무소','사무소 운영자로 직원 고용',x=>!!x.life?.management?.boss&&(x.life.management.staff||[]).length>0),
    milestone('officeStaff5','fixer','heroic','함께 일하는 사람들','소속 직원 5명 이상 고용',x=>x.life?.management?.staff?.length||0,5),
    milestone('delegated10','fixer','heroic','믿고 맡기다','직원만 파견한 의뢰 10건 성공',x=>achievedContracts(x).filter(c=>Array.isArray(c.team)&&c.team.length&&!c.team.includes('self')).length,10),
    feat('associationJoin','fixer','rare','스카웃 제안','협회 가입',assoc),
    ...[['assoc_zwei','당신을 지키는 방패'],['assoc_shi','침묵의 계약'],['assoc_cinq','결투의 명예'],['assoc_liu','불꽃의 전열']].map(([id,name])=>feat(id+'Join','fixer','rare',name,associationCatalog[id].name+' 가입',member(id))),
    feat('sectionFour','fixer','heroic','중심 전력','협회 4과 이상 진입',section(4)),
    feat('sectionTwo','fixer','legendary','협회의 선봉','협회 2과 이상 진입',section(2)),
    feat('firstSection','fixer','legendary','협회의 최정예','협회 1과 진입',section(1)),
    feat('sectionHead','fixer','heroic','책임의 자리','협회 부장 취임',section(6,true)),
    feat('firstHead','fixer','mythic','최정예의 지휘관','협회 1과 부장 취임',section(1,true)),
    feat('quarterSalary','fixer','uncommon','첫 월급','협회 분기 급여 수령',x=>!!x.life?.associationSalaryLast),
    milestone('escortWin','fixer','rare','무사한 귀환','전담 보호 의뢰 1건 성공',x=>wonContracts(x,c=>c.zweiEscort),1),
    milestone('escortPerfect','fixer','heroic','흠 없는 보호','전담 보호 성공 시 의뢰인 체력 최대치 유지',x=>wonContracts(x,c=>c.zweiEscort&&c.zweiClientMaxHp>0&&c.zweiClientHp===c.zweiClientMaxHp),1),
    milestone('shiWin','fixer','rare','침묵 속의 일격','시 협회 전용 암살 의뢰 1건 성공',x=>wonContracts(x,c=>c.shiAssassination),1),
    milestone('duelNonlethal','fixer','rare','명예로운 승부','섕크 협회 생결 1건 승리',x=>wonContracts(x,c=>c.cinqMode==='nonlethal'),1),
    milestone('duelLethal','fixer','heroic','검에 건 목숨','섕크 협회 생사결 1건 승리',x=>wonContracts(x,c=>c.cinqMode==='lethal'),1),
    milestone('liuWin','fixer','rare','전우와 함께','리우 집단 전투 의뢰 1건 성공',x=>wonContracts(x,c=>c.liuGroup),1),
    milestone('liuPerfect','fixer','heroic','모두의 귀환','리우 집단 전투에서 아군 전원 생존 및 의뢰 성공',x=>wonContracts(x,c=>c.liuReport?.total>0&&c.liuReport.allies===c.liuReport.total),1),

    // 손가락 — 실제 구현된 직위(엄지 언더보스, 검지 신탁대행자, 중지 큰형님/누님, 약지 마에스트로).
    feat('fingerThumb','finger','common','위계의 첫걸음','엄지 가입',member('thumb')),
    feat('fingerIndex','finger','common','첫 번째 지령','검지 가입',member('index')),
    feat('fingerMiddle','finger','common','새로운 가족','중지 가입',member('middle')),
    feat('fingerRing','finger','common','예술의 문턱','약지 가입',member('ring')),
    feat('thumbCapo','finger','rare','명령하는 자리','엄지 카포 승진',rank('thumb',1)),
    milestone('thumbSpecialOne','finger','heroic','상부의 신임','엄지 특별 명령 1건 완수',x=>x.life?.thumbOrders?.completed?.length||0,1),
    milestone('thumbSpecialAll','finger','legendary','위계의 증명','엄지 특별 명령 3종 완수',x=>x.life?.thumbOrders?.completed?.length||0,3),
    feat('thumbUnderboss','finger','mythic','언더보스','엄지 언더보스 승계',rank('thumb',2)),
    milestone('directiveOne','finger','uncommon','지령대로','지령 1회 성공',directiveWins,1),
    milestone('directive10','finger','rare','종이에 적힌 뜻','지령 10회 성공',directiveWins,10),
    milestone('directive30','finger','heroic','의심 없는 수행','지령 30회 성공',directiveWins,30),
    milestone('directive60','finger','legendary','수행의 길','지령 60회 성공',directiveWins,60),
    feat('indexProxy','finger','legendary','대행자','검지 대행자 승진',rank('index',1)),
    feat('indexOracle','finger','mythic','신탁대행자','검지 신탁대행자 승진',rank('index',2)),
    milestone('revengeOne','finger','uncommon','가족의 원한','앙갚음 1회 완료',x=>x.life?.revenge?.done?.length||0,1),
    milestone('revenge10','finger','rare','장부의 기록','앙갚음 10회 완료',x=>x.life?.revenge?.done?.length||0,10),
    milestone('revenge30','finger','heroic','잊지 않는 가족','앙갚음 30회 완료',x=>x.life?.revenge?.done?.length||0,30),
    feat('middleBigSibling','finger','rare','아우들을 이끌다','중지 큰아우 승진',rank('middle',1)),
    feat('middleSmallBoss','finger','heroic','가족의 기둥','중지 작은형님 또는 작은누님 승진',rank('middle',2)),
    milestone('grudge120','finger','legendary','원한의 각인','중지 원한 점수 120점 달성',x=>x.life?.revenge?.points||0,120),
    feat('middlePilgrimage','finger','legendary','의리 순례','의리 순례 완료',x=>!!x.life?.pilgrimage?.completed),
    feat('middleBoss','finger','mythic','가족의 정점','중지 큰형님 또는 큰누님 승진',rank('middle',3)),
    feat('ringSchool','finger','uncommon','나만의 예술','약지 유파 선택',x=>Object.hasOwn(ringSchools,x.life?.ring?.school)),
    milestone('ringWork','finger','uncommon','첫 작품','범작 이상 작품 1개 제작',x=>ringWorks(x).filter(w=>['범작','수작','명작'].includes(w.grade)).length,1),
    milestone('ringMasterpiece','finger','rare','걸작의 탄생','명작 1개 제작',masterpieces,1),
    milestone('ringMasterpieces5','finger','legendary','명작의 전시장','명작 5개 제작',masterpieces,5),
    feat('ringDocent','finger','heroic','도슨트','약지 도슨트 승진',rank('ring',1)),
    feat('ringLifeWork','finger','legendary','인생을 담은 작품','약지 인생작 완성',x=>!!x.life?.ring?.lifeWork?.complete),
    feat('ringMaestro','finger','mythic','마에스트로','약지 마에스트로 승진',rank('ring',2)),
    feat('pinkyStar','finger','legendary','별의 이름을 잇다','소지의 별 계승',x=>Object.hasOwn(starProfiles,x.life?.pinky?.star)),
    milestone('pinkyMission','finger','legendary','낙인의 부름','소지 임무 1회 성공',x=>x.life?.pinky?.missions||0,1),
    milestone('pinky5','finger','mythic','별의 의무','소지 임무 5회 성공',x=>x.life?.pinky?.missions||0,5),
];

// 전투가 끝나고 결과를 확정할 때만 호출. 이전 저장은 누적 승수만 유지하며 새 지표는 0부터 시작.
function recordBattleAchievement(b) {
    if (b.training || !['win','lose','escape'].includes(b.done)) return;
    const a = s.life.battleAchievements ??= {};
    const increment = k=>a[k]=(a[k]||0)+1;
    if (b.done !== 'win') {a.streak=0;return;}
    s.life.battleWins=(s.life.battleWins||0)+1;
    increment('streak');a.bestStreak=Math.max(a.bestStreak||0,a.streak);
    a.enemyIds ??= [];
    if (!a.enemyIds.includes(b.id)) a.enemyIds.push(b.id);
    if (b.p.max>0 && b.p.hp>=b.p.max) increment('fullHpWins');
    if (b.p.max>0 && b.p.hp>0 && b.p.hp/b.p.max<=.1) increment('clutchWins');
    if (b.weapons?.length===1 && b.weapons[0]==='unarmed') increment('unarmedWins');
    if (b.q.max>=1000) increment('strongWins');
    if (b.q.max>=2500) increment('bossWins');
}

function recordBattleSurvival(b) {
    if (b.training || s.ending || s.hp<=0 || b.ruinBattle) return;
    if (!['lose','escape'].includes(b.done)) return;
    const a=s.life.battleAchievements??={};
    const k=b.done==='lose'?'survivedLosses':'survivedEscapes';
    a[k]=(a[k]||0)+1;
}
