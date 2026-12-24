/* =========================================================
   광고주 고르기 (커스텀 프레임 등록 · 수정, 광고주별 제외 배너)
   - 직접 입력 없이 목록에서만 고름 (오타로 다른 광고주에 걸리는 일 막기)
   - 광고주ID · 광고주 이름으로 검색, ↑ ↓ Enter · Esc
   - 광고주 목록은 common.js 의 ADVS
   - 밖에서 쓰는 것: box.refresh() 는 값을 바꾼 뒤 다시 그리기
   - common.js 다음, frame_new.js · frame_edit.js 앞에 불러옵니다
   ========================================================= */
{
  for (const box of $$('[data-adv-pick]')) {
    const value = $('[data-adv-id]', box);
    const btn = $('.adv_pick_btn', box);
    const picked = $('[data-adv-picked]', box);
    const pop = $('.adv_pick_pop', box);
    const q = $('[data-adv-q]', pop);
    const list = $('[data-adv-list]', pop);
    let shown = [];
    let cur = 0;

    const esc = (s) => markText(s, '');
    const showPicked = () => {
      const a = ADVS.find((x) => x.id === value.value);
      picked.innerHTML = a ? `<b>${esc(a.id)}</b><small>${esc(a.name)}</small>` : '<span class="adv_pick_ph">광고주 선택</span>';
      box.classList.toggle('is_picked', !!a);
    };
    const draw = () => {
      const k = q.value.trim();
      const nk = norm(k);
      shown = ADVS.filter((a) => !nk || norm(`${a.id} ${a.name}`).includes(nk));
      cur = Math.max(0, shown.findIndex((a) => a.id === value.value));
      list.innerHTML = shown.length
        ? shown.map((a, i) => `<li role="option" id="advOpt${i}" data-i="${i}" aria-selected="${a.id === value.value}" class="${i === cur ? 'is_cur' : ''}"><b>${markText(a.id, k)}</b><small>${markText(a.name, k)}</small></li>`).join('')
        : '<li class="adv_pick_none">검색 결과가 없습니다.</li>';
      q.setAttribute('aria-activedescendant', shown.length ? `advOpt${cur}` : '');
    };
    const move = (d) => {
      if (!shown.length) return;
      cur = (cur + d + shown.length) % shown.length;
      for (const li of $$('li[data-i]', list)) li.classList.toggle('is_cur', +li.dataset.i === cur);
      $(`li[data-i="${cur}"]`, list)?.scrollIntoView({ block: 'nearest' });
      q.setAttribute('aria-activedescendant', `advOpt${cur}`);
    };
    const open = () => { pop.hidden = false; btn.setAttribute('aria-expanded', 'true'); q.value = ''; draw(); q.focus(); $('li.is_cur', list)?.scrollIntoView({ block: 'nearest' }); };
    const close = (focus = true) => { pop.hidden = true; btn.setAttribute('aria-expanded', 'false'); if (focus) btn.focus(); };
    const choose = (a) => {
      if (!a) return;
      value.value = a.id;
      showPicked();
      close();
      value.dispatchEvent(new Event('input', { bubbles: true }));   // 등록 · 수정 버튼 켜기 다시 계산
    };

    btn.addEventListener('click', () => (pop.hidden ? open() : close()));
    q.addEventListener('input', draw);
    q.addEventListener('keydown', (ev) => {
      if (ev.key === 'ArrowDown') { ev.preventDefault(); move(1); }
      else if (ev.key === 'ArrowUp') { ev.preventDefault(); move(-1); }
      else if (ev.key === 'Enter') { ev.preventDefault(); choose(shown[cur]); }
      else if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); close(); }
    });
    list.addEventListener('mousedown', (ev) => ev.preventDefault());   // 검색 칸 포커스 유지
    list.addEventListener('click', (ev) => { const li = ev.target.closest('li[data-i]'); if (li) choose(shown[+li.dataset.i]); });
    document.addEventListener('click', (ev) => { if (!pop.hidden && !box.contains(ev.target)) close(false); });
    box.refresh = showPicked;
    showPicked();
  }
}
