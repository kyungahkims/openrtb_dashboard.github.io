/* =========================================================
   성과 리포트 · 광고주 맞춤 성과 ([gk]_perf_custom.html)
   광고주 맞춤(커스텀) 프레임을 쓰는 광고주가 일반 상품 고정 배너(전체 평균)보다 나은지 비교
   (커스텀 쓰는 광고주는 보통 일반 프레임으로 같이 나가지 않아서, 기준은 일반 상품 고정 전체)
   CTR 기준, 세션 ROAS 도 같이 봄
   프레임이 수십 개여도 보이게:
   - 요약: 커스텀 프레임 수 · 일반보다 높은 광고주 수 · 평균 차이 · 높음/비슷/낮음 분포
   - 광고주 맞춤 프레임별 성과 (한 패널): 위 기간 하나만 따라감. 일별 추이 → 표. 표 [추이] 누르면 위 그래프에 선 추가
   - 표: 맨 위 일반 상품 고정 전체 (기준) · 광고주 맞춤 상품 고정 전체 (합계) + 광고주 줄 (프레임 여러 개면 눌러서 펼침)
             광고주 칸 · 프레임 칸 따로. 번호 = 지금 정렬 순위, CTR 칸에 광고주 맞춤 프레임 전체 CTR 순위 (n위). 검색 · 송출 중만 · 칸 정렬 · 광고주 10곳씩 페이지
   - 일별 추이: 광고주 맞춤 전체 vs 일반 상품 고정 전체 (전일까지) + 광고주 검색 · 표 [추이]로 최대 5곳 선 추가
   - 광고주 맞춤 사이즈별 성과 (프레임별 아래): 전체 또는 고른 광고주를 사이즈로 나눠 같은 사이즈의 일반 상품 고정 전체 · 광고주 맞춤 전체와 비교. 표 [사이즈] 버튼으로 광고주 고름
   표본 적음: 기간 송출 1만 회 미만은 CTR 이 크게 튈 수 있어 "표본 적음" 태그만 붙임. 요약 · 표 모두 똑같이 넣고 순서대로 보여줌
   [개발] 숫자는 예시. 실제는 성과를 프레임 × 광고주 단위로 쌓아야 함
          (일반 상품 고정 전체 = 광고주 맞춤이 아닌 상품 고정 프레임 송출 합계)
   ========================================================= */
{
  const MEDIA = document.body.dataset.media;
  const PICK_DAYS = 730;      // 과거 날짜 제한 없음 (데모 데이터만 2년치)
  const PAGE = 10;   // 표 한 페이지 광고주 수
  const MIN_IMP = 10000;   // 이보다 송출이 적으면 표본 적음
  const SAME = 0.02;       // CTR 차이 ±0.02% 안이면 비슷

  /* ---------- 예시 숫자 (늘 같은 값이 나오게 씨앗 고정) ---------- */
  const seeded = (str) => {
    let h = 1779033703 ^ str.length;
    for (let i = 0; i < str.length; i += 1) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
    return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  };

  /* ---------- 커스텀 프레임 (목록의 광고주 맞춤 + 예시로 늘린 것: 구글 50개 · 카카오 30개) ---------- */
  const CUSTOM = (() => {
    const P = MEDIA === 'g' ? 'GF' : 'KF';
    const list = (MEDIA === 'g' ? [
      ['adv_car01', '블랙골드 커스텀', 'live'], ['adv_fashion02', '비비 커스텀', 'live'], ['adv_travel03', '매거진 커스텀', 'paused'],
    ] : [
      ['adv_car01', '블랙골드 커스텀', 'live'], ['adv_shop06', '테트리스 커스텀', 'paused'],
    ]).map(([adv, name, state]) => ({ adv, name, state }));
    const total = MEDIA === 'g' ? 50 : 30;
    const KIND = ['shop', 'beauty', 'fashion', 'car', 'travel', 'food', 'kids', 'pet', 'home', 'book', 'sport', 'mall', 'health', 'living', 'digital'];
    const NAME = ['스퀘어', '슬라이드', '카드', '그리드', '배너', '매거진', '포커스', '스트립'];
    const r = seeded(`custom:${MEDIA}`);
    let n = 10;
    while (list.length < total) {
      const adv = `${KIND[Math.floor(r() * KIND.length)]}_${String(n).padStart(2, '0')}`;
      n += 1;
      const k = Math.min(total - list.length, r() < 0.72 ? 1 : r() < 0.7 ? 2 : 3);   // 시안 1개가 대부분, 가끔 2~3개
      const base = NAME[Math.floor(r() * NAME.length)];
      for (let i = 0; i < k; i += 1) list.push({ adv, name: k > 1 ? `${base} ${'ABC'[i]}` : `${base} 커스텀`, state: r() < 0.12 ? 'paused' : 'live' });
    }
    return list.map((c, i) => ({ ...c, id: `${MEDIA}c${i}`, code: `${P}${String(201 + i).padStart(4, '0')}` }));
  })();
  const ADVS = [...new Set(CUSTOM.map((c) => c.adv))];
  const SIZES = MEDIA === 'g'
    ? ['300x250', '336x280', '250x250', '200x200', '160x600', '120x600', '300x600', '728x90', '970x250', '468x60', '234x60', '320x50', '320x100', '300x100']
    : ['300x250', '250x250', '728x90'];

  /* ---------- 날짜 (마지막 칸 = 오늘) ---------- */
  const HISTORY = PICK_DAYS * 2 + 1;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const DATES = Array.from({ length: HISTORY }, (_, i) => { const d = new Date(today); d.setDate(today.getDate() - (HISTORY - 1 - i)); return d; });
  const T = HISTORY - 1;
  const Y = T - 1;
  const MONTH_START = (() => { const d = new Date(today); d.setDate(1); return Math.round((d - DATES[0]) / 86400000); })();
  // 전월: 지난달 1일 ~ 말일
  const PREV_MONTH = (() => { const d = new Date(today.getFullYear(), today.getMonth() - 1, 1); return { start: Math.round((d - DATES[0]) / 86400000), end: MONTH_START - 1 }; })();
  const dayIndex = (d) => Math.round((new Date(d).setHours(0, 0, 0, 0) - DATES[0]) / 86400000);
  const md = (d) => `${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;

  const series = (key, { imp, ctr, roas, cpm }, offFrom = null) => {
    const r = seeded(key);
    const trend = (r() - 0.45) * 0.004;
    return DATES.map((d, i) => {
      if (offFrom != null && i >= offFrom) return { imp: 0, clk: 0, cost: 0, rev: 0 };
      const week = [0.82, 1.04, 1.06, 1.05, 1.03, 1.0, 0.86][d.getDay()];
      const part = i === T ? new Date().getHours() / 24 : 1;
      const im = Math.round(imp * week * part * (1 + trend * Math.max(-60, i - (T - 60))) * (0.88 + r() * 0.24));
      const clk = Math.round(im * ctr * (0.8 + r() * 0.4));
      const cost = Math.round((im / 1000) * cpm);
      return { imp: im, clk, cost, rev: Math.round(cost * roas * (0.75 + r() * 0.5)) };
    });
  };
  // 일반 상품 고정 전체 (기준 하나). 커스텀: 기준에 배수 (나은 곳 · 못한 곳 섞이게)
  const GP = MEDIA === 'g' ? { imp: 2600000, ctr: 0.0031, roas: 6.4, cpm: 360 } : { imp: 1800000, ctr: 0.0034, roas: 6.9, cpm: 390 };
  const GEN = series(`gen:${MEDIA}`, GP);
  const DAYS = Object.fromEntries(CUSTOM.map((c) => {
    const r = seeded(`cus:${c.id}:${c.adv}`);
    const tiny = r() < 0.08;   // 송출이 아주 적은 프레임 (표본 적음 예시)
    const n = CUSTOM.filter((x) => x.adv === c.adv).length;   // 시안이 여러 개면 송출을 나눠 가짐
    const p = { imp: (tiny ? 25 : 25000 + r() * 90000) / n, ctr: GP.ctr * (0.7 + r() * 0.75), roas: GP.roas * (0.7 + r() * 0.8), cpm: GP.cpm * (0.85 + r() * 0.3) };
    return [c.id, series(`cus:${c.id}`, p, c.state === 'paused' ? T - 9 : null)];   // 송출 중지: 최근 열흘은 송출 없음
  }));

  /* ---------- 계산 · 글자 ---------- */
  const sum = (rows) => rows.reduce((a, x) => ({ imp: a.imp + x.imp, clk: a.clk + x.clk, cost: a.cost + x.cost, rev: a.rev + x.rev }), { imp: 0, clk: 0, cost: 0, rev: 0 });
  const rate = (t) => ({ ...t, ctr: t.imp ? (t.clk / t.imp) * 100 : null, roas: t.cost ? (t.rev / t.cost) * 100 : null });
  const statOf = (days, a, b) => rate(sum(days.slice(a, b + 1)));
  const n0 = (v) => Math.round(v).toLocaleString('ko-KR');
  const won = (v) => (v == null ? '-' : `${n0(v)}원`);   // 소진 금액: 숫자 뒤에 원
  const fmt = { ctr: (v) => (v == null ? '-' : `${v.toFixed(2)}%`), roas: (v) => (v == null ? '-' : `${n0(v)}%`) };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // 차이: CTR 은 % 소수 둘째, ROAS 는 % 정수 (p 안 붙임). 높으면 파랑 ▲, 낮으면 빨강 ▼
  // 보이는 자리까지 반올림해서 0 이면 화살표 · 색 없이 0
  const isZero = (v, key) => (key === 'roas' ? Math.round(Math.abs(v)) === 0 : Math.abs(v) < 0.005);
  const diffTxt = (v, key) => (v == null ? '-' : isZero(v, key) ? (key === 'ctr' ? '0.00%' : '0%') : `${v > 0 ? '▲' : '▼'} ${key === 'ctr' ? Math.abs(v).toFixed(2) : n0(Math.abs(v))}%`);
  const diffCls = (v, key = 'ctr') => (v == null || isZero(v, key) ? '' : v > 0 ? 'is_up' : 'is_down');
  const stateTag = (c) => `<span class="pf_state ${c.state === 'live' ? 'is_live' : ''}"><i aria-hidden="true"></i>${c.state === 'live' ? '송출 중' : '송출 중지'}</span>`;
  const qMark = (t) => `<i class="pc_q" data-tip="${t}" aria-label="${t}">?</i>`;   // 제목 · 태그 옆 ? 동그라미 (마우스 올리면 설명)
  const lowTag = `<span class="pc_low">표본 적음${qMark('기간 송출 1만 회 미만이라 CTR 이 크게 튈 수 있어요. 빼지 않고 똑같이 셈해요')}</span>`;
  // 차이 머리 툴팁 (위 표 · 사이즈 표 같은 문구)
  const TIP_DIFF = { gen: '일반 상품 고정 전체와 비교 (광고주 맞춤이 아닌 상품 고정 프레임 송출 합계)', tot: '광고주 맞춤 상품 고정 전체 합계와 비교' };
  const normQ = (s) => String(s ?? '').toLowerCase().replace(/\s+/g, '');

  /* ---------- 사이즈로 나누기 (예시) ----------
     사이즈마다 성격 (송출 비중 · CTR 배수 · ROAS 배수) + 광고주 맞춤만 따로 붙는 배수 (맞춤이 잘 맞는 사이즈 · 아닌 사이즈)
     프레임 숫자를 사이즈 비중대로 나눠서, 사이즈 합 = 프레임 숫자 (표 합계 줄과 맞음)
     [개발] 실제는 송출 로그를 프레임 × 사이즈로 쌓아서 바로 집계 */
  const SIZE_BASE = (() => {
    const r = seeded(`size:${MEDIA}`);
    return SIZES.map((s, i) => ({ s, share: (i < 3 ? 2.2 : 0.35) + r() * 1.2, ctr: 0.75 + r() * 0.55, roas: 0.8 + r() * 0.45, cCtr: 0.8 + r() * 0.45, cRoas: 0.8 + r() * 0.45 }));
  })();
  const GEN_W = SIZE_BASE.map((b) => ({ share: b.share, ctr: b.ctr, roas: b.roas }));
  const FRAME_W = Object.fromEntries(CUSTOM.map((c) => {
    const r = seeded(`csize:${c.id}`);
    const w = SIZE_BASE.map((b, i) => (i === 0 || r() < (i < 3 ? 0.85 : 0.45)   // 첫 사이즈는 늘 씀, 나머지는 프레임마다 골라 씀
      ? { share: b.share * (0.5 + r()), ctr: b.ctr * b.cCtr * (0.85 + r() * 0.3), roas: b.roas * b.cRoas * (0.85 + r() * 0.3) }
      : { share: 0, ctr: 1, roas: 1 }));
    return [c.id, w];
  }));
  const splitStat = (t, ws) => {   // 합계 t 를 비중대로 나눔 → 사이즈마다 { imp, clk, cost, rev }
    const sh = ws.reduce((a, w) => a + w.share, 0) || 1;
    const ck = ws.reduce((a, w) => a + w.share * w.ctr, 0) || 1;
    const rv = ws.reduce((a, w) => a + w.share * w.roas, 0) || 1;
    return ws.map((w) => ({ imp: (t.imp * w.share) / sh, cost: (t.cost * w.share) / sh, clk: (t.clk * w.share * w.ctr) / ck, rev: (t.rev * w.share * w.roas) / rv }));
  };

  /* ---------- 기간 ---------- */
  const st = { start: Y - 29, end: Y };
  const len = () => st.end - st.start + 1;
  const preset = () => {
    if (st.start === Y && st.end === Y) return 'yesterday';
    if (st.start === Math.min(MONTH_START, Y) && st.end === Y) return 'month';
    if (st.start === PREV_MONTH.start && st.end === PREV_MONTH.end) return 'prevMonth';
    if (st.end === Y && [7, 30].includes(len())) return String(len());
    return null;
  };

  /* ---------- 광고주마다 묶음 ---------- */
  const genStat = () => statOf(GEN, st.start, st.end);
  const addDays = (list) => DATES.map((_, i) => sum(list.map((d) => d[i])));   // 여러 프레임 일별을 하루씩 합침
  const dOf = (a, b) => (a != null && b != null ? a - b : null);
  const withDiff = (s, gen, tot) => ({ s, low: s.imp < MIN_IMP, dCtr: dOf(s.ctr, gen.ctr), dRoas: dOf(s.roas, gen.roas), dCtr2: tot ? dOf(s.ctr, tot.ctr) : null, dRoas2: tot ? dOf(s.roas, tot.roas) : null });
  const totStat = () => statOf(addDays(CUSTOM.map((x) => DAYS[x.id])), st.start, st.end);   // 광고주 맞춤 전체 (커스텀 프레임 합계)
  // 기간 기준: 그 기간에 송출이 1회라도 있는 프레임만 (켰다 껐다 했어도 송출된 날이 있으면 들어감). 송출 없는 광고주는 빠짐
  const groupsFor = (a, b) => {
    const gen = statOf(GEN, a, b);
    const tot = statOf(addDays(CUSTOM.map((x) => DAYS[x.id])), a, b);
    return ADVS.map((adv) => {
      const items = CUSTOM.filter((c) => c.adv === adv).map((c) => ({ c, ...withDiff(statOf(DAYS[c.id], a, b), gen, tot) }))
        .filter((x) => x.s.imp > 0)
        .sort((x, y) => (y.s.ctr ?? -1) - (x.s.ctr ?? -1));   // 묶음 안: CTR 높은 순 (표본 적음도 같이)
      return { adv, items, live: items.filter((x) => x.c.state === 'live').length, ...withDiff(rate(sum(items.map((x) => x.s))), gen, tot) };
    }).filter((g) => g.items.length);
  };
  const groups = () => groupsFor(st.start, st.end);
  // 사이즈별 바탕: 일반 상품 고정 전체 · 광고주 맞춤 전체 (같은 사이즈) + 프레임마다 사이즈로 나눈 숫자
  const sizeCtx = () => {
    const gen = splitStat(statOf(GEN, st.start, st.end), GEN_W).map(rate);
    const raw = SIZES.map(() => ({ imp: 0, clk: 0, cost: 0, rev: 0, frames: 0 }));
    const per = [];
    for (const c of CUSTOM) {
      const f = statOf(DAYS[c.id], st.start, st.end);
      if (!f.imp) continue;
      const parts = splitStat(f, FRAME_W[c.id]);
      per.push({ c, f, parts });
      parts.forEach((x, i) => {
        if (!x.imp) return;
        const a = raw[i];
        a.imp += x.imp; a.clk += x.clk; a.cost += x.cost; a.rev += x.rev; a.frames += 1;
      });
    }
    return { gen, raw, all: raw.map(rate), per };
  };
  // 한 줄: vsTot = 광고주 맞춤 전체 대비도 셈 (전체 보기 줄은 자기 자신이라 비움 · 아래 표 합계 줄과 같음)
  const sizeRow = (ctx, i, stat, frames, vsTot) => ({ s: SIZES[i], frames, c: stat, g: ctx.gen[i], t: ctx.all[i], low: stat.imp < MIN_IMP,
    dCtr: dOf(stat.ctr, ctx.gen[i].ctr), dRoas: dOf(stat.roas, ctx.gen[i].roas),
    dCtr2: vsTot ? dOf(stat.ctr, ctx.all[i].ctr) : null, dRoas2: vsTot ? dOf(stat.roas, ctx.all[i].roas) : null });

  /* ---------- 요약 ---------- */
  const KPI_ICONS = [
    '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>',
    '<path d="M16 20v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M22 11h-6"/>',
    '<path d="M4 18L20 6"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',
    '<path d="M3 20h18"/><rect x="5" y="11" width="3" height="7"/><rect x="10.5" y="6" width="3" height="12"/><rect x="16" y="13" width="3" height="5"/>',
    '<path d="M3 17l6-6 4 4 8-8"/><path d="M14 7h7v7"/>',
  ];
  const renderKpis = (gs) => {
    const frames = gs.reduce((a, g) => a + g.items.length, 0);   // 이 기간에 송출된 프레임
    const ok = gs.filter((g) => g.dCtr != null);   // 표본 적음도 같이 셈 (프레임 카드의 광고주 수와 맞춤)
    const hi = ok.filter((g) => g.dCtr > SAME).length;
    const lo = ok.filter((g) => g.dCtr < -SAME).length;
    const mid = ok.length - hi - lo;
    // 카드 머리: 색 아이콘 칸 + 이름 (색은 CSS .pc_kpi__1~5)
    const head = (i, label) => `<div class="pc_kpi_head"><span class="pc_kpi_ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${KPI_ICONS[i - 1]}</svg></span><span class="pc_kpi_label">${label}</span></div>`;
    // 광고주 맞춤 평균 CTR = 광고주 맞춤 프레임 전체 합계 CTR (합계 줄과 같음), 일반 = 일반 상품 고정 전체
    const tCtr = totStat().ctr;
    const gCtr = genStat().ctr;
    const tRoas = totStat().roas;
    const gRoas = genStat().roas;
    const pct = (v) => (ok.length ? (v / ok.length) * 100 : 0);
    // 평균 카드: 숫자(카드 색) + 차이 알약, 아래 한 줄 = 일반 상품 고정 전체 평균
    const avgCard = (i, label, mine, gen, f, key) => {
      const d = dOf(mine, gen);
      const cls = diffCls(d, key);
      return `<div class="pc_kpi pc_kpi__${i} pc_kpi__avg ${cls}">${head(i, label)}<b class="pc_kpi_num">${f(mine)}<span class="pc_kpi_diff ${cls}">${diffTxt(d, key)}</span></b>
        <span class="pc_kpi_sub">일반 상품 고정 전체 평균 <b>${f(gen)}</b></span></div>`;
    };
    const dist = `<div class="pc_kpi pc_kpi__4 pc_kpi__dist">${head(4, `CTR 차이 분포 광고주 <small>(${ok.length}곳)</small>`)}
        <div class="pc_dist">${[['is_up', '높음', hi], ['is_mid', '비슷', mid], ['is_down', '낮음', lo]].map(([c, t, n]) => `<div class="pc_dist_row ${c}"><span>${t}</span><span class="pc_dist_track"><i style="width:${pct(n)}%"></i></span><b>${n}</b></div>`).join('')}</div>
        <span class="pc_kpi_sub">비슷 = 일반 대비 ±${SAME.toFixed(2)}% 안</span></div>`;
    // 일반 상품 고정보다 CTR 높은 광고주: 숫자 / 광고주 수 + 오른쪽 작은 도넛(비율)
    const up = ok.filter((g) => g.dCtr > 0).length;
    const upP = ok.length ? Math.round((up / ok.length) * 100) : 0;
    const advCard = `<div class="pc_kpi pc_kpi__2">${head(2, '일반 상품 고정보다 CTR 높은 광고주')}
        <div class="pc_kpi_split"><div><b class="pc_kpi_num">${up}<small> / ${gs.length}곳</small></b><span class="pc_kpi_sub">광고주 맞춤 프레임 ${frames}개</span></div>
        <span class="pc_kpi_donut" style="--p:${upP * 3.6}deg" aria-hidden="true"><span>${upP}%</span></span></div></div>`;
    $('[data-pc-kpis]').innerHTML = advCard
      + dist
      + avgCard(3, '광고주 맞춤 평균 CTR', tCtr, gCtr, fmt.ctr, 'ctr')
      + avgCard(5, '광고주 맞춤 평균 세션 ROAS', tRoas, gRoas, fmt.roas, 'roas');
  };

  /* ---------- 사이즈별 성과 표 ---------- */
  const sizeSort = { key: 'imp', dir: 'desc' };
  let sizeAdv = null;   // null = 전체 광고주
  const SIZE_GET = { frames: (o) => o.frames, imp: (o) => o.c.imp, clk: (o) => o.c.clk, cost: (o) => o.c.cost, ctr: (o) => o.c.ctr, dCtr: (o) => o.dCtr, dCtr2: (o) => o.dCtr2, roas: (o) => o.c.roas, dRoas: (o) => o.dRoas, dRoas2: (o) => o.dRoas2 };
  const sizePv = (c) => `<button type="button" class="pf_pv" data-preview-sizes="${SIZES.join(',')}" aria-label="${esc(c.name)} 미리보기" title="미리보기"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6"/><path d="M20 4l-8.5 8.5"/><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/></svg></button>`;
  // [키, 헤더, 작은 글씨, 묶음 (CTR · 세션 ROAS 색)]
  const SIZE_COLS = [['imp', '송출 수'], ['clk', '클릭 수'], ['cost', '소진 금액'], ['ctr', 'CTR', '', 'ctr'], ['dCtr', '차이', 'vs 일반 고정 전체', 'ctr'], ['dCtr2', '차이', 'vs 맞춤 전체', 'ctr'],
    ['roas', '세션 ROAS', '', 'roas'], ['dRoas', '차이', 'vs 일반 고정 전체', 'roas'], ['dRoas2', '차이', 'vs 맞춤 전체', 'roas']];
  const SIZE_W = { imp: 'c_num', clk: 'c_num', cost: 'c_num', ctr: 'c_val', roas: 'c_rval', dRoas: 'c_rdiff', dRoas2: 'c_rdiff' };   // 세션 ROAS 는 천 자리까지라 좁게
  const renderSize = () => {
    const ctx = sizeCtx();
    const get = SIZE_GET[sizeSort.key];
    const dir = sizeSort.dir === 'desc' ? -1 : 1;
    const sortRows = (rows) => rows.sort((a, b) => ((get(a) ?? -Infinity) - (get(b) ?? -Infinity)) * dir);
    // 차이 + 아래 작은 글씨로 비교한 평균 (같은 사이즈)
    const sd = (v, key, base) => `<td class="num pc_diff ${diffCls(v, key)}"${v == null ? '' : ` data-tip="비교한 평균 ${fmt[key](base)}"`}><em>${v == null ? '-' : diffTxt(v, key)}</em></td>`;   // 한 줄: 비교한 평균은 마우스 올리면
    const sortBtn = (key, label, sub, tip) => `<button type="button" class="pf_sort" data-key="${key}" data-dir="${sizeSort.key === key ? sizeSort.dir : ''}">${label}${tip ? qMark(tip) : ''}${sub ? `<small class="pc_th_sub">${sub}</small>` : ''}</button>`;
    // 합계 줄: 사이즈 다 더한 값. 비교는 일반 상품 고정 전체 · 광고주 맞춤 전체 (사이즈 구분 없이)
    const gAll = genStat();
    const tAll = totStat();
    const totalRow = (stat, frames, vsTot) => ({ c: stat, frames, g: gAll, t: tAll,
      dCtr: dOf(stat.ctr, gAll.ctr), dRoas: dOf(stat.roas, gAll.roas),
      dCtr2: vsTot ? dOf(stat.ctr, tAll.ctr) : null, dRoas2: vsTot ? dOf(stat.roas, tAll.roas) : null });
    const nums = (o) => `<td class="num">${n0(o.c.imp)}</td><td class="num">${n0(o.c.clk)}</td><td class="num">${won(o.c.cost)}</td>
          <td class="num${o.rk === 1 ? ' is_best' : o.rk && o.rk <= 3 ? ' is_top3' : ''}">${o.low ? lowTag : ''}${o.rk ? `<span class="pc_ctr_rank${o.rk <= 3 ? ` is_${o.rk}` : ''}">${o.rk}위</span>` : ''}<b>${fmt.ctr(o.c.ctr)}</b></td>${sd(o.dCtr, 'ctr', o.g.ctr)}${sd(o.dCtr2, 'ctr', o.t.ctr)}
          <td class="num"><b>${fmt.roas(o.c.roas)}</b></td>${sd(o.dRoas, 'roas', o.g.roas)}${sd(o.dRoas2, 'roas', o.t.roas)}`;
    // 표 하나 (cnt = 프레임 수 칸 있음: 전체 보기)
    const table = (rows, cnt, tot) => {
      // 표 안 사이즈끼리 CTR 순위 (같은 값은 같은 순위, 송출 없는 줄은 없음): 1위 진하게 + 연노랑 칸, 2 · 3위 연하게, 나머지 n위 글자만 — 프레임별 성과 표와 같음
      const order = [...new Set(rows.filter((o) => o.c.imp > 0 && o.c.ctr > 0).map((o) => o.c.ctr))].sort((a, b) => b - a);
      for (const o of rows) o.rk = o.c.imp > 0 && o.c.ctr > 0 ? order.indexOf(o.c.ctr) + 1 : 0;
      return `<div class="pf_tbl_wrap"><table class="pf_tbl pc_size_tbl">
        <colgroup><col class="c_size">${cnt ? '<col class="c_cnt">' : ''}${SIZE_COLS.map(([k]) => `<col class="${SIZE_W[k] || 'c_diff'}">`).join('')}</colgroup>
        <thead><tr class="pc_th_grp"><th colspan="${cnt ? 5 : 4}"></th><th colspan="3" scope="colgroup" class="is_ctr">CTR</th><th colspan="3" scope="colgroup" class="is_roas">세션 ROAS</th></tr>
        <tr><th scope="col">사이즈</th>${cnt ? `<th scope="col" class="num">${sortBtn('frames', '프레임 수', '', '이 사이즈로 송출된 광고주 맞춤 프레임 수')}</th>` : ''}${SIZE_COLS.map(([k, l, s, g]) => `<th scope="col" class="num${g ? ` is_${g}` : ''}">${sortBtn(k, l, s, s && (s.includes('맞춤') ? TIP_DIFF.tot : TIP_DIFF.gen))}</th>`).join('')}</tr></thead>
        <tbody>${tot ? `<tr class="pc_size_total">
          <td><span class="pc_size_name">합계</span></td>${cnt ? `<td class="num">${tot.frames}</td>` : ''}${nums(tot)}</tr>` : ''}${sortRows(rows).map((o) => `<tr${o.low ? ' class="is_low"' : ''}>
          <td><span class="pc_size_name">${o.s}</span></td>${cnt ? `<td class="num">${o.frames}</td>` : ''}${nums(o)}</tr>`).join('')
          || `<tr class="empty"><td colspan="${cnt ? 11 : 10}">송출이 없습니다.</td></tr>`}</tbody></table></div>`;
    };
    let html;
    if (!sizeAdv) {
      const rows = SIZES.map((s, i) => (ctx.raw[i].frames ? sizeRow(ctx, i, ctx.all[i], ctx.raw[i].frames, false) : null)).filter(Boolean);
      html = table(rows, true, totalRow(tAll, ctx.per.length, false));   // 전체 = 광고주 맞춤 전체라 맞춤 전체 대비는 비움
    } else {
      // 고른 광고주: 프레임마다 표 하나 (프레임 이름 · 미리보기 · 상태 · 그 프레임 합계)
      const mine = ctx.per.filter((p) => p.c.adv === sizeAdv);
      html = mine.map((p) => {
        const rows = p.parts.map((x, i) => (x.imp ? sizeRow(ctx, i, rate(x), 1, true) : null)).filter(Boolean);
        return `<div class="pc_size_frame">
          <div class="pc_size_frame_head"><b>${esc(p.c.name)}</b>${sizePv(p.c)}${stateTag(p.c)}</div>
          ${table(rows, false, totalRow(rate(p.f), 1, true))}</div>`;
      }).join('') || '<p class="pc_size_empty">이 기간에 송출된 프레임이 없어요</p>';
    }
    $('[data-pc-size-tables]').innerHTML = html;
  };

  /* ---------- 일별 추이에 올린 광고주 (표 · 추이 둘 다 씀) ---------- */
  const PICK_MAX = 5;
  const PICK_COLORS = ['#F2994A', '#27AE60', '#9B51E0', '#EB5757', '#2D9CDB'];
  let picks = [];

  /* ---------- 비교 표 ---------- */
  const tbl = { q: '', adv: null, frame: null, live: false, sort: { key: 'dCtr', dir: 'desc' }, page: 1, open: new Set() };
  const SORT_GET = { imp: (o) => o.s.imp, clk: (o) => o.s.clk, cost: (o) => o.s.cost, ctr: (o) => o.s.ctr, dCtr: (o) => o.dCtr, dCtr2: (o) => o.dCtr2, roas: (o) => o.s.roas, dRoas: (o) => o.dRoas, dRoas2: (o) => o.dRoas2 };
  const sorted = (rows) => {
    const get = SORT_GET[tbl.sort.key];
    const m = tbl.sort.dir === 'asc' ? 1 : -1;
    return [...rows].sort((a, b) => ((get(a) ?? -1e12) - (get(b) ?? -1e12)) * m);
  };
  const diffCell = (v, key) => `<td class="num pc_diff ${diffCls(v, key)}"><em>${diffTxt(v, key)}</em></td>`;   // 차이: 글자만 (▲ 파랑 · ▼ 빨강)
  const renderTable = (gs) => {
    tbl.gs = gs;   // 검색 목록도 같은 기간의 광고주 · 프레임으로
    for (const b of $$('.pc_tbl .pf_sort')) b.dataset.dir = b.dataset.key === tbl.sort.key ? tbl.sort.dir : '';
    const all = gs.flatMap((g) => g.items);
    const gen = genStat();
    const base = `<tr class="pc_base">
        <td class="pc_no">-</td><td colspan="3"><div class="pf_name"><span class="pc_toggle_gap" aria-hidden="true"></span><b>일반 상품 고정 전체</b><span class="pc_base_tag">기준${qMark('광고주 맞춤이 아닌 상품 고정 프레임 송출 합계. 아래 차이는 이 값과 비교해요')}</span></div></td>
        <td class="pf_state_col">-</td>
        <td class="num">${n0(gen.imp)}</td><td class="num">${n0(gen.clk)}</td><td class="num">${won(gen.cost)}</td>
        <td class="num"><b>${fmt.ctr(gen.ctr)}</b></td><td class="num">-</td><td class="num">-</td>
        <td class="num"><b>${fmt.roas(gen.roas)}</b></td><td class="num">-</td><td class="num">-</td>
      </tr>`;
    // 광고주 맞춤 전체 (커스텀 프레임 합계) — 기준 바로 아래, 검색 · 송출 중만과 상관없이 늘 전체
    const tot = withDiff(totStat(), gen);
    const total = `<tr class="pc_base pc_total">
        <td class="pc_no">-</td><td colspan="3"><div class="pf_name"><span class="pc_toggle_gap" aria-hidden="true"></span><b>광고주 맞춤 상품 고정 전체</b><span class="pc_base_tag">합계${qMark('광고주 맞춤 프레임 전체 합계. 검색 · 송출 중만과 상관없이 늘 전체예요')}</span></div></td>
        <td class="pf_state_col">-</td>
        <td class="num">${n0(tot.s.imp)}</td><td class="num">${n0(tot.s.clk)}</td><td class="num">${won(tot.s.cost)}</td>
        <td class="num"><b>${fmt.ctr(tot.s.ctr)}</b></td>${diffCell(tot.dCtr, 'ctr')}<td class="num">-</td>
        <td class="num"><b>${fmt.roas(tot.s.roas)}</b></td>${diffCell(tot.dRoas, 'roas')}<td class="num">-</td>
      </tr>`;
    const nums = (o, rank = null) => `<td class="num">${n0(o.s.imp)}</td><td class="num">${n0(o.s.clk)}</td><td class="num">${won(o.s.cost)}</td>
        <td class="num pc_ctr_cell${rank === 1 ? ' is_best' : rank && rank <= 3 ? ' is_top3' : ''}"><b>${rank ? `<span class="pc_ctr_rank${rank <= 3 ? ` is_${rank}` : ''}">${rank}위</span>` : ''}${fmt.ctr(o.s.ctr)}</b></td>${diffCell(o.dCtr, 'ctr')}${diffCell(o.dCtr2, 'ctr')}
        <td class="num"><b>${fmt.roas(o.s.roas)}</b></td>${diffCell(o.dRoas, 'roas')}${diffCell(o.dRoas2, 'roas')}`;
    const q = normQ(tbl.q);
    // 목록에서 고르면 그 광고주 (또는 프레임) 만, 치는 중이면 이름이 맞는 것
    const hit = (x) => (tbl.adv ? x.c.adv === tbl.adv && (!tbl.frame || x.c.id === tbl.frame) : !q || normQ(x.c.adv).includes(q) || normQ(x.c.name).includes(q));
    // CTR 순위 (같은 값은 같은 순위, 표본 적음 포함): 광고주 줄 = 광고주끼리 (광고주 프레임 합계 CTR), 펼친 프레임 줄 = 그 광고주 안 프레임끼리
    const rankBy = (list) => { const v = [...new Set(list.filter((o) => o.s.ctr > 0).map((o) => o.s.ctr))].sort((a, b) => b - a); return (o) => (o.s.ctr > 0 ? v.indexOf(o.s.ctr) + 1 : null); };   // 클릭 0 (CTR 0) 은 순위 없음
    const advRank = rankBy(gs);
    // 프레임 미리보기 (목록 · 프레임별 성과와 같은 common.js 모달)
    const pvBtn = (c) => `<button type="button" class="pf_pv" data-preview-sizes="${SIZES.join(',')}" aria-label="${esc(c.name)} 미리보기" title="미리보기"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6"/><path d="M20 4l-8.5 8.5"/><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/></svg></button>`;
    // 일별 추이에 선 넣기 / 빼기 (최대 PICK_MAX)
    const sizeBtn = (adv) => `<button type="button" class="pc_trend_btn pc_size_btn" data-pc-size-go="${esc(adv)}" aria-pressed="${sizeAdv === adv}" title="아래 광고주 맞춤 사이즈별 성과에서 이 광고주 보기"><svg class="pc_btn_ic" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg><span>사이즈</span></button>`;
    const trendBtn = (adv) => { const on = picks.includes(adv); return `<button type="button" class="pc_trend_btn" data-pc-trend-add="${esc(adv)}" aria-pressed="${on}"${!on && picks.length >= PICK_MAX ? ' disabled' : ''} title="${on ? '일별 추이에서 빼기' : '일별 추이에 선 추가'}"><svg class="pc_btn_ic" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/></svg><span>추이</span></button>`; };
    const chev = (g, open) => `<button type="button" class="pf_dim_toggle" aria-expanded="${open}" aria-label="${esc(g.adv)} 프레임 보기"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>`;
    const gap = '<span class="pc_toggle_gap" aria-hidden="true"></span>';
    const rows = sorted(gs).filter((g) => g.items.some((x) => hit(x) && (!tbl.live || x.c.state === 'live')));
    const draw = (g, i) => {
      const no = (tbl.page - 1) * PAGE + i + 1;   // 번호 = 지금 정렬 순위 (페이지 이어서)
      const multi = g.items.length > 1;
      const open = multi && (tbl.open.has(g.adv) || (!tbl.adv && q && !normQ(g.adv).includes(q)));   // 프레임 이름으로 찾으면 펼쳐서 보임
      const one = g.items[0];
      const head = `<tr class="pc_adv_row${multi ? ' is_multi' : ''}${open ? ' is_open' : ''}${g.low ? ' is_low' : ''}"${multi ? ` data-pc-open="${esc(g.adv)}"` : ''}>
          <td class="pc_no">${no}</td>
          <td><div class="pf_name">${multi ? chev(g, open) : gap}<b title="${esc(g.adv)}">${esc(g.adv)}</b>${g.low ? lowTag : ''}</div></td>
          <td class="pc_act">${trendBtn(g.adv)}${sizeBtn(g.adv)}</td>
          <td><div class="pf_name pc_frame">${multi ? `<small class="pc_code pc_n">프레임 ${g.items.length}개</small>` : `<b title="${esc(one.c.name)}">${esc(one.c.name)}</b>${pvBtn(one.c)}`}</div></td>
          <td class="pf_state_col">${multi ? `<span class="pc_live_n">송출 중 <b>${g.live}</b> / ${g.items.length}</span>` : stateTag(one.c)}</td>${nums(g, advRank(g))}</tr>`;
      const inRank = rankBy(g.items);
      const subs = open ? g.items.filter((x) => (!tbl.live || x.c.state === 'live') && (!tbl.frame || x.c.id === tbl.frame)).map((x) => `<tr class="pc_sub${x.low ? ' is_low' : ''}">
          <td class="pc_no"></td><td></td><td class="pc_act"></td>
          <td><div class="pf_name pc_frame pc_sub_name"><b title="${esc(x.c.name)}">${esc(x.c.name)}</b>${x.low ? lowTag : ''}${pvBtn(x.c)}</div></td>
          <td class="pf_state_col">${stateTag(x.c)}</td>${nums(x, inRank(x))}</tr>`).join('') : '';
      return head + subs;
    };
    const pages = Math.max(1, Math.ceil(rows.length / PAGE));
    tbl.page = Math.min(tbl.page, pages);
    const shown = rows.slice((tbl.page - 1) * PAGE, tbl.page * PAGE);
    $('[data-pc-rows]').innerHTML = base + total + (shown.map(draw).join('') || `<tr class="empty"><td colspan="14">${q || tbl.adv ? '검색 결과가 없습니다.' : '송출이 없습니다.'}</td></tr>`);
    $('[data-pc-count]').innerHTML = `<span>광고주 <b>${rows.length}곳</b></span><span>프레임 <b>${tbl.frame ? rows.length : rows.reduce((a, g) => a + g.items.length, 0)}개</b></span>`;
    const pager = $('[data-pc-pager]');
    pager.hidden = pages < 2;
    const btn = (to, label, off) => `<button type="button" class="pg_btn pg_nav" data-page="${to}"${off ? ' disabled' : ''}>${label}</button>`;
    pager.innerHTML = btn(tbl.page - 1, '‹ 이전', tbl.page === 1)
      + Array.from({ length: pages }, (_, i) => `<button type="button" class="pg_btn pg_num" data-page="${i + 1}"${i + 1 === tbl.page ? ' aria-current="page"' : ''}>${i + 1}</button>`).join('')
      + btn(tbl.page + 1, '다음 ›', tbl.page === pages);
  };

  /* ---------- 일별 추이: 광고주 맞춤 전체 vs 일반 상품 고정 전체 + 고른 광고주 (최대 5곳) ---------- */
  let trendKey = 'ctr';
  let chart = null;
  // 위 거르기 기간을 그대로 따라감 (전일까지)
  const trendSpan = () => {
    const end = Math.min(st.end, Y);   // 일별 추이는 전일까지
    return { start: Math.min(st.start, end - 6), end };   // 하루만 골라도 최근 7일은 보이게
  };
  const renderPicks = () => {
    const input = $('[data-pc-adv-search]');
    input.placeholder = picks.length >= PICK_MAX ? `최대 ${PICK_MAX}곳 · 추가된 광고주 눌러서 빼기` : '광고주ID 검색해서 선 추가';
    renderAdvMenu();
  };
  const renderTrend = () => {
    renderPicks();
    for (const b of $$('[data-pc-trend-key] button')) b.setAttribute('aria-pressed', String(b.dataset.v === trendKey));
    const { start, end } = trendSpan();
    // 그린 기간 글자는 안 적음 (하루만 고르면 그날까지 최근 7일을 그리지만 날짜는 안 보임)
    const idx = Array.from({ length: end - start + 1 }, (_, n) => start + n);
    const val = (days, i) => statOf(days, i, i)[trendKey];
    const isCount = trendKey === 'imp' || trendKey === 'clk';
    const fmtV = (v) => (isCount ? n0(v) : trendKey === 'ctr' ? fmt.ctr(v) : fmt.roas(v));
    const skyFill = (ctx) => {
      const a = ctx.chart.chartArea;
      if (!a) return 'rgba(79, 147, 242, .12)';
      const g = ctx.chart.ctx.createLinearGradient(0, a.top, 0, a.bottom);
      g.addColorStop(0, 'rgba(79, 147, 242, .22)');
      g.addColorStop(1, 'rgba(79, 147, 242, 0)');
      return g;
    };
    const line = (label, days, color, extra = {}) => ({ label, data: idx.map((i) => val(days, i)), borderColor: color, backgroundColor: color, borderWidth: 2, pointRadius: 0, tension: 0.3, ...extra });
    if (typeof Chart === 'undefined') return;
    chart?.destroy();
    chart = new Chart($('[data-pc-chart] canvas'), {
      type: 'line',
      data: { labels: idx.map((i) => md(DATES[i])), datasets: [
        // 광고주 맞춤 전체: 선 아래 연한 하늘 채움 (위 진하게 → 아래 투명)
        line('광고주 맞춤 전체', addDays(CUSTOM.map((x) => DAYS[x.id])), '#4F93F2', { borderWidth: 2.4, pointHoverRadius: 4, fill: 'origin', backgroundColor: skyFill }),
        line('일반 상품 고정 전체', GEN, '#C3CAD6', { borderDash: [5, 4], borderWidth: 1.6 }),
        ...picks.map((ad, i) => line(ad, addDays(CUSTOM.filter((x) => x.adv === ad).map((x) => DAYS[x.id])), PICK_COLORS[i], { borderWidth: 1.6 })),
      ] },
      options: {
        responsive: true, maintainAspectRatio: false, animation: false,
        interaction: { mode: 'index', intersect: false },
        plugins: { legend: { display: false },   // 범례는 위 제목 줄에 HTML 로 (오른쪽 · 버튼과 가운데 맞춤)
          tooltip: { callbacks: { label: (x) => ` ${x.dataset.label}: ${fmtV(x.raw)}`, labelColor: (x) => ({ borderColor: x.dataset.borderColor, backgroundColor: x.dataset.borderColor }) } } },
        scales: { y: { beginAtZero: isCount, ticks: { callback: (v) => (isCount ? n0(v) : trendKey === 'ctr' ? `${Number(v).toFixed(2)}%` : `${n0(v)}%`) }, grid: { color: '#EEF2F8' } }, x: { grid: { display: false } } },
      },
    });
    // 범례 칩 (선 색으로 연하게 채움): 누르면 그 선 숨김 / 보임 · 추가한 광고주 칩은 × 로 빼기
    $('[data-pc-legend]').innerHTML = chart.data.datasets.map((d, i) => {
      const ad = picks.includes(d.label);
      return `<button type="button" class="pc-leg${ad ? ' is_ad' : ''}" data-pc-leg="${i}" aria-pressed="true" style="--c:${d.borderColor}"><i class="${d.borderDash ? 'is_dash' : ''}" aria-hidden="true"></i>${esc(d.label)}${ad ? `<span class="pc_leg_x" data-pc-unpick="${esc(d.label)}" role="button" aria-label="${esc(d.label)} 빼기">×</span>` : ''}</button>`;
    }).join('');
  };
  // 표 고정 칸 left: 광고주 칸 폭이 화면 따라 변하니 재서 넣음
  const stickyTbl = $('.pc_tbl');
  const setSticky = () => {
    const r = stickyTbl.tHead.rows[stickyTbl.tHead.rows.length - 1];
    const l3 = r.cells[0].getBoundingClientRect().width + r.cells[1].getBoundingClientRect().width;
    stickyTbl.style.setProperty('--pc-l3', `${l3}px`);
    const l4 = l3 + r.cells[2].getBoundingClientRect().width;
    stickyTbl.style.setProperty('--pc-l4', `${l4}px`);
    stickyTbl.style.setProperty('--pc-l5', `${l4 + r.cells[3].getBoundingClientRect().width}px`);
  };
  new ResizeObserver(setSticky).observe(stickyTbl);
  $('[data-pc-legend]').addEventListener('click', (ev) => {
    const x = ev.target.closest('[data-pc-unpick]');
    if (x) { picks = picks.filter((a) => a !== x.dataset.pcUnpick); renderTrend(); redrawTable(); return; }
    const b = ev.target.closest('[data-pc-leg]');
    if (!b || !chart) return;
    const i = Number(b.dataset.pcLeg);
    const on = !chart.isDatasetVisible(i);
    chart.setDatasetVisibility(i, on);
    chart.update();
    b.setAttribute('aria-pressed', String(on));
  });

  /* ---------- 전부 다시 그리기 ---------- */
  const dateInput = $('[data-date]');
  let picker = null;
  const render = () => {
    const p = preset();
    for (const b of $$('[data-f="days"] button')) b.setAttribute('aria-pressed', String(b.dataset.v === p));
    picker?.setDate([DATES[st.start], DATES[st.end]], false);
    const gs = groups();
    renderKpis(gs);
    renderSize();
    renderTable(gs);
    renderTrend();
  };
  const redrawTable = () => renderTable(groups());

  /* ---------- 거르기 ---------- */
  $('[data-f="days"]').addEventListener('click', (ev) => {
    const b = ev.target.closest('button[data-v]');
    if (!b) return;
    const v = b.dataset.v;
    if (v === 'yesterday') { st.start = Y; st.end = Y; }
    else if (v === 'month') { st.start = Math.min(MONTH_START, Y); st.end = Y; }   // 당월 1일 ~ 전일 (1일이면 전일 하루)
    else if (v === 'prevMonth') { st.start = PREV_MONTH.start; st.end = PREV_MONTH.end; }
    else { st.end = Y; st.start = Y - Number(v) + 1; }
    render();
  });
  if (dateInput && typeof flatpickr === 'function') {
    picker = flatpickr(dateInput, {
      mode: 'range',
      locale: { ...(flatpickr.l10ns.ko ?? {}), rangeSeparator: ' ~ ' },
      dateFormat: 'Y.m.d',
      minDate: DATES[Math.min(T - PICK_DAYS + 1, PREV_MONTH.start)],   // 전월 1일까지는 고를 수 있게
      maxDate: DATES[Y],   // 당일은 못 고름 (전일까지)
      disableMobile: true,
      onClose: (sel) => {
        if (!sel.length) return render();
        st.start = dayIndex(sel[0]);
        st.end = dayIndex(sel[sel.length - 1]);
        render();
      },
    });
  }
  // 사이즈별 표: 칸 눌러 정렬 (같은 칸 다시 누르면 반대로)
  $('[data-pc-size-tables]').addEventListener('click', (ev) => {   // 표가 여러 개라도 정렬은 같이
    const b = ev.target.closest('.pf_sort');
    if (!b) return;
    const k = b.dataset.key;
    Object.assign(sizeSort, { key: k, dir: sizeSort.key === k && sizeSort.dir === 'desc' ? 'asc' : 'desc' });
    renderSize();
  });
  // 검색창 아래 목록: 위아래 키 · Enter · Esc · x (표 검색 · 사이즈별 광고주 고르기 같이 씀)
  //   items() 목록, html(항목) → { cls, on, body }, typed() 글자를 칠 때, pick(항목 | null) 고를 때 / 지울 때, first: 처음 짚는 줄 (-1 = 없음)
  const searchMenu = ({ input, menu, clear, items, html, typed, pick, first }) => {
    let open = false;
    let idx = first;
    const render = () => {
      menu.hidden = !open;
      input.setAttribute('aria-expanded', String(open));
      clear.hidden = !input.value;
      if (!open) return;
      const list = items();
      idx = Math.min(idx, list.length - 1);
      menu.innerHTML = list.map((x, i) => { const { cls = '', on = false, body } = html(x); return `<li role="option" aria-selected="${on}" data-i="${i}" class="${cls}${i === idx ? ' is_active' : ''}">${body}</li>`; }).join('')
        || '<li class="pc_adv_empty">검색 결과가 없습니다.</li>';
      menu.querySelector('.is_active')?.scrollIntoView({ block: 'nearest' });
    };
    const show = (on) => { open = on; idx = first; render(); };
    const choose = (x) => { pick(x); show(false); };
    input.addEventListener('focus', () => show(true));
    input.addEventListener('click', () => { if (!open) show(true); });
    input.addEventListener('input', () => { typed(); show(true); });
    input.addEventListener('blur', () => setTimeout(() => show(false), 120));
    input.addEventListener('keydown', (ev) => {
      if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
        ev.preventDefault();
        open = true;
        idx = ev.key === 'ArrowDown' ? idx + 1 : Math.max(idx - 1, 0);
        render();
      } else if (ev.key === 'Enter') {
        ev.preventDefault();
        const x = open && items()[idx];
        if (x) choose(x); else show(false);
      } else if (ev.key === 'Escape') { ev.preventDefault(); show(false); }   // 브라우저가 글자까지 지우지 않게
    });
    for (const el of [menu, clear]) el.addEventListener('mousedown', (ev) => ev.preventDefault());   // 눌러도 검색창 포커스 유지
    menu.addEventListener('click', (ev) => { const li = ev.target.closest('[data-i]'); if (li) choose(items()[li.dataset.i]); });
    clear.addEventListener('click', () => { pick(null); input.focus(); show(true); });
    return () => show(false);
  };
  // 사이즈별: 광고주 고르기. 고른 광고주는 검색창에 그대로 남김 (지우면 전체)
  const sInput = $('[data-pc-size-adv]');
  const setSizeAdv = (ad) => { sizeAdv = ad; renderSize(); redrawTable(); };   // 표 [사이즈] 버튼도 같이
  const closeSizeMenu = searchMenu({
    input: sInput, menu: $('[data-pc-size-adv-list]'), clear: $('[data-pc-size-clear]'), first: 0,
    items: () => { const q = sizeAdv ? '' : normQ(sInput.value); return ADVS.filter((a) => !q || normQ(a).includes(q)); },   // 고른 광고주 이름이 창에 있으면 목록은 전체
    html: (a) => ({ on: a === sizeAdv, cls: a === sizeAdv ? 'is_picked' : '', body: `${esc(a)}${a === sizeAdv ? '<span class="pc_adv_on">✓ 보는 중</span>' : ''}` }),
    typed: () => { if (sizeAdv) setSizeAdv(null); },   // 고친 글자면 고른 것 풀림 → 전체
    pick: (a) => { sInput.value = a ?? ''; setSizeAdv(a); },
  });
  const pickSizeAdv = (ad) => { sInput.value = ad ?? ''; setSizeAdv(ad); closeSizeMenu(); };
  // 표 검색: 광고주ID · 프레임 이름. 목록은 광고주 아래에 그 광고주 프레임 (프레임 이름으로 찾으면 맞는 프레임만)
  const tInput = $('[data-pc-search]');
  const setTbl = (v) => { Object.assign(tbl, { q: '', adv: null, frame: null, page: 1 }, v); redrawTable(); };
  searchMenu({
    input: tInput, menu: $('[data-pc-search-list]'), clear: $('[data-pc-search-clear]'), first: -1,
    items: () => {
      const q = normQ(tbl.q);
      return tbl.gs.flatMap((g) => {
        const all = normQ(g.adv).includes(q);
        const frames = CUSTOM.filter((c) => g.items.some((x) => x.c === c) && (!tbl.live || c.state === 'live') && (all || normQ(c.name).includes(q)));
        return frames.length ? [{ adv: g.adv, n: g.items.length }, ...frames.map((c) => ({ adv: g.adv, c }))] : [];
      });
    },
    html: ({ adv, n, c }) => (c
      ? { cls: 'pc_adv_frame', on: tbl.frame === c.id, body: markText(c.name, tbl.q.trim()) }
      : { cls: 'pc_adv_id', on: tbl.adv === adv && !tbl.frame, body: `<b>${markText(adv, tbl.q.trim())}</b><small>프레임 ${n}개</small>` }),
    typed: () => setTbl({ q: tInput.value }),
    pick: (x) => {
      tInput.value = x ? x.adv + (x.c ? ` · ${x.c.name}` : '') : '';
      if (x) tbl.open.add(x.adv);
      setTbl(x ? { adv: x.adv, frame: x.c?.id ?? null } : {});
    },
  });
  $('[data-pc-live]').addEventListener('change', (ev) => { tbl.live = ev.target.checked; tbl.page = 1; redrawTable(); });
  $('.pc_tbl thead').addEventListener('click', (ev) => {
    const b = ev.target.closest('.pf_sort');
    if (!b) return;
    const k = b.dataset.key;
    tbl.sort = { key: k, dir: tbl.sort.key === k && tbl.sort.dir === 'desc' ? 'asc' : 'desc' };
    tbl.page = 1;
    redrawTable();
  });
  $('[data-pc-rows]').addEventListener('click', (ev) => {
    const tb = ev.target.closest('[data-pc-trend-add]');
    if (tb) {
      const ad = tb.dataset.pcTrendAdd;
      const add = !picks.includes(ad);
      if (!add) picks = picks.filter((a) => a !== ad); else if (picks.length < PICK_MAX) picks.push(ad);
      renderTrend();
      redrawTable();
      if (add) $('.pc_trend').scrollIntoView({ behavior: 'smooth', block: 'start' });   // 넣을 때만 위 일별 추이로 (사이즈 버튼과 같게)
      return;
    }
    const sb = ev.target.closest('[data-pc-size-go]');
    if (sb) {   // 같은 광고주 다시 누르면 전체로
      pickSizeAdv(sizeAdv === sb.dataset.pcSizeGo ? null : sb.dataset.pcSizeGo);
      if (sizeAdv) $('.pc_size').scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (ev.target.closest('[data-preview-sizes]')) return;   // 미리보기는 common.js 가 받음
    const tr = ev.target.closest('[data-pc-open]');
    if (!tr) return;
    const k = tr.dataset.pcOpen;
    if (tbl.open.has(k)) tbl.open.delete(k); else tbl.open.add(k);
    redrawTable();
  });
  $('[data-pc-pager]').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-page]');
    if (!b || b.disabled) return;
    tbl.page = Number(b.dataset.page);
    redrawTable();
    $('.pc_tbl_head').scrollIntoView({ block: 'nearest' });
  });
  // 일별 추이: 광고주 고르기 (입력 + 높이 제한 메뉴 · 위아래 키 · Enter · 클릭)
  const advInput = $('[data-pc-adv-search]');
  const advMenu = $('[data-pc-adv-list]');
  let menuOpen = false;
  let menuIdx = 0;
  const menuItems = () => {
    const q = normQ(advInput.value);
    // 추가된 광고주 (표 [추이] 로 넣은 것 포함) 는 맨 위에 ✓ 표시, 누르면 빠짐
    const hit = ADVS.filter((a) => !q || normQ(a).includes(q));
    return [...picks.filter((a) => hit.includes(a)), ...hit.filter((a) => !picks.includes(a))];   // 추가된 건 넣은 순서 (선 색 순서와 같음)
  };
  const pick = (ad) => {
    if (!ad) return;
    if (picks.includes(ad)) picks = picks.filter((a) => a !== ad);
    else if (picks.length < PICK_MAX) picks.push(ad);
    else return;
    advInput.value = '';
    menuOpen = false;
    renderTrend();
    redrawTable();   // 표 [추이] 버튼도 같이
  };
  const closeMenu = () => { menuOpen = false; renderAdvMenu(); };
  function renderAdvMenu() {
    const items = menuItems();
    const open = menuOpen;
    advMenu.hidden = !open;
    advInput.setAttribute('aria-expanded', String(open));
    if (!open) return;
    menuIdx = Math.min(menuIdx, Math.max(items.length - 1, 0));
    advMenu.innerHTML = items.length
      ? items.map((a, i) => {
        const on = picks.includes(a);
        const off = !on && picks.length >= PICK_MAX;   // 5곳 다 차면 새로 못 넣음
        const cls = [i === menuIdx ? 'is_active' : '', on ? 'is_picked' : '', off ? 'is_off' : ''].filter(Boolean).join(' ');
        const dot = on ? `<i style="--c:${PICK_COLORS[picks.indexOf(a)]}" aria-hidden="true"></i>` : '';
        return `<li role="option" aria-selected="${i === menuIdx}" aria-checked="${on}"${off ? ' aria-disabled="true"' : ''} data-pc-adv="${esc(a)}"${cls ? ` class="${cls}"` : ''}>${dot}${esc(a)}${on ? '<span class="pc_adv_on">✓ 추가됨</span>' : ''}</li>`;
      }).join('')
      : '<li class="pc_adv_empty">검색 결과가 없습니다.</li>';
    advMenu.querySelector('.is_active')?.scrollIntoView({ block: 'nearest' });
  }
  advInput.addEventListener('focus', () => { menuOpen = true; menuIdx = 0; renderAdvMenu(); });
  advInput.addEventListener('input', () => { menuOpen = true; menuIdx = 0; renderAdvMenu(); });
  advInput.addEventListener('blur', () => setTimeout(closeMenu, 120));
  advInput.addEventListener('keydown', (ev) => {
    const items = menuItems();
    if (ev.key === 'ArrowDown') { ev.preventDefault(); menuOpen = true; menuIdx = Math.min(menuIdx + 1, items.length - 1); renderAdvMenu(); }
    else if (ev.key === 'ArrowUp') { ev.preventDefault(); menuIdx = Math.max(menuIdx - 1, 0); renderAdvMenu(); }
    else if (ev.key === 'Enter') { ev.preventDefault(); if (menuOpen) pick(items[menuIdx]); }
    else if (ev.key === 'Escape') { closeMenu(); }
  });
  advMenu.addEventListener('mousedown', (ev) => ev.preventDefault());   // 클릭해도 입력창 포커스 안 빠지게
  advMenu.addEventListener('click', (ev) => {
    const li = ev.target.closest('[data-pc-adv]');
    if (li) pick(li.dataset.pcAdv);
  });
  $('[data-pc-trend-key]').addEventListener('click', (ev) => {
    const b = ev.target.closest('button[data-v]');
    if (!b) return;
    trendKey = b.dataset.v;
    renderTrend();
  });
  render();

}
