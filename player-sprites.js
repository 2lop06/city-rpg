// ============================================================
// player-sprites.js — 아군 캐릭터 SVG
// 소속/직위 복장, 손 위치, 무기 레이어, 미리보기.
// 제작용 안내: CREATOR_GUIDE.md 참고
// ============================================================

// Shared 120×150 combat rig. Anatomical right (screen right) grip 103,72;
// left grip 25,88. Weapon art is independent of clothing and hands.
const playerSpriteRanks = {
    thumb: ['솔다토', '카포', '언더보스', '대부'],
    index: ['수행자', '대행자', '신탁대행자'],
    middle: ['작은아우', '큰아우', '작은형님/누님', '큰형님/누님'],
    ring: ['스튜던트', '도슨트', '마에스트로'],
    assoc_zwei: ['부원','부장'],
    assoc_shi: ['부원','부장'],
    assoc_cinq: ['부원','부장'],
    assoc_liu: ['부원','부장'],
    office: ['신입 해결사','정식 해결사','선임 해결사'],
    gang: ['신입 조직원','정식 조직원','간부'],
    workshop: ['견습생','기술자','선임 기술자'],
    company: ['수습 직원','정식 직원','팀장'],
    pinky: ['조직원','간부']
};
// 모든 아군 직위 복장에 공통으로 쓰는 손 좌표.
const playerHandAnchors = Object.freeze({right: Object.freeze({x: 103, y: 72}), left: Object.freeze({x: 25, y: 88})});

// 기본 인체, 직위별 복장, 무기 레이어를 합친 SVG.
function playerSprite(member = null, rank = 0, weapon = true, school = "point", form = null, section = 6, variant = 0) {
    rank = Math.max(0, Math.min(playerSpriteRanks[member]?.length - 1 || 0, Number(rank) || 0));
    const gold = '#c9a56b', skin = '#b8a18c', thumb = member === 'thumb', idx = member === 'index', mid = member === 'middle', ring = member === 'ring', zwei = member === 'assoc_zwei', shi = member === 'assoc_shi', cinq = member === 'assoc_cinq', liu = member === 'assoc_liu', redCoat=liu&&section<=4;
    const civilianColors={office:'#475765',gang:'#66504a',workshop:'#626b60',company:'#536278',pinky:'#4d4b58',civilian:'#766b5e'};
    const coat = liu?(redCoat?'#98393a':'#292c33'):cinq ? '#284a76': shi ? '#25252b': zwei ? '#273d59': thumb ? '#773b38': idx ? '#292e35': mid ? ['#55505c', '#49404f', '#39313f', '#302936'][rank]: ring ? '#e0ded3': civilianColors[member]||'#465e68';
    const trim = liu?'#af5050':cinq ? '#c5ad79': shi ? '#c83c45': zwei ? '#bda975': thumb ? gold: idx ? '#b7b8b5': mid ? '#8452a5': ring ? '#a9a79e': '#637b83';
    const path = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
    let back = '', body = '', details = '', arms = '', tattoos = '', head = '';
    if(redCoat) back=path('M42 48L26 58L22 128L44 133L60 111L80 133L99 126L88 57L77 48Z','#70282c')+path('M28 66L26 121L42 127M89 65L95 122L80 127','none','stroke="#b45754" stroke-width="1.6"');
    if(cinq) back = path(rank?'M42 47Q19 61 17 86L8 128Q35 141 61 112L74 51Z':'M44 48Q23 56 20 81L13 120Q34 132 58 110L74 50Z','#223f70')
        + path('M33 59Q25 84 20 117L34 121Q44 111 52 92','#355c91','stroke-width="1.4"')
        + path(rank?'M17 122Q35 133 59 111':'M20 115Q35 124 52 110','none','stroke="#c5ad79" stroke-width="2"');
    if (zwei) back = path('M42 48L30 57L22 129L43 133L60 111L79 133L99 126L88 57L77 48Z','#1b3149')
        + path('M30 62L25 123L41 127L53 104M87 61L95 121L80 128L68 105','none','stroke="#536d87" stroke-width="2"')
        + path('M27 112L42 118M81 118L94 111','none','stroke="#bda975" stroke-width="3"')
        + path('M28 117L40 122M83 122L94 116','none','stroke="#bda975" stroke-width="1"');
    if (shi) back = path(rank?'M40 47L29 57L22 126L44 134L60 113L81 133L97 124L89 57L78 47Z':'M41 48L30 58L25 118L45 125L60 109L78 125L95 118L89 57L78 48Z','#1c1c23')
        + path('M31 63L28 115L44 120M88 63L92 115L79 121','none','stroke="#424049" stroke-width="1.5"')
        + (rank?path('M26 119L43 126M80 125L94 118','none','stroke="#ae3845" stroke-width="2"'):'');
    if (idx) back = path(
        rank ? 'M43 46L24 56L14 132L48 123L60 107L78 126L101 133L89 57L76 46Z': 'M43 46L29 55L22 96L47 91L60 83L80 93L96 98L88 55L76 46Z',
        '#deded5'
    ) + path(rank ? 'M32 58L23 120M82 57L93 122': 'M35 58L30 88M83 58L88 90', 'none', 'stroke="#a4a8a7" stroke-width="1.4"');
    if (thumb && rank) back = path(
        rank >= 2 ? 'M43 47L26 55L21 128L48 121L60 108L75 123L98 130L91 54L77 47Z': 'M42 49L32 57L27 116L52 108L60 102L77 110L92 117L86 56L77 49Z',
        '#51282b'
    );
    if (ring && rank === 1) back = path('M42 49L32 58L25 124L53 117L60 104L78 120L94 125L86 56L77 49Z', '#c8c5bb') + path('M32 90L29 119M86 88L90 119', 'none', 'stroke="#8e8a80" stroke-width="1.5"');
    if (ring && rank === 2) back = path('M42 48L29 55L20 131L48 124L60 105L73 129L99 135L91 55L77 48Z', '#e0ded3') + path('M29 61L24 126L46 120M88 61L95 130L76 125', 'none', `stroke="${gold}" stroke-width="2"`) + path('M32 93L46 120L57 105M86 93L76 125L63 105', '#675365', 'stroke-width="1.5"');
    body = path('M42 49L30 106L87 106L77 49Z', coat);
    if (shi) {
        body += path('M43 49L48 46L60 53L72 46L77 49L80 100H40Z','#25262d')
            + path('M48 47L57 52L60 57L63 52L72 47L74 55L60 64L46 55Z','#18171d','stroke-width="1.5"')
            + path('M47 52L60 59L73 52','none','stroke="#d84b51" stroke-width="2.3"')
            + path('M59 62L60 96M44 68L50 91M76 68L70 91','none','stroke="#48434c" stroke-width="1.5"')
            + path('M38 94L82 94L82 100L38 100Z','#17151a','stroke-width="1.4"')
            + path('M40 95H80','none','stroke="#d84b51" stroke-width="2.5"')
            + path('M57 93H64V101H57Z','#63575a','stroke-width="1"');
        if(rank) details+=path('M38 56L48 52M74 52L82 56M40 61L48 57M73 57L81 61','none','stroke="#d84b51" stroke-width="2"');
    } else if (mid) {
        body += path('M47 49L60 62L73 49L70 83L51 83Z', skin) + path('M43 50L51 82L60 92L70 82L77 50L81 103H38Z', coat) + path('M39 99H82V106H39Z', '#26232c');
        if (rank >= 2) body += path('M43 50L37 63L47 93M77 50L83 63L73 93', 'none', `stroke="${trim}" stroke-width="2"`);
    }
    else {
        body += path('M46 50L60 77L74 50L65 101H53Z', zwei ? '#d7c99c': ring ? '#f5f1e5': '#d0cec4') + path('M57 59L63 59L65 66L60 91L55 66Z', thumb ? '#4b2327': '#292c33') + path('M43 51L39 69L49 72L45 79L59 99L53 58M77 51L82 69L71 72L76 79L61 99L67 58', coat, `stroke="${trim}" stroke-width="1.3"`);
    }
    if(liu){
        body=path('M42 49L31 103L88 103L77 49Z','#292b31')
            +path('M47 49L60 58L73 49L69 82H51Z','#f5efe4')
            +path('M57 59H63L65 65L60 84L55 65Z','#b93a3e','stroke-width="1"')
            +path('M43 50L37 67L48 71L44 77L58 96L54 59M77 50L83 67L72 71L76 77L62 96L66 59','#37383e','stroke-width="1.4"')
            +path('M36 91L49 91M72 91H83','none','stroke="#686269" stroke-width="1.3"');
        if(redCoat)details+=path('M42 49L31 55L28 107L43 114L48 73L53 58Z M77 49L88 55L93 107L78 114L73 73L67 58Z','#a63e40')
            +path('M38 54L35 69L46 70L40 82L47 91M81 54L85 69L74 70L79 82L73 91','none','stroke="#d07a65" stroke-width="1.5"')
            +path('M31 102L43 107M78 107L90 102','none','stroke="#e2aa77" stroke-width="1.8"');
        for(let y=78;y<=96;y+=8)details+='<circle cx="63" cy="'+y+'" r="1.3" fill="#b0a198" stroke="none"/>';
        if(rank)details+=path('M38 54L47 51L49 55L40 59M72 51L82 54L80 59L70 55','#c7a26c','stroke-width="1.1"');
    }
    if (zwei) {
        details += path('M44 51L39 68L49 73L45 81L54 98M76 51L82 68L71 73L75 81L66 98','none','stroke="#7790a1" stroke-width="1.6"');
        details += path('M36 84L48 86L47 92L36 90ZM72 86L83 84L83 90L73 92Z','#314d65','stroke-width="1.1"');
        details += path('M38 96H82V102H38Z','#171f2c') + path('M56 96H65V102H56Z','#bda975','stroke-width="1.2"');
        details += path('M73 65L79 63L81 69L77 74L72 71Z','#cbb87e','stroke-width="1.1"') + path('M76 66L77 70L79 66','none','stroke="#31435b" stroke-width="1.2"');
        for (let y=74;y<=90;y+=8) details += '<circle cx="64" cy="'+y+'" r="1.4" fill="#bda975" stroke="none"/>';
        if(rank) details += path('M36 55L47 51L49 56L39 61ZM72 51L84 55L81 61L70 56Z','#bda975','stroke-width="1.1"')
            + path('M42 55L45 55M76 55L79 56','none','stroke="#f1db9a" stroke-width="1.5"');
    }
    if(cinq){
        details += path('M42 49L54 56L49 68L37 62L33 56Z','#325887','stroke-width="1.4"')
        + path('M39 54L51 61','none','stroke="#c5ad79" stroke-width="2"')
        + path('M38 94H82V102H38Z','#1b2333','stroke-width="1.5"')
        + path('M56 94H65V102H56Z','#b8a06a','stroke-width="1.3"')
        + path('M73 76L80 74L80 83L72 84Z','#335b8d','stroke-width="1"');
        for(let y=73;y<=88;y+=7)details+='<circle cx="65" cy="'+y+'" r="1.4" fill="#e6c989" stroke="none"/>';
        if(rank)details+=path('M72 53L84 56L81 61L71 58Z','#c5ad79','stroke-width="1.1"');
    }
    if (thumb) {
        for (let i = 0; i < rank + 1; i++) {
            details += path(`M${40+i*3} ${55+i*3}l9 2M${71-i*3} ${57+i*3}l9 -2`, 'none', `stroke="${gold}" stroke-width="2.4"`);
        }
        for (let y = 79; y < 101; y += 8) details += `<circle cx="65" cy="${y}" r="1.6" fill="${gold}" stroke="none"/>`;
        if (rank >= 2) details += path('M39 65Q51 86 77 65M39 70Q52 91 77 70', 'none', `stroke="${gold}" stroke-width="1.5"`);
    }
    if (idx) {
        details += path('M43 48L60 58L77 48L83 56L60 68L37 56Z', '#eeeee5');
        details += path('M57 59L60 55L63 59L60 63Z', gold, 'stroke-width="1"');
        if (rank) details += path('M39 53L47 57M38 57L46 61M73 57L81 53M74 61L82 57', 'none', `stroke="${gold}" stroke-width="2"`);
    }
    if (ring) {
        details += path('M40 78L50 78M70 78L80 78M39 96L48 96M72 96L81 96', 'none', 'stroke="#929087" stroke-width="1.5"');
        for (let i = 0; i <= rank; i++) details += `<ellipse cx="${76-i*3}" cy="${66+i*4}" rx="3" ry="2" fill="none" stroke="${gold}" stroke-width="1.6"/>`;
        if (rank >= 1) details += path('M39 53L35 66L44 72L49 63Z', '#777083', 'stroke-width="1.5"') + path('M72 82L79 87L74 94L68 89Z', '#785a79', 'stroke="none"') + path('M37 88L43 91L40 96Z', '#a66c55', 'stroke="none"');
        if (rank === 2) details += path('M40 54L35 64L43 69M77 54L85 64L77 69', 'none', `stroke="${gold}" stroke-width="2"`) + path('M43 51L34 49L29 57L42 62L50 55ZM77 51L86 49L91 57L78 62L70 55Z', '#c9a56b', 'stroke-width="1.5"') + path('M53 57L60 65L67 57L64 75L60 81L56 75Z', '#675365', 'stroke-width="1.5"') + path('M40 73Q52 88 42 102M79 73Q68 88 78 102', 'none', `stroke="${gold}" stroke-width="1.8"`);
    }
    // Local material highlights (no global filters or duplicate SVG IDs).
    body += path('M42 52L34 101L40 100L49 67L46 58Z','#ffffff','stroke="none" opacity=".055"')
        +path('M77 52L87 105H79L72 74Z','#080b10','stroke="none" opacity=".19"');
    details+=path('M34 103H84','none','stroke="#15191e" stroke-width="1.15" opacity=".6"');
    if(thumb&&rank===3)details+=path('M39 52L29 53L34 65L46 60ZM81 52L91 53L86 65L74 60Z',gold,'stroke-width="1.4"')+path('M39 66Q57 89 81 66','none','stroke="#dccc91" stroke-width="2"');
    if(idx&&rank===2)details+=path('M36 55L60 70L84 55L76 73L60 82L44 73Z','#eeeee5','stroke-width="1.2"')+path('M60 67L64 72L60 78L56 72Z',gold,'stroke-width=".9"');
    if(civilianColors[member]&&member!=='civilian'){
        details+=path('M36 82L47 84L46 92L35 91ZM73 84L84 82L85 91L74 92Z',coat,'stroke-width="1.2"')
            +path('M39 84L45 85M76 85L82 84','none','stroke="#a2a6a2" stroke-width="1"');
        if(member==='workshop')details+=path('M44 69H76L80 103H40Z','#58534a','stroke-width="1.4"')+path('M48 86H72V96H48Z','#7b7562','stroke-width="1"');
        if(member==='company')details+=path('M70 62H79V74H70Z','#d9d6cb','stroke-width="1"')+path('M72 65H77M72 68H77','none','stroke="#687a85" stroke-width="1"');
        if(rank)details+=Array.from({length:Math.min(3,rank)},(_,i)=>path(`M${38+i*3} 57l5 -2`,'none','stroke="#b9a479" stroke-width="1.5"')).join('');
    }
    if(zwei||shi||cinq||liu){
        // section & command detail remains visible without inventing extra uniform badges.
        const bars=Math.max(1,Math.min(6,7-(Number(section)||6)));
        details+=Array.from({length:bars},(_,i)=>path(`M${39+i*2.5} 60l1.5 -2.2`,'none',`stroke="${trim}" stroke-width=".9"`)).join('');
    }
    arms = path('M42 55L31 61L19 83L28 89L45 68Z', coat) + path('M76 55L86 61L94 76L100 66L109 72L97 88L87 85L73 68Z', coat);
    if (ring && rank) arms += path('M20 80L29 85M98 67L107 73', 'none', `stroke="${rank===2?gold:'#777083'}" stroke-width="3"`);
    if (mid) {
        arms = path('M42 55L31 61L26 70L37 76L45 68Z', coat) + path('M76 55L86 61L92 70L82 76L73 68Z', coat) + path('M26 70L19 83L28 89L37 76Z', skin) + path('M92 70L94 76L100 66L109 72L97 88L87 85L82 76Z', skin);
        const marks = ['M24 76l5 3-5 3', 'M89 75l5 4-4 4', 'M27 72l5 3-3 4M96 76l5 -5', 'M53 57l5 5-4 5M67 57l-5 5 4 5'];
        tattoos = marks.slice(0, rank + 1).map(d => path(d, 'none', 'stroke="#69418b" stroke-width="1.7"')).join('');
        if (rank === 3) tattoos += path('M48 42l5 3-2 5M70 42l-4 4 3 4', 'none', 'stroke="#69418b" stroke-width="1.5"');
    }
    const hairColor=['#24282e','#4c3934','#55545a','#7b6855'][Math.abs(Number(variant)||0)%4];
    const hairShape=['M43 32Q39 8 64 13Q82 16 78 36L65 24L45 38Z','M42 32Q38 12 55 9L73 12Q83 18 78 35L67 23L55 27L44 39Z','M43 30Q45 9 63 11Q80 12 79 37L73 47L71 27L57 22L46 37Z','M43 34Q40 14 60 11L72 17L80 34L70 23L57 29L45 40Z'][Math.abs(Number(variant)||0)%4];
    head=path('M54 43H66L69 51L60 56L51 51Z',skin,'stroke-width="1.4"')
        +path('M43 32Q42 14 60 14Q78 14 77 33L73 43L60 48L47 43Z',skin)
        +path('M70 28L74 30L73 42L60 47L61 42Z','#806b5e','stroke="none" opacity=".38"')
        +path(hairShape,hairColor)+path('M46 25Q52 15 65 16M48 29L58 21','none','stroke="#a2a09d" stroke-width="1" opacity=".4"')
        +path('M61 41L65 42','none','stroke="#816c60" stroke-width=".75" opacity=".75"');
    if(cinq)head+=path('M36 24Q38 7 46 5Q58 9 69 5Q78 8 80 23Z','#2a4f80')
        + path('M36 21Q58 26 80 20L82 25Q60 30 34 26Z','#c5ad79','stroke-width="1.5"')
        + path('M20 24Q25 18 38 24Q60 30 88 18Q95 20 94 25Q79 36 52 33Q26 32 20 24Z','#365e94','stroke-width="2.3"')
        + path('M25 26Q48 34 73 27','none','stroke="#7093bc" stroke-width="1.3"')
        + (rank?path('M77 19Q86 2 95 3Q94 14 83 23Z','#e1d9bb','stroke-width="1.2"'):'');
    const records = Array.isArray(weapon) ? weapon: weapon ? [{id: 'blade', slots: ['right']}]: [];
    const grip = playerGripPose(records,school);
    const pose = grip?.pose;
    const drag = !pose && playerDragRecord(records);
    const paired=records.find(r=>['liuGloves','liuTwinSwords'].includes(r.id)&&r.slots.includes('right')&&r.slots.includes('left'));
    const pairedKey=paired?.id==='liuGloves'?'fist-guard':paired?'dual-guard':null;
    let legPath = 'M42 99L34 138H48L59 108L70 138H85L77 99';
    let shoePath = 'M34 132H48V138H32ZM70 132H85L87 138H70Z';
    let anklePath = 'M35 128L49 128M70 128L84 128';
    if(pairedKey){
        legPath='M42 99L29 116L24 136L42 138L51 119L60 109L76 117L88 137L101 134L90 112L77 99Z';
        shoePath='M24 132L41 134L44 139H21L22 135ZM87 133L100 131L105 137V139H86Z';
        anklePath='M27 128L41 132M88 128L99 129';
        arms=path(gripSleeve([42,57],[30,74],[25,88],7),coat)+path(gripSleeve([77,57],[96,56],[103,72],7),coat);
    }
    if (drag) {
        arms = path('M76 55L85 62L69 85L47 89L42 81L63 74L70 57Z', coat) + path('M42 55L31 61L23 79L27 94L37 91L34 80L47 68Z', coat);
        if (mid) arms += path('M27 77L23 79L27 94L37 91L34 80Z', skin) + path('M63 74L69 85L47 89L42 81Z', skin);
    }
    if (pose) {
        const cuff = shi ? '#d84b51' : zwei ? '#bda975' : trim;
        arms = pose.armPaths.map(d=>path(d,coat)).join('');
        if (pose.seamPath) arms += path(pose.seamPath,'none','stroke="#49454e" stroke-width="1.2"');
        if (pose.cuffPath) arms += path(pose.cuffPath,'none',`stroke="${cuff}" stroke-width="2.5"`);
        legPath = pose.legPath || legPath;
        shoePath = pose.shoePath || shoePath;
        anklePath = pose.anklePath || anklePath;
        if (pose.backArt) back = pose.backArt + back;
    } else {
        if(shi) arms += drag ? path('M27 83L36 86M44 81L48 88','none','stroke="#d84b51" stroke-width="2.5"') : path('M21 80L30 85M99 67L107 73','none','stroke="#d84b51" stroke-width="2.5"');
        if(zwei) arms += drag ? path('M27 83L36 86M44 81L48 88','none','stroke="#bda975" stroke-width="2.3"') : path('M21 80L30 85M99 67L107 73','none','stroke="#bda975" stroke-width="2.3"');
    }
    if(pose&&pose.key!=='high-guard'){
        const cuff=trim;
        const pts=pose.hands.map(h=>releasePoint(pose.grip,h));
        // wrist highlight follows the same anchors as the weapon.
        arms+=pts.map(([x,y])=>path(`M${x-3.5} ${y+3}l6 -1`,'none',`stroke="${cuff}" stroke-width="1.65"`)).join('');
    }
    if(!pose&&records.some(r=>r.id==='liuGloves')){
        arms+=path('M20 79L30 85M99 66L108 72','none','stroke="#cf9c71" stroke-width="2.2"');
    }
    const handColor=liu&&records.some(r=>r.id==='liuGloves')?'#543132':cinq?'#222834':skin;
    let hands = drag ? path('M29 88Q34 85 39 89L40 94L35 98L29 94Z', handColor) + path('M39 80Q44 77 49 81L50 86L45 90L39 86Z', handColor): path('M20 83Q25 81 29 85L30 91L25 94L20 91Z', handColor) + path('M98 68Q103 65 108 69L109 75L104 79L98 76Z', handColor);
    if (pose) {
        // 손잡이와 동일한 변환 좌표계에 양손을 배치한다.
        // 무기 각도나 위치를 바꾸어도 양손이 손잡이 위에서 벗어나지 않는다.
        const glove = liu?'#503039':cinq?'#222834': shi ? '#27262d' : skin, crease = shi ? '#655c62' : '#8d7565';
        hands = `<g data-pose-grips="${pose.key}" transform="${playerGripTransform(pose)}">${pose.hands.map((h,i)=>
            `<g data-grip="${i+1}" transform="translate(${h.x} ${h.y})">${path('M-3.5 -5.7Q-7 -3.8 -5.7 1.5L-4.6 4.6Q-.7 6.2 4.4 4.9L5.6 1.9L5.5 -2.5Q4.8 -5.1 2.2 -5.6Z',glove,'stroke-width="1.7"')}${path('M-3.4 -2.4Q.5 -.7 3.9 -2M-3 1.4L3.7 1.2','none',`stroke="${crease}" stroke-width=".85"` )}</g>`
        ).join('')}</g>`;
    }
    if(records.some(r=>r.id==='liuGloves'))hands=path('M21 86L28 89M99 71L106 74','none','stroke="#cfa173" stroke-width="1.2"');
    const legacyWeapon = playerWeaponLayer(records, school, form);
    // 얼굴을 가로지르는 자세에서는 팔을 머리 앞에 그려 올린 손과 소매의 연결이 끊기지 않게 한다.
    const armsLayer = `<g data-part="arms">${arms}</g>`, headLayer = `<g data-part="head">${head}</g>`;
    const upperLayers = pose?.armsOverHead ? headLayer+armsLayer : armsLayer+headLayer;
    return `<svg ${pose?'class="player-special-pose'+(pose.key==='heavy-guard'?' player-drag-pose':'')+'" data-player-pose="'+pose.key+'"':pairedKey?'class="player-special-pose" data-player-pose="'+pairedKey+'"':drag?'class="player-drag-pose"':''} viewBox="-66 -25 252 185" style="overflow:visible" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><ellipse cx="60" cy="141" rx="${pose?.legPath?47:38}" ry="6" fill="#0008"/><g stroke="#15191e" stroke-width="2.35" stroke-linejoin="round" stroke-linecap="round"><g data-part="back">${back}</g><g data-part="legs">${path(legPath,ring?'#c9c8bf':shi||liu?'#222228':'#424951')}${path(shoePath,'#25282e')}${pose?'':path('M40 105L38 127M78 105L81 127','none','stroke="#a9a7a4" stroke-width="1" opacity=".28"')}${shi?path(anklePath,'none','stroke="#d84b51" stroke-width="2.5"'):''}</g><g data-part="body">${body}${details}</g>${upperLayers}<g data-part="tattoos">${tattoos}</g><g data-part="weapon">${legacyWeapon}</g><g data-part="hands">${hands}</g></g></svg>`;

}

function currentPlayerSprite() {
    const a = typeof s !== 'undefined' ? s?.life?.social: null;
    return playerSprite(
        a?.member,
        a?.rank,
        typeof s !== 'undefined' ? s.loadout || []: [],
        typeof s !== 'undefined' ? s.life?.ring?.school: null,
        s?.battle?.visualCaduceusForm ?? null,
        a?.member?.startsWith('assoc_')?(associationState()?.section||6):6,
        0
    );
}

function previewPlayerSprites() {
    const d = el('dialog', null, document.body, 'zone-confirm enemy-gallery');
    el('h3', '아군 직위별 SVG 미리보기', d);
    const close = el('button', '닫기', d);
    close.onclick = () => d.close();
    const grid = el('div', null, d, 'enemy-gallery-grid');
    const defaults={thumb:['thumbMusket','thumbCarbine','thumbRifle','thumbHeavy'],index:['indexSword','indexRapier','chrysolyre'],middle:['loyaltyChain','loyaltyChain','loyaltyChain','loyaltyChain'],ring:['ringWeapon','ringWeapon','ringWeapon']};
    const add=(member,rank,name,section=6)=>{
        let id=member==='assoc_zwei'?'zweiHander':member==='assoc_shi'?'shiKatana':member==='assoc_cinq'?'cinqRapier':member==='assoc_liu'?liuDefaultWeapon(section):defaults[member]?.[rank];
        const records=id?[{id,slots:gear[id]?.placements?.[0]||['right']}]:[];
        const c=el('div',null,grid,'enemy-gallery-card');
        c.innerHTML=playerSprite(member,rank,records,'point',null,section);
        el('strong',(affiliations[member]?.name||'무소속')+(member?.startsWith('assoc_')?' '+section+'과':'')+' · '+name,c);
    };
    add(null,0,'일반');
    for(const [member,ranks] of Object.entries(playerSpriteRanks)){
        if(member.startsWith('assoc_'))for(let section=6;section>=1;section--)ranks.forEach((name,rank)=>add(member,rank,name,section));
        else ranks.forEach((name,rank)=>add(member,rank,name));
    }
    d.addEventListener('close',() => d.remove(), {once: true});
    d.showModal();
}
