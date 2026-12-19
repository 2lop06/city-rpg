// ============================================================
// weapon-effects.js — 아군 스킬 시각 효과
// 고유 스킬 이름에 대응하는 이펙트와 미리보기. 수치/판정은 equipment.js/battle.js에서 처리.
// 제작용 안내: CREATOR_GUIDE.md 참고
// ============================================================

// Visual-only skill effects. SVG coordinates are local to the combat arena.
// 아군 고유 스킬 이름별 시각효과.
const weaponEffectArt = {
    '팡트':['#92d3ff','melee','<path d="M8 82L192 70L198 85L192 98Z" fill="currentColor"/><path d="M33 85H190" stroke="#fff" stroke-width="2"/>'],
    '리포스트':['#b5dbff','melee','<path d="M18 125Q75 90 192 39L169 62L29 132Z" fill="currentColor"/><path d="M27 125L190 42" stroke="#fff" stroke-width="2"/>'],
    '플레슈':['#8abaff','melee','<path d="M3 111L191 58L198 65L191 76Z M10 92L155 61L22 97Z" fill="currentColor"/><path d="M23 109L191 65" stroke="#fff" stroke-width="3"/>'],
    '앙 가르드':['#7ca8dc','self','<circle cx="100" cy="85" r="48" fill="none" stroke="currentColor" stroke-width="3"/><path d="M100 25V45M100 125V145M40 85H60M140 85H160" stroke="#e4d1a1" stroke-width="2"/>'],
    '파라드':['#b6d6fb','self','<path d="M43 135Q5 49 109 20Q46 61 59 132Z" fill="currentColor"/><path d="M51 129L145 42" stroke="#e4d1a1" stroke-width="4"/>'],
    '찰나': ['#ff555c','melee','<path d="M7 147Q80 82 193 26Q125 86 28 151Z" fill="currentColor"/><path d="M12 146Q93 77 188 29" fill="none" stroke="#ffc4bd" stroke-width="3"/>'],
    '적선': ['#e64653','melee','<path d="M4 128Q60 38 194 15Q112 67 27 147Z" fill="currentColor"/><path d="M11 129Q85 53 188 18" fill="none" stroke="#fff1e6" stroke-width="4"/><path d="M33 150L170 54" stroke="#ec6d72" stroke-width="2"/>'],
    '흐트러지지 않는 호흡':['#c34d58','self','<circle cx="100" cy="85" r="52" fill="none" stroke="currentColor" stroke-width="3"/><path d="M100 18V39M100 131V152M33 85H54M146 85H167" stroke="#ffc4bd" stroke-width="2"/>'],
    '지령': [
        '#168cff',
        'target',
        '<g fill="#24c9ff" stroke="#0758dc" stroke-width="5" stroke-linejoin="round" transform="translate(100 85) scale(.88) translate(-100 -85)"><path d="M100 85 C77 70 70 44 100 15 C130 44 123 70 100 85Z" transform="rotate(0 100 85)"/><path d="M100 85 C77 70 70 44 100 15 C130 44 123 70 100 85Z" transform="rotate(72 100 85)"/><path d="M100 85 C77 70 70 44 100 15 C130 44 123 70 100 85Z" transform="rotate(144 100 85)"/><path d="M100 85 C77 70 70 44 100 15 C130 44 123 70 100 85Z" transform="rotate(216 100 85)"/><path d="M100 85 C77 70 70 44 100 15 C130 44 123 70 100 85Z" transform="rotate(288 100 85)"/><g fill="#0758dc" stroke="none"><path d="M100 82 Q87 64 100 57 Q113 64 100 82Z" transform="rotate(0 100 85)"/><path d="M100 82 Q87 64 100 57 Q113 64 100 82Z" transform="rotate(72 100 85)"/><path d="M100 82 Q87 64 100 57 Q113 64 100 82Z" transform="rotate(144 100 85)"/><path d="M100 82 Q87 64 100 57 Q113 64 100 82Z" transform="rotate(216 100 85)"/><path d="M100 82 Q87 64 100 57 Q113 64 100 82Z" transform="rotate(288 100 85)"/></g><circle cx="100" cy="85" r="9" fill="#35d9ff" stroke="#0758dc" stroke-width="4"/></g>'
    ],
    '연속 절단': [
        '#ff7788',
        'melee',
        '<path d="M12 135Q60 20 185 22Q85 55 30 145Z M20 25Q130 45 180 145Q100 76 12 42Z" fill="currentColor"/><path d="M12 135Q60 20 185 22M20 25Q130 45 180 145" stroke="white" stroke-width="3" fill="none"/>'
    ],
    '분쇄': [
        '#e8bd78',
        'melee',
        '<ellipse cx="100" cy="135" rx="85" ry="22" fill="none" stroke="currentColor" stroke-width="5"/><path d="M100 120L65 155 82 130 20 145M100 120L150 157 130 130 190 140" stroke="currentColor" stroke-width="5" fill="none"/><path d="M70 10H130V80H70Z" fill="#b9a78c" stroke="white" stroke-width="3"/>'
    ],
    '열 폭발': [
        '#ff8038',
        'melee',
        '<path d="M100 5L117 53 155 25 145 65 195 85 145 105 155 145 117 117 100 165 83 117 45 145 55 105 5 85 55 65 45 25 83 53Z" fill="currentColor"/><circle cx="100" cy="85" r="32" fill="#fff2ae"/>'
    ],
    '과전류': [
        '#8ceaff',
        'target',
        '<path d="M100 4L75 57 105 65 63 115 97 105 80 166 145 82 115 74 140 20 109 42Z" fill="currentColor" stroke="white" stroke-width="3"/><path d="M12 45L48 65 25 90 58 108M188 45L152 65 175 90 142 108" stroke="currentColor" stroke-width="4" fill="none"/>'
    ],
    '관통 연격': [
        '#9ddfff',
        'melee',
        '<path d="M5 40L185 55 5 65 55 55Z M5 75L198 85 5 95 55 85Z M5 105L185 115 5 130 55 115Z" fill="currentColor" stroke="white" stroke-width="1.5"/>'
    ],
    '정신 파동': [
        '#a7a0ff',
        'target',
        '<path d="M5 85Q25 20 45 85T85 85T125 85T165 85T205 85" stroke="currentColor" stroke-width="5" fill="none"/><ellipse cx="100" cy="85" rx="70" ry="55" stroke="currentColor" stroke-width="3" fill="none"/><ellipse cx="100" cy="85" rx="48" ry="35" stroke="white" stroke-width="2" fill="none"/>'
    ],
    '제식 사격': [
        '#ffcf87',
        'ranged',
        '<path d="M0 85H185" stroke="currentColor" stroke-width="4"/><path d="M155 85L178 72 174 82 198 85 174 88 178 98Z" fill="white"/>'
    ],
    '반격': [
        '#c58aff',
        'melee',
        Array.from(
            {length: 8},
            (_, i) => `<rect x="${24+i*19}" y="${85+45*Math.sin(i*.65)}" width="27" height="12" rx="6" fill="none" stroke="currentColor" stroke-width="4" transform="rotate(${i%2?35:-35} ${37+i*19} ${91+45*Math.sin(i*.65)})"/>`
        ).join('') + '<path d="M15 125Q85 5 185 55" stroke="white" stroke-width="4" fill="none"/>'
    ],
    '기략': [
        '#8de2d0',
        'melee',
        '<path d="M100 12L170 85 100 158 30 85Z M100 35L145 85 100 135 55 85Z" stroke="currentColor" stroke-width="3" fill="none"/><path d="M15 85H185M100 12V158" stroke="white" stroke-width="2"/>'
    ],
    '괴력': [
        '#e8b46b',
        'melee',
        '<path d="M100 12L120 60 175 35 145 80 195 100 135 110 150 155 100 130 50 155 65 110 5 100 55 80 25 35 80 60Z" fill="currentColor"/><path d="M100 85L20 160M100 85L180 160M100 85V165" stroke="white" stroke-width="4"/>'
    ],
    '질풍': [
        '#d5fff0',
        'melee',
        '<path d="M0 45Q90 10 195 45M0 85Q110 35 195 85M0 125Q90 70 195 125" stroke="currentColor" stroke-width="6" fill="none"/>'
    ],
    '화광': [
        '#ff5935',
        'melee',
        '<path d="M10 150Q35 30 190 15Q100 75 40 160Z" fill="currentColor"/><path d="M15 145Q65 35 190 15" stroke="#fff1a2" stroke-width="6" fill="none"/>'
    ],
    '의지의 일격': [
        '#f0ddff',
        'melee',
        '<path d="M100 8L120 65 190 85 120 105 100 162 80 105 10 85 80 65Z" fill="currentColor"/><circle cx="100" cy="85" r="28" fill="white"/>'
    ],
    '응급 차폐': [
        '#83e5ff',
        'self',
        '<path d="M100 12L165 40V90Q150 140 100 158Q50 140 35 90V40Z" fill="currentColor" fill-opacity=".15" stroke="currentColor" stroke-width="4"/>'
    ],
    '엄호 자세': [
        '#a9c8df','self',
        '<path d="M35 135Q18 77 59 25M165 135Q182 77 141 25" fill="none" stroke="currentColor" stroke-width="4"/><path d="M38 137L70 149H130L162 137M55 36L100 15L145 36" fill="none" stroke="#d7c99c" stroke-width="3"/>'
    ],
    '방벽 전개': [
        '#a5c4dc','self',
        '<path d="M100 15L158 44L170 94L146 143L100 158L54 143L30 94L42 44Z" fill="#698fa9" fill-opacity=".18" stroke="currentColor" stroke-width="4"/><path d="M100 26L149 51L158 94L137 133L100 147L63 133L42 94L51 51Z" fill="none" stroke="#d7c99c" stroke-width="2"/><path d="M63 133L100 94L137 133M100 94V26" fill="none" stroke="currentColor" stroke-width="3"/>'
    ],
    '거리 확보': [
        '#e0cf9f','target',
        '<path d="M22 42Q80 82 22 123M46 28Q120 82 46 140M77 18Q158 82 77 151" fill="none" stroke="currentColor" stroke-width="4"/><path d="M115 85H176M160 70L176 85L160 100" fill="none" stroke="#f1e8c8" stroke-width="3"/>'
    ],
    '방호 안감': [
        '#bda975','self',
        '<path d="M54 48L100 30L146 48L157 103L100 145L43 103Z" fill="currentColor" fill-opacity=".12" stroke="currentColor" stroke-width="3"/><path d="M66 57L134 57M57 78L143 78M54 99L146 99M75 119L125 119" stroke="#e5d9b5" stroke-width="2" stroke-dasharray="7 5"/>'
    ],
    '긴급 방호': [
        '#e4cf92',
        'self',
        '<path d="M100 10L170 50V120L100 160 30 120V50Z M100 25L155 60V110L100 145 45 110V60Z" fill="none" stroke="currentColor" stroke-width="4"/>'
    ]
};

function playWeaponEffect(arena, actor, target, name, speed = 1) {
    const art = weaponEffectArt[name];
    if (!art || !arena?.isConnected || !actor || !target) return false;
    const[color, mode, svg] = art, reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const a = actor.parentNode.getBoundingClientRect(), t = target.parentNode.getBoundingClientRect(), r = arena.getBoundingClientRect(), dest = mode === 'self' ? a: t;
    const duration = (name === '지령' ? 1250: 700) / Math.sqrt(speed);
    const n = el('div', null, arena, 'weapon-special-fx');
    n.dataset.effect = name;
    n.style.color = color;
    n.style.left = `${dest.left+dest.width/2-r.left}px`;
    n.style.top = `${dest.top+dest.height*.48-r.top}px`;
    n.style.setProperty('--weapon-fx-duration', duration + 'ms');
    n.innerHTML = `<svg viewBox="0 0 200 170" aria-hidden="true">${svg}</svg>`;
    if (!reduced) {
        const x = (t.left + t.width / 2 - a.left - a.width / 2) * .78;
        const frames = mode === 'melee' ? [
            {translate: '0px 0px'},
            {translate: `${x}px -4px`, offset: .25},
            {translate: `${x}px 0px`, offset: .45},
            {translate: '0px 0px'}
        ]: mode === 'ranged' ? [{translate: '0px 0px'}, {translate: '-12px -3px', offset: .25}, {translate: '0px 0px'}]: [{scale: '1'}, {scale: '1.06', offset: .35}, {scale: '1'}];
        motion(actor, frames, {duration: duration * .65, easing: 'ease-out'});
        if (mode === 'melee' || mode === 'ranged') motion(
            target,
            [
                {translate: '0px 0px'},
                {translate: '0px 0px', offset: .25},
                {translate: '12px -3px', offset: .5},
                {translate: '0px 0px'}
            ],
            {duration: duration * .7}
        );
    }
    n.addEventListener('animationend',() => n.remove(), {once: true});
    setTimeout(() => n.remove(), duration + 150);
    return true;
}

function weaponSkillEffect(b, name) {
    if (view?.battle !== b) return false;
    return playWeaponEffect(view.p.actor.closest('.arena'), view.p.actor, view.q.actor, name, b.speed);
}

function previewWeaponEffects() {
    const d = el('dialog', null, document.body, 'zone-confirm');
    el('h3', '장비 고유 스킬 연출', d);
    const arena = el('div', null, d, 'arena realtime-arena'), p = fighter(arena, false), q = fighter(arena, true, 'thug');
    for (const name of Object.keys(weaponEffectArt)) {
        const button = el('button', name, d);
        button.type = 'button';
        button.onclick = () => playWeaponEffect(arena, p.actor, q.actor, name);
    }
    const close = el('button', '닫기', d);
    close.onclick = () => d.close();
    d.addEventListener('close',() => d.remove(), {once: true});
    d.showModal();
}
