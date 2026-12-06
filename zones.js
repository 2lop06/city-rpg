// District-local access. Permits are separate from map information.
function normalizeZones(){if(!s.zones)s.zones={area:s.life.background==='nest'?'nest':'backstreet',permits:s.life.background==='nest'?[s.region]:[]};}
function areaName(){return s.zones?.area==='nest'?'둥지':'뒷골목';}
function locationName(){return s.region+'구 '+areaName();}
function zoneReason(){return !safe()||s.battle||s.ending||s.life.reportQueue.length?'사건을 마친 뒤 이용할 수 있습니다.':s.destination?'구역 이동을 취소하거나 완료하세요.':'';}
function enterArea(area){if(zoneReason()||area===s.zones.area||area==='nest'&&!s.zones.permits.includes(s.region))return;s.zones.area=area;s.story=[locationName()+'에 들어섰다.'];s.phase='result';record(locationName()+' 이동');spendLife(5);page='story';}
function zonePanel(parent){const box=el('div',null,parent,'item-card');el('h3',locationName(),box);el('p',s.zones.permits.includes(s.region)?'이 구역의 둥지 출입 허가 보유':'이 구역의 둥지 출입 허가 없음',box);actionButton('둥지로 이동 · 활동량 +5',()=>enterArea('nest'),zoneReason()||(s.zones.area==='nest'?'현재 위치':!s.zones.permits.includes(s.region)?'출입 허가 필요':''),box);actionButton('뒷골목으로 이동 · 활동량 +5',()=>enterArea('backstreet'),zoneReason()||(s.zones.area==='backstreet'?'현재 위치':''),box);if(!s.zones.permits.includes(s.region))actionButton('방문 허가 신청 · 5,000 안',()=>{if(zoneReason()||s.money<5000)return;s.money-=5000;s.zones.permits.push(s.region);record(s.region+'구 둥지 방문 허가 획득');},zoneReason()||(s.money<5000?'자금 부족':''),box);}
function zonePool(){return s.zones.area==='nest'?['nestMarket','nestInspection','nestWork','nestResearch','nestRest',...districtPool()]:['ambush','rest',...districtPool(),'backstreetTrade','backstreetNeighbor'];}
function zoneAffiliationAllowed(id){return id==='company'?s.zones.area==='nest':(id==='gang'||Object.hasOwn(fingers,id))?s.zones.area==='backstreet':true;}
events.push(
{id:'nestMarket',title:'상업 거리',story:'정돈된 상점가에서 상인이 물품 정리를 부탁한다.',choices:[{text:'일을 돕는다',fx:{money:2200,xp:10},activity:15,result:'보수를 받았다.'},{text:'거리를 둘러본다',activity:5,result:'상점가를 지나쳤다.'}]},
{id:'nestInspection',title:'정기 검문',story:'경비원이 방문 허가를 확인한다.',choices:[{text:'허가를 제시한다',activity:5,result:'검문을 통과했다.'}]},
{id:'nestWork',title:'기업의 단기 일자리',story:'사무 직원이 자료 정리를 부탁한다.',choices:[{text:'자료를 정리한다',fx:{money:3200,xp:15},activity:20,result:'업무를 마쳤다.'},{text:'거절한다',activity:5,result:'자리를 떠났다.'}]},
{id:'nestResearch',title:'봉인된 연구 시설',story:'연구 시설 앞에서 직원이 봉인된 서류의 운반을 제안한다.',choices:[{text:'서류를 운반한다',fx:{money:4500,sp:-8,xp:20},activity:20,result:'서류를 전달했지만 불길한 기분이 남았다.'},{text:'거절한다',activity:5,result:'시설에서 멀어졌다.'}]},
{id:'nestRest',title:'작은 휴식',story:'조용한 광장에 앉아 잠시 숨을 고른다.',choices:[{text:'휴식한다',fx:{hp:12,sp:18},activity:10,result:'마음이 한결 편안해졌다.'}]},
{id:'backstreetTrade',title:'골목의 노점',story:'노점상이 물건을 옮길 사람을 찾고 있다.',choices:[{text:'도와준다',fx:{money:1500,xp:10},activity:10,result:'작은 보수를 받았다.'},{text:'지나간다',activity:5,result:'길을 계속 걸었다.'}]},
{id:'backstreetNeighbor',title:'이웃의 식사',story:'주민이 남은 음식을 나누어 준다.',choices:[{text:'감사히 받는다',fx:{hp:8,sp:10},activity:5,result:'따뜻한 식사를 마쳤다.'}]});
for(let i=1;i<=25;i++)events.push({id:'nestDistrict'+i,title:i+'구 둥지의 일상',story:i+'구의 정돈된 거리에서 주민이 배달을 부탁한다.',choices:[{text:'배달을 돕는다',fx:{money:1800+i*100,xp:10},activity:15,result:'배달을 마쳤다.'},{text:'지나간다',activity:5,result:'거리를 계속 걸었다.'}]});
