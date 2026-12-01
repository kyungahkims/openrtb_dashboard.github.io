/* [임시] 수정 화면 프레임 코드 표시 디자인 미리보기 — 오른쪽 아래 버튼. 정하면 이 파일과 각 페이지의 <script> 한 줄을 지웁니다. */
(() => {
  const copyIc = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%238A929E' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='9' y='9' width='11' height='11' rx='2'/%3E%3Cpath d='M5 15V5a2 2 0 0 1 2-2h10'/%3E%3C/svg%3E\")";
  const P = [
    ['0', '지금 (글자만)', ``],
    ['A', '회색 칩', `
      .edit-now .mono{display:inline-flex;align-items:center;height:26px;padding:0 10px;border-radius:6px;background:#EEF1F5;color:#1B1F24;font-size:12px;font-weight:700}`],
    ['B', '테두리 칩', `
      .edit-now .mono{display:inline-flex;align-items:center;height:26px;padding:0 10px;border:1px solid #CBD2DC;border-radius:6px;background:#fff;color:#1B1F24;font-size:12px;font-weight:700}`],
    ['C', '"코드" 라벨 붙은 칩', `
      .edit-now .mono{display:inline-flex;align-items:center;height:26px;border:1px solid #CBD2DC;border-radius:6px;overflow:hidden;background:#fff;color:#1B1F24;font-size:12px;font-weight:700}
      .edit-now .mono::before{content:"코드";display:flex;align-items:center;align-self:stretch;padding:0 8px;background:#F4F6F9;border-right:1px solid #CBD2DC;color:#6A7482;font-family:var(--font-family);font-weight:600}
      .edit-now .mono{padding-right:10px}.edit-now .mono::before{margin-right:8px}`],
    ['D', '복사 아이콘', `
      .edit-now .mono{display:inline-flex;align-items:center;gap:6px;height:26px;padding:0 8px 0 10px;border-radius:6px;background:#F4F6F9;color:#1B1F24;font-size:12px;font-weight:700;cursor:copy}
      .edit-now .mono::after{content:"";width:14px;height:14px;background:${copyIc} center/14px no-repeat}
      .edit-now .mono:hover{background:#EAEDF1}`],
    ['E', '슬레이트 칩', `
      .edit-now .mono{display:inline-flex;align-items:center;height:26px;padding:0 10px;border-radius:6px;background:#4A5568;color:#fff;font-size:12px;font-weight:700}`],
    ['F', '세로선 구분 + 글자', `
      .edit-now .mono{display:inline-flex;align-items:center;padding-left:12px;border-left:1px solid #D3D9E1;color:#4A525D;font-size:13px;font-weight:700}`],
    ['G', '# 기호 + 연한 글자', `
      .edit-now .mono{color:#6A7482;font-size:13px;font-weight:600}
      .edit-now .mono::before{content:"#";margin-right:2px;color:#B7BEC8}`],
  ];
  const scope = (k, c) => c.replace(/(^|\})\s*([^{}]+)\{/g, (m, end, sel) => `${end}\n${sel.split(',').map((s) => `html[data-cdcode="${k}"] ${s.trim()}`).join(',')}{`);
  const css = P.map(([k, , c]) => scope(k, c)).join('\n') + `
.cdcode-box{position:fixed;right:20px;bottom:20px;z-index:9999;display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:12px;border-radius:14px;background:#fff;box-shadow:0 8px 28px rgba(20,32,58,.22);font-size:12px}
.cdcode-box b{grid-column:1/-1;font-size:12px;margin-bottom:2px}
.cdcode-box button{padding:6px 10px;border:1px solid #E2E6EC;border-radius:8px;background:#fff;text-align:left;cursor:pointer;font-size:12px}
.cdcode-box button.on{border-color:#1B1F24;box-shadow:inset 0 0 0 1px #1B1F24;font-weight:700}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const box = document.createElement('div'); box.className = 'cdcode-box';
  box.innerHTML = '<b>프레임 코드 표시 디자인 (임시)</b>' + P.map(([k, n]) => `<button type="button" data-k="${k}">${k === '0' ? '' : k + '. '}${n}</button>`).join('');
  document.body.appendChild(box);
  const set = (k) => { document.documentElement.dataset.cdcode = k; localStorage.setItem('cdcode', k); for (const b of box.querySelectorAll('button')) b.classList.toggle('on', b.dataset.k === k); };
  box.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) set(b.dataset.k); });
  set(localStorage.getItem('cdcode') || '0');
})();
