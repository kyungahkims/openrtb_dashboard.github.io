/* =========================================================
   성과 리포트 · 사이즈별 성과 (상품 고정)
   - 프레임 × 사이즈 CTR 순위 · 사이즈별 비교 · 고른 사이즈가 나간 지면
   ========================================================= */
{
  const FRAMES = PAGE_DATA.frames;
  const picked = firstPicks(FRAMES, 3);   // 비교할 프레임 (비교 표 · 나간 지면 같이 씀)
  let sizes = [];     // 기간 안 사이즈별 숫자
  let frames = [];    // 고른 프레임 중 기간에 송출된 것

  /* ---------- 프레임 × 사이즈 CTR 순위 ---------- */
  const rankTable = $('[data-rank-table]');
  const rankSort = { key: 'rank', dir: 'asc' };
  const RANK_COLS = [['rank', '순위', 'ta_c'], ['size', '사이즈', ''], ['name', '프레임', ''], ['imp', '송출 수', 'ta_r'], ['clk', '클릭 수', 'ta_r'], ['roas', '세션 ROAS', 'ta_r'],
    ['ctr', `CTR${tipMark('1 · 2 · 3위 배지 = 그 기간 상품 고정 프레임 × 사이즈 조합 전체의 CTR 순위 (1위 칸은 연노랑, 전체 순위는 왼쪽 순위 칸)')}`, 'ta_r']];
  const drawRank = () => {
    const rows = sizes.flatMap(({ name: size, stats }) => FRAMES.filter((f) => stats[f.id]).map((f) => ({ f, size, name: f.name, ...stats[f.id] })))
      .sort((a, b) => b.ctr - a.ctr).map((r, i) => ({ ...r, rank: i + 1 }));
    rankTable.tHead.innerHTML = `<tr>${RANK_COLS.map(([key, text, cls]) => `<th scope="col" class="${cls}">${sortBtn(rankSort, key, text)}</th>`).join('')}</tr>`;
    rankTable.tBodies[0].innerHTML = sortRows(rows, rankSort, (r, key) => r[key]).map((r) => `<tr${isLow(r) ? ' class="is_low"' : ''}>
        <td class="ta_c">${r.rank}</td><td><span class="pf_size">${r.size}</span></td>
        <td><div class="pf_name"><span>${esc(r.name)}</span>${pvBtn(r.f)}${r.f.live ? '' : '<small>송출 중지</small>'}</div></td>
        <td class="num">${n0(r.imp)}</td><td class="num">${n0(r.clk)}</td><td class="num">${fmt.roas(r.roas)}</td>
        <td class="num${rankCls(r.rank)}">${lowTag(r)}${rankTag(r.rank)}${fmt.ctr(r.ctr)}</td></tr>`).join('') || emptyRow(RANK_COLS.length);
  };
  bindSort(rankTable.tHead, rankSort, drawRank);

  /* ---------- 비교 표 (사이즈 · 나간 지면 같은 모양): 앞 두 칸 + 전체 + 고른 프레임마다 ---------- */
  const allGroup = sumGroup(' is_range');
  const plain = () => ['', ''];
  const compareTable = (table, sort, first, second, redraw) => {
    const initial = { ...sort };
    bindSort(table.tHead, sort, redraw);
    return (rows, lead, open = () => '') => {
      const [sortId] = sort.key.split(':');
      if (sort.key.includes(':') && sortId !== 'all' && !frames.some((f) => f.id === sortId)) Object.assign(sort, initial);   // 뺀 프레임으로 정렬 중이었으면 처음 순서로
      const heads = (id, group) => statThs(group, (stat, name) => sortBtn(sort, `${id}:${stat}`, name));
      table.tHead.innerHTML = `<tr><th scope="col" rowspan="2">${sortBtn(sort, ...first)}</th><th scope="col" rowspan="2" class="pf_trend_on_col${second[2] ?? ''}">${sortBtn(sort, second[0], second[1])}</th><th scope="colgroup" colspan="4" class="pf_pg is_range pf_trend_sum is_last" data-sc="0">전체 (상품 고정 합계)</th>${frames.map((f) => `<th scope="colgroup" colspan="4" class="pf_pg"><span class="pf_trend_th"><i style="background:${picked.get(f.id)}"></i>${esc(f.name)}</span></th>`).join('')}</tr>
        <tr>${heads('all', allGroup)}${frames.map((f) => heads(f.id, plain)).join('')}</tr>`;
      table.tBodies[0].innerHTML = sortRows(rows, sort, (r, key) => {
        const [id, stat] = key.split(':');
        return !stat ? r[key] : (id === 'all' ? r.all : r.stats[id])?.[stat];
      }).map((r) => {
        const stats = frames.map((f) => r.stats[f.id] ?? NONE);
        const rank = ctrRank(stats);
        return `<tr${open(r)}>${lead(r)}${statTds(r.all, allGroup)}${stats.map((s) => statTds(s, plain, { rank: frames.length > 1 ? rank(s) : 0 })).join('')}</tr>`;
      }).join('');
      stick(table);
    };
  };

  /* ---------- 사이즈별 비교 ---------- */
  const sizeTable = $('[data-size-table]');
  const sentIn = (stats) => FRAMES.filter((f) => stats[f.id]).sort((a, b) => stats[b.id].imp - stats[a.id].imp);
  const drawSizeTable = compareTable(sizeTable, { key: 'order', dir: 'asc' }, ['size', '사이즈'], ['on', '송출 프레임'], () => drawSizes());
  const drawSizes = () => {
    drawChips($('[data-size-pick]'), FRAMES.filter((f) => isSent(f, period.range)), picked);
    const rows = sizes.map(({ name, stats }, order) => ({ order, size: name, stats, all: total(Object.values(stats)), on: Object.keys(stats).length }));
    drawSizeTable(rows, (r) => `<td><div class="pf_size_cell">${r.on ? chevBtn(r.size === place.size, `${r.size} 나간 지면 보기`) : '<span class="pc_toggle_gap" aria-hidden="true"></span>'}<span class="pf_size">${r.size}</span></div></td><td class="pf_trend_on_col"><button type="button" class="pf_trend_on" data-size="${r.size}">${r.on}개</button></td>`,
      (r) => (r.on ? ` class="pf_size_row${r.size === place.size ? ' is_open' : ''}" data-open="${r.size}"` : ''));
  };
  bindFrameTip(sizeTable, ({ size }) => {
    const names = sentIn(sizes.find((s) => s.name === size).stats).map((f) => `<span>${esc(f.name)}</span>`);
    return `<b>${size} 송출 프레임</b>${names.length ? `<div>${names.join('')}</div>` : ''}`;
  });

  /* ---------- 고른 사이즈가 나간 지면 ---------- */
  const placeBox = $('[data-place]');
  const place = { size: null, rows: [] };
  const drawPlaceTable = compareTable($('table', placeBox), { key: 'all:imp', dir: 'desc' }, ['name', '지면'], ['share', '송출 비중', ' pf_sp_share'], () => drawPlaces());
  const drawPlaces = () => {
    placeBox.hidden = !place.rows.length;
    if (placeBox.hidden) return;
    const all = total(place.rows.map((p) => total(Object.values(p.stats)))).imp;
    const rows = place.rows.map((p) => { const sum = total(Object.values(p.stats)); return { ...p, all: sum, share: (sum.imp / all) * 100 }; });
    const max = Math.max(...rows.map((r) => r.share));
    $('[data-place-size]').textContent = place.size;
    $('[data-place-count]').textContent = `${rows.length}곳`;
    drawPlaceTable(rows, (r) => `<td><b>${esc(r.name)}</b><small>${r.type}</small></td><td class="pf_sp_share pf_trend_on_col"><div><i><i style="width:${(r.share / max) * 100}%"></i></i>${r.share.toFixed(1)}%</div></td>`);
  };
  const loadPlaces = async () => {
    const { range } = period;
    const { size } = place;
    const rows = size ? await getRows(PAGE_DATA.size_places[size], range) : [];
    if (range !== period.range || size !== place.size) return;   // 기다리는 동안 바뀌었으면 버림
    place.rows = rows.filter((p) => Object.keys(p.stats).length);
    drawPlaces();
  };
  const openPlace = async (size) => {
    place.size = size;
    drawSizes();
    await loadPlaces();
    if (!size) return;
    $('.pf_tbl_wrap', placeBox).scrollTop = 0;
    placeBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  sizeTable.tBodies[0].addEventListener('click', (ev) => {
    const size = !ev.target.closest('.pf_trend_on') && ev.target.closest('[data-open]')?.dataset.open;
    if (!size) return;
    openPlace(size === place.size ? null : size);
    $(`[data-open="${size}"] .pf_dim_toggle`, sizeTable).focus({ preventScroll: true });   // 표를 새로 그려도 누른 자리 유지
  });
  $('[data-place-close]').addEventListener('click', () => openPlace(null));

  /* ---------- 기간 · 프레임 고르기 ---------- */
  const drawCompare = () => {
    frames = FRAMES.filter((f) => picked.has(f.id) && isSent(f, period.range));
    drawSizes();
    drawPlaces();
  };
  bindChips($('[data-size-pick]'), () => picked, drawCompare);
  const load = async () => {
    const { range } = period;
    const rows = await getRows(PAGE_DATA.size_stats, range);
    if (range !== period.range) return;
    sizes = rows;
    drawRank();
    drawCompare();
    loadPlaces();
  };
  const period = bindPeriod(load);
  load();
}
