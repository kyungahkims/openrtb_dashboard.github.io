/* =========================================================
   수정 페이지 (상품 고정 · 상품 오토 · 비상품)
   - 왼쪽 사이즈 고르기(사이즈 줄 [수정] ?size= 로 들어오면 그 사이즈만 미리 체크) · 저장 버튼 켜기 · 버전 관리 / 삭제
   - common.js 다음에 불러옵니다
   ========================================================= */
{
  const form = $('[data-edit-form]');

  /* ---------- 사이즈 고르기 (상품 고정) ---------- */
  let picks = $$('input[data-pick]', form);   // 사이즈를 삭제하면 다시 읽음
  const syncPick = () => {
    const on = picks.filter((p) => p.checked).map((p) => p.dataset.pick);
    for (const p of picks) p.closest('.size_pick_item').classList.toggle('is_on', p.checked);
    for (const tr of $$('tr[data-pick-row]', form)) tr.hidden = !on.includes(tr.dataset.pickRow);
    const all = $('[data-pick-all]', form);
    if (all) all.checked = on.length === picks.length;
    for (const el of $$('[data-pick-n]', form)) el.textContent = on.length;
    $('[data-pick-empty]', form).hidden = on.length > 0;
    $('[data-pick-has]', form).hidden = on.length === 0;
    for (const el of $$('[data-multi-only]', form)) el.hidden = on.length < 2;   // 한 번에 바꾸기는 2개 이상일 때만
    $('[data-pick-title]', form).textContent = `선택한 사이즈 ${on.length}개`;
  };
  if (picks.length) {
    picks.forEach((p) => p.addEventListener('change', syncPick));
    const allBox = $('[data-pick-all]', form);
    allBox?.addEventListener('change', () => {
      for (const p of picks) p.checked = allBox.checked;
      syncPick();
    });
    // 목록의 사이즈 [수정] 으로 들어오면 (?size=300x250) 같은 화면에 그 사이즈만 미리 체크
    const one = new URLSearchParams(location.search).get('size');
    if (picks.some((p) => p.dataset.pick === one)) for (const p of picks) p.checked = p.dataset.pick === one;
    syncPick();
  }

  /* ---------- 목록에 없는 사이즈 추가 (상품 고정 전체 수정) ----------
     왼쪽 목록(체크된 채로) · 사이즈 표에 줄을 만듦. 새 사이즈는 파일을 꼭 올려야 저장됨
     [개발] 프레임 코드는 저장할 때 서버에서 만들어짐 */
  const syncAllCount = () => { $('[data-pick-all]', form).nextSibling.textContent = `전체 ${picks.length}개`; };
  bindAddSize(form, (row, size) => {
    const item = document.createElement('label');
    item.className = 'size_pick_item';
    item.innerHTML = `<input type="checkbox" data-pick="${size}" checked><span class="size_name">${size}</span><span class="tag tag__added">추가</span>`;
    $('.size_pick_add', form).before(item);
    $('input', item).addEventListener('change', syncPick);
    row.dataset.pickRow = size;
    $('.form_tbl__pick tbody', form).append(row);
    watchProd($('.prod', row));
    picks = $$('input[data-pick]', form);
    syncAllCount();
    syncPick();
    syncSave();
  });

  /* ---------- 수정 완료 (저장 · 송출 반영): 바뀐 것(이름 · 가격 표시 · 파일 · 소스 · 상품 수 · 사이즈 추가) + 변경 메모 ---------- */
  const saveBtn = $('[data-save]', form);
  const memo = $('[data-memo]', form);
  const note = $('[data-save-note]', form);
  const nameBox = $('[data-reg-name]', form);          // 기본 정보: 프레임 이름(필수) — 처음 값(defaultValue)과 다르면 변경
  const hasChanges = () => {
    const infoChanged = !!nameBox && nameBox.value.trim() !== nameBox.defaultValue.trim();
    const priceChanged = $$('input[data-price]', form).some((c) => c.checked !== c.defaultChecked);   // 가격 표시 (상품 고정 · 상품 오토)
    return infoChanged || priceChanged || $$('tr.is_changed, tr.is_prod_changed, tr.is_added', form).length > 0;
  };
  function syncSave() {   // 사이즈 추가에서도 부르므로 function (위로 끌어올려짐)
    const dup = nameDup(nameBox);   // 다른 프레임 이름으로 바꾸면 안 됨 (자기 이름은 괜찮음)
    const nameOk = !nameBox || (nameBox.value.trim().length > 0 && !dup);
    const changed = hasChanges();
    const hasMemo = memo.value.trim().length > 0;
    const badProd = findBadProd(form);   // 상품 수가 잘못되면 저장 못 함
    const badFile = fileNote(form);   // 깨진 파일이 있으면 저장 못 함
    saveBtn.disabled = !(nameOk && changed && hasMemo && !badProd && !badFile);
    note.textContent = dup ? '이미 같은 유형에 있는 프레임 이름입니다.'
      : !nameOk ? '프레임 이름을 입력해 주세요.'
      : badProd ? badProd
      : badFile ? badFile
      : !changed ? '변경 사항이 없습니다.'
      : (!hasMemo ? '변경 메모를 입력해 주세요.' : '');
  };
  // 상품 수를 바꾸면 그 줄에 "수정됨" (파일을 취소해도 상품 수 변경은 남도록 따로 표시)
  // 원래 값으로 되돌리면 "수정됨"을 지움 (새 파일 · 소스 고침이 있으면 줄 표시는 남김)
  const prodKey = (box) => {
    const mode = $('select', box)?.value ?? '';
    const a = $('.prod_a', box)?.value ?? '';
    const b = mode === 'range' ? ($('.prod_b', box)?.value ?? '') : '';
    return `${mode}|${a}|${b}`;
  };
  function watchProd(box) {
    const orig = prodKey(box);
    const update = () => {
      const tr = box.closest('tr');
      const changed = prodKey(box) !== orig;
      tr?.classList.toggle('is_prod_changed', changed);
      if (changed) tr?.classList.add('is_changed');
      else if (!tr?.querySelector('.file_name.is_new')) tr?.classList.remove('is_changed');
      const tag = tr?.querySelector('[data-prod-tag]');
      if (tag) tag.hidden = !changed;
      syncSave();
    };
    box.addEventListener('change', update);
    box.addEventListener('input', update);
  }
  $$('.prod', form).forEach(watchProd);
  form.addEventListener('filechange', syncSave);
  memo.addEventListener('input', syncSave);
  nameBox?.addEventListener('input', syncSave);
  for (const c of $$('input[data-price]', form)) c.addEventListener('change', syncSave);
  form.addEventListener('input', (ev) => { if (ev.target.closest('.prod')) syncSave(); });   // 상품 수 숫자를 치는 중에도 바로 검사
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if (saveBtn.disabled) return;
    // 추가한 사이즈는 파일이 있어야 저장
    const noFile = $$('tr[data-file-key].is_added.is_missing', form).map((tr) => tr.dataset.size);
    if (noFile.length) {
      await openAlert({ title: '파일을 올려 주세요', message: `추가한 사이즈에 파일이 없습니다.\n${noFile.join(', ')}` });
      return;
    }
    // 저장 전에 한 번 묻기 (완료 알림 없이 바로 목록으로)
    const ver = saveBtn.dataset.nextVer;   // [개발] 다음 버전 번호
    const ok = await openAlert({
      title: '프레임 수정',
      message: `변경 내용을 저장하고 바로 송출에 반영하시겠습니까?${ver ? `\n새 버전(${ver})이 만들어집니다.` : ''}`,
      cancel: '취소', ok: '저장',
    });
    if (!ok) return;
    // [개발] 바뀐 파일 · 상품 수 · 변경 메모 저장 → 새 버전 생성 · 송출 반영
    leaveGuard.leave();
    const back = $('.form_foot a.btn_ghost', form)?.href;   // [취소] 와 같은 목록으로
    if (back) location.href = back;
  });
  syncSave();

  /* ---------- 고치다가 나갈 때 확인: 저장하지 않은 변경(또는 적어 둔 변경 메모)이 있으면 (common.js guardLeave) ---------- */
  const leaveGuard = guardLeave(() => hasChanges() || memo.value.trim().length > 0);

  /* ---------- 버전 관리 / 삭제 패널 ---------- */
  const dr = $('#versionDrawer');
  if (dr) {
    for (const b of $$('[data-open-drawer]')) {
      b.addEventListener('click', () => { dr.hidden = false; $('.modal_close', dr).focus(); });
    }
    for (const b of $$('[data-revert]', dr)) {
      b.addEventListener('click', async () => {
        const v = b.dataset.revert;
        const ok = await openAlert({ title: '되돌리기', message: `${v} 내용으로 새 버전을 만들어 바로 송출합니다.`, cancel: '취소', ok: '되돌리기' });
        if (!ok) return;
        // [개발] 고른 버전 내용으로 새 버전 생성 · 송출 반영 (완료 알림 없이 패널 닫음)
        dr.hidden = true;
      });
    }
    /* 사이즈 삭제 (상품 고정): 체크한 사이즈만 */
    const sizeDel = $('[data-size-del]', dr);
    if (sizeDel) {
      const go = $('[data-size-del-go]', sizeDel);
      const n = $('[data-del-n]', sizeDel);
      const chosen = () => $$('input[data-del-size]:checked', sizeDel).map((c) => c.value);
      const syncDel = () => {
        const list = chosen();
        go.disabled = list.length === 0;
        n.textContent = list.length ? `${list.length}개 선택` : '';
      };
      sizeDel.addEventListener('change', syncDel);
      syncDel();
      go.addEventListener('click', async () => {
        const list = chosen();
        const left = $$('input[data-del-size]', sizeDel).length - list.length;
        if (left === 0) {
          openAlert({ title: '사이즈 삭제', message: '모든 사이즈를 지울 수는 없습니다. 프레임 전체를 지우려면 [프레임 삭제]를 눌러 주세요.' });
          return;
        }
        const ok = await openAlert({
          title: '사이즈 삭제',
          message: `${list.join(', ')} 사이즈를 삭제하시겠습니까?\n그 사이즈는 송출이 바로 중지되고 목록에서 빠집니다.`,
          cancel: '취소', ok: '삭제', danger: true,
        });
        if (!ok) return;
        // [개발] 고른 사이즈 삭제 (나머지 사이즈는 그대로 송출)
        for (const size of list) {
          $(`input[data-del-size][value="${size}"]`, sizeDel)?.closest('.del_chip').remove();
          $(`input[data-pick="${size}"]`, form)?.closest('.size_pick_item').remove();
          for (const tr of $$(`tr[data-pick-row="${size}"]`, form)) tr.remove();
        }
        picks = $$('input[data-pick]', form);
        syncAllCount();
        syncPick();
        syncDel();
      });
    }

    const del = $('[data-delete]', dr);
    del.addEventListener('click', async () => {
      const ok = await openAlert({ title: '프레임 삭제', message: `${del.dataset.name} 프레임을 삭제하시겠습니까? 송출이 바로 중지됩니다.`, cancel: '취소', ok: '삭제', danger: true });
      if (!ok) return;
      // [개발] 프레임 삭제 후 목록으로 이동 (완료 알림 없음)
      leaveGuard.leave();
      const back = $('.form_foot a.btn_ghost', form)?.href;
      if (back) location.href = back;
    });
  }
}
