/* =========================================================
   성과 리포트 공통 (프레임별 · 사이즈별 · 광고주 맞춤)
   - 날짜 · 숫자 계산 · 표와 칩 조각 · 검색 목록 · 꺾은선 그래프
   - common.js 다음, 화면 JS 보다 먼저 불러옵니다
   - [개발] 숫자는 PAGE_DATA (mock/json/perf_*.json 예시). 순서는 [송출 수, 클릭 수, 소진 금액, 세션 매출]
       daily                              프레임 id → 날마다 숫자 (마지막 = 전일)
       places · advertisers · size_stats  줄마다 stats: 프레임 id → 최근 30일 숫자
   ========================================================= */

/* ---------- 날짜: 숫자가 있는 날만, 마지막 = 전일 (당일은 하루가 안 끝나 뺌). 기간은 [첫날, 끝날] 칸 번호 ---------- */
const DATES = Object.values(PAGE_DATA.daily)[0].map((_, i, days) => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - days.length + i);
  return d;
});
const Y = DATES.length - 1;
const dayIndex = (d) => Math.round((d - DATES[0]) / 86400000);
const monthStart = (back) => { const d = new Date(); return dayIndex(new Date(d.getFullYear(), d.getMonth() - back, 1)); };
const PRESETS = {
  yesterday: [Y, Y],
  7: [Y - 6, Y],
  30: [Y - 29, Y],
  month: [Math.min(monthStart(0), Y), Y],   // 1일이면 전일 하루
  prev: [monthStart(1), monthStart(0) - 1],
};
const md = (i) => `${String(DATES[i].getMonth() + 1).padStart(2, '0')}.${String(DATES[i].getDate()).padStart(2, '0')}`;
const rangeText = ([a, b], sep = '~') => (a === b ? md(a) : `${md(a)}${sep}${md(b)}`);
const daysOf = ([a, b]) => Array.from({ length: b - a + 1 }, (_, n) => a + n);

// 기간 달력 (하루만 누르고 닫으면 그날 하루)
const rangePicker = (input, range, onPick) => flatpickr(input, {
  mode: 'range',
  locale: { ...flatpickr.l10ns.ko, rangeSeparator: ' ~ ' },
  dateFormat: 'Y.m.d',
  minDate: DATES[0],
  maxDate: DATES[Y],
  defaultDate: range.map((i) => DATES[i]),
  disableMobile: true,
  onClose: (sel) => {
    input.blur();   // 커서가 남으면 다른 창에 갔다 올 때 달력이 다시 열림
    if (sel.length) onPick([dayIndex(sel[0]), dayIndex(sel.at(-1))]);
  },
});

// 맨 위 기간 (버튼 · 달력). 바뀌면 onChange, 지금 기간은 돌려준 period.range
const bindPeriod = (onChange) => {
  const period = { range: PRESETS[30] };
  const box = $('[data-period]');
  const set = (range, key = Object.keys(PRESETS).find((k) => String(PRESETS[k]) === String(range))) => {
    period.range = range;
    for (const b of $$('button', box)) b.setAttribute('aria-pressed', String(b.dataset.v === key));
    picker.setDate(range.map((i) => DATES[i]));
    onChange();
  };
  const picker = rangePicker($('[data-period-date]'), period.range, set);
  box.addEventListener('click', (ev) => {
    const key = ev.target.closest('button')?.dataset.v;
    if (key) set(PRESETS[key], key);
  });
  return period;
};

/* ---------- 숫자 ---------- */
const STAT_KEYS = ['imp', 'clk', 'cost', 'rev'];
const rate = (t) => ({ ...t, ctr: t.imp ? (t.clk / t.imp) * 100 : null, roas: t.cost ? (t.rev / t.cost) * 100 : null });
const toStat = (nums) => rate(Object.fromEntries(STAT_KEYS.map((k, i) => [k, nums[i] ?? 0])));
const total = (stats) => toStat(STAT_KEYS.map((k) => stats.reduce((a, s) => a + s[k], 0)));
const NONE = toStat([]);
const DAILY = Object.fromEntries(Object.entries(PAGE_DATA.daily).map(([id, days]) => [id, days.map(toStat)]));
const frameStat = (id, [a, b]) => total(DAILY[id].slice(a, b + 1));
const isSent = (f, range) => frameStat(f.id, range).imp > 0;

// 기간 안 지면 · 광고주 · 사이즈별 숫자 (송출 없는 프레임은 stats 에서 빠짐)
// [개발] 서버에서 기간을 넘겨 받게 바꿀 곳. 지금은 최근 30일 숫자를 그 기간 송출만큼 늘리고 줄인 예시
const getRows = async (rows, range) => {
  const scale = Object.fromEntries(Object.keys(DAILY).map((id) => {
    const now = frameStat(id, range);
    const base = frameStat(id, PRESETS[30]);
    return [id, STAT_KEYS.map((k) => (base[k] ? now[k] / base[k] : 0))];
  }));
  return rows.map((row) => ({
    ...row,
    stats: Object.fromEntries(Object.entries(row.stats)
      .map(([id, nums]) => [id, toStat(nums.map((n, i) => Math.round(n * scale[id][i])))])
      .filter(([, s]) => s.imp > 0)),
  }));
};

/* ---------- 글자 ---------- */
const n0 = (v) => Math.round(v).toLocaleString('ko-KR');
const fmt = {
  imp: n0,
  clk: n0,
  cost: (v) => `${n0(v)}원`,
  roas: (v) => (v == null ? '-' : `${n0(v)}%`),
  ctr: (v) => (v == null ? '-' : `${v.toFixed(2)}%`),
};
// 차이: 보이는 자리까지 반올림해서 0 이면 화살표 · 색 없음
const isZero = (v, key) => Math.abs(v) < (key === 'roas' ? 0.5 : 0.005);
const diffText = (v, key = 'ctr') => (v == null ? '-' : isZero(v, key) ? fmt[key](0) : `${v > 0 ? '▲' : '▼'} ${fmt[key](Math.abs(v))}`);
const diffCls = (v, key = 'ctr') => (v == null || isZero(v, key) ? '' : v > 0 ? ' is_up' : ' is_down');
const minus = (a, b) => (a == null || b == null ? null : a - b);

/* ---------- 표 조각 ---------- */
const USE_NAME = { web: '웹·모바일', app: '앱' };
const label = (f) => f.name + (f.use ? ` · ${USE_NAME[f.use]}` : '');
const strokeIcon = (size, width, path) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
const PATHS = {   // 두 곳 이상 쓰는 그림
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  bars: '<path d="M3 20h18"/><rect x="5" y="11" width="3" height="7"/><rect x="10.5" y="6" width="3" height="12"/><rect x="16" y="13" width="3" height="5"/>',
  up: '<path d="M3 17l6-6 4 4 8-8"/><path d="M14 7h7v7"/>',
};
const tipMark = (text) => `<i class="pc_q" data-tip="${text}" aria-label="${text}">?</i>`;
const stateTag = (f) => `<span class="pf_state${f.live ? ' is_live' : ''}"><i aria-hidden="true"></i>${f.live ? '송출 중' : '송출 중지'}</span>`;
const chevBtn = (open, name) => `<button type="button" class="pf_dim_toggle" aria-expanded="${open}" aria-label="${esc(name)}">${strokeIcon(12, 2.6, '<path d="M9 6l6 6-6 6"/>')}</button>`;
// 미리보기 버튼 (모달은 frame_preview.js). 상품 오토 · 비상품은 사이즈를 직접 넣을 수도 있음
const pvBtn = (f) => {
  const sizes = typeof f.files === 'object' ? Object.keys(f.files) : PAGE_DATA.sizes;
  return `<button type="button" class="pf_pv" data-preview-sizes="${sizes}" data-preview-frame="${f.id}"${['auto', 'nonprod'].includes(f.type) ? ' data-preview-custom' : ''} aria-label="${esc(label(f))} 미리보기" title="미리보기">${strokeIcon(14, 2, '<path d="M14 4h6v6"/><path d="M20 4l-8.5 8.5"/><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/>')}</button>`;
};

// 표본 적음: 송출이 적으면 CTR 이 크게 튈 수 있어 태그만 붙이고 순위 · 합계에는 똑같이 넣음
const MIN_IMP = 10000;
const isLow = (s) => s.imp > 0 && s.imp < MIN_IMP;
const lowCls = (s) => (isLow(s) ? ' is_low' : '');
const lowTag = (s) => (isLow(s) ? `<span class="pc_low">표본 적음${tipMark('기간 송출 1만 회 미만이라 CTR 이 크게 튈 수 있어요. 빼지 않고 똑같이 셈해요')}</span>` : '');

// CTR 순위: 같은 값은 같은 순위, 클릭이 없으면 0. 배지는 max 위까지 (1위 칸은 연노랑)
const ctrRank = (stats) => {
  const order = [...new Set(stats.map((s) => s.ctr).filter((v) => v > 0))].sort((a, b) => b - a);
  return (s) => order.indexOf(s.ctr) + 1;
};
const rankTag = (rank, max = 3) => (rank && rank <= max ? `<span class="pc_ctr_rank${rank <= 3 ? ` is_${rank}` : ''}">${rank}위</span>` : '');
const rankCls = (rank) => (rank === 1 ? ' is_best' : rank === 2 || rank === 3 ? ' is_top3' : '');

// 송출 수 · 클릭 수 · 세션 ROAS · CTR 네 칸 묶음. group(i) = 칸마다 더 붙일 [class, 속성]
const STAT_COLS = [['imp', '송출 수'], ['clk', '클릭 수'], ['roas', '세션 ROAS'], ['ctr', 'CTR']];
const statThs = (group, text = (key, name) => name) => STAT_COLS.map(([key, name], i) => {
  const [cls, attr] = group(i);
  return `<th scope="col" class="ta_r pf_pg_sub${cls}"${attr}>${text(key, name)}</th>`;
}).join('');
const statTds = (s, group, { rank = 0, low = true } = {}) => STAT_COLS.map(([key], i) => {
  const [cls, attr] = group(i);
  const ctr = key === 'ctr';
  return `<td class="num${cls}${ctr ? rankCls(rank) + (low ? lowCls(s) : '') : ''}"${attr}>${ctr ? (low ? lowTag(s) : '') + rankTag(rank) : ''}${fmt[key](s[key])}</td>`;
}).join('');
const sumGroup = (cls = '') => (i) => [` pf_trend_sum${i === 3 ? ' is_last is_sum' : ''}${cls}`, ` data-sc="${i}"`];   // 왼쪽에 고정되는 합산 묶음
const emptyRow = (cols, text = '송출이 없습니다.') => `<tr class="empty"><td colspan="${cols}">${text}</td></tr>`;

// 머리 정렬: 다시 누르면 반대로, 처음 누르면 글자 · 순위는 오름차순 · 숫자는 큰 순
const TEXT_KEYS = ['rank', 'name', 'size'];
const sortBtn = (sort, key, text) => `<button type="button" class="pf_sort" data-key="${key}" data-dir="${sort.key === key ? sort.dir : ''}">${text}</button>`;
const bindSort = (box, sort, redraw) => box.addEventListener('click', (ev) => {
  const key = ev.target.closest('.pf_sort')?.dataset.key;
  if (!key) return;
  const dir = TEXT_KEYS.includes(key) ? 'asc' : 'desc';
  Object.assign(sort, { key, dir: sort.key !== key ? dir : sort.dir === 'asc' ? 'desc' : 'asc' });
  redraw();
});
const sortRows = (rows, { key, dir }, get) => {
  if (!key) return rows;
  const sign = dir === 'asc' ? 1 : -1;
  const compare = (x, y) => (typeof x === 'string' ? x.localeCompare(y, 'ko', { numeric: true }) : (x ?? -Infinity) === (y ?? -Infinity) ? 0 : (x ?? -Infinity) - (y ?? -Infinity));
  return [...rows].sort((a, b) => compare(get(a, key), get(b, key)) * sign);
};

// 페이지: 처음 · 지금 앞뒤 2개 · 끝 (사이는 …)
const drawPager = (nav, page, last) => {
  const nums = Array.from({ length: last }, (_, i) => i + 1).filter((n) => n === 1 || n === last || Math.abs(n - page) <= 2);
  const move = (to, text, off) => `<button type="button" class="pg_btn pg_nav" data-page="${to}"${off ? ' disabled' : ''}>${text}</button>`;
  nav.hidden = last < 2;
  nav.innerHTML = move(page - 1, '‹ 이전', page === 1)
    + nums.map((n, i) => `${i && n - nums[i - 1] > 1 ? '<span class="pg_gap" aria-hidden="true">…</span>' : ''}<button type="button" class="pg_btn" data-page="${n}"${n === page ? ' aria-current="page"' : ''}>${n}</button>`).join('')
    + move(page + 1, '다음 ›', page === last);
};

// 밀 때 고정되는 칸 위치: 앞 칸 너비를 더해 --l1, --l2 …, 머리 줄 높이를 더해 --t1, --t2 (CSS 가 씀)
// 글꼴이 늦게 떠도 맞게 칸 너비를 지켜보다가 다시 잼
const stickWatch = new WeakMap();
const stick = (table) => {
  const rows = [table.tHead.rows[1], table.tBodies[0].rows[0]];
  const cells = [...(rows[0].cells.length > rows[1].cells.length ? rows[0] : rows[1]).cells].slice(0, 5);
  const { style } = table.parentElement;
  const measure = () => {
    let left = 0;
    cells.forEach((c, i) => { left += c.getBoundingClientRect().width; style.setProperty(`--l${i + 1}`, `${left}px`); });
    let top = 0;
    [...table.tHead.rows].forEach((r, i) => { top += r.getBoundingClientRect().height; style.setProperty(`--t${i + 1}`, `${top}px`); });
  };
  measure();
  stickWatch.get(table)?.disconnect();
  const watch = new ResizeObserver(measure);
  for (const el of [table.tHead, ...cells]) watch.observe(el);
  stickWatch.set(table, watch);
};

/* ---------- 프레임 고르기 칩: 고른 프레임 id → 색. 뺐다 넣어도 겹치지 않는 색 ---------- */
const COLORS = ['#4F93F2', '#A994F2', '#3DBE9C', '#EC86B2', '#F2A93B', '#6B7A99', '#5BB8E8', '#F08A8A', '#8CC665', '#9C7BE0', '#E3B94A', '#4DB6AC', '#F39BC4', '#7F8FD6', '#FFA866', '#6FA8DC', '#B07CC6', '#A8927F', '#93A9B8', '#C9C35A'];
const nextColor = (picked) => {
  const used = [...picked.values()];
  return COLORS.find((c) => !used.includes(c)) ?? `hsl(${Math.round(picked.size * 137.5) % 360} 62% 68%)`;
};
const firstPicks = (frames, count) => new Map(frames.filter((f) => f.live).slice(0, count).map((f, i) => [f.id, COLORS[i]]));
const lastSentDay = (f) => md(DAILY[f.id].findLastIndex((s) => s.imp > 0));
const drawChips = (box, frames, picked) => {
  box.innerHTML = `<div class="pf_trend_group">${frames.map((f) => {
    const color = picked.get(f.id);
    return `<span class="pf_trend_chip${color ? ' is_on' : ''}"${color ? ` style="--c:${color}"` : ''}><button type="button" data-pick="${f.id}" aria-pressed="${!!color}"><i aria-hidden="true"></i>${esc(f.name)}${f.live ? '' : `<em class="pf_trend_off">${lastSentDay(f)}까지</em>`}</button>${pvBtn(f)}</span>`;
  }).join('') || '<span class="pf_trend_none">기간 안에 송출된 프레임이 없어요</span>'}</div>`;
};
const bindChips = (box, getPicked, redraw) => box.addEventListener('click', (ev) => {
  const id = ev.target.closest('[data-pick]')?.dataset.pick;
  if (!id) return;
  const picked = getPicked();
  if (!picked.delete(id)) picked.set(id, nextColor(picked));
  redraw();
});

/* ---------- '송출 프레임 n개' 에 마우스 · 포커스 → 프레임 이름 카드 ---------- */
const bindFrameTip = (box, html) => {
  const tip = document.createElement('div');
  tip.className = 'pf_day_tip';
  tip.hidden = true;
  document.body.append(tip);
  const show = (ev) => {
    const btn = ev.target.closest('.pf_trend_on');
    tip.hidden = !btn;
    if (!btn) return;
    tip.innerHTML = html(btn.dataset);
    const r = btn.getBoundingClientRect();
    const t = tip.getBoundingClientRect();
    tip.style.left = `${Math.min(r.right + 8, innerWidth - t.width - 12)}px`;
    tip.style.top = `${Math.max(12, Math.min(r.top - 8, innerHeight - t.height - 12))}px`;
  };
  const hide = () => { tip.hidden = true; };
  box.addEventListener('mouseover', show);
  box.addEventListener('focusin', show);
  box.addEventListener('mouseleave', hide);
  box.addEventListener('focusout', hide);
  addEventListener('scroll', hide, true);
};

/* ---------- 검색창 + 고르기 목록 (위아래 키 · Enter · Esc · ×) ----------
   items() 목록, html(항목) → { cls, on, off, body }, typed() 글자를 칠 때, pick(항목 | null) 고를 때 · 지울 때, first 처음 짚는 줄 (-1 = 없음) */
const searchMenu = (name, { items, html, typed = () => {}, pick, first = 0 }) => {
  const box = $(`[data-search="${name}"]`);
  const input = $('input', box);
  const menu = $('ul', box);
  const clear = $('.search_clear', box);
  let open = false;
  let idx = first;
  const render = () => {
    menu.hidden = !open;
    input.setAttribute('aria-expanded', String(open));
    clear.hidden = !input.value;
    if (!open) return;
    const list = items();
    idx = Math.min(idx, list.length - 1);
    menu.innerHTML = list.map((x, i) => {
      const { cls = '', on = false, off = false, body } = html(x);
      return `<li role="option" aria-selected="${on}"${off ? ' aria-disabled="true"' : ''} data-i="${i}" class="${cls}${on ? ' is_picked' : ''}${off ? ' is_off' : ''}${i === idx ? ' is_active' : ''}">${body}</li>`;
    }).join('') || '<li class="pc_adv_empty">검색 결과가 없습니다.</li>';
    $('.is_active', menu)?.scrollIntoView({ block: 'nearest' });
  };
  const show = (on) => { open = on; idx = first; render(); };
  const choose = (x) => {
    if (x && html(x).off) return;
    if (x) pick(x);
    show(false);
  };
  input.addEventListener('focus', () => show(true));
  input.addEventListener('click', () => { if (!open) show(true); });
  input.addEventListener('input', () => { typed(); show(true); });
  input.addEventListener('blur', () => show(false));
  input.addEventListener('keydown', (ev) => {
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
      ev.preventDefault();
      open = true;
      idx = ev.key === 'ArrowDown' ? idx + 1 : Math.max(idx - 1, 0);
      render();
    } else if (ev.key === 'Enter') {
      ev.preventDefault();
      choose(open && items()[idx]);
    } else if (ev.key === 'Escape') {   // 브라우저가 글자까지 지우지 않게
      ev.preventDefault();
      show(false);
    }
  });
  for (const el of [menu, clear]) el.addEventListener('mousedown', (ev) => ev.preventDefault());   // 눌러도 검색창 포커스 유지
  menu.addEventListener('click', (ev) => { const li = ev.target.closest('[data-i]'); if (li) choose(items()[li.dataset.i]); });
  clear.addEventListener('click', () => { input.value = ''; pick(null); input.focus(); show(true); });
  return { input, close: () => show(false) };
};

/* ---------- 꺾은선 그래프 (Chart.js) ----------
   lines: [{ label, data, color, … Chart.js 선 설정 }], key: 지표, footer(칸 번호) 말풍선 아랫줄 */
const isCount = (key) => key === 'imp' || key === 'clk';
const lineChart = (canvas, { days, lines, key, footer = () => '' }) => {
  Chart.getChart(canvas)?.destroy();
  const ticks = { color: '#8A929E', font: { size: 11 } };
  return new Chart(canvas, {
    type: 'line',
    data: {
      labels: days.map(md),
      datasets: lines.map(({ color, ...line }) => ({
        borderColor: color, backgroundColor: color, borderWidth: 2, tension: 0.3, spanGaps: true,
        pointRadius: days.length === 1 ? 3 : 0, pointHoverRadius: 4, pointBackgroundColor: color, pointBorderColor: '#FFFFFF', pointBorderWidth: 2,
        ...line,
      })),
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 400 },
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          itemSort: (a, b) => b.raw - a.raw,
          callbacks: {
            label: (c) => ` ${c.dataset.label}  ${fmt[key](c.raw)}${isCount(key) ? '회' : ''}`,
            labelColor: (c) => ({ borderColor: c.dataset.borderColor, backgroundColor: c.dataset.borderColor }),
            footer: ([item]) => (item ? footer(item.dataIndex) : ''),
          },
        },
      },
      scales: {
        x: { grid: { display: false }, border: { color: '#E6EBF2' }, ticks: { ...ticks, maxRotation: 0, maxTicksLimit: 15 } },
        y: { beginAtZero: isCount(key), grid: { color: '#EEF2F8' }, border: { display: false }, ticks: { ...ticks, callback: (v) => fmt[key](v) } },
      },
    },
    plugins: [{
      id: 'hoverLine',   // 마우스를 올린 날짜에 세로 선
      afterDatasetsDraw({ ctx, chartArea, tooltip }) {
        const point = tooltip.getActiveElements()[0];
        if (!point) return;
        ctx.save();
        ctx.strokeStyle = '#BCD6FA';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(point.element.x, chartArea.top);
        ctx.lineTo(point.element.x, chartArea.bottom);
        ctx.stroke();
        ctx.restore();
      },
    }],
  });
};
