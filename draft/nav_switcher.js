/* [임시] 사이드바 하위 메뉴 표시 디자인 미리보기 — 오른쪽 아래 버튼. 정하면 이 파일과 각 페이지의 <script> 한 줄을 지웁니다. */
(() => {
  const SUB = '.sb-sub li:not(:first-child)';   // 프레임 전체 보기 아래의 세부 페이지
  const P = [
    ['0', '지금 (모두 같은 단계)', ``],
    ['A', '들여쓰기 + 세로 가이드선', `
      .sb-sub{position:relative}
      ${SUB}{position:relative;margin-left:22px}
      ${SUB}::before{content:"";position:absolute;left:-8px;top:0;bottom:0;width:1px;background:#DDE2E9}
      ${SUB}:last-child::before{bottom:50%}`],
    ['B', '꺾은 선 (트리)', `
      ${SUB}{position:relative;margin-left:24px}
      ${SUB}::before{content:"";position:absolute;left:-12px;top:-6px;height:calc(50% + 6px);width:10px;border-left:1.5px solid #CBD2DC;border-bottom:1.5px solid #CBD2DC;border-bottom-left-radius:6px}
      ${SUB}:not(:last-child)::after{content:"";position:absolute;left:-12px;top:50%;bottom:-6px;border-left:1.5px solid #CBD2DC}`],
    ['C', '들여쓰기 + 작은 글씨', `
      ${SUB} a{min-height:34px;padding-left:34px;font-size:13px;color:#5A6472}
      ${SUB} a svg{width:15px;height:15px}`],
    ['D', '아이콘 대신 점 + 들여쓰기', `
      ${SUB} a{padding-left:30px;font-size:13.5px}
      ${SUB} a svg{display:none}
      ${SUB} a::after{content:"";position:absolute;left:18px;top:50%;width:5px;height:5px;margin-top:-2.5px;border-radius:50%;background:#B7BEC8}
      ${SUB} a.is-active::after{background:var(--c-primary)}`],
    ['E', '하위를 회색 박스로 묶음', `
      .sb-sub{gap:4px}
      ${SUB}{margin-left:10px;background:#F6F7F9}
      .sb-sub li:nth-child(2){margin-top:2px;border-radius:10px 10px 0 0;padding-top:4px}
      .sb-sub li:last-child{border-radius:0 0 10px 10px;padding-bottom:4px}
      ${SUB} a{min-height:36px;font-size:13.5px}`],
    ['F', '첫 줄을 제목처럼 + 하위 들여쓰기', `
      .sb-sub li:first-child a{font-weight:700;color:var(--c-text)}
      .sb-sub li:first-child{margin-bottom:2px;padding-bottom:6px;border-bottom:1px dashed #E2E6EC}
      ${SUB}{margin-left:14px}
      ${SUB} a{min-height:36px;font-size:13.5px}`],
    ['G', '└ 기호 + 들여쓰기', `
      ${SUB} a{padding-left:34px}
      ${SUB} a::after{content:"└";position:absolute;left:16px;top:50%;transform:translateY(-55%);font-size:12px;color:#B7BEC8}
      ${SUB} a svg{width:15px;height:15px}`],
  ];
  const scope = (k, c) => c.replace(/(^|\})\s*([^{}]+)\{/g, (m, end, sel) => `${end}\n${sel.split(/,(?![^(]*\))/).map((s) => `html[data-navpal="${k}"] ${s.trim()}`).join(',')}{`);
  const css = P.map(([k, , c]) => scope(k, c)).join('\n') + `
.navpal-box{position:fixed;right:20px;bottom:20px;z-index:9999;display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:12px;border-radius:14px;background:#fff;box-shadow:0 8px 28px rgba(20,32,58,.22);font-size:12px}
.navpal-box b{grid-column:1/-1;font-size:12px;margin-bottom:2px}
.navpal-box button{padding:6px 10px;border:1px solid #E2E6EC;border-radius:8px;background:#fff;text-align:left;cursor:pointer;font-size:12px}
.navpal-box button.on{border-color:#1B1F24;box-shadow:inset 0 0 0 1px #1B1F24;font-weight:700}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const box = document.createElement('div'); box.className = 'navpal-box';
  box.innerHTML = '<b>사이드바 하위 메뉴 표시 (임시)</b>' + P.map(([k, n]) => `<button type="button" data-k="${k}">${k === '0' ? '' : k + '. '}${n}</button>`).join('');
  document.body.appendChild(box);
  const set = (k) => { document.documentElement.dataset.navpal = k; localStorage.setItem('navpal', k); for (const b of box.querySelectorAll('button')) b.classList.toggle('on', b.dataset.k === k); };
  box.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) set(b.dataset.k); });
  set(localStorage.getItem('navpal') || '0');
})();
