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

function enemyHuman(coat = '#78635b', kind = 'sword', head = 'hair', trim = '#343a42') {
    // Weapon grips are centered on the shared right-hand anchor (103,72).
    // Keep the grip just inside the fist; move guard and blade together.
    const blade = (shape, guard, tip) => `<g transform="translate(103 72) rotate(12)"><path d="M-3 -7H3V7H-3Z" fill="#55483e"/><g transform="translate(0 5)"><path d="${shape}" fill="#c6d2d4"/><path d="M0 -16V${tip}" stroke="#f1f3ef" stroke-width="1.4"/><path d="${guard}" fill="#bba16f"/></g><path d="M-4 6H4V9H-4Z" fill="#777d80"/></g>`;
    const weapons = {
        sword: blade('M-5 -13L-5 -47L0 -57L5 -47V-13Z', 'M-10 -15H10V-10H-10Z', -40),
        knife: blade('M-4 -13V-25L3 -36L5 -22V-13Z', 'M-7 -15H7V-10H-7Z', -25),
        great: blade('M-8 -13V-52L0 -66L8 -52V-13Z', 'M-13 -16H13V-10H-13Z', -40),
        zweihander: blade('M-7 -13V-49L-5 -57L0 -66L5 -57L7 -49V-13Z', 'M-14 -19L-9 -14H9L14 -19V-12L9 -9H-9L-14 -12Z', -40),
        gun: '<path d="M91 65H119V73H106L103 84H96L98 73H91Z" fill="#505861"/>',
        club: '<path d="M98 79L111 28L118 30L106 82Z" fill="#66696a"/><path d="M108 28L119 31L115 47L104 44Z" fill="#92908a"/>',
        fist: '<path d="M97 62L111 60L116 71L107 80L96 76Z" fill="#747d83"/>'
    };
    const heads = {
        hair: '<circle cx="60" cy="33" r="16" fill="#b8a18c"/><path d="M43 32Q39 8 64 13Q82 16 78 36L65 24L45 38Z" fill="#24282e"/>',
        hood: '<path d="M40 37Q37 9 60 9Q83 9 80 37L73 49H47Z" fill="' + trim + '"/><path d="M49 25Q60 19 71 25L69 42H51Z" fill="#b8a18c"/>',
        helmet: '<path d="M42 34Q40 13 60 12Q80 13 79 34L72 48H48Z" fill="#606a73"/><path d="M44 30H77V38H44Z" fill="#252b31"/>',
        mask: '<circle cx="60" cy="33" r="17" fill="#b8a18c"/><path d="M43 31L78 28L74 45H48Z" fill="#515a62"/><path d="M43 29Q45 10 62 12Q77 14 79 29Z" fill="#292e35"/>'
    };
    return `<path d="M42 99L34 138H48L59 108L70 138H85L77 99" fill="#424951"/><path d="M42 49L30 106H87L77 49Z" fill="${coat}"/><path d="M44 50L60 83L76 50L65 109H51Z" fill="${trim}"/><path d="M38 79H82M42 97H78" stroke="${trim}" stroke-width="3"/>${heads[head]}<path d="M42 55L31 61L19 83L28 89L45 68Z" fill="${coat}"/><path d="M76 55L86 61L94 76L100 66L109 72L97 88L87 85L73 68Z" fill="${coat}"/>${weapons[kind]}<path d="M20 83Q25 81 29 85L30 91L25 94L20 91Z" fill="#b8a18c"/><path d="M98 68Q103 65 108 69L109 75L104 79L98 76Z" fill="#b8a18c"/>`;
}

// 적별 기본 외형 스타일. 신규 적은 ID를 추가하여 의복·무기 스타일을 적용할 수 있다.
const enemyStyles = {
    thug: ['#78635b', 'knife', 'hood'],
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

// 적 ID의 SVG 반환. 특별 외형이 없으면 일반 적 스타일을 선택한다.
function enemySprite(id) {
    const e = enemies[id] || {}, boss = e.boss;
    let art = enemyArt[boss];
    if(/^ruinEnemy[0-3](Return)?$/.test(id)){
        const i=Number(id[9]), ret=id.endsWith('Return');
        const color=['#695e54','#434a57','#565063','#282e44'][i];
        const glow=['#d2a978','#81cad1','#c4a1e7','#e5dbb2'][i];
        art=`<g fill="${color}"><path d="M28 98L12 137L37 130L49 108L60 135L76 108L92 137L110 130L88 92Z"/><path d="M28 47L13 88L34 104L44 69L76 69L84 103L107 90L92 46L70 29H48Z"/><path d="M39 38L${ret?42:34} 12L58 24L82 8L88 37L73 68L48 65Z"/><path d="M38 76L60 64L82 76L74 108L45 106Z"/></g><path fill="${glow}" d="M44 37L60 30L77 37L60 53Z"/><path fill="none" stroke="${glow}" stroke-width="2" d="M60 57L56 76L66 89L54 105"/>${i>=2?'<circle cx="60" cy="45" r="34" fill="none" stroke="'+glow+'" stroke-dasharray="3 8" opacity=".8"/>':''}`;
    }
    if(e.ruinTheme){
        const t=ruinThemes[e.ruinTheme],d=e.ruinDepth,ret=e.ruinReturn,c=t.color,f=t.dark;
        // 테마별 고유 실루엣. 동일 테마 내에서는 깊이·귀환 적에 따라 크기 및 장식 변화.
        const shapes={
            ember:'M25 118Q9 82 34 59L25 35L48 46L60 7L73 46L99 26L86 60Q113 97 94 125L60 137Z',
            blood:'M29 128L10 91L29 43L41 56L36 17L60 35L86 15L79 57L94 41L112 91L94 129L72 108L60 140L48 108Z',
            echo:'M15 118L31 48L43 23L77 23L90 48L106 118L89 132H31Z',
            rift:'M14 115L32 61L21 43L48 50L60 6L75 50L100 37L89 65L111 115L86 131L60 121L35 137Z',
            oblivion:'M7 135Q24 102 24 67Q25 18 60 15Q95 18 96 68Q98 102 113 135L85 126L60 140L35 127Z',
            storm:'M11 130L32 85L15 65L44 55L39 16L61 32L87 9L83 52L109 63L91 89L110 129L72 111L60 138L48 111Z',
            still:'M34 132L19 93L45 66L33 40L60 8L88 40L75 66L101 93L85 132L60 107Z'
        };
        const motifs={
            ember:'M48 113Q31 91 51 69Q49 91 64 89Q79 65 74 49Q100 91 78 119Z',
            blood:'M60 28L48 59L65 78L51 100L60 121L75 92L61 75L73 51Z',
            echo:'M39 70Q60 47 81 70L81 97L39 97Z M45 103H75V109H45Z',
            rift:'M60 25L47 73L65 64L53 108L78 54L60 64Z',
            oblivion:'M43 55Q60 39 77 55L60 75Z M47 109Q60 89 73 109L60 123Z',
            storm:'M64 25L42 70H60L49 112L81 63H63Z',
            still:'M60 22Q83 39 61 59Q36 41 60 22Z M60 66Q80 91 60 114Q40 91 60 66Z'
        };
        art=`<g transform="translate(60 140) scale(${ret?.87:1}) translate(-60 -140)"><path d="${shapes[e.ruinTheme]}" fill="${f}"/><path d="${motifs[e.ruinTheme]}" fill="${c}"/><path d="M44 45L54 49M66 49L76 45" stroke="${c}" stroke-width="3"/>${d>1?`<ellipse cx="60" cy="70" rx="47" ry="52" fill="none" stroke="${c}" stroke-width="1.2" stroke-dasharray="${d===3?'2 5':'12 8'}" opacity=".8"/>`:''}</g>`;
    }
    if (!art) {
        let style = enemyStyles[boss] || enemyStyles[id];
        if (id === 'echo') art = enemyArt.memory;
        if (id === 'oracleDummy') art = '<path d="M55 45H65V138H55Z" fill="#7b6550"/><path d="M29 48H91L83 100H37Z" fill="#8b7760"/><circle cx="60" cy="29" r="17" fill="#a18b70"/><path d="M20 138H100" stroke="#7b6550" stroke-width="7"/>';
        if (/^(?:fixer(?:Duel|Assassination|Ruin)?|liu)Enemy[0-5]$/.test(id)) style = fixerEnemyStyles[Number(id.slice(-1))];
        if (id.startsWith('fixerDuelEnemy')) style = ['#505e6b', 'sword', 'hair'];
        if (id.startsWith('fixerRuinEnemy')) style = ['#56544d', 'great', 'mask'];
        if (id.startsWith('bearer_')) style = ['#514654', 'great', 'hair'];
        if (id.startsWith('revenge_')) style = fixerEnemyStyles[Array.from(id).reduce((a, c) => a + c.charCodeAt(0), 0) % 5];
        art = art || enemyHuman(...(style || ['#78635b', 'sword', 'hair']));
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 150" aria-hidden="true"><ellipse cx="60" cy="141" rx="38" ry="6" fill="#0008"/><g stroke="#15191e" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${art}</g></svg>`;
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
    }
    d.addEventListener('close',() => d.remove(), {once: true});
    d.showModal();
}
