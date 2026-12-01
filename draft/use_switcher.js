/* [임시] 상품 오토 등록 · 사용처 고르기 디자인 미리보기 — 오른쪽 아래 버튼. 정하면 이 파일과 페이지의 <script> 한 줄을 지웁니다. */
(() => {
  const G = '#79BD2F', GD = '#3F7A0E';
  const svg = (d, c) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='${c}' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'>${d}</svg>`)}")`;
  const monitor = '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>';
  const phone = '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>';
  const hideBox = `.check input{position:absolute;opacity:0;width:1px;height:1px;pointer-events:none}.check{position:relative}`;
  const P = [
    ['0', '지금 (체크박스)', ``],
    ['A', '알약 토글', `${hideBox}
      .check-group{gap:8px}
      .check{height:36px;padding:0 16px;border:1px solid #CBD2DC;border-radius:999px;background:#fff;color:#4A525D;font-weight:600;transition:all .15s}
      .check:has(input:checked){border-color:${G};background:#EEF7E3;color:${GD}}
      .check:has(input:checked)::before{content:"✓";font-weight:800}
      .check:has(input:focus-visible){box-shadow:0 0 0 3px #DDF0C6}`],
    ['B', '붙은 버튼 (세그먼트)', `${hideBox}
      .check-group{gap:0}
      .check{height:38px;padding:0 20px;border:1px solid #CBD2DC;background:#fff;color:#4A525D;font-weight:600;margin-left:-1px}
      .check:first-child{border-radius:10px 0 0 10px;margin-left:0}.check:last-child{border-radius:0 10px 10px 0}
      .check:has(input:checked){position:relative;z-index:1;border-color:#4A5568;background:#4A5568;color:#fff}`],
    ['C', '아이콘 카드', `${hideBox}
      .check-group{gap:10px}
      .check{flex-direction:column;justify-content:center;gap:6px;width:132px;height:92px;border:1px solid #DDE2E9;border-radius:14px;background:#fff;color:#4A525D;font-weight:600;transition:all .15s}
      .check::before{content:"";width:30px;height:30px;background:center/30px no-repeat}
      .check:has(input[value="web"])::before{background-image:${svg(monitor, '#9AA3AF')}}
      .check:has(input[value="app"])::before{background-image:${svg(phone, '#9AA3AF')}}
      .check:has(input[value="web"]:checked)::before{background-image:${svg(monitor, GD)}}
      .check:has(input[value="app"]:checked)::before{background-image:${svg(phone, GD)}}
      .check:has(input:checked){border-color:${G};background:#F6FBF0;color:${GD};box-shadow:0 0 0 1px ${G}}
      .check:has(input:checked)::after{content:"✓";position:absolute;right:8px;top:8px;width:18px;height:18px;border-radius:50%;background:${GD};color:#fff;font-size:11px;font-weight:800;display:grid;place-items:center}`],
    ['D', '스위치', `
      .check-group{gap:22px}
      .check input{appearance:none;-webkit-appearance:none;width:38px;height:22px;border-radius:999px;background:#C4CAD3;position:relative;cursor:pointer;transition:background .15s;margin:0}
      .check input::after{content:"";position:absolute;left:3px;top:3px;width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.2);transition:left .15s}
      .check input:checked{background:${G}}
      .check input:checked::after{left:19px}`],
    ['E', '웹·앱 색 태그', `${hideBox}
      .check-group{gap:8px}
      .check{height:34px;padding:0 14px;border:1px dashed #CBD2DC;border-radius:999px;background:#fff;color:#8A929E;font-weight:600}
      .check:has(input[value="web"]:checked){border:1px solid #2F5FD0;color:#2F5FD0;background:#F3F6FD}
      .check:has(input[value="app"]:checked){border:1px solid #7A3FC4;color:#7A3FC4;background:#F7F3FD}
      .check:has(input:checked)::before{content:"✓";font-weight:800}`],
    ['F', '설명 있는 선택 카드', `${hideBox}
      .check-group{gap:10px}
      .check{align-items:flex-start;flex-direction:column;gap:2px;min-width:190px;padding:12px 16px 12px 44px;border:1px solid #DDE2E9;border-radius:12px;background:#fff;font-weight:700;color:#1B1F24}
      .check::before{content:"";position:absolute;left:14px;top:14px;width:18px;height:18px;border-radius:5px;border:1.5px solid #B7BEC8;background:#fff}
      .check::after{font-size:12px;font-weight:400;color:#8A929E}
      .check:has(input[value="web"])::after{content:"PC · 모바일 웹 지면"}
      .check:has(input[value="app"])::after{content:"앱 지면 (SDK)"}
      .check:has(input:checked){border-color:${G};background:#F6FBF0;box-shadow:0 0 0 1px ${G}}
      .check:has(input:checked)::before{border-color:${GD};background:${GD} url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='3.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 12l5 5 9-10'/%3E%3C/svg%3E") center/12px no-repeat}`],
  ];
  const scope = (k, c) => c.replace(/(^|\})\s*([^{}]+)\{/g, (m, end, sel) => `${end}\n${sel.split(/,(?![^(]*\))/).map((s) => `html[data-usepal="${k}"] ${s.trim()}`).join(',')}{`);
  const css = P.map(([k, , c]) => scope(k, c)).join('\n') + `
.usepal-box{position:fixed;right:20px;bottom:20px;z-index:9999;display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:12px;border-radius:14px;background:#fff;box-shadow:0 8px 28px rgba(20,32,58,.22);font-size:12px}
.usepal-box b{grid-column:1/-1;font-size:12px;margin-bottom:2px}
.usepal-box button{padding:6px 10px;border:1px solid #E2E6EC;border-radius:8px;background:#fff;text-align:left;cursor:pointer;font-size:12px}
.usepal-box button.on{border-color:#1B1F24;box-shadow:inset 0 0 0 1px #1B1F24;font-weight:700}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const box = document.createElement('div'); box.className = 'usepal-box';
  box.innerHTML = '<b>사용처 고르기 디자인 (임시) — 눌러서 켜고 꺼 보세요</b>' + P.map(([k, n]) => `<button type="button" data-k="${k}">${k === '0' ? '' : k + '. '}${n}</button>`).join('');
  document.body.appendChild(box);
  const set = (k) => { document.documentElement.dataset.usepal = k; localStorage.setItem('usepal', k); for (const b of box.querySelectorAll('button')) b.classList.toggle('on', b.dataset.k === k); };
  box.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) set(b.dataset.k); });
  set(localStorage.getItem('usepal') || '0');
})();
