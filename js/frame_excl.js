/* =========================================================
   광고주별 제외 배너 (프레임 목록, 전체 보기)
   - 광고주마다 내보내지 않을 배너를 고름: 가격 있는 / 없는 배너 전체, 특정 배너. 매체(Google · Kakao)마다 따로
   - 왼쪽에서 고르고 [저장] 하면 오른쪽 목록에 나옴. 저장 · 삭제는 한 번 묻고 바로 반영
   - 배너 목록 · 제외 목록은 PHP 가 넘겨 준 PAGE_DATA
   - common.js · adv_pick.js 다음에 불러옵니다
   ========================================================= */
{
  const modal = $('#exclModal');
  if (modal) {
    // 매체 · 유형 → 배너. price: 가격 있음 yes / 없음 no (등록 · 수정 화면의 가격 표시)
    const BANNERS = PAGE_DATA.banners;
    const MEDIA = ['g', 'k'];
    const ALL = BANNERS.flatMap((t) => t.list.map(([id, name, price]) => ({ id, price, media: t.media, name: t.use ? `${t.use} ${name}` : name })));
    let list = PAGE_DATA.excludes;

    const PRICE = { yes: '가격 있는 배너', no: '가격 없는 배너' };
    const SHOW = 3;   // 배너 이름이 이보다 2개 이상 많으면 "외 N개"로 접음
    const nameOf = (id) => PAGE_DATA.advs.find((a) => a.id === id)?.name ?? '';
    const blank = () => ({ id: '', g: { price: '', ids: [] }, k: { price: '', ids: [] }, memo: '' });
    const el = (k) => $(`[data-excl-${k}]`, modal);

    const form = el('form'), advBox = $('[data-adv-pick]', form), advId = $('[data-adv-id]', form);
    const fields = Object.fromEntries(MEDIA.map((m) => [m, $(`[data-excl-media="${m}"]`, form)]));
    const memo = el('memo'), saveBtn = el('save'), cancelBtn = el('cancel');
    const q = el('q'), qClear = el('q-clear'), drop = el('drop'), rows = el('rows'), scroll = rows.closest('.excl_tbl_wrap');
    let draft = blank();  // 왼쪽에서 고르는 중인 값
    let edit = '';        // 수정 중인 광고주
    let opened = '';      // 배너 이름을 모두 펼친 칸 (광고주 + 매체)
    let pop = '';         // 배너 고르는 창이 열린 매체
    let type = 0;         // 배너 고르는 창의 유형
    let cur = -1;         // 검색 목록에서 ↑ ↓ 로 고른 줄

    /* ---------- 왼쪽: 제외 등록 · 수정 ---------- */
    const picked = (x, m) => ALL.filter((b) => b.media === m && b.price !== x[m].price && x[m].ids.includes(b.id));   // 가격으로 이미 빠진 배너는 뺌
    const types = () => BANNERS.filter((t) => t.media === pop);
    const drawBans = () => {
      const box = fields[pop], { price: now, ids } = draft[pop];
      $('[data-excl-types]', box).innerHTML = types().map((t, i) => `<button type="button" data-type="${i}" aria-pressed="${i === type}">${t.type}${t.use ? ` <span class="tag ${t.tag}">${t.use}</span>` : ''}</button>`).join('');
      $('[data-excl-bans]', box).innerHTML = types()[type].list.map(([id, name, price]) => {
        const auto = now === price;   // 가격으로 이미 제외된 배너: 체크된 채로 못 바꿈
        return `<label><input type="checkbox" value="${id}"${auto || ids.includes(id) ? ' checked' : ''}${auto ? ' disabled' : ''}><span>${name}</span><small>${price === 'yes' ? '가격 있음' : '가격 없음'}</small></label>`;
      }).join('');
    };
    const drawForm = () => {
      for (const m of MEDIA) {
        for (const b of $$('[data-excl-price]', fields[m])) b.setAttribute('aria-pressed', String(b.dataset.exclPrice === draft[m].price));
        const names = picked(draft, m).map((b) => b.name);
        $('[data-excl-ban] .adv_pick_val', fields[m]).innerHTML = names.length ? names[0] + (names.length > 1 ? ` 외 ${names.length - 1}개` : '') : '<span class="adv_pick_ph">특정 배너 선택</span>';
      }
      saveBtn.disabled = !draft.id || !MEDIA.some((m) => draft[m].price || picked(draft, m).length);
    };
    const setForm = (x, isEdit = false) => {
      draft = structuredClone(x);
      edit = isEdit ? x.id : '';
      advId.value = x.id;
      advBox.refresh();
      memo.value = x.memo;
      el('title').textContent = isEdit ? '제외 수정' : '제외 등록';
      cancelBtn.hidden = !isEdit;
      openBans('');
      drawForm();
    };
    const openBans = (media) => {
      pop = media;
      if (pop) {
        type = Math.max(0, types().findIndex((t) => t.list.some(([id]) => draft[pop].ids.includes(id))));
        drawBans();
      }
      for (const m of MEDIA) {
        $('[data-excl-pop]', fields[m]).hidden = m !== pop;
        $('[data-excl-ban]', fields[m]).setAttribute('aria-expanded', String(m === pop));
      }
    };
    // 왼쪽에 고르거나 적어 둔 게 있는지 (수정 중이면 원래 값과 비교)
    const keyOf = (x) => JSON.stringify([x.id, x.memo.trim(), MEDIA.map((m) => [x[m].price, picked(x, m)])]);
    const pending = () => keyOf(draft) !== keyOf(list.find((x) => x.id === edit) ?? blank());

    advId.addEventListener('input', () => {
      const id = advId.value;
      if (id === draft.id) return;
      const old = list.find((x) => x.id === id);
      if (old) setForm(old, true);   // 이미 목록에 있는 광고주면 그 줄 수정
      else if (edit) setForm({ ...blank(), id });
      else { draft.id = id; drawForm(); }
      drawRows();
      $('.is_edit', rows)?.scrollIntoView({ block: 'center' });
    });
    memo.addEventListener('input', () => { draft.memo = memo.value; });
    for (const m of MEDIA) {
      for (const b of $$('[data-excl-price]', fields[m])) {
        b.addEventListener('click', () => {
          draft[m].price = draft[m].price === b.dataset.exclPrice ? '' : b.dataset.exclPrice;
          drawForm();
        });
      }
      $('[data-excl-ban]', fields[m]).addEventListener('click', () => openBans(pop === m ? '' : m));
      $('[data-excl-types]', fields[m]).addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-type]');
        if (!b) return;
        type = Number(b.dataset.type);
        drawBans();
      });
      $('[data-excl-bans]', fields[m]).addEventListener('change', ({ target: t }) => {
        draft[m].ids = t.checked ? [...draft[m].ids, t.value] : draft[m].ids.filter((id) => id !== t.value);
        drawForm();
      });
    }
    cancelBtn.addEventListener('click', () => { setForm(blank()); drawRows(); });
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      if (saveBtn.disabled) return;
      if (!await openAlert({ title: '제외 저장', message: `${draft.id} 광고주의 제외 설정을 저장하시겠습니까?\n저장하면 고른 배너로 바로 나가지 않습니다.`, cancel: '취소', ok: '저장' })) return;
      const x = { ...draft, memo: draft.memo.trim() };
      for (const m of MEDIA) x[m] = { price: draft[m].price, ids: picked(draft, m).map((b) => b.id) };
      // [개발] 저장 API
      if (edit) list = list.map((o) => (o.id === edit ? x : o));
      else {
        list = [x, ...list];
        q.value = '';   // 저장한 광고주가 맨 위에 보이게
        scroll.scrollTop = 0;
      }
      setForm(blank());
      drawRows();
    });

    /* ---------- 오른쪽: 제외 중인 광고주 ---------- */
    const found = () => list.filter((x) => norm(`${x.id} ${nameOf(x.id)}`).includes(norm(q.value)));
    const bansHtml = (x, m) => {
      const names = [...(x[m].price ? [`<span>${PRICE[x[m].price]}</span>`] : []), ...picked(x, m).map((b) => b.name)];
      if (!names.length) return '-';
      if (names.length <= SHOW + 1) return names.join(', ');
      const all = opened === x.id + m;
      return `${(all ? names : names.slice(0, SHOW)).join(', ')} <button type="button" class="excl_more" data-more="${x.id + m}">${all ? '접기' : `외 ${names.length - SHOW}개`}</button>`;
    };
    const drawRows = () => {
      el('count').textContent = list.length;
      qClear.hidden = !q.value;
      rows.innerHTML = found().map((x) => `<tr class="${x.id === edit ? 'is_edit' : ''}"><td><b>${x.id}</b><small>${esc(nameOf(x.id))}</small></td><td>${bansHtml(x, 'g')}</td><td>${bansHtml(x, 'k')}</td><td>${esc(x.memo)}</td><td><div class="manage"><button type="button" class="btn btn_sm" data-edit="${x.id}">수정</button><button type="button" class="btn btn_sm" data-del="${x.id}">삭제</button></div></td></tr>`).join('')
        || `<tr><td colspan="5" class="excl_empty">${list.length ? '검색 결과가 없습니다.' : '제외한 배너가 없습니다.'}</td></tr>`;
    };
    rows.addEventListener('click', async (ev) => {
      const { edit: e, del, more } = ev.target.closest('button')?.dataset ?? {};
      if (more) opened = opened === more ? '' : more;
      else if (e) setForm(list.find((x) => x.id === e), true);
      else if (del) {
        if (!await openAlert({ title: '제외 삭제', message: `${del} 광고주의 제외 설정을 삭제하시겠습니까?\n제외했던 배너로 다시 나갑니다.`, cancel: '취소', ok: '삭제', danger: true })) return;
        list = list.filter((x) => x.id !== del);   // [개발] 삭제 API
        if (del === edit) setForm(blank());
      } else return;
      drawRows();
    });

    /* ---------- 광고주 검색: 제외 목록에 있는 광고주만, ↑ ↓ Enter · Esc ---------- */
    const drawDrop = () => {
      drop.innerHTML = found().map((x, i) => `<li role="option" data-id="${x.id}" class="${i === cur ? 'is_cur' : ''}"><b>${markText(x.id, q.value.trim())}</b><small>${markText(nameOf(x.id), q.value.trim())}</small></li>`).join('') || '<li class="adv_pick_none">검색 결과가 없습니다.</li>';
      drop.parentElement.hidden = false;
      $('.is_cur', drop)?.scrollIntoView({ block: 'nearest' });
    };
    const closeDrop = () => { drop.parentElement.hidden = true; };
    const search = (v) => { q.value = v; closeDrop(); drawRows(); };
    q.addEventListener('click', () => { cur = -1; drawDrop(); });
    q.addEventListener('input', () => { cur = -1; drawRows(); drawDrop(); });
    q.addEventListener('keydown', (ev) => {
      const n = found().length;
      if ((ev.key === 'ArrowDown' || ev.key === 'ArrowUp') && n) {
        ev.preventDefault();
        cur = ev.key === 'ArrowDown' ? (cur + 1) % n : (cur <= 0 ? n : cur) - 1;
        drawDrop();
      } else if (ev.key === 'Enter') {
        const li = drop.parentElement.hidden ? null : $('.is_cur', drop);
        if (li) search(li.dataset.id); else closeDrop();
      }
    });
    drop.addEventListener('click', (ev) => { const li = ev.target.closest('li[data-id]'); if (li) search(li.dataset.id); });
    qClear.addEventListener('click', () => { search(''); q.focus(); });

    /* ---------- 열기 · 닫기 ---------- */
    modal.addEventListener('click', (ev) => {   // 창 안 다른 곳을 누르면 펼친 목록 닫기
      const at = ev.composedPath();
      if (pop && !at.includes($('.adv_pick', fields[pop]))) openBans('');
      if (!at.includes(drop.closest('.adv_pick'))) closeDrop();
    });
    modal.addEventListener('keydown', (ev) => {   // Esc: 펼친 목록이 있으면 그것만 닫기
      if (ev.key !== 'Escape' || (!pop && drop.parentElement.hidden)) return;
      ev.stopPropagation();
      ev.preventDefault();
      openBans('');
      closeDrop();
    });
    modal.canClose = () => !pending() || openAlert({ title: '광고주별 제외 배너', message: '저장하지 않은 내용이 있습니다. 닫으시겠습니까?', cancel: '취소', ok: '닫기' });   // common.js closeLayer
    $('[data-excl-open]').addEventListener('click', () => {
      opened = '';
      q.value = '';
      setForm(blank());
      drawRows();
      closeDrop();
      modal.hidden = false;
      scroll.scrollTop = 0;
    });
  }
}
