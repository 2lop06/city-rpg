// Shared 120×150 combat rig. Anatomical right (screen right) grip 103,72;
// left grip 25,88. Weapon art is independent of clothing and hands.
const playerSpriteRanks={thumb:['솔다토','카포','언더보스'],index:['수행자','대행자'],middle:['작은아우','큰아우','작은형님/누님','큰형님/누님'],ring:['스튜던트','도슨트','마에스트로']};
const playerHandAnchors=Object.freeze({right:Object.freeze({x:103,y:72}),left:Object.freeze({x:25,y:88})});
function playerSprite(member=null,rank=0,weapon=true){
 rank=Math.max(0,Math.min(playerSpriteRanks[member]?.length-1||0,Number(rank)||0));
 const gold='#c9a56b',skin='#b8a18c',thumb=member==='thumb',idx=member==='index',mid=member==='middle',ring=member==='ring';
 const coat=thumb?'#773b38':idx?'#292e35':mid?['#55505c','#49404f','#39313f','#302936'][rank]:ring?'#e0ded3':'#465e68';
 const trim=thumb?gold:idx?'#b7b8b5':mid?'#8452a5':ring?'#a9a79e':'#637b83';
 const path=(d,fill,extra='')=>`<path d="${d}" fill="${fill}" ${extra}/>`;
 let back='',body='',details='',arms='',tattoos='',head='';
 if(idx)back=path(rank?'M43 46L24 56L14 132L48 123L60 107L78 126L101 133L89 57L76 46Z':'M43 46L29 55L22 96L47 91L60 83L80 93L96 98L88 55L76 46Z','#deded5')+path(rank?'M32 58L23 120M82 57L93 122':'M35 58L30 88M83 58L88 90','none','stroke="#a4a8a7" stroke-width="1.4"');
 if(thumb&&rank)back=path(rank===2?'M43 47L26 55L21 128L48 121L60 108L75 123L98 130L91 54L77 47Z':'M42 49L32 57L27 116L52 108L60 102L77 110L92 117L86 56L77 49Z','#51282b');
 body=path('M42 49L30 106L87 106L77 49Z',coat);
 if(mid){body+=path('M47 49L60 62L73 49L70 83L51 83Z',skin)+path('M43 50L51 82L60 92L70 82L77 50L81 103H38Z',coat)+path('M39 99H82V106H39Z','#26232c');if(rank>=2)body+=path('M43 50L37 63L47 93M77 50L83 63L73 93','none',`stroke="${trim}" stroke-width="2"`);}
 else {body+=path('M46 50L60 77L74 50L65 101H53Z',ring?'#f5f1e5':'#d0cec4')+path('M57 59L63 59L65 66L60 91L55 66Z',thumb?'#4b2327':'#292c33')+path('M43 51L39 69L49 72L45 79L59 99L53 58M77 51L82 69L71 72L76 79L61 99L67 58',coat,`stroke="${trim}" stroke-width="1.3"`);}
 if(thumb){for(let i=0;i<rank+1;i++){details+=path(`M${40+i*3} ${55+i*3}l9 2M${71-i*3} ${57+i*3}l9 -2`,'none',`stroke="${gold}" stroke-width="2.4"`);}for(let y=79;y<101;y+=8)details+=`<circle cx="65" cy="${y}" r="1.6" fill="${gold}" stroke="none"/>`;if(rank===2)details+=path('M39 65Q51 86 77 65M39 70Q52 91 77 70','none',`stroke="${gold}" stroke-width="1.5"`);}
 if(idx){details+=path('M43 48L60 58L77 48L83 56L60 68L37 56Z','#eeeee5');details+=path('M57 59L60 55L63 59L60 63Z',gold,'stroke-width="1"');if(rank)details+=path('M39 53L47 57M38 57L46 61M73 57L81 53M74 61L82 57','none',`stroke="${gold}" stroke-width="2"`);}
 if(ring){details+=path('M40 78L50 78M70 78L80 78M39 96L48 96M72 96L81 96','none','stroke="#929087" stroke-width="1.5"');for(let i=0;i<=rank;i++)details+=`<ellipse cx="${76-i*3}" cy="${66+i*4}" rx="3" ry="2" fill="none" stroke="${gold}" stroke-width="1.6"/>`;if(rank===2)details+=path('M40 54L35 64L43 69M77 54L85 64L77 69','none',`stroke="${gold}" stroke-width="2"`);}
 arms=path('M42 55L31 61L19 83L28 89L45 68Z',coat)+path('M76 55L86 61L94 76L100 66L109 72L97 88L87 85L73 68Z',coat);
 if(mid){arms=path('M42 55L31 61L26 70L37 76L45 68Z',coat)+path('M76 55L86 61L92 70L82 76L73 68Z',coat)+path('M26 70L19 83L28 89L37 76Z',skin)+path('M92 70L94 76L100 66L109 72L97 88L87 85L82 76Z',skin);const marks=['M24 76l5 3-5 3','M89 75l5 4-4 4','M27 72l5 3-3 4M96 76l5 -5','M53 57l5 5-4 5M67 57l-5 5 4 5'];tattoos=marks.slice(0,rank+1).map(d=>path(d,'none','stroke="#69418b" stroke-width="1.7"')).join('');if(rank===3)tattoos+=path('M48 42l5 3-2 5M70 42l-4 4 3 4','none','stroke="#69418b" stroke-width="1.5"');}
 head=`<circle cx="60" cy="33" r="16" fill="${skin}"/><path d="M43 32 Q39 8 64 13 Q82 16 78 36 L65 24 L45 38Z" fill="#24282e"/>`;
 const hands=path('M20 83Q25 81 29 85L30 91L25 94L20 91Z',skin)+path('M98 68Q103 65 108 69L109 75L104 79L98 76Z',skin);
 const legacyWeapon=weapon?path('M97 72L113 22L119 19L117 32L105 77Z','#c6d2d4')+path('M93 70L110 78','none',`stroke="${gold}" stroke-width="5"`):'';
 return `<svg viewBox="0 0 120 150" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><ellipse cx="60" cy="141" rx="38" ry="6" fill="#0008"/><g stroke="#15191e" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><g data-part="back">${back}</g><g data-part="legs">${path('M42 99L34 138H48L59 108L70 138H85L77 99',ring?'#c9c8bf':'#424951')}${path('M34 132H48V138H32ZM70 132H85L87 138H70Z','#25282e')}</g><g data-part="body">${body}${details}</g><g data-part="arms">${arms}</g><g data-part="head">${head}</g><g data-part="tattoos">${tattoos}</g><g data-part="weapon">${legacyWeapon}</g><g data-part="hands">${hands}</g></g></svg>`;
}
function currentPlayerSprite(){const a=typeof s!=='undefined'?s?.life?.social:null;return playerSprite(a?.member,a?.rank);}
function previewPlayerSprites(){const d=el('dialog',null,document.body,'zone-confirm enemy-gallery');el('h3','아군 직위별 SVG 미리보기',d);const close=el('button','닫기',d);close.onclick=()=>d.close();const grid=el('div',null,d,'enemy-gallery-grid');for(const [member,ranks] of Object.entries(playerSpriteRanks))ranks.forEach((name,rank)=>{const c=el('div',null,grid,'enemy-gallery-card');c.innerHTML=playerSprite(member,rank,false);el('strong',({thumb:'엄지',index:'검지',middle:'중지',ring:'약지'})[member]+' · '+name,c);});d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();}
