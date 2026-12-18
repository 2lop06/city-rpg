// ============================================================
// enemy-effects.js — 적 스킬 시각 효과
// 적 특수 스킬 애니메이션·시각 자료·미리보기.
// 제작용 안내: CREATOR_GUIDE.md 참고
// ============================================================

// Presentation only. No combat or save mutations.
// 상대 스킬별 시각적 SVG 데이터.
const enemyEffectArt = {
    '분출': [
        '#ff7733',
        `<ellipse cx="100" cy="150" rx="72" ry="13" fill="#ff6a22" opacity=".45"/>${Array.from({length:7},(_,i)=>`<path d="M${38+i*20} 153 Q${18+i*20} 105 ${48+i*18} ${15+Math.abs(i-3)*20} Q${40+i*20} 85 ${60+i*18} 110 L${58+i*20} 153Z" fill="${i%2?'#ffce65':'#ff5424'}"/>`).join('')}<path d="M80 151 Q63 100 104 43 Q95 100 125 151Z" fill="#fff4c4"/>`
    ],
    '공성추': [
        '#f4b66b',
        '<path d="M190 38L100 64 52 102 72 125 132 98 200 76Z" fill="#69737d" stroke="#e1d8c5" stroke-width="5"/><path d="M52 102L15 120 72 125Z" fill="#fff1c9"/><ellipse cx="75" cy="143" rx="65" ry="13" fill="none" stroke="#ffcd7d" stroke-width="5"/><path d="M75 130L30 160M75 130L110 165M75 130L150 145" stroke="#ffdf9c" stroke-width="3"/>'
    ],
    '익숙한 목소리': [
        '#bca0ff',
        `<path d="M15 85Q35 30 55 85T95 85T135 85T175 85" fill="none" stroke="#e4d6ff" stroke-width="4"/>${[30,50,72].map(r=>`<circle cx="100" cy="85" r="${r}" fill="none" stroke="#b79af7" stroke-width="3" opacity=".7"/>`).join('')}`
    ],
    '잊혀진 이름': [
        '#b5a3cc',
        `<ellipse cx="100" cy="85" rx="83" ry="65" fill="#171323" opacity=".8"/>${Array.from({length:14},(_,i)=>`<text x="${20+(i*47)%160}" y="${25+(i*31)%120}" fill="#d4c8e5" font-size="${12+i%4*4}" transform="rotate(${i*17%50-25} ${20+(i*47)%160} ${25+(i*31)%120})">${'名前記憶忘却'[i%6]}</text>`).join('')}`
    ],
    '너도 잊혀질 것이다': [
        '#b6a1ee',
        `<circle cx="100" cy="85" r="78" fill="#08070e" stroke="#a28ac8" stroke-width="4"/><circle cx="100" cy="85" r="49" fill="none" stroke="#66547f" stroke-dasharray="7 12" stroke-width="3"/>${Array.from({length:12},(_,i)=>`<path d="M100 12l-8 24 17 -8Z" fill="#e0d7f5" transform="rotate(${i*30} 100 85)"/>`).join('')}<path d="M100 10L91 67 113 85 84 110 100 160" fill="none" stroke="#f0e6ff" stroke-width="3"/>`
    ],
    '받아치기': [
        '#8fe4ff',
        '<path d="M146 20Q185 85 146 150" fill="none" stroke="#7ad8ff" stroke-width="8"/><path d="M180 42Q105 42 22 130L48 130Q110 78 180 42Z" fill="#e4faff"/><path d="M175 52L28 135" stroke="#73c8f0" stroke-width="3"/>'
    ],
    '사선 베기': [
        '#ff6473',
        '<path d="M15 145Q72 32 188 20Q105 62 42 155Z" fill="#ff5267"/><path d="M15 145Q72 32 188 20" stroke="#fff0e7" stroke-width="5" fill="none"/>'
    ],
    '포식': [
        '#a4dc78',
        '<path d="M12 20Q100 -5 188 20L165 70 145 42 125 77 100 43 75 77 55 42 35 70Z M12 150Q100 175 188 150L165 100 145 128 125 93 100 127 75 93 55 128 35 100Z" fill="#6e9d50" stroke="#e1ffc5" stroke-width="3"/><path d="M35 85H165M145 70L165 85 145 100" stroke="#d9ff9f" stroke-width="5" fill="none"/>'
    ]
};

function enemySkillMotion(arena, actor, target, name, speed = 1, hit = 0) {
    if (!actor || !target || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const a = actor.parentNode.getBoundingClientRect(), t = target.parentNode.getBoundingClientRect();
    const x = (t.left + t.width / 2 - a.left - a.width / 2) * .78;
    const melee = ['공성추', '받아치기', '사선 베기', '포식'].includes(name);
    const frames = melee ? [
        {translate: '0px 0px'},
        {translate: `${-x*.12}px -5px`, offset: .12},
        {translate: `${x}px -${name==='포식'?15:4}px`, offset: .38},
        {translate: `${x*.85}px 0px`, offset: .58},
        {translate: '0px 0px'}
    ]: name === '분출' ? [
        {translate: '0px 0px'},
        {translate: '0px -22px', offset: .28},
        {translate: '0px 12px', offset: .48},
        {translate: '0px 0px'}
    ]: [
        {translate: '0px 0px', scale: '1'},
        {translate: '0px -8px', scale: '1.06', offset: .35},
        {translate: '0px 0px', scale: '1'}
    ];
    motion(actor, frames, {
        duration:(name === '사선 베기' ? 210: 620) / Math.sqrt(speed),
        easing: 'ease-in-out'
    });
    if (melee || name === '분출') motion(
        target,
        [
            {translate: '0px 0px'},
            {translate: '0px 0px', offset: .35},
            {translate: `${Math.sign(x)*12}px -5px`, offset: .55},
            {translate: '0px 0px'}
        ],
        {duration: 420 / Math.sqrt(speed)}
    );
}

function playEnemyEffect(arena, target, name, speed = 1, hit = 0, actor = null) {
    const art = enemyEffectArt[name];
    if (!art || !arena?.isConnected) return false;
    const r = arena.getBoundingClientRect(), t = target.getBoundingClientRect();
    enemySkillMotion(arena, actor, target, name, speed, hit);
    const n = el('div', null, arena, 'enemy-special-fx');
    n.style.left = `${t.left+t.width/2-r.left}px`;
    n.style.top = `${t.top+t.height*.5-r.top}px`;
    n.style.setProperty('--enemy-fx-color', art[0]);
    n.style.setProperty('--enemy-fx-duration', `${(name==='사선 베기'?360:720)/Math.sqrt(speed)}ms`);
    n.innerHTML = `<svg viewBox="0 0 200 170" aria-hidden="true"><g transform="rotate(${name==='사선 베기'?[-25,35,-65][hit%3]:0} 100 85)">${art[1]}</g></svg>`;
    n.dataset.effect = name;
    n.addEventListener('animationend',() => n.remove(), {once: true});
    setTimeout(() => n.remove(), 1200);
    return true;
}

function enemySkillEffect(b, name, hit = 0) {
    if (view?.battle !== b) return false;
    return playEnemyEffect(view.p.actor.closest('.arena'), view.p.actor, name, b.speed, hit, view.q.actor);
}

function previewEnemyEffects() {
    const d = el('dialog', null, document.body, 'zone-confirm');
    el('h3', '적 고유 스킬 연출', d);
    const arena = el('div', null, d, 'arena realtime-arena');
    const p = fighter(arena, false);
    const q = fighter(arena, true, 'pilgrimage_enemy_0');
    for (const name of Object.keys(enemyEffectArt)) {
        const button = el('button', name, d);
        button.type = 'button';
        button.onclick = () => {
            playEnemyEffect(arena, p.actor, name, 1, 0, q.actor);
            if (name === '사선 베기') for (let i = 1; i < 3; i++) setTimeout(() => {
                if (d.open) playEnemyEffect(arena, p.actor, name, 1, i, q.actor)
            }, i * 220);
        };
    }
    const close = el('button', '닫기', d);
    close.onclick = () => d.close();
    d.addEventListener('close',() => d.remove(), {once: true});
    d.showModal();
}
