// 사건 데이터: 새 사건은 이 배열에 추가한다.
const events = [
{id:'alley', regions:['backstreet','market'], title:'골목길의 불청객', story:'비가 내린다. 사무소로 돌아가던 당신은 골목 안쪽에서 희미한 신음 소리를 들었다.\n쓰레기 더미 옆에 쓰러진 남자가 피 묻은 가방을 움켜쥐고 있다.', choices:[
{text:'남자를 돕는다.', result:'남자는 감사의 표시로 사례금을 건넸다.', effect:{hp:-5,money:3000}},
{text:'주변을 살펴본다.', require:{skill:'관찰력'}, result:'매복한 조직원을 발견했다. 당신은 남자를 데리고 다른 골목으로 빠져나왔다.',effect:{money:5000}},
{text:'가방을 빼앗는다.',battle:'thug',result:'골목에서 조직원이 모습을 드러냈다.', reward:{money:8000}},
{text:'무시하고 지나간다.',result:'당신은 발걸음을 재촉했다.'}]},
{id:'job',regions:['backstreet','market'],title:'작은 의뢰',story:'허름한 사무소의 직원이 서류를 건넨다. 분실된 물품을 되찾아 달라는 의뢰다.',choices:[{text:'의뢰를 수락한다.',battle:'thug',result:'물품을 훔친 조직원을 찾아냈다.',reward:{money:12000}},{text:'보수를 협상한다.',require:{skill:'협상력'},result:'다른 해결사를 소개해 주고 중개료를 받았다.',effect:{money:4000}},{text:'거절한다.',result:'직원은 서류를 거두었다.'}]},
{id:'shop',regions:['market'],title:'노점상',story:'노점상이 붕대와 약품을 진열해 두었다.',choices:[{text:'붕대를 산다. (3,000 안)',require:{money:3000},effect:{money:-3000,item:'붕대'},result:'붕대를 가방에 넣었다.'},{text:'떠난다.',result:'노점상을 지나쳤다.'}]},
{id:'night',regions:['backstreet','market'],title:'다가오는 밤',story:'뒷골목의 밤이 다가온다. 사람들은 서둘러 문을 잠근다.',choices:[{text:'숙소에 머문다. (5,000 안)',require:{money:5000},effect:{money:-5000,hp:25,mental:20},result:'안전한 방에서 잠시 휴식을 취했다.'},{text:'골목을 빠져나간다.',effect:{mental:-10},result:'불안한 마음으로 밝은 거리를 찾아 걸었다.'}]},
{id:'rumor',regions:['backstreet','market'],title:'소문',story:'한 행인이 인근 상점가의 위치를 알려준다.',choices:[{text:'길을 기억한다.',effect:{unlock:'market'},result:'지도에 상점가를 기록했다.'},{text:'지나친다.',result:'행인과 헤어졌다.'}]},
{id:'scrap',regions:['backstreet','market'],title:'버려진 물건',story:'폐기물 사이에서 쓸 만한 장비가 보인다.',choices:[{text:'물건을 챙긴다.',effect:{item:'붕대'},result:'포장된 붕대를 발견했다.'},{text:'그대로 둔다.',result:'다시 길을 걸었다.'}]}
];
const enemies={thug:{name:'뒷골목 조직원',hp:32,attack:9}};
const regions={backstreet:'9구 뒷골목',market:'9구 상점가'};
