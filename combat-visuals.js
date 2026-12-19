// ============================================================
// combat-visuals.js — 출시 전 전투 연출 공통 레이어.
// 연출은 게임 수치/저장과 분리. 등록된 스킬은 이름·효과·키워드·무기 유형으로
// 결정적으로 분류하며, 새 스킬도 기본 연출을 자동 적용한다.
// ============================================================
const visualKeywordColors={
    화상:'#ff9752',출혈:'#ee597b',진동:'#e6bc6c',파열:'#8de3c3',
    침잠:'#b4a0f5',충전:'#79d7ff',호흡:'#e1f1db'
};
const specificSkillVisuals={
    '급소 찌르기':['stab','#e9b0a6'],
    '동조 진폭':['shockwave','#8ee5e0'],'신경 자극':['lightning','#a5ecdc'],
    '충격 압축':['blast','#8eddec'],'동력 과부하':['lightning','#83d7ff'],'생체 응집':['restore','#df8d9b'],
    '추가 절개':['slash','#d8909a'],'선제 관통':['stab','#c5e0d4'],'반보 베기':['slash','#f0d7be'],
    '회피 보법':['evade','#cce5e1'],'방호 파쇄':['smash','#d7b780'],'중량 강타':['smash','#e5b079'],
    '정밀 천공':['stab','#c2d8ed'],'팔극 · 진각':['fist','#ff984c'],'수도 · 열단':['flameSlash','#ffb776'],
    '한검 · 홍련':['flameSlash','#f16b44'],'홍염의 공세':['flameSlash','#ffca74'],
    '언월 · 염파':['flameSlash','#fd8449'],'언월 · 화륜':['flameWheel','#ffc77b'],
    '쌍검 · 연화':['cross','#ff9b57'],'동료의 신뢰':['shield','#ecc9aa'],
    '축전의 막':['shield','#80e5ff'],'고요의 숨':['focus','#d5f2dc'],
    '고요한 균열':['shatter','#9de1ce'],'경계의 절단':['shockwave','#c6a8f6']
};
function visualEffectsFlat(effects){
    return (effects||[]).flatMap(e=>[e,...visualEffectsFlat(e.onHit),...visualEffectsFlat(e.onMiss)]);
}
function skillVisualProfile(name,spec,id,enemy=false){
    const effects=visualEffectsFlat(spec?.effects);
    const weapon=enemy?enemies[id]:gear[id];
    const theme=weapon?.ruinTheme&&ruinThemes[weapon.ruinTheme];
    const rules=effects.flatMap(e=>[...(e.keywordRules||[]),...(e.rules||[])]);
    const key=theme?.keyword||rules.find(r=>visualKeywordColors[r.keyword])?.keyword;
    const types=new Set(effects.map(e=>e.type));
    const hit=effects.find(e=>e.type==='damage'),damage=hit?.damageType||weapon?.type;
    const explicit=specificSkillVisuals[name];
    let kind=explicit?.[0];
    if(!kind){
        if(theme)kind=({화상:'flameSlash',출혈:'cross',진동:'shockwave',파열:'shatter',침잠:'mind',충전:'lightning',호흡:'stab'})[key];
        else if(types.has('damage'))kind=damage==='참격'?'slash':damage==='관통'?'stab':'smash';
        else if(types.has('shield'))kind='shield';
        else if(types.has('heal')||effects.some(e=>e.type==='spirit'&&e.amount>0))kind='restore';
        else if(types.has('evade'))kind='evade';
        else if(key==='진동'||rules.some(r=>r.burst))kind='shockwave';
        else if(key==='침잠')kind='mind';
        else if(key==='충전')kind='lightning';
        else if(key==='화상')kind='flameWheel';
        else if(key==='파열')kind='shatter';
        else if(key==='출혈')kind='cross';
        else if(key==='호흡')kind='focus';
        else if(types.has('directive'))kind='focus';
        else kind='focus';
    }
    if(rangedWeaponIds.has(id)&&hit)kind='shot';
    const self=!hit&&!effects.some(e=>e.target==='enemy'||e.target==='opponent'||e.type==='stun'||e.type==='removeKeyword'||(e.rules||[]).some(r=>r.keyword&&!['호흡','충전'].includes(r.keyword)));
    const color=explicit?.[1]||visualKeywordColors[key]||(enemy?'#efac9d':'#d8e6ee');
    return {kind,color,mode:self?'self':['shot','lightning','mind','shockwave','shatter'].includes(kind)?'target':'melee',
        depth:Math.min(3,Math.max(1,weapon?.ruinDepth||1)),seed:spriteSeed(name+'|'+id),hits:Math.max(1,Math.min(6,hit?.hits||1))};
}
// All SVGs use a common local 200×170 coordinate frame. No embedded raster or external assets.
// Layers are animated independently: travel stroke/outer dissipating waves/fine sparks.
function skillVisualArt(profile){
    const {kind,depth,seed,hits}=profile;
    const P=(d,cls='rv-core',attr='')=>`<path class="${cls}" d="${d}" ${attr}/>`;
    const C=(r,cls='rv-ring',x=100,y=85)=>`<circle class="${cls}" cx="${x}" cy="${y}" r="${r}"/>`;
    const E=(rx,ry,cls='rv-ring',y=85)=>`<ellipse class="${cls}" cx="100" cy="${y}" rx="${rx}" ry="${ry}"/>`;
    const slash=(angle=0)=>`<g transform="rotate(${angle} 100 85)">${P('M11 148Q58 27 193 17Q114 55 36 156Z','rv-fill')}${P('M16 145Q65 38 192 17','rv-core')}${P('M7 129Q59 18 177 13','rv-trail')}${P('M36 155Q104 87 165 51','rv-trail')}</g>`;
    const jab=(y=85)=>`<g transform="translate(0 ${y-85})">${P('M2 83L145 72L198 85L145 98L2 87Z','rv-fill')}${P('M9 85H194','rv-core')}${P('M33 69L155 80M15 101L157 90','rv-trail')}</g>`;
    const flame=(x,y,h,w)=>`<g transform="translate(${x} ${y})">${P(`M${-w} 0Q${-w*1.4} ${-h*.42} 0 ${-h}Q${-w*.2} ${-h*.44} ${w*.8} ${-h*.48}Q${w*1.5} ${-h*.18} ${w} 0Z`,'rv-flame')}</g>`;
    let base='',wave='';
    switch(kind){
        case 'slash':base=slash((seed%15)-7);wave=E(79,49,'rv-ring');break;
        case 'cross':base=slash(-7)+slash(92+(seed%14));wave=E(68,56);break;
        case 'flameSlash':base=slash(-6)+Array.from({length:6},(_,i)=>flame(36+i*24,132-i*14,28+(i%3)*13,9+i%2*4)).join('');wave=E(72,43);break;
        case 'flameWheel':base=C(57,'rv-ring')+Array.from({length:9},(_,i)=>`<g transform="rotate(${i*40} 100 85)">${flame(100,35,28,12+i%2*3)}</g>`).join('')+slash(14);wave=C(70);break;
        case 'stab':case 'shot':
            base=Array.from({length:Math.min(3,hits)},(_,i)=>jab(85+(i-(Math.min(3,hits)-1)/2)*25)).join('');
            if(kind==='shot')base+=P('M145 85L167 74L162 82L196 85L162 89L167 97Z','rv-fill')+C(12,'rv-ring',162,85);
            wave=E(72,24);break;
        case 'fist':base=P('M28 65L70 49L93 59L115 38L151 56L171 81L160 110L129 123L84 113L58 119L22 96Z','rv-fill')+P('M56 61L92 74L116 56M62 88L99 91L130 76M95 111L136 106','rv-core');wave=E(82,22,'rv-ring',132);break;
        case 'smash':case 'blast':case 'shockwave':
            base=P('M100 15L116 57L159 33L148 72L196 84L150 98L166 139L117 122L100 162L82 121L34 139L50 98L4 84L52 71L40 32L84 57Z','rv-fill')+P('M100 39L106 76L150 85L106 94L100 132L92 94L50 85L92 76Z','rv-core');
            wave=E(86,25,'rv-ring',134)+C(55)+C(76,'rv-ring outer');
            if(kind==='shockwave')base=P('M15 86L39 78L58 94L81 55L100 110L121 62L142 93L166 75L185 86','rv-core')+C(36,'rv-ring')+C(60,'rv-ring');
            break;
        case 'lightning':
            base=P('M112 6L75 58L102 66L66 116L96 105L80 164L153 76L118 69L145 16L109 47Z','rv-fill')+P('M112 6L96 55L116 67L90 112L121 82L104 72','rv-core')+P('M7 48L40 61L30 81L63 101M193 48L160 61L170 81L137 101','rv-trail');
            wave=C(63);break;
        case 'shatter':
            base=P('M100 11L78 59L104 73L72 119L95 107L84 159L144 79L119 65L139 24L109 53Z','rv-fill')+P('M100 11L94 70L111 76L95 108L84 159M94 70L43 46L24 64M111 76L164 54L185 81M95 108L49 133L29 122M111 76L156 120L176 113','rv-core');wave=E(77,57);break;
        case 'mind':
            base=P('M10 85Q30 20 50 85T90 85T130 85T170 85T210 85','rv-core')+E(56,40,'rv-ring')+E(34,26,'rv-ring');wave=E(79,62);break;
        case 'shield':
            base=P('M100 8L159 36L171 84L155 130L100 162L45 130L29 84L41 36Z','rv-shield')+P('M100 24L146 47L158 83L143 119L100 145L57 119L42 83L54 47Z','rv-core')+P('M100 26V145M43 84H157M55 46L100 84L145 46M57 119L100 84L143 119','rv-trail');wave=E(78,66);break;
        case 'restore':
            base=E(55,68,'rv-ring')+P('M100 45V125M60 85H140','rv-core')+P('M65 125Q42 78 67 45M135 125Q158 78 133 45','rv-trail');wave=E(76,74);break;
        case 'evade':
            base=P('M30 37Q3 84 30 133M49 29Q19 84 49 141M169 37Q196 84 169 133M151 29Q181 84 151 141','rv-core')+P('M70 45L42 85L70 125M130 45L158 85L130 125','rv-trail');wave=E(65,42);break;
        default:
            base=C(48)+C(62,'rv-ring')+P('M100 11V48M100 122V159M26 85H63M137 85H174','rv-core')+P('M100 56L123 85L100 114L77 85Z','rv-fill');wave=C(72);
    }
    const particles=Array.from({length:6+depth*3},(_,i)=>{
        const a=(i*137+seed%360)*Math.PI/180,rr=35+(i*17+seed%23)%47,x=100+Math.cos(a)*rr,y=85+Math.sin(a)*rr;
        return P(`M${x.toFixed(1)} ${y.toFixed(1)}l${(Math.cos(a)*10).toFixed(1)} ${(Math.sin(a)*10).toFixed(1)}`,'rv-spark');
    }).join('');
    return `<g class="rv-wave">${wave}</g><g class="rv-body">${base}</g><g class="rv-particles">${particles}</g>`;
}
function releaseSkillEntryList(enemy=false){
    const source=enemy?enemies:gear,entries=[];
    for(const [id,g] of Object.entries(source))for(const spec of skillDefs(g))entries.push({id,spec,name:spec.name});
    // The rank-locked 수도 skill isn't in the default six-section definition.
    if(!enemy&&!entries.some(e=>e.name==='수도 · 열단'))entries.push({id:'liuGloves',name:'수도 · 열단',spec:normalizeSkill({name:'수도 · 열단',trigger:'manual',condition:{liuEmotionAbove:30},effects:[{type:'damage',damageType:'참격',multiplier:3,onHit:[{type:'keywords',rules:[{keyword:'화상',power:4,count:2}]}]}]})});
    const special=enemy?enemyEffectArt:weaponEffectArt;
    for(const name of Object.keys(special))if(!entries.some(e=>e.name===name))entries.push({id:'',name,spec:null});
    return entries;
}
function releaseSkillColor(name,spec,id,enemy=false){return (enemy?enemyEffectArt[name]?.[0]:weaponEffectArt[name]?.[0])||skillVisualProfile(name,spec,id,enemy).color;}
function releaseVisualBudget(arena,selector,max=12){
    const all=Array.from(arena.querySelectorAll?.(selector)||[]);
    while(all.length>=max)all.shift().remove();
}
function playReleaseSkillEffect(arena,actor,target,name,speed=1,spec=null,id='',enemy=false,hit=0){
    if(!arena?.isConnected||!actor||!target)return false;
    const old=enemy?enemyEffectArt[name]:weaponEffectArt[name];
    const profile=skillVisualProfile(name,spec,id,enemy);
    const mode=old&&!enemy?old[1]:old&&enemy&&!spec?(name==='포식'||name==='공성추'||name==='사선 베기'?'melee':'target'):profile.mode;
    const color=old?.[0]||profile.color;
    const a=actor.parentNode.getBoundingClientRect(),t=target.parentNode.getBoundingClientRect(),r=arena.getBoundingClientRect(),dest=mode==='self'?a:t;
    const dir=t.left+t.width/2>a.left+a.width/2?1:-1,reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const duration=(name==='지령'?1100:profile.kind==='shot'?400:profile.kind==='shield'?820:650)/Math.sqrt(Math.max(1,speed||1));
    releaseVisualBudget(arena,'.release-skill-fx',10);
    const n=el('div',null,arena,'release-skill-fx '+(enemy?'release-enemy-fx':'release-player-fx'));
    n.dataset.effect=name;n.dataset.kind=profile.kind;n.dataset.mode=mode;
    n.style.color=color;n.style.left=(dest.left+dest.width/2-r.left)+'px';n.style.top=(dest.top+dest.height*.57-r.top)+'px';
    n.style.setProperty('--rv-time',duration+'ms');
    const oldArt=old?(enemy?old[1]:old[2]):null;
    // Named art retains its shape; generic art is full procedural SVG. Mirror directional attacks only.
    const directional=mode==='melee'||profile.kind==='shot'||profile.kind==='stab'||profile.kind==='slash';
    const mirror=directional&&dir<0&&!(enemy&&oldArt&&name==='공성추');
    const g=oldArt?`<g class="rv-wave"><ellipse class="rv-ring" cx="100" cy="85" rx="77" ry="52"/></g><g class="rv-body">${oldArt}</g><g class="rv-particles">${Array.from({length:7},(_,i)=>{const a=(i*137+profile.seed%360)*Math.PI/180,x=100+Math.cos(a)*67,y=85+Math.sin(a)*55;return `<path class="rv-spark" d="M${x.toFixed(1)} ${y.toFixed(1)}l${(Math.cos(a)*9).toFixed(1)} ${(Math.sin(a)*8).toFixed(1)}"/>`;}).join('')}</g>`:skillVisualArt(profile);
    n.innerHTML=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 170" aria-hidden="true"><g${mirror?' transform="translate(200 0) scale(-1 1)"':''}>${g}</g></svg>`;
    if(!reduced){
        const reach=(t.left+t.width/2-a.left-a.width/2)*.63;
        const movement=mode==='melee'?[{translate:'0px 0px',rotate:'0deg'},{translate:(-dir*7)+'px 1px',rotate:(-dir*5)+'deg',offset:.15},{translate:reach+'px -4px',rotate:(dir*6)+'deg',offset:.39},{translate:(reach*.8)+'px 0px',offset:.56},{translate:'0px 0px',rotate:'0deg'}]:mode==='ranged'||profile.kind==='shot'?[{translate:'0px 0px'},{translate:(-dir*8)+'px -2px',offset:.24},{translate:'0px 0px'}]:[{scale:'1'},{scale:'1.035',offset:.35},{scale:'1'}];
        motion(actor,movement,{duration:duration*.86,easing:'cubic-bezier(.2,.8,.25,1)'},2);
    }
    n.addEventListener('animationend',e=>{if(e.target===n)n.remove();});
    setTimeout(()=>n.remove(),duration+200);
    return true;
}
// A wind-up indicator tracks the existing skill runtime; never changes cast timing.
const releaseWindups=new WeakMap();
function releaseSkillWindup(b,x){
    if(view?.battle!==b||!x.pending)return;
    const actor=x.owner==='enemy'?view.q.actor:view.p.actor;
    if(!actor?.isConnected)return;
    releaseClearWindup(x);
    const n=el('div',null,actor.parentNode,'release-windup');
    n.textContent=x.spec.name+' · 준비';
    n.style.setProperty('--windup-time',Math.max(.15,(x.pending.at-b.time)/Math.max(1,b.speed||1))+'s');
    n.style.color=releaseSkillColor(x.spec.name,x.spec,x.id,x.owner==='enemy');
    releaseWindups.set(x,n);
}
function releaseClearWindup(x){
    releaseWindups.get(x)?.remove();releaseWindups.delete(x);
}
function previewReleaseSkills(enemy=false){
    const d=el('dialog',null,document.body,'zone-confirm release-skill-preview');
    el('h3',enemy?'적 스킬 전체 연출':'장비 스킬 전체 연출',d);
    const close=el('button','닫기',d);close.onclick=()=>d.close();
    const arena=el('div',null,d,'arena realtime-arena'),p=fighter(arena,false),q=fighter(arena,true,'thug');
    const entries=releaseSkillEntryList(enemy),search=el('input',null,d);search.placeholder='스킬·장비·적 이름 검색';search.type='search';
    const list=el('div',null,d,'release-skill-list');
    const draw=()=>{
        list.replaceChildren();
        const query=search.value.trim().toLowerCase();
        for(const e of entries){
            const source=(enemy?enemies:gear)[e.id],label=e.name+(source?' · '+source.name:'');
            if(query&&!label.toLowerCase().includes(query)&&!e.id.toLowerCase().includes(query))continue;
            const b=el('button',label,list);b.type='button';b.style.setProperty('--skill-tone',releaseSkillColor(e.name,e.spec,e.id,enemy));
            b.onclick=()=>{
                if(enemy&&e.id)q.actor.innerHTML=enemySprite(e.id);
                if(!enemy&&source?.slot==='weapon')p.actor.innerHTML=playerSprite(e.id.startsWith('liu')?'assoc_liu':e.id==='zweiHander'?'assoc_zwei':e.id==='shiKatana'?'assoc_shi':e.id==='cinqRapier'?'assoc_cinq':null,0,[{id:e.id,slots:source.placements?.[0]||['right']}],'point',null,liuWeapons[e.id]||6);
                playReleaseSkillEffect(arena,enemy?q.actor:p.actor,enemy?p.actor:q.actor,e.name,1,e.spec,e.id,enemy);
            };
        }
    };
    search.oninput=draw;draw();
    d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();
}

// ============================================================
// Shared promotion presentation — the existing final crest is not modified.
// Fine environmental motifs follow the order's theme, text timing follows crest completion.
const releaseCeremonies={
    thumb:{color:'#d0b36d',done:3.27,kind:'metal'},
    index:{color:'#77baff',done:3.76,kind:'ink'},
    caduceus:{color:'#9ed8ff',done:3.40,kind:'wave'},
    thyrsus:{color:'#cca7f8',done:3.28,kind:'cards'},
    chrysolyre:{color:'#efc47b',done:3.68,kind:'strings'},
    middle:{color:'#b287d6',done:4.18,kind:'chain'},
    ring:{color:'#e6c986',done:3.92,kind:'glass'},
    zwei:{color:'#dbbf80',done:3.02,kind:'metal'},
    shi:{color:'#ed6e77',done:3.76,kind:'ink'},
    cinq:{color:'#89b5e8',done:2.38,kind:'cut'},
    liu:{color:'#f6a66c',done:2.35,kind:'ember'}
};
function releaseCeremonyAtmosphere(kind){
    const g=(content)=>`<g class="release-ceremony-lines" fill="none" stroke="currentColor" stroke-width="1.1">${content}</g>`;
    const fragments=(fn)=>Array.from({length:12},(_,i)=>`<g class="release-ceremony-fragment" style="--rv-i:${i}" transform="translate(${18+(i*73)%364} ${30+(i*101)%292})">${fn(i)}</g>`).join('');
    if(kind==='metal')return g('<path d="M42 116V36H121M358 116V36H279M42 244V324H121M358 244V324H279"/><path d="M57 105V53H109M343 105V53H291M57 255V307H109M343 255V307H291"/>')+fragments(i=>`<path d="M0 0l${i%2?10:-10} -3" stroke="currentColor"/>`);
    if(kind==='ink')return g('<path d="M30 292Q18 104 145 37M370 292Q382 104 255 37" stroke-dasharray="1 9"/>')+fragments(i=>`<circle r="${1+i%3}" fill="currentColor"/>`);
    if(kind==='cards')return g('<path d="M48 91L109 62L153 156L92 185Z M352 91L291 62L247 156L308 185Z" opacity=".5"/>')+fragments(i=>'<path d="M0 -4L3 0L0 4L-3 0Z" fill="currentColor"/>');
    if(kind==='strings')return g(Array.from({length:7},(_,i)=>`<path d="M${33+i*9} 317Q${114+i*8} 184 ${31+i*9} 43M${367-i*9} 317Q${286-i*8} 184 ${369-i*9} 43" opacity="${.4+i*.07}"/>`).join(''));
    if(kind==='chain')return g(Array.from({length:10},(_,i)=>`<ellipse cx="${39+i*7}" cy="${40+i*31}" rx="8" ry="3" transform="rotate(63 ${39+i*7} ${40+i*31})"/><ellipse cx="${361-i*7}" cy="${40+i*31}" rx="8" ry="3" transform="rotate(-63 ${361-i*7} ${40+i*31})"/>`).join(''));
    if(kind==='glass')return fragments(i=>`<path d="M0 -6L${4+i%3} 1L-2 6Z" fill="${['#f7c95c','#e18f86','#79bce5','#81bd8c'][i%4]}" opacity=".7"/>`);
    if(kind==='cut')return g('<path d="M35 300L165 90M365 60L235 270M56 315L132 192M344 45L267 165"/>')+fragments(i=>'<path d="M-6 5L6 -5" stroke="currentColor"/>');
    if(kind==='ember')return g('<path d="M28 325Q109 282 25 231M372 325Q291 282 375 231"/>')+fragments(i=>`<path d="M0 0l${i%2?2:-2} -${5+i%4}" stroke="currentColor" stroke-width="1.6"/>`);
    return g('<ellipse cx="200" cy="180" rx="160" ry="120"/><ellipse cx="200" cy="180" rx="182" ry="138" stroke-dasharray="3 11"/>')+fragments(i=>'<circle r="1.5" fill="currentColor"/>');
}
function prepareReleaseCeremony(d,art,continueButton,key){
    const cfg=releaseCeremonies[key]||releaseCeremonies.thumb;
    d.classList.add('release-ceremony');
    // classList mocks do not implement DOM tokens; data attr is also useful for post-launch inspection.
    d.dataset.releaseCeremony=key;
    d.style.setProperty('--release-color',cfg.color);d.style.setProperty('--release-done',cfg.done+'s');
    d.style.setProperty('--release-draw-time',(cfg.done*.85)+'s');
    d.style.setProperty('--release-fragment-start',(cfg.done*.48)+'s');
    const ambient=el('div',null,d,'release-ceremony-atmosphere');
    ambient.setAttribute('aria-hidden','true');
    ambient.innerHTML=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 360" aria-hidden="true">${releaseCeremonyAtmosphere(cfg.kind)}</svg>`;
    const skip=el('button','연출 건너뛰기',d,'release-ceremony-skip');
    skip.type='button';skip.setAttribute('aria-label','승진 연출을 건너뛰고 결과 보기');
    // Initial keyboard focus must never land on the hidden Continue button.
    skip.setAttribute('autofocus','');continueButton.disabled=true;
    const finish=()=>{
        // Finish each finite CSS animation at its own final state (mask/paint included).
        for(const a of d.getAnimations?.({subtree:true})||[]){try{a.finish();}catch{}}
        for(const svg of art.querySelectorAll?.('svg')||[])if(svg.setCurrentTime){svg.setCurrentTime(30);svg.pauseAnimations?.();}
        d.classList.add('release-ceremony-finished');
        continueButton.disabled=false;skip.hidden=true;
        continueButton.focus?.({preventScroll:true});
    };
    skip.onclick=finish;
    const timer=setTimeout(()=>{if(d.open){continueButton.disabled=false;skip.hidden=true;}},(cfg.done+1)*1000);
    d.addEventListener('close',()=>{clearTimeout(timer);d.remove();},{once:true});
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){
        requestAnimationFrame(()=>{if(d.open)finish();});
    }
}
