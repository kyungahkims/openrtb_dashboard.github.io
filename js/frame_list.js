/* =========================================================
   목록 페이지 (전체 프레임 리스트 · 상품 고정 · 상품 오토 · 비상품)
   - 사이즈 펼치기 · 송출 토글 · 상태 카드 · 검색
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
      if (slots.length) for (const b of slots) b.textContent = nums[b.dataset.n];   // 그룹 제목: 전체 | 송출 중 | 송출 중지
      else el.textContent = `${nums.all}개 · 송출 중 ${nums.live} · 송출 중지 ${nums.paused}`;
    }
  };

  /* ---------- 송출 토글 ----------
     프레임 토글: 모든 사이즈 같이 켜고 끔
     사이즈 토글: 프레임이 송출 중지여도 하나씩 켤 수 있음, 하나라도 켜져 있으면 프레임은 송출 중 */
  const syncFrame = (id) => {
    const row = $(`tr[data-frame-row][data-id="${id}"]`);
    if (!row) return;
    const main = $('input[data-frame-switch]', row);
    const sw = $$(`input[data-size-switch][data-frame="${id}"]`);
    if (sw.length) {
      const on = sw.filter((i) => i.checked).length;
      main.checked = on > 0;
      const sum = $('[data-size-sum]', row);
      // 송출 중 (파랑) · 송출 중지 (빨강)
      if (sum) sum.innerHTML = on > 0 ? `<span class="sum-on">송출 중 ${on}</span> · <span class="sum-off">송출 중지 ${sw.length - on}</span>` : '<span class="sum-off">전체 송출 중지</span>';
      for (const i of sw) i.closest('tr').classList.toggle('is-off', !i.checked);
    }
    row.dataset.state = main.checked ? 'live' : 'paused';
    updateCounts();
  };

  /* ---------- 정렬: 송출 중인 줄이 위로 ----------
     프레임은 송출 중 → 송출 중지 순, 펼친 사이즈도 송출 중 → 송출 중지 순 (같은 상태끼리는 원래 순서 그대로)
     프레임을 옮길 때 딸린 사이즈 줄 · "나머지 보기" 줄도 같이 옮김. 빈 표 안내 줄은 맨 아래 */
  const origin = new Map();   // 줄 → 처음 순서
  $$('.list-tbl tbody tr').forEach((tr, i) => origin.set(tr, i));
  const byLive = (isLive) => (a, b) => (isLive(b) - isLive(a)) || (origin.get(a) - origin.get(b));
  const sortRows = () => {
    for (const tbody of $$('.list-tbl tbody')) {
      const frames = $$('tr[data-frame-row]', tbody).sort(byLive((r) => r.dataset.state === 'live'));
      for (const f of frames) {
        const kids = $$(`tr[data-size-row][data-frame="${f.dataset.id}"]`, tbody).sort(byLive((r) => !r.classList.contains('is-off')));
        tbody.append(f, ...kids, ...$$(`tr[data-more-row][data-frame="${f.dataset.id}"]`, tbody));
      }
      for (const e of $$('tr[data-empty-row]', tbody)) tbody.append(e);
    }
  };
  const resort = () => { sortRows(); applyFilter(false); };
  // 켜고 끌 때마다 확인 모달: 취소하면 토글을 원래대로 되돌림
  //   제목에는 이름을 넣지 않음(이름이 길면 잘림): "이 프레임의 / 이 사이즈의 송출을 중지할까요?" — 이름은 본문 첫 줄에
  // 광고주 맞춤 (커스텀) 프레임: 프레임 중지 → 그 광고주 광고는 일반 상품 고정 프레임으로 나감 / 사이즈 하나 중지 → 그 사이즈도 일반 상품 고정 프레임으로 나감
  const fallbackNote = (row, on, what) => {
    const adv = $('.adv-chip', row)?.textContent.trim();
    if (!adv || on) return '';
    return what ? `중지하는 동안 ${adv} 광고의 ${what} 사이즈는 일반 상품 고정 프레임으로 나갑니다.` : `중지하는 동안 ${adv} 광고는 일반 상품 고정 프레임으로 나갑니다.`;
  };
  // 받침 따라 을/를 · 은/는 (괄호 · 기호는 건너뛰고 마지막 글자로)
  const josa = (word, a, b) => {
    const ch = word.replace(/[^가-힣a-zA-Z0-9]+$/, '').slice(-1);
    const code = ch.charCodeAt(0) - 0xAC00;
    const has = code >= 0 && code <= 11171 ? code % 28 !== 0 : /[0-9lmnLMN]$/.test(ch);
    return word + (has ? a : b);
  };
  // kind: 프레임 / 사이즈, lines: 본문 줄들 (빈 줄은 뺌)
  const confirmSwitch = (input, kind, lines) => {
    const on = input.checked;
    input.checked = !on;   // 확인 전까지는 그대로
    return openAlert({
      title: `이 ${kind}의 송출을 ${on ? '시작' : '중지'}할까요?`,
      message: lines.filter(Boolean).join('\n'),
      cancel: '취소',
      ok: on ? '송출' : '송출 중지',
      danger: !on,
    }).then((ok) => { if (ok) input.checked = on; return ok; });
  };
  // 상품 오토: 사용처(웹 · 모바일 / 앱)가 따로라 어느 쪽인지 본문에 넣음
  const USES = ['웹 · 모바일', '앱'];
  const useOf = (row) => {
    const tag = $('.tag--web, .tag--app', row)?.textContent.trim();
    if (tag) return tag;
    const grp = row.closest('section.grp')?.getAttribute('aria-label');
    return USES.includes(grp) ? grp : '';
  };
  for (const input of $$('input[data-frame-switch]')) {
    input.addEventListener('change', async () => {
      const row = input.closest('tr');
      const id = row.dataset.id;
      const sizes = $$(`input[data-size-switch][data-frame="${id}"]`);
      const name = $('.frame-name', row)?.textContent.trim() ?? '';
      const on = input.checked;
      const act = on ? '송출' : '송출 중지';
      const use = useOf(row);
      // 예: 웹 · 모바일에서 레드오토를 송출 중지합니다. / 앱 레드오토는 바뀌지 않습니다.
      //     매거진을 송출 중지합니다. / 사이즈 15개가 모두 송출 중지됩니다.
      const lines = use
        ? [`${use}에서 ${josa(name, '을', '를')} ${act}합니다.`, `${USES.find((u) => u !== use)} ${josa(name, '은', '는')} 바뀌지 않습니다.`]
        : [`${josa(name, '을', '를')} ${act}합니다.`, sizes.length ? `사이즈 ${sizes.length}개가 모두 ${on ? '송출됩니다' : '송출 중지됩니다'}.` : '', fallbackNote(row, on, '')];
      if (!(await confirmSwitch(input, '프레임', lines))) return;
      for (const i of sizes) i.checked = input.checked;
      syncFrame(id);
      resort();
      // [개발] 프레임 송출 / 송출 중지 저장
    });
  }
  for (const input of $$('input[data-size-switch]')) {
    input.addEventListener('change', async () => {
      const frame = $(`tr[data-frame-row][data-id="${input.dataset.frame}"] .frame-name`)?.textContent.trim() ?? '';
      const size = $('.size-name', input.closest('tr'))?.textContent.trim() ?? '';
      const frameRow = $(`tr[data-frame-row][data-id="${input.dataset.frame}"]`);
      const lines = [`${frame} ${size} 사이즈를 ${input.checked ? '송출' : '송출 중지'}합니다.`, '다른 사이즈는 바뀌지 않습니다.', fallbackNote(frameRow, input.checked, size)];
      if (!(await confirmSwitch(input, '사이즈', lines))) return;
      syncFrame(input.dataset.frame);
      resort();
      // [개발] 사이즈 송출 / 송출 중지 저장
    });
  }

  /* ---------- 상태 카드 + 검색 ---------- */
  const cards = $$('[data-filter]');
  const searchInput = $('[data-search-input]');
  const searchClear = $('[data-search-clear]');
  const searchResult = $('[data-search-result]');
  const otherHint = $('[data-other-hint]');

  /* ---------- 페이지네이션 (표마다 PAGE_SIZE개씩) ----------
     검색 · 상태 필터에 걸린 프레임만 세어서 나눔. 필터가 바뀌면 1페이지로.
     [개발] 서버에서 나눠 받으면 page · total 만 넘겨 renderPager 로 그리면 됩니다 */
  const PAGE_SIZE = 10;
  const pageOf = new Map();   // tbody → 지금 페이지
  const renderPager = (nav, page, pages) => {
    const btn = (to, label, off) => `<button type="button" class="pg-btn pg-nav" data-page="${to}"${off ? ' disabled' : ''}>${label}</button>`;
    let nums = '';
    for (let i = 1; i <= pages; i += 1) {
      nums += `<button type="button" class="pg-btn pg-num" data-page="${i}"${i === page ? ' aria-current="page"' : ''}>${i}</button>`;
    }
    nav.innerHTML = btn(page - 1, '‹ 이전', page === 1) + nums + btn(page + 1, '다음 ›', page === pages);
  };
  const paginate = (tbody) => {
    const next = tbody.closest('.panel').nextElementSibling;   // 표 박스 바로 아래
    const nav = next?.matches('[data-pager]') ? next : null;
    const matched = $$('tr[data-frame-row]', tbody).filter((r) => r.dataset.match === '1');
    const pages = Math.max(1, Math.ceil(matched.length / PAGE_SIZE));
    const page = Math.min(pageOf.get(tbody) || 1, pages);
    pageOf.set(tbody, page);
    matched.forEach((r, i) => {
      if (Math.floor(i / PAGE_SIZE) + 1 === page) return;
      r.hidden = true;   // 다른 페이지: 프레임 줄과 사이즈 줄 모두 숨김
      for (const k of $$(`tr[data-frame="${r.dataset.id}"]`, tbody)) k.hidden = true;
    });
    if (nav) {
      nav.hidden = matched.length === 0;
      renderPager(nav, page, pages);
    }
  };
  for (const nav of $$('[data-pager]')) {
    nav.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-page]');
      if (!b || b.disabled) return;
      pageOf.set($('tbody', nav.previousElementSibling), Number(b.dataset.page));
      applyFilter(false);
    });
  }

  const applyFilter = (resetPage = true) => {
    const q = norm(searchInput?.value);
    let shown = 0;
    if (resetPage) pageOf.clear();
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
      row.dataset.match = visible ? '1' : '0';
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
    for (const tbody of $$('.list-tbl tbody')) paginate(tbody);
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
  sortRows();
  applyFilter();
}
