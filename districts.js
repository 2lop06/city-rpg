// Only implemented districts are selectable. Future districts own their encounter pools and rules.
const districts={11:{name:'K사',backstreet:['kCourier','kClinic'],nest:['kCheckpoint','kSupply'],rules:{}}};
const playableDistricts=()=>Object.keys(districts).map(Number);
function normalizeDistrict(){if(!districts[s.region]){s.region=11;s.zones.area='backstreet';}s.destination=null;s.travel=0;s.unlocked=[s.region];}
function districtPool(){return districts[s.region][s.zones.area==='nest'?'nest':'backstreet'];}
events.push(
{id:'kCourier',title:'녹색 상자의 배달',story:'K사 구역의 뒷골목. 진료소로 향하는 보급품을 옮길 사람이 필요하다는 공고가 붙어 있다.',choices:[{text:'배달을 돕는다',activity:15,fx:{money:2300,xp:12},result:'진료소에 물자를 전달했다.'},{text:'지나간다',activity:5,result:'골목을 따라 걸었다.'}]},
{id:'kClinic',title:'골목의 진료소',story:'작은 진료소 앞에 부상자들이 줄을 서 있다. 직원은 부족한 붕대를 정리하고 있다.',choices:[{text:'정리를 돕는다',activity:15,fx:{money:1500,item:'med'},result:'직원이 보수와 회복제를 건넸다.'},{text:'떠난다',activity:5,result:'길을 계속 걸었다.'}]},
{id:'kCheckpoint',title:'보급 시설의 검문',story:'K사 보급 시설 앞에서 출입 허가를 확인하고 있다.',choices:[{text:'허가를 제시한다',activity:5,result:'검문을 통과했다.'}]},
{id:'kSupply',title:'보급 창고의 일손',story:'창고에서 의료 물자 목록을 대조할 단기 인력을 구한다.',choices:[{text:'일을 맡는다',activity:20,fx:{money:3400,xp:15},result:'물자 목록을 정리했다.'},{text:'거절한다',activity:5,result:'창고를 떠났다.'}]});
