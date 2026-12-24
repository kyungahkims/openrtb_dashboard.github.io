/* =========================================================
   등록 페이지 (상품 고정 · 상품 오토 · 비상품)
   - 사용처 체크박스 · 목록에 없는 사이즈 추가 · 등록 버튼 켜기
   - common.js 다음에 불러옵니다
   ========================================================= */
{
  const form = $('[data-reg-form]');

  /* ---------- 등록 버튼: 이름 + 파일 1개 이상 (필수 줄 [data-required] 은 모두)
     상품 고정은 파일을 올린 사이즈만 등록 ---------- */
  const checkReady = () => {
    const adv = $('[data-adv-id]', form);   // 커스텀 프레임: 광고주 고르기
    const advOk = !adv || !!adv.value;
    const nameBox = $('[data-reg-name]', form);
    const dup = nameDup(nameBox);   // 같은 유형에 이미 있는 이름이면 입력 칸 아래 빨간 안내 + 등록 못 함
    const nameOk = nameBox.value.trim().length > 0 && !dup;
    const hasFile = (tr) => !!$('.file_name', tr)?.textContent;
    const rows = $$('tr[data-file-key]', form).filter((tr) => !tr.hidden);
    const left = rows.filter((tr) => tr.hasAttribute('data-required') && !hasFile(tr)).length;
    const count = rows.filter(hasFile).length;
    const uses = $$('input[data-use]', form);   // 사용처 (상품 오토만): 하나도 안 고르면 등록 못 함
    const useOk = !uses.length || uses.some((c) => c.checked);
    const prices = $$('input[data-price]', form);   // 가격 표시 (상품 고정 · 상품 오토): 꼭 골라야 함
    const priceOk = !prices.length || prices.some((c) => c.checked);
    const badProd = badProdCount(form);   // 상품 수 범위가 3~2 처럼 잘못되면 등록 못 함
    $('[data-reg-submit]', form).disabled = !(advOk && nameOk && useOk && priceOk && !badProd && left === 0 && count > 0);
    const total = $('[data-file-count]', form);
    if (total) total.innerHTML = `올린 파일 <b>${count}</b> / ${rows.length}개`;
    $('[data-reg-note]', form).textContent = !advOk ? '광고주를 골라 주세요.'
      : dup ? '이미 같은 유형에 있는 프레임 이름입니다.'
      : !nameOk ? '프레임 이름을 입력해 주세요.'
      : !useOk ? '사용처를 하나 이상 골라 주세요.'
      : !priceOk ? '가격 있음 · 없음을 골라 주세요.'
      : badProd ? BAD_PROD_NOTE
      : left ? `파일 ${left}개를 더 올려 주세요.`
        : count === 0 ? '파일을 1개 이상 올려 주세요.' : '';
  };

  /* ---------- 사용처 (웹·모바일 / 앱): 파일은 1개, 둘 다 고르면 같은 파일로 각각 등록 ---------- */
  const useChecks = $$('input[data-use]', form);
  const syncUse = () => {
    const text = useChecks.filter((c) => c.checked).map((c) => c.dataset.label).join(' + ');
    for (const el of $$('[data-use-title]')) el.textContent = text;   // 위치 줄 · 표 사용처 칸
    checkReady();
  };
  for (const c of useChecks) {
    c.addEventListener('change', syncUse);   // 둘 다 풀 수 있음 — 등록 버튼에서 막음
  }

  /* ---------- 목록에 없는 사이즈 추가 (상품 고정) ---------- */
  const addInput = $('[data-add-size-input]', form);
  if (addInput) {
    const msg = $('[data-add-size-msg]', form);
    const tbody = $('[data-size-tbody]', form);
    const tpl = $('#sizeRowTpl');
    const say = (text, cls = '') => { msg.textContent = text; msg.className = `add_msg ${cls}`; };
    // 사이즈 줄 만들기 (표 맨 위에) — 여러 파일을 한 번에 올릴 때 목록에 없는 사이즈도 여기로
    const addRow = (v) => {
      const row = tpl.content.firstElementChild.cloneNode(true);
      row.dataset.size = v;
      row.dataset.fileKey = v;
      for (const el of $$('[data-fill-size]', row)) el.textContent = v;
      const pv = $('[data-preview]', row);
      if (pv) { pv.dataset.preview = v; pv.setAttribute('aria-label', `${v} 미리보기`); }
      const src = $('[data-source]', row);
      if (src) { src.dataset.source = v; src.dataset.file = `newTheme_${v}.html`; src.setAttribute('aria-label', `${v} 소스보기`); }
      tbody.prepend(row);
      $$('.prod', row).forEach(bindProd);
      $$('.file_cell', row).forEach(bindFileCell);
      checkReady();
      return row;
    };
    window.addSizeRow = addRow;
    const add = () => {
      const v = addInput.value.replace(/\s+/g, '').replace(/[×*X_-]/g, 'x');   // 300_300 · 300-300 · 300×300 도 됨
      if (!/^\d+x\d+$/.test(v)) return say('형식: 300x300', 'is_err');
      if ($(`tr[data-size="${v}"]`, tbody)) return say('이미 있는 사이즈입니다.', 'is_err');
      addRow(v);
      addInput.value = '';
      say('');
    };
    $('[data-add-size-btn]', form).addEventListener('click', add);
    addInput.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') { ev.preventDefault(); add(); }
    });
  }

  form.addEventListener('input', checkReady);
  form.addEventListener('filechange', checkReady);

  /* ---------- 입력하다가 나갈 때 확인: 이름 · 파일 · 광고주 · 가격 표시 · 추가한 사이즈 중 하나라도 있으면 (common.js guardLeave) ---------- */
  const leaveGuard = guardLeave(() =>
    $$('input[type="text"]:not([data-adv-q])', form).some((el) => el.value.trim().length > 0)   // 광고주 검색어는 입력으로 안 침
    || $$('tr[data-file-key] .file_name', form).some((el) => el.textContent)
    || !!$('[data-adv-id]', form)?.value
    || $$('input[data-price]', form).some((c) => c.checked),
  { title: '등록 취소', cancel: '계속 입력' });
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if ($('[data-reg-submit]', form).disabled) return;
    // 등록 전에 한 번 묻기 (상품 고정: 파일을 올린 사이즈만 등록된다는 것도 알려 줌)
    const name = $('[data-reg-name]', form).value.trim();
    const rows = $$('tr[data-file-key][data-size]', form).filter((tr) => !tr.hidden);
    const withFile = rows.filter((tr) => !!$('.file_name', tr)?.textContent).length;
    const sizeNote = rows.length
      ? `\n파일을 올린 사이즈 ${withFile}개가 등록됩니다.${rows.length > withFile ? `\n파일이 없는 사이즈 ${rows.length - withFile}개는 등록되지 않습니다.` : ''}`
      : '';
    const ok = await openAlert({ title: '프레임 등록', message: `${name} 프레임을 등록하시겠습니까?${sizeNote}`, cancel: '취소', ok: '등록' });
    if (!ok) return;
    // [개발] 등록 저장 (프레임 코드는 이때 생성)
    leaveGuard.leave();
    const back = $('.form_foot a.btn_ghost', form)?.href;   // [취소] 와 같은 목록으로
    if (back) location.href = back;
  });
  syncUse();
}
