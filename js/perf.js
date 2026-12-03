/* =========================================================
   성과 분석 · 프레임 성과 (g_perf.html · k_perf.html)
   - 매체별 페이지 (body data-media="g" | "k") — 구글 · 카카오는 섞지 않음
   - 기간: 당일 · 전일 · 최근 7/14/30일 탭 + 달력으로 직접 고르기 (flatpickr)
   - 요약 카드 · 프레임별 표 · 한눈에 보기 그래프(Chart.js)
   - common.js 다음에 불러옵니다
   - [개발] 지금은 화면 확인용 예시 숫자. 서버에서 시간별 { 송출 수, 클릭 수, 광고비, 세션 매출 } 을 받아 hourly() 자리에 넣으면 됩니다
   ========================================================= */
{
  const PICK_DAYS = 60;       // 달력으로 고를 수 있는 기간 (오늘부터 60일 전까지)
  const TYPE_NAME = { fixed: '상품 고정', auto: '상품 오토', np: '비상품' };
  // 나눠 보기: 상품 고정 · 상품 오토(웹·모바일) · 상품 오토(앱) · 비상품
  const CATS = [['fixed', '상품 고정'], ['auto-web', '상품 오토 · 웹·모바일'], ['auto-app', '상품 오토 · 앱'], ['np', '비상품']];
  const catOf = (f) => (f.type === 'auto' ? (f.sub === '앱' ? 'auto-app' : 'auto-web') : f.type);
  const MEDIA = document.body.dataset.media;

  /* ---------- 프레임 목록 (목록 페이지와 같은 프레임) ---------- */
  const FRAMES = [
    { id: 'gf-magazine', media: 'g', type: 'fixed', name: '매거진', code: 'GF0007', state: 'live' },
    { id: 'gf-magazineNo', media: 'g', type: 'fixed', name: '매거진 (가격 숨김)', code: 'GF0006', state: 'live' },
    { id: 'gf-bb', media: 'g', type: 'fixed', name: '비비 (블프 블라인드)', code: 'GF0005', state: 'live' },
    { id: 'ga-web-red', media: 'g', type: 'auto', sub: '웹·모바일', name: '레드오토', code: 'GAW0050000', state: 'live' },
    { id: 'ga-web-mag', media: 'g', type: 'auto', sub: '웹·모바일', name: '매거진오토', code: 'GAW0040000', state: 'live' },
    { id: 'ga-web-magno', media: 'g', type: 'auto', sub: '웹·모바일', name: '매거진오토 (가격 숨김)', code: 'GAW0030000', state: 'paused' },
    { id: 'ga-app-red', media: 'g', type: 'auto', sub: '앱', name: '레드오토', code: 'GAA0050000', state: 'live' },
    { id: 'ga-app-mag', media: 'g', type: 'auto', sub: '앱', name: '매거진오토', code: 'GAA0040000', state: 'live' },
    { id: 'ga-app-magno', media: 'g', type: 'auto', sub: '앱', name: '매거진오토 (가격 숨김)', code: 'GAA0030000', state: 'live' },
    { id: 'gn-blackgold', media: 'g', type: 'np', name: '블랙골드', code: 'GN00040000', state: 'live' },
    { id: 'kf-magazine', media: 'k', type: 'fixed', name: '매거진', code: 'KF0011', state: 'live' },
    { id: 'kf-tetris', media: 'k', type: 'fixed', name: '테트리스', code: 'KF0010', state: 'live' },
    { id: 'kf-accordion', media: 'k', type: 'fixed', name: '아코디언', code: 'KF0009', state: 'live' },
    { id: 'kf-verygoodtour', media: 'k', type: 'fixed', name: '베리굿투어', code: 'KF0008', state: 'paused' },
    { id: 'kn-blackgold', media: 'k', type: 'np', name: '블랙골드', code: 'KN00040000', state: 'live' },
  ].filter((f) => f.media === MEDIA);
  const label = (f) => `${f.name}${f.sub ? ` · ${f.sub}` : ''}`;   // 이름 (오토는 웹·모바일 / 앱 구분)

  /* ---------- 날짜 (마지막 칸 = 오늘) ---------- */
  const HISTORY = PICK_DAYS * 2 + 1;   // 고를 수 있는 기간 + 비교용 이전 기간
  const now = new Date();
  const today = new Date(now); today.setHours(0, 0, 0, 0);
  const DATES = Array.from({ length: HISTORY }, (_, i) => { const d = new Date(today); d.setDate(today.getDate() - (HISTORY - 1 - i)); return d; });
  const T = HISTORY - 1;   // 오늘
  const Y = T - 1;         // 어제
  const NOW_H = now.getHours();
  const NOW_FRAC = now.getMinutes() / 60;   // 지금 시간은 지난 분만큼만
  // 이번 달 1일 (DATES 칸 번호)
  const MONTH_START = (() => { const d = new Date(today); d.setDate(1); return Math.round((d - DATES[0]) / 86400000); })();
  const dayIndex = (d) => Math.round((new Date(d).setHours(0, 0, 0, 0) - DATES[0]) / 86400000);

  /* ---------- 예시 숫자 (프레임마다 늘 같은 값이 나오게 씨앗 고정) ---------- */
  const seeded = (str) => {
    let h = 1779033703 ^ str.length;
    for (let i = 0; i < str.length; i += 1) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
    return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  };
  const ZERO = { imp: 0, clk: 0, cost: 0, fee: 0, rev: 0 };   // fee 매체피
  const FULL = {};   // id → 하루 전체 숫자 (DATES 순서)
  for (const f of FRAMES) {
    const r = seeded(f.id);
    const baseImp = { fixed: 300000, auto: 600000, np: 150000 }[f.type] * (f.media === 'k' ? 2.5 : 1) * (0.6 + r() * 0.9);   // 하루 송출 7자리 (Kakao 는 프레임이 적어 더 크게)
    // 실제 데이터 수준 (SSP 플랫폼 요약 기준): CTR 0.1 ~ 0.45%, 1,000회당 소진 250 ~ 550원, 매체피 = 소진의 45 ~ 75% (수익률 25 ~ 55%), 세션 ROAS 300 ~ 1,100%
    const baseCtr = 0.0012 + r() * 0.003;
    const baseRoas = 3 + r() * 8;
    const cpm = 250 + r() * 300;
    const feeRate = 0.45 + r() * 0.3;
    const trend = (r() - 0.45) * 0.006;
    FULL[f.id] = DATES.map((d, i) => {
      if (f.state === 'paused' && i >= T - 6) return ZERO;   // 송출 중지: 최근 7일 송출 없음
      const week = [0.82, 1.04, 1.06, 1.05, 1.03, 1.0, 0.86][d.getDay()];
      const imp = Math.round(baseImp * week * (1 + trend * (i - T / 2)) * (0.88 + r() * 0.24));
      const clk = Math.round(imp * baseCtr * (0.8 + r() * 0.4));
      const cost = Math.round((imp / 1000) * cpm);
      const fee = Math.round(cost * feeRate * (0.95 + r() * 0.1));
      const rev = Math.round(cost * baseRoas * (0.75 + r() * 0.5));
      return { imp, clk, cost, fee, rev };
    });
  }
  // 하루를 24시간으로 나누기 (새벽 적고 저녁 많음). 오늘은 지금 시간까지만, 뒤는 null
  const HOUR_W = [0.5, 0.35, 0.25, 0.2, 0.2, 0.3, 0.6, 1.0, 1.4, 1.5, 1.5, 1.5, 1.7, 1.6, 1.4, 1.4, 1.4, 1.5, 1.6, 1.8, 2.0, 2.1, 1.8, 1.1];
  const W_SUM = HOUR_W.reduce((a, b) => a + b, 0);
  const hourCache = new Map();
  const hourly = (id, i) => {
    const key = `${id}:${i}`;
    if (hourCache.has(key)) return hourCache.get(key);
    const r = seeded(key);
    const day = FULL[id][i];
    const rows = HOUR_W.map((w, h) => {
      if (i === T && h > NOW_H) return null;
      const part = (w / W_SUM) * (0.85 + r() * 0.3) * (i === T && h === NOW_H ? NOW_FRAC : 1);
      const ctrWobble = 0.8 + r() * 0.4 + (h >= 19 && h <= 22 ? 0.15 : 0);   // 저녁에 클릭이 조금 더
      return {
        imp: Math.round(day.imp * part),
        clk: Math.round(day.clk * part * ctrWobble),
        cost: Math.round(day.cost * part),
        fee: Math.round(day.fee * part),
        rev: Math.round(day.rev * part * (0.9 + r() * 0.2)),
      };
    });
    hourCache.set(key, rows);
    return rows;
  };

  /* ---------- 계산 · 글자 ---------- */
  const add = (a, x) => (x ? { imp: a.imp + x.imp, clk: a.clk + x.clk, cost: a.cost + x.cost, fee: a.fee + x.fee, rev: a.rev + x.rev } : a);
  const sum = (rows) => rows.reduce(add, { ...ZERO });
  const rate = (t) => ({ ...t, ctr: t.imp ? (t.clk / t.imp) * 100 : null, roas: t.cost ? (t.rev / t.cost) * 100 : null, roi: t.cost ? ((t.cost - t.fee) / t.cost) * 100 : null });   // roi 수익률 = (소진 − 매체피) ÷ 소진 (광고주별_요약_SSP플랫폼 엑셀과 같은 식)
  const dayTotal = (id, i, upToHour = 23) => sum(hourly(id, i).slice(0, upToHour + 1));   // 하루 합 = 시간별 합 (일별 · 시간별 숫자가 맞게)
  const n0 = (v) => Math.round(v).toLocaleString('ko-KR');
  const fmt = { imp: n0, clk: n0, ctr: (v) => (v == null ? '-' : `${v.toFixed(2)}%`), roas: (v) => (v == null ? '-' : `${n0(v)}%`), roi: (v) => (v == null ? '-' : `${n0(v)}%`), delta: (v) => (v == null ? '-' : `<span class="pf-delta${v > 0 ? ' is-up' : v < 0 ? ' is-down' : ''}">${v > 0 ? '▲' : v < 0 ? '▼' : ''} ${Math.abs(v).toFixed(1)}%</span>`) };
  const md = (d) => `${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- 상태 ---------- */
  // 페이지 종류 (body data-view): summary 한눈에 보기(거르기 · 요약 숫자 · 일별 달력) · frame 프레임별 성과(유형별 비교 · 시간대 · 표) · size 사이즈별 성과 · place 지면별 성과 · adv 광고주별 성과
  const VIEW = document.body.dataset.view;
  // 처음 기간: 한눈에 보기는 이번 달(1일 ~ 오늘), 나머지는 최근 7일
  const state = { start: VIEW === 'summary' ? MONTH_START : Y - 6, end: VIEW === 'summary' ? T : Y, type: VIEW === 'size' ? 'fixed' : 'all', q: '', sort: { key: 'range:imp', dir: 'desc' } };
  const len = () => state.end - state.start + 1;
  const visible = () => {
    const q = norm(state.q);
    return FRAMES.filter((f) => (state.type === 'all' || catOf(f) === state.type)
      && (!q || norm(`${f.name} ${f.code} ${f.sub ?? ''}`).includes(q)));
  };

  /* ---------- 요약 카드 ---------- */
  const kpiBox = $('[data-kpis]');
  // 고른 기간 합계 (소진 금액은 맨 오른쪽)
  const renderKpis = (list) => {
    const days = Array.from({ length: len() }, (_, n) => state.start + n);
    const cur = rate(sum(list.flatMap((f) => days.map((i) => dayTotal(f.id, i)))));
    // 금액 한글: 12345678 → 1,234만 5,678원 (억 · 만 단위)
    const korWon = (v) => {
      const w = Math.round(v);
      if (!w) return '0원';
      const parts = [[Math.floor(w / 1e8), '억'], [Math.floor((w % 1e8) / 1e4), '만'], [w % 1e4, '']].filter(([n]) => n);
      return `${parts.map(([n, u]) => n.toLocaleString('ko-KR') + u).join(' ')}원`;
    };
    const card = (name, value, unit, sub = '') => `<div class="pf-kpi"><div class="pf-kpi-label">${name}${sub ? `<span class="pf-kpi-sub">${sub}</span>` : ''}</div><div class="pf-kpi-num">${value}<small>${unit}</small></div></div>`;
    kpiBox.innerHTML = card('총 송출 수', n0(cur.imp), '회')
      + card('클릭 수', n0(cur.clk), '회')
      + card('CTR', cur.ctr == null ? '-' : cur.ctr.toFixed(2), '%')
      + card('세션 ROAS', cur.roas == null ? '-' : n0(cur.roas), '%')
      + card('수익률', cur.roi == null ? '-' : n0(cur.roi), '%')
      + card('소진 금액', n0(cur.cost), '원', korWon(cur.cost));
  };

  /* ---------- 프레임별 표: 기간을 나눠 한 줄에 ----------
     당일 · 전일 · 최근 7일 · 최근 30일 · 지정 구간(위 기간 탭 · 달력) 마다 송출 수 · CTR
     같은 유형 안에서 기간마다 CTR 1위 굵게. 칸 머리를 누르면 그 기간 · 지표로 정렬 */
  const rowsBox = $('[data-rows]');
  const totalBox = $('[data-total]');
  const headBox = $('[data-head]');
  const PERIODS = () => [
    ['today', '당일', T, T, `${NOW_H}시까지`],
    ['yday', '전일', Y, Y, md(DATES[Y])],
    ['d7', '최근 7일', Y - 6, Y, `${md(DATES[Y - 6])}~${md(DATES[Y])}`],
    ['d30', '최근 30일', Y - 29, Y, `${md(DATES[Y - 29])}~${md(DATES[Y])}`],
    ['range', '지정 구간', state.start, state.end, state.start === state.end ? md(DATES[state.start]) : `${md(DATES[state.start])}~${md(DATES[state.end])}`],
  ];
  // 프레임 미리보기 눈 아이콘 (누르면 common.js 미리보기 모달) — 상품 오토 · 비상품은 사이즈 직접 넣기도
  const pvBtn = (f) => `<button type="button" class="pf-pv" data-preview-sizes="${SIZES.join(',')}"${f.type === 'fixed' ? '' : ' data-preview-custom'} aria-label="${esc(label(f))} 미리보기" title="미리보기"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg></button>`;
  const statOf = (id, a, b) => rate(sum(Array.from({ length: b - a + 1 }, (_, n) => dayTotal(id, a + n))));
  const renderTable = (list) => {
    const ps = PERIODS();
    // 머리 두 줄: 기간 · (송출 수 | CTR)
    const sortBtn = (key, text) => `<button type="button" class="pf-sort" data-sort="${key}" data-dir="${state.sort.key === key ? state.sort.dir : ''}">${text}</button>`;
    headBox.innerHTML = `<tr><th scope="col" rowspan="2">${sortBtn('name', '프레임')}</th><th scope="col" rowspan="2" class="pf-state-col">상태</th>${ps.map(([k, name, , , sub]) => `<th scope="colgroup" colspan="2" class="pf-pg${k === 'range' ? ' is-range' : ''}">${name}<small>${sub}</small></th>`).join('')}</tr>
      <tr>${ps.map(([k]) => `<th scope="col" class="ta-r pf-pg-sub${k === 'range' ? ' is-range' : ''}">${sortBtn(`${k}:imp`, '송출 수')}</th><th scope="col" class="ta-r pf-pg-sub${k === 'range' ? ' is-range' : ''}">${sortBtn(`${k}:ctr`, 'CTR')}</th>`).join('')}</tr>`;
    const rows = list.map((f) => ({ f, s: Object.fromEntries(ps.map(([k, , a, b]) => [k, statOf(f.id, a, b)])) }));
    const { key, dir } = state.sort;
    rows.sort((a, b) => {
      let c;
      if (key === 'name') c = label(a.f).localeCompare(label(b.f), 'ko');
      else { const [p, m] = key.split(':'); c = (a.s[p]?.[m] ?? -1) - (b.s[p]?.[m] ?? -1); }
      return dir === 'asc' ? c : -c;
    });
    const cells = (s, best, bold) => ps.map(([k]) => {
      const x = s[k];
      const top = best && x.ctr != null && x.ctr === best[k];
      return `<td class="num pf-p-imp${k === 'range' ? ' is-range' : ''}">${fmt.imp(x.imp)}</td><td class="num${k === 'range' ? ' is-range' : ''}${top ? ' is-best' : ''}${bold ? ' is-sum' : ''}">${fmt.ctr(x.ctr)}</td>`;
    }).join('');
    const rowHtml = (r, best) => `<tr>
        <td><div class="pf-name"><b>${esc(r.f.name)}</b>${state.type === 'all' ? '' : `<span class="pf-type">${TYPE_NAME[r.f.type]}${r.f.sub ? ` · ${r.f.sub}` : ''}</span>`}${pvBtn(r.f)}</div></td>
        <td class="pf-state-col"><span class="pf-state ${r.f.state === 'live' ? 'is-live' : ''}"><i aria-hidden="true"></i>${r.f.state === 'live' ? '송출 중' : '송출 중지'}</span></td>
        ${cells(r.s, best)}
      </tr>`;
    const sumOf = (rs) => Object.fromEntries(ps.map(([k]) => [k, rate(sum(rs.map((r) => r.s[k])))]));
    const bestOf = (rs) => (rs.length > 1 ? Object.fromEntries(ps.map(([k]) => [k, Math.max(...rs.map((r) => r.s[k].ctr ?? -1))])) : null);
    let html = '';
    const groups = state.type === 'all' ? CATS.map(([k, name]) => [name, rows.filter((r) => catOf(r.f) === k)]).filter(([, g]) => g.length) : [[null, rows]];
    for (const [name, g] of groups) {
      const best = bestOf(g);
      if (name) html += `<tr class="pf-group"><td>${name} <small>${g.length}개</small></td><td></td>${cells(sumOf(g), null, true)}</tr>`;
      html += g.map((r) => rowHtml(r, best)).join('');
    }
    rowsBox.innerHTML = html || `<tr class="empty"><td colspan="${2 + ps.length * 2}">조건에 맞는 프레임이 없습니다.</td></tr>`;
    totalBox.innerHTML = rows.length ? `<tr><td>합계 (${rows.length}개)</td><td></td>${cells(sumOf(rows), null, true)}</tr>` : '';
  };
  // 정렬: 머리가 다시 그려지므로 머리 전체에 한 번만
  headBox?.addEventListener('click', (ev) => {
    const b = ev.target.closest('.pf-sort');
    if (!b) return;
    const key = b.dataset.sort;
    state.sort = { key, dir: state.sort.key === key && state.sort.dir === 'desc' ? 'asc' : (key === 'name' ? 'asc' : 'desc') };
    render();
  });

  /* ---------- 기간 표시 ---------- */
  const presetOf = () => {
    if (state.start === T && state.end === T) return 'today';
    if (state.start === Y && state.end === Y) return 'yesterday';
    if (state.start === MONTH_START && state.end === T) return 'month';
    if (state.end === Y && [7, 14, 30].includes(len())) return String(len());
    return null;   // 달력으로 직접 고른 기간
  };
  const syncControls = () => {
    const pre = presetOf();
    for (const b of $$('[data-f="days"] button')) b.setAttribute('aria-pressed', String(b.dataset.v === pre));
    picker?.setDate([DATES[state.start], DATES[state.end]], false);
    if (!picker && dateInput) dateInput.value = `${md(DATES[state.start])} ~ ${md(DATES[state.end])}`;
  };


  /* ---------- 상품 고정 사이즈별 성과 (사이즈별 성과 페이지) ----------
     [개발] 사이즈별 숫자도 지금은 예시: 프레임 숫자를 사이즈마다 나눔 (사이즈마다 비중 · CTR 차이 고정)
     1) 사이즈 순위: 상품 고정 프레임을 모두 더해 사이즈별 CTR · 송출 수, 그 사이즈 CTR 1위 프레임
     2) 사이즈 × 프레임 표: 사이즈마다 어느 프레임이 CTR 이 높은지 (줄마다 1위 굵게) */
  const SIZES = MEDIA === 'g'
    ? ['300x250', '336x280', '250x250', '200x200', '160x600', '120x600', '300x600', '728x90', '970x250', '468x60', '234x60', '320x50', '320x100', '300x100']
    : ['300x250', '250x250', '728x90'];
  const splitCache = new Map();
  const splitOf = (id) => {   // 사이즈마다 { 송출 비중, CTR 배수 } — 합이 프레임 숫자와 같게 맞춤
    if (splitCache.has(id)) return splitCache.get(id);
    const r = seeded(`${id}:size`);
    const raw = SIZES.map((s) => ({ s, share: 0.3 + r() * (s === '300x250' || s === '728x90' ? 2 : 1), ctrMul: 0.6 + r() * 0.9 }));
    const shareSum = raw.reduce((a, x) => a + x.share, 0);
    const clkSum = raw.reduce((a, x) => a + (x.share / shareSum) * x.ctrMul, 0);
    const out = Object.fromEntries(raw.map((x) => [x.s, { imp: x.share / shareSum, clk: ((x.share / shareSum) * x.ctrMul) / clkSum }]));
    splitCache.set(id, out);
    return out;
  };
  const sizeStat = (id, size, a, b) => {
    const t = sum(Array.from({ length: b - a + 1 }, (_, n) => dayTotal(id, a + n)));
    const k = splitOf(id)[size];
    return rate({ imp: Math.round(t.imp * k.imp), clk: Math.round(t.clk * k.clk), cost: Math.round(t.cost * k.imp), fee: Math.round(t.fee * k.imp), rev: Math.round(t.rev * k.imp) });
  };
  const sizeRankBox = $('[data-size-rank]');
  const sizeGrid = $('[data-size-grid]');
  const SC_COLORS = ['#4F93F2', '#A994F2', '#3DBE9C', '#EC86B2', '#F2A93B', '#6B7A99'];   // 일별 추이와 같은 색
  const sizeCmp = { picked: null, paused: false };
  // 머리 정렬 (위아래): rank 사이즈 순위 표 (기본 순위 = CTR 높은 순) · grid 사이즈 × 프레임 표 (기본 사이즈 목록 순)
  const sizeSort = { rank: { key: 'rank', dir: 'asc' }, grid: { key: null, dir: 'asc' }, drank: { key: 'rank', dir: 'asc' }, dgrid: { key: null, dir: 'asc' } };   // drank · dgrid 지면별 · 광고주별 페이지
  const TEXT_KEYS = ['rank', 'size', 'frame', 'name'];   // 처음 누르면 오름차순 (나머지 숫자는 큰 순부터)
  const sBtn = (g, key, text) => `<button type="button" class="pf-sort" data-ssort="${g}" data-key="${key}" data-dir="${sizeSort[g].key === key ? sizeSort[g].dir : ''}">${text}</button>`;
  const sortBy = (rows, { key, dir }, get) => {
    if (!key) return rows;
    return [...rows].sort((a, b) => {
      const x = get(a, key);
      const y = get(b, key);
      const c = typeof x === 'string' ? x.localeCompare(y, 'ko', { numeric: true }) : (x ?? -1) - (y ?? -1);
      return dir === 'asc' ? c : -c;
    });
  };
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-ssort]');
    if (!b) return;
    const g = sizeSort[b.dataset.ssort];
    const key = b.dataset.key;
    g.dir = g.key === key ? (g.dir === 'asc' ? 'desc' : 'asc') : (TEXT_KEYS.includes(key) ? 'asc' : 'desc');
    g.key = key;
    render();
  });
  // 사이즈 × 프레임: 고른 프레임 (id → 색) · 송출 없는 프레임도 보기
  $('[data-sc-pick]')?.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-sc-frame]');
    if (!b) return;
    const pk = sizeCmp.picked;
    const id = b.dataset.scFrame;
    if (pk.has(id)) pk.delete(id);
    else {
      if (pk.size >= SC_COLORS.length) { b.title = `최대 ${SC_COLORS.length}개까지 비교할 수 있어요`; return; }
      const used = new Set(pk.values());
      pk.set(id, SC_COLORS.find((c) => !used.has(c)));
    }
    render();
  });
  $('[data-sc-pick]')?.addEventListener('change', (ev) => {
    if (ev.target.matches('[data-sc-paused]')) { sizeCmp.paused = ev.target.checked; render(); }
  });
  const renderSizes = (list) => {
    const fixed = list.filter((f) => f.type === 'fixed');
    const nameOf = (f) => label(f);
    const per = SIZES.map((s) => {
      const byFrame = fixed.map((f) => ({ f, ...sizeStat(f.id, s, state.start, state.end) }));
      return { s, all: rate(sum(byFrame)), byFrame };
    });
    // 1) 사이즈 × 프레임 CTR 순위: 상품 고정 프레임 · 사이즈 조합 하나하나 CTR 높은 순 (사이즈 합계는 아래 비교 표 전체 칸)
    const base = per.flatMap((p) => p.byFrame.filter((x) => x.imp > 0 && x.ctr != null).map((x) => ({ s: p.s, ...x })))
      .sort((x, y) => y.ctr - x.ctr).map((x, i) => ({ ...x, rank: i + 1 }));
    const max = Math.max(...base.map((r) => r.ctr), 0.0001);
    $('[data-size-rank-cols]').innerHTML = '<col class="c-rank"><col class="c-size"><col><col class="c-num"><col class="c-num"><col class="c-ctr">';
    $('[data-size-rank-head]').innerHTML = `<tr><th scope="col" class="ta-c">${sBtn('rank', 'rank', '순위')}</th><th scope="col">${sBtn('rank', 'size', '사이즈')}</th><th scope="col">${sBtn('rank', 'frame', '프레임')}</th><th scope="col" class="ta-r">${sBtn('rank', 'imp', '송출 수')}</th><th scope="col" class="ta-r">${sBtn('rank', 'clk', '클릭 수')}</th><th scope="col" class="ta-r">${sBtn('rank', 'ctr', 'CTR')}</th></tr>`;
    const rows = sortBy(base, sizeSort.rank, (r, k) => (k === 'size' ? r.s : k === 'frame' ? (r.f ? nameOf(r.f) : '') : r[k]));
    sizeRankBox.innerHTML = rows.map((r) => `<tr>
        <td class="ta-c">${r.rank}</td>
        <td><span class="pf-size">${r.s}</span></td>
        <td>${r.f ? `<div class="pf-name"><span>${esc(nameOf(r.f))}</span>${pvBtn(r.f)}${r.f.state === 'live' ? '' : '<small>송출 중지</small>'}</div>` : '-'}</td>
        <td class="num">${fmt.imp(r.imp)}</td>
        <td class="num">${fmt.clk(r.clk)}</td>
        <td class="num"><div class="pf-ctr"><span class="pf-ctr-bar" aria-hidden="true"><i style="width:${(r.ctr / max) * 100}%"></i></span><em>${fmt.ctr(r.ctr)}</em></div></td>
      </tr>`).join('') || '<tr class="empty"><td colspan="6">송출이 없습니다.</td></tr>';
    // 2) 사이즈 × 프레임 (일별 추이 표처럼): 프레임 칩에서 골라(최대 6개) 비교. 기본은 기간 안 송출된 프레임만 칩으로
    const pk = sizeCmp.picked ??= new Map(fixed.filter((f) => f.state === 'live').slice(0, SC_COLORS.length).map((f, i) => [f.id, SC_COLORS[i]]));
    const sent = (f) => per.some((p) => p.byFrame.some((x) => x.f === f && x.imp > 0));
    const hiddenN = fixed.filter((f) => !sent(f)).length;
    $('[data-sc-pick]').innerHTML = `<div class="pf-trend-group">${fixed.filter((f) => sizeCmp.paused || sent(f) || pk.has(f.id)).map((f) => {
      const c = pk.get(f.id);
      return `<span class="pf-trend-chip${c ? ' is-on' : ''}"${c ? ` style="--c:${c}"` : ''}><button type="button" data-sc-frame="${f.id}" aria-pressed="${!!c}"><i aria-hidden="true"></i>${esc(nameOf(f))}${f.state === 'live' ? '' : '<em class="pf-trend-off">송출 중지</em>'}</button>${pvBtn(f)}</span>`;
    }).join('') || '<span class="pf-trend-none">기간 안에 송출된 프레임이 없어요</span>'}</div>${hiddenN ? `<label class="pf-trend-toggle"><input type="checkbox" data-sc-paused${sizeCmp.paused ? ' checked' : ''}><span aria-hidden="true"></span>송출 없는 프레임도 보기<small>${hiddenN}</small></label>` : ''}`;
    const frames = fixed.filter((f) => pk.has(f.id));
    // 고른 프레임을 빼서 그 칸으로 정렬할 수 없으면 기본 순서로
    if (sizeSort.grid.key && !/^(size|on|all:)/.test(sizeSort.grid.key) && !pk.has(sizeSort.grid.key.split(':')[0])) sizeSort.grid = { key: null, dir: 'asc' };
    const sub = (id) => { const c = `ta-r pf-pg-sub${id === 'all' ? ' is-range' : ''}`; return `<th scope="col" class="${c}">${sBtn('grid', `${id}:imp`, '송출 수')}</th><th scope="col" class="${c}">${sBtn('grid', `${id}:clk`, '클릭 수')}</th><th scope="col" class="${c}">${sBtn('grid', `${id}:ctr`, 'CTR')}</th>`; };   // 전체 칸은 하늘 바탕 (is-range)
    $('[data-size-head]').innerHTML = `<tr><th scope="col" rowspan="2">${sBtn('grid', 'size', '사이즈')}</th><th scope="col" rowspan="2" class="pf-trend-on-col">${sBtn('grid', 'on', '송출 프레임')}</th><th scope="colgroup" colspan="3" class="pf-pg is-range">전체 (상품 고정 합계)</th>${frames.map((f) => `<th scope="colgroup" colspan="3" class="pf-pg"><span class="pf-trend-th"><i style="background:${pk.get(f.id)}"></i>${esc(nameOf(f))}</span></th>`).join('')}</tr>
      <tr>${sub('all')}${frames.map((f) => sub(f.id)).join('')}</tr>`;
    const gridRows = sortBy(per, sizeSort.grid, (p, k) => {
      if (k === 'size') return p.s;
      if (k === 'on') return p.byFrame.filter((x) => x.imp > 0).length;
      const [id, m] = k.split(':');
      return id === 'all' ? p.all[m] : p.byFrame.find((x) => x.f.id === id)?.[m];
    });
    sizeGrid.innerHTML = gridRows.map((p) => {
      const xs = frames.map((f) => p.byFrame.find((x) => x.f === f));
      const best = Math.max(...xs.map((x) => x.ctr ?? -1));
      const bestK = best < 0 ? -1 : xs.findIndex((x) => x.ctr === best);   // 그 사이즈 CTR 1위 한 칸만 (고른 프레임 중)
      const on = p.byFrame.filter((x) => x.imp > 0).length;
      return `<tr><td><span class="pf-size">${p.s}</span></td><td class="pf-trend-on-col"><span class="pf-trend-on">${on}개</span></td><td class="num pf-trend-imp is-range">${fmt.imp(p.all.imp)}</td><td class="num is-range">${fmt.clk(p.all.clk)}</td><td class="num is-range is-sum">${fmt.ctr(p.all.ctr)}</td>${xs.map((x, k) => `<td class="num pf-trend-imp">${fmt.imp(x.imp)}</td><td class="num">${fmt.clk(x.clk)}</td><td class="num${frames.length > 1 && k === bestK ? ' is-best' : ''}">${fmt.ctr(x.ctr)}</td>`).join('')}</tr>`;
    }).join('');
    $('[data-size-sub]').textContent = state.start === state.end ? md(DATES[state.start]) : `${md(DATES[state.start])} ~ ${md(DATES[state.end])}`;
  };

  /* ---------- 지면별 · 광고주별 성과 (전체 프레임) ----------
     [개발] 지면 · 광고주 숫자도 지금은 예시: 프레임 숫자를 지면 · 광고주마다 나눔 (비중 · CTR · ROAS 차이 고정)
     1) 순위 표: 지면 · 광고주마다 전체 프레임 합계 (지면은 CTR 높은 순, 광고주는 ROAS 높은 순)
     2) 프레임 비교 표: 프레임 칩에서 골라(최대 6개) 지면 · 광고주마다 어느 프레임이 잘 되는지 (줄마다 1위) */
  const DIMS = {
    place: {
      name: '지면', rankKey: 'ctr',
      rankCols: [['imp', '송출 수', fmt.imp], ['clk', '클릭 수', fmt.clk], ['ctr', 'CTR', fmt.ctr], ['cost', '소진 금액', n0], ['roas', 'ROAS', fmt.roas], ['roi', '수익률', fmt.roi]],
      cols: [['imp', '송출 수', fmt.imp], ['clk', '클릭 수', fmt.clk], ['ctr', 'CTR', fmt.ctr]],
      items: MEDIA === 'g'
        ? [['데일리뉴스', 'WEB'], ['스포츠365', 'MOBILE WEB'], ['오늘의 레시피', 'APP'], ['여행가자', 'APP'], ['머니톡', 'WEB'], ['게임 광장', 'MOBILE WEB'], ['날씨플러스', 'APP'], ['쇼핑 매거진', 'MOBILE WEB'], ['육아 일기', 'APP'], ['카 리뷰', 'WEB'], ['웹툰 플러스', 'APP'], ['헬스 노트', 'MOBILE WEB']]
        : [['뉴스 브리핑', 'WEB'], ['톡톡 커뮤니티', 'APP'], ['맛집 지도', 'APP'], ['연예 소식', 'MOBILE WEB'], ['머니 플러스', 'APP'], ['라이프 매거진', 'WEB'], ['쇼핑 핫딜', 'MOBILE WEB'], ['영화 리뷰', 'WEB']],
    },
    adv: {
      name: '광고주ID', rankKey: 'roas',
      rankCols: [['imp', '송출 수', fmt.imp], ['clk', '클릭 수', fmt.clk], ['ctr', 'CTR', fmt.ctr], ['cost', '소진 금액', n0], ['delta', '소진 증감', fmt.delta], ['fee', '매체피', n0], ['roi', '수익률', fmt.roi], ['roas', 'ROAS', fmt.roas]],
      cols: [['cost', '소진 금액', n0], ['roas', 'ROAS', fmt.roas], ['ctr', 'CTR', fmt.ctr]],
      items: MEDIA === 'g'
        ? [['harubang_cos', '뷰티'], ['moafurniture', '리빙'], ['stepupshoes', '패션'], ['foodmarket01', '식품'], ['tripon', '여행'], ['kidsland', '유아'], ['petfriends', '반려동물'], ['digitalhouse', '가전'], ['greenwellness', '건강'], ['bookstory', '도서'], ['officemall', '사무'], ['campingzone', '레저'], ['dailybag2024', '패션'], ['homecafe', '식품']]
        : [['harubang_cos', '뷰티'], ['moafurniture', '리빙'], ['foodmarket01', '식품'], ['tripon', '여행'], ['petfriends', '반려동물'], ['digitalhouse', '가전'], ['greenwellness', '건강'], ['campingzone', '레저'], ['dailybag2024', '패션'], ['kidsland', '유아']],
    },
  };
  const DIM = DIMS[VIEW];
  const DIM_ITEMS = DIM ? DIM.items.map(([name, tag], i) => ({ id: `d${i}`, name, tag })) : [];
  const dimCache = new Map();
  const dimSplitOf = (id) => {   // 지면 · 광고주마다 { 송출 비중, 클릭 비중, 매출 비중 } — 합이 프레임 숫자와 같게 맞춤. 몇 곳은 그 프레임 송출 없음
    if (dimCache.has(id)) return dimCache.get(id);
    const r = seeded(`${id}:${VIEW}`);
    const raw = DIM_ITEMS.map((d, i) => ({ d, share: i > 0 && r() < 0.18 ? 0 : 0.3 + r() * (i < 3 ? 2.2 : 1), ctrMul: 0.6 + r() * 0.9, roasMul: VIEW === 'adv' ? 0.5 + r() * 1.2 : 0.85 + r() * 0.3, feeMul: 0.85 + r() * 0.3, tr: (r() - 0.3) * 0.05 }));   // tr 지면 · 광고주마다 하루 증감 (최근 7일 송출 중지 프레임 몫만큼 전체가 줄어 조금 위로 치우치게) (기간 비교 때 늘고 주는 곳이 섞이게)
    const s1 = raw.reduce((a, x) => a + x.share, 0);
    const s2 = raw.reduce((a, x) => a + x.share * x.ctrMul, 0);
    const s3 = raw.reduce((a, x) => a + x.share * x.roasMul, 0);
    const out = Object.fromEntries(raw.map((x) => [x.d.id, { imp: x.share / s1, clk: (x.share * x.ctrMul) / s2, rev: (x.share * x.roasMul) / s3, feeMul: x.feeMul, tr: x.tr }]));
    dimCache.set(id, out);
    return out;
  };
  const dimStat = (id, d, a, b) => {
    const k = dimSplitOf(id)[d.id];
    const g = (i) => Math.max(0.2, 1 + k.tr * (i - Y));   // 어제 = 1 기준으로 날마다 늘거나 줆
    const t = sum(Array.from({ length: b - a + 1 }, (_, n) => { const x = dayTotal(id, a + n); const m = g(a + n); return { imp: x.imp * m, clk: x.clk * m, cost: x.cost * m, fee: x.fee * m, rev: x.rev * m }; }));
    return rate({ imp: Math.round(t.imp * k.imp), clk: Math.round(t.clk * k.clk), cost: Math.round(t.cost * k.imp), fee: Math.round(t.fee * k.imp * (k.feeMul ?? 1)), rev: Math.round(t.rev * k.rev) });
  };
  const dimRankBox = $('[data-dim-rank]');
  const dimCmp = { picked: null, paused: false };
  $('[data-dc-pick]')?.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-dc-frame]');
    if (!b) return;
    const pk = dimCmp.picked;
    const id = b.dataset.dcFrame;
    if (pk.has(id)) pk.delete(id);
    else {
      if (pk.size >= SC_COLORS.length) { b.title = `최대 ${SC_COLORS.length}개까지 비교할 수 있어요`; return; }
      const used = new Set(pk.values());
      pk.set(id, SC_COLORS.find((c) => !used.has(c)));
    }
    render();
  });
  $('[data-dc-pick]')?.addEventListener('change', (ev) => {
    if (ev.target.matches('[data-dc-paused]')) { dimCmp.paused = ev.target.checked; render(); }
  });
  const renderDims = (list) => {
    const per = DIM_ITEMS.map((d) => {
      const byFrame = list.map((f) => ({ f, ...dimStat(f.id, d, state.start, state.end) }));
      const all = rate(sum(byFrame));
      const pa = state.start - len();   // 바로 앞 같은 길이 기간
      const prevCost = pa < 0 ? 0 : sum(list.map((f) => dimStat(f.id, d, pa, state.start - 1))).cost;
      all.delta = prevCost ? ((all.cost - prevCost) / prevCost) * 100 : null;
      return { d, all, byFrame };
    });
    const nameCell = (d) => `<div class="pf-name"><b>${esc(d.name)}</b><span class="pf-type">${esc(d.tag)}</span></div>`;
    // 1) 순위 표: 순위 · 이름 · 송출 수 · 클릭 수 · CTR · 소진 금액 · ROAS · 수익률 (순위 기준 칸에 막대)
    const rk = DIM.rankKey;
    const base = per.filter((p) => p.all[rk] != null).sort((x, y) => y.all[rk] - x.all[rk]).map((p, i) => ({ ...p, rank: i + 1 }));
    const max = Math.max(...base.map((p) => p.all[rk]), 0.0001);
    const COLS = DIM.rankCols;
    $('[data-dim-rank-head]').innerHTML = `<tr><th scope="col" class="ta-c">${sBtn('drank', 'rank', '순위')}</th><th scope="col">${sBtn('drank', 'name', DIM.name)}</th>${COLS.map(([k, t]) => `<th scope="col" class="ta-r">${sBtn('drank', k, t)}</th>`).join('')}</tr>`;
    const rows = sortBy(base, sizeSort.drank, (p, k) => (k === 'rank' ? p.rank : k === 'name' ? p.d.name : p.all[k]));
    dimRankBox.innerHTML = rows.map((p) => `<tr>
        <td class="ta-c">${p.rank}</td>
        <td>${nameCell(p.d)}</td>
        ${COLS.map(([k, , f]) => (k === rk
          ? `<td class="num"><div class="pf-ctr"><span class="pf-ctr-bar" aria-hidden="true"><i style="width:${(p.all[k] / max) * 100}%"></i></span><em>${f(p.all[k])}</em></div></td>`
          : `<td class="num${k === 'cost' ? ' pf-cost' : ''}">${f(p.all[k])}</td>`)).join('')}
      </tr>`).join('') || `<tr class="empty"><td colspan="${COLS.length + 2}">송출이 없습니다.</td></tr>`;
    // 2) 프레임 비교 표 (사이즈별 비교와 같은 꼴): 칩에서 골라(최대 6개). 기본은 송출 중 프레임 앞에서부터
    const pk = dimCmp.picked ??= new Map(list.filter((f) => f.state === 'live').slice(0, SC_COLORS.length).map((f, i) => [f.id, SC_COLORS[i]]));
    const sent = (f) => per.some((p) => p.byFrame.some((x) => x.f === f && x.imp > 0));
    const hiddenN = list.filter((f) => !sent(f)).length;
    const chipName = (f) => `${esc(label(f))}<em class="pf-trend-type">${TYPE_NAME[f.type]}</em>`;
    $('[data-dc-pick]').innerHTML = `<div class="pf-trend-group">${list.filter((f) => dimCmp.paused || sent(f) || pk.has(f.id)).map((f) => {
      const c = pk.get(f.id);
      return `<span class="pf-trend-chip${c ? ' is-on' : ''}"${c ? ` style="--c:${c}"` : ''}><button type="button" data-dc-frame="${f.id}" aria-pressed="${!!c}"><i aria-hidden="true"></i>${chipName(f)}${f.state === 'live' ? '' : '<em class="pf-trend-off">송출 중지</em>'}</button>${pvBtn(f)}</span>`;
    }).join('') || '<span class="pf-trend-none">기간 안에 송출된 프레임이 없어요</span>'}</div>${hiddenN ? `<label class="pf-trend-toggle"><input type="checkbox" data-dc-paused${dimCmp.paused ? ' checked' : ''}><span aria-hidden="true"></span>송출 없는 프레임도 보기<small>${hiddenN}</small></label>` : ''}`;
    const frames = list.filter((f) => pk.has(f.id));
    if (sizeSort.dgrid.key && !/^(name|on|all:)/.test(sizeSort.dgrid.key) && !pk.has(sizeSort.dgrid.key.split(':')[0])) sizeSort.dgrid = { key: null, dir: 'asc' };
    const best = DIM.rankKey;   // 줄마다 1위: 지면 CTR · 광고주 ROAS
    const sub = (id) => DIM.cols.map(([k, t]) => `<th scope="col" class="ta-r pf-pg-sub${id === 'all' ? ' is-range' : ''}">${sBtn('dgrid', `${id}:${k}`, t)}</th>`).join('');
    $('[data-dim-head]').innerHTML = `<tr><th scope="col" rowspan="2">${sBtn('dgrid', 'name', DIM.name)}</th><th scope="col" rowspan="2" class="pf-trend-on-col">${sBtn('dgrid', 'on', '송출 프레임')}</th><th scope="colgroup" colspan="3" class="pf-pg is-range">전체 (프레임 합계)</th>${frames.map((f) => `<th scope="colgroup" colspan="3" class="pf-pg"><span class="pf-trend-th"><i style="background:${pk.get(f.id)}"></i>${esc(label(f))}</span></th>`).join('')}</tr>
      <tr>${sub('all')}${frames.map((f) => sub(f.id)).join('')}</tr>`;
    const gridRows = sortBy(per, sizeSort.dgrid, (p, k) => {
      if (k === 'name') return p.d.name;
      if (k === 'on') return p.byFrame.filter((x) => x.imp > 0).length;
      const [id, m] = k.split(':');
      return id === 'all' ? p.all[m] : p.byFrame.find((x) => x.f.id === id)?.[m];
    });
    const cells = (x, extra = '', bestCell = false) => DIM.cols.map(([k, , f], j) => `<td class="num${j === 0 ? ' pf-trend-imp' : ''}${k === 'cost' && x.cost ? ' pf-cost' : ''}${extra}${bestCell && k === best ? ' is-best' : ''}${extra && k === best ? ' is-sum' : ''}">${k === 'cost' && !x.cost ? '-' : f(x[k])}</td>`).join('');   // 송출 없으면 소진 '-'
    $('[data-dim-grid]').innerHTML = gridRows.map((p) => {
      const xs = frames.map((f) => p.byFrame.find((x) => x.f === f));
      const top = Math.max(...xs.map((x) => x[best] ?? -1));
      const bestK = top < 0 ? -1 : xs.findIndex((x) => x[best] === top);
      const on = p.byFrame.filter((x) => x.imp > 0).length;
      return `<tr><td>${nameCell(p.d)}</td><td class="pf-trend-on-col"><span class="pf-trend-on">${on}개</span></td>${cells(p.all, ' is-range')}${xs.map((x, k) => cells(x, '', frames.length > 1 && k === bestK)).join('')}</tr>`;
    }).join('');
    $('[data-dim-sub]').textContent = state.start === state.end ? md(DATES[state.start]) : `${md(DATES[state.start])} ~ ${md(DATES[state.end])}`;
  };

  /* ---------- 일별 성과 달력 (한눈에 보기) ----------
     한 달 달력, 날짜마다 소진 금액 · CTR · 송출 수 · 세션 ROAS (한눈에 보기는 전체 프레임 합계)
     그달 CTR 1위 날짜는 연한 하늘 바탕 + 날짜 동그라미 */
  const calGrid = $('[data-cal-grid]');
  let calMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  const FIRST_MONTH = new Date(DATES[0].getFullYear(), DATES[0].getMonth(), 1);
  const renderCal = (list) => {
    const y = calMonth.getFullYear();
    const mo = calMonth.getMonth();
    const days = new Date(y, mo + 1, 0).getDate();
    const lead = new Date(y, mo, 1).getDay();
    $('[data-cal-month]').textContent = `${y}년 ${mo + 1}월`;
    $('[data-cal-move="-1"]').disabled = calMonth <= FIRST_MONTH;
    $('[data-cal-move="1"]').disabled = y === today.getFullYear() && mo === today.getMonth();
    const stats = Array.from({ length: days }, (_, n) => {
      const i = dayIndex(new Date(y, mo, n + 1));
      return i < 0 || i > T ? null : { i, ...rate(sum(list.map((f) => dayTotal(f.id, i)))) };
    });
    const best = Math.max(...stats.map((s) => s?.ctr ?? -1));
    // 칸 색 진하기: 그달 CTR 최저 0 ~ 최고 1
    const ctrs = stats.filter((s) => s?.ctr != null).map((s) => s.ctr);
    const lo = Math.min(...ctrs);
    const heat = (c) => (c == null ? 0 : best > lo ? (c - lo) / (best - lo) : 1);
    let html = '<div class="pf-cal-day is-blank"></div>'.repeat(lead);
    stats.forEach((s, n) => {
      const wd = (lead + n) % 7;
      const cls = ['pf-cal-day', wd === 0 ? 'is-sun' : wd === 6 ? 'is-sat' : ''];
      if (!s) { html += `<div class="${cls.join(' ')} is-off"><b class="pf-cal-d">${n + 1}</b></div>`; return; }
      if (s.i === T) cls.push('is-today');
      if (s.ctr != null && s.ctr === best) cls.push('is-best');
      const tip = `${md(DATES[s.i])}${s.i === T ? ` (${NOW_H}시까지)` : ''} · 소진 ${n0(s.cost)}원 · CTR ${fmt.ctr(s.ctr)} · 송출 ${n0(s.imp)}회 · 세션 ROAS ${fmt.roas(s.roas)} · 수익률 ${fmt.roi(s.roi)}`;
      html += `<div class="${cls.filter(Boolean).join(' ')}" data-cal-day="${s.i}" style="--h:${heat(s.ctr).toFixed(3)}" title="${tip}">
        <span class="pf-cal-top"><b class="pf-cal-d">${n + 1}</b>${s.i === T ? `<small>${NOW_H}시까지</small>` : ''}<span class="pf-cal-cost">${n0(s.cost)}<small>원</small></span></span>
        <span class="pf-cal-row is-imp"><em>송출</em><b>${n0(s.imp)}</b></span>
        <span class="pf-cal-row is-ctr"><em>CTR</em><b>${fmt.ctr(s.ctr)}</b></span>
        <span class="pf-cal-row is-roas"><em>ROAS</em><b>${fmt.roas(s.roas)}</b></span>
        <span class="pf-cal-row is-roi"><em>수익률</em><b>${fmt.roi(s.roi)}</b></span>
      </div>`;
    });
    html += '<div class="pf-cal-day is-blank"></div>'.repeat((7 - ((lead + days) % 7)) % 7);
    calGrid.innerHTML = html;
  };
  for (const b of $$('[data-cal-move]')) {
    b.addEventListener('click', () => {
      calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() + Number(b.dataset.calMove), 1);
      render();
    });
  }

  /* ---------- 전부 다시 그리기 ---------- */
  const render = () => {
    const list = visible();
    syncControls();
    if (kpiBox) renderKpis(list);
    if (rowsBox) renderTable(list);
    if (sizeGrid) renderSizes(list);
    if (dimRankBox) renderDims(list);
    if (calGrid) renderCal(list);
  };

  /* ---------- 기간 탭 · 달력 ---------- */
  const dateInput = $('[data-date]');
  let picker = null;
  if (dateInput && typeof flatpickr === 'function') {
    picker = flatpickr(dateInput, {
      mode: 'range',
      locale: { ...(flatpickr.l10ns.ko ?? {}), rangeSeparator: ' ~ ' },
      dateFormat: 'Y.m.d',
      minDate: DATES[T - PICK_DAYS + 1],
      maxDate: DATES[T],
      disableMobile: true,
      onClose: (sel) => {
        if (!sel.length) return syncControls();
        state.start = dayIndex(sel[0]);
        state.end = dayIndex(sel[sel.length - 1]);   // 하루만 누르고 닫으면 그날 하루
        render();
      },
    });
  } else if (dateInput) {
    dateInput.disabled = true;   // 달력 도구를 못 불러오면 탭만
    dateInput.title = '달력 도구(flatpickr)를 불러오지 못했습니다';
  }
  $('[data-f="days"]')?.addEventListener('click', (ev) => {
    const b = ev.target.closest('button[data-v]');
    if (!b) return;
    const v = b.dataset.v;
    if (v === 'today') { state.start = T; state.end = T; }
    else if (v === 'yesterday') { state.start = Y; state.end = Y; }
    else if (v === 'month') { state.start = MONTH_START; state.end = T; }   // 이번 달 1일 ~ 오늘
    else { state.end = Y; state.start = Y - Number(v) + 1; }
    render();
  });

  /* ---------- 거르기 · 검색 ---------- */
  $('[data-f="type"]')?.addEventListener('click', (ev) => {
    const b = ev.target.closest('button[data-v]');
    if (!b) return;
    state.type = b.dataset.v;
    for (const x of $$('[data-f="type"] button')) x.setAttribute('aria-pressed', String(x === b));
    render();
  });
  // 유형 탭 옆 숫자: 그 유형 프레임 수
  for (const el of $$('[data-type-n]')) el.textContent = el.dataset.typeN === 'all' ? FRAMES.length : FRAMES.filter((f) => catOf(f) === el.dataset.typeN).length;
  $('#pfSearch')?.addEventListener('input', (ev) => { state.q = ev.target.value; render(); });


  /* ---------- 한눈에 보기 공통 ---------- */
  const cats = CATS.filter(([k]) => FRAMES.some((f) => catOf(f) === k));
  const ctrOf = (rows) => rate(sum(rows)).ctr;
  const short = (v) => (v >= 10000 ? `${(v / 10000).toFixed(v >= 100000 ? 0 : 1)}만` : n0(v));   // 송출 수 짧게 (1.2만 · 8,350)


  /* ---------- 프레임 CTR 순위 TOP 3 (유형 탭별) ----------
     유형 탭을 고르면 기간 4칸(당일 · 전일 · 최근 7일 · 최근 30일)에 그 유형 CTR 상위 3개 프레임 가로 막대 (Chart.js · CTR · 송출 수). 1위만 하늘 → 라벤더 그라데이션 */
  // 가로 막대 (Chart.js): 1위 하늘 → 라벤더 그라데이션 + 진한 숫자, 나머지 연한 라벤더
  let rankCharts = [];
  const drawRankCharts = (allRows, nameOf) => {
    rankCharts.forEach((c) => c.destroy());
    rankCharts = [];
    if (typeof Chart === 'undefined') return;
    Chart.defaults.font.family = getComputedStyle(document.body).fontFamily;
    const boxes = $$('[data-rank-grid] .pf-rank-card');
    allRows.forEach((rows, pi) => {
      const canvas = $('canvas', boxes[pi]);
      if (!canvas || !rows.length) return;
      rankCharts.push(new Chart(canvas, {
        type: 'bar',
        data: { labels: rows.map((x) => nameOf(x.f)), datasets: [{
          data: rows.map((x) => x.v),
          backgroundColor: (c) => {
            if (c.dataIndex !== 0) return '#E3E3FB';
            const a = c.chart.chartArea;
            if (!a) return '#4F93F2';
            const g = c.chart.ctx.createLinearGradient(a.left, 0, a.right, 0);
            g.addColorStop(0, '#4F93F2'); g.addColorStop(1, '#A994F2');   // 하늘 → 라벤더
            return g;
          },
          borderRadius: 8, barThickness: 22,
        }] },
        options: {
          indexAxis: 'y', responsive: true, maintainAspectRatio: false, animation: { duration: 400 },
          layout: { padding: { right: 64, top: 0, bottom: 0 } },
          plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => ` CTR ${fmt.ctr(c.raw)} · 송출 ${n0(rows[c.dataIndex].imp)}회` } } },
          scales: { x: { display: false, beginAtZero: true }, y: { display: false } },   // 이름은 왼쪽 HTML 칸 (미리보기 아이콘 때문)
        },
        plugins: [{ id: 'rankVal', afterDatasetsDraw(c) {   // 막대 끝에 CTR · 송출 수
          const { ctx } = c;
          ctx.save();
          ctx.textBaseline = 'middle';
          c.getDatasetMeta(0).data.forEach((bar, i) => {
            ctx.font = `700 12px ${Chart.defaults.font.family}`;
            ctx.fillStyle = i === 0 ? '#4B62D6' : '#5B6470';
            ctx.fillText(fmt.ctr(rows[i].v), bar.x + 8, bar.y - 6);
            ctx.font = `500 10px ${Chart.defaults.font.family}`;
            ctx.fillStyle = '#8A929E';
            ctx.fillText(short(rows[i].imp), bar.x + 8, bar.y + 8);
          });
          ctx.restore();
        } }],
      }));
    });
  };
  let rankTab = cats[0]?.[0];   // 처음엔 첫 유형 (상품 고정)
  const renderRank = () => {
    const nameOf = (f) => (f.type === 'auto' ? f.name : label(f));   // 오토는 유형 이름에 웹·모바일 / 앱이 이미 있음
    const periods = [['당일', T, T, `${NOW_H}시까지`], ['전일', Y, Y, md(DATES[Y])], ['최근 7일', Y - 6, Y, `${md(DATES[Y - 6])} ~ ${md(DATES[Y])}`], ['최근 30일', Y - 29, Y, `${md(DATES[Y - 29])} ~ ${md(DATES[Y])}`]];
    // 기간 4칸 (한 유형)
    // 기간마다 그 유형 프레임 CTR 순위 (높은 순)
    const rankRows = (k, a, b) => {
      const days = Array.from({ length: b - a + 1 }, (_, n) => a + n);
      return FRAMES.filter((f) => catOf(f) === k)
        .map((f) => { const t = rate(sum(days.map((i) => dayTotal(f.id, i)))); return { f, v: t.ctr, imp: t.imp }; })
        .filter((x) => x.v != null).sort((x, y) => y.v - x.v).slice(0, 3);   // 프레임이 많아도 TOP 3만
    };
    const hasChart = typeof Chart !== 'undefined';
    const cards = (k) => periods.map(([name, a, b, sub]) => {
      const rs = rankRows(k, a, b);
      const max = Math.max(...rs.map((x) => x.v), 0.0001);
      const body = !rs.length ? '<ol><li class="is-none">송출 없음</li></ol>'
        : hasChart ? `<div class="pf-rank-chart"><ul class="pf-rank-names">${rs.map((x, i) => `<li><b class="pf-rank-no${i === 0 ? ' is-top' : ''}">${i + 1}위</b><span title="${esc(label(x.f))}">${esc(nameOf(x.f))}</span>${pvBtn(x.f)}</li>`).join('')}</ul><div class="pf-rank-bars" style="height:${rs.length * 40}px"><canvas></canvas></div></div>`
          : `<ol>${rs.map((x, i) => `<li class="${i === 0 ? 'is-top' : ''}"><span>${i + 1}. ${esc(nameOf(x.f))}</span><i><u style="width:${(x.v / max) * 100}%"></u></i><em>${fmt.ctr(x.v)}</em><small>${short(x.imp)}</small></li>`).join('')}</ol>`;
      return `<div class="pf-rank-card"><div class="pf-rank-top"><b>${name}</b><span>${sub}</span></div>${body}</div>`;
    }).join('');
    // 유형 탭
    const tabs = [...cats.map(([k, n]) => [k, n, FRAMES.filter((f) => catOf(f) === k).length])];
    $('[data-rank-tabs]').innerHTML = tabs.map(([k, n, c]) => `<button type="button" data-rank-tab="${k}" aria-pressed="${k === rankTab}">${n}<small>${c}</small></button>`).join('');
    $('[data-rank-grid]').innerHTML = cards(rankTab);
    drawRankCharts(periods.map(([, a, b]) => rankRows(rankTab, a, b)), nameOf);
    renderHours(nameOf);
  };
  // 시간대별 표: 고른 유형의 프레임(줄) × 시간(칸) CTR, 시간마다 1위 칸 남색. 오늘(지금 시간까지) · 어제
  let hourDay = T;   // 시간대별 표 날짜 (DATES 칸 번호). 오늘 · 어제 탭 또는 달력
  // 시간대별 표 (오늘 지금 시간까지 · 어제). 칸마다 CTR · 송출 수
  //   위: 유형별 (유형 × 시간, 시간마다 CTR 1위 유형 남색)
  //   아래: 프레임별 (유형마다 묶은 프레임 × 시간, 같은 유형 안 CTR 1위 남색)
  const renderHours = (nameOf) => {
    const day = hourDay;
    const n = day === T ? NOW_H + 1 : 24;
    const cell = (x) => ({ ctr: x && x.imp ? (x.clk / x.imp) * 100 : null, imp: x?.imp ?? 0 });
    const hoursOf = (ids) => Array.from({ length: n }, (_, h) => cell(sum(ids.map((id) => hourly(id, day)[h]))));
    // 시간마다 묶음 안 순위 (1 · 2 · 3위만 색, 하나뿐이면 1위)
    const ranksOf = (rows) => {
      const out = rows.map(() => Array(n).fill(0));
      // 프레임이 하나뿐이면 그 프레임이 늘 1위
      for (let c = 0; c < n; c += 1) {
        rows.map((r, i) => [i, r[c].ctr]).filter(([, v]) => v != null).sort((a, b) => b[1] - a[1]).slice(0, 3).forEach(([i], k) => { out[i][c] = k + 1; });
      }
      return out;
    };
    const row = (name, title, vals, ranks, cls = '') => `<div class="pf-hn${cls}" title="${esc(title)}">${name}</div>${Array.from({ length: 24 }, (_, c) => {
      if (c >= n) return '<div class="pf-hc is-future"></div>';   // 아직 안 온 시간
      const v = vals[c];
      const rk = ranks[c];
      return `<div class="pf-hc${rk ? ` is-r${rk}` : ''}" title="${esc(title)} · ${c}시 · CTR ${fmt.ctr(v.ctr)} · 송출 ${n0(v.imp)}회${rk ? ` · ${rk}위` : ''}"><b>${v.ctr == null ? '-' : v.ctr.toFixed(2)}</b><small>${n0(v.imp)}</small></div>`;
    }).join('')}`;
    const hourHead = `<div class="pf-hh-blank"></div>${Array.from({ length: 24 }, (_, h) => `<div class="pf-hh">${h}시</div>`).join('')}`;   // 섹션마다 시간 머리
    // 1) 유형별 (유형끼리 시간마다 순위)
    const typeRows = cats.map(([k, name]) => ({ k, name, vals: hoursOf(FRAMES.filter((f) => catOf(f) === k).map((f) => f.id)) }));
    const typeRanks = ranksOf(typeRows.map((r) => r.vals));
    let html = '<div class="pf-hsection">유형별</div>' + hourHead + typeRows.map((r, i) => row(r.name, r.name, r.vals, typeRanks[i])).join('');
    // 2) 프레임별 (유형마다 묶어서, 같은 유형 안에서 시간마다 순위)
    html += '<div class="pf-hsection">프레임별</div>';
    html += cats.map(([k, name]) => {
      const fs = FRAMES.filter((f) => catOf(f) === k);
      const rows = fs.map((f) => ({ f, vals: hoursOf([f.id]) }));
      const ranks = ranksOf(rows.map((r) => r.vals));
      return `<div class="pf-hgroup">${name}</div>${hourHead}` + rows.map((r, i) => row(`<span>${esc(nameOf(r.f))}</span>${pvBtn(r.f)}`, label(r.f), r.vals, ranks[i], ' is-sub')).join('');
    }).join('');
    for (const b of $$('[data-hour-day] button')) b.setAttribute('aria-pressed', String((b.dataset.v === 'today' ? T : Y) === day));
    hourPicker?.setDate(DATES[day], false);
    const wd = '일월화수목금토'[DATES[day].getDay()];
    if ($('[data-hour-sub]')) $('[data-hour-sub]').textContent = day === T ? `${md(DATES[T])} (${wd}) · ${NOW_H}시까지` : `${md(DATES[day])} (${wd})`;
    const grid = $('[data-hour-grid]');
    grid.style.gridTemplateColumns = 'minmax(120px, 170px) repeat(24, minmax(0, 1fr))';
    grid.innerHTML = html;
  };
  $('[data-rank-tabs]')?.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-rank-tab]');
    if (!b) return;
    rankTab = b.dataset.rankTab;
    renderRank();
  });
  // 달력으로 날짜 하나 고르기 (오늘부터 ${PICK_DAYS}일 전까지)
  const hourDate = $('[data-hour-date]');
  let hourPicker = null;
  if (hourDate && typeof flatpickr === 'function') {
    hourPicker = flatpickr(hourDate, {
      locale: flatpickr.l10ns.ko ?? 'default',
      dateFormat: 'Y.m.d',
      minDate: DATES[T - PICK_DAYS + 1],
      maxDate: DATES[T],
      defaultDate: DATES[T],
      disableMobile: true,
      onChange: (sel) => { if (sel[0]) { hourDay = dayIndex(sel[0]); renderRank(); } },
    });
  } else if (hourDate) {
    hourDate.disabled = true;
    hourDate.title = '달력 도구(flatpickr)를 불러오지 못했습니다';
  }
  $('[data-hour-day]')?.addEventListener('click', (ev) => {
    const b = ev.target.closest('button[data-v]');
    if (!b) return;
    hourDay = b.dataset.v === 'today' ? T : Y;
    renderRank();
  });

  /* ---------- 일별 추이 (프레임별 성과) ----------
     유형 탭(상품 고정 · 오토 웹·모바일 · 오토 앱 · 비상품)마다 따로. 그 유형 프레임을 골라(최대 6개) 날짜별 CTR · 송출 수 · 클릭 수 꺾은선 + 아래 일별 숫자 표
     전일까지 (당일은 하루가 안 끝나 뺌). 색은 고른 프레임에 붙어 다님 (빼기 전까지 안 바뀜) */
  const TREND_COLORS = ['#4F93F2', '#A994F2', '#3DBE9C', '#EC86B2', '#F2A93B', '#6B7A99'];
  const TREND_MAX = TREND_COLORS.length;
  // tab: 유형 · pickedBy: 유형마다 고른 프레임 (id → 색, 탭 바꿔도 기억) · paused: 기간 안 송출 없는 프레임도 칩으로 보이기
  const trend = { tab: cats[0]?.[0], pickedBy: {}, metric: 'ctr', days: 14, paused: false };
  const picked = () => {   // 처음 여는 유형은 그 유형 송출 중 프레임을 앞에서부터 골라 둠
    if (!trend.pickedBy[trend.tab]) trend.pickedBy[trend.tab] = new Map(FRAMES.filter((f) => catOf(f) === trend.tab && f.state === 'live').slice(0, TREND_MAX).map((f, i) => [f.id, TREND_COLORS[i]]));
    return trend.pickedBy[trend.tab];
  };
  let trendChart = null;
  const trendName = (f) => label(f);
  const onDay = (i) => (i < 0 ? [] : FRAMES.filter((f) => catOf(f) === trend.tab && dayTotal(f.id, i).imp > 0));   // 그날 송출된 프레임 (고른 유형만)
  // '송출 프레임' 칸에 마우스 올리면: 그날 송출된 그 유형 프레임 이름 · 전날 대비 새로 송출 / 멈춘 프레임
  const dayTip = document.createElement('div');
  dayTip.className = 'pf-day-tip';
  dayTip.hidden = true;
  document.body.append(dayTip);
  const showDayTip = (btn) => {
    const i = Number(btn.dataset.dayFrames);
    const on = onDay(i);
    const prev = onDay(i - 1);
    const name = (f) => esc(f.type === 'auto' ? `${f.name} (${f.sub})` : label(f));
    const stopped = prev.filter((f) => !on.includes(f));
    const tabName = cats.find(([k]) => k === trend.tab)?.[1] ?? '';
    dayTip.innerHTML = `<b>${md(DATES[i])} ${tabName} 송출 프레임 ${on.length}개</b>${on.length ? `<div>${on.map((f) => `<span${prev.includes(f) ? '' : ' class="is-new"'}>${name(f)}${prev.includes(f) ? '' : ' <small>새로 송출</small>'}</span>`).join('')}</div>` : ''}${stopped.length ? `<div class="is-stop"><em>전날까지 송출 · 이날 없음</em>${stopped.map((f) => `<span>${name(f)}</span>`).join('')}</div>` : ''}`;
    dayTip.hidden = false;
    const r = btn.getBoundingClientRect();
    const t = dayTip.getBoundingClientRect();
    dayTip.style.left = `${Math.min(r.right + 8, innerWidth - t.width - 12)}px`;
    dayTip.style.top = `${Math.max(12, Math.min(r.top - 8, innerHeight - t.height - 12))}px`;
  };
  const tipOn = (ev) => { const b = ev.target.closest?.('[data-day-frames]'); if (b) showDayTip(b); };
  const tipOff = (ev) => { if (ev.target.closest?.('[data-day-frames]')) dayTip.hidden = true; };
  $('[data-trend-rows]')?.addEventListener('mouseover', tipOn);
  $('[data-trend-rows]')?.addEventListener('mouseout', tipOff);
  $('[data-trend-rows]')?.addEventListener('focusin', tipOn);
  $('[data-trend-rows]')?.addEventListener('focusout', tipOff);
  $('.pf-trend-tbl')?.addEventListener('scroll', () => { dayTip.hidden = true; });
  addEventListener('scroll', () => { dayTip.hidden = true; }, { passive: true });
  const renderTrend = () => {
    const box = $('[data-trend-chart]');
    if (!box) return;
    const pk = picked();
    const frames = FRAMES.filter((f) => pk.has(f.id));
    // 날짜: 지정 구간을 골랐으면 그 기간, 아니면 최근 N일 (전일까지)
    const [da, db] = trend.range ?? [Y - trend.days + 1, Y];
    const days = Array.from({ length: db - da + 1 }, (_, n) => da + n);
    const stats = frames.map((f) => days.map((i) => rate(dayTotal(f.id, i))));
    const isCtr = trend.metric === 'ctr';
    const val = (t) => (isCtr ? (t.ctr == null ? null : Number(t.ctr.toFixed(2))) : t[trend.metric]);   // imp 송출 수 · clk 클릭 수
    // 유형 탭 + 그 유형 프레임 칩, 고른 칩은 선 색 점
    // 기본은 고른 기간에 송출이 있던 프레임 (지금 중지여도 기간 안에 송출했으면 보임). 중지 프레임은 마지막 송출일 표시
    const lastDay = (f) => { for (let i = Y; i >= 0; i -= 1) if (dayTotal(f.id, i).imp > 0) return i; return -1; };
    const last = new Map(FRAMES.map((f) => [f.id, lastDay(f)]));
    const sent = (f) => last.get(f.id) >= days[0];
    const mine = FRAMES.filter((f) => catOf(f) === trend.tab);
    const shown = (f) => trend.paused || sent(f) || pk.has(f.id);
    const hiddenN = mine.filter((f) => !sent(f)).length;
    const offTag = (f) => (f.state === 'live' ? '' : `<em class="pf-trend-off">${last.get(f.id) < 0 ? '송출 없음' : `${md(DATES[last.get(f.id)])}까지`}</em>`);
    $('[data-trend-tabs]').innerHTML = cats.map(([k, n]) => `<button type="button" data-trend-tab="${k}" aria-pressed="${k === trend.tab}">${n}<small>${FRAMES.filter((f) => catOf(f) === k).length}</small></button>`).join('');
    $('[data-trend-pick]').innerHTML = `<div class="pf-trend-group">${mine.filter(shown).map((f) => {
      const c = pk.get(f.id);
      return `<span class="pf-trend-chip${c ? ' is-on' : ''}"${c ? ` style="--c:${c}"` : ''}><button type="button" data-trend-frame="${f.id}" aria-pressed="${!!c}"><i aria-hidden="true"></i>${esc(f.type === 'auto' ? f.name : label(f))}${offTag(f)}</button>${pvBtn(f)}</span>`;
    }).join('') || '<span class="pf-trend-none">기간 안에 송출된 프레임이 없어요</span>'}</div>${hiddenN ? `<label class="pf-trend-toggle"><input type="checkbox" data-trend-paused${trend.paused ? ' checked' : ''}><span aria-hidden="true"></span>송출 없는 프레임도 보기<small>${hiddenN}</small></label>` : ''}`;
    for (const b of $$('[data-trend-metric] button')) b.setAttribute('aria-pressed', String(b.dataset.v === trend.metric));
    for (const b of $$('[data-trend-days] button')) b.setAttribute('aria-pressed', String(!trend.range && Number(b.dataset.v) === trend.days));
    // 일별 숫자 표: 줄 = 날짜 (최근이 위), 칸 = 그날 송출 프레임 수 + 고른 프레임마다 송출 수 · 클릭 수 · CTR. 날짜마다 CTR 1위 굵게
    const head = $('[data-trend-head]');
    const body = $('[data-trend-rows]');
    if (!frames.length) {
      head.innerHTML = '';
      body.innerHTML = '<tr class="empty"><td>위에서 프레임을 고르세요.</td></tr>';
    } else {
      head.innerHTML = `<tr><th scope="col" rowspan="2">날짜</th><th scope="col" rowspan="2" class="pf-trend-on-col">송출 프레임</th>${frames.map((f) => `<th scope="colgroup" colspan="3" class="pf-pg"><span class="pf-trend-th"><i style="background:${pk.get(f.id)}"></i>${esc(trendName(f))}</span></th>`).join('')}</tr>
        <tr>${frames.map(() => '<th scope="col" class="ta-r pf-pg-sub">송출 수</th><th scope="col" class="ta-r pf-pg-sub">클릭 수</th><th scope="col" class="ta-r pf-pg-sub">CTR</th>').join('')}</tr>`;
      body.innerHTML = days.map((i, d) => ({ i, d })).reverse().map(({ i, d }) => {
        const best = Math.max(...stats.map((s) => s[d].ctr ?? -1));
        const bestK = best < 0 ? -1 : stats.findIndex((s) => s[d].ctr === best);   // 그날 CTR 1위 한 칸만 (같으면 앞 프레임)
        const wd = '일월화수목금토'[DATES[i].getDay()];
        // 그날 송출된 프레임 수 (마우스 올리면 이름)
        const on = onDay(i);
        return `<tr><td class="pf-trend-day${wd === '일' ? ' is-sun' : wd === '토' ? ' is-sat' : ''}">${md(DATES[i])} <small>(${wd})</small></td><td class="pf-trend-on-col"><button type="button" class="pf-trend-on" data-day-frames="${i}">${on.length}개</button></td>${stats.map((s, k) => `<td class="num pf-trend-imp">${n0(s[d].imp)}</td><td class="num">${n0(s[d].clk)}</td><td class="num${frames.length > 1 && k === bestK ? ' is-best' : ''}">${fmt.ctr(s[d].ctr)}</td>`).join('')}</tr>`;
      }).join('');
    }
    if (typeof Chart === 'undefined') return;
    trendChart?.destroy();
    trendChart = new Chart($('canvas', box), {
      type: 'line',
      data: {
        labels: days.map((i) => md(DATES[i])),
        datasets: frames.map((f, k) => ({
          label: trendName(f),
          data: stats[k].map(val),
          borderColor: pk.get(f.id),
          backgroundColor: pk.get(f.id),
          borderWidth: 2, tension: .3, spanGaps: true,
          pointRadius: days.length > 14 ? 0 : 3, pointHoverRadius: 5, pointBorderColor: '#FFFFFF', pointBorderWidth: 2,
        })),
      },
      options: {
        responsive: true, maintainAspectRatio: false, animation: { duration: 400 },
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: false },   // 범례 = 위 고른 칩 색 점
          tooltip: { itemSort: (a, b) => b.raw - a.raw, callbacks: {
            label: (c) => ` ${c.dataset.label}  ${isCtr ? fmt.ctr(c.raw) : `${n0(c.raw)}회`}`,
            footer: (items) => (items.length ? `그날 송출 프레임 ${onDay(days[items[0].dataIndex]).length}개` : ''),
          } },
        },
        scales: {
          x: { grid: { display: false }, border: { color: '#E6EBF2' }, ticks: { color: '#8A929E', font: { size: 11 }, maxRotation: 0, autoSkip: true, maxTicksLimit: 15 } },
          y: { beginAtZero: !isCtr, grid: { color: '#F1F4F9' }, border: { display: false }, ticks: { color: '#8A929E', font: { size: 11 }, callback: (v) => (isCtr ? `${v.toFixed(2)}%` : n0(v)) } },
        },
      },
      plugins: [{ id: 'trendHover', afterDatasetsDraw(c) {   // 호버한 날짜에 세로 선
        const a = c.tooltip?.getActiveElements?.()[0];
        if (!a) return;
        const { ctx, chartArea } = c;
        ctx.save();
        ctx.strokeStyle = '#BCD6FA';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(a.element.x, chartArea.top); ctx.lineTo(a.element.x, chartArea.bottom); ctx.stroke();
        ctx.restore();
      } }],
    });
  };
  $('[data-trend-pick]')?.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-trend-frame]');
    if (!b) return;
    const id = b.dataset.trendFrame;
    const pk = picked();
    if (pk.has(id)) pk.delete(id);
    else {
      if (pk.size >= TREND_MAX) { b.title = `최대 ${TREND_MAX}개까지 비교할 수 있어요`; return; }
      const used = new Set(pk.values());
      pk.set(id, TREND_COLORS.find((c) => !used.has(c)));
    }
    renderTrend();
  });
  $('[data-trend-tabs]')?.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-trend-tab]');
    if (b) { trend.tab = b.dataset.trendTab; renderTrend(); }
  });
  $('[data-trend-pick]')?.addEventListener('change', (ev) => {
    if (ev.target.matches('[data-trend-paused]')) { trend.paused = ev.target.checked; renderTrend(); }
  });
  $('[data-trend-metric]')?.addEventListener('click', (ev) => {
    const b = ev.target.closest('button[data-v]');
    if (b) { trend.metric = b.dataset.v; renderTrend(); }
  });
  $('[data-trend-days]')?.addEventListener('click', (ev) => {
    const b = ev.target.closest('button[data-v]');
    if (!b) return;
    trend.days = Number(b.dataset.v);
    trend.range = null;
    trendPicker?.setDate([DATES[Y - trend.days + 1], DATES[Y]], false);
    renderTrend();
  });
  // 지정 구간 달력 (시작일 ~ 끝일, 전일까지). 고르면 위 기간 탭은 꺼짐
  const trendDate = $('[data-trend-date]');
  let trendPicker = null;
  if (trendDate && typeof flatpickr === 'function') {
    trendPicker = flatpickr(trendDate, {
      mode: 'range',
      locale: flatpickr.l10ns.ko ?? 'default',
      dateFormat: 'Y.m.d',
      minDate: DATES[Math.max(0, T - PICK_DAYS + 1)],
      maxDate: DATES[Y],
      defaultDate: [DATES[Y - trend.days + 1], DATES[Y]],
      disableMobile: true,
      onChange: (sel) => {
        if (sel.length !== 2) return;
        trend.range = [dayIndex(sel[0]), dayIndex(sel[1])];
        renderTrend();
      },
    });
  } else if (trendDate) {
    trendDate.disabled = true;
    trendDate.title = '달력 도구(flatpickr)를 불러오지 못했습니다';
  }

  /* ---------- 처음: 최근 7일 ---------- */
  if ($('[data-rank-grid]')) renderRank();
  renderTrend();
  render();
}
