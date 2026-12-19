// ============================================================
// skill-presets.js — 현재 장비/적의 스킬 설계
// 숫자는 초기 밸런스. 기존 장비를 리워크하려면 해당 ID의 스킬을 수정.
// 기존 지급 장비는 직위 성장에 맞춰 balance.js / uniforms.js에서 재생성.
// ============================================================

const skillK = (keyword,power,count=1,extra={})=>({keyword,power,count,...extra});

// 일반 무기 / 공방 무기. 기본 공격 자체의 수치는 그대로 유지한다.
const workshopSkillPresets = {
    knife: combatSkill({
        name:'급소 찌르기',cd:6,firstDelay:0,
        trigger:{event:'hit',every:5,weapon:'own'},
        description:'이 단검으로 다섯 번째 명중마다 빠른 추가 찌르기.',
        effects:[{type:'damage',damageType:'관통',multiplier:1.8,keywordRules:[skillK('출혈',2,1)]}]
    }),
    blade: combatSkill({
        name:'연속 절단',cd:6,trigger:'timer',
        description:'세 차례 베기. 타격마다 출혈을 부여한다.',
        effects:[{type:'damage',damageType:'참격',amount:8,hits:3,interval:.18,keywordRules:[skillK('출혈',1,1)]}]
    }),
    hammer: combatSkill({
        name:'분쇄',cd:8,firstDelay:1,trigger:{event:'timer'},
        condition:{targetKeyword:{keyword:'진동',power:8,count:1}},
        description:'진동 위력 8 이상인 적에게 진폭을 동반한 중량 타격.',
        windup:.45,lockAttack:true,
        effects:[{type:'damage',damageType:'타격',amount:38,keywordRules:[skillK('진동',4,2),{burst:true}]}]
    }),
    fire: combatSkill({
        name:'열 폭발',cd:7,trigger:'timer',
        description:'화상 위력 5 이상이라면 추가 피해를 주고 화상을 남긴다.',
        effects:[{type:'damage',damageType:'참격',amount:22,
            onHit:[{type:'damage',damageType:'참격',amount:8,when:{targetKeyword:{keyword:'화상',power:5}},scale:false},{type:'keywords',rules:[skillK('화상',4,2)]}]}]
    }),
    shock: combatSkill({
        name:'과전류',cd:7,firstDelay:0,trigger:'timer',
        costs:[{resource:'power',keyword:'충전',amount:6}],
        description:'충전 6을 방출해 타격하고, 명중 시 적을 경직시킨다.',
        effects:[{type:'damage',damageType:'타격',amount:32,onHit:[{type:'stun',seconds:1}]}]
    }),
    rapier: combatSkill({
        name:'관통 연격',cd:5,firstDelay:2,trigger:{event:'crit',weapon:'own'},
        description:'치명타 직후 두 번 찌르고, 호흡을 회복한다.',
        effects:[{type:'damage',damageType:'관통',amount:10,hits:2,interval:.12,keywordRules:[skillK('파열',2,1)]},
            {type:'keywords',rules:[skillK('호흡',2,2)]}]
    }),
    mind: combatSkill({
        name:'정신 파동',cd:7,trigger:'timer',
        description:'타격 명중 시 상대 SP 8 감소, 침잠을 부여한다.',
        effects:[{type:'damage',damageType:'타격',amount:18,keywordRules:[skillK('침잠',5,2)],onHit:[{type:'spirit',target:'enemy',amount:-8}]}]
    }),
    syncBlade: combatSkill({
        name:'동조 진폭',cd:6,firstDelay:0,trigger:{event:'hit',every:4,weapon:'own'},
        description:'네 번 명중마다 진동을 추가하고 폭발시킨다.',
        effects:[{type:'keywords',rules:[skillK('진동',3,1),{burst:true}]}]
    }),
    neuralKnife: combatSkill({
        name:'신경 자극',cd:7,firstDelay:0,trigger:{event:'hit',every:6,weapon:'own'},
        description:'신경 접속을 가속해 2.5초간 공속 25% 증가.',
        effects:[{type:'buff',name:'신경 가속',duration:2.5,mods:{speed:1.25}}]
    }),
    impactCannon: combatSkill({
        name:'충격 압축',cd:10,trigger:'manual',
        windup:.8,lockAttack:true,
        description:'0.8초 조준 후 강력한 타격. 준비 중 경직되면 취소된다.',
        effects:[{type:'damage',damageType:'타격',multiplier:1.7,keywordRules:[skillK('진동',6,2),{burst:true}],
            onHit:[{type:'gauge',target:'enemy',amount:-.45}]}]
    }),
    powerBlade: combatSkill({
        name:'동력 과부하',cd:8,firstDelay:0,trigger:'timer',
        costs:[{resource:'power',keyword:'충전',amount:10}],
        description:'충전 10을 소모하여 4초간 공격력·공격 속도 강화.',
        effects:[{type:'buff',name:'동력 과부하',duration:4,mods:{attack:1.18,speed:1.15}}]
    }),
    bioBlade: combatSkill({
        name:'생체 응집',cd:7,firstDelay:0,trigger:{event:'hit',weapon:'own',every:4},
        condition:{selfHpBelow:.7},
        description:'체력 70% 이하에서 네 번째 명중마다 방금 준 피해의 40% 회복.',
        effects:[{type:'heal',lastDamageRatio:.4}]
    }),
    marketAxe: combatSkill({
        name:'추가 절개',cd:6,firstDelay:0,trigger:{event:'hit',weapon:'own',every:3},
        condition:{targetKeyword:{keyword:'출혈',power:4}},
        description:'출혈 위력 4 이상인 대상에게 추가 절개.',
        effects:[{type:'damage',damageType:'참격',multiplier:.75,keywordRules:[skillK('출혈',2,1)]}]
    }),
    marketSpear: combatSkill({
        name:'선제 관통',cd:12,maxUses:1,trigger:'start',
        description:'교전 시작 즉시 관통 공격, 명중 시 상대 공격 준비 30% 감소.',
        effects:[{type:'damage',damageType:'관통',multiplier:1.15,keywordRules:[skillK('파열',3,1)],onHit:[{type:'gauge',target:'enemy',amount:-.3}]}]
    }),
    marketSabre: combatSkill({
        name:'반보 베기',cd:6,firstDelay:0,trigger:{event:'evade'},
        description:'회피 직후 빠른 반격. 회피 수단과 조합하면 효과적.',
        effects:[{type:'damage',damageType:'참격',multiplier:1.5,keywordRules:[skillK('출혈',2,1)]}]
    }),
    marketMace: combatSkill({
        name:'방호 파쇄',cd:8,trigger:'timer',
        description:'상대 보호막을 깎은 뒤 타격. 보호막이 없으면 바로 타격한다.',
        effects:[{type:'resource',resource:'shield',target:'enemy',amount:-20},
            {type:'damage',damageType:'타격',multiplier:1.1}]
    }),
    marketMaul: combatSkill({
        name:'중량 강타',cd:10,trigger:'manual',windup:.65,lockAttack:true,
        description:'무거운 한 방. 진동폭발과 공격 준비 감소를 동반.',
        effects:[{type:'damage',damageType:'타격',multiplier:1.5,keywordRules:[{burst:true}],onHit:[{type:'gauge',target:'enemy',amount:-.5}]}]
    }),
    marketNeedle: combatSkill({
        name:'정밀 천공',cd:7,trigger:{event:'hit',every:5,weapon:'own'},firstDelay:0,
        condition:{targetKeyword:{keyword:'파열',power:5,count:1}},
        description:'파열을 활용한 정밀 관통. 명중 시 기존 파열을 한 차례 발동.',
        effects:[{type:'damage',damageType:'관통',multiplier:1.1,triggerKeywords:['파열'],critical:true}]
    }),
    charm: combatSkill({
        name:'응급 차폐',cd:12,firstDelay:0,maxUses:1,
        trigger:'timer',condition:{selfHpBelow:.4},
        description:'HP 40% 이하, 전투당 1회. 보호막 18과 SP 8 회복.',
        effects:[{type:'shield',amount:18},{type:'spirit',amount:8}]
    }),
    lens: combatSkill({
        name:'재조준',cd:8,firstDelay:0,trigger:{event:'miss'},
        description:'공격 실패 직후 3초간 명중률 +15%p.',
        effects:[{type:'buff',name:'재조준',duration:3,mods:{accuracy:.15}}]
    }),
    reflex: combatSkill({
        name:'기동 반사',cd:10,firstDelay:2,trigger:'timer',condition:{selfHpBelow:.65},
        description:'체력 65% 이하에서 3초 동안 다음 직접 공격 한 차례 회피.',
        effects:[{type:'evade',count:1,duration:3}]
    }),
    armor: combatSkill({
        name:'긴급 방호',cd:10,firstDelay:0,trigger:'timer',condition:{selfHpBelow:.5},
        description:'HP 50% 이하: 보호막 25 및 3초간 받는 피해 10% 감소.',
        effects:[{type:'shield',amount:25},{type:'buff',name:'긴급 방호',duration:3,mods:{damageTaken:.9}}]
    }),
    egoCore: combatSkill({
        name:'의지의 일격',cd:8,trigger:'manual',
        costs:[{resource:'sp',amount:12}],
        description:'정신력 12 소모. 기본 타격 피해 30(내성 적용), 명중 시 정신력 4 회복.',
        effects:[{type:'damage',amount:30,legacyFixed:true,onHit:[{type:'spirit',amount:4}]}]
    })
};
for(const [id,k] of Object.entries(workshopSkillPresets)) if(gear[id])gear[id].skill=k;

// 동일 장비에 여러 스킬을 넣는 실사용 예: 단일 스킬과 독립 쿨다운.
gear.marketSabre.skills=[combatSkill({
    key:'step',name:'회피 보법',cd:10,trigger:'manual',firstDelay:0,
    description:'4초 이내 다음 직접 공격 한 차례 회피.',
    effects:[{type:'evade',count:1,duration:4}]
})];

// 엄지는 기존 25% 사격 DPS 예산 유지. 총기의 차이를 발사 방식으로 표현.
function makeThumbSkill(id,cd,damage) {
    const hits=id==='thumbCarbine'?3:id==='thumbRifle'?2:1;
    return combatSkill({
        name:'제식 사격',cd,trigger:'timer',
        windup:id==='thumbHeavy'?.6:0,lockAttack:id==='thumbHeavy',
        description:(hits>1?hits+'연발':'단발')+' · 총 기본 관통 피해 '+damage+(id==='thumbHeavy'?' · 조준 후 명중 시 공격 준비 감소':''),
        effects:[{type:'damage',damageType:'관통',amount:damage/hits,hits,interval:.17,
            onHit:id==='thumbHeavy'?[{type:'gauge',target:'enemy',amount:-.3}]:[]}]
    });
}
function makeDirectiveSkill(max) {
    return combatSkill({
        name:'지령',cd:5,maxUses:max,trigger:'timer',
        description:'전투 중 최대 '+max+'회 · 발동마다 해당 무기 공격력 25% 누적 증가.',
        effects:[{type:'directive',amount:.25}]
    });
}
for(const id of oracleIds)gear[id].skill=makeDirectiveSkill(5);

function makeChainSkill(c) {
    return combatSkill({
        name:'반격',cd:5,firstDelay:5,trigger:{event:'damaged',source:'any'},
        description:'특수 슬롯 장착 중 직접 피격 시 반격. 기본 타격 '+c.atk*4+' 및 출혈.',
        effects:[{type:'damage',amount:c.atk*4,damageType:'타격',keywordRules:[skillK('출혈',c.counter,2)]}]
    });
}
function makeStarSkill(id,damage) {
    const p=starProfiles[id], base={name:p[6],cd:p[7],trigger:'timer'};
    if(id==='starWisdom')return combatSkill({...base,description:'상대 파열을 한 차례 발동하고 추가 부여하는 관통 일격.',
        effects:[{type:'damage',damageType:p[3],amount:damage,triggerKeywords:['파열'],keywordRules:[skillK('파열',5,2)]}]});
    if(id==='starForce')return combatSkill({...base,trigger:'manual',windup:.65,lockAttack:true,description:'중량 타격 후 진동폭발. 준비 중 경직으로 중단 가능.',
        effects:[{type:'damage',damageType:p[3],amount:damage,keywordRules:[skillK('진동',5,2),{burst:true}]}]});
    if(id==='starSpeed')return combatSkill({...base,trigger:{event:'crit',weapon:'own'},firstDelay:1,description:'치명타 명중 시 두 번의 연격과 호흡/공속 강화.',
        effects:[{type:'damage',damageType:p[3],amount:damage/2,hits:2,interval:.15},{type:'keywords',rules:[skillK('호흡',3,2)]},{type:'buff',name:'질풍',duration:2,mods:{speed:1.15}}]});
    return combatSkill({...base,description:'화광 타격 후 화상 위력 5, 횟수 2 부여.',
        effects:[{type:'damage',damageType:p[3],amount:damage,keywordRules:[skillK('화상',5,2)]}]});
}
for(const id of Object.keys(starProfiles))gear[id].skill=makeStarSkill(id,starProfiles[id][8]);

// 순례 보스의 핵심 액티브를 동일 엔진으로 구현. 기존 고유 패시브/회피 반격은 enemy-skills.js 유지.
const bossSkillPresets = {
    pilgrimage_enemy_0:[combatSkill({
        name:'분출',cd:5,trigger:'timer',description:'화염 타격과 화상 부여.',
        effects:[{type:'damage',multiplier:1.8,damageType:'타격',keywordRules:[skillK('화상',5,2)]}]
    })],
    pilgrimage_enemy_1:[combatSkill({
        name:'공성추',cd:6,windup:.4,lockAttack:true,trigger:'timer',description:'공성 타격과 진동폭발, 이후 2초간 냉각.',
        effects:[{type:'damage',multiplier:2.5,damageType:'타격',keywordRules:[skillK('진동',8,2),{burst:true}]},{type:'recovery',seconds:2}]
    })],
    pilgrimage_enemy_2:[
        combatSkill({key:'voice',name:'익숙한 목소리',cd:3,trigger:'timer',description:'상대 정신력 10 감소.',effects:[{type:'spirit',target:'enemy',amount:-10}]}),
        combatSkill({key:'name',name:'잊혀진 이름',cd:5,trigger:'timer',description:'타격 및 침잠 부여.',effects:[{type:'damage',multiplier:1.5,keywordRules:[skillK('침잠',5,2)]}]}),
        combatSkill({key:'final',name:'너도 잊혀질 것이다',cd:3,firstDelay:0,trigger:'timer',priority:10,condition:{targetSpBelow:0},description:'상대 SP 0일 때 강한 공격 후 상대 SP 30 회복.',
            effects:[{type:'damage',multiplier:3.5},{type:'spirit',target:'enemy',amount:30}]})
    ],
    pilgrimage_enemy_3:[combatSkill({
        name:'사선 베기',cd:5,trigger:'timer',description:'세 차례 참격과 출혈 부여.',
        effects:[{type:'damage',damageType:'참격',multiplier:.65,hits:3,interval:.22,keywordRules:[skillK('출혈',2,1)]}]
    })],
    pilgrimage_enemy_4:[combatSkill({
        name:'포식',cd:6,trigger:'timer',description:'명중하면 실제 피해의 절반 HP 회복.',
        effects:[{type:'damage',multiplier:1.8,onHit:[{type:'heal',lastDamageRatio:.5}]}]
    })]
};
for(const [id,list] of Object.entries(bossSkillPresets))if(enemies[id])enemies[id].skills=list;
