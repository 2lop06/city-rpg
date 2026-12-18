// ============================================================
// inventory.js — 인벤토리 화면
// 격자 아이콘, 필터, 드래그 앤 드롭, 상세정보, 잠금·즐겨찾기·버리기. 콘텐츠는 직접 이곳에 등록하지 않는다.
// 제작용 안내: CREATOR_GUIDE.md 참고
// ============================================================

// Inventory view: derived from the existing save, no new persistent fields.
let invCategory = 'all', invQuery = '', invSort = 'default', invSelected = null;

// 아이템 장착 부위/소모품 여부에 따라 분류.
function invType(id, g) {
    if (g.placements) {
        const k = g.placements[0][0];
        return Object.keys(slotGroups).find(t => slotGroups[t].includes(k)) || 'other'
    }
    return ['med', 'tea'].includes(id) ? 'consumable': 'other'
}

// 인벤토리 분류 이름.
const invLabels = {
    all: '전체',
    weapon: '무기 / 특수',
    clothes: '의복',
    body: '의체 / 시술',
    ego: 'E.G.O',
    consumable: '소모품',
    other: '기타'
};
// 인벤토리 분류별 SVG 아이콘 경로.
const invArt = {
    weapon: 'M7 25L24 8L28 4L27 11L11 28M5 20L14 29M8 25L3 30',
    clothes: 'M11 5L4 10L7 19L12 16V29H24V16L29 19L32 10L25 5L21 10H15Z',
    body: 'M12 4H24V12L28 16V25L22 30H12L8 24V16L12 12ZM12 17H24M18 17V27',
    ego: 'M18 3L31 18L18 33L5 18ZM18 10L24 18L18 26L12 18Z',
    consumable: 'M12 4H24V10L28 15V30H8V15L12 10ZM12 20H24M18 14V26',
    other: 'M5 9H31V15Q24 18 31 21V27H5V21Q12 18 5 15ZM18 10V26'
};

function invIcon(id, type, parent) {
    const art = el('span', null, parent, 'inv-icon inv-' + type);
    art.innerHTML = `<svg viewBox="0 0 36 36" aria-hidden="true"><path d="${invArt[type]||invArt.other}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    return art
}

// 검색/분류/정렬 조건에 맞는 보유 아이템 목록.
function invEntries() {
    return Object.entries(gear).filter(([id]) => count(id) > 0 || (id === 'egoCore' && s.flags.ego)).map(([id, g]) => ({
        id,
        g,
        type: invType(id, g),
        qty: id === 'egoCore' ? 1: count(id),
        used: s.loadout.filter(x => x.id === id).length
    }))
}

function invTip(anchor, a) {
    hideEquipTip();
    const t = equipTip = el('aside', null, document.body, 'equip-tooltip');
    el('strong', a.g.name, t);
    el('p', invLabels[a.type] + ' · 보유 ' + a.qty + ' · 장착 ' + a.used + (a.g.multiSlot ? '부위': ''), t, 'muted');
    renderItemDetails(a.g, t);
    if (a.g.placements) placementInfo(a.g, t);
    else el('p', invDescription(a.id), t);
    const r = anchor.getBoundingClientRect();
    t.style.left = Math.max(8, Math.min(r.left, innerWidth - t.offsetWidth - 8)) + 'px';
    t.style.top = Math.max(8, r.bottom + t.offsetHeight + 8 < innerHeight ? r.bottom + 6: r.top - t.offsetHeight - 6) + 'px'
}

function invDescription(id) {
    return {med: '일반 체력 30 회복', tea: '정신력 25 회복', pass: '지도에서 인접 구역 해금에 사용'}[id] || '일반 소지품'
}

// 격자 인벤토리와 상세 정보 화면.
function inventoryGridPage() {
    normalizeEquipment();
    el('h2', '소지품 / INVENTORY');
    const entries = invEntries();
    el('p', `보유 종류 ${entries.length} · 총 ${entries.reduce((n,a)=>n+a.qty,0)}개 · 장착 ${s.loadout.length}개`, screen, 'muted');
    const filters = el('div', null, screen, 'inventory-filters');
    const tools = el('div', null, screen, 'inv-tools');
    const search = el('input', null, tools);
    search.type = 'search';
    search.placeholder = '아이템 검색';
    search.value = invQuery;
    search.setAttribute('aria-label', '아이템 검색');
    const sort = el('select', null, tools);
    sort.setAttribute('aria-label', '정렬');
    for (const[v, t] of [
        ['default', '기본 순서'],
        ['favorite', '즐겨찾기 우선'],
        ['name', '이름순'],
        ['type', '종류순'],
        ['price', '가격 높은 순'],
        ['qty', '수량 많은 순']
    ]) {
        const o = el('option', t, sort);
        o.value = v
    }
    sort.value = invSort;
    const layout = el('div', null, screen, 'inv-layout'), grid = el('div', null, layout, 'inv-grid'), detail = el('section', null, layout, 'inv-detail');
    function drawDetail() {
        detail.replaceChildren();
        const a = entries.find(x => x.id === invSelected);
        if (!a) {
            el('p', '아이템을 선택하면 상세 정보가 표시됩니다.', detail, 'muted');
            return
        }
        invIcon(a.id, a.type, detail);
        el('h3', a.g.name, detail);
        el('p', `${invLabels[a.type]} · 보유 ${a.qty} · 장착 ${a.used}${a.g.multiSlot?"부위":""}`, detail, 'muted');
        if (a.g.price) el('p', '기준 가격 ' + a.g.price.toLocaleString() + ' 안', detail, 'muted');
        renderItemDetails(a.g, detail, true);
        if (a.g.placements) {
            placementInfo(a.g, detail);
            for (const p of a.g.placements) {
                const c = comparison(a.id, p);
                const same = c.hits.some(x => x.id === a.id && x.slots.join() === p.join());
                const used = s.loadout.filter(x => x.id === a.id && !c.hits.includes(x)).length;
                const reason = same ? '이미 장착 중': !safe() ? '이벤트 종료 후 장착 가능': used >= equipLimit(a.id) ? '남은 장비 없음': equipRequirement(a.id, p);
                const box = el('div', null, detail, 'inv-action');
                if (c.hits.length && !same) el('small', '해제: ' + c.hits.map(x => gear[x.id].name).join(', '), box);
                actionButton(compactSlots(p) + ' 장착',() => equipAt(a.id, p), reason, box)
            }
            btn('장비창에서 보기',() => {
                selectEquipmentSlot(a.g.placements[0][0]);
                page = 'equipment'
            }, false, detail)
        } else {
            el('p', invDescription(a.id), detail);
            if (a.type === 'consumable') actionButton(
                '사용',
                () => {
                    if (count(a.id) > 0 && safe()) {
                        add(a.id, -1);
                        effect(a.id === 'med' ? {hp: 30}: {sp: 25})
                    }
                },
                !safe() ? '이벤트 종료 후 사용 가능':(a.id === 'med' ? s.hp: s.sp) >= maxResource(a.id === 'med' ? 'hp': 'sp') ? '이미 최대치입니다.': '',
                detail
            );
            if (a.id === 'pass') btn('지도에서 사용',() => page = 'map', false, detail)
        }
    }
    function draw() {
        hideEquipTip();
        grid.replaceChildren();
        let list = entries.filter(a => (invCategory === 'all' || a.type === invCategory) && a.g.name.toLowerCase().includes(invQuery.trim().toLowerCase()));
        const comparators = {
            favorite:(a, b) => Number(itemMarked(b.id, 'favorite')) - Number(itemMarked(a.id, 'favorite')),
            name:(a, b) => a.g.name.localeCompare(b.g.name, 'ko'),
            type:(a, b) => a.type.localeCompare(b.type) || a.g.name.localeCompare(b.g.name, 'ko'),
            price:(a, b) => (b.g.price || 0) - (a.g.price || 0),
            qty:(a, b) => b.qty - a.qty
        };
        if (comparators[invSort]) list.sort(comparators[invSort]);
        else list = manualInventory(list);
        if (!list.some(a => a?.id === invSelected)) invSelected = null;
        for (const[index, a] of list.entries()) {
            if (!a) {
                const empty = el("div", null, grid, "inv-cell inv-empty");
                bindInventoryDrop(empty, index, list);
                continue
            }
            const b = el('button', null, grid, 'inv-cell' + (a.used ? ' equipped': '') + (invSelected === a.id ? ' selected': ''));
            b.type = 'button';
            bindItemDrag(b, a.id);
            bindItemMenu(b, a.id);
            markItem(b, a.id);
            bindInventoryDrop(b, index, list);
            b.setAttribute('aria-label', a.g.name + ' ' + a.qty + '개');
            b.setAttribute('aria-pressed', String(invSelected === a.id));
            invIcon(a.id, a.type, b);
            el('span', a.g.name, b, 'inv-name');
            el('span', String(a.qty), b, 'inv-qty');
            if (a.used) el('span', 'E' + (a.used > 1 ? a.used: ''), b, 'inv-equipped');
            b.onclick = () => {
                hideEquipTip();
                invSelected = a.id;
                grid.querySelectorAll('button').forEach(x => {
                    x.classList.toggle('selected', x === b);
                    x.setAttribute('aria-pressed', String(x === b))
                });
                drawDetail()
            };
            b.addEventListener('pointerenter', e => {
                if (e.pointerType !== 'touch') invTip(b, a)
            });
            b.addEventListener('pointerleave', hideEquipTip);
            b.addEventListener('focus',() => invTip(b, a));
            b.addEventListener('blur', hideEquipTip)
        }
        for (let i = list.length; i < Math.max(24, Math.ceil(list.length / 6) * 6); i++) bindInventoryDrop(el('div', null, grid, 'inv-cell inv-empty'), i, list);
        if (!list.length) el('p', '해당 아이템이 없습니다.', detail, 'muted');
        drawDetail()
    }
    for (const[k, t] of Object.entries(invLabels)) {
        const b = el('button', t, filters);
        b.classList.toggle('current', k === invCategory);
        b.onclick = () => {
            invCategory = k;
            for (const x of filters.children) x.classList.toggle('current', x === b);
            draw()
        }
    }
    search.oninput = () => {
        invQuery = search.value;
        draw()
    };
    sort.onchange = () => {
        invSort = sort.value;
        draw()
    };
    draw()
}

// Drag state is transient; inventory layout is stored with the save.
let dragItem = null, candidateId = null;

function clearDrag() {
    dragItem = null;
    document.querySelectorAll('.drag-valid,.drag-over,.drag-source').forEach(n => n.classList.remove('drag-valid', 'drag-over', 'drag-source'))
}

// 드래그한 아이템과 장착 가능 후보 기록.
function startDrag(e, node, id, source = null) {
    if (gear[id].fixed) {
        e.preventDefault();
        return;
    }
    clearDrag();
    hideEquipTip();
    dragItem = {id, source};
    e.dataTransfer.setData('text/plain', id);
    e.dataTransfer.effectAllowed = 'move';
    node.classList.add('drag-source');
    document.querySelectorAll('[data-eq-slot]').forEach(n => {
        if (dragPlacement(n.dataset.eqSlot)) n.classList.add('drag-valid')
    })
}

// 드래그 목표를 장착 부위로 해석.
function dragPlacement(k) {
    if (!dragItem || !safe()) return null;
    const {id, source} = dragItem;
    return gear[id]?.placements?.find(p => p.includes(k) && !equipRequirement(id, p, source) && s.loadout.filter(x => x !== source && !conflicts(p, id).includes(x) && x.id === id).length < equipLimit(id))
        || null
}

function bindItemDrag(node, id) {
    node.draggable = true;
    node.addEventListener('dragstart', e => startDrag(e, node, id));
    node.addEventListener('dragend', clearDrag)
}

// 드롭 위치와 장착 또는 이동 처리.
function dropTarget(node, valid, apply) {
    node.addEventListener(
        'dragover',
        e => {
            if (!valid()) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            node.classList.add('drag-over')
        }
    );
    node.addEventListener('dragleave',() => node.classList.remove('drag-over'));
    node.addEventListener('drop', e => {
        if (!valid()) return;
        e.preventDefault();
        e.stopPropagation();
        apply();
        clearDrag();
        save();
        render()
    })
}

function bindSlotDrag(node, k, item) {
    if (item && !gear[item.id].fixed) {
        bindItemMenu(node, item.id, item);
        node.setAttribute('draggable', 'true');
        node.addEventListener('dragstart', e => startDrag(e, node, item.id, item));
        node.addEventListener('dragend', clearDrag)
    }
    dropTarget(
        node,
        () => !!dragPlacement(k),
        () => {
            const p = dragPlacement(k), {id, source} = dragItem;
            const old = s.loadout;
            if (source) s.loadout = old.filter(x => x !== source);
            if (!equipAt(id, p)) s.loadout = old;
            selectEquipmentSlot(k)
        }
    )
}

function manualInventory(entries) {
    const ids = new Set(entries.map(a => a.id)), order = Array.isArray(s.invOrder) ? s.invOrder.slice(): [];
    const seen = new Set();
    const result = order.map(id => {
        if (!ids.has(id) || seen.has(id)) return null;
        seen.add(id);
        return entries.find(a => a.id === id)
    });
    for (const a of entries) if (!seen.has(a.id)) {
        const i = result.indexOf(null);
        if (i < 0) result.push(a);
        else result[i] = a
    }
    return result
}

// 인벤토리 드롭 이벤트 연결.
function bindInventoryDrop(node, index, list) {
    dropTarget(
        node,
        () => !!dragItem && !dragItem.source && invCategory === 'all' && !invQuery.trim() && invSort === 'default',
        () => {
            const order = list.map(a => a?.id || null), from = order.indexOf(dragItem.id);
            if (from < 0) return;
            while (order.length <= index) order.push(null);
            [order[from], order[index]] = [order[index], order[from]];
            s.invOrder = order
        }
    )
}

function equipmentCandidateGrid() {
    const panel = el('section', null, screen, 'eq-selection');
    el('h3', selectedSlot ? slotFull(selectedSlot): '보유 장비', panel);
    equipmentControlHint(panel, 'grid');
    for (const current of s.loadout.filter(x => x.slots.includes(selectedSlot))) {
        el('p', '현재: ' + gear[current.id].name, panel);
        actionButton('해제 · ' + gear[current.id].name,() => removeRecord(current), !safe() ? '이벤트 종료 후 가능': removalRecordReason(current), panel)
    }
    const layout = el('div', null, panel, 'inv-layout'), grid = el('div', null, layout, 'inv-grid'), detail = el('section', null, layout, 'inv-detail');
    const list = invEntries().filter(a => a.g.placements && (!selectedSlot || a.g.placements.some(p => p.includes(selectedSlot))));
    dropTarget(grid,() => !!dragItem?.source && safe(),() => removeRecord(dragItem.source));
    function drawDetail() {
        detail.replaceChildren();
        const a = list.find(a => a.id === candidateId);
        if (!a) {
            el('p', '장비를 선택하면 상세 정보가 표시됩니다.', detail, 'muted');
            return
        }
        invIcon(a.id, a.type, detail);
        el('h3', a.g.name, detail);
        renderItemDetails(a.g, detail, true);
        placementInfo(a.g, detail);
        for (const p of a.g.placements.filter(p => !selectedSlot || p.includes(selectedSlot))) {
            const c = comparison(a.id, p), same = c.hits.some(x => x.id === a.id && x.slots.join() === p.join()), used = s.loadout.filter(x => x.id === a.id && !c.hits.includes(x)).length;
            const box = el('div', null, detail, 'inv-action');
            if (c.hits.length && !same) el('p', '해제: ' + c.hits.map(x => gear[x.id].name).join(', '), box, 'eq-bad');
            for (const r of c.rows) el('p', r.text, box, r.good ? 'eq-good': 'eq-bad');
            actionButton(
                compactSlots(p) + ' 장착',
                () => equipAt(a.id, p),
                same ? '이미 장착 중': !safe() ? '이벤트 종료 후 장착 가능': used >= equipLimit(a.id) ? '남은 장비 없음': equipRequirement(a.id, p),
                box
            )
        }
    }
    for (const a of list) {
        const b = el('button', null, grid, 'inv-cell' + (a.used ? ' equipped': '') + (candidateId === a.id ? ' selected': ''));
        invIcon(a.id, a.type, b);
        el('span', a.g.name, b, 'inv-name');
        el('span', String(a.qty), b, 'inv-qty');
        if (a.used) el('span', 'E', b, 'inv-equipped');
        bindItemDrag(b, a.id);
        bindItemMenu(b, a.id);
        markItem(b, a.id);
        b.onclick = () => {
            candidateId = a.id;
            grid.querySelectorAll('button').forEach(x => x.classList.toggle('selected', x === b));
            drawDetail()
        };
        const p = a.g.placements.find(p => !selectedSlot || p.includes(selectedSlot));
        tipBind(b, a.id, p, true)
    }
    for (let i = list.length; i < Math.max(24, Math.ceil(list.length / 6) * 6); i++) el('div', null, grid, 'inv-cell inv-empty');
    drawDetail()
}

// Context actions share the existing equipment and consumable rules.
let itemMenu = null;

function itemMarked(id, key) {
    return !!s.itemMarks?.[id]?.[key]
}

function toggleItemMark(id, key) {
    s.itemMarks ??= {};
    s.itemMarks[id] ??= {};
    s.itemMarks[id][key] = !itemMarked(id, key)
}

function markItem(node, id) {
    if (itemMarked(id, 'locked')) el('span', '🔒', node, 'inv-lock');
    if (itemMarked(id, 'favorite')) el('span', '★', node, 'inv-favorite')
}

function closeItemMenu() {
    itemMenu?.remove();
    itemMenu = null
}

function discardLimit(id) {
    return !safe() || id === 'egoCore' || id === 'loyaltyChain' || gear[id]?.factionIssue || itemMarked(id, 'locked') || s.loadout.some(x => x.id === id) ? 0: Math.max(0, count(id))
}

// 아이템 버리기(착용·잠금 등 검사).
function discardItem(id, n) {
    if (!Number.isInteger(n) || n < 1 || n > discardLimit(id)) return false;
    add(id, -n);
    if (!count(id)) {
        if (s.itemMarks) delete s.itemMarks[id];
        if (invSelected === id) invSelected = null;
        if (candidateId === id) candidateId = null
    }
    return true
}

function bindItemMenu(node, id, source = null) {
    node.addEventListener('contextmenu', e => {
        e.preventDefault();
        e.stopPropagation();
        openItemMenu(node, id, source, e.clientX, e.clientY)
    });
    node.addEventListener(
        'keydown',
        e => {
            if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) {
                e.preventDefault();
                const r = node.getBoundingClientRect();
                openItemMenu(node, id, source, r.left, r.bottom)
            }
        }
    )
}

// 아이템 우클릭 메뉴.
function openItemMenu(anchor, id, source, x, y) {
    closeItemMenu();
    hideEquipTip();
    normalizeEquipment();
    const g = gear[id];
    if (!g) return;
    const m = itemMenu = el('aside', null, document.body, 'item-context');
    m.setAttribute('aria-label', '아이템 행동');
    el('strong', g.name, m);
    const action = (label, fn, reason = '') => {
        const b = el('button', label, m);
        b.type = 'button';
        b.disabled = !!reason;
        if (reason) b.title = reason;
        b.onclick = () => {
            closeItemMenu();
            fn();
            save();
            render()
        };
        return b
    };
    const records = s.loadout.filter(a => a.id === id);
    const qty = id === 'egoCore' ? 1: count(id);
    const blocked = !safe() ? '이벤트 종료 후 가능': '';
    if (g.placements) {
        for (const p of g.placements) {
            const hits = conflicts(p, id), same = hits.some(a => a.id === id && a.slots.join() === p.join());
            if (same) continue;
            const used = records.filter(a => !hits.includes(a)).length;
            action(
                '장착 · ' + compactSlots(p),
                () => {
                    if (hits.length && !confirm('해제될 장비: ' + hits.map(a => gear[a.id].name).join(', ') + '\n교체할까요?')) return;
                    equipAt(id, p)
                },
                blocked || (used >= equipLimit(id) ? '남은 장비 없음': equipRequirement(id, p))
            )
        }
        for (const a of (source ? [source]: records)) action('해제 · ' + compactSlots(a.slots),() => removeRecord(a), blocked || removalRecordReason(a))
    } else if (['med', 'tea'].includes(id)) action(
        '사용',
        () => {
            if (safe() && count(id) > 0) {
                add(id, -1);
                effect(id === 'med' ? {hp: 30}: {sp: 25})
            }
        },
        blocked || ((id === 'med' ? s.hp: s.sp) >= maxResource(id === 'med' ? 'hp': 'sp') ? '이미 최대치': '')
    );
    action('상세 정보',() => {
        invSelected = id;
        invCategory = 'all';
        invQuery = '';
        page = 'inventory'
    });
    action(itemMarked(id, 'locked') ? '잠금 해제': '잠금',() => toggleItemMark(id, 'locked'));
    action(itemMarked(id, 'favorite') ? '즐겨찾기 해제': '즐겨찾기',() => toggleItemMark(id, 'favorite'));
    if (discardLimit(id) > 0) {
        const b = el('button', '폐기…', m, 'context-danger');
        b.onclick = () => {
            m.replaceChildren();
            el('strong', g.name + ' 폐기', m);
            el('p', '폐기할 수량 (복구 불가)', m);
            const input = el('input', null, m);
            input.type = 'number';
            input.min = 1;
            input.max = discardLimit(id);
            input.value = 1;
            const ok = el('button', '폐기 확인', m, 'context-danger');
            ok.onclick = () => {
                if (discardItem(id, Number(input.value))) {
                    closeItemMenu();
                    save();
                    render()
                } else input.reportValidity()
            };
            el('button', '취소', m).onclick = closeItemMenu;
            positionItemMenu(m, x, y);
            input.focus()
        }
    }
    positionItemMenu(m, x, y);
    m.querySelector('button:not(:disabled)')?.focus()
}

function positionItemMenu(m, x, y) {
    m.style.left = Math.max(8, Math.min(x, innerWidth - m.offsetWidth - 8)) + 'px';
    m.style.top = Math.max(8, Math.min(y, innerHeight - m.offsetHeight - 8)) + 'px'
}

document.addEventListener('pointerdown', e => {
    if (itemMenu && !itemMenu.contains(e.target)) closeItemMenu()
});
document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeItemMenu()
});
window.addEventListener('resize', closeItemMenu);
