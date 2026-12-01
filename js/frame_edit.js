/* =========================================================
   수정 페이지 (상품 고정 · 상품 오토 · 비상품)
   - 왼쪽 사이즈 고르기 · 사이즈 하나만 고치기(?size=) · 저장 버튼 켜기 · 버전 관리 / 삭제
   - common.js 다음에 불러옵니다
   ========================================================= */
{
  const form = $('[data-edit-form]');

  /* ---------- 사이즈 고르기 (상품 고정) ---------- */
  let picks = $$('input[data-pick]', form);   // 사이즈를 삭제하면 다시 읽음
  const syncPick = () => {
    const on = picks.filter((p) => p.checked).map((p) => p.dataset.pick);
    for (const p of picks) p.closest('.size-pick-item').classList.toggle('is-on', p.checked);
    for (const tr of $$('tr[data-pick-row]', form)) tr.hidden = !on.includes(tr.dataset.pickRow);
    const all = $('[data-pick-all]', form);
    if (all) all.checked = on.length === picks.length;
    for (const el of $$('[data-pick-n]', form)) el.textContent = on.length;
    $('[data-pick-empty]', form).hidden = on.length > 0;
    $('[data-pick-has]', form).hidden = on.length === 0;
    for (const el of $$('[data-multi-only]', form)) el.hidden = on.length < 2;   // 한 번에 바꾸기는 2개 이상일 때만
    const single = document.body.classList.contains('is-single');
    $('[data-pick-title]', form).textContent = single && on.length === 1 ? `${on[0]} 사이즈` : `고른 사이즈 ${on.length}개`;
  };
  if (picks.length) {
    picks.forEach((p) => p.addEventListener('change', syncPick));
    const allBox = $('[data-pick-all]', form);
    allBox?.addEventListener('change', () => {
      for (const p of picks) p.checked = allBox.checked;
      syncPick();
    });
    // 목록의 사이즈 [수정] 으로 들어오면 (?size=300x250) 그 사이즈만, 왼쪽 목록 없이
    const one = new URLSearchParams(location.search).get('size');
    if (one && $(`input[data-pick="${one}"]`, form)) {
      document.body.classList.add('is-single');
      for (const p of picks) p.checked = p.dataset.pick === one;
      for (const el of $$('[data-single-name]')) el.textContent = ` ${one}`;
      // 위쪽 코드: 사이즈 하나만 고칠 때 그 사이즈 코드 (여러 사이즈를 고칠 땐 숨김)
      const code = $(`tr[data-pick-row="${one}"] .code`, form)?.textContent.trim();
      for (const el of $$('[data-single-code]')) { el.textContent = code ?? ''; el.hidden = !code; }
    }
    syncPick();
  }

  /* ---------- 저장하고 반영: 바뀐 것(파일 · 소스 · 상품 수) + 변경 메모 ---------- */
  const saveBtn = $('[data-save]', form);
  const memo = $('[data-memo]', form);
  const note = $('[data-save-note]', form);
  const syncSave = () => {
    const changed = $$('tr.is-changed', form).length > 0;
    const hasMemo = memo.value.trim().length > 0;
    saveBtn.disabled = !(changed && hasMemo);
    note.textContent = !changed ? '변경 사항이 없습니다.' : (!hasMemo ? '변경 메모를 입력해 주세요.' : '');
  };
  for (const box of $$('.prod', form)) {
    box.addEventListener('change', () => {
      const tr = box.closest('tr');
      tr?.classList.add('is-changed');
      const tag = tr?.querySelector('[data-prod-tag]');
      if (tag) tag.hidden = false;
      syncSave();
    });
  }
  form.addEventListener('filechange', syncSave);
  memo.addEventListener('input', syncSave);
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if (saveBtn.disabled) return;
    // [개발] 바뀐 파일 · 상품 수 · 변경 메모 저장 → 새 버전 생성 · 송출 반영
    await openAlert({ title: '저장 완료', message: '저장하고 반영했습니다.' });
    const back = $('.form-foot a.btn-ghost', form)?.href;   // [취소] 와 같은 목록으로
    if (back) location.href = back;
  });
  syncSave();

  /* ---------- 버전 관리 / 삭제 패널 ---------- */
  const dr = $('#versionDrawer');
  if (dr) {
    for (const b of $$('[data-open-drawer]')) {
      b.addEventListener('click', () => { dr.hidden = false; $('.modal-close', dr).focus(); });
    }
    for (const b of $$('[data-revert]', dr)) {
      b.addEventListener('click', async () => {
        const v = b.dataset.revert;
        const ok = await openAlert({ title: '되돌리기', message: `${v} 내용으로 새 버전을 만들어 바로 송출합니다.`, cancel: '취소', ok: '되돌리기' });
        if (!ok) return;
        // [개발] 고른 버전 내용으로 새 버전 생성 · 송출 반영
        openAlert({ title: '되돌리기 완료', message: `${v} 내용으로 되돌렸습니다.` });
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
      // 사이즈 하나만 고치는 화면이면 그 사이즈를 미리 체크
      const one = new URLSearchParams(location.search).get('size');
      const oneBox = one && $(`input[data-del-size][value="${one}"]`, sizeDel);
      if (oneBox) oneBox.checked = true;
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
          $(`input[data-del-size][value="${size}"]`, sizeDel)?.closest('.del-chip').remove();
          $(`input[data-pick="${size}"]`, form)?.closest('.size-pick-item').remove();
          for (const tr of $$(`tr[data-pick-row="${size}"]`, form)) tr.remove();
        }
        picks = $$('input[data-pick]', form);
        const allText = $('[data-pick-all]', form)?.nextSibling;
        if (allText && allText.nodeType === 3) allText.textContent = `전체 ${picks.length}개`;
        syncPick();
        syncDel();
        await openAlert({ title: '삭제 완료', message: `${list.join(', ')} 사이즈를 삭제했습니다.` });
        if (document.body.classList.contains('is-single') && list.includes(one)) {
          location.href = $('.form-foot a.btn-ghost', form)?.href ?? location.href;   // 고치던 사이즈를 지웠으면 목록으로
        }
      });
    }

    const del = $('[data-delete]', dr);
    del.addEventListener('click', async () => {
      const ok = await openAlert({ title: '프레임 삭제', message: `${del.dataset.name} 프레임을 삭제하시겠습니까? 송출이 바로 중지됩니다.`, cancel: '취소', ok: '삭제', danger: true });
      if (!ok) return;
      // [개발] 프레임 삭제 후 목록으로 이동
      openAlert({ title: '삭제 완료', message: '프레임을 삭제했습니다.' });
    });
  }
}
