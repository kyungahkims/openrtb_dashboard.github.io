/* =========================================================
   목록 페이지 (전체 프레임 리스트 · 상품 고정 · 상품 오토 · 비상품)
   - 사이즈 펼치기 · 사용 토글 · 상태 카드 · 검색
   - common.js 다음에 불러옵니다
   ========================================================= */
{
  const sizeRows = (id) => $$(`tr[data-size-row][data-frame="${id}"]`);
  let filterState = 'all';

  /* ---------- 사이즈 펼치기 / 접기 ---------- */
  for (const btn of $$('[data-expand]')) {
    btn.addEventListener('click', () => {
      const id = btn.dataset.expand;
      const open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(open));
      for (const tr of $$(`tr[data-frame="${id}"]`)) {
        if (tr.hasAttribute('data-more-row')) { tr.hidden = true; continue; }
        tr.hidden = !open || tr.classList.contains('is-filtered');
      }
    });
    // 상품 고정: 프레임 줄 아무 곳이나 눌러도 펼치기 / 접기 (버튼 · 링크 · 토글은 제외)
    const row = btn.closest('tr[data-frame-row]');
    row?.classList.add('is-toggle-row');
    row?.addEventListener('click', (ev) => {
      if (ev.target.closest('button, a, input, label, select')) return;
      btn.click();
    });
  }

  /* ---------- 상태 개수 ---------- */
  const updateCounts = () => {
    const rows = $$('tr[data-frame-row]');
    const n = { all: rows.length, live: 0, paused: 0 };
    for (const r of rows) n[r.dataset.state] += 1;
    for (const el of $$('[data-count]')) el.textContent = n[el.dataset.count];
    for (const el of $$('[data-group-sum]')) {
      const rs = $$(`tr[data-frame-row][data-group="${el.dataset.groupSum}"]`);
      const live = rs.filter((r) => r.dataset.state === 'live').length;
      const nums = { all: rs.length, live, paused: rs.length - live };
      const slots = $$('[data-n]', el);
      if (slots.length) for (const b of slots) b.textContent = nums[b.dataset.n];   // 그룹 제목: 전체 | 사용 중 | 중지
      else el.textContent = `${nums.all}개 · 사용 중 ${nums.live} · 중지 ${nums.paused}`;
    }
  };

  /* ---------- 사용 토글 ----------
     프레임 토글: 모든 사이즈 같이 켜고 끔
     사이즈 토글: 프레임이 중지여도 하나씩 켤 수 있음, 하나라도 켜져 있으면 프레임은 사용 중 */
  const syncFrame = (id) => {
    const row = $(`tr[data-frame-row][data-id="${id}"]`);
    if (!row) return;
    const main = $('input[data-frame-switch]', row);
    const sw = $$(`input[data-size-switch][data-frame="${id}"]`);
    if (sw.length) {
      const on = sw.filter((i) => i.checked).length;
      main.checked = on > 0;
      const sum = $('[data-size-sum]', row);
      if (sum) sum.textContent = on > 0 ? `사용 ${on} · 끔 ${sw.length - on}` : '전체 중지';
      for (const i of sw) i.closest('tr').classList.toggle('is-off', !i.checked);
    }
    row.dataset.state = main.checked ? 'live' : 'paused';
    updateCounts();
  };
  for (const input of $$('input[data-frame-switch]')) {
    input.addEventListener('change', () => {
      const id = input.closest('tr').dataset.id;
      for (const i of $$(`input[data-size-switch][data-frame="${id}"]`)) i.checked = input.checked;
      syncFrame(id);
      // [개발] 프레임 사용 / 중지 저장
    });
  }
  for (const input of $$('input[data-size-switch]')) {
    input.addEventListener('change', () => {
      syncFrame(input.dataset.frame);
      // [개발] 사이즈 사용 / 중지 저장
    });
  }

  /* ---------- 상태 카드 + 검색 ---------- */
  const cards = $$('[data-filter]');
  const searchInput = $('[data-search-input]');
  const searchClear = $('[data-search-clear]');
  const searchResult = $('[data-search-result]');
  const otherHint = $('[data-other-hint]');

  const applyFilter = () => {
    const q = norm(searchInput?.value);
    let shown = 0;
    for (const row of $$('tr[data-frame-row]')) {
      const id = row.dataset.id;
      const kids = sizeRows(id);
      const more = $(`tr[data-more-row][data-frame="${id}"]`);
      const btn = $(`[data-expand="${id}"]`, row);
      const frameHit = !q || norm(row.dataset.search).includes(q);
      const hits = q && !frameHit ? kids.filter((k) => norm(k.dataset.search).includes(q)) : [];
      const stateOk = q ? true : (filterState === 'all' || row.dataset.state === filterState); // 검색은 상태 탭과 상관없이
      const visible = stateOk && (frameHit || hits.length > 0);
      row.hidden = !visible;
      if (visible) shown += 1;

      for (const k of kids) {
        const isHit = hits.includes(k);
        k.classList.toggle('is-hit', isHit);
        k.classList.toggle('is-filtered', hits.length > 0 && !isHit);
      }
      if (!kids.length) continue;
      if (hits.length) btn?.setAttribute('aria-expanded', 'true');
      const open = btn ? btn.getAttribute('aria-expanded') === 'true' : true;
      for (const k of kids) k.hidden = !visible || !open || k.classList.contains('is-filtered');
      if (more) {
        const rest = kids.length - hits.length;
        more.hidden = !visible || !hits.length || rest <= 0;
        $('[data-more-text]', more).textContent = `나머지 ${rest}개 사이즈 보기`;
      }
    }

    for (const tr of $$('[data-empty-row]')) {
      const any = $$('tr[data-frame-row]', tr.closest('tbody')).some((r) => !r.hidden);
      tr.hidden = any;
      const msg = $('[data-empty-text]', tr);
      if (msg) msg.textContent = q ? '검색 결과가 없습니다.' : '프레임이 없습니다.';
    }
    if (searchClear) searchClear.hidden = !q;
    if (searchResult) {
      searchResult.hidden = !q;
      searchResult.textContent = `검색 결과 ${shown}개`;
    }
    if (otherHint) otherHint.hidden = !(q && q[0] === otherHint.dataset.otherPrefix.toLowerCase());
  };

  for (const card of cards) {
    card.addEventListener('click', () => {
      filterState = card.dataset.filter;
      for (const c of cards) {
        c.classList.toggle('is-active', c === card);
        c.setAttribute('aria-pressed', String(c === card));
      }
      applyFilter();
    });
  }
  searchInput?.addEventListener('input', applyFilter);
  searchInput?.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') applyFilter(); });
  $('[data-search-go]')?.addEventListener('click', () => { applyFilter(); searchInput.focus(); });
  searchClear?.addEventListener('click', () => {
    searchInput.value = '';
    applyFilter();
    searchInput.focus();
  });
  for (const b of $$('[data-more-row] button')) {
    b.addEventListener('click', () => {
      const tr = b.closest('tr');
      for (const k of sizeRows(tr.dataset.frame)) { k.classList.remove('is-filtered'); k.hidden = false; }
      tr.hidden = true;
    });
  }

  $$('tr[data-frame-row]').forEach((r) => syncFrame(r.dataset.id));
  applyFilter();
}
