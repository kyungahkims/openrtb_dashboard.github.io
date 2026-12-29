/* =========================================================
   성과 리포트 · 광고주 맞춤 성과
   - 광고주 맞춤 프레임이 일반 상품 고정 전체(기준)보다 나은지 비교. 화면 전체가 맨 위 기간 하나를 같이 씀
   - 맞춤 프레임을 쓰는 광고주는 보통 일반 프레임으로 같이 나가지 않아서, 기준은 일반 상품 고정 전체 하나
   - [개발] PAGE_DATA.daily.normal = 일반 상품 고정 프레임(광고주 맞춤이 아닌 것) 송출 합계
   ========================================================= */
{
  const FRAMES = PAGE_DATA.frames;
  const ADVS = [...new Set(FRAMES.map((f) => f.adv))];
  const NORMAL = 'normal';
  const statsOf = (frames, range) => total(frames.map((f) => frameStat(f.id, range)));
  const framesOf = (adv) => FRAMES.filter((f) => f.adv === adv);
  let normal = NONE;   // 기간 안 일반 상품 고정 전체
  let custom = NONE;   // 기간 안 광고주 맞춤 전체
  let groups = [];     // 기간 안 송출이 있는 광고주: { adv, items(프레임마다), s, dCtr … }
  let sizes = [];      // 기간 안 사이즈별 숫자

  // 숫자 + 차이 (일반 전체 대비 · 맞춤 전체 대비). 맞춤 전체 자신은 뒤 차이를 비움
  const compare = (s, vsCustom = custom, vsNormal = normal) => ({
    s,
    dCtr: minus(s.ctr, vsNormal.ctr),
    dRoas: minus(s.roas, vsNormal.roas),
    dCtr2: minus(s.ctr, vsCustom?.ctr),
    dRoas2: minus(s.roas, vsCustom?.roas),
  });
  const COLS = Object.keys(PAGE_DATA.cols);
  const colValue = (o, key) => (key in o ? o[key] : o.s[key]);

  // 송출 수부터 끝까지 숫자 칸. tips: 차이 칸에 비교한 평균을 말풍선으로 (사이즈별)
  const numTds = (o, { rank = 0, low = false, tips } = {}) => COLS.map((key) => {
    const value = colValue(o, key);
    if (key.startsWith('d')) {
      const stat = key.startsWith('dCtr') ? 'ctr' : 'roas';
      const base = tips?.[key.endsWith('2') ? 1 : 0][stat];
      return `<td class="num pc_diff${diffCls(value, stat)}"${tips && value != null ? ` data-tip="비교한 평균 ${fmt[stat](base)}"` : ''}><em>${diffText(value, stat)}</em></td>`;
    }
    if (key === 'ctr') return `<td class="num${rankCls(rank)}">${low ? lowTag(o.s) : ''}${rankTag(rank, Infinity)}<b>${fmt.ctr(value)}</b></td>`;
    return `<td class="num">${key === 'roas' ? `<b>${fmt.roas(value)}</b>` : fmt[key](value)}</td>`;
  }).join('');

  /* ---------- 요약 카드 ---------- */
  const SAME = 0.02;   // CTR 차이가 이 안이면 비슷
  const drawKpis = () => {
    const card = (i, cls, icon, name, body) => `<div class="pc_kpi pc_kpi__${i}${cls}"><div class="pc_kpi_head"><span class="pc_kpi_ic">${strokeIcon(24, 2, icon)}</span><span class="pc_kpi_label">${name}</span></div>${body}</div>`;
    const higher = groups.filter((g) => g.dCtr > 0).length;
    const percent = (n) => (groups.length ? Math.round((n / groups.length) * 100) : 0);
    const up = groups.filter((g) => g.dCtr > SAME).length;
    const down = groups.filter((g) => g.dCtr < -SAME).length;
    const average = (i, icon, name, key) => {
      const diff = minus(custom[key], normal[key]);
      const cls = diffCls(diff, key);
      return card(i, ` pc_kpi__avg${cls}`, icon, name, `<b class="pc_kpi_num">${fmt[key](custom[key])}<span class="pc_kpi_diff${cls}">${diffText(diff, key)}</span></b>
        <span class="pc_kpi_sub">일반 상품 고정 전체 평균 <b>${fmt[key](normal[key])}</b></span>`);
    };
    $('[data-kpis]').innerHTML = card(2, '', '<path d="M16 20v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M22 11h-6"/>', '일반 상품 고정보다 CTR 높은 광고주',
      `<div class="pc_kpi_split"><div><b class="pc_kpi_num">${higher}<small> / ${groups.length}곳</small></b><span class="pc_kpi_sub">광고주 맞춤 프레임 ${groups.reduce((n, g) => n + g.items.length, 0)}개</span></div>
        <span class="pc_kpi_donut" style="--p:${percent(higher) * 3.6}deg" aria-hidden="true"><span>${percent(higher)}%</span></span></div>`)
      + card(4, ' pc_kpi__dist', PATHS.bars, `CTR 차이 분포 광고주 <small>(${groups.length}곳)</small>`,
        `<div class="pc_dist">${[['is_up', '높음', up], ['is_mid', '비슷', groups.length - up - down], ['is_down', '낮음', down]].map(([cls, name, n]) => `<div class="pc_dist_row ${cls}"><span>${name}</span><span class="pc_dist_track"><i style="width:${percent(n)}%"></i></span><b>${n}</b></div>`).join('')}</div>
        <span class="pc_kpi_sub">비슷 = 일반 대비 ±${SAME.toFixed(2)}% 안</span>`)
      + average(3, '<path d="M4 18L20 6"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>', '광고주 맞춤 평균 CTR', 'ctr')
      + average(5, PATHS.up, '광고주 맞춤 평균 세션 ROAS', 'roas');
  };

  /* ---------- 일별 추이: 맞춤 전체 · 일반 전체 + 고른 광고주 ---------- */
  const PICK_MAX = 5;
  const PICK_COLORS = ['#F2994A', '#27AE60', '#9B51E0', '#EB5757', '#2D9CDB'];
  const legend = $('[data-legend]');
  let picks = [];   // 고른 광고주 (넣은 순서 = 선 색 순서)
  let metric = 'ctr';
  let chart = null;
  const skyFill = ({ chart: { ctx, chartArea } }) => {   // 맞춤 전체 선 아래: 위는 진하게, 아래는 투명하게
    if (!chartArea) return 'transparent';
    const fill = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
    fill.addColorStop(0, 'rgba(79, 147, 242, .22)');
    fill.addColorStop(1, 'rgba(79, 147, 242, 0)');
    return fill;
  };
  const drawTrend = () => {
    const [start, end] = period.range;
    const days = daysOf([Math.max(0, Math.min(start, end - 6)), end]);   // 짧게 골라도 7일은 보이게
    const line = (name, frames) => ({ label: name, data: days.map((day) => total(frames.map((f) => DAILY[f.id][day]))[metric]) });
    for (const b of $$('[data-trend-metric] button')) b.setAttribute('aria-pressed', String(b.dataset.v === metric));
    chart = lineChart($('[data-trend-chart]'), {
      days,
      key: metric,
      lines: [
        { ...line('광고주 맞춤 전체', FRAMES), color: '#4F93F2', borderWidth: 2.4, fill: 'origin', backgroundColor: skyFill },
        { ...line('일반 상품 고정 전체', [{ id: NORMAL }]), color: '#C3CAD6', borderWidth: 1.6, borderDash: [5, 4] },
        ...picks.map((adv, i) => ({ ...line(adv, framesOf(adv)), color: PICK_COLORS[i], borderWidth: 1.6 })),
      ],
    });
    // 범례: 누르면 그 선을 숨기고, 넣은 광고주는 × 로 뺌
    legend.innerHTML = chart.data.datasets.map((d, i) => {
      const adv = picks.includes(d.label);
      return `<button type="button"${adv ? ' class="is_ad"' : ''} data-line="${i}" aria-pressed="true" style="--c:${d.borderColor}"><i class="${d.borderDash ? 'is_dash' : ''}" aria-hidden="true"></i>${esc(d.label)}${adv ? `<span class="pc_leg_x" data-unpick="${esc(d.label)}" role="button" aria-label="${esc(d.label)} 빼기">×</span>` : ''}</button>`;
    }).join('');
    trendSearch.input.placeholder = picks.length >= PICK_MAX ? `최대 ${PICK_MAX}곳 · 추가된 광고주 눌러서 빼기` : '광고주ID 검색해서 선 추가';
  };
  const togglePick = (adv) => {
    picks = picks.includes(adv) ? picks.filter((a) => a !== adv) : [...picks, adv].slice(0, PICK_MAX);
    drawTrend();
    drawTable();   // 표의 추이 버튼도 같이
  };
  const trendSearch = searchMenu('trendAdv', {
    items: () => {   // 넣은 광고주가 맨 위
      const found = ADVS.filter((a) => norm(a).includes(norm(trendSearch.input.value)));
      return [...picks.filter((a) => found.includes(a)), ...found.filter((a) => !picks.includes(a))];
    },
    html: (adv) => {
      const i = picks.indexOf(adv);
      return i < 0
        ? { off: picks.length >= PICK_MAX, body: esc(adv) }
        : { on: true, body: `<i style="--c:${PICK_COLORS[i]}" aria-hidden="true"></i>${esc(adv)}<span class="pc_adv_on">✓ 추가됨</span>` };
    },
    pick: (adv) => { trendSearch.input.value = ''; if (adv) togglePick(adv); },
  });
  legend.addEventListener('click', (ev) => {
    const adv = ev.target.closest('[data-unpick]')?.dataset.unpick;
    if (adv) { togglePick(adv); return; }
    const b = ev.target.closest('[data-line]');
    if (!b) return;
    const i = Number(b.dataset.line);
    const on = !chart.isDatasetVisible(i);
    chart.setDatasetVisibility(i, on);
    chart.update();
    b.setAttribute('aria-pressed', String(on));
  });
  $('[data-trend-metric]').addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (b) { metric = b.dataset.v; drawTrend(); }
  });

  /* ---------- 광고주 · 프레임별 표 ---------- */
  const PAGE = 10;
  const table = $('[data-table]');
  const tbody = table.tBodies[0];
  const sort = { key: 'dCtr', dir: 'desc' };
  const open = new Set();   // 펼친 광고주
  const filter = { q: '', adv: null, frame: null, live: false };   // 치는 중인 글자 · 목록에서 고른 광고주 (또는 그 프레임)
  const GAP = '<span class="pc_toggle_gap" aria-hidden="true"></span>';
  const actBtn = (attr, adv, on, title, icon, text, off = false) => `<button type="button" class="pc_trend_btn" ${attr}="${esc(adv)}" aria-pressed="${on}"${off ? ' disabled' : ''} title="${title}">${strokeIcon(12, 2.4, icon)}<span>${text}</span></button>`;
  let page = 1;
  const drawTable = () => {
    const q = norm(filter.q);
    const isMatch = ({ f }) => (!filter.live || f.live) && (filter.adv ? f.adv === filter.adv && (!filter.frame || f.id === filter.frame) : norm(f.adv).includes(q) || norm(f.name).includes(q));
    const found = sortRows(groups, sort, colValue).filter((g) => g.items.some(isMatch));
    const last = Math.max(1, Math.ceil(found.length / PAGE));
    page = Math.min(page, last);
    for (const b of $$('.pf_sort', table)) b.dataset.dir = b.dataset.key === sort.key ? sort.dir : '';

    // 맨 위 두 줄: 검색과 상관없이 늘 전체
    const baseRow = (cls, name, tag, tip, o) => `<tr class="pc_base${cls}"><td class="pc_no">-</td><td colspan="3"><div class="pf_name">${GAP}<b>${name}</b><span class="pc_base_tag">${tag}${tipMark(tip)}</span></div></td><td class="pf_state_col">-</td>${numTds(o)}</tr>`;
    const advRank = ctrRank(groups.map((g) => g.s));
    const rows = found.slice((page - 1) * PAGE, page * PAGE).map((g, i) => {
      const { adv, items } = g;
      const many = items.length > 1;
      const isOpen = many && (open.has(adv) || (!filter.adv && !norm(adv).includes(q)));   // 프레임 이름으로 찾으면 펼쳐서 보임
      const on = picks.includes(adv);
      const inRank = ctrRank(items.map((x) => x.s));
      const [{ f }] = items;
      return `<tr class="pc_adv_row${many ? ' is_multi' : ''}${isOpen ? ' is_open' : ''}${lowCls(g.s)}"${many ? ` data-open="${esc(adv)}"` : ''}>
          <td class="pc_no">${(page - 1) * PAGE + i + 1}</td>
          <td><div class="pf_name">${many ? chevBtn(isOpen, `${adv} 프레임 보기`) : GAP}<b title="${esc(adv)}">${esc(adv)}</b>${lowTag(g.s)}</div></td>
          <td class="pc_act">${actBtn('data-trend-add', adv, on, on ? '일별 추이에서 빼기' : '일별 추이에 선 추가', '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>', '추이', !on && picks.length >= PICK_MAX)}${actBtn('data-size-go', adv, sizeAdv === adv, '아래 사이즈별에서 이 광고주 보기', '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>', '사이즈')}</td>
          <td><div class="pf_name">${many ? `<small class="pc_code pc_n">프레임 ${items.length}개</small>` : `<b title="${esc(f.name)}">${esc(f.name)}</b>${pvBtn(f)}`}</div></td>
          <td class="pf_state_col">${many ? `<span class="pc_live_n">송출 중 <b>${items.filter((x) => x.f.live).length}</b> / ${items.length}</span>` : stateTag(f)}</td>${numTds(g, { rank: advRank(g.s) })}</tr>`
        + (isOpen ? items.filter((x) => (!filter.live || x.f.live) && (!filter.frame || x.f.id === filter.frame)).map((x) => `<tr class="pc_sub${lowCls(x.s)}"><td class="pc_no"></td><td></td><td class="pc_act"></td>
          <td><div class="pf_name pc_sub_name"><b title="${esc(x.f.name)}">${esc(x.f.name)}</b>${lowTag(x.s)}${pvBtn(x.f)}</div></td>
          <td class="pf_state_col">${stateTag(x.f)}</td>${numTds(x, { rank: inRank(x.s) })}</tr>`).join('') : '');
    }).join('');
    tbody.innerHTML = baseRow('', '일반 상품 고정 전체', '기준', '광고주 맞춤이 아닌 상품 고정 프레임 송출 합계. 아래 차이는 이 값과 비교해요', compare(normal, null, NONE))
      + baseRow(' pc_total', '광고주 맞춤 상품 고정 전체', '합계', '광고주 맞춤 프레임 전체 합계. 검색 · 송출 중만과 상관없이 늘 전체예요', compare(custom, null))
      + (rows || emptyRow(5 + COLS.length, groups.length ? '검색 결과가 없습니다.' : undefined));
    $('[data-count]').innerHTML = `<span>광고주 <b>${found.length}곳</b></span><span>프레임 <b>${filter.frame ? found.length : found.reduce((n, g) => n + g.items.length, 0)}개</b></span>`;
    drawPager($('[data-pager]'), page, last);
    stick(table);
  };
  const find = (next) => { Object.assign(filter, { q: '', adv: null, frame: null }, next); page = 1; drawTable(); };
  // 목록: 광고주 아래에 그 광고주 프레임 (프레임 이름으로 찾으면 맞는 프레임만)
  const tableSearch = searchMenu('tableAdv', {
    first: -1,
    items: () => {
      const q = norm(filter.q);
      return groups.flatMap(({ adv, items }) => {
        const frames = items.map((x) => x.f).filter((f) => (!filter.live || f.live) && (norm(adv).includes(q) || norm(f.name).includes(q)));
        return frames.length ? [{ adv, count: items.length }, ...frames.map((frame) => ({ adv, frame }))] : [];
      });
    },
    html: ({ adv, count, frame }) => (frame
      ? { cls: 'pc_adv_frame', on: filter.frame === frame.id, body: markText(frame.name, filter.q.trim()) }
      : { cls: 'pc_adv_id', on: filter.adv === adv && !filter.frame, body: `<b>${markText(adv, filter.q.trim())}</b><small>프레임 ${count}개</small>` }),
    typed: () => find({ q: tableSearch.input.value }),
    pick: (x) => {
      tableSearch.input.value = x ? x.adv + (x.frame ? ` · ${x.frame.name}` : '') : '';
      if (x) open.add(x.adv);
      find(x ? { adv: x.adv, frame: x.frame?.id ?? null } : {});
    },
  });
  $('[data-live]').addEventListener('change', (ev) => { filter.live = ev.target.checked; page = 1; drawTable(); });
  bindSort(table.tHead, sort, () => { page = 1; drawTable(); });
  tbody.addEventListener('click', (ev) => {
    const btn = ev.target.closest('.pc_trend_btn');
    if (btn?.dataset.trendAdd) {
      const adv = btn.dataset.trendAdd;
      togglePick(adv);
      if (picks.includes(adv)) $('.pc_trend').scrollIntoView({ behavior: 'smooth', block: 'start' });   // 넣을 때만 그래프로
    } else if (btn) {
      setSizeAdv(sizeAdv === btn.dataset.sizeGo ? null : btn.dataset.sizeGo);   // 다시 누르면 전체로
      if (sizeAdv) $('.pc_size').scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (!ev.target.closest('.pf_pv')) {
      const adv = ev.target.closest('[data-open]')?.dataset.open;
      if (!adv) return;
      if (!open.delete(adv)) open.add(adv);
      drawTable();
    }
  });
  $('[data-pager]').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-page]');
    if (!b) return;
    page = Number(b.dataset.page);
    drawTable();
    $('.pc_tbl_head').scrollIntoView({ block: 'nearest' });
  });

  /* ---------- 광고주 · 사이즈별: 전체는 표 하나, 광고주를 고르면 프레임마다 표 하나 ---------- */
  const sizeBox = $('[data-size-tables]');
  const sizeSort = { key: 'imp', dir: 'desc' };
  const SIZE_CLS = { imp: 'c_num', clk: 'c_num', cost: 'c_num', ctr: 'c_val', roas: 'c_rval', dRoas: 'c_rdiff', dRoas2: 'c_rdiff' };
  let sizeAdv = null;   // 고른 광고주 (null = 전체)
  // rows: [{ name, count, … compare(숫자), tips }], 전체일 때만 프레임 수 칸
  const sizeTable = (rows, sum) => {
    const hasCount = sum.count != null;
    const rank = ctrRank(rows.map((r) => r.s));
    const cells = (r, name, opt) => `<td><span class="pc_size_name">${name}</span></td>${hasCount ? `<td class="num">${r.count}</td>` : ''}${numTds(r, { tips: r.tips, ...opt })}`;
    const head = (key, [text, tip, small]) => `<th scope="col" class="num${/ctr/i.test(key) ? ' is_ctr' : /roas/i.test(key) ? ' is_roas' : ''}">${sortBtn(sizeSort, key, `${text}${small || key === 'count' ? tipMark(tip) : ''}${small ? `<small class="pc_th_sub">${small}</small>` : ''}`)}</th>`;
    return `<div class="pf_tbl_wrap"><table class="pf_tbl pc_size_tbl">
      <colgroup><col class="c_size">${hasCount ? '<col class="c_cnt">' : ''}${COLS.map((key) => `<col class="${SIZE_CLS[key] ?? 'c_diff'}">`).join('')}</colgroup>
      <thead><tr class="pc_th_grp"><th colspan="${hasCount ? 5 : 4}"></th><th colspan="3" scope="colgroup" class="is_ctr">CTR</th><th colspan="3" scope="colgroup" class="is_roas">세션 ROAS</th></tr>
      <tr><th scope="col">사이즈</th>${hasCount ? head('count', ['프레임 수', '이 사이즈로 송출된 광고주 맞춤 프레임 수']) : ''}${COLS.map((key) => head(key, PAGE_DATA.cols[key])).join('')}</tr></thead>
      <tbody><tr class="pc_size_total">${cells(sum, '합계')}</tr>${sortRows(rows, sizeSort, colValue).map((r) => `<tr${isLow(r.s) ? ' class="is_low"' : ''}>${cells(r, r.name, { rank: rank(r.s), low: true })}</tr>`).join('')}</tbody></table></div>`;
  };
  const drawSizes = () => {
    const rows = sizes.map(({ name, stats: { [NORMAL]: base = NONE, ...stats } }) => ({ name, stats, base, all: total(Object.values(stats)), count: Object.keys(stats).length })).filter((r) => r.count);
    const withTips = (s, all, base, isAll) => ({ ...compare(s, isAll ? null : all, base), tips: [base, all] });   // 같은 사이즈끼리 비교
    if (!sizeAdv) {
      sizeBox.innerHTML = rows.length
        ? sizeTable(rows.map((r) => ({ name: r.name, count: r.count, ...withTips(r.all, r.all, r.base, true) })), { count: groups.reduce((n, g) => n + g.items.length, 0), ...withTips(custom, custom, normal, true) })
        : '<p class="pc_size_empty">이 기간에 송출된 프레임이 없어요</p>';
      return;
    }
    sizeBox.innerHTML = framesOf(sizeAdv).filter((f) => isSent(f, period.range)).map((f) => `<div class="pc_size_frame">
        <div class="pc_size_frame_head"><b>${esc(f.name)}</b>${pvBtn(f)}${stateTag(f)}</div>
        ${sizeTable(rows.filter((r) => r.stats[f.id]).map((r) => ({ name: r.name, ...withTips(r.stats[f.id], r.all, r.base) })), withTips(frameStat(f.id, period.range), custom, normal))}</div>`).join('')
      || '<p class="pc_size_empty">이 기간에 송출된 프레임이 없어요</p>';
  };
  bindSort(sizeBox, sizeSort, drawSizes);
  const setSizeAdv = (adv, text = adv ?? '') => {   // 고른 이름은 검색창에 남김 (지우면 전체)
    sizeAdv = adv;
    sizeSearch.input.value = text;
    sizeSearch.close();
    drawSizes();
    drawTable();   // 표의 사이즈 버튼도 같이
  };
  const sizeSearch = searchMenu('sizeAdv', {
    items: () => { const q = sizeAdv ? '' : norm(sizeSearch.input.value); return ADVS.filter((a) => norm(a).includes(q)); },   // 고른 이름이 창에 있으면 목록은 전체
    html: (adv) => ({ on: adv === sizeAdv, body: esc(adv) + (adv === sizeAdv ? '<span class="pc_adv_on">✓ 보는 중</span>' : '') }),
    typed: () => { if (sizeAdv) setSizeAdv(null, sizeSearch.input.value); },   // 글자를 고치면 고른 것이 풀림
    pick: setSizeAdv,
  });

  /* ---------- 맨 위 기간 ---------- */
  const load = async () => {
    const { range } = period;
    normal = frameStat(NORMAL, range);
    custom = statsOf(FRAMES, range);
    groups = ADVS.map((adv) => {
      const items = framesOf(adv).filter((f) => isSent(f, range)).map((f) => ({ f, ...compare(frameStat(f.id, range)) })).sort((a, b) => b.s.ctr - a.s.ctr);
      return { adv, items, ...compare(total(items.map((x) => x.s))) };
    }).filter((g) => g.items.length);
    drawKpis();
    drawTrend();
    drawTable();
    const rows = await getRows(PAGE_DATA.size_stats, range);
    if (range !== period.range) return;   // 기다리는 동안 기간을 또 바꿨으면 버림
    sizes = rows;
    drawSizes();
  };
  const period = bindPeriod(load);
  load();
}
