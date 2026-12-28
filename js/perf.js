/* =========================================================
   성과 리포트 (프레임별 [gk]_perf_frame.html · 사이즈별 [gk]_perf_size.html)
   - 매체별 페이지 (body data-media="g" | "k") — 구글 · 카카오는 섞지 않음
   - 기간: 당일 · 전일 · 최근 7/14/30일 탭 + 달력으로 직접 고르기 (flatpickr)
   - 요약 카드 · 프레임별 표 · 일별 성과 그래프(Chart.js)
   - common.js 다음에 불러옵니다
   - [개발] 지금은 화면 확인용 예시 숫자. 서버에서 시간별 { 송출 수, 클릭 수, 광고비, 세션 매출 } 을 받아 hourly() 자리에 넣으면 됩니다
   ========================================================= */
{
  const PICK_DAYS = 730;      // 달력으로 고를 수 있는 과거 날짜는 제한 없음. 데모 데이터만 2년치를 만들어 둠 (그 앞은 데이터가 없어 막아 둠)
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
  { const n = 10 - FRAMES.filter((f) => f.type === 'fixed').length; for (let i = 1; i <= n; i++) FRAMES.push({ id: (MEDIA === 'g' ? 'gf' : 'kf') + '-demo' + i, media: MEDIA, type: 'fixed', name: '데모 프레임 ' + i, code: (MEDIA === 'g' ? 'GF00' : 'KF00') + (20 + i), state: 'live', tiny: i === n }); }   // [데모] 상품 고정은 데모 프레임을 채워 10개로 (표 · 스크롤 모양 확인용). 마지막 하나는 송출이 아주 적음 (표본 적음 예시)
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
  // 당월 1일 (DATES 칸 번호)
  const MONTH_START = (() => { const d = new Date(today); d.setDate(1); return Math.round((d - DATES[0]) / 86400000); })();
  // 전월: 지난달 1일 ~ 말일 (DATES 칸 번호)
  const PREV_MONTH = (() => { const d = new Date(today.getFullYear(), today.getMonth() - 1, 1); return { start: Math.round((d - DATES[0]) / 86400000), end: MONTH_START - 1 }; })();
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
    const baseImp = { fixed: 300000, auto: 600000, np: 150000 }[f.type] * (f.media === 'k' ? 2.5 : 1) * (0.6 + r() * 0.9) * (f.tiny ? (f.media === 'k' ? 0.008 : 0.02) : 1);   // tiny: 하루 6천 안팎 (전일은 표본 적음, 7일 합치면 넘음. Kakao 는 기본이 커서 더 줄임)   // 하루 송출 7자리 (Kakao 는 프레임이 적어 더 크게)
    // 실제 데이터 수준 (SSP 플랫폼 요약 기준): CTR 0.1 ~ 0.45%, 1,000회당 소진 250 ~ 550원, 매체피 = 소진의 45 ~ 75% (수익률 25 ~ 55%), 세션 ROAS 300 ~ 1,100%
    const baseCtr = 0.0012 + r() * 0.003;
    const baseRoas = 3 + r() * 8;
    const cpm = 250 + r() * 300;
    const feeRate = 0.45 + r() * 0.3;
    const trend = (r() - 0.45) * 0.006;
    FULL[f.id] = DATES.map((d, i) => {
      if (f.state === 'paused' && i >= T - 6) return ZERO;   // 송출 중지: 최근 7일 송출 없음
      const week = [0.82, 1.04, 1.06, 1.05, 1.03, 1.0, 0.86][d.getDay()];
      const imp = Math.round(baseImp * week * (1 + trend * Math.max(-60, i - (T - 60))) * (0.88 + r() * 0.24));   // 추세는 최근 120일만 (2년치로 늘려도 숫자가 음수로 가지 않게, 그 앞은 평평)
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
  const won = (v) => (v == null ? '-' : `${n0(v)}원`);   // 소진 금액: 숫자 뒤에 원
  const fmt = { imp: n0, clk: n0, ctr: (v) => (v == null ? '-' : `${v.toFixed(2)}%`), roas: (v) => (v == null ? '-' : `${n0(v)}%`), roi: (v) => (v == null ? '-' : `${n0(v)}%`), delta: (v) => (v == null ? '-' : `<span class="pf_delta${v > 0 ? ' is_up' : v < 0 ? ' is_down' : ''}">${v > 0 ? '▲' : v < 0 ? '▼' : ''} ${Math.abs(v).toFixed(1)}%</span>`) };
  const md = (d) => `${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
  const syncTh1 = (tbl) => { const h = tbl?.tHead?.rows[0]?.getBoundingClientRect().height; if (h) tbl.style.setProperty('--th1', `${h}px`); };   // 두 줄 머리: 둘째 줄 고정(top) 위치를 첫 줄 실제 높이로
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // 표본 적음 · ? 설명 (광고주 맞춤 성과와 같은 기준 · 모양): 기간 송출 1만 회 미만이면 CTR 이 크게 튈 수 있어 태그만 붙이고 빼지는 않음. 줄 단위(광고주 · 사이즈 조합)면 줄에, 칸 단위(기간 · 지면 · 사이즈 칸)면 그 칸에
  const MIN_IMP = 10000;
  const isLow = (t) => t.imp > 0 && t.imp < MIN_IMP;
  const qMark = (t) => `<i class="pc_q" data-tip="${t}" aria-label="${t}">?</i>`;   // 제목 · 태그 · 머리 옆 ? 동그라미 (마우스 올리면 common.js 가 흰 카드 툴팁)
  const lowTag = `<span class="pc_low">표본 적음${qMark('기간 송출 1만 회 미만이라 CTR 이 크게 튈 수 있어요. 빼지 않고 똑같이 셈해요')}</span>`;
  const lowIf = (t) => (isLow(t) ? lowTag : '');
  const lowCls = (t) => (isLow(t) ? ' is_low' : '');

  /* ---------- 상태 ---------- */
  // 페이지 종류 (body data-view): frame 프레임별 성과(CTR 순위 · 시간대 · 일별 추이 · 표 · 지면 · 광고주별 순위) · size 사이즈별 성과
  const VIEW = document.body.dataset.view;
  // 처음 기간: 최근 30일
  const state = { start: VIEW === 'size' ? Y - 29 : Math.min(MONTH_START, Y), end: Y, type: VIEW === 'size' ? 'fixed' : 'all', q: '', sort: { key: 'd30:imp', dir: 'desc' } };   // 지정 구간 처음 값: 프레임별은 당월 (최근 30일 칸과 안 겹치게), 사이즈별은 최근 30일 · 프레임별 표 처음 정렬: 최근 30일 송출 많은 순
  const len = () => state.end - state.start + 1;
  const visible = () => {
    const q = norm(state.q);
    return FRAMES.filter((f) => (state.type === 'all' || catOf(f) === state.type)
      && (!q || norm(`${f.name} ${f.code} ${f.sub ?? ''}`).includes(q)));
  };

  /* ---------- 프레임별 표: 기간을 나눠 한 줄에 ----------
     전일 · 최근 7일 · 최근 30일 · 지정 구간(달력) 마다 (당일은 하루가 안 끝나 뺌) 송출 수 · 클릭 수 · ROAS · CTR
     같은 유형 안에서 기간마다 CTR 1위 굵게. 칸 머리를 누르면 그 기간 · 지표로 정렬 */
  // 기간 4묶음 색 구분 (전일 하늘 · 7일 민트 · 30일 피치 · 지정 구간 라벤더): 칸마다 data-pg(0~3), 묶음 첫 칸엔 pf_pg_first
  const tagPeriods = (t) => {
    if (!t?.tHead) return;
    const [h1, h2] = t.tHead.rows;
    h1?.querySelectorAll('th.pf_pg').forEach((c, i) => { c.dataset.pg = i; });
    if (h2) [...h2.cells].forEach((c, i) => { c.dataset.pg = Math.floor(i / 4); c.classList.toggle('pf_pg_first', i % 4 === 0); });
    for (const tb of t.tBodies) for (const r of tb.rows) [...r.cells].forEach((c, i) => { if (i < 2 || c.colSpan > 1) return; c.dataset.pg = Math.floor((i - 2) / 4); c.classList.toggle('pf_pg_first', (i - 2) % 4 === 0); });
  };
  const rowsBox = $('[data-rows]');
  const totalBox = $('[data-total]');
  const headBox = $('[data-head]');
  const PERIODS = () => [
    ['yday', '전일', Y, Y, md(DATES[Y])],
    ['d7', '최근 7일', Y - 6, Y, `${md(DATES[Y - 6])}~${md(DATES[Y])}`],
    ['d30', '최근 30일', Y - 29, Y, `${md(DATES[Y - 29])}~${md(DATES[Y])}`],
    ['range', '지정 구간', state.start, state.end, state.start === state.end ? md(DATES[state.start]) : `${md(DATES[state.start])}~${md(DATES[state.end])}`],
  ];
  // 프레임 미리보기 눈 아이콘 (누르면 common.js 미리보기 모달) — 상품 오토 · 비상품은 사이즈 직접 넣기도
  const pvBtn = (f) => `<button type="button" class="pf_pv" data-preview-sizes="${SIZES.join(',')}"${f.type === 'fixed' ? '' : ' data-preview-custom'} aria-label="${esc(label(f))} 미리보기" title="미리보기"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6"/><path d="M20 4l-8.5 8.5"/><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/></svg></button>`;
  const statOf = (id, a, b) => rate(sum(Array.from({ length: b - a + 1 }, (_, n) => dayTotal(id, a + n))));
  const dateInput = $('[data-date]');   // 지정 구간 달력이 붙는 입력칸 (프레임별: 안 보이고 표 머리 날짜 버튼으로 엶)
  const tblTabsBox = $('[data-tbl-tabs]');
  let tblTab = null;   // 프레임별 표 유형 탭 (상품 고정 · 상품 오토 웹·모바일 · 상품 오토 앱 · 비상품)
  tblTabsBox?.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-tbl-tab]');
    if (b && b.dataset.tblTab !== tblTab) { tblTab = b.dataset.tblTab; render(); }
  });
  const renderTable = (all) => {
    let list = all;
    if (tblTabsBox) {
      const tabs = CATS.map(([k, n]) => [k, n, all.filter((f) => catOf(f) === k).length]).filter((x) => x[2]);
      if (!tabs.some(([k]) => k === tblTab)) tblTab = tabs[0]?.[0] ?? null;
      tblTabsBox.innerHTML = tabs.map(([k, n, c]) => `<button type="button" data-tbl-tab="${k}" aria-pressed="${k === tblTab}">${n}<small>${c}</small></button>`).join('');
      list = all.filter((f) => catOf(f) === tblTab);
    }
    const ps = PERIODS();
    // 머리 두 줄: 기간 · (송출 수 | 클릭 수 | ROAS | CTR)
    const sortBtn = (key, text) => `<button type="button" class="pf_sort" data-sort="${key}" data-dir="${state.sort.key === key ? state.sort.dir : ''}">${text}</button>`;
    headBox.innerHTML = `<tr><th scope="col" rowspan="2">${sortBtn('name', '프레임')}</th><th scope="col" rowspan="2" class="pf_state_col">현재 상태</th>${ps.map(([k, name, , , sub]) => `<th scope="colgroup" colspan="4" class="pf_pg${k === 'range' ? ' is_range' : ''}">${name}${k === 'range' && dateInput ? `<button type="button" class="pf_range_pick" data-range-pick aria-label="지정 구간 날짜 고르기 (지금 ${sub})"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>${sub}</button>` : `<small>${sub}</small>`}</th>`).join('')}</tr>
      <tr>${ps.map(([k]) => `<th scope="col" class="ta_r pf_pg_sub${k === 'range' ? ' is_range' : ''}">${sortBtn(`${k}:imp`, '송출 수')}</th><th scope="col" class="ta_r pf_pg_sub${k === 'range' ? ' is_range' : ''}">${sortBtn(`${k}:clk`, '클릭 수')}</th><th scope="col" class="ta_r pf_pg_sub${k === 'range' ? ' is_range' : ''}">${sortBtn(`${k}:roas`, '세션 ROAS')}</th><th scope="col" class="ta_r pf_pg_sub${k === 'range' ? ' is_range' : ''}">${sortBtn(`${k}:ctr`, 'CTR')}</th>`).join('')}</tr>`;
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
      const rk = best && x.ctr != null && x.ctr > 0 ? best[k].indexOf(x.ctr) + 1 : 0;   // 탭 안 CTR 순위 (같은 값은 같은 순위)
      const rkTag = rk && rk <= 3 ? `<span class="pc_ctr_rank is_${rk}">${rk}위</span>` : '';   // 1 · 2 · 3위만 배지 (1위 진하게 · 2 · 3위 연하게), 4위 아래는 없음
      return `<td class="num pf_p_imp${k === 'range' ? ' is_range' : ''}">${fmt.imp(x.imp)}</td><td class="num${k === 'range' ? ' is_range' : ''}">${fmt.clk(x.clk)}</td><td class="num${k === 'range' ? ' is_range' : ''}">${fmt.roas(x.roas)}</td><td class="num${k === 'range' ? ' is_range' : ''}${rk === 1 ? ' is_best' : rk && rk <= 3 ? ' is_top3' : ''}${bold ? ' is_sum' : lowCls(x)}">${bold ? '' : lowIf(x)}${rkTag}${fmt.ctr(x.ctr)}</td>`;   // 기간 송출 1만 회 미만 칸: 표본 적음 태그 + 칸 흐리게
    }).join('');
    const rowHtml = (r, best) => `<tr>
        <td><div class="pf_name"><b>${esc(r.f.name)}</b>${state.type === 'all' || tblTabsBox ? '' : `<span class="pf_type">${TYPE_NAME[r.f.type]}${r.f.sub ? ` · ${r.f.sub}` : ''}</span>`}${pvBtn(r.f)}</div></td>
        <td class="pf_state_col"><span class="pf_state ${r.f.state === 'live' ? 'is_live' : ''}"><i aria-hidden="true"></i>${r.f.state === 'live' ? '송출 중' : '송출 중지'}</span></td>
        ${cells(r.s, best)}
      </tr>`;
    const sumOf = (rs) => Object.fromEntries(ps.map(([k]) => [k, rate(sum(rs.map((r) => r.s[k])))]));
    const bestOf = (rs) => (rs.length ? Object.fromEntries(ps.map(([k]) => [k, [...new Set(rs.map((r) => r.s[k].ctr).filter((v) => v != null && v > 0))].sort((a, b) => b - a)])) : null);   // 기간마다 CTR 높은 순 (순위용)
    let html = '';
    const groups = state.type === 'all' && !tblTabsBox ? CATS.map(([k, name]) => [name, rows.filter((r) => catOf(r.f) === k)]).filter(([, g]) => g.length) : [[null, rows]];
    for (const [name, g] of groups) {
      const best = bestOf(g);
      if (name) html += `<tr class="pf_group"><td>${name} <small>${g.length}개</small></td><td></td>${cells(sumOf(g), null, true)}</tr>`;
      html += g.map((r) => rowHtml(r, best)).join('');
    }
    const totalRow = rows.length ? `<tr class="pf_sum_top"><td>합계 (${rows.length}개)</td><td></td>${cells(sumOf(rows), null, true)}</tr>` : '';
    if (tblTabsBox) {   // 프레임별 표: 합계는 머리 바로 아래 줄 (스크롤해도 고정)
      rowsBox.innerHTML = totalRow + (html || `<tr class="empty"><td colspan="${2 + ps.length * 4}">조건에 맞는 프레임이 없습니다.</td></tr>`);
      if (totalBox) totalBox.innerHTML = '';
      tagPeriods(headBox.closest('table'));
      const hr = headBox.rows;   // 고정 위치: 머리 첫 줄 높이 · 둘째 줄까지 높이
      const wrap = headBox.closest('.pf_tbl_wrap');
      wrap.style.setProperty('--h1', `${hr[0].offsetHeight}px`);
      wrap.style.setProperty('--h2', `${hr[0].offsetHeight + hr[1].offsetHeight}px`);
    } else {
      rowsBox.innerHTML = html || `<tr class="empty"><td colspan="${2 + ps.length * 4}">조건에 맞는 프레임이 없습니다.</td></tr>`;
      totalBox.innerHTML = rows.length ? `<tr><td>합계 (${rows.length}개)</td><td></td>${cells(sumOf(rows), null, true)}</tr>` : '';
    }
  };
  // 정렬: 머리가 다시 그려지므로 머리 전체에 한 번만
  headBox?.addEventListener('click', (ev) => {
    const b = ev.target.closest('.pf_sort');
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
    if (state.start === Math.min(MONTH_START, Y) && state.end === Y) return 'month';   // 당월 1일 ~ 전일 (광고주 맞춤과 같음)
    if (state.start === PREV_MONTH.start && state.end === PREV_MONTH.end) return 'prevMonth';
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
    const raw = SIZES.map((s) => ({ s, share: 0.3 + r() * (s === '300x250' || s === '728x90' ? 2 : 1), ctrMul: 0.6 + r() * 0.9, roasMul: 0.7 + r() * 0.6 }));
    const shareSum = raw.reduce((a, x) => a + x.share, 0);
    const clkSum = raw.reduce((a, x) => a + (x.share / shareSum) * x.ctrMul, 0);
    const revSum = raw.reduce((a, x) => a + (x.share / shareSum) * x.roasMul, 0);
    const out = Object.fromEntries(raw.map((x) => [x.s, { imp: x.share / shareSum, clk: ((x.share / shareSum) * x.ctrMul) / clkSum, rev: ((x.share / shareSum) * x.roasMul) / revSum }]));
    splitCache.set(id, out);
    return out;
  };
  const sizeStat = (id, size, a, b) => {
    const t = sum(Array.from({ length: b - a + 1 }, (_, n) => dayTotal(id, a + n)));
    const k = splitOf(id)[size];
    return rate({ imp: Math.round(t.imp * k.imp), clk: Math.round(t.clk * k.clk), cost: Math.round(t.cost * k.imp), fee: Math.round(t.fee * k.imp), rev: Math.round(t.rev * k.rev) });
  };
  const chevBtn = (open, name) => `<button type="button" class="pf_dim_toggle" aria-expanded="${open}" aria-label="${name}"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>`;
  const sizeRankBox = $('[data-size-rank]');
  const sizeGrid = $('[data-size-grid]');
  // 앞 두 칸 다음 합계 칸들 왼쪽 고정 위치 (사이즈별 비교 · 나간 지면 · 일별 추이 같이 씀). 칸 폭이 바뀌면 다시 잼 (글꼴이 늦게 뜨면 표 폭은 그대로여도 칸 폭이 달라져 합계 앞에 틈이 생김)
  // 둘째 칸(송출 프레임)의 고정 위치도 첫 칸 실제 폭으로 맞춤: CSS 의 110px 은 첫 칸 기본 폭이라, 글꼴 때문에 첫 칸이 더 넓어지면 가로 스크롤 때 둘째 칸이 첫 칸에 겹치고 합산 앞에 그만큼 빈 칸이 생김
  const stickSum = (tbody) => {
    const r0 = tbody?.rows[0];
    if (!r0 || r0.cells.length < 3) return;
    const cells = [...r0.querySelectorAll('.pf_trend_sum')];
    if (!cells.length) return;
    const tbl = tbody.closest('table');
    const w0 = r0.cells[0].getBoundingClientRect().width;
    for (const c of tbl.querySelectorAll('.pf_trend_on_col')) c.style.left = `${w0}px`;
    const lefts = [];
    let x = w0 + r0.cells[1].getBoundingClientRect().width;
    cells.forEach((c) => { lefts.push(x); x += c.getBoundingClientRect().width; });
    for (const c of tbl.querySelectorAll('.pf_trend_sum')) c.style.left = `${lefts[Number(c.dataset.sc)]}px`;
    // 표를 다시 그리면 칸도 새로 생기므로 새 칸을 지켜봄
    if (!stickWatch.has(tbody)) stickWatch.set(tbody, new ResizeObserver(() => stickSum(tbody)));
    const ro = stickWatch.get(tbody), now = [r0.cells[0], r0.cells[1], ...cells];
    if (ro.first !== now[0]) { ro.disconnect(); ro.first = now[0]; now.forEach((c) => ro.observe(c)); }
  };
  const stickWatch = new WeakMap();   // 표 본문 → 칸 폭을 지켜보는 ResizeObserver
  const SC_COLORS = ['#4F93F2', '#A994F2', '#3DBE9C', '#EC86B2', '#F2A93B', '#6B7A99'];   // 일별 추이와 같은 색
  // 프레임 칩 색: 앞 20개는 정해 둔 색 (앞 6개 = 일별 추이 색), 그 뒤는 알아서 만듦 (색상환을 황금각만큼 돌려 겹치지 않게, 파스텔 · 보라 쪽은 건너뜀). 고르는 개수 제한 없음
  const PLACE_COLORS = [...SC_COLORS, '#5BB8E8', '#F08A8A', '#8CC665', '#9C7BE0', '#E3B94A', '#4DB6AC', '#F39BC4', '#7F8FD6', '#FFA866', '#6FA8DC', '#B07CC6', '#A8927F', '#93A9B8', '#C9C35A'];
  const placeHue = (i) => { const h = Math.round((i * 137.508 + 20) % 360); return h >= 255 && h <= 320 ? (h + 75) % 360 : h; };
  const placeColor = (i) => PLACE_COLORS[i] ?? `hsl(${placeHue(i)} 62% ${66 + (i % 3) * 4}%)`;
  const nextPlaceColor = (used) => { let i = 0; while (used.has(placeColor(i))) i++; return placeColor(i); };
  const sizeCmp = { picked: null };
  const sizeOn = new Map();   // 사이즈 → 기간 안 그 사이즈로 송출된 프레임 (송출 프레임 칸 툴팁용)
  // 머리 정렬 (위아래): rank 사이즈 순위 표 (기본 순위 = CTR 높은 순) · grid 사이즈 × 프레임 표 (기본 사이즈 목록 순)
  const sizeSort = { rank: { key: 'rank', dir: 'asc' }, grid: { key: null, dir: 'asc' }, splace: { key: 'all:imp', dir: 'desc' } };   // 지면별 · 광고주별 판은 dplace · dadv 를 판마다 넣음
  const TEXT_KEYS = ['rank', 'size', 'frame', 'name', 'tag'];   // 처음 누르면 오름차순 (나머지 숫자는 큰 순부터)
  const sBtn = (g, key, text) => `<button type="button" class="pf_sort" data-ssort="${g}" data-key="${key}" data-dir="${sizeSort[g].key === key ? sizeSort[g].dir : ''}">${text}</button>`;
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
  // 사이즈 × 프레임: 고른 프레임 (id → 색). 칩은 고른 기간에 송출된 프레임만
  $('[data-sc-pick]')?.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-sc-frame]');
    if (!b) return;
    const pk = sizeCmp.picked;
    const id = b.dataset.scFrame;
    if (pk.has(id)) pk.delete(id);
    else {
      pk.set(id, nextPlaceColor(new Set(pk.values())));
    }
    render();
  });
  /* 사이즈별 비교 표 · 나간 지면 표가 같이 쓰는 칸 (송출 수 · 클릭 수 · 세션 ROAS · CTR) */
  const SIZE_COLS = [['imp', '송출 수'], ['clk', '클릭 수'], ['roas', '세션 ROAS'], ['ctr', 'CTR']];
  // 전체 칸은 하늘 바탕 (is_range) · 왼쪽 고정 (pf_trend_sum, 위치는 stickSum 이 넣음)
  const allCls = (i) => ` is_range pf_trend_sum${i === 3 ? ' is_last' : ''}`;
  const subThs = (g, id) => SIZE_COLS.map(([k, t], i) => `<th scope="col" class="ta_r pf_pg_sub${id === 'all' ? `${allCls(i)}" data-sc="${i}` : ''}">${sBtn(g, `${id}:${k}`, t)}</th>`).join('');
  const frameThs = (frames, pk) => frames.map((f) => `<th scope="colgroup" colspan="4" class="pf_pg"><span class="pf_trend_th"><i style="background:${pk.get(f.id)}"></i>${esc(label(f))}</span></th>`).join('');
  // 머리 두 줄: 앞 두 칸(first, second)은 표마다 다름
  const sizeHead = (g, first, second, frames, pk) => `<tr><th scope="col" rowspan="2">${first}</th>${second}<th scope="colgroup" colspan="4" class="pf_pg is_range pf_trend_sum is_last" data-sc="0">전체 (상품 고정 합계)</th>${frameThs(frames, pk)}</tr>
      <tr>${subThs(g, 'all')}${frames.map((f) => subThs(g, f.id)).join('')}</tr>`;
  const allTds = (x) => SIZE_COLS.map(([k], i) => `<td class="num${i === 0 ? ' pf_trend_imp' : ''}${i === 3 ? ` is_sum${lowCls(x)}` : ''}${allCls(i)}" data-sc="${i}">${i === 3 ? lowIf(x) : ''}${fmt[k](x[k])}</td>`).join('');
  // 고른 프레임끼리 CTR 순위 (같은 값은 같은 순위, 송출 없는 칸은 0). 프레임이 2개 이상일 때만 배지 — 프레임별 성과 표와 같은 모양
  const frameTds = (xs) => {
    const ranked = (x) => x.imp > 0 && x.ctr > 0;
    const order = [...new Set(xs.filter(ranked).map((x) => x.ctr))].sort((a, b) => b - a);
    return xs.map((x) => {
      const rk = xs.length > 1 && ranked(x) ? order.indexOf(x.ctr) + 1 : 0;
      return `<td class="num pf_trend_imp">${fmt.imp(x.imp)}</td><td class="num">${fmt.clk(x.clk)}</td><td class="num">${fmt.roas(x.roas)}</td><td class="num${rk === 1 ? ' is_best' : rk && rk <= 3 ? ' is_top3' : ''}${lowCls(x)}">${lowIf(x)}${rk && rk <= 3 ? `<span class="pc_ctr_rank is_${rk}">${rk}위</span>` : ''}${fmt.ctr(x.ctr)}</td>`;
    }).join('');
  };
  const statTds = (x, frames) => allTds(x.all) + frameTds(frames.map((f) => x.byFrame.find((b) => b.f === f)));
  // 고른 프레임을 빼서 그 칸으로 정렬할 수 없으면 처음 순서로
  const keepSort = (g, pk, first) => { const id = sizeSort[g].key?.split(':'); if (id?.[1] && id[0] !== 'all' && !pk.has(id[0])) sizeSort[g] = first; };

  /* 사이즈별 나간 지면: 고른 사이즈 하나가 어느 지면에 얼마나 나갔는지. 비교할 프레임은 위 비교 표와 같음
     [개발] 프레임 × 사이즈 × 지면 단위 숫자가 필요함. splitPlaces 를 API 값으로 바꾸면 됨 (지금은 사이즈 숫자를 지면으로 나눈 예시, 합은 사이즈 숫자와 같음) */
  const MOBILE_SIZES = ['300x250', '336x280', '250x250', '200x200', '320x50', '320x100', '300x100'];
  const splitPlaces = (p) => {
    const rows = DIMS.place.items.filter(([name, tag]) => (tag === 'PC 웹' || MOBILE_SIZES.includes(p.s)) && seeded(`${p.s}:${name}`)() < 0.62)
      .map(([name, tag]) => ({ name, tag, w: 0.08 + seeded(`${name}:${p.s}`)() ** 3, byFrame: [] }));
    for (const x of p.byFrame) {
      const part = rows.map((d) => { const r = seeded(`${x.f.id}:${p.s}:${d.name}`); const imp = r() < 0.12 ? 0 : d.w * (0.6 + r() * 0.8); return { imp, clk: imp * (0.55 + r() * 0.9), rev: imp * (0.7 + r() * 0.6) }; });
      const t = part.reduce((a, v) => ({ imp: a.imp + v.imp, clk: a.clk + v.clk, rev: a.rev + v.rev }), { imp: 0, clk: 0, rev: 0 });
      rows.forEach((d, i) => { const v = part[i]; d.byFrame.push({ f: x.f, ...rate({ ...ZERO, imp: Math.round(x.imp * v.imp / t.imp), clk: Math.round(x.clk * v.clk / t.clk), cost: Math.round(x.cost * v.imp / t.imp), rev: Math.round(x.rev * v.rev / t.rev) }) }); });
    }
    return rows.map((d) => { const all = rate(sum(d.byFrame)); return { ...d, all, share: (all.imp / p.all.imp) * 100 }; }).filter((d) => d.all.imp > 0);
  };
  const placeBox = $('[data-sp-rows]');
  let placeSize = null;   // 비교 표에서 누른 사이즈 (처음엔 없음 → 지면 표 숨김)
  const renderSizePlace = ({ per, frames, pk }) => {
    const p = per.find((x) => x.s === placeSize && x.all.imp > 0);
    $('[data-sp]').hidden = !p;
    if (!p) return;
    keepSort('splace', pk, { key: 'all:imp', dir: 'desc' });
    const places = splitPlaces(p);
    const max = Math.max(...places.map((d) => d.share));
    $('[data-sp-size]').textContent = p.s;
    $('[data-sp-count]').textContent = `${places.length}곳`;
    const head = $('[data-sp-head]');
    head.innerHTML = sizeHead('splace', sBtn('splace', 'name', '지면'), `<th scope="col" rowspan="2" class="pf_sp_share pf_trend_on_col">${sBtn('splace', 'share', '송출 비중')}</th>`, frames, pk);
    syncTh1(head.closest('table'));
    const rows = sortBy(places, sizeSort.splace, (d, k) => {
      const [id, m] = k.split(':');
      return !m ? d[k] : id === 'all' ? d.all[m] : d.byFrame.find((x) => x.f.id === id)[m];
    });
    placeBox.innerHTML = rows.map((d) => `<tr><td><b>${esc(d.name)}</b><small>${d.tag}</small></td><td class="pf_sp_share pf_trend_on_col"><div><i><i style="width:${(d.share / max) * 100}%"></i></i>${d.share.toFixed(1)}%</div></td>${statTds(d, frames)}</tr>`).join('');
    stickSum(placeBox);
  };
  // 비교 표의 사이즈 줄을 누르면 (줄 전체) 아래에 그 사이즈 지면 표. 다시 누르거나 닫기면 숨김
  const openPlace = (size) => {
    placeSize = size;
    renderSizes(sizeList);
    if (!size) return;
    placeBox.closest('.pf_tbl_wrap').scrollTop = 0;
    $('[data-sp]').scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  sizeGrid?.addEventListener('click', (ev) => {
    const size = ev.target.closest('[data-size-frames]') ? null : ev.target.closest('[data-sp-open]')?.dataset.spOpen;
    if (!size) return;
    openPlace(size === placeSize ? null : size);
    sizeGrid.querySelector(`[data-sp-open="${size}"] .pf_dim_toggle`).focus({ preventScroll: true });
  });
  $('[data-sp-close]')?.addEventListener('click', () => openPlace(null));
  let sizeList = null;   // 사이즈 줄을 누르면 같은 프레임으로 다시 그림
  const renderSizes = (list) => {
    sizeList = list;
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
    $('[data-size-rank-cols]').innerHTML = '<col class="c_rank"><col class="c_size"><col><col class="c_num"><col class="c_num"><col class="c_num"><col class="c_ctr">';
    $('[data-size-rank-head]').innerHTML = `<tr><th scope="col" class="ta_c">${sBtn('rank', 'rank', '순위')}</th><th scope="col">${sBtn('rank', 'size', '사이즈')}</th><th scope="col">${sBtn('rank', 'frame', '프레임')}</th><th scope="col" class="ta_r">${sBtn('rank', 'imp', '송출 수')}</th><th scope="col" class="ta_r">${sBtn('rank', 'clk', '클릭 수')}</th><th scope="col" class="ta_r">${sBtn('rank', 'roas', '세션 ROAS')}</th><th scope="col" class="ta_r">${sBtn('rank', 'ctr', `CTR${qMark('1 · 2 · 3위 배지 = 그 기간 상품 고정 프레임 × 사이즈 조합 전체의 CTR 순위 (1위 칸은 연노랑, 전체 순위는 왼쪽 순위 칸)')}`)}</th></tr>`;
    const rows = sortBy(base, sizeSort.rank, (r, k) => (k === 'size' ? r.s : k === 'frame' ? (r.f ? nameOf(r.f) : '') : r[k]));
    sizeRankBox.innerHTML = rows.map((r) => `<tr${isLow(r) ? ' class="is_low"' : ''}>
        <td class="ta_c">${r.rank}</td>
        <td><span class="pf_size">${r.s}</span></td>
        <td>${r.f ? `<div class="pf_name"><span>${esc(nameOf(r.f))}</span>${pvBtn(r.f)}${r.f.state === 'live' ? '' : '<small>송출 중지</small>'}</div>` : '-'}</td>
        <td class="num">${fmt.imp(r.imp)}</td>
        <td class="num">${fmt.clk(r.clk)}</td>
        <td class="num">${fmt.roas(r.roas)}</td>
        <td class="num${r.rank === 1 ? ' is_best' : r.rank <= 3 ? ' is_top3' : ''}">${lowIf(r)}${r.rank <= 3 ? `<span class="pc_ctr_rank is_${r.rank}">${r.rank}위</span>` : ''}${fmt.ctr(r.ctr)}</td>
      </tr>`).join('') || '<tr class="empty"><td colspan="7">송출이 없습니다.</td></tr>';
    // 2) 사이즈 × 프레임 (일별 추이 표처럼): 프레임 칩에서 골라 비교 (개수 제한 없음). 칩은 기간 안 송출된 프레임만 (고른 프레임도 송출 없으면 숨김, 기간을 바꾸면 다시 보임)
    const pk = sizeCmp.picked ??= new Map(fixed.filter((f) => f.state === 'live').slice(0, 3).map((f, i) => [f.id, SC_COLORS[i]]));
    const sent = (f) => per.some((p) => p.byFrame.some((x) => x.f === f && x.imp > 0));
    $('[data-sc-pick]').innerHTML = `<div class="pf_trend_group">${fixed.filter(sent).map((f) => {
      const c = pk.get(f.id);
      return `<span class="pf_trend_chip${c ? ' is_on' : ''}"${c ? ` style="--c:${c}"` : ''}><button type="button" data-sc-frame="${f.id}" aria-pressed="${!!c}"><i aria-hidden="true"></i>${esc(nameOf(f))}${f.state === 'live' ? '' : '<em class="pf_trend_off">송출 중지</em>'}</button>${pvBtn(f)}</span>`;
    }).join('') || '<span class="pf_trend_none">기간 안에 송출된 프레임이 없어요</span>'}</div>`;
    const frames = fixed.filter((f) => pk.has(f.id) && sent(f));
    keepSort('grid', pk, { key: null, dir: 'asc' });
    const head = $('[data-size-head]');
    head.innerHTML = sizeHead('grid', sBtn('grid', 'size', '사이즈'), `<th scope="col" rowspan="2" class="pf_trend_on_col">${sBtn('grid', 'on', '송출 프레임')}</th>`, frames, pk);
    syncTh1(head.closest('table'));
    const gridRows = sortBy(per, sizeSort.grid, (p, k) => {
      if (k === 'size') return p.s;
      if (k === 'on') return p.byFrame.filter((x) => x.imp > 0).length;
      const [id, m] = k.split(':');
      return id === 'all' ? p.all[m] : p.byFrame.find((x) => x.f.id === id)?.[m];
    });
    sizeGrid.innerHTML = gridRows.map((p) => {
      const onList = p.byFrame.filter((x) => x.imp > 0).sort((a, b) => b.imp - a.imp);
      sizeOn.set(p.s, onList);
      const on = onList.length;
      const sent = p.all.imp > 0;   // 송출 없는 사이즈는 지면도 없어 누를 수 없음
      const open = sent && p.s === placeSize;
      const chev = sent ? chevBtn(open, `${p.s} 나간 지면 보기`) : '<span class="pc_toggle_gap" aria-hidden="true"></span>';
      return `<tr${sent ? ` class="pf_size_row${open ? ' is_open' : ''}" data-sp-open="${p.s}"` : ''}><td><div class="pf_size_cell">${chev}<span class="pf_size">${p.s}</span></div></td><td class="pf_trend_on_col"><button type="button" class="pf_trend_on" data-size-frames="${p.s}">${on}개</button></td>${statTds(p, frames)}</tr>`;   // 사이즈 칸 송출 1만 회 미만: 표본 적음
    }).join('');
    stickSum(sizeGrid);
    renderSizePlace({ per, frames, pk });
  };

  /* ---------- 지면별 프레임 비교 · 광고주별 프레임 효율 · 카테고리별 프레임 효율 (전체 프레임, 판 세 개 · 기간은 판마다 따로) ----------
     [개발] 지면 · 광고주 숫자도 지금은 예시: 프레임 숫자를 지면 · 광고주마다 나눔 (비중 · CTR · ROAS 차이 고정). 실제는 프레임 × 지면 · 프레임 × 광고주 집계
     지면별: 지면마다 전체 프레임 합계, CTR 높은 순
     광고주별: 광고주마다 전체 프레임 합계, CTR 높은 순. 줄을 누르면 그 광고주 광고가 나간 프레임 (CTR 높은 순)
               차이 = 광고주 줄은 전체 광고주 CTR 대비, 프레임 줄은 그 프레임 전체(모든 광고주) CTR 대비 → 이 광고주에게 특히 잘 맞는 프레임이 ▲
     카테고리별: 광고주별 숫자를 광고주 업종(카테고리)으로 묶음. 줄을 누르면 그 카테고리 광고주들이 나간 프레임 (CTR 높은 순) → 카테고리마다 잘 나가는 프레임 */
  // [데모] 광고주가 1,000곳일 때 화면 보기용: 이름 있는 광고주 뒤에 업종_번호 ID 를 채움
  const ADV_TOTAL = 1000;
  const ADV_FILL = [['beauty', '뷰티'], ['living', '리빙'], ['fashion', '패션'], ['food', '식품'], ['travel', '여행'], ['kids', '유아'], ['pet', '반려동물'], ['digital', '가전'], ['health', '건강'], ['book', '도서'], ['office', '사무'], ['leisure', '레저'], ['golf', '레저'], ['car', '자동차'], ['shop', '종합몰'], ['game', '게임'], ['sports', '레저'], ['home', '리빙'], ['bag', '패션'], ['shoes', '패션'], ['cos', '뷰티']];
  const withAdvFill = (named) => {
    const out = [...named];
    for (let n = 1; out.length < ADV_TOTAL; n += 1) { const [p, t] = ADV_FILL[n % ADV_FILL.length]; out.push([`${p}_${String(n).padStart(4, '0')}`, t]); }
    return out;
  };
  const DIMS = {
    place: {
      name: '지면', rankKey: 'ctr', title: '지면별 프레임 효율',   // 지면(줄) × 프레임(칸) 표, 칸 = 송출 수 · 클릭 수 · CTR 중 하나. 줄마다 1위 프레임 표시
      rankCols: [['imp', '송출 수', fmt.imp], ['clk', '클릭 수', fmt.clk], ['roas', '세션 ROAS', fmt.roas], ['roi', '수익률', fmt.roi], ['cost', '소진 금액', won], ['ctr', 'CTR', fmt.ctr]],   // 순위 기준(CTR)은 맨 오른쪽
      items: MEDIA === 'g'
        ? [['데일리뉴스', 'PC 웹'], ['스포츠365', '모바일 웹'], ['오늘의 레시피', '앱'], ['여행가자', '앱'], ['머니톡', 'PC 웹'], ['게임 광장', '모바일 웹'], ['날씨플러스', '앱'], ['쇼핑 매거진', '모바일 웹'], ['육아 일기', '앱'], ['카 리뷰', 'PC 웹'], ['웹툰 플러스', '앱'], ['헬스 노트', '모바일 웹'], ['부동산 리포트', 'PC 웹'], ['맛집 탐방', '앱'], ['영화 산책', '모바일 웹'], ['테크 리뷰', 'PC 웹'], ['반려 생활', '앱'], ['캠핑 노트', '모바일 웹'], ['패션 피드', '앱'], ['주식 레이더', 'PC 웹'], ['홈 인테리어', '모바일 웹'], ['음악 차트', '앱'], ['골프 매거진', 'PC 웹'], ['등산 클럽', '모바일 웹'], ['낚시 일지', '앱'], ['커피 노트', 'PC 웹'], ['와인 셀러', '모바일 웹'], ['독서 모임', '앱'], ['영어 공부방', 'PC 웹'], ['취업 뉴스', '모바일 웹'], ['대학 생활', '앱'], ['시니어 라이프', 'PC 웹'], ['신혼 일기', '모바일 웹'], ['인테리어 팁', '앱'], ['DIY 공방', 'PC 웹'], ['가드닝', '모바일 웹'], ['사진 갤러리', '앱'], ['야구 소식', 'PC 웹'], ['축구 소식', '모바일 웹'], ['e스포츠', '앱'], ['애니 리뷰', 'PC 웹'], ['만화 카페', '모바일 웹'], ['뮤지컬 소식', '앱'], ['공연 티켓', 'PC 웹'], ['전시 안내', '모바일 웹'], ['지역 소식', '앱'], ['교통 정보', 'PC 웹'], ['법률 상담', '모바일 웹'], ['세금 가이드', '앱'], ['보험 비교', 'PC 웹'], ['중고 장터', '모바일 웹'], ['할인 쿠폰', '앱']]
        : [['뉴스 브리핑', 'PC 웹'], ['톡톡 커뮤니티', '앱'], ['맛집 지도', '앱'], ['연예 소식', '모바일 웹'], ['머니 플러스', '앱'], ['라이프 매거진', 'PC 웹'], ['쇼핑 핫딜', '모바일 웹'], ['영화 리뷰', 'PC 웹'], ['스포츠 라이브', '앱'], ['육아 톡', '모바일 웹'], ['여행 다이어리', '앱'], ['부동산 소식', 'PC 웹'], ['게임 톡', '앱'], ['날씨 알림', '모바일 웹'], ['건강 상식', 'PC 웹'], ['웹소설 판', '앱'], ['자동차 톡', '모바일 웹'], ['요리 노트', '앱'], ['IT 소식', 'PC 웹'], ['반려 톡', '앱'], ['재테크 노트', '모바일 웹'], ['뷰티 톡', '앱'], ['골프 톡', 'PC 웹'], ['등산 일기', '모바일 웹'], ['낚시 톡', '앱'], ['카페 탐방', 'PC 웹'], ['홈 베이킹', '모바일 웹'], ['북 리뷰', '앱'], ['외국어 톡', 'PC 웹'], ['취업 톡', '모바일 웹'], ['캠퍼스 소식', '앱'], ['시니어 톡', 'PC 웹'], ['웨딩 노트', '모바일 웹'], ['살림 팁', '앱'], ['공방 이야기', 'PC 웹'], ['식물 키우기', '모바일 웹'], ['포토 톡', '앱'], ['야구 라이브', 'PC 웹'], ['축구 라이브', '모바일 웹'], ['게임 리그', '앱'], ['애니 톡', 'PC 웹'], ['웹툰 톡', '모바일 웹'], ['공연 소식', '앱'], ['티켓 알림', 'PC 웹'], ['전시 톡', '모바일 웹'], ['동네 소식', '앱'], ['출퇴근 정보', 'PC 웹'], ['생활 법률', '모바일 웹'], ['절세 노트', '앱'], ['보험 톡', 'PC 웹'], ['중고 거래', '모바일 웹'], ['쿠폰 모음', '앱']],
    },
    adv: {
      name: '광고주ID', rankKey: 'ctr', title: '광고주별 프레임 효율 (CTR 순위)',
      rankCols: [['imp', '송출 수', fmt.imp], ['clk', '클릭 수', fmt.clk], ['cost', '소진 금액', won], ['roas', '세션 ROAS', fmt.roas], ['ctr', 'CTR', fmt.ctr], ['dCtr', 'CTR 차이', null]],
      total: true,   // 맨 위 전체 합계 줄
      items: withAdvFill(MEDIA === 'g'
        ? [['harubang_cos', '뷰티'], ['moafurniture', '리빙'], ['stepupshoes', '패션'], ['foodmarket01', '식품'], ['tripon', '여행'], ['kidsland', '유아'], ['petfriends', '반려동물'], ['digitalhouse', '가전'], ['greenwellness', '건강'], ['bookstory', '도서'], ['officemall', '사무'], ['campingzone', '레저'], ['dailybag2024', '패션'], ['homecafe', '식품'], ['adv_car01', '자동차'], ['adv_shop02', '종합몰'], ['adv_golf03', '레저'], ['adv_baby04', '유아'], ['adv_tea05', '식품'], ['adv_bike06', '레저'], ['adv_lens07', '패션'], ['adv_bed08', '리빙'], ['playgame09', '게임']]
        : [['harubang_cos', '뷰티'], ['moafurniture', '리빙'], ['foodmarket01', '식품'], ['tripon', '여행'], ['petfriends', '반려동물'], ['digitalhouse', '가전'], ['greenwellness', '건강'], ['campingzone', '레저'], ['dailybag2024', '패션'], ['kidsland', '유아'], ['adv_car01', '자동차'], ['adv_shop02', '종합몰'], ['adv_golf03', '레저'], ['adv_baby04', '유아'], ['adv_tea05', '식품'], ['adv_bike06', '레저'], ['adv_lens07', '패션'], ['adv_bed08', '리빙'], ['adv_wine09', '식품'], ['adv_desk10', '사무'], ['playgame09', '게임']]),   // [데모] 광고주 1,000곳 (앞은 이름 있는 광고주, 나머지는 만든 ID)
      stateCol: true,   // 이름 옆 상태 칸 (펼친 프레임: 송출 중 · 송출 중지)
      tip: '광고주 줄 = 전체 광고주 CTR 대비 · 펼친 프레임 줄 = 그 프레임 전체(모든 광고주) CTR 대비. ▲ 이면 이 광고주에게 특히 잘 맞는 프레임',
      ctrTip: '광고주 줄 = 그 광고주 광고가 나간 모든 프레임을 더한 CTR (순위는 이 값). 펼친 프레임 줄의 n위 = 그 광고주 안에서 같은 유형끼리 CTR 순위',
    },
    // 카테고리별 프레임 효율: 광고주별과 같은 숫자(광고주 나눔)를 업종으로 묶음. 줄 = 카테고리 (광고주 수 = 기간 안 송출 있는 광고주), 펼치면 프레임 (광고주 수 = 그 프레임에 나간 광고주)
    cat: {
      name: '카테고리', rankKey: 'ctr', title: '카테고리별 프레임 효율 (CTR 순위)', src: 'adv',
      rankCols: [['frames', '광고주 수', n0], ['imp', '송출 수', fmt.imp], ['clk', '클릭 수', fmt.clk], ['cost', '소진 금액', won], ['roas', '세션 ROAS', fmt.roas], ['ctr', 'CTR', fmt.ctr], ['dCtr', 'CTR 차이', null]],
      total: true, stateCol: true,
      tip: '카테고리 줄 = 전체 CTR 대비 · 펼친 프레임 줄 = 그 프레임 전체(모든 카테고리) CTR 대비. ▲ 이면 이 카테고리에 특히 잘 맞는 프레임',
      ctrTip: '카테고리 줄 = 그 업종 광고주들이 나간 모든 프레임을 더한 CTR (순위는 이 값). 펼친 프레임 줄의 1 · 2 · 3위 배지 = 그 카테고리 안에서 같은 유형끼리 CTR 순위 (4위 아래는 배지 없음)',
    },
  };
  const diffTd = (v) => `<td class="num pf_diff${v == null || Math.abs(v) < 0.005 ? '' : v > 0 ? ' is_up' : ' is_down'}">${v == null ? '-' : Math.abs(v) < 0.005 ? '0.00%' : `${v > 0 ? '▲' : '▼'} ${Math.abs(v).toFixed(2)}%`}</td>`;
  const pageNums = (cur, last) => {   // 페이지 번호: 처음 · 지금 앞뒤 2개 · 끝 (사이는 …)
    const set = [...new Set([1, last, ...Array.from({ length: 5 }, (_, k) => cur - 2 + k)])].filter((n) => n >= 1 && n <= last).sort((x, y) => x - y);
    return set.flatMap((n, k) => (k && n - set[k - 1] > 1 ? ['…', n] : [n]));
  };
  const dimCache = new Map();
  const dayMemo = new Map();   // 프레임 하루 합 (광고주 1,000곳이라 한 번만 계산)
  const dayOf = (id, i) => { const k = `${id}:${i}`; if (!dayMemo.has(k)) dayMemo.set(k, dayTotal(id, i)); return dayMemo.get(k); };
  // 지면별 · 광고주별 · 카테고리별 기간: 일별 추이 기간(버튼 · 지정 구간)을 같이 씀 (renderTrend 가 맞춰 줌)
  const DIM_ST = { start: Y - 29, end: Y };
  // 판 하나 (key = place | adv | cat): 정렬 · 검색 · 펼침은 판마다 따로, 기간은 DIM_ST 공통
  const makeDim = (box, key) => {
    const DIM = DIMS[key];
    const src = DIM.src || key;   // 숫자를 나눈 기준 (카테고리별은 광고주별 숫자를 묶어 씀)
    const isAdv = key !== 'place';   // 줄 펼침 · 페이지 있는 판 (광고주별 · 카테고리별)
    const isCat = key === 'cat';   // 카테고리별: 광고주를 업종으로 묶음
    const ITEMS = DIMS[src].items.map(([name, tag], i) => ({ id: `${src}${i}`, name, tag }));
    const st = DIM_ST;
    const sg = `d${key}`;   // 정렬 묶음 이름 (sizeSort)
    sizeSort[sg] = { key: key === 'place' ? null : 'rank', dir: 'asc' };
    const len = () => st.end - st.start + 1;
    let q = '';   // 광고주ID 검색어 (치는 대로 표도 걸러짐)
    let pickedAdv = null;   // 목록에서 고른 광고주 id → 그 광고주만
    let page = 1;   // 광고주별 · 카테고리별: 10개씩 페이지
    const PER = 10;
    const pager = box.querySelector('[data-dim-pager]');
    let open = null;   // 펼친 광고주 (처음엔 없음)
    const splitOf = (id) => {   // 지면 · 광고주마다 { 송출 비중, 클릭 비중, 매출 비중 } — 합이 프레임 숫자와 같게 맞춤. 몇 곳은 그 프레임 송출 없음
      const ck = `${id}:${src}`;
      if (dimCache.has(ck)) return dimCache.get(ck);
      const r = seeded(ck);
      // 예시 데이터: 광고주는 업종마다 그 프레임과 맞고 안 맞음이 있음 (카테고리별 비교에 차이가 보이게)
      const tagFit = new Map();
      const fitOf = (tag) => { if (!tagFit.has(tag)) { const q = seeded(`${id}:fit:${tag}`); tagFit.set(tag, { ctr: 0.55 + q() * 1.1, roas: 0.6 + q() * 0.9 }); } return tagFit.get(tag); };
      const raw = ITEMS.map((d, i) => ({ d, share: i > 0 && r() < 0.18 ? 0 : 0.3 + r() * (i < 3 ? 2.2 : 1), ctrMul: (0.6 + r() * 0.9) * (src === 'adv' ? fitOf(d.tag).ctr : 1), roasMul: src === 'adv' ? (0.5 + r() * 1.2) * fitOf(d.tag).roas : 0.85 + r() * 0.3, feeMul: 0.85 + r() * 0.3, tr: (r() - 0.3) * 0.05 }));   // tr 하루 증감
      const s1 = raw.reduce((a, x) => a + x.share, 0);
      const s2 = raw.reduce((a, x) => a + x.share * x.ctrMul, 0);
      const s3 = raw.reduce((a, x) => a + x.share * x.roasMul, 0);
      const out = Object.fromEntries(raw.map((x) => [x.d.id, { imp: x.share / s1, clk: (x.share * x.ctrMul) / s2, rev: (x.share * x.roasMul) / s3, feeMul: x.feeMul, tr: x.tr }]));
      dimCache.set(ck, out);
      return out;
    };
    const statOf = (id, d, a, b) => {
      const k = splitOf(id)[d.id];
      const g = (i) => Math.max(0.2, 1 + k.tr * (i - Y));   // 어제 = 1 기준으로 날마다 늘거나 줆
      const t = sum(Array.from({ length: b - a + 1 }, (_, n) => { const x = dayOf(id, a + n); const m = g(a + n); return { imp: x.imp * m, clk: x.clk * m, cost: x.cost * m, fee: x.fee * m, rev: x.rev * m }; }));
      return rate({ imp: Math.round(t.imp * k.imp), clk: Math.round(t.clk * k.clk), cost: Math.round(t.cost * k.imp), fee: Math.round(t.fee * k.imp * (k.feeMul ?? 1)), rev: Math.round(t.rev * k.rev) });
    };
    const rankBox = box.querySelector('[data-dim-rank]');
    let ptype = null;   // 지면별 비교: 유형 탭 (상품 고정 · 오토 웹·모바일 · 오토 앱 · 비상품), 처음엔 프레임 있는 첫 유형
    const PLACE_TOP = 50;   // 지면은 기간 안 송출 많은 50곳만 (전체 프레임 합 기준, 탭 · 칩 바꿔도 같은 지면)
    const PLACE_COL_MIN = 190;   // 프레임 한 묶음(클릭 수 · CTR 두 칸) 최소 폭 (이보다 좁아지면 가로 스크롤)
    const PLACE_COL_MIN_LOW = 262;   // 표본 적음 태그가 든 칸이 있으면 (태그 + 순위 + CTR 이 한 줄에 들어가게)
    let shownIds = new Set();
    const PLACE_FIRST = 4;   // 처음 골라 두는 프레임 수 4개 (고르는 개수 제한은 없음)
    const pickedBy = {};   // 유형마다 고른 프레임 (id → 색, 탭 바꿔도 기억). 처음엔 그 유형 송출 중 프레임 앞에서부터 6개
    const pickedP = () => {
      if (!pickedBy[ptype]) pickedBy[ptype] = new Map(FRAMES.filter((f) => catOf(f) === ptype && f.state === 'live').slice(0, PLACE_FIRST).map((f, i) => [f.id, placeColor(i)]));
      return pickedBy[ptype];
    };
    // 지면별 프레임 비교: 줄 = 지면 (송출 많은 순), 칸 = 프레임 (유형별 묶음). 줄마다 지표 1위 프레임을 색 칸 + 1위 배지. 맨 위 합계 줄 = 프레임마다 모든 지면 합
    const renderPlace = (all) => {
      const { start, end } = st;
      // 유형 탭 (프레임 수): 고른 유형 프레임만 칸으로
      // 고른 기간에 송출된 프레임만 (탭 숫자 · 칩 · 칸 모두)
      const sentP = (fr) => { for (let i = start; i <= end; i += 1) if (dayOf(fr.id, i).imp > 0) return true; return false; };
      all = all.filter(sentP);
      const tabs = CATS.map(([k, n]) => [k, n, all.filter((fr) => catOf(fr) === k).length]).filter((x) => x[2]);
      if (!tabs.some(([k]) => k === ptype)) ptype = tabs[0]?.[0] ?? null;
      box.querySelector('[data-place-tabs]').innerHTML = tabs.map(([k, n, c]) => `<button type="button" data-place-tab="${k}" aria-pressed="${k === ptype}">${n}<small>${c}</small></button>`).join('');
      // 프레임 칩: 그 유형 프레임 전부, 고른 것은 색 점
      const mine = all.filter((fr) => catOf(fr) === ptype);
      shownIds = new Set(mine.map((fr) => fr.id));   // 칩으로 보이는 프레임 (위 검색으로 숨은 건 빼고)
      const pk = pickedP();
      box.querySelector('[data-place-pick]').innerHTML = `<div class="pf_trend_group">${mine.map((f) => {
        const c = pk.get(f.id);
        return `<span class="pf_trend_chip${c ? ' is_on' : ''}"${c ? ` style="--c:${c}"` : ''}><button type="button" data-place-frame="${f.id}" aria-pressed="${!!c}"><i aria-hidden="true"></i>${esc(f.name)}${f.state === 'live' ? '' : '<em class="pf_trend_off">송출 중지</em>'}</button>${pvBtn(f)}</span>`;
      }).join('')}</div>`;   // 고른 개수 글씨는 뺌
      const list = mine.filter((fr) => pk.has(fr.id));
      const color = (i) => pk.get(list[i].id);
      if (String(sizeSort[sg].key).startsWith('f:') && !list.some((fr) => String(sizeSort[sg].key).startsWith(`f:${fr.id}:`))) sizeSort[sg] = { key: null, dir: 'asc' };   // 다른 유형 프레임으로 정렬 중이었으면 기본으로
      // 지면 50곳: 전체 프레임(유형 · 칩과 상관없이) 송출 합이 많은 순
      const topItems = ITEMS.map((d) => ({ d, imp: sum(all.map((fr) => statOf(fr.id, d, start, end))).imp })).filter((x) => x.imp > 0).sort((a, b) => b.imp - a.imp).slice(0, PLACE_TOP).map((x) => x.d);
      const sumList = list.length ? list : mine;   // 합산: 고른 프레임을 더한 값, 하나도 안 골랐으면 그 유형 프레임 전체 (칩을 다 꺼도 지면별 합산은 보이게)
      const rows = topItems.map((d) => {
        const cells = list.map((fr) => statOf(fr.id, d, start, end));
        return { d, cells, all: rate(sum(sumList.map((fr) => statOf(fr.id, d, start, end)))) };
      }).filter((r) => r.all.imp > 0);
      const bestOf = (cells) => {   // 지면마다 CTR 순위 (송출 없는 칸은 0, 같은 값은 같은 순위)
        const vals = [...new Set(cells.filter((c) => c.imp > 0 && c.ctr != null).map((c) => c.ctr))].sort((a, b) => b - a);
        return cells.map((c) => (c.imp > 0 && c.ctr != null ? vals.indexOf(c.ctr) + 1 : 0));
      };
      for (const r of rows) r.best = bestOf(r.cells);
      const totCells = list.map((_, i) => rate(sum(rows.map((r) => r.cells[i]))));
      // 머리: 지면 · 프레임마다 (색 막대 · 이름 · 미리보기) 아래 클릭 수 · CTR 두 칸 (송출 많은 지면 50곳이라 송출 수는 없음)
      box.querySelector('[data-dim-cols]').innerHTML = `<col class="c_dim"><col class="c_pf c_pf_clk"><col class="c_pf_sumctr">${list.map(() => '<col class="c_pf c_pf_clk"><col class="c_pf c_pf_ctr">').join('')}`;   // 클릭 수 칸은 좁게 고정, CTR 칸이 나머지
      const anyLow = rows.some((r) => r.cells.some(isLow) || isLow(r.all));
      box.querySelector('table').style.minWidth = `${230 + 84 + 150 + list.length * (anyLow ? PLACE_COL_MIN_LOW : PLACE_COL_MIN)}px`;   // 프레임 칸은 폭을 나눠 갖다가, 하나가 최소 폭보다 좁아지면 가로 스크롤
      box.querySelector('[data-dim-rank-head]').innerHTML = `<tr><th scope="col" rowspan="2">${sBtn(sg, 'name', '지면')}</th><th scope="colgroup" colspan="2" class="pf_place_th pf_place_sumh">합산</th>${list.map((fr, i) => `<th scope="colgroup" colspan="2" class="pf_place_th"><span class="pf_place_fr"><i class="pf_dot" style="background:${color(i)}" aria-hidden="true"></i>${esc(fr.name)}${pvBtn(fr)}</span></th>`).join('')}</tr>
        <tr><th scope="col" class="ta_r pf_place_sub pf_place_sumh">${sBtn(sg, 'all:clk', '클릭 수')}</th><th scope="col" class="ta_r pf_place_sub pf_place_ctr pf_place_sumh">${sBtn(sg, 'all:ctr', 'CTR')}</th>${list.map((fr) => `<th scope="col" class="ta_r pf_place_sub">${sBtn(sg, `f:${fr.id}:clk`, '클릭 수')}</th><th scope="col" class="ta_r pf_place_sub pf_place_ctr">${sBtn(sg, `f:${fr.id}:ctr`, 'CTR')}</th>`).join('')}</tr>`;
      syncTh1(box.querySelector('table'));
      const order = list.map((_, i) => i);
      const sorted = sizeSort[sg].key ? sortBy(rows, sizeSort[sg], (r, k) => { if (k === 'name') return r.d.name; if (String(k).startsWith('all:')) return r.all[String(k).slice(4)] ?? null; const [, id, m] = String(k).split(':'); return r.cells[list.findIndex((fr) => fr.id === id)]?.[m] ?? null; })
        : rows;   // 기본: 송출 많은 지면부터 (topItems 순)
      const td = (c, i, rks) => {   // 클릭 수 · CTR 두 칸. CTR 순위 배지는 프레임별 성과 · 일별 추이와 같음
        const rk = rks[i];
        if (!(c.imp > 0)) return '<td class="num">0</td><td class="num is_none pf_place_ctr">-</td>';
        return `<td class="num">${n0(c.clk)}</td><td class="num pf_place_ctr${rk === 1 ? ' is_best' : rk && rk <= 3 ? ' is_top3' : ''}${rks.length ? lowCls(c) : ''}">${rks.length ? lowIf(c) : ''}${rk === 1 ? '<span class="pc_ctr_rank is_1">1위</span>' : ''}${fmt.ctr(c.ctr)}</td>`;   // 지면 칸 송출 1만 회 미만: 표본 적음 (합계 줄은 빼고)
      };
      // 지면 옆 합계: 고른 프레임을 합친 그 지면 숫자. 지면끼리 합계 CTR 순위 배지 (1위 칸 연노랑, 같은 값은 같은 순위). 합계 줄은 배지 · 표본 적음 없음
      const sumTd = (c, low) => { const rk = 0;   // 합산 칸은 순위 배지 없음
         return c.imp > 0 ? `<td class="num pf_place_sum">${n0(c.clk)}</td><td class="num pf_place_ctr pf_place_sum${rk === 1 ? ' is_best' : rk && rk <= 3 ? ' is_top3' : ''}${low ? lowCls(c) : ''}">${low ? lowIf(c) : ''}${rk ? `<span class="pc_ctr_rank${rk <= 3 ? ` is_${rk}` : ''}">${rk}위</span>` : ''}${fmt.ctr(c.ctr)}</td>` : '<td class="num pf_place_sum">0</td><td class="num is_none pf_place_ctr pf_place_sum">-</td>'; };
      const grand = rate(sum(rows.map((r) => r.all)));
      const sumCol = (c, low) => sumTd(c, low);
      rankBox.innerHTML = `<tr class="pf_total"><td><b>합계</b></td>${sumCol(grand, false)}${order.map((i) => td(totCells[i], i, [])).join('')}</tr>`
        + (sorted.map((r) => `<tr><td><div class="pf_name"><b>${esc(r.d.name)}</b></div></td>${sumCol(r.all, true)}${order.map((i) => td(r.cells[i], i, r.best)).join('')}</tr>`).join('')
          || `<tr class="empty"><td colspan="${list.length * 2 + 3}">송출이 없습니다.</td></tr>`);
      // 프레임 묶음 경계: 본문에만 묶음 첫 칸 표시 (회색 세로선, 머리는 원래대로)
      { const hd = box.querySelector('[data-dim-rank-head]'); const setFc = (c, j, first) => { c.dataset.fg = j; c.style.setProperty('--fc', color(j)); c.classList.toggle('pf_pg_first', first); };
        if (list.length) { for (const r of rankBox.rows) if (r.cells.length > 3) [...r.cells].slice(3).forEach((c, i) => setFc(c, i >> 1, i % 2 === 0)); } }
      // 합계 두 칸은 지면 칸 옆에 고정: 실제 칸 폭을 재서 left 위치를 맞춤
      const tbl = box.querySelector('table'); const r0 = rankBox.rows[0];
      if (r0 && r0.cells.length > 2) { const w1 = r0.cells[0].getBoundingClientRect().width; tbl.style.setProperty('--pl1', `${w1}px`); tbl.style.setProperty('--pl2', `${w1 + r0.cells[1].getBoundingClientRect().width}px`); }
      // 지면 10곳까지 보이고 나머지는 세로 스크롤: 머리 · 합계 줄 · 지면 10줄 실제 높이로 표 틀 높이를 맞춤
      { const wrap = tbl.parentElement; const last = rankBox.rows[Math.min(10, rankBox.rows.length - 1)]; const h = last && last.getBoundingClientRect().bottom - tbl.getBoundingClientRect().top; if (h > 0) { wrap.style.setProperty('--place-h', `${Math.ceil(h) + 2}px`); tbl.style.setProperty('--thh', `${tbl.tHead.getBoundingClientRect().height}px`); } }
    };
    const render = key === 'place' ? renderPlace : (list) => {
      const { start, end } = st;
      const per = ITEMS.map((d) => {
        const byFrame = list.map((fr) => ({ f: fr, ...statOf(fr.id, d, start, end) }));
        return { d, byFrame, all: rate(sum(byFrame)) };
      });
      const tot = rate(sum(per.map((p) => p.all)));   // 전체 합계 (모든 지면 · 광고주)
      const frameTot = list.map((_, i) => rate(sum(per.map((p) => p.byFrame[i]))));   // 프레임마다 전체 (모든 광고주)
      // 카테고리별: 광고주를 업종으로 묶음 — 프레임마다 합 + 그 프레임에 나간 광고주 수 (n)
      const units = !isCat ? per : [...new Set(ITEMS.map((d) => d.tag))].map((tag, i) => {
        const advs = per.filter((p) => p.d.tag === tag);
        const byFrame = list.map((fr, j) => ({ f: fr, ...rate(sum(advs.map((p) => p.byFrame[j]))), n: advs.filter((p) => p.byFrame[j].imp > 0).length }));
        return { d: { id: `cat${i}`, name: tag }, byFrame, all: rate(sum(byFrame)), nAdv: advs.filter((p) => p.all.imp > 0).length };
      });
      for (const p of units) {
        // 줄을 펼치면: 그 광고주(카테고리) 광고가 나간 프레임 (CTR 높은 순) + 그 프레임 전체 CTR 대비 차이
        p.frames = p.byFrame.map((x, i) => ({ ...x, dCtr: x.ctr != null && frameTot[i].ctr != null ? x.ctr - frameTot[i].ctr : null })).filter((x) => x.imp > 0).sort((x, y) => (y.ctr ?? -1) - (x.ctr ?? -1));
        p.all.frames = isCat ? p.nAdv : p.frames.length;   // 광고주별: 프레임 수 · 카테고리별: 광고주 수
        p.all.dCtr = p.all.ctr != null && tot.ctr != null ? p.all.ctr - tot.ctr : null;
      }
      const subName = (x) => `<b>${esc(label(x.f))}</b>${lowIf(x)}${pvBtn(x.f)}`;   // 이름 + 미리보기 (상태는 옆 상태 칸에)
      // 순위 표: 칸은 DIM.rankCols 순서
      const rk = DIM.rankKey;
      const base = units.filter((p) => p.all[rk] != null).sort((x, y) => y.all[rk] - x.all[rk]).map((p, i) => ({ ...p, rank: i + 1 }));
      const COLS = DIM.rankCols;
      const colCls = { frames: 'c_cnt', roas: 'c_roas', ctr: 'c_roas', dCtr: 'c_diff' };   // CTR 칸은 막대 없이 숫자만
      const stateCol = !!DIM.stateCol;   // 이름 옆 상태 칸 (광고주 · 카테고리 줄은 -, 펼친 프레임 줄에 지금 상태)
      const extra = stateCol ? 1 : 0;   // 이름 뒤 더 있는 칸 수 (colspan 계산)
      const stateTd = (f) => `<td class="pf_state_col"><span class="pf_state ${f.state === 'live' ? 'is_live' : ''}"><i aria-hidden="true"></i>${f.state === 'live' ? '송출 중' : '송출 중지'}</span></td>`;
      const colsHtml = `<col class="c_rank"><col class="c_dim">${stateCol ? '<col class="c_state">' : ''}${COLS.map(([k]) => `<col class="${colCls[k] || 'c_num'}">`).join('')}`;
      box.querySelector('[data-dim-cols]').innerHTML = colsHtml;
      box.querySelector('[data-dim-rank-head]').innerHTML = `<tr><th scope="col" class="ta_c">${sBtn(sg, 'rank', '순위')}</th><th scope="col">${sBtn(sg, 'name', DIM.name)}</th>${stateCol ? '<th scope="col" class="pf_state_col">상태</th>' : ''}${COLS.map(([k, t]) => `<th scope="col" class="ta_r">${k === 'dCtr' ? sBtn(sg, k, `${t}${qMark(DIM.tip)}`) : k === 'ctr' && DIM.ctrTip ? sBtn(sg, k, `${t}${qMark(DIM.ctrTip)}`) : sBtn(sg, k, t)}</th>`).join('')}</tr>`;
      const qq = norm(q);
      const rows = sortBy(base, sizeSort[sg], (p, k) => (k === 'rank' ? p.rank : k === 'name' ? p.d.name : p.all[k])).filter((p) => (pickedAdv ? p.d.id === pickedAdv : !qq || norm(p.d.name).includes(qq)));
      const cell = (k, f, v) => (k === 'dCtr' ? diffTd(v) : `<td class="num${k === 'cost' ? ' pf_cost' : ''}">${f(v)}</td>`);
      let totalRow = '';
      if (DIM.total) {   // 전체 합계 (검색과 상관없이 전체 광고주)
        const t = { ...tot, frames: isCat ? per.filter((p) => p.all.imp > 0).length : list.filter((_, i) => frameTot[i].imp > 0).length, dCtr: null };   // 광고주별: 송출 있는 프레임 수 · 카테고리별: 송출 있는 광고주 수
        totalRow = `<tr class="pf_total"><td class="ta_c">-</td><td><b>전체 합계</b></td>${extra ? '<td></td>' : ''}${COLS.map(([k, , f]) => (k === 'dCtr' ? '<td class="num">-</td>' : cell(k, f, t[k]))).join('')}</tr>`;
      }
      const subRow = (x, i) => `<tr class="pf_dim_sub${lowCls(x)}">
          <td></td>
          <td><div class="pf_name pf_sub_name">${subName(x)}</div></td>${stateCol ? stateTd(x.f) : ''}
          ${COLS.map(([k, , f]) => (k === 'frames' ? `<td class="num">${x.n != null ? n0(x.n) : '-'}</td>`
            : k === 'ctr' ? `<td class="num${i === 0 ? ' is_best' : i < 3 ? ' is_top3' : ''}"><b>${!isCat || i < 3 ? `<span class="pc_ctr_rank${i < 3 ? ` is_${i + 1}` : ''}">${i + 1}위</span>` : ''}${f(x.ctr)}</b></td>`
            : cell(k, f, x[k]))).join('')}
        </tr>`;
      // 광고주별: 펼친 프레임을 유형(상품 고정 · 상품 오토 웹·모바일 · 상품 오토 앱 · 비상품)마다 머리 줄로 나누고, 순위는 유형 안에서 (유형끼리는 CTR 을 견주기 어려움)
      const subList = (p) => (CATS.map(([k, name]) => [name, p.frames.filter((x) => catOf(x.f) === k), k]).filter(([, g, k]) => g.length || list.some((fr) => catOf(fr) === k))   // 이 매체에 있는 유형은 송출 없어도 머리 줄은 보임
          .map(([name, g, k]) => `<tr class="pf_dim_sub pf_dim_subnote pf_dim_subhead${g.length ? '' : ' is_empty'}" data-cat="${k}"><td></td><td colspan="${COLS.length + (1 + extra)}"><span class="pf_cat_name">${name}</span> <small>${g.length ? `${g.length}개` : '송출 없음'}</small></td></tr>` + g.map(subRow).join('')).join(''));
      if (open === null) open = new Set();   // 처음엔 모두 닫힌 채로
      // 광고주별: 10곳씩 페이지 (순위 번호는 전체 순위 그대로)
      const pages = Math.max(1, Math.ceil(rows.length / PER));
      page = Math.min(page, pages);
      const shown = pager ? rows.slice((page - 1) * PER, page * PER) : rows;
      if (pager) {
        pager.hidden = pages < 2;
        const pb = (to, txt, off) => `<button type="button" class="pg_btn pg_nav" data-page="${to}"${off ? ' disabled' : ''}>${txt}</button>`;
        pager.innerHTML = pb(page - 1, '‹ 이전', page === 1)
          + pageNums(page, pages).map((n) => (n === '…' ? '<span class="pg_gap" aria-hidden="true">…</span>' : `<button type="button" class="pg_btn pg_num" data-page="${n}"${n === page ? ' aria-current="page"' : ''}>${n}</button>`)).join('')
          + pb(page + 1, '다음 ›', page === pages);
      }
      rankBox.innerHTML = totalRow + shown.map((p) => `<tr class="pf_dim_row${open.has(p.d.id) ? ' is_open' : ''}${lowCls(p.all)}" data-dim-row="${p.d.id}">
          <td class="ta_c">${p.rank}</td>
          <td><div class="pf_name">${chevBtn(open.has(p.d.id), `${esc(p.d.name)} 프레임별 보기`)}<b>${esc(p.d.name)}</b>${lowIf(p.all)}</div></td>
          ${stateCol ? '<td class="pf_state_col">-</td>' : ''}
          ${COLS.map(([k, , f]) => (k === rk
            ? `<td class="num${k === 'ctr' ? (p.rank === 1 ? ' is_best' : p.rank <= 3 ? ' is_top3' : '') : ''}"><b>${k === 'ctr' && (!isCat || p.rank <= 3) ? `<span class="pc_ctr_rank${p.rank <= 3 ? ` is_${p.rank}` : ''}">${p.rank}위</span>` : ''}${f(p.all[k])}</b></td>`   // 광고주 · 카테고리 줄 CTR 칸에도 순위 배지
            : cell(k, f, p.all[k]))).join('')}
        </tr>${open.has(p.d.id) ? subList(p) : ''}`).join('') || `<tr class="empty"><td colspan="${COLS.length + (2 + extra)}">${qq ? '검색 결과가 없습니다.' : '송출이 없습니다.'}</td></tr>`;
    };
    const draw = () => render(visible());
    box.querySelector('[data-place-tabs]')?.addEventListener('click', (ev) => {   // 지면별 비교: 유형 탭
      const b = ev.target.closest('[data-place-tab]');
      if (!b || b.dataset.placeTab === ptype) return;
      ptype = b.dataset.placeTab;
      render(visible());
    });
    box.querySelector('[data-place-pick]')?.addEventListener('click', (ev) => {   // 지면별 비교: 프레임 칩 넣기 / 빼기 
      const b = ev.target.closest('[data-place-frame]');
      if (!b) return;
      const id = b.dataset.placeFrame;
      const pk = pickedP();
      for (const k of [...pk.keys()]) if (!shownIds.has(k)) pk.delete(k);   // 검색으로 숨은 프레임은 고른 것에서 빼고 셈 (안 보이는데 자리 차지하지 않게)
      if (pk.has(id)) pk.delete(id);
      else {
        const used = new Set(pk.values());
        pk.set(id, nextPlaceColor(used));
      }
      render(visible());
    });
    if (isAdv) {
      // 광고주 줄을 누르면 그 광고주의 프레임별 줄을 펼치고 접음 (머리 정렬 · ? 는 제외)
      rankBox.addEventListener('click', (ev) => {
        const tr = ev.target.closest('tr[data-dim-row]');
        if (!tr) return;
        const id = tr.dataset.dimRow;
        if (open.has(id)) open.delete(id); else open.add(id);
        render(visible());
      });
      // 광고주ID 검색: 치면 표가 걸러지고 맞는 광고주 목록이 뜸 → 누르면(↑↓ Enter) 그 광고주만 펼쳐서 봄 (광고주 맞춤 성과와 같음)
      const sIn = box.querySelector('[data-dim-search]');
      const sMenu = box.querySelector('[data-dim-adv-list]');
      const sClear = box.querySelector('[data-dim-search-clear]');   // 검색창 x: 글자나 고른 광고주가 있을 때만
      const syncClear = () => { if (sClear) sClear.hidden = !sIn.value; };
      let sOpen = false, sIdx = 0;
      // 고른 광고주 이름이 검색창에 있으면 목록은 전체
      const pickedName = () => ITEMS.find((d) => d.id === pickedAdv)?.name;
      const sItems = () => { const k = pickedAdv && sIn.value === pickedName() ? '' : norm(sIn.value); return ITEMS.filter((d) => !k || norm(d.name).includes(k)).sort((x, y) => x.name.localeCompare(y.name)); };   // 맞는 광고주는 다 보여줌 (목록 안 스크롤)   // 이름순
      const renderMenu = () => {
        if (!sMenu) return;   // 목록 없는 판 (카테고리별)
        const items = sItems();
        sMenu.hidden = !sOpen;
        sIn.setAttribute('aria-expanded', String(sOpen));
        if (!sOpen) return;
        sIdx = Math.min(sIdx, Math.max(items.length - 1, 0));
        sMenu.innerHTML = items.length
          ? items.map((d, i) => `<li role="option" aria-selected="${d.id === pickedAdv}" data-adv-id="${d.id}" class="${[i === sIdx ? 'is_active' : '', d.id === pickedAdv ? 'is_picked' : ''].filter(Boolean).join(' ')}">${esc(d.name)}${d.id === pickedAdv ? '<span class="pc_adv_on">✓ 보는 중</span>' : ''}</li>`).join('')
          : '<li class="pc_adv_empty">검색 결과가 없습니다.</li>';
        sMenu.querySelector('.is_active')?.scrollIntoView({ block: 'nearest' });
      };
      const pickAdv = (id) => {
        pickedAdv = id || null;
        if (pickedAdv) open.add(pickedAdv);   // 고르면 바로 펼쳐서 프레임까지
        sIn.value = pickedAdv ? pickedName() ?? '' : ''; q = ''; page = 1; sOpen = false;   // 고른 광고주는 검색창에 그대로 남김 (지우면 전체)
        syncClear(); renderMenu(); render(visible());
      };
      sClear?.addEventListener('click', () => { pickAdv(null); sIn.focus(); });   // 지우면 전체 광고주
      sIn?.addEventListener('focus', () => { sOpen = true; sIdx = 0; renderMenu(); });
      sIn?.addEventListener('input', (ev) => { pickedAdv = null; q = ev.target.value; syncClear(); page = 1; sOpen = true; sIdx = 0; renderMenu(); render(visible()); });
      sIn?.addEventListener('blur', () => setTimeout(() => { sOpen = false; renderMenu(); }, 120));
      sIn?.addEventListener('keydown', (ev) => {
        const items = sItems();
        if (ev.key === 'ArrowDown') { ev.preventDefault(); sOpen = true; sIdx = Math.min(sIdx + 1, items.length - 1); renderMenu(); }
        else if (ev.key === 'ArrowUp') { ev.preventDefault(); sIdx = Math.max(sIdx - 1, 0); renderMenu(); }
        else if (ev.key === 'Enter') { ev.preventDefault(); if (sOpen && items[sIdx]) pickAdv(items[sIdx].id); }
        else if (ev.key === 'Escape') { sOpen = false; renderMenu(); }
      });
      sMenu?.addEventListener('mousedown', (ev) => ev.preventDefault());
      sMenu?.addEventListener('click', (ev) => { const li = ev.target.closest('[data-adv-id]'); if (li) pickAdv(li.dataset.advId === pickedAdv ? null : li.dataset.advId); });
    }
    // 페이지 이동 (광고주별 · 카테고리별 10개씩)
    pager?.addEventListener('click', (ev) => {
      const b = ev.target.closest('button[data-page]');
      if (!b || b.disabled) return;
      page = Number(b.dataset.page);
      render(visible());
    });
    return { draw, reset: () => { page = 1; draw(); } };
  };
  const DIM_PANELS = $$('[data-dim]').map((box) => makeDim(box, box.dataset.dim));


  /* ---------- 전부 다시 그리기 ---------- */
  const render = () => {
    const list = visible();
    syncControls();
    if (rowsBox) renderTable(list);
    if (sizeGrid) renderSizes(list);
    DIM_PANELS.forEach((p) => p.draw());
  };

  /* ---------- 기간 탭 · 달력 ---------- */
  let picker = null;
  if (dateInput && typeof flatpickr === 'function') {
    picker = flatpickr(dateInput, {
      mode: 'range',
      locale: { ...(flatpickr.l10ns.ko ?? {}), rangeSeparator: ' ~ ' },
      dateFormat: 'Y.m.d',
      minDate: DATES[T - PICK_DAYS + 1],
      maxDate: DATES[VIEW === 'frame' ? Y : T],   // 프레임별: 전일까지 (당일 뺌)
      disableMobile: true,
      onClose: (sel) => {
        if (!sel.length) return syncControls();
        state.start = dayIndex(sel[0]);
        state.end = dayIndex(sel[sel.length - 1]);   // 하루만 누르고 닫으면 그날 하루
        render();
      },
    });
    // 프레임별 표 머리 '지정 구간' 날짜 버튼 → 그 버튼 아래에 달력
    headBox?.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-range-pick]');
      if (b) picker.open(undefined, b);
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
    else if (v === 'month') { state.start = Math.min(MONTH_START, Y); state.end = Y; }   // 당월 1일 ~ 전일 (광고주 맞춤과 같음, 1일이면 전일 하루)
    else if (v === 'prevMonth') { state.start = PREV_MONTH.start; state.end = PREV_MONTH.end; }   // 전월 1일 ~ 말일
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


  /* ---------- 일별 성과 공통 ---------- */
  const cats = CATS.filter(([k]) => FRAMES.some((f) => catOf(f) === k));
  const short = (v) => (v >= 10000 ? `${(v / 10000).toFixed(v >= 100000 ? 0 : 1)}만` : n0(v));   // 송출 수 짧게 (1.2만 · 8,350)


  /* ---------- 프레임 CTR 순위 TOP 3 (유형 탭별) ----------
     유형 탭을 고르면 기간 5칸(전일 · 최근 7일 · 최근 30일 · 당월 · 전월)에 그 유형 CTR 상위 3개 프레임 가로 막대 (Chart.js · CTR · 송출 수). 1위만 하늘 단색 */
  // 가로 막대 (Chart.js): 1위 하늘 단색 + 진한 숫자, 나머지 연한 라벤더
  let rankTab = cats[0]?.[0];   // 처음엔 첫 유형 (상품 고정)
  const renderRank = () => {
    const nameOf = (f) => (f.type === 'auto' ? f.name : label(f));   // 오토는 유형 이름에 웹·모바일 / 앱이 이미 있음
    const periods = [['전일', Y, Y, md(DATES[Y])], ['최근 7일', Y - 6, Y, `${md(DATES[Y - 6])} ~ ${md(DATES[Y])}`], ['최근 30일', Y - 29, Y, `${md(DATES[Y - 29])} ~ ${md(DATES[Y])}`], ['당월', Math.min(MONTH_START, Y), Y, `${md(DATES[Math.min(MONTH_START, Y)])} ~ ${md(DATES[Y])}`], ['전월', PREV_MONTH.start, PREV_MONTH.end, `${md(DATES[PREV_MONTH.start])} ~ ${md(DATES[PREV_MONTH.end])}`]];   // 전일까지 (당일은 하루가 안 끝나 뺌)
    // 기간 5칸 (한 유형) · 당월은 1일 ~ 전일 (1일이면 전일 하루)
    // 기간마다 그 유형 프레임 CTR 순위 (높은 순)
    const rankRows = (k, a, b) => {
      const days = Array.from({ length: b - a + 1 }, (_, n) => a + n);
      return FRAMES.filter((f) => catOf(f) === k)
        .map((f) => { const t = rate(sum(days.map((i) => dayTotal(f.id, i)))); return { f, v: t.ctr, imp: t.imp }; })
        .filter((x) => x.v != null).sort((x, y) => y.v - x.v).slice(0, 3);   // 프레임이 많아도 TOP 3만
    };
    // 카드 머리: 광고주 맞춤 요약 카드처럼 아이콘 타일 + 이름 (기간마다 색 · 아이콘)
    const RANK_ICONS = [
      '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',   // 전일: 시계
      '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',   // 최근 7일: 달력
      '<path d="M3 20h18"/><rect x="5" y="11" width="3" height="7"/><rect x="10.5" y="6" width="3" height="12"/><rect x="16" y="13" width="3" height="5"/>',   // 최근 30일: 막대
      '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4M9 15l2 2 4-4"/>',   // 당월: 체크 달력
      '<path d="M3 17l6-6 4 4 8-8"/><path d="M14 7h7v7"/>',   // 전월: 추세
    ];
    const cards = (k) => periods.map(([name, a, b, sub], ci) => {
      const rs = rankRows(k, a, b);
      // 시상대: 가운데 1위 (제일 높게), 왼쪽 2위, 오른쪽 3위. 막대 위에 프레임 이름 · CTR · 송출 수
      const pod = (i) => { const x = rs[i]; return x ? `<div class="pf_pod pf_pod__${i + 1}"><span class="pf_pod_name"><b title="${esc(label(x.f))}">${esc(nameOf(x.f))}</b>${pvBtn(x.f)}</span><em>${fmt.ctr(x.v)}</em><small>${short(x.imp)}</small>${lowIf(x)}<div class="pf_pod_bar">${i + 1}</div></div>` : `<div class="pf_pod pf_pod__${i + 1} is_empty" aria-hidden="true"><span class="pf_pod_name"><b>-</b></span><div class="pf_pod_bar">${i + 1}</div></div>`; };   // 프레임이 3개 안 되면 빈 자리는 점선 단상 (모양 유지)
      const body = !rs.length ? '<p class="pf_pod_none">송출 없음</p>' : `<div class="pf_podium">${[1, 0, 2].map(pod).join('')}</div>`;
      return `<div class="pf_rank_card pf_rank_card__${ci + 1}"><div class="pf_rank_top pc_kpi_head"><span class="pc_kpi_ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${RANK_ICONS[ci % RANK_ICONS.length]}</svg></span><span class="pc_kpi_label">${name}<small>${sub}</small></span></div>${body}</div>`;
    }).join('');
    // 유형 탭
    const tabs = [...cats.map(([k, n]) => [k, n, FRAMES.filter((f) => catOf(f) === k).length])];
    $('[data-rank-tabs]').innerHTML = tabs.map(([k, n, c]) => `<button type="button" data-rank-tab="${k}" aria-pressed="${k === rankTab}">${n}<small>${c}</small></button>`).join('');
    $('[data-rank-grid]').innerHTML = cards(rankTab);
  };
  $('[data-rank-tabs]')?.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-rank-tab]');
    if (!b) return;
    rankTab = b.dataset.rankTab;
    renderRank();
  });

  /* ---------- 일별 추이 (프레임별 성과) ----------
     유형 탭(상품 고정 · 오토 웹·모바일 · 오토 앱 · 비상품)마다 따로. 그 유형 프레임을 골라(개수 제한 없음) 날짜별 CTR · 송출 수 · 클릭 수 꺾은선 + 아래 일별 숫자 표
     전일까지 (당일은 하루가 안 끝나 뺌). 색은 고른 프레임에 붙어 다님 (빼기 전까지 안 바뀜) */
  const TREND_COLORS = ['#4F93F2', '#A994F2', '#3DBE9C', '#EC86B2', '#F2A93B', '#6B7A99'];
  const TREND_FIRST = 2;   // 처음 골라 두는 프레임 수 2개
  // tab: 유형 · pickedBy: 유형마다 고른 프레임 (id → 색, 탭 바꿔도 기억). 칩은 고른 기간에 송출된 프레임만
  const trend = { tab: cats[0]?.[0], pickedBy: {}, metric: 'ctr', days: 30 };   // 처음 기간: 최근 30일 (리포트 3개 같음)
  const picked = () => {   // 처음 여는 유형은 그 유형 송출 중 프레임을 앞에서부터 골라 둠
    if (!trend.pickedBy[trend.tab]) trend.pickedBy[trend.tab] = new Map(FRAMES.filter((f) => catOf(f) === trend.tab && f.state === 'live').slice(0, TREND_FIRST).map((f, i) => [f.id, TREND_COLORS[i]]));
    return trend.pickedBy[trend.tab];
  };
  let trendChart = null;
  const trendName = (f) => label(f);
  const onDay = (i) => (i < 0 ? [] : FRAMES.filter((f) => catOf(f) === trend.tab && dayTotal(f.id, i).imp > 0));   // 그날 송출된 프레임 (고른 유형만)
  // '송출 프레임' 칸에 마우스 올리면: 그날 송출된 그 유형 프레임 이름 · 전날 대비 새로 송출 / 멈춘 프레임
  const dayTip = document.createElement('div');
  dayTip.className = 'pf_day_tip';
  dayTip.hidden = true;
  document.body.append(dayTip);
  const showDayTip = (btn) => {
    const i = Number(btn.dataset.dayFrames);
    const on = onDay(i);
    const prev = onDay(i - 1);
    const name = (f) => esc(f.type === 'auto' ? `${f.name} (${f.sub})` : label(f));
    const stopped = prev.filter((f) => !on.includes(f));
    const tabName = cats.find(([k]) => k === trend.tab)?.[1] ?? '';
    dayTip.innerHTML = `<b>${md(DATES[i])} ${tabName} 송출 프레임 ${on.length}개</b>${on.length ? `<div>${on.map((f) => `<span${prev.includes(f) ? '' : ' class="is_new"'}>${name(f)}${prev.includes(f) ? '' : ' <small>새로 송출</small>'}</span>`).join('')}</div>` : ''}${stopped.length ? `<div class="is_stop"><em>전날까지 송출 · 이날 없음</em>${stopped.map((f) => `<span>${name(f)}</span>`).join('')}</div>` : ''}`;
    dayTip.hidden = false;
    const r = btn.getBoundingClientRect();
    const t = dayTip.getBoundingClientRect();
    dayTip.style.left = `${Math.min(r.right + 8, innerWidth - t.width - 12)}px`;
    dayTip.style.top = `${Math.max(12, Math.min(r.top - 8, innerHeight - t.height - 12))}px`;
  };
  const tipOn = (ev) => { const b = ev.target.closest?.('[data-day-frames]'); if (b) showDayTip(b); };
  const tipOff = (ev) => { if (ev.target.closest?.('[data-day-frames]')) dayTip.hidden = true; };
  // 사이즈별 비교 표 "송출 프레임" 칸: 기간 안 그 사이즈로 송출된 상품 고정 프레임 (송출 많은 순, 이름만) — 일별 추이 툴팁과 같은 카드
  const showSizeTip = (btn) => {
    const size = btn.dataset.sizeFrames;
    const list = sizeOn.get(size) ?? [];
    dayTip.innerHTML = `<b>${size} 송출 프레임</b>${list.length ? `<div>${list.map((x) => `<span>${esc(label(x.f))}</span>`).join('')}</div>` : ''}`;   // 이름만 (기간 · 개수 · 송출 수 · 상태는 안 보임)
    dayTip.hidden = false;
    const r = btn.getBoundingClientRect();
    const t = dayTip.getBoundingClientRect();
    dayTip.style.left = `${Math.min(r.right + 8, innerWidth - t.width - 12)}px`;
    dayTip.style.top = `${Math.max(12, Math.min(r.top - 8, innerHeight - t.height - 12))}px`;
  };
  const sTipOn = (ev) => { const b = ev.target.closest?.('[data-size-frames]'); if (b) showSizeTip(b); };
  const sTipOff = (ev) => { if (ev.target.closest?.('[data-size-frames]')) dayTip.hidden = true; };
  for (const [t, fn] of [['mouseover', sTipOn], ['mouseout', sTipOff], ['focusin', sTipOn], ['focusout', sTipOff]]) sizeGrid?.addEventListener(t, fn);
  $('[data-trend-rows]')?.addEventListener('mouseover', tipOn);
  $('[data-trend-rows]')?.addEventListener('mouseout', tipOff);
  $('[data-trend-rows]')?.addEventListener('focusin', tipOn);
  $('[data-trend-rows]')?.addEventListener('focusout', tipOff);
  $('.pf_trend_tbl')?.addEventListener('scroll', () => { dayTip.hidden = true; });
  addEventListener('scroll', () => { dayTip.hidden = true; }, { passive: true });
  const renderTrend = () => {
    const box = $('[data-trend-chart]');
    if (!box) return;
    const pk = picked();
    // 날짜: 지정 구간을 골랐으면 그 기간, 아니면 최근 N일 (전일까지)
    const [da, db] = trend.range ?? [Y - trend.days + 1, Y];
    // 같은 판 아래 지면별 · 광고주별 · 카테고리별 표도 이 기간으로 (기간이 바뀔 때만 다시 그림)
    if (DIM_ST.start !== da || DIM_ST.end !== db) { DIM_ST.start = da; DIM_ST.end = db; DIM_PANELS.forEach((p) => p.reset()); }
    const days = Array.from({ length: db - da + 1 }, (_, n) => da + n);
    // 칩 · 칸은 고른 기간에 송출이 있던 프레임만 (지금 중지여도 기간 안에 송출했으면 보임). 중지 프레임은 마지막 송출일 표시
    const lastDay = (f) => { for (let i = Y; i >= 0; i -= 1) if (dayTotal(f.id, i).imp > 0) return i; return -1; };
    const last = new Map(FRAMES.map((f) => [f.id, lastDay(f)]));
    const sent = (f) => last.get(f.id) >= days[0] && days.some((i) => dayTotal(f.id, i).imp > 0);
    const frames = FRAMES.filter((f) => pk.has(f.id) && sent(f));
    const stats = frames.map((f) => days.map((i) => rate(dayTotal(f.id, i))));
    const isCtr = trend.metric === 'ctr';
    const isRoas = trend.metric === 'roas';
    const val = (t) => (isCtr ? (t.ctr == null ? null : Number(t.ctr.toFixed(2))) : isRoas ? (t.roas == null ? null : Math.round(t.roas)) : t[trend.metric]);   // imp 송출 수 · clk 클릭 수 · roas 세션 ROAS(%)
    // 유형 탭 + 그 유형 프레임 칩, 고른 칩은 선 색 점
    const mine = FRAMES.filter((f) => catOf(f) === trend.tab && sent(f));
    const offTag = (f) => (f.state === 'live' ? '' : `<em class="pf_trend_off">${last.get(f.id) < 0 ? '송출 없음' : `${md(DATES[last.get(f.id)])}까지`}</em>`);
    $('[data-trend-tabs]').innerHTML = cats.map(([k, n]) => `<button type="button" data-trend-tab="${k}" aria-pressed="${k === trend.tab}">${n}<small>${FRAMES.filter((f) => catOf(f) === k && sent(f)).length}</small></button>`).join('');
    $('[data-trend-pick]').innerHTML = `<div class="pf_trend_group">${mine.map((f) => {
      const c = pk.get(f.id);
      return `<span class="pf_trend_chip${c ? ' is_on' : ''}"${c ? ` style="--c:${c}"` : ''}><button type="button" data-trend-frame="${f.id}" aria-pressed="${!!c}"><i aria-hidden="true"></i>${esc(f.type === 'auto' ? f.name : label(f))}${offTag(f)}</button>${pvBtn(f)}</span>`;
    }).join('') || '<span class="pf_trend_none">기간 안에 송출된 프레임이 없어요</span>'}</div>`;
    for (const b of $$('[data-trend-metric] button')) b.setAttribute('aria-pressed', String(b.dataset.v === trend.metric));
    const pre = !trend.range ? String(trend.days) : da === Y && db === Y ? 'yesterday' : da === MONTH_START && db === Y ? 'month' : da === PREV_MONTH.start && db === PREV_MONTH.end ? 'prev' : da === Y - 29 && db === Y ? '30' : da === Y - 6 && db === Y ? '7' : null;
    for (const b of $$('[data-trend-days] button')) b.setAttribute('aria-pressed', String(b.dataset.v === pre));
    // 일별 숫자 표: 줄 = 날짜 (최근이 위), 칸 = 그날 송출 프레임 수 + 고른 프레임마다 송출 수 · 클릭 수 · ROAS · CTR. 날짜마다 CTR 1위 굵게
    const head = $('[data-trend-head]');
    const body = $('[data-trend-rows]');
    // 합산: 고른 프레임을 더한 값, 하나도 안 골랐으면 그 유형 프레임 전체 (칩을 다 꺼도 날짜 줄 · 합산은 보이게, 지면별과 같게)
    const sumStats = frames.length ? stats : mine.map((f) => days.map((i) => rate(dayTotal(f.id, i))));
    const sumNote = frames.length ? `고른 프레임 ${frames.length}개` : `${cats.find(([k]) => k === trend.tab)?.[1] ?? ''} 전체 ${mine.length}개`;
    {
      head.innerHTML = `<tr><th scope="col" rowspan="2">날짜</th><th scope="col" rowspan="2" class="pf_trend_on_col">송출 프레임</th><th scope="colgroup" colspan="4" class="pf_pg pf_trend_sum" data-sc="0">합산<small>${sumNote}</small></th>${frames.map((f) => `<th scope="colgroup" colspan="4" class="pf_pg"><span class="pf_trend_th"><i style="background:${pk.get(f.id)}"></i>${esc(trendName(f))}</span></th>`).join('')}</tr>
        <tr><th scope="col" class="ta_r pf_pg_sub pf_trend_sum" data-sc="0">송출 수</th><th scope="col" class="ta_r pf_pg_sub pf_trend_sum" data-sc="1">클릭 수</th><th scope="col" class="ta_r pf_pg_sub pf_trend_sum" data-sc="2">세션 ROAS</th><th scope="col" class="ta_r pf_pg_sub pf_trend_sum is_last" data-sc="3">CTR</th>${frames.map(() => `<th scope="col" class="ta_r pf_pg_sub">송출 수</th><th scope="col" class="ta_r pf_pg_sub">클릭 수</th><th scope="col" class="ta_r pf_pg_sub">세션 ROAS</th><th scope="col" class="ta_r pf_pg_sub">CTR</th>`).join('')}</tr>`;
      syncTh1(head.closest('table'));
      body.innerHTML = days.map((i, d) => ({ i, d })).reverse().map(({ i, d }) => {
        const order = [...new Set(stats.map((s) => s[d].ctr).filter((v) => v != null && v > 0))].sort((a, b) => b - a);   // 그날 CTR 높은 순 (같은 값은 같은 순위)
        const rkOf = (v) => (v != null && v > 0 ? order.indexOf(v) + 1 : 0);
        const rkTag = (rk) => (rk && rk <= 3 ? `<span class="pc_ctr_rank is_${rk}">${rk}위</span>` : '');   // 1 · 2 · 3위만 배지
        const wd = '일월화수목금토'[DATES[i].getDay()];
        // 그날 송출된 프레임 수 (마우스 올리면 이름)
        const on = onDay(i);
        return `<tr><td class="pf_trend_day${wd === '일' ? ' is_sun' : wd === '토' ? ' is_sat' : ''}">${md(DATES[i])} <small>(${wd})</small></td><td class="pf_trend_on_col"><button type="button" class="pf_trend_on" data-day-frames="${i}">${on.length}개</button></td>${((t) => `<td class="num pf_trend_sum" data-sc="0">${n0(t.imp)}</td><td class="num pf_trend_sum" data-sc="1">${n0(t.clk)}</td><td class="num pf_trend_sum" data-sc="2">${fmt.roas(t.roas)}</td><td class="num pf_trend_sum is_last is_sum" data-sc="3">${fmt.ctr(t.ctr)}</td>`)(rate(sum(sumStats.map((s) => s[d]))))}${stats.map((s, k) => `<td class="num pf_trend_imp">${n0(s[d].imp)}</td><td class="num">${n0(s[d].clk)}</td><td class="num">${fmt.roas(s[d].roas)}</td><td class="num${rkOf(s[d].ctr) === 1 ? ' is_best' : rkOf(s[d].ctr) && rkOf(s[d].ctr) <= 3 ? ' is_top3' : ''}${lowCls(s[d])}">${lowIf(s[d])}${rkTag(rkOf(s[d].ctr))}${fmt.ctr(s[d].ctr)}</td>`).join('')}</tr>`;   // 그날 송출 1만 회 미만 칸: 표본 적음
      }).join('');
      // 합산 칸 왼쪽 고정 위치: 날짜 · 송출 프레임 칸 폭 다음부터 칸 폭만큼 더해 감
      // 프레임 묶음 색 구분 (프레임별 성과 표 기간 색처럼): 칸마다 그 프레임 색(--fc) · 묶음 첫 칸에 pf_pg_first
      const fc = frames.map((f) => pk.get(f.id));
      const setFc = (c, j, first) => { c.dataset.fg = j; c.style.setProperty('--fc', fc[j]); c.classList.toggle('pf_pg_first', first); };
      const [h1, h2] = head.rows;
      [...h1.querySelectorAll('th.pf_pg:not(.pf_trend_sum)')].forEach((c, j) => setFc(c, j, true));
      [...h2.cells].forEach((c, i) => { if (i >= 4) setFc(c, Math.floor((i - 4) / 4), (i - 4) % 4 === 0); });
      for (const r of body.rows) [...r.cells].forEach((c, i) => { if (i >= 6) setFc(c, Math.floor((i - 6) / 4), (i - 6) % 4 === 0); });
      stickSum(body);
    }
    if (typeof Chart === 'undefined') return;
    trendChart?.destroy();
    trendChart = new Chart($('canvas', box), {
      type: 'line',
      data: {
        labels: days.map((i) => md(DATES[i])),
        datasets: (frames.length ? frames.map((f, k) => ({ label: trendName(f), data: stats[k].map(val), color: pk.get(f.id) }))
          : [{ label: `합산 (${sumNote})`, data: days.map((_, d) => val(rate(sum(sumStats.map((s) => s[d]))))), color: '#1C3A6B' }])   // 하나도 안 골랐으면 합산 선 하나 (표의 합산과 같은 값)
          .map(({ label, data, color }) => ({
          label, data,
          borderColor: color,
          backgroundColor: color,
          borderWidth: 2, tension: .3, spanGaps: true,
          pointRadius: days.length === 1 ? 3 : 0, pointHoverRadius: 4, pointBorderColor: '#FFFFFF', pointBorderWidth: 2,   // 광고주 맞춤 그래프처럼 점 없이 (하루만이면 점)
        })),
      },
      options: {
        responsive: true, maintainAspectRatio: false, animation: { duration: 400 },
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: false },   // 범례 = 위 고른 칩 색 점
          tooltip: { itemSort: (a, b) => b.raw - a.raw, callbacks: {
            label: (c) => ` ${c.dataset.label}  ${isCtr ? fmt.ctr(c.raw) : isRoas ? fmt.roas(c.raw) : `${n0(c.raw)}회`}`,
            footer: (items) => (items.length ? `그날 송출 프레임 ${onDay(days[items[0].dataIndex]).length}개` : ''),
          } },
        },
        scales: {
          x: { grid: { display: false }, border: { color: '#E6EBF2' }, ticks: { color: '#8A929E', font: { size: 11 }, maxRotation: 0, autoSkip: true, maxTicksLimit: 15 } },
          y: { beginAtZero: !isCtr && !isRoas, grid: { color: '#EEF2F8' }, border: { display: false }, ticks: { color: '#8A929E', font: { size: 11 }, callback: (v) => (isCtr ? `${v.toFixed(2)}%` : isRoas ? `${n0(v)}%` : n0(v)) } },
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
      const used = new Set(pk.values());
      pk.set(id, nextPlaceColor(used));
    }
    renderTrend();
  });
  $('[data-trend-tabs]')?.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-trend-tab]');
    if (b) { trend.tab = b.dataset.trendTab; renderTrend(); }
  });
  $('[data-trend-metric]')?.addEventListener('click', (ev) => {
    const b = ev.target.closest('button[data-v]');
    if (b) { trend.metric = b.dataset.v; renderTrend(); }
  });
  $('[data-trend-days]')?.addEventListener('click', (ev) => {
    const b = ev.target.closest('button[data-v]');
    if (!b) return;
    const v = b.dataset.v;
    if (v === 'yesterday') trend.range = [Y, Y];   // 전일 하루
    else if (v === 'month') trend.range = [MONTH_START, Y];   // 당월 1일 ~ 전일
    else if (v === 'prev') trend.range = [PREV_MONTH.start, PREV_MONTH.end];   // 전월 1일 ~ 말일
    else { trend.days = Number(v); trend.range = null; }
    const [a0, b0] = trend.range ?? [Y - trend.days + 1, Y];
    trendPicker?.setDate([DATES[a0], DATES[b0]], false);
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

  /* ---------- 처음: 최근 30일 ---------- */
  if ($('[data-rank-grid]')) renderRank();
  renderTrend();
  render();
}
