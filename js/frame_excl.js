/* =========================================================
   광고주별 제외 배너 (상품 고정 · 상품 오토 목록, 전체 보기)
   - 광고주마다 내보내지 않을 배너를 고름: 가격 있는 / 없는 배너 전체, 특정 배너
   - 왼쪽에서 고르고 [저장] 하면 오른쪽 목록에 나옴. 저장 · 삭제는 한 번 묻고 바로 반영
   - [개발] BANNERS(배너 목록 · 가격 유무) · list(제외 목록)를 API 로 바꾸면 됨 (지금은 예시 값)
   - common.js · adv_pick.js 다음에 불러옵니다
   ========================================================= */
{
  const modal = $('#exclModal');
  if (modal) {
    // 유형 → 배너. price: 가격 있음 yes / 없음 no (등록 · 수정 화면의 가격 표시)
    const BANNERS = modal.dataset.media === 'k' ? [
      { type: '상품 고정', list: [['kf-magazine', '매거진', 'yes'], ['kf-tetris', '테트리스', 'yes'], ['kf-accordion', '아코디언', 'yes'], ['kf-verygoodtour', '베리굿투어', 'yes']] },
    ] : [
      { type: '상품 고정', list: [['gf-magazine', '매거진', 'yes'], ['gf-magazineNo', '매거진 (가격 숨김)', 'no'], ['gf-bb', '비비 (블프 블라인드)', 'yes']] },
      { type: '상품 오토', use: '웹 · 모바일', tag: 'tag__web', list: [['ga-web-red', '레드오토', 'yes'], ['ga-web-mag', '매거진오토', 'yes'], ['ga-web-magno', '매거진오토 (가격 숨김)', 'no']] },
      { type: '상품 오토', use: '앱', tag: 'tag__app', list: [['ga-app-red', '레드오토', 'yes'], ['ga-app-mag', '매거진오토', 'yes'], ['ga-app-magno', '매거진오토 (가격 숨김)', 'no']] },
    ];
    const ALL = BANNERS.flatMap((t) => t.list.map(([id, name, price]) => ({ id, price, name: t.use ? `${t.use} ${name}` : name })));
    let list = modal.dataset.media === 'k' ? [
      { id: 'adv_car01', price: 'yes', ids: [], memo: '가격 노출 원하지 않음' },
      { id: 'adv_travel03', price: '', ids: ['kf-tetris'], memo: '글자가 작아 보임' },
      { id: 'adv_mall04', price: '', ids: ['kf-magazine', 'kf-accordion'], memo: '브랜드 색과 안 맞음' },
      { id: 'adv_beauty05', price: '', ids: ['kf-verygoodtour'], memo: '여행 상품 전용 배너' },
      { id: 'adv_fashion02', price: 'yes', ids: [], memo: '할인 전 가격 노출 우려' },
      { id: 'adv_shop06', price: '', ids: ['kf-accordion'], memo: '상품 사진이 잘려 보임' },
      { id: 'adv_food07', price: '', ids: ['kf-tetris', 'kf-magazine'], memo: '상품명이 다 안 보임' },
      { id: 'adv_kids08', price: 'yes', ids: [], memo: '가격 노출 원하지 않음' },
      { id: 'adv_home09', price: '', ids: ['kf-tetris'], memo: '상품 사진이 작아 보임' },
      { id: 'adv_sports10', price: '', ids: ['kf-magazine'], memo: '광고주 요청' },
    ] : [
      { id: 'adv_car01', price: 'yes', ids: [], memo: '가격 노출 원하지 않음' },
      { id: 'adv_mall04', price: '', ids: ['gf-magazine', 'gf-bb', 'ga-web-red', 'ga-web-mag', 'ga-app-red'], memo: '브랜드 색과 안 맞음' },
      { id: 'adv_beauty05', price: 'no', ids: ['gf-bb'], memo: '할인가 강조 요청' },
      { id: 'adv_travel03', price: '', ids: ['ga-app-mag'], memo: '글자가 작아 보임' },
      { id: 'adv_fashion02', price: 'yes', ids: [], memo: '할인 전 가격 노출 우려' },
      { id: 'adv_shop06', price: '', ids: ['gf-magazine'], memo: '상품 사진이 잘려 보임' },
      { id: 'adv_food07', price: '', ids: ['ga-web-red', 'ga-app-red'], memo: '빨간 배경 원하지 않음' },
      { id: 'adv_kids08', price: 'yes', ids: [], memo: '가격 노출 원하지 않음' },
      { id: 'adv_home09', price: '', ids: ['gf-bb'], memo: '상품 사진이 작아 보임' },
      { id: 'adv_sports10', price: 'no', ids: [], memo: '가격이 꼭 보이게 요청' },
    ];

    const PRICE = { yes: '가격 있는 배너', no: '가격 없는 배너' };
    const SHOW = 3;   // 배너 이름이 이보다 2개 이상 많으면 "외 N개"로 접음
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const nameOf = (id) => ADVS.find((a) => a.id === id)?.name ?? '';
    const blank = () => ({ id: '', price: '', ids: [], memo: '' });
    const el = (k) => $(`[data-excl-${k}]`, modal);

    const form = el('form'), advBox = $('[data-adv-pick]', form), advId = $('[data-adv-id]', form);
    const banBtn = el('ban'), banPop = el('ban-pop'), memo = el('memo'), saveBtn = el('save'), cancelBtn = el('cancel');
    const q = el('q'), qClear = el('q-clear'), drop = el('drop'), rows = el('rows'), scroll = rows.closest('.excl_tbl_wrap');
    let draft = blank();  // 왼쪽에서 고르는 중인 값
    let edit = '';        // 수정 중인 광고주
    let opened = '';      // 배너 이름을 모두 펼친 광고주
    let type = 0;         // 배너 고르는 창의 유형
    let cur = -1;         // 검색 목록에서 ↑ ↓ 로 고른 줄

    /* ---------- 왼쪽: 제외 등록 · 수정 ---------- */
    const picked = (x) => ALL.filter((b) => b.price !== x.price && x.ids.includes(b.id)).map((b) => b.name);   // 가격으로 이미 빠진 배너는 뺌
    const drawBans = () => {
      el('types').innerHTML = BANNERS.map((t, i) => `<button type="button" data-type="${i}" aria-pressed="${i === type}">${t.type}${t.use ? ` <span class="tag ${t.tag}">${t.use}</span>` : ''}</button>`).join('');
      el('bans').innerHTML = BANNERS[type].list.map(([id, name, price]) => {
        const auto = draft.price === price;   // 가격으로 이미 제외된 배너: 체크된 채로 못 바꿈
        return `<label><input type="checkbox" value="${id}"${auto || draft.ids.includes(id) ? ' checked' : ''}${auto ? ' disabled' : ''}><span>${name}</span><small>${price === 'yes' ? '가격 있음' : '가격 없음'}</small></label>`;
      }).join('');
    };
    const drawForm = () => {
      for (const b of $$('[data-excl-price]', form)) b.setAttribute('aria-pressed', String(b.dataset.exclPrice === draft.price));
      const names = picked(draft);
      $('.adv_pick_val', banBtn).innerHTML = names.length ? names[0] + (names.length > 1 ? ` 외 ${names.length - 1}개` : '') : '<span class="adv_pick_ph">특정 배너 선택</span>';
      saveBtn.disabled = !draft.id || (!draft.price && !names.length);
    };
    const setForm = (x, isEdit = false) => {
      draft = { ...x, ids: [...x.ids] };
      edit = isEdit ? x.id : '';
      type = Math.max(0, BANNERS.findIndex((t) => t.list.some(([id]) => x.ids.includes(id))));
      advId.value = x.id;
      advBox.refresh();
      memo.value = x.memo;
      el('title').textContent = isEdit ? '제외 수정' : '제외 등록';
      cancelBtn.hidden = !isEdit;
      openBans(false);
      drawForm();
    };
    const openBans = (on) => {
      if (on) drawBans();
      banPop.hidden = !on;
      banBtn.setAttribute('aria-expanded', String(on));
    };
    // 왼쪽에 고르거나 적어 둔 게 있는지 (수정 중이면 원래 값과 비교)
    const pending = () => {
      const o = list.find((x) => x.id === edit) ?? blank();
      return draft.id !== o.id || draft.price !== o.price || draft.memo.trim() !== o.memo || picked(draft).join() !== picked(o).join();
    };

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
    for (const b of $$('[data-excl-price]', form)) {
      b.addEventListener('click', () => {
        draft.price = draft.price === b.dataset.exclPrice ? '' : b.dataset.exclPrice;
        drawForm();
      });
    }
    banBtn.addEventListener('click', () => openBans(banPop.hidden));
    el('types').addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-type]');
      if (!b) return;
      type = Number(b.dataset.type);
      drawBans();
    });
    el('bans').addEventListener('change', ({ target: t }) => {
      draft.ids = t.checked ? [...draft.ids, t.value] : draft.ids.filter((id) => id !== t.value);
      drawForm();
    });
    cancelBtn.addEventListener('click', () => { setForm(blank()); drawRows(); });
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      if (saveBtn.disabled) return;
      if (!await openAlert({ title: '제외 저장', message: `${draft.id} 광고주의 제외 설정을 저장하시겠습니까?\n저장하면 고른 배너로 바로 나가지 않습니다.`, cancel: '취소', ok: '저장' })) return;
      const x = { ...draft, memo: draft.memo.trim(), ids: ALL.filter((b) => b.price !== draft.price && draft.ids.includes(b.id)).map((b) => b.id) };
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
    const bansHtml = (x) => {
      const names = [...(x.price ? [`<b>${PRICE[x.price]}</b>`] : []), ...picked(x)];
      if (names.length <= SHOW + 1) return names.join(', ');
      const all = opened === x.id;
      return `${(all ? names : names.slice(0, SHOW)).join(', ')} <button type="button" class="excl_more" data-more="${x.id}">${all ? '접기' : `외 ${names.length - SHOW}개`}</button>`;
    };
    const drawRows = () => {
      el('count').textContent = list.length;
      qClear.hidden = !q.value;
      rows.innerHTML = found().map((x) => `<tr class="${x.id === edit ? 'is_edit' : ''}"><td><b>${x.id}</b><small>${esc(nameOf(x.id))}</small></td><td>${bansHtml(x)}</td><td>${esc(x.memo)}</td><td><div class="manage"><button type="button" class="btn btn_sm" data-edit="${x.id}">수정</button><button type="button" class="btn btn_sm" data-del="${x.id}">삭제</button></div></td></tr>`).join('')
        || `<tr><td colspan="4" class="excl_empty">${list.length ? '검색 결과가 없습니다.' : '제외한 배너가 없습니다.'}</td></tr>`;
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
      if (!at.includes(banPop) && !at.includes(banBtn)) openBans(false);
      if (!at.includes(drop.closest('.adv_pick'))) closeDrop();
    });
    modal.addEventListener('keydown', (ev) => {   // Esc: 펼친 목록이 있으면 그것만 닫기
      if (ev.key !== 'Escape' || (banPop.hidden && drop.parentElement.hidden)) return;
      ev.stopPropagation();
      ev.preventDefault();
      openBans(false);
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
