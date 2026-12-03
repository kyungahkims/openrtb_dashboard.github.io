/* =========================================================
   광고주 고르기 (커스텀 프레임 등록 · 수정)
   - 직접 입력 없이 목록에서만 고름 (오타로 다른 광고주에 걸리는 일 막기)
   - 광고주ID · 광고주 이름으로 검색, ↑ ↓ Enter · Esc
   - [개발] ADVS 를 광고주 검색 API 로 바꾸면 됨 (지금은 예시 값)
   - common.js 다음, frame_new.js · frame_edit.js 앞에 불러옵니다
   ========================================================= */
{
  const ADVS = [
    ['adv_car01', '예시 자동차 A'], ['adv_car02', '예시 자동차 B'], ['adv_fashion02', '예시 패션몰'],
    ['adv_travel03', '예시 여행사'], ['adv_mall04', '예시 종합몰'], ['adv_beauty05', '예시 뷰티'],
    ['adv_shop06', '예시 생활용품'], ['adv_food07', '예시 식품'], ['adv_kids08', '예시 유아용품'],
    ['adv_home09', '예시 가구'], ['adv_sports10', '예시 스포츠'], ['adv_book11', '예시 서점'],
  ].map(([id, name]) => ({ id, name }));

  for (const box of $$('[data-adv-pick]')) {
    const value = $('[data-adv-id]', box);
    const btn = $('.adv-pick-btn', box);
    const picked = $('[data-adv-picked]', box);
    const pop = $('.adv-pick-pop', box);
    const q = $('[data-adv-q]', pop);
    const list = $('[data-adv-list]', pop);
    let shown = [];
    let cur = 0;

    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const mark = (s, k) => { if (!k) return esc(s); const i = s.toLowerCase().indexOf(k.toLowerCase()); return i < 0 ? esc(s) : `${esc(s.slice(0, i))}<mark>${esc(s.slice(i, i + k.length))}</mark>${esc(s.slice(i + k.length))}`; };
    const showPicked = () => {
      const a = ADVS.find((x) => x.id === value.value);
      picked.innerHTML = a ? `<b>${esc(a.id)}</b><small>${esc(a.name)}</small>` : '<span class="adv-pick-ph">광고주 선택</span>';
      box.classList.toggle('is-picked', !!a);
    };
    const draw = () => {
      const k = q.value.trim();
      const nk = norm(k);
      shown = ADVS.filter((a) => !nk || norm(`${a.id} ${a.name}`).includes(nk));
      cur = Math.max(0, shown.findIndex((a) => a.id === value.value));
      list.innerHTML = shown.length
        ? shown.map((a, i) => `<li role="option" id="advOpt${i}" data-i="${i}" aria-selected="${a.id === value.value}" class="${i === cur ? 'is-cur' : ''}"><b>${mark(a.id, k)}</b><small>${mark(a.name, k)}</small></li>`).join('')
        : '<li class="adv-pick-none">검색 결과가 없습니다.</li>';
      q.setAttribute('aria-activedescendant', shown.length ? `advOpt${cur}` : '');
    };
    const move = (d) => {
      if (!shown.length) return;
      cur = (cur + d + shown.length) % shown.length;
      for (const li of $$('li[data-i]', list)) li.classList.toggle('is-cur', +li.dataset.i === cur);
      $(`li[data-i="${cur}"]`, list)?.scrollIntoView({ block: 'nearest' });
      q.setAttribute('aria-activedescendant', `advOpt${cur}`);
    };
    const open = () => { pop.hidden = false; btn.setAttribute('aria-expanded', 'true'); q.value = ''; draw(); q.focus(); $('li.is-cur', list)?.scrollIntoView({ block: 'nearest' }); };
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
    showPicked();
  }
}
