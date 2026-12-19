// ============================================================
// player-weapons.js — 아군 무기 SVG와 손 좌표
// 무기별 SVG, (0,0) 손잡이 중심, 좌우 손 및 대형 양손 무기 끌기, 특수 사슬, 무기 미리보기.
// 제작용 안내: CREATOR_GUIDE.md 참고
// ============================================================

// Weapon art in local grip coordinates: (0,0) is the center of the fist.
// 무기 SVG 미리보기 목록. 새 무기를 marketWeaponRates에 등록하면 이 목록에도 포함된다.
const weaponArtIds = [...new Set([
    ...Object.keys(marketWeaponRates),
    'knife',
    'blade',
    'hammer',
    'fire',
    'shock',
    'rapier',
    'mind',
    'syncBlade',
    'neuralKnife',
    'impactCannon',
    'powerBlade',
    'bioBlade',
    'gradeWeapon1',
    'gradeWeapon2',
    'gradeWeapon3',
    'thumbMusket',
    'thumbCarbine',
    'thumbRifle',
    'thumbHeavy',
    'indexSword',
    'indexRapier',
    'indexGreat',
    'zweiHander',
    'shiKatana',
    'cinqRapier',
    'liuGloves','liuHanSword','liuGlaive','liuTwinSwords',
    'indexTwin',
    'loyaltyChain',
    'ringWeapon',
    'starWisdom',
    'starForce',
    'starSpeed',
    'starFlame',
    'caduceus',
    'thyrsus',
    'chrysolyre','ruinStillBlade','ruinNullEdge',...Object.keys(ruinWeaponRates),
    ...Object.keys(gear).filter(id=>gear[id].slot==='weapon'), 'unarmed'
])];

// 무기 ID별 SVG. switch에 case를 추가. 손잡이 중심 (0,0) 기준이며 기본 방향은 위쪽(-Y). 미등록 ID는 기본 검 모양.
function weaponArt(id, school = 'point') {
    const p = (d, f, e = '') => `<path d="${d}" fill="${f}" ${e}/>`;
    const line = (d, c, w = 1.4) => p(d, 'none', `stroke="${c}" stroke-width="${w}"`);
    const r = (x, y, w, h, f, rx = 1) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}"/>`;
    const gold = '#c9a56b', steel = '#bfcbd0', dark = '#30343e', purple = '#8052a7';
    const grip = (c = '#59453b') => r(-3,-7,6,14,c)+line('M-2 -5L2 -3M-2 -1L2 1M-2 3L2 5','#a1927e',.75)+r(-4,7,8,3,dark)+line('M-2 8H2','#a0a2a2',.65);
    const twoGrip = (c='#413a35')=>r(-3.2,-7,6.4,23,c)+line('M-2 -5L2 -2M-2 1L2 4M-2 7L2 10M-2 13L2 15','#918478',.85)+r(-5,15,10,4,dark);
    const sword = (l = 47, w = 6, c = steel, edge = '#eef1ed', guard = gold, handle = '#59453b') => (isTwoHandArt(id)?twoGrip(handle):grip(handle))
        +p(`M${-w} -8L${-w} ${-l+9}L0 ${-l}L${w} ${-l+9}L${w} -8Z`,c)
        +p(`M0 ${-l+2}L${w-1} ${-l+10}L${w-1} -10H0Z`,'#20242b','stroke="none" opacity=".25"')
        +line(`M${-w+1.5} -12V${-l+10}L0 ${-l+2}`,edge,.9)
        +line(`M0 ${-l+10}V-11`,edge,.8)+r(-w-3,-10,w*2+6,4,guard)+line(`M${-w-1} -9H${w+1}`,'#f4e4b4',.7);
    const chain = (c = purple) => Array.from(
        {length: 6},
        (_, i) => `<ellipse cx="${i*1.8}" cy="${-i*6}" rx="${i%2?3:5}" ry="5" transform="rotate(${i*8} ${i*1.8} ${-i*6})" fill="none" stroke="#17141f" stroke-width="4"/><ellipse cx="${i*1.8}" cy="${-i*6}" rx="${i%2?3:5}" ry="5" transform="rotate(${i*8} ${i*1.8} ${-i*6})" fill="none" stroke="${c}" stroke-width="2"/>`
    ).join('');
    const hammer = (c = steel, energy = gold) => (isTwoHandArt(id)?twoGrip():grip())+r(-3,-37,6,30,dark)+line('M-1 -31V-10','#848c94',.8)+p('M-16 -48L12 -48L17 -42L17 -31L-16 -31Z',c)+p('M-16 -48H12L17 -42H-11Z','#f5f1df','stroke="none" opacity=".25"')+r(-12,-45,4,11,energy)+r(8,-45,4,11,energy)+line('M-13 -32H14','#171b21',1.2);
    const gun = (l, w, bayonet = false, heavy = false) => grip() + p(`M-6 7L-9 19L-3 20L4 6L${w} -4L${w} -24L${-w} -24L${-w} -4Z`, '#713d39') + r(-w, -l, w * 2, l - 23, dark) + r(-w - 1, -l, w * 2 + 2, 5, gold) + r(-w - 1, -23, w * 2 + 2, 4, gold) + line('M-3 -19V-5',gold,1.3)+r(-w*.54,-l-4,w*1.08,5,'#292c32')+line(`M${-w+1} ${-l+7}V-25`,'#b7c0c5',.85)+p('M-3 -19H3V-11H-3Z','#737b80','stroke-width="1"')+p('M-3 4Q9 3 7 -5H3','none','stroke="#c1ae92" stroke-width="1.25"')+ (bayonet ? p(`M${w} -${l-6}L${w+6} -${l+13}L${w+8} -${l-1}L${w+3} -${l-8}Z`, steel): '') + (heavy ? r(-w - 4, -18, 4, 13, steel): '');
    const relic=gear[id];
    if(relic?.ruinShape){
        const t=ruinThemes[relic.ruinTheme], c=t.color, f=t.dark, d=relic.ruinDepth;
        const depthOrnaments=Array.from({length:d},(_,i)=>p(`M0 ${-20-i*8}l3 -3 -3 -3 -3 3Z`,c,'stroke-width=".8"')).join('');
        let core;
        switch(relic.ruinShape){
            case 'hammer': core=hammer(f,c)+r(-13,-45,26,3,c)+line('M0 -30V-10',c);
                if(d>=2)core+=p('M-18 -47L-23 -39L-17 -28H-12V-47ZM17 -47L23 -39L17 -28H12V-47Z',f,'stroke="'+c+'" stroke-width="1.4"');
                break;
            case 'spear': core=twoGrip(f)+r(-2,-48-d*6,4,43+d*6,f)+line('M-1 -46V-10',c,1.25)+p(`M0 -${65+d*5}L${6+d*2} -46L0 -40L${-6-d*2} -46Z`,c)+p(`M0 -${65+d*5}V-43L${6+d*2} -46Z`,f,'stroke="none" opacity=".7"');break;
            case 'staff': core=twoGrip(f)+r(-2,-48-d*4,4,41+d*4,c)+p('M0 -69L11 -56L0 -44L-11 -56Z',f,'stroke="'+c+'" stroke-width="2"')+p('M0 -64L5 -56L0 -49L-5 -56Z',c)+ (d>=2?line('M-6 -44Q-24 -59 0 -76Q24 -59 6 -44',c,1.4):'');break;
            case 'rapier': core=sword(57+d*4,2.8,f,c,c)+line('M-11 -10Q0 -22 11 -10',c,2.5)+(d>=2?line('M-10 -9Q-16 4 -5 11M10 -9Q16 4 5 11',c,1.5):'');break;
            case 'sabre': core=twoGrip(f)+p(`M-5 -8Q-20 -39 8 -${48+d*6}Q4 -29 6 -8Z`,f,'stroke="'+c+'" stroke-width="2"')+line(`M-2 -11Q-11 -32 8 -${48+d*6}`,c,1.1)+r(-9,-10,18,4,c);break;
            default: core=sword(49+d*5,5+d,f,c,c)+line('M-4 -16L3 -25L-3 -37L2 -46',c,2.2);
        }
        return core+depthOrnaments+(d===3?line('M-12 -12L-16 -3L-9 5M12 -12L16 -3L9 5',c,1.6):'');
    }
    switch (id)
    {
        case 'ruinStillBlade':
            return sword(57,5,'#4a6768','#bcf1e9','#628782','#393f41')+line('M-4 -20L2 -38L-2 -47','#b6ebd6',2);
        case 'ruinNullEdge':
            return sword(65,9,'#282d44','#f0ddb1','#a59b8b','#292a35')+p('M-5 -15L4 -32L-3 -45L0 -58L6 -39L-1 -27L5 -15Z','#c1a8df');
        case 'marketAxe':
        return grip() + r(-3, -38, 6, 31, dark) + p('M0 -42L16 -47L20 -28L0 -31Z', steel);
        case 'marketSpear':
        return twoGrip() + r(-2,-63,4,56,'#7b8085')+line('M-1 -58V-10','#c3c9c9',1)+p('M0 -76L7 -59L0 -51L-7 -59Z', steel);
        case 'marketSabre':
        return grip() + p('M-5 -8Q-15 -37 8 -53Q0 -30 5 -8Z', steel) + r(-9, -10, 18, 4, gold);
        case 'marketMace':
        return grip() + r(-3, -36, 6, 29, dark) + p('M-9 -45L9 -45L13 -34L0 -26L-13 -34Z', steel);
        case 'marketMaul':
        return hammer('#858e99', '#c4a36a');
        case 'marketNeedle':
        return sword(65, 3, '#718d9c', '#d4efff');
        case 'unarmed':
        return '';
        case 'knife':
        return sword(27, 4, '#969c9d', '#d5d7d2', '#77716a');
        case 'blade':
        return sword();
        case 'hammer':
        return hammer();
        case 'fire':
        return sword(49, 7, '#9d5140', '#ffb65b') + line('M-4 -15L2 -24L-2 -33L3 -42', '#ff9b43', 2);
        case 'shock':
        return grip() + r(-5, -39, 10, 31, dark) + r(-7, -44, 14, 13, steel) + line('M-4 -42L3 -36L-3 -32', '#72d7ff', 2);
        case 'rapier':
        return sword(54, 2, steel, '#fff') + p('M-10 -8Q0 4 10 -8', 'none', `stroke="${gold}" stroke-width="2.5"`);
        case 'mind':
        return grip() + r(-3, -33, 6, 25, dark) + p('M0 -50L10 -39L0 -28L-10 -39Z', '#74608f') + p('M0 -45L5 -39L0 -33L-5 -39Z', '#d5b5ef');
        case 'syncBlade':
        return sword(46, 7, dark, '#9bd6d8', '#788d92') + line('M-4 -13V-34L0 -39', '#71c7d3', 2);
        case 'neuralKnife':
        return sword(29, 5, dark, '#9be1df', '#7d9ca1') + r(-5, -3, 10, 5, '#528e96');
        case 'impactCannon':
        return gun(46, 11, false, true) + r(-8, -39, 16, 13, '#78848b') + line('M-5 -36H5', '#78d9f4', 2);
        case 'powerBlade':
        return sword(52, 7, '#475f76', '#b6edff', '#7299ac') + line('M-3 -13L3 -23L-3 -31L3 -41', '#7ce9ff', 2);
        case 'bioBlade':
        return sword(44, 7, '#84525c', '#e2a7a4', '#653942') + line('M-3 -13Q5 -26 -2 -40', '#d98086', 2);
        case 'gradeWeapon1':
        return sword(51, 7, '#aebdc3', '#f2f3e9', '#9d865c');
        case 'gradeWeapon2':
        return sword(55, 8, '#788d9c', '#e6f3ff', gold) + line('M-5 -13V-39', '#b6d7e6');
        case 'gradeWeapon3':
        return sword(88, 10, '#5c6878', '#f3e9c6', gold) + p('M-5 -14L0 -73L5 -14Z', '#d2b475');
        case 'thumbMusket':
        return gun(47, 5, true);
        case 'thumbCarbine':
        return gun(34, 6);
        case 'thumbRifle':
        return gun(55, 5);
        case 'thumbHeavy':
        return gun(51, 10, false, true);
        case 'indexSword':
        return sword(47, 5, '#d5d8d5', '#fff', gold);
        case 'indexRapier':
        return sword(55, 2, '#d5d8d5', '#fff', gold) + line('M-9 -8Q0 4 9 -8', gold, 2) + line('M-2 -19L3 -25L-2 -31', '#79828a', 2);
        case 'liuGloves':
        return p('M-8 -10L6 -11L10 -4L9 7L3 13L-8 10L-10 0Z','#713034','stroke-width="1.8"')
            +p('M-8 -10L5 -11L8 -7L6 -2H-7Z','#a97655','stroke-width="1.3"')
            +line('M-7 6L7 6M-6 9L4 10','#d59e62',1.3);
        case 'liuHanSword':
        case 'liuTwinSwords':
        return grip('#48272c')+p('M-5 -10L-6 -58L0 -75L6 -58L5 -10Z','#a4a5a6','stroke-width="1.7"')
            +p('M0 -73L5 -57L4 -11L0 -11Z','#676a70','stroke="none"')
            +line('M0 -62V-12','#efad70',1.5)+p('M-10 -12L0 -8L10 -12L8 -6H-8Z','#b38658','stroke-width="1.3"');
        case 'liuGlaive':
        return r(-3,-52,6,100,'#503136')+line('M-1 -46V43','#b67b53',1.2)
            +p('M-5 -48Q-15 -71 6 -109Q12 -88 20 -80Q13 -53 5 -43Z','#97989a','stroke-width="1.8"')
            +p('M-5 -48Q-15 -71 6 -109Q8 -84 14 -79Q9 -62 2 -51Z','#c0c2bd','stroke="none"')
            +line('M6 -102Q1 -80 -1 -56','#ee9a5b',1.7)
            +p('M-9 -48L9 -48L6 -40H-6Z','#aa784d','stroke-width="1.5"');
        case 'cinqRapier':
        // 손잡이 중심 0,0. 날은 좁고 길며 가드는 손 위가 아닌 검신과 손잡이 사이.
        return p('M-2.7 -10L-1.7 -72L0 -86L2 -72L2.7 -10Z','#b0c6d8','stroke-width="1.5"')
            + line('M0 -79V-12','#f0f7ff',.85)
            + r(-3,-7,6,15,'#283848')
            + p('M-5 9L-3 13H3L5 9L3 7H-3Z','#c5ad79','stroke-width="1.3"')
            + p('M-12 -10Q0 -15 12 -10L10 -6Q0 -3 -10 -6Z','#b9a170','stroke-width="1.4"')
            + line('M10 -8Q17 4 5 10M-9 -8Q-14 -2 -7 5','#c5ad79',2)
            + line('M-8 -9H8','#ead4a1',.9);
        case 'shiKatana':
        // Grip centered at 0,0; red curved blade with separate edge and tang.
        return r(-3.3,-15,6.6,30,'#252128') + r(-4,15,8,3,dark) + line('M-2 -13L2 -9M-2 -6L2 -2M-2 1L2 5M-2 8L2 12','#a33642',1.2)
            + p('M-3 -17Q-5 -49 0 -72Q3 -81 8 -86Q7 -77 6 -70Q2 -43 4 -17Z','#76232f','stroke-width="1.8"')
            + p('M0 -19Q-2 -49 2 -71Q5 -81 8 -86Q7 -77 6 -70Q2 -43 4 -17Z','#f14d55','stroke="none"')
            + line('M3 -20Q1 -46 5 -71L7 -83','#ffb0a5',1.1)
            + p('M-9 -17Q0 -21 9 -17L8 -14H-8Z','#44242b','stroke-width="1.6"')
            + line('M-6 -17H6','#d04a48',1.0);
        case 'zweiHander':
        // 양손잡이 중심은 유지하고 검신을 길고 좁게. 독자적인 흑강·청회색 마감과 보조 가드.
        return r(-3.2,-15,6.4,30,'#242a30')
            + p('M-5 -25L-5.5 -88L-3.8 -101L0 -112L3.8 -101L5.5 -88L5 -25Z','#333c44','stroke-width="2"')
            + p('M-4 -29L-4.3 -89L0 -108L-1.3 -29Z','#7c8992','stroke="none"')
            + p('M1.2 -29L0 -108L4.3 -89L4 -29Z','#515e68','stroke="none"')
            + line('M0 -102V-29','#1b242c',1.1)
            + p('M-4 -14H4L5 -25H-5Z','#2e363d','stroke-width="1.4"')
            + p('M-5 -26L-10 -29L-12 -27L-9 -22L-5 -22H5L9 -22L12 -27L10 -29L5 -26Z','#424e57','stroke-width="1.6"')
            + p('M-18 -13L-17 -18L-12 -16L-5 -14H5L12 -16L17 -18L18 -13L15 -10L7 -12H-7L-15 -10Z','#323e48','stroke-width="2"')
            + line('M-14 -15L-6 -13H6L14 -15','#84929c',1.15)
            + p('M-4 14L-6 17L-3 21H3L6 17L4 14Z','#36434d','stroke-width="1.8"')
            + line('M-2 -11L2 -8M-2 -5L2 -2M-2 1L2 4M-2 7L2 10','#57616b',1.1);
        case 'indexGreat':
        return sword(92, 11, '#aebbc0', '#e6ece9', gold) + line('M-9 -14L9 -25L-9 -36L9 -47L-9 -58L9 -69L-9 -80', '#555a65', 3);
        case 'indexTwin':
        return grip() + p('M-5 -8Q-14 -34 7 -49Q0 -32 7 -8Z', steel) + line('M-3 -13Q-9 -32 3 -43', '#f5f6ed') + r(-9, -10, 18, 4, gold);
        case 'loyaltyChain':
        return chain();
        case 'ringWeapon':
        return school === 'beast' ? hammer('#d6c4bd', '#92556b'): school === 'body' ? grip() + p('M-4 -8L-9 -39L8 -46L12 -32L5 -8Z', '#b7b9bd') + line('M-5 -34L8 -39', '#9c536a', 3): grip() + r(-3, -42, 6, 35, '#b9b1a1') + p('M-5 -42L0 -54L5 -42Z', '#8d5277') + r(-5, -15, 10, 6, gold);
        case 'starWisdom':
        return sword(50, 5, '#7e9d9e', '#c9f2e6', gold) + p('M0 -37L4 -31L0 -25L-4 -31Z', '#d3c79b');
        case 'starForce':
        return sword(88, 12, '#827b69', '#e4cc94', gold) + line('M-7 -14L0 -70L7 -14', '#d7a94d', 2);
        case 'starSpeed':
        return grip() + p('M-4 -8Q-10 -36 9 -54Q2 -33 5 -8Z', '#a9c5d4') + r(-8, -10, 16, 4, '#7d9eaf');
        case 'starFlame':
        return sword(52, 8, '#a65b43', '#ffca73', gold) + line('M-4 -14L3 -23L-3 -32L3 -43', '#ff9a51', 2);
        case 'caduceus':
        return p('M-4 -17Q-17 -26 -12 -36T-21 -53Q-7 -49 -5 -36Q5 -31 3 -17Z', '#151519') + line('M-7 -20Q-15 -29 -10 -36T-18 -49', '#55565a', 1) + p('M4 9Q17 16 9 24T18 37Q4 34 2 25T-3 9Z', '#111115') + line('M6 12Q12 19 7 25T15 34', '#55565a', 1) + r(-4, -19, 8, 31, '#8d8965', 2) + r(-2, -17, 2, 27, '#e6dfae') + r(-5, -12, 10, 3, '#25251f') + r(-5, 5, 10, 3, '#25251f');
        case 'thyrsus':
        return grip() + r(-2, -45, 4, 38, '#76618b') + p('M0 -56L10 -46L0 -36L-10 -46Z', '#9b70c0') + p('M-10 -33L-15 -43L-7 -48L-2 -38Z', '#e0d6e9') + p('M8 -34L3 -44L11 -49L16 -39Z', '#a17bb9');
        case 'chrysolyre':
        return grip() + p('M-8 -9L-9 -76L0 -92L9 -76L8 -9L4 -9L4 -74L0 -82L-4 -74L-4 -9Z', '#35333d') + line('M-3 -11V-76M0 -11V-82M3 -11V-76', gold, 1.3) + r(-10, -10, 20, 4, gold);
        case 'formAxe':
        return grip() + r(-2, -39, 4, 32, dark) + p('M0 -43L15 -47L17 -29L0 -31Z', steel);
        case 'formLance':
        return sword(62, 4);
        case 'formWhip':
        return grip() + line('M0 -7Q20 -19 8 -36T-5 -52', '#a6d4f1', 3);
        case 'formScythe':
        return grip() + r(-2, -45, 4, 38, dark) + p('M0 -45Q-21 -57 -30 -38Q-14 -47 0 -39Z', steel);
        default:
        return gear[id]?.type==='타격'?hammer('#84939c','#bcb39d'):gear[id]?.type==='관통'?sword(57,3):sword();
    }
}

// Caduceus forms retain a dark liquid-metal silhouette and the gold terminal grip.

function caduceusWeaponArt(form) {
    const shapes = [
        'M-2 -8L-2 -39L-9 -43Q8 -53 18 -39L15 -28L3 -34L3 -8Z',
        'M-4 -8L-3 -35L0 -48L4 -35L4 -8Z',
        'M-7 -8L-6 -51L0 -62L7 -51L7 -8Z',
        'M-2 -8L-2 -55L0 -68L3 -55L3 -8Z',
        'M-3 -8V-38H-19V-52H19V-38H3V-8Z',
        'M-11 -8L-10 -52L0 -66L10 -52L11 -8Z',
        'M-3 -8L-3 -46L-7 -48L0 -72L7 -48L3 -46L3 -8Z',
        'M-2 -8L-3 -24L7 -38L21 -44L29 -58L44 -61L51 -73L55 -76L54 -65L46 -57L32 -54L24 -40L10 -34L2 -23L3 -8Z',
        'M-3 13L-3 -63Q-28 -74 -61 -48Q-41 -79 -3 -78L2 -85L5 -77Q13 -77 19 -72L4 -64L3 13Z'
    ];
    const d = shapes[form];
    if (!d) return weaponArt('caduceus');
    const accents = [
        'M2 -38L13 -41L15 -32',
        'M0 -43V-12',
        'M0 -57L-3 -14',
        'M0 -61V-13',
        'M-16 -49H-5V-41M5 -49H16V-41',
        'M0 -60L-6 -15',
        'M0 -66V-13',
        'M0 -18L8 -36L23 -42L30 -56L45 -60',
        'M-55 -53Q-26 -73 1 -70L0 9'
    ];
    return `<path d="${d}" fill="#18191d" stroke="#626367" stroke-width="1.2"/><path d="${accents[form]}" fill="none" stroke="#8b8c8c" stroke-width="1.3"/><rect x="-3" y="-7" width="6" height="14" rx="1" fill="#34332b" stroke="#151519" stroke-width="1"/><path d="M-5 -8Q-14 0 -5 8M5 -8Q14 0 5 8" fill="none" stroke="#b6a16a" stroke-width="2"/>`;
}

// Explicit visual whitelist; two-handed firearms and transforming terminals are excluded.
// 양손으로 잡아 바닥에 끌며 다니는 대형 무기 ID 집합. 단순 양손 무기라고 모두 추가하지 않는다.
const playerDragWeapons = new Set(['hammer', 'gradeWeapon3', 'indexGreat', 'zweiHander', 'starForce', 'chrysolyre','liuGlaive']);

// 무기별 전용 양손 자세. 무기 ID마다 별도로 등록한다.
// 자세의 무기 좌표 x/y/angle은 손과 무기가 공통 사용한다.
// hands의 좌표는 weaponArt와 같은 로컬 좌표 (0,0 = 손잡이 중앙).
// armPaths / cuffPath / seamPath / legPath / shoePath는 캐릭터 120×150 좌표.
const playerWeaponPoses = Object.freeze({
    shiKatana: Object.freeze({
        key: 'high-guard',
        label: '얼굴 앞 양손 가드',
        grip: {x: 38, y: 43, angle: 94},
        hands: [{x: 0, y: 9}, {x: 0, y: -9}],
        // 왼쪽 팔꿈치는 바깥으로 내밀고, 오른팔은 가슴을 가로질러 앞 손을 잡는다.
        armPaths: [
            'M41 53Q35 52 30 56L20 62Q17 66 20 71L27 72Q31 72 33 67L36 53L27 49L26 59L34 60L43 64Z',
            'M76 53Q84 53 88 58L89 65Q88 70 81 72L68 72Q63 72 58 69L44 53L49 46L57 49L69 59L76 56Z'
        ],
        cuffPath: 'M27 49L35 52M45 53L51 47',
        seamPath: 'M21 65L28 66L31 58M79 68L69 68L58 62',
        armsOverHead: true,
        // 바닥에 두 발을 벌려 중심을 낮춘 전용 하체. 바닥 높이(y=138)는 기본 몸체와 동일.
        legPath: 'M42 99L32 112L26 134L40 137L53 119L61 108L74 120L88 137L101 134L91 112L77 99Z',
        shoePath: 'M26 132L40 134L41 138H22L23 134ZM87 133L100 131L105 136V138H87Z',
        anklePath: 'M28 129L41 132M88 132L99 129',
        // 검집은 인체 뒤쪽, 반대 방향을 향한다. 전투 능력에는 영향 없음.
        backArt: '<g data-part="pose-sheath" stroke-linejoin="round"><path d="M79 96L76 88L12 101L5 106L12 109Z" fill="#222631" stroke="#15191e" stroke-width="2.2"/><path d="M73 92L13 105" fill="none" stroke="#454e58" stroke-width="1.3"/><path d="M9 103L14 102L16 108L12 109Z" fill="#8f343b" stroke-width="1"/><path d="M76 89L80 90L81 95L77 97Z" fill="#a13a43" stroke-width="1.4"/></g>'
    })
});

// Gear-defined grip is authoritative; support hands are in local weapon coordinates.
function isTwoHandArt(id){
    return (gear[id]?.placements||[]).some(p=>p.includes('right')&&p.includes('left'));
}
const rangedWeaponIds=new Set(['thumbMusket','thumbCarbine','thumbRifle','thumbHeavy','impactCannon']);
function weaponGripClass(id,school='point'){
    if(rangedWeaponIds.has(id))return 'ranged';
    if(id==='liuGloves')return 'fist';
    if(id==='liuTwinSwords')return 'dual';
    if(id==='liuGlaive'||id==='marketSpear'||gear[id]?.ruinShape==='spear'||gear[id]?.ruinShape==='staff'||id==='thyrsus')return 'pole';
    if(playerDragWeapons.has(id)||id==='marketMaul'||gear[id]?.ruinShape==='hammer')return 'heavy';
    if(id==='ringWeapon'&&school==='beast')return 'heavy';
    return 'blade';
}
function releasePoint(grip,h){
    const r=grip.angle*Math.PI/180, scale=grip.scale||1;
    return [grip.x+scale*(h.x*Math.cos(r)-h.y*Math.sin(r)),grip.y+scale*(h.x*Math.sin(r)+h.y*Math.cos(r))];
}
// Sleeve polygon follows shoulder -> elbow -> wrist, exactly ending at the weapon's grip.
function gripSleeve(a,b,c,width=6){
    const normal=(p,q)=>{const dx=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(dx,dy)||1;return [-dy/l*width,dx/l*width];};
    const n=normal(a,b), m=normal(b,c), mid=[(n[0]+m[0])/2,(n[1]+m[1])/2];
    const xy=(p,v,k)=>p.map((x,i)=>(x+v[i]*k).toFixed(2)).join(' ');
    return 'M'+xy(a,n,1)+'L'+xy(b,mid,1)+'L'+xy(c,m,.67)+'L'+xy(c,m,-.67)+'L'+xy(b,mid,-1)+'L'+xy(a,n,-1)+'Z';
}
function playerWeaponPoseForRecord(r,school='point') {
    if (!r?.slots?.includes('right') || !r.slots.includes('left')) return null;
    if(Object.hasOwn(playerWeaponPoses,r.id))return playerWeaponPoses[r.id];
    const kind=weaponGripClass(r.id,school);
    if(kind==='dual'||kind==='fist')return null;
    let grip,hands,label;
    if(kind==='ranged'){grip={x:75,y:72,angle:85,scale:.94};hands=[{x:0,y:0},{x:0,y:-22}];label='양손 견착';}
    else if(kind==='pole'){grip={x:64,y:76,angle:67,scale:r.id==='liuGlaive'?.88:.82};hands=[{x:0,y:8},{x:0,y:-22}];label='장병기 양손 가드';}
    else if(kind==='heavy'){const short=r.id==='hammer'||r.id==='marketMaul'||gear[r.id]?.ruinShape==='hammer';grip={x:38,y:87,angle:short?-153:-116,scale:short?1.02:r.id==='zweiHander'?.86:r.id==='chrysolyre'?.85:.93};hands=[{x:0,y:1},{x:0,y:12}];label='중량 무기 끌기';}
    else {grip={x:77,y:67,angle:53,scale:.9};hands=[{x:0,y:0},{x:0,y:12}];label='양손 전방 가드';}
    if(r.id==='caduceus'){hands=[{x:0,y:-7},{x:0,y:7}];grip={x:72,y:73,angle:34,scale:.98};label='변환 무기 양손 파지';}
    if(r.id==='ringWeapon'&&school==='point'){hands=[{x:0,y:2},{x:0,y:-18}];}
    if(r.id==='ringWeapon'&&school==='body'){hands=[{x:0,y:2},{x:0,y:12}];}
    // nearest shoulder takes the nearest hand; avoid interpenetrating forearms.
    const pts=hands.map(h=>releasePoint(grip,h)).sort((a,b)=>a[0]-b[0]);
    const leftElbow=[Math.min(34,pts[0][0]-10),Math.max(65,pts[0][1]+10)];
    const rightElbow=[Math.max(83,pts[1][0]+4),Math.max(64,pts[1][1]+11)];
    const armPaths=[gripSleeve([42,57],leftElbow,pts[0]),gripSleeve([77,57],rightElbow,pts[1])];
    return {key:kind+'-guard',label,grip,hands,armPaths,
        legPath:'M42 99L31 115L27 135L42 138L55 116L61 108L76 119L89 138L101 134L89 110L77 99Z',
        shoePath:'M27 132L42 134L44 139H23L24 135ZM88 133L100 131L105 137V139H87Z',
        anklePath:'M30 129L43 132M89 132L99 129'};
}
// 아군 복장과 무기 레이어 양쪽에서 공유. 실제 장착 기록이 양손일 때만 자세 활성화.
function playerGripPose(records, school='point') {
    for (const record of records || []) {
        const pose = playerWeaponPoseForRecord(record,school);
        if (pose) return {record, pose};
    }
    return null;
}

function playerGripTransform(pose) {
    const {x,y,angle,scale=1} = pose.grip;
    return `translate(${x} ${y}) rotate(${angle})${scale!==1?' scale('+scale+')':''}`;
}

function playerDragRecord(records) {
    return records.find(r => playerDragWeapons.has(r.id) && r.slots?.includes('right') && r.slots?.includes('left'));
}

function loyaltyChainPath(points, spacing = 6) {
    let links = '', distance = 0, next = 0, i = 0;
    for (let j = 1; j < points.length; j++) {
        const[x, y] = points[j - 1], [X, Y] = points[j], dx = X - x, dy = Y - y, len = Math.hypot(dx, dy);
        if (!len) continue;
        while (next <= distance + len) {
            const t = (next - distance) / len, cx = x + dx * t, cy = y + dy * t, a = Math.atan2(dy, dx) * 180 / Math.PI;
            links += `<g transform="translate(${cx.toFixed(2)} ${cy.toFixed(2)}) rotate(${a.toFixed(2)})"><ellipse rx="4.6" ry="${i%2?1.9:3.1}" fill="none" stroke="#21152d" stroke-width="4.2"/><ellipse rx="4.6" ry="${i%2?1.9:3.1}" fill="none" stroke="#8954b7" stroke-width="2.4"/><path d="M-2.8 -1.4Q0 -2.7 2.8 -1.4" fill="none" stroke="#b78bdb" stroke-width=".7"/></g>`;
            i++;
            next += spacing;
        }
        distance += len;
    }
    return links;
}

function loyaltyChainHand(hand) {
    return loyaltyChainPath(hand === 'right' ? [[103, 72], [111, 87], [114, 108], [111, 127], [116, 136], [128, 139], [143, 139]]: [[25, 88], [17, 100], [13, 119], [14, 132], [7, 138], [-8, 139], [-20, 139]]);
}

function loyaltyChainBody() {
    return [
        [[40, 52], [47, 64], [62, 77], [79, 89], [85, 99]],
        [[79, 52], [72, 65], [57, 78], [43, 90], [35, 99]],
        [[35, 88], [46, 94], [61, 97], [76, 94], [85, 88]],
        [[33, 99], [47, 105], [64, 107], [79, 104], [86, 98]]
    ].map(p => loyaltyChainPath(p, 5.8)).join('');
}

// 무기 SVG를 공통 손 좌표에 붙인다. 총기는 별도 회전하며 사슬은 특수 처리.
function playerWeaponLayer(records, school = 'point', form = null) {
    if (!Array.isArray(records)) return '';
    const liuFire=id=>Object.hasOwn(liuWeapons,id)?`<g class="liu-weapon-fire" opacity="0" fill="#f18c4e" stroke="none"><path d="${id==='liuGloves'?'M-9 -4Q-17 -15 -8 -23Q-9 -15 -3 -17Q1 -28 3 -32Q11 -16 13 -7Q12 2 5 3L7 -9Q2 -4 0 -15Q-3 -7 -9 -4Z':id==='liuGlaive'?'M-7 -48Q-19 -65 -9 -79Q-12 -65 -3 -67Q-3 -91 10 -115Q8 -96 20 -84Q28 -68 12 -49Q15 -66 8 -72Q6 -60 -7 -48Z':'M-6 -13Q-15 -30 -8 -44L-5 -32Q-10 -55 2 -79Q0 -61 10 -48Q16 -34 6 -13L5 -32Q1 -26 0 -47Q-4 -27 -6 -13Z'}" opacity=".82"/></g>`:'';
    const guns = ['thumbMusket', 'thumbCarbine', 'thumbRifle', 'thumbHeavy', 'impactCannon'];
    return records.map(({id, slots}) => {
        if (!Array.isArray(slots)) return '';
        if(['liuGloves','liuTwinSwords'].includes(id)&&slots.includes('right')&&slots.includes('left'))return ['right','left'].map(hand=>{const a=playerHandAnchors[hand];return `<g data-weapon="${id}" data-hand="${hand}" transform="translate(${a.x} ${a.y}) rotate(${hand==='right'?25:-25})">${liuFire(id)}${weaponArt(id,school)}</g>`;}).join('');
        const pose = playerWeaponPoseForRecord({id,slots},school);
        if (pose) return `<g data-weapon="${id}" data-hand="both" data-grip-pose="${pose.key}" transform="${playerGripTransform(pose)}">${liuFire(id)}${id==="caduceus"&&form!=null?caduceusWeaponArt(form):weaponArt(id,school)}${pose.key==='blade-guard'||pose.key==='heavy-guard'?'<path d="M-3 6H3V17H-3Z" fill="#3a3535" stroke-width="1.4"/><path d="M-2 8L2 10M-2 12L2 14" stroke="#9a8b79" stroke-width=".8"/><path d="M-4 17H4V20H-4Z" fill="#6e6e73" stroke-width="1.4"/>':''}</g>`;
        if (playerDragWeapons.has(id) && slots.includes('right') && slots.includes('left')) {
            const scale = id === 'hammer' ? 47 / (48 * .8): 1;
            const angle = id === 'hammer' ? -143: id==='zweiHander'?-117:-124;
            return `<g data-weapon="${id}" data-hand="both" transform="translate(39 89) rotate(${angle}) scale(${scale})">${liuFire(id)}${weaponArt(id,school)}<rect x="-3" y="-8" width="6" height="17" rx="1" fill="${id==='zweiHander'?'#28313a':'#59453b'}" stroke="#15191e" stroke-width="1.5"/></g>`;
        }
        if (slots.includes('special')) return id==='ringArt'?'<g data-weapon="ringArt" data-hand="special" opacity=".8" stroke-width="1.2"><path d="M33 104Q60 113 87 104L81 111Q60 121 39 111Z" fill="#b59a70"/><path d="M38 111L43 107M51 115L56 111M66 115L71 111M77 112L81 108" stroke="#e8d9b2"/></g>':id === 'loyaltyChain' ? `<g data-weapon="${id}" data-hand="special">${loyaltyChainBody()}</g>`: '';
        const hand = slots.includes('right') ? 'right': slots.includes('left') ? 'left': null;
        if (!hand || id === 'unarmed') return '';
        if (id === 'loyaltyChain') return `<g data-weapon="${id}" data-hand="${hand}">${loyaltyChainHand(hand)}</g>`;
        const a = playerHandAnchors[hand];
        const angle = id==='cinqRapier'?(hand==='right'?62:-35):guns.includes(id) ? (hand==='right'?90:-24): hand === 'right' ? 18: -18;
        const art = id === 'caduceus' && form != null ? caduceusWeaponArt(form): weaponArt(id, school);
        return `<g data-weapon="${id}" data-hand="${hand}" transform="translate(${a.x} ${a.y}) rotate(${angle})">${liuFire(id)}${art}</g>`;
    }).join('');
}

// 왼손/오른손 장착 모습을 확인하는 개발자 미리보기.
function previewPlayerWeapons(initialHand = 'right', initialPoseOnly = false) {
    const d = el('dialog', null, document.body, 'zone-confirm enemy-gallery');
    el('h3', '아군 무기 SVG 미리보기', d);
    const close = el('button', '닫기', d);
    close.onclick = () => d.close();
    const controls = el('div', null, d, 'weapon-pose-controls');
    const left = el('button', '왼손 장착', controls), right = el('button', '오른손 장착', controls);
    const poseOnly = el('button', '전용 자세만 보기', controls);
    poseOnly.type = 'button';
    let selectedHand = initialHand === 'left' ? 'left' : 'right', onlyPose = !!initialPoseOnly;
    const grid = el('div', null, d, 'enemy-gallery-grid');
    function draw(hand) {
        selectedHand = hand;
        poseOnly.textContent = onlyPose ? '모든 무기 보기' : '전용 자세만 보기';
        poseOnly.setAttribute('aria-pressed',String(onlyPose));
        grid.classList.toggle('weapon-pose-filter',onlyPose);
        left.disabled = hand === 'left';
        right.disabled = hand === 'right';
        grid.replaceChildren();
        const add = (id, slots, school = 'point', label = '', form = null) => {
            const c = el('div', null, grid, 'enemy-gallery-card');
            c.innerHTML = playerSprite(id==='zweiHander'?'assoc_zwei':id==='shiKatana'?'assoc_shi':id==='cinqRapier'?'assoc_cinq':Object.hasOwn(liuWeapons,id)?'assoc_liu':null, 0, [{id, slots}], school, form,liuWeapons[id]||6);
            if(playerWeaponPoseForRecord({id,slots},school))c.classList.add('weapon-pose-card');
            el('strong', label || gear[id]?.name || id, c);
        };
        for (const id of weaponArtIds) {
            if (!gear[id]) continue;
            const offered=gear[id].placements||[];
            const slots=offered.find(p=>p.length===1&&p[0]===hand)||offered.find(p=>p.includes('right')&&p.includes('left'))||offered[0]||[hand];
            const pose=playerWeaponPoseForRecord({id,slots});
            const drag=pose?.key==='heavy-guard';
            if(onlyPose&&!pose&&!['liuGloves','liuTwinSwords'].includes(id))continue;
            add(id, slots, 'point', pose ? gear[id].name+' · '+pose.label : drag ? gear[id].name+' · 양손 끌기' : '');
            if (id === 'ringWeapon') {
                add(id, slots, 'beast', '약지 · 야수파');
                add(id, slots, 'body', '약지 · 신체파');
            }
        }
        if (onlyPose) return;
        add('loyaltyChain', ['special'], 'point', '의리사슬 · 특수');
        const chains = el('div', null, grid, 'enemy-gallery-card');
        chains.innerHTML = playerSprite('middle', 2, [
            {id: 'loyaltyChain', slots: ['right']},
            {id: 'loyaltyChain', slots: ['left']},
            {id: 'loyaltyChain', slots: ['special']}
        ]);
        el('strong', '의리사슬 · 양손 + 특수', chains);
        for (let i = 0; i < 9; i++) add('caduceus', ['right','left'], 'point', '카두세우스 · ' + caduceusForms[i][0], i);
        const c = el('div', null, grid, 'enemy-gallery-card');
        c.innerHTML = playerSprite(null, 0, [{id: 'blade', slots: ['right']}, {id: 'knife', slots: ['left']}]);
        el('strong', '양손 개별 무기', c);
    }
    poseOnly.onclick = () => {onlyPose=!onlyPose;draw(selectedHand);};
    left.onclick = () => draw('left');
    right.onclick = () => draw('right');
    draw(initialHand === 'left' ? 'left': 'right');
    d.addEventListener('close',() => d.remove(), {once: true});
    d.showModal();
}
