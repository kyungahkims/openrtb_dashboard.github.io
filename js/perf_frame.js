/* =========================================================
   성과 리포트 · 프레임별 성과
   - CTR 순위 TOP 3 · 프레임별 표 · 일별 추이 · 지면별 · 광고주별 · 카테고리별
   - 앞의 두 개는 기간 고정, 나머지는 맨 위 기간을 같이 씀
   ========================================================= */
{
  const FRAMES = PAGE_DATA.frames;
  const TYPES = [['fixed', '상품 고정'], ['auto-web', '상품 오토 · 웹·모바일'], ['auto-app', '상품 오토 · 앱'], ['nonprod', '비상품']];
  const typeOf = (f) => (f.use ? `${f.type}-${f.use}` : f.type);
  const inType = (type) => FRAMES.filter((f) => typeOf(f) === type);
  const usedTypes = TYPES.filter(([type]) => inType(type).length);
  const typeName = (type) => TYPES.find(([key]) => key === type)[1];

  // 유형 탭: count(유형) = 탭 옆 숫자
  const drawTabs = (box, now, count = (type) => inType(type).length) => {
    box.innerHTML = usedTypes.map(([type, name]) => `<button type="button" data-type="${type}" aria-pressed="${type === now}">${name}<small>${count(type)}</small></button>`).join('');
  };
  const bindTypeTabs = (box, onPick) => box.addEventListener('click', (ev) => {
    const type = ev.target.closest('[data-type]')?.dataset.type;
    if (type) onPick(type);
  });

  // 고른 프레임 묶음 (칸 네 개 또는 두 개): 묶음 색 + 첫 칸 왼쪽 선
  const colorAttr = (color) => ` data-fg style="--fc:${color}"`;
  const colorGroup = (color) => (i) => [i ? '' : ' pf_pg_first', colorAttr(color)];

  /* ---------- 프레임 CTR 순위 TOP 3 ---------- */
  {
    const tabs = $('[data-rank-tabs]');
    const CARDS = [
      ['전일', 'yesterday', '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'],
      ['최근 7일', '7', PATHS.calendar],
      ['최근 30일', '30', PATHS.bars],
      ['당월', 'month', '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4M9 15l2 2 4-4"/>'],
      ['전월', 'prev', PATHS.up],
    ];
    const short = (v) => (v >= 10000 ? `${(v / 10000).toFixed(v >= 100000 ? 0 : 1)}만` : n0(v));   // 1.2만 · 8,350
    // 시상대 한 칸. 프레임이 3개가 안 되면 빈 단
    const podium = (row, rank) => (row
      ? `<div class="pf_pod pf_pod__${rank}"><span class="pf_pod_name"><b title="${esc(label(row.f))}">${esc(row.f.name)}</b>${pvBtn(row.f)}</span><em>${fmt.ctr(row.s.ctr)}</em><small>${short(row.s.imp)}</small>${lowTag(row.s)}<div class="pf_pod_bar">${rank}</div></div>`
      : `<div class="pf_pod pf_pod__${rank} is_empty" aria-hidden="true"><span class="pf_pod_name"><b>-</b></span><div class="pf_pod_bar">${rank}</div></div>`);
    const draw = (type) => {
      drawTabs(tabs, type);
      $('[data-rank-grid]').innerHTML = CARDS.map(([name, key, icon], i) => {
        const top = inType(type).map((f) => ({ f, s: frameStat(f.id, PRESETS[key]) })).filter(({ s }) => s.imp > 0).sort((a, b) => b.s.ctr - a.s.ctr);
        return `<div class="pf_rank_card pf_rank_card__${i + 1}"><div class="pf_rank_top pc_kpi_head"><span class="pc_kpi_ic">${strokeIcon(24, 2, icon)}</span><span class="pc_kpi_label">${name}<small>${rangeText(PRESETS[key], ' ~ ')}</small></span></div>${
          top.length ? `<div class="pf_podium">${[2, 1, 3].map((rank) => podium(top[rank - 1], rank)).join('')}</div>` : '<p class="pf_pod_none">송출 없음</p>'}</div>`;
      }).join('');
    };
    bindTypeTabs(tabs, draw);
    draw(usedTypes[0][0]);
  }

  /* ---------- 프레임별 표: 기간 4묶음을 한 줄에 ---------- */
  {
    const tabs = $('[data-table-tabs]');
    const table = $('[data-table]');
    const sort = { key: '30:imp', dir: 'desc' };
    let type = usedTypes[0][0];
    let custom = PRESETS.month;   // 지정 구간
    const group = (p) => (i) => [`${i ? '' : ' pf_pg_first'}${p === 3 ? ' is_range' : ''}`, ` data-pg="${p}"`];
    const draw = () => {
      const periods = [['yesterday', '전일', PRESETS.yesterday], ['7', '최근 7일', PRESETS[7]], ['30', '최근 30일', PRESETS[30]], ['custom', '지정 구간', custom]];
      const rows = inType(type).map((f) => ({ f, stats: Object.fromEntries(periods.map(([key, , range]) => [key, frameStat(f.id, range)])) }));
      const ranks = periods.map(([key]) => ctrRank(rows.map((r) => r.stats[key])));
      drawTabs(tabs, type);
      table.tHead.innerHTML = `<tr><th scope="col" rowspan="2">${sortBtn(sort, 'name', '프레임')}</th><th scope="col" rowspan="2" class="pf_state_col">현재 상태</th>${periods.map(([key, name, range], p) => `<th scope="colgroup" colspan="4" class="pf_pg${key === 'custom' ? ' is_range' : ''}" data-pg="${p}">${name}${key === 'custom'
        ? `<button type="button" class="pf_range_pick" data-range-pick aria-label="지정 구간 날짜 고르기 (지금 ${rangeText(range)})">${strokeIcon(13, 2.2, PATHS.calendar)}${rangeText(range)}</button>`
        : `<small>${rangeText(range)}</small>`}</th>`).join('')}</tr>
        <tr>${periods.map(([key], p) => statThs(group(p), (stat, name) => sortBtn(sort, `${key}:${stat}`, name))).join('')}</tr>`;
      const sorted = sortRows(rows, sort, (r, key) => {
        const [period, stat] = key.split(':');
        return key === 'name' ? r.f.name : r.stats[period][stat];
      });
      table.tBodies[0].innerHTML = `<tr class="pf_sum_top"><td>합계 (${rows.length}개)</td><td></td>${periods.map(([key], p) => statTds(total(rows.map((r) => r.stats[key])), group(p), { low: false })).join('')}</tr>`
        + sorted.map(({ f, stats }) => `<tr><td><div class="pf_name"><b>${esc(f.name)}</b>${pvBtn(f)}</div></td><td class="pf_state_col">${stateTag(f)}</td>${periods.map(([key], p) => statTds(stats[key], group(p), { rank: ranks[p](stats[key]) })).join('')}</tr>`).join('');
      stick(table);
    };
    bindTypeTabs(tabs, (picked) => { type = picked; draw(); });
    bindSort(table.tHead, sort, draw);
    const picker = rangePicker($('[data-range-date]'), custom, (range) => { custom = range; draw(); });
    table.tHead.addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-range-pick]');
      if (btn) picker.open(undefined, btn);
    });
    draw();
  }

  /* ---------- 일별 추이: 유형 → 프레임 고르기 → 꺾은선 + 날짜별 표 ---------- */
  const trend = { type: usedTypes[0][0], picked: {}, metric: 'ctr' };
  for (const [type] of usedTypes) trend.picked[type] = firstPicks(inType(type), 2);
  const trendTable = $('[data-trend-table]');
  const sentOn = (day) => inType(trend.type).filter((f) => DAILY[f.id][day]?.imp > 0);   // 그날 송출된 프레임
  const drawTrend = () => {
    const { range } = period;
    const { type, metric } = trend;
    const days = daysOf(range);
    const picked = trend.picked[type];
    const sent = inType(type).filter((f) => isSent(f, range));
    const frames = sent.filter((f) => picked.has(f.id));
    // 합산 = 고른 프레임을 더한 값, 하나도 안 골랐으면 그 유형 전체
    const summed = frames.length ? frames : sent;
    const sumNote = frames.length ? `고른 프레임 ${frames.length}개` : `${typeName(type)} 전체 ${sent.length}개`;
    const sumOf = (day) => total(summed.map((f) => DAILY[f.id][day]));

    drawTabs($('[data-trend-tabs]'), type, (key) => inType(key).filter((f) => isSent(f, range)).length);
    drawChips($('[data-trend-pick]'), sent, picked);
    for (const b of $$('[data-trend-metric] button')) b.setAttribute('aria-pressed', String(b.dataset.v === metric));

    trendTable.tHead.innerHTML = `<tr><th scope="col" rowspan="2">날짜</th><th scope="col" rowspan="2" class="pf_trend_on_col">송출 프레임</th><th scope="colgroup" colspan="4" class="pf_pg pf_trend_sum" data-sc="0">합산<small>${sumNote}</small></th>${frames.map((f) => `<th scope="colgroup" colspan="4" class="pf_pg pf_pg_first"${colorAttr(picked.get(f.id))}><span class="pf_trend_th"><i style="background:${picked.get(f.id)}"></i>${esc(label(f))}</span></th>`).join('')}</tr>
      <tr>${statThs(sumGroup())}${frames.map((f) => statThs(colorGroup(picked.get(f.id)))).join('')}</tr>`;
    trendTable.tBodies[0].innerHTML = days.toReversed().map((day) => {
      const week = DATES[day].getDay();
      const stats = frames.map((f) => DAILY[f.id][day]);
      const rank = ctrRank(stats);
      return `<tr><td class="pf_trend_day${week === 0 ? ' is_sun' : week === 6 ? ' is_sat' : ''}">${md(day)} <small>(${'일월화수목금토'[week]})</small></td><td class="pf_trend_on_col"><button type="button" class="pf_trend_on" data-day="${day}">${sentOn(day).length}개</button></td>${statTds(sumOf(day), sumGroup(), { low: false })}${stats.map((s, i) => statTds(s, colorGroup(picked.get(frames[i].id)), { rank: rank(s) })).join('')}</tr>`;
    }).join('');
    stick(trendTable);

    lineChart($('[data-trend-chart]'), {
      days,
      key: metric,
      lines: frames.length
        ? frames.map((f) => ({ label: label(f), color: picked.get(f.id), data: days.map((day) => DAILY[f.id][day][metric]) }))
        : [{ label: `합산 (${sumNote})`, color: '#1C3A6B', data: days.map((day) => sumOf(day)[metric]) }],
      footer: (i) => `그날 송출 프레임 ${sentOn(days[i]).length}개`,
    });
  };
  bindTypeTabs($('[data-trend-tabs]'), (type) => { trend.type = type; drawTrend(); });
  bindChips($('[data-trend-pick]'), () => trend.picked[trend.type], drawTrend);
  $('[data-trend-metric]').addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (b) { trend.metric = b.dataset.v; drawTrend(); }
  });
  // 이름 카드: 그날 송출된 프레임 + 전날과 달라진 프레임
  bindFrameTip(trendTable, (data) => {
    const day = Number(data.day);
    const on = sentOn(day);
    const before = day ? sentOn(day - 1) : on;
    const stopped = before.filter((f) => !on.includes(f));
    return `<b>${md(day)} ${typeName(trend.type)} 송출 프레임 ${on.length}개</b>`
      + (on.length ? `<div>${on.map((f) => (before.includes(f) ? `<span>${esc(f.name)}</span>` : `<span class="is_new">${esc(f.name)} <small>새로 송출</small></span>`)).join('')}</div>` : '')
      + (stopped.length ? `<div class="is_stop"><em>전날까지 송출 · 이날 없음</em>${stopped.map((f) => `<span>${esc(f.name)}</span>`).join('')}</div>` : '');
  });

  /* ---------- 지면별: 줄 = 송출 많은 지면 50곳, 칸 = 고른 프레임 (클릭 수 · CTR) ---------- */
  const placePanel = (() => {
    const box = $('[data-dim="place"]');
    const table = $('table', box);
    const sort = { key: null, dir: 'asc' };   // null = 송출 많은 순
    const picked = Object.fromEntries(usedTypes.map(([type]) => [type, firstPicks(inType(type), 4)]));
    let type = usedTypes[0][0];
    let places = [];
    // 클릭 수 · CTR 두 칸. rank 가 없으면 배지 · 표본 적음 없음
    const cells = (s, { cls = '', group = () => ['', ''], rank = 0, low = true }) => {
      const [first, attr] = group(0);
      return s.imp > 0
        ? `<td class="num${cls}${first}"${attr}>${n0(s.clk)}</td><td class="num pf_place_ctr${cls}${rankCls(rank)}${low ? lowCls(s) : ''}"${attr}>${low ? lowTag(s) : ''}${rankTag(rank, 1)}${fmt.ctr(s.ctr)}</td>`
        : `<td class="num${cls}${first}"${attr}>0</td><td class="num is_none pf_place_ctr${cls}"${attr}>-</td>`;
    };
    const heads = (id, cls = '') => `<th scope="col" class="ta_r pf_place_sub${cls}">${sortBtn(sort, `${id}:clk`, '클릭 수')}</th><th scope="col" class="ta_r pf_place_sub pf_place_ctr${cls}">${sortBtn(sort, `${id}:ctr`, 'CTR')}</th>`;
    const draw = () => {
      const { range } = period;
      const colors = picked[type];
      const sent = inType(type).filter((f) => isSent(f, range));
      const frames = sent.filter((f) => colors.has(f.id));
      const summed = frames.length ? frames : sent;   // 합산: 일별 추이와 같음
      drawTabs($('[data-place-tabs]', box), type, (key) => inType(key).filter((f) => isSent(f, range)).length);
      drawChips($('[data-place-pick]', box), sent, colors);
      if (sort.key?.includes(':') && ![...frames.map((f) => f.id), 'all'].includes(sort.key.split(':')[0])) sort.key = null;   // 뺀 프레임으로 정렬 중이었으면 처음 순서로
      const rows = places.map((p) => ({ name: p.name, all: total(summed.map((f) => p.stats[f.id] ?? NONE)), stats: Object.fromEntries(frames.map((f) => [f.id, p.stats[f.id] ?? NONE])) })).filter((r) => r.all.imp > 0);
      const hasLow = rows.some((r) => [r.all, ...Object.values(r.stats)].some(isLow));
      table.style.minWidth = `${464 + frames.length * (hasLow ? 262 : 190)}px`;   // 앞 세 칸 + 프레임마다 (표본 적음 태그가 한 줄에 들어가게)
      $('colgroup', table).innerHTML = `<col class="c_dim"><col class="c_pf_clk"><col class="c_pf_sumctr">${frames.map(() => '<col class="c_pf_clk"><col>').join('')}`;
      table.tHead.innerHTML = `<tr><th scope="col" rowspan="2">${sortBtn(sort, 'name', '지면')}</th><th scope="colgroup" colspan="2" class="pf_place_sumh">합산</th>${frames.map((f) => `<th scope="colgroup" colspan="2"><span class="pf_place_fr"><i class="pf_dot" style="background:${colors.get(f.id)}" aria-hidden="true"></i>${esc(f.name)}${pvBtn(f)}</span></th>`).join('')}</tr>
        <tr>${heads('all', ' pf_place_sumh')}${frames.map((f) => heads(f.id)).join('')}</tr>`;
      const sorted = sortRows(rows, sort, (r, key) => {
        const [id, stat] = key.split(':');
        return key === 'name' ? r.name : (id === 'all' ? r.all : r.stats[id])[stat];
      });
      const sumCls = ' pf_place_sum';
      table.tBodies[0].innerHTML = rows.length
        ? `<tr class="pf_total"><td><b>합계</b></td>${cells(total(rows.map((r) => r.all)), { cls: sumCls, low: false })}${frames.map((f) => cells(total(rows.map((r) => r.stats[f.id])), { group: colorGroup(colors.get(f.id)), low: false })).join('')}</tr>`
          + sorted.map((r) => {
            const rank = ctrRank(Object.values(r.stats));
            return `<tr><td><div class="pf_name"><b>${esc(r.name)}</b></div></td>${cells(r.all, { cls: sumCls })}${frames.map((f) => cells(r.stats[f.id], { group: colorGroup(colors.get(f.id)), rank: rank(r.stats[f.id]) })).join('')}</tr>`;
          }).join('')
        : emptyRow(3 + frames.length * 2);
      stick(table);
    };
    bindTypeTabs($('[data-place-tabs]', box), (picked) => { type = picked; draw(); });
    bindChips($('[data-place-pick]', box), () => picked[type], draw);
    bindSort(table.tHead, sort, draw);
    return (rows) => {
      const imp = new Map(rows.map((p) => [p, total(Object.values(p.stats)).imp]));
      places = [...rows].sort((a, b) => imp.get(b) - imp.get(a)).slice(0, 50);
      draw();
    };
  })();

  /* ---------- 광고주별 · 카테고리별: CTR 높은 순, 줄을 누르면 프레임별로 펼침 ----------
     units(광고주 줄들) → [{ name, stats, count(전체 광고주 수), counts(프레임 id → 광고주 수) }] */
  const dimPanel = (dim, { name, cols, rankMax, units }) => {
    const box = $(`[data-dim="${dim}"]`);
    const table = $('table', box);
    const pager = $('.pager', box);
    const sort = { key: 'rank', dir: 'asc' };
    const open = new Set();
    const PAGE = 10;
    const COL_CLS = { count: 'c_cnt', roas: 'c_roas', ctr: 'c_roas', dCtr: 'c_diff' };
    const filter = { q: '', name: null };   // 광고주ID 검색 (치는 중 · 고른 것)
    let page = 1;
    let rows = [];
    let sum = NONE;       // 전체 합계
    let frameSum = {};    // 프레임마다 모든 광고주 합계
    let count = 0;        // 송출 있는 광고주 수

    const load = (advs) => {
      frameSum = Object.fromEntries(FRAMES.map((f) => [f.id, total(advs.map((a) => a.stats[f.id] ?? NONE))]));
      sum = total(Object.values(frameSum));
      const sent = advs.filter((a) => Object.keys(a.stats).length);
      count = sent.length;
      rows = units(sent).map((u) => {
        const all = total(Object.values(u.stats));
        const frames = FRAMES.filter((f) => u.stats[f.id]).map((f) => ({ f, count: u.counts?.[f.id], ...u.stats[f.id], dCtr: minus(u.stats[f.id].ctr, frameSum[f.id].ctr) })).sort((a, b) => b.ctr - a.ctr);
        return { name: u.name, frames, all: { ...all, count: u.count, dCtr: minus(all.ctr, sum.ctr) } };
      }).sort((a, b) => b.all.ctr - a.all.ctr).map((r, i) => ({ ...r, rank: i + 1 }));
      page = 1;
      draw();
    };
    const td = (key, s, rank = 0) => (key === 'dCtr' ? `<td class="num pf_diff${diffCls(s.dCtr)}">${diffText(s.dCtr)}</td>`
      : key === 'ctr' && rank ? `<td class="num${rankCls(rank)}"><b>${rankTag(rank, rankMax)}${fmt.ctr(s.ctr)}</b></td>`
        : `<td class="num${key === 'cost' ? ' pf_cost' : ''}">${(fmt[key] ?? n0)(s[key])}</td>`);
    const tds = (s, rank) => cols.map(([key]) => td(key, s, rank)).join('');
    // 펼친 줄: 유형마다 머리 줄 + 그 유형 안에서 CTR 순위 (유형끼리는 견주기 어려움)
    const subRows = (r) => usedTypes.map(([type, typeText]) => {
      const list = r.frames.filter((x) => typeOf(x.f) === type);
      return `<tr class="pf_dim_sub pf_dim_subhead${list.length ? '' : ' is_empty'}"><td></td><td colspan="${cols.length + 2}"><span class="pf_cat_name">${typeText}</span> <small>${list.length ? `${list.length}개` : '송출 없음'}</small></td></tr>`
        + list.map((x, i) => `<tr class="pf_dim_sub${lowCls(x)}"><td></td><td><div class="pf_name pf_sub_name"><b>${esc(label(x.f))}</b>${lowTag(x)}${pvBtn(x.f)}</div></td><td class="pf_state_col">${stateTag(x.f)}</td>${tds(x, i + 1)}</tr>`).join('');
    }).join('');
    const draw = () => {
      const found = sortRows(rows, sort, (r, key) => (key === 'rank' || key === 'name' ? r[key] : r.all[key]))
        .filter((r) => (filter.name ? r.name === filter.name : norm(r.name).includes(norm(filter.q))));
      const last = Math.max(1, Math.ceil(found.length / PAGE));
      page = Math.min(page, last);
      table.tHead.innerHTML = `<tr><th scope="col" class="ta_c">${sortBtn(sort, 'rank', '순위')}</th><th scope="col">${sortBtn(sort, 'name', name)}</th><th scope="col" class="pf_state_col">상태</th>${cols.map(([key, text, tip]) => `<th scope="col" class="ta_r">${sortBtn(sort, key, text + (tip ? tipMark(tip) : ''))}</th>`).join('')}</tr>`;
      table.tBodies[0].innerHTML = `<tr class="pf_total"><td class="ta_c">-</td><td><b>전체 합계</b></td><td></td>${tds({ ...sum, count, dCtr: null })}</tr>`
        + (found.slice((page - 1) * PAGE, page * PAGE).map((r) => `<tr class="pf_dim_row${open.has(r.name) ? ' is_open' : ''}${lowCls(r.all)}" data-row="${esc(r.name)}"><td class="ta_c">${r.rank}</td><td><div class="pf_name">${chevBtn(open.has(r.name), `${r.name} 프레임별 보기`)}<b>${esc(r.name)}</b>${lowTag(r.all)}</div></td><td class="pf_state_col">-</td>${tds(r.all, r.rank)}</tr>${open.has(r.name) ? subRows(r) : ''}`).join('')
          || emptyRow(cols.length + 3, rows.length ? '검색 결과가 없습니다.' : undefined));
      drawPager(pager, page, last);
    };
    $('colgroup', table).innerHTML = `<col class="c_rank"><col class="c_dim"><col class="c_state">${cols.map(([key]) => `<col class="${COL_CLS[key] ?? 'c_num'}">`).join('')}`;
    bindSort(table.tHead, sort, draw);
    table.tBodies[0].addEventListener('click', (ev) => {
      const row = ev.target.closest('[data-row]')?.dataset.row;
      if (!row) return;
      if (!open.delete(row)) open.add(row);
      draw();
    });
    pager.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-page]');
      if (b) { page = Number(b.dataset.page); draw(); }
    });
    // 광고주를 고르면 그 광고주만 펼쳐서 보여 줌
    const find = (next) => { Object.assign(filter, { q: '', name: null }, next); page = 1; if (filter.name) open.add(filter.name); draw(); };
    return { load, find, filter, names: () => rows.map((r) => r.name).sort((a, b) => a.localeCompare(b)) };
  };

  const STATS = [['imp', '송출 수'], ['clk', '클릭 수'], ['cost', '소진 금액'], ['roas', '세션 ROAS']];
  const advPanel = dimPanel('adv', {
    name: '광고주ID',
    cols: [...STATS,
      ['ctr', 'CTR', '광고주 줄 = 그 광고주 광고가 나간 모든 프레임을 더한 CTR (순위는 이 값). 펼친 프레임 줄의 n위 = 그 광고주 안에서 같은 유형끼리 CTR 순위'],
      ['dCtr', 'CTR 차이', '광고주 줄 = 전체 광고주 CTR 대비 · 펼친 프레임 줄 = 그 프레임 전체(모든 광고주) CTR 대비. ▲ 이면 이 광고주에게 특히 잘 맞는 프레임']],
    rankMax: Infinity,
    units: (advs) => advs,
  });
  const catPanel = dimPanel('cat', {
    name: '카테고리',
    cols: [['count', '광고주 수'], ...STATS,
      ['ctr', 'CTR', '카테고리 줄 = 그 업종 광고주들이 나간 모든 프레임을 더한 CTR (순위는 이 값). 펼친 프레임 줄의 1 · 2 · 3위 배지 = 그 카테고리 안에서 같은 유형끼리 CTR 순위 (4위 아래는 배지 없음)'],
      ['dCtr', 'CTR 차이', '카테고리 줄 = 전체 CTR 대비 · 펼친 프레임 줄 = 그 프레임 전체(모든 카테고리) CTR 대비. ▲ 이면 이 카테고리에 특히 잘 맞는 프레임']],
    rankMax: 3,
    units: (advs) => [...new Set(advs.map((a) => a.category))].map((name) => {
      const mine = advs.filter((a) => a.category === name);
      const by = FRAMES.map((f) => [f.id, mine.filter((a) => a.stats[f.id])]).filter(([, list]) => list.length);
      return {
        name,
        count: mine.length,
        counts: Object.fromEntries(by.map(([id, list]) => [id, list.length])),
        stats: Object.fromEntries(by.map(([id, list]) => [id, total(list.map((a) => a.stats[id]))])),
      };
    }),
  });
  const advSearch = searchMenu('dimAdv', {
    items: () => { const q = advPanel.filter.name ? '' : norm(advSearch.input.value); return advPanel.names().filter((n) => norm(n).includes(q)); },   // 고른 이름이 창에 있으면 목록은 전체
    html: (n) => ({ on: n === advPanel.filter.name, body: esc(n) + (n === advPanel.filter.name ? '<span class="pc_adv_on">✓ 보는 중</span>' : '') }),
    typed: () => advPanel.find({ q: advSearch.input.value }),
    pick: (n) => { advSearch.input.value = n ?? ''; advPanel.find({ name: n }); },
  });

  /* ---------- 맨 위 기간 ---------- */
  const loadDims = async () => {
    const { range } = period;
    const [places, advs] = await Promise.all([getRows(PAGE_DATA.places, range), getRows(PAGE_DATA.advertisers, range)]);
    if (range !== period.range) return;   // 기다리는 동안 기간을 또 바꿨으면 버림
    placePanel(places);
    advPanel.load(advs);
    catPanel.load(advs);
  };
  const period = bindPeriod(() => { drawTrend(); loadDims(); });
  drawTrend();
  loadDims();
}
