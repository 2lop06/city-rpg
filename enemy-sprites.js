// ============================================================
// enemy-sprites.js — 적 캐릭터 SVG
// 적 ID·외형 스타일·무기 표현·미리보기. 기존 데이터가 없으면 기본 외형 사용.
// 제작용 안내: CREATOR_GUIDE.md 참고
// ============================================================

// Original vector silhouettes, matching the existing faceless combat actor.
const enemyArt = {
    ember: `<path fill="#494044" d="M35 92L25 137H48L60 108L72 137H96L85 91Z"/><path fill="#65504a" d="M32 39L49 25H73L91 40L84 99H36Z"/><path fill="#54454a" d="M33 40L13 48L5 87L23 99L39 70M89 40L108 48L117 88L99 99L82 70"/><path fill="#63504a" d="M43 17L56 7L76 15L83 35L70 48H48L38 32Z"/><path fill="none" stroke="#e59152" stroke-width="3" d="M57 10L53 26L66 32L59 47L69 61L52 76L61 96M16 54L24 69L14 86M99 53L93 70L107 87M43 103L37 125M78 105L85 126"/><path fill="#e8a15e" d="M45 28L57 30L48 35ZM64 30L77 27L72 35Z"/>`,
    siege: `<path fill="#424951" d="M29 91L20 135H47L57 105L71 135H99L88 91Z"/><path fill="#727b80" d="M28 37L44 26H78L94 38L86 96H35Z"/><path fill="#414a52" d="M42 15H78L86 39H34Z"/><path fill="#c8a56b" d="M43 27H77V32H43Z"/><path fill="#4b535b" d="M18 39H38L43 68L29 83H10L5 63ZM83 40H103L115 58L105 82H86L77 63Z"/><path fill="#8b9294" d="M90 74H113V126H90Z"/><path fill="#4a5158" d="M82 108H119V132H82Z"/><path fill="#30373d" d="M43 51H77V82H43Z"/><path stroke="#bda36c" d="M48 57H72M48 64H72M48 71H72"/>`,
    memory: `<path fill="#35323f" d="M47 48Q25 53 16 91L3 126L33 113L24 139L49 126L60 140L74 126L98 139L88 113L117 125L104 85Q95 55 73 48Z"/><path fill="#55505e" d="M37 35Q35 9 60 8Q85 9 83 35L72 57H48Z"/><path fill="#27262f" d="M48 21Q60 13 72 21L70 44L60 52L50 44Z"/><path fill="none" stroke="#8f819e" stroke-width="2" d="M38 65Q59 90 82 65M29 83Q60 110 91 83M44 100L35 123M77 100L85 123"/><path fill="#514a5b" d="M12 78Q4 58 18 49Q32 52 29 70L22 83ZM91 70Q88 52 102 49Q116 58 108 78L98 83Z"/>`,
    growth: `<path fill="#66504f" d="M34 90L17 137L40 130L57 109L70 138L99 137L85 92Z"/><path fill="#765c58" d="M33 40Q48 23 73 29L91 46L87 95Q61 111 33 94Z"/><path fill="#80665e" d="M42 19Q58 4 76 18L82 36L65 49L45 40Z"/><path fill="#6c5152" d="M33 42Q12 39 8 63L3 104L20 119L29 85L42 66M87 43Q108 37 114 65L119 105L101 117L92 81L78 65"/><path fill="#a77870" d="M60 49Q39 40 40 62Q41 82 60 91Q80 79 80 61Q79 41 60 49Z"/><path fill="none" stroke="#c28b7a" stroke-width="2" d="M60 49L57 65L66 73L60 91M40 58L24 67L17 92M80 58L98 68L106 94M51 98L38 119M72 98L84 120"/>`
};

// Stable variation: one ID has one appearance across reloads, group members can differ.
function spriteSeed(value){let n=2166136261;for(const ch of String(value))n=Math.imul(n^ch.charCodeAt(0),16777619);return n>>>0;}
function enemyHuman(coat='#78635b',kind='sword',head='hair',trim='#343a42',variant=0,leader=false){
    const v=Number(variant)>>>0, skin=['#b9a18c','#9b8172','#c5af98','#997b65'][v%4];
    const p=(d,f,e='')=>`<path d="${d}" fill="${f}" ${e}/>`;
    const stroke=(d,c,w=1)=>p(d,'none',`stroke="${c}" stroke-width="${w}"`);
    const melee=kind!=='gun'&&kind!=='fist';
    const heavy=['great','zweihander'].includes(kind);
    const two=heavy||kind==='gun';
    // Same shoulder-elbow-grip geometry for large weapons and firearms.
    const g=kind==='gun'?{x:75,y:74,angle:86,scale:1}:heavy?{x:76,y:67,angle:55,scale:.92}:{x:103,y:72,angle:16,scale:1};
    const localHands=kind==='gun'?[{x:0,y:0},{x:0,y:-24}]:heavy?[{x:0,y:1},{x:0,y:12}]:[{x:0,y:0}];
    const coords=localHands.map(h=>releasePoint(g,h)).sort((a,b)=>a[0]-b[0]);
    const arms=two?[
        gripSleeve([42,57],[34,83],coords[0]),gripSleeve([77,57],[87,81],coords[1])
    ].map(d=>p(d,coat)).join(''):p('M42 55L31 61L19 83L28 89L45 68Z',coat)+p('M76 55L86 61L94 76L100 66L109 72L97 88L87 85L73 68Z',coat);
    const blade=(l,w)=>p(`M${-w} -8V${-l+8}L0 ${-l}L${w} ${-l+8}V-8Z`,'#a8b5ba')+p(`M0 ${-l+1}L${w-1} ${-l+9}V-10H0Z`,'#59666d','stroke="none"')+stroke(`M${-w+1} -11V${-l+9}L0 ${-l+2}`,'#e9e9dc',1)+p(`M${-w-4} -10H${w+4}V-6H${-w-4}Z`,'#aa9978')+p(`M-3 -6H3V${heavy?16:6}H-3Z`,'#4f4540')+p(`M-5 ${heavy?16:6}H5v3H-5Z`,'#6e7779');
    const weapons={
        sword:blade(53,5),knife:blade(32,4),great:blade(79,9),zweihander:blade(87,7),
        gun:p('M-5 -50H5V-18H10V5H4V21H-8L-5 4H-10V-19H-5Z','#424952')+p('M-3 -57H3V-50H-3Z','#292d35')+p('M-7 -21H7V-6H-7Z','#70787c')+stroke('M-3 -47V-23M-7 -18H7','#b8b4a4',1.1),
        club:p('M-3 8L-4 -32H4L3 8Z','#55535a')+p('M-7 -51H7L11 -38L5 -29H-5L-11 -38Z','#8b8e8e')+stroke('M-5 -48H5M-7 -39H7','#c6bfa7',1.2),
        fist:p('M-8 -8L6 -10L10 -4L8 7L-6 9L-10 0Z','#65717c')+stroke('M-7 -4H7M-6 3H6','#a8b1b3',1.2)
    };
    let hair=['#25272e','#4a3832','#69655b','#37363e'][(v>>>3)%4];
    const face=p('M54 43H66L69 51L60 55L51 51Z',skin,'stroke-width="1.3"')+p('M43 30Q44 14 60 14Q78 14 77 31L73 43L60 48L47 43Z',skin);
    const heads={
        hair:face+p(v%2?'M42 32Q38 11 59 10L73 14Q83 21 78 36L65 24L53 30L44 39Z':'M43 34Q39 11 62 12Q82 16 78 35L67 22L45 39Z',hair)+stroke('M46 25Q53 15 64 16','#77736b',1),
        hood:p('M39 36Q34 14 48 8L60 5L74 10Q85 18 81 38L74 49H46Z',trim)+p('M46 26L60 18L74 26L71 43L60 47L49 43Z',skin)+stroke('M42 31L47 16L60 10M76 31L72 17', '#83858a',1),
        helmet:p('M40 33Q38 15 52 10H68Q82 15 81 33L74 48H46Z','#5b6570')+p('M43 28L77 26V37L70 40H49L43 36Z','#20252d')+stroke('M45 25L51 14H68L75 24M47 40L54 44M73 40L67 44','#96a0a4',1.2)+p('M48 31H72V33H48Z','#d0ae79','stroke="none"'),
        mask:face+p('M42 31L78 28L74 45L60 49L47 45Z','#515a62')+p('M43 28Q44 11 62 12Q78 15 79 28Z',hair)+stroke('M48 36L60 39L72 35M55 42H65','#959b9e',1.1)
    };
    const gearLayer=`<g data-enemy-weapon="${kind}" transform="${playerGripTransform({grip:g})}">${weapons[kind]||weapons.sword}${localHands.map(h=>`<g transform="translate(${h.x} ${h.y})">${p('M-4 -5Q-7 -3 -5 3L-3 5H4L6 2L5 -4Z',head==='helmet'||kind==='gun'?'#303943':skin,'stroke-width="1.5"')}${stroke('M-3 -1H3M-2 2H3','#968171',.75)}</g>`).join('')}</g>`;
    const long=heavy||leader||v%3===0;
    const back=long?p('M42 49L27 57L20 126L43 131L60 109L79 132L100 126L88 57L77 49Z',trim)+stroke('M28 69L25 121M90 68L96 122','#72747a',1.1):'';
    const leg=p(two?'M42 99L31 113L25 135L42 138L55 116L60 109L75 120L91 138L102 134L88 112L77 99Z':'M42 99L34 138H48L59 108L70 138H85L77 99Z','#3d434b')
        +p(two?'M25 132L41 134L44 139H22V136ZM90 132L102 131L106 137V139H88Z':'M34 132H48V138H31ZM70 132H85L89 138H70Z','#232830')+stroke('M41 112L39 128M78 112L82 128','#858582',.9);
    const body=p('M42 49L30 106H87L77 49Z',coat)+p('M44 50L60 76L76 50L65 102H53Z',trim)
        +p('M42 52L36 101H42L49 68Z','#fff','stroke="none" opacity=".065"')
        +p('M76 52L86 104H79L71 71Z','#000','stroke="none" opacity=".2"')
        +stroke('M43 52L38 67L48 73L44 80L55 98M77 52L83 67L72 73L76 80L65 98','#9a9690',1.2)
        +p('M37 91L48 89V95H37ZM72 89L83 91V95H72Z',trim,'stroke-width="1.1"')
        +p('M38 99H82V104H38Z','#262c32','stroke-width="1"')
        +p('M56 99H64V104H56Z','#9f9074','stroke-width="1"');
    const details=(leader?p('M35 54L47 50L49 56L38 61ZM72 50L85 54L82 61L70 56Z','#b9a271','stroke-width="1.3"'):v%3===1?p('M35 58L42 54L47 60L42 66L34 63Z','#82776b','stroke-width="1.2"'):'')+Array.from({length:3},(_,i)=>`<circle cx="64" cy="${79+i*6}" r="1.2" fill="#9c8d77" stroke="none"/>`).join('');
    return back+leg+body+details+(heads[head]||heads.hair)+arms+(!two?p('M20 83Q25 81 30 85L30 91L25 94L20 91Z',skin,'stroke-width="1.5"'):'')+gearLayer;
}

// 적별 기본 외형 스타일. 신규 적은 ID를 추가하여 의복·무기 스타일을 적용할 수 있다.
const enemyStyles = {
    thug: ['#78635b', 'knife', 'hood'],
    iron: ['#54636a','club','helmet','#454c51'],
    flame: ['#815048','club','mask','#402f29'],
    shi: ['#3d424b','knife','mask','#552e37'],
    thumbTraitor: ['#6b4140','gun','hair','#352b30'],
    thumbRebel: ['#674548','great','mask','#4e3033'],
    thumbGuard: ['#75403d','gun','helmet','#544047'],
    guard: ['#626d72', 'zweihander', 'helmet'],
    agent: ['#4e555e', 'sword', 'mask'],
    index_blockade: ['#66574f', 'club', 'helmet'],
    index_blade: ['#777b7b', 'sword', 'hood', '#d0c9b9'],
    index_guard: ['#56636c', 'fist', 'helmet'],
    index_executor: ['#4b5964', 'great', 'hair'],
    index_proxy: ['#77766e', 'sword', 'hood', '#bcb8ac'],
    indexFirstTarget: ['#6c6258', 'knife', 'hair'],
    directiveCyborg: ['#697780', 'fist', 'helmet'],
    directiveExecutor: ['#b9b8af', 'great', 'hair', '#292e35'],
    starMission: ['#5d535e', 'sword', 'mask'],
    veteran: ['#424850', 'great', 'hair', '#252a30']
};
const fixerEnemyStyles = [
    ['#78635b', 'knife', 'hood'],
    ['#74614d', 'club', 'mask'],
    ['#62536a', 'sword', 'hair'],
    ['#505e66', 'gun', 'helmet'],
    ['#4a505b', 'great', 'mask'],
    ['#4d414d', 'great', 'hood']
];

function enemyStyle(id,variant=0){
    const e=enemies[id]||{},seed=spriteSeed(id+':'+variant);
    let st=enemyStyles[e.boss]||enemyStyles[id];
    const d=Number(id.match(/([0-5])$/)?.[1]||0);
    if(/^(?:fixer|liu)Enemy[0-5]$/.test(id))st=fixerEnemyStyles[d];
    if(id.startsWith('fixerDuelEnemy'))st=[['#6e6472','#665a6c','#526775','#4a627e','#344e71','#3f4965'][d],d<2?'knife':d<4?'sword':'great',d%2?'hood':'hair','#353c49'];
    if(id.startsWith('fixerAssassinationEnemy'))st=[['#76695e','#5c5555','#5a475b','#535b65','#40434d','#353b41'][d],d<2?'knife':d<4?'gun':'great',d%2?'mask':'hood','#292d35'];
    if(id.startsWith('fixerRuinEnemy'))st=['#56544d','great','mask','#3d4648'];
    if(id.startsWith('bearer_'))st=id.endsWith('Force')?['#71604c','great','helmet','#594b39']:id.endsWith('Speed')?['#486d81','knife','hair','#34485b']:id.endsWith('Flame')?['#7a4538','sword','mask','#603a2b']:['#4e6366','sword','hood','#343e4d'];
    if(id.startsWith('revenge_'))st=fixerEnemyStyles[seed%fixerEnemyStyles.length];
    if(id.startsWith('liuEnemy')&&variant)st=[st?.[0]||'#665b55',['sword','club','knife','gun','great'][(d+variant)%5],variant%2?'mask':'hair',st?.[3]||'#343a42'];
    return st||fixerEnemyStyles[seed%fixerEnemyStyles.length];
}
// Only enemies drawn with an actual firearm use the ranged recoil/tracer presentation.
function enemyUsesRanged(id,variant=0) {
    const e=enemies[id]||{};
    return !e.ruinTheme&&!e.boss&&!/^ruinEnemy[0-3](Return)?$/.test(id)&&
        !['echo','oracleDummy'].includes(id)&&enemyStyle(id,variant)[1]==='gun';
}
// Original creatures, not human recolors or flat emblems. Guardians stand tall; return hunters
// use separate lower, predatory geometry. Depth adds segmented material and anatomy.
function ruinCreatureArt(key,depth,ret,f,c){
    const p=(d,fill=f,e='')=>`<path d="${d}" fill="${fill}" ${e}/>`;
    const l=(d,w=1.6,o=1)=>p(d,'none',`stroke="${c}" stroke-width="${w}" opacity="${o}"`);
    const face=(d)=>p(d,c,'stroke="none"')+l(d,.9,.7);
    const gem=(x,y,r=5)=>p(`M${x} ${y-r}l${r*.65} ${r} -${r*.65} ${r} -${r*.65} -${r}Z`,c,'stroke-width="1.1"');
    const dot=(x,y,r,fill=c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="none"/>`;
    let body='',extra='';
    switch(key){
        case 'ember':
            if(ret){
                body=p('M30 94L15 118L5 134H29L38 112M72 99L88 116L90 135H114L106 108L85 85')+p('M23 92Q19 70 39 56L70 58L88 80L83 108L42 113Z')+p('M77 64L96 44L110 54L119 76L107 93L89 88Z')+p('M43 64L29 39L53 49L62 22L74 48L91 35L83 67Z',c,'stroke-width="1.6"')+l('M30 91L49 78L55 102L72 89M91 71L112 66M18 119L25 124M100 117L108 126',2.3);
                extra=face('M95 62L111 64L100 70Z');
            }else{
                body=p('M34 92L23 110L17 137H46L55 109L65 109L76 137H103L94 111L85 92Z')+p('M32 43L17 47L8 75L5 102L27 110L39 81L43 58Z')+p('M88 43L104 47L112 75L116 105L94 110L81 81L77 57Z')+p('M32 42L48 28H76L91 43L86 92L67 110H49L34 92Z')+p('M42 21L34 8L51 15L60 -1L70 15L88 8L81 23L76 42H45Z')+p('M47 62L60 47L75 62L65 84L56 90Z','#352b2b')+face('M45 29L56 31L51 37ZM64 31L77 28L70 37Z')+l('M51 19L60 25L68 17M34 49L47 58L42 74L54 92M86 49L73 58L77 74L67 93M19 57L24 78L12 92M100 57L96 78L109 91M37 108L31 127M82 108L88 127',2.3);
                extra=gem(60,67,10);
            }
            if(depth>=2)extra+=p(ret?'M36 57L39 36L48 52L55 27L62 52L70 37L77 58Z':'M25 49L11 29L33 36L45 49M95 49L109 29L87 36L75 49',c,'stroke-width="1.1" opacity=".8"');
            break;
        case 'blood':
            if(ret){
                body=p('M41 78Q22 72 12 90L1 120L13 130L22 108L40 99M73 79Q100 70 113 95L119 120L108 130L98 107L79 99')+p('M37 99L22 126L30 137L56 118M70 99L98 125L91 137L64 119')+p('M32 60Q60 40 88 60L99 88L78 109H43L21 88Z')+p('M42 58L37 41L51 47L60 21L69 47L85 41L79 58Z')+face('M43 73L58 80L43 82ZM77 73L62 80L77 82Z')+l('M60 53V72L50 88L61 104L70 88L60 72M16 93L24 98M104 93L95 98',2.5);
            }else{
                body=p('M42 92L22 120L14 138L34 135L54 108M78 92L98 120L106 138L86 135L66 108')+p('M32 49L12 56L1 98L19 107L38 80M88 49L108 56L119 98L101 107L82 80')+p('M35 47Q60 27 85 47L92 82Q77 109 60 111Q42 109 28 82Z')+p('M43 29L30 8L50 18L60 3L70 18L90 8L77 29L72 45H48Z')+face('M43 28L57 32L48 36ZM77 28L63 32L72 36Z')+l('M60 41V57L48 69L61 82L51 96M60 57L74 68L65 81L72 96M32 54L20 68L24 83L12 97M88 54L100 68L96 83L108 97',2.6);
                extra=p('M45 73Q60 59 75 73L60 98Z',c,'opacity=".67" stroke-width="1"');
            }
            if(depth>=2)extra+=l(ret?'M32 62Q6 46 12 29Q26 47 42 52M88 62Q114 46 108 29Q94 47 78 52':'M28 53Q12 14 19 4Q30 25 43 45M92 53Q108 14 101 4Q90 25 77 45',4);
            break;
        case 'echo':
            if(ret){
                body=p('M31 82L15 99L8 137H28L43 109M89 82L105 99L112 137H92L77 109')+p('M30 61L46 45H74L90 61L101 107L78 124H42L19 107Z')+p('M37 73Q60 51 83 73L91 102H29Z','#35322e')+p('M45 80Q60 68 75 80L83 103H37Z',c,'stroke-width="1.4"')+p('M46 31H74L83 48L70 64H50L37 48Z')+face('M43 45L57 47L49 52ZM77 45L63 47L71 52Z');
            }else{
                body=p('M40 96L24 122L18 138H46L55 114L65 114L74 138H102L96 122L80 96Z')+p('M29 43L13 48L4 72L13 94L34 88L43 66Z')+p('M91 43L107 48L116 72L107 94L86 88L77 66Z')+p('M38 35L46 22H74L82 35L87 53L80 99L60 113L40 99L33 53Z')+p('M41 53Q60 38 79 53L85 86H35Z','#302e30')+p('M46 55Q60 43 74 55L80 83H40Z',c,'stroke-width="1.4"')+p('M50 14H70L76 28L69 39H51L44 28Z')+face('M48 26L57 28L52 31ZM72 26L63 28L68 31Z')+l('M33 89H87M41 94H79M15 52L33 61M10 75L28 79M105 52L87 61M110 75L92 79M34 123H45M75 123H86',2);
                extra=l('M50 58Q60 51 70 58M45 77H75',1.4,.8);
            }
            if(depth>=2)extra+=p(ret?'M20 92L12 73L25 64L39 68M100 92L108 73L95 64L81 68':'M12 50L4 35L17 26L32 31L41 44M108 50L116 35L103 26L88 31L79 44',f,'stroke="'+c+'" stroke-width="1.3"');
            break;
        case 'rift':
            // angular four-legged crystalline creature, taller fragments at greater depth
            body=p(ret?'M26 81L9 100L4 135H23L37 105M45 90L35 118L39 135H55L57 107M73 90L85 120L81 135H65L63 108M94 81L111 100L116 135H97L83 105':'M25 75L6 103L3 137H23L42 105M46 94L35 118L40 137H55L58 106M74 94L85 118L80 137H65L62 106M95 75L114 103L117 137H97L78 105')+p(ret?'M26 66L41 51L60 63L80 50L96 65L88 99L60 110L32 99Z':'M27 55L43 33L60 50L80 32L95 54L85 99L60 111L35 99Z')+p(ret?'M45 49L60 24L78 49L69 69L51 69Z':'M43 33L60 4L77 33L69 53L51 53Z',f)+face(ret?'M48 47L59 43L70 47L60 55Z':'M48 32L59 27L73 32L60 41Z')+l('M29 69L47 83L60 74L74 83L91 69M47 83L43 99M74 83L78 99M18 103L12 128M102 103L108 128',1.7);
            extra=gem(60,89,9);
            if(depth>=2)extra+=p('M28 57L15 21L39 42L43 59ZM92 57L105 21L81 42L77 59Z',c,'stroke-width="1.4" opacity=".75"');
            break;
        case 'oblivion':
            if(ret){
                body=p('M41 52Q15 58 16 96L2 133L27 124L44 138L60 117L76 138L93 124L118 133L104 96Q105 58 79 52Z')+p('M21 84Q6 68 3 81L17 105L29 93M99 84Q114 68 117 81L103 105L91 93')+p('M38 44Q34 19 60 17Q86 19 82 44L72 66H48Z')+p('M46 37Q60 26 74 37L70 53L60 62L50 53Z','#23232e')+face('M50 43L59 47L55 50ZM70 43L61 47L65 50Z')+l('M28 100Q44 116 60 105Q76 116 92 100M40 76Q60 92 80 76',1.8);
            }else{
                body=p('M42 43Q23 50 20 86L9 127L1 139L39 130L48 143L60 126L72 143L81 130L119 139L111 127L100 86Q97 50 78 43Z')+p('M34 57Q12 44 6 67L10 99L25 108L37 87M86 57Q108 44 114 67L110 99L95 108L83 87')+p('M37 36Q32 11 60 6Q88 11 83 36L73 58H47Z')+p('M46 27Q60 15 74 27L70 47L60 55L50 47Z','#21202c')+face('M49 34L59 38L54 41ZM71 34L61 38L66 41Z')+l('M30 68Q60 95 90 68M24 89Q60 116 96 89M35 106L28 126M85 106L92 126',1.8);
                extra=gem(60,85,8);
            }
            if(depth>=2)extra+=`<ellipse cx="60" cy="${ret?66:52}" rx="44" ry="39" fill="none" stroke="${c}" stroke-width="1.3" stroke-dasharray="2 9" opacity=".7"/>`;
            break;
        case 'storm':
            // floating conductor, disconnected articulated magnetic limbs
            body=p(ret?'M29 73L44 53H76L92 73L84 98L60 112L36 98Z':'M38 38L60 25L82 38L92 64L80 94L60 107L40 94L28 64Z')+p(ret?'M18 75L3 90L15 112L36 101L27 84ZM102 75L117 90L105 112L84 101L93 84Z':'M20 43L5 62L13 90L35 76L32 54ZM100 43L115 62L107 90L85 76L88 54Z')+p(ret?'M40 110L19 123L34 136L50 120M80 110L101 123L86 136L70 120':'M40 105L29 126L44 136L54 113M80 105L91 126L76 136L66 113')+p(ret?'M42 47L59 23L77 47L69 61H51Z':'M43 21L60 5L77 21L69 37H51Z')+face(ret?'M50 45H70L60 53Z':'M50 20H70L60 28Z')+p('M64 48L45 70H59L51 92L76 66H61Z',c,'stroke-width="1"')+l('M28 64L21 70L35 79M92 64L99 70L85 79M43 100L54 111M77 100L66 111',2.2);
            if(depth>=2)extra+=l('M9 45L19 34L13 23L29 16M111 45L101 34L107 23L91 16',2.2);
            break;
        case 'still':
            if(ret){
                body=p('M40 87L19 111L8 135H30L51 109M80 87L101 111L112 135H90L69 109')+p('M34 54L11 63L5 86L25 92L40 72M86 54L109 63L115 86L95 92L80 72')+p('M40 48L60 35L80 48L92 83L60 108L28 83Z')+p('M43 31L60 11L77 31L68 49H52Z')+face('M48 31L60 25L72 31L60 35Z')+l('M40 67L60 77L80 67M43 86L60 95L77 86',1.8);
            }else{
                body=p('M45 82L39 106L24 138L44 134L60 105L76 134L96 138L81 106L75 82Z')+p('M40 45L21 54L6 78L12 89L33 73L49 56M80 45L99 54L114 78L108 89L87 73L71 56')+p('M43 36L60 29L77 36L83 66L74 91L60 105L46 91L37 66Z')+p('M44 22L60 4L76 22L69 40H51Z')+face('M48 22L60 16L72 22L60 27Z')+p('M60 43L72 61L60 84L48 61Z',c,'opacity=".85" stroke-width="1.2"')+l('M16 77L29 65M104 77L91 65M48 91L60 98L72 91',1.8);
            }
            if(depth>=2)extra+=p(ret?'M34 60L16 43L26 39L46 54M86 60L104 43L94 39L74 54':'M34 43L13 17L26 15L47 36M86 43L107 17L94 15L73 36',c,'stroke-width="1.1" opacity=".65"');
            break;
    }
    // Light seams and wear increase with depth. Highest guardians carry distinctive silhouettes.
    const deep=depth>=3&&!ret?l('M18 47Q8 20 32 10M102 47Q112 20 88 10',1,.7)+`<ellipse cx="60" cy="65" rx="56" ry="61" fill="none" stroke="${c}" stroke-width=".8" stroke-dasharray="2 12" opacity=".4"/>`:'';
    const sparks=Array.from({length:Math.max(1,depth)},(_,i)=>dot(18+i*8,35+i*6,1.7-i*.25)+dot(102-i*8,35+i*6,1.7-i*.25)).join('');
    return `<g>${deep}${body}${extra}${sparks}</g>`;
}

// 적 ID의 SVG 반환.
function enemySprite(id,variant=0,leader=false) {
    const e = enemies[id] || {}, boss = e.boss;
    let art = enemyArt[boss];
    if(/^ruinEnemy[0-3](Return)?$/.test(id)){
        const i=Number(id[9]), ret=id.endsWith('Return');
        // Common entrance and legacy depth variants: stone, broken mechanism, spatial creature, deep watcher.
        const palettes=[['#66615b','#bca681'],['#414d58','#81cad1'],['#51435f','#c5a2e9'],['#2d354e','#eadab0']];
        const [f,c]=palettes[i];
        art=ruinCreatureArt(['echo','storm','rift','oblivion'][i],i+1,ret,f,c);
    }
    if(e.ruinTheme){
        const t=ruinThemes[e.ruinTheme];
        art=ruinCreatureArt(e.ruinTheme,e.ruinDepth,e.ruinReturn,t.dark,t.color);
    }
    if (!art) {
        if (id === 'echo') art = enemyArt.memory;
        if (id === 'oracleDummy') art = '<path d="M55 45H65V138H55Z" fill="#7b6550"/><path d="M29 48H91L83 100H37Z" fill="#8b7760"/><circle cx="60" cy="29" r="17" fill="#a18b70"/><path d="M20 138H100" stroke="#7b6550" stroke-width="7"/><path d="M40 62H80M39 75H81M42 88H78M59 15V42" stroke="#d3b58a" stroke-width="1.6"/>';
        art=art||enemyHuman(...enemyStyle(id,variant).slice(0,3),enemyStyle(id,variant)[3]||'#353942',spriteSeed(id+':'+variant),leader||id.startsWith('bearer_'));
    }
    if(id==='pilgrimage_enemy_2')art+='<path d="M42 44L28 65L35 92L48 83M78 44L92 65L85 92L72 83" fill="none" stroke="#a9b8ee" stroke-width="2.1"/><circle cx="60" cy="62" r="12" fill="none" stroke="#e3d4a2" stroke-width="1.3" stroke-dasharray="4 4"/>';
    if(enemyArt[boss]||id==='echo'){
        const extra={
            ember:'M30 56L36 73L27 85M88 56L82 73L93 85M45 23L56 17L76 22M39 100L51 96M70 96L83 100',
            siege:'M32 44L44 34H77L88 44M35 91H85M25 48L34 56M96 48L87 56M90 111H111',
            memory:'M39 64L51 59M81 64L69 59M42 89L48 100M78 89L72 100',
            growth:'M41 36L50 24L61 21L74 26M30 67L23 77L17 100M90 67L97 77L103 100M38 96L47 105'
        };
        art+=`<path d="${extra[boss]||extra.memory}" fill="none" stroke="#dcd3c3" stroke-width="1.1" opacity=".35"/>`;
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-66 -25 252 185" aria-hidden="true"><ellipse cx="60" cy="141" rx="38" ry="6" fill="#0008"/><g stroke="#15191e" stroke-width="2.35" stroke-linejoin="round" stroke-linecap="round">${art}</g></svg>`;
}

function previewEnemySprites() {
    const d = el('dialog', null, document.body, 'zone-confirm enemy-gallery');
    el('h3', '적 SVG 미리보기', d);
    const close = el('button', '닫기', d);
    close.onclick = () => d.close();
    const grid = el('div', null, d, 'enemy-gallery-grid');
    for (const[id, e] of Object.entries(enemies)) {
        const c = el('div', null, grid, 'enemy-gallery-card');
        const a = el('div', null, c, 'enemy-gallery-art');
        a.innerHTML = enemySprite(id);
        el('small', e.name, c);
        el('small',id,c,'muted');
    }
    d.addEventListener('close',() => d.remove(), {once: true});
    d.showModal();
}
