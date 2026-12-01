/* [임시] '어떤 프레임을 등록할까요?' 창 머리 디자인 미리보기 — 오른쪽 아래 버튼. 정하면 이 파일과 각 페이지의 <script> 한 줄을 지웁니다. */
(() => {
  const K = ':has(img[src*="kakao"])';   // 카카오 페이지
  const P = [
    ['0', '지금 (회색 알약)', ``],
    ['A', '작은 매체 이름 위 + 제목 아래', `
      .pick-title{flex-direction:column;align-items:flex-start;gap:4px}
      .pick-media{height:auto;padding:0;background:none;font-size:12px;font-weight:700;color:#6A7482}
      .pick-media img{width:16px;height:16px;border-radius:4px}`],
    ['B', '큰 아이콘 + 두 줄', `
      .pick-title{display:grid;grid-template-columns:44px 1fr;column-gap:12px;row-gap:2px;align-items:center}
      .pick-media{display:contents;font-size:12px;font-weight:700;color:#6A7482}
      .pick-media img{grid-row:1/span 2;width:44px;height:44px;border-radius:12px;box-shadow:0 2px 8px rgba(20,32,58,.18)}
      .pick-head{padding-top:20px}`],
    ['C', '매체 색 글자', `
      .pick-media{padding:0;height:auto;background:none;font-size:inherit;color:#1A73E8}
      .pick-title${K} .pick-media{color:#3C1E1E;box-shadow:inset 0 -6px 0 #FEE500}
      .pick-media img{width:22px;height:22px}`],
    ['D', '매체 색 머리 띠', `
      .pick-head{padding:16px 18px 16px 22px;background:#EEF4FE;border-bottom:1px solid #DCE7FB}
      .pick-box${K} .pick-head{background:#FFF8CC;border-bottom-color:#F5E58A}
      .pick-media{background:#fff}
      .pick-list{padding-top:18px}`],
    ['E', '매체 색 테두리 알약', `
      .pick-media{background:#fff;border:1px solid #9DBDF5;color:#1A5FD0}
      .pick-title${K} .pick-media{border-color:#E8CF2B;color:#3C1E1E;background:#FFFCE5}`],
    ['F', '아이콘만 (이름 숨김)', `
      .pick-media{font-size:0;gap:0;padding:0;height:auto;background:none}
      .pick-media img{width:30px;height:30px;border-radius:9px}`],
  ];
  const scope = (k, c) => c.replace(/(^|\})\s*([^{}]+)\{/g, (m, end, sel) => `${end}\n${sel.split(/,(?![^(]*\))/).map((s) => `html[data-pkpal="${k}"] ${s.trim()}`).join(',')}{`);
  const css = P.map(([k, , c]) => scope(k, c)).join('\n') + `
.pkpal-box{position:fixed;right:20px;bottom:20px;z-index:9999;display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:12px;border-radius:14px;background:#fff;box-shadow:0 8px 28px rgba(20,32,58,.22);font-size:12px}
.pkpal-box b{grid-column:1/-1;font-size:12px;margin-bottom:2px}
.pkpal-box button{padding:6px 10px;border:1px solid #E2E6EC;border-radius:8px;background:#fff;text-align:left;cursor:pointer;font-size:12px}
.pkpal-box button.on{border-color:#1B1F24;box-shadow:inset 0 0 0 1px #1B1F24;font-weight:700}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const box = document.createElement('div'); box.className = 'pkpal-box';
  box.innerHTML = '<b>등록 창 머리 디자인 (임시)</b>' + P.map(([k, n]) => `<button type="button" data-k="${k}">${k === '0' ? '' : k + '. '}${n}</button>`).join('');
  document.body.appendChild(box);
  const set = (k) => {
    document.documentElement.dataset.pkpal = k; localStorage.setItem('pkpal', k);
    for (const b of box.querySelectorAll('button')) b.classList.toggle('on', b.dataset.k === k);
    const m = document.getElementById('registerModal'); if (m) m.hidden = false;   // 고를 때마다 창 열기
  };
  box.addEventListener('click', (e) => { e.stopPropagation(); const b = e.target.closest('button'); if (b) set(b.dataset.k); });
  set(localStorage.getItem('pkpal') || '0');
})();
