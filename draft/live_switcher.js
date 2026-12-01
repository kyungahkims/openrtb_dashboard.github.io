/* [임시] 수정 화면 '송출 중 v6' 배지 디자인 미리보기 — 오른쪽 아래 버튼. 정하면 이 파일과 각 페이지의 <script> 한 줄을 지웁니다. */
(() => {
  // 배지를 '점 · 송출 중 · v6' 조각으로 나눠서 여러 모양을 보여 줌
  for (const tag of document.querySelectorAll('.edit-now .tag--new')) {
    const m = tag.textContent.trim().match(/^(.*?)\s*(v\d+)$/);
    if (!m) continue;
    tag.innerHTML = `<i class="lv-dot"></i><span class="lv-txt">${m[1]}</span><span class="lv-ver">${m[2]}</span>`;
  }
  const G = '#79BD2F', GD = '#3F7A0E', S = '#4A5568';
  const P = [
    ['0', '지금 (연두 채움)', `
      .lv-dot{display:none}.lv-ver{margin-left:4px}`],
    ['H', '슬레이트 (표 머리줄 색)', `
      .edit-now .tag{display:inline-flex;align-items:center;gap:6px;height:26px;padding:0 10px;border-radius:6px;background:${S};color:#fff;font-size:12px}
      .lv-dot{width:6px;height:6px;border-radius:50%;background:#B6E07F}
      .lv-ver{font-weight:800}`],
    ['I', '회색 칩 (차분)', `
      .edit-now .tag{display:inline-flex;align-items:center;gap:6px;height:26px;padding:0 10px;border-radius:6px;background:#EEF1F5;color:#4A525D;font-size:12px;font-weight:600}
      .lv-dot{width:6px;height:6px;border-radius:50%;background:${G}}
      .lv-ver{color:#1B1F24;font-weight:800}`],
    ['J', '버전만 크게', `
      .edit-now .tag{display:inline-flex;align-items:baseline;gap:6px;padding:0;background:none;color:#8A929E;font-size:12px;font-weight:600}
      .lv-dot{display:none}
      .lv-ver{order:-1;font-size:19px;font-weight:800;color:#1B1F24;letter-spacing:-.02em}`],
    ['K', '각진 라벨', `
      .edit-now .tag{display:inline-flex;align-items:stretch;padding:0;border-radius:4px;overflow:hidden;background:none;font-size:12px;border:1px solid #CBD2DC}
      .lv-dot{display:none}
      .lv-txt{padding:3px 8px;background:#F4F6F9;color:#4A525D;font-weight:600}
      .lv-ver{padding:3px 8px;background:#fff;color:#1B1F24;font-weight:800;border-left:1px solid #CBD2DC}`],
    ['L', '파란 정보 배지', `
      .edit-now .tag{display:inline-flex;align-items:center;gap:6px;height:26px;padding:0 10px;border-radius:999px;background:#EAF1FD;color:#2F5FD0;font-size:12px}
      .lv-dot{width:6px;height:6px;border-radius:50%;background:#2F7BEA}
      .lv-ver{font-weight:800}`],
    ['M', '흰 카드 + 그림자', `
      .edit-now .tag{display:inline-flex;align-items:center;gap:8px;height:30px;padding:0 12px;border-radius:8px;background:#fff;color:#4A525D;font-size:12px;font-weight:600;box-shadow:0 1px 3px rgba(20,32,58,.12),0 0 0 1px #E2E6EC}
      .lv-dot{width:8px;height:8px;border-radius:50%;background:${G};box-shadow:0 0 0 3px #E3F2D3}
      .lv-ver{color:#1B1F24;font-weight:800}`],
    ['N', '제목 아래 작은 줄 느낌', `
      .edit-now .tag{display:inline-flex;align-items:center;gap:6px;padding:0;background:none;color:#8A929E;font-size:12px;font-weight:500}
      .lv-dot{display:none}
      .lv-txt::before{content:"현재 ";}
      .lv-ver{padding:1px 6px;border-radius:4px;background:#1B1F24;color:#fff;font-size:11px;font-weight:800}`],
  ];
  const scope = (k, c) => c.replace(/(^|\})\s*([^{}]+)\{/g, (m, end, sel) => `${end}\n${sel.split(',').map((s) => `html[data-lvpal="${k}"] ${s.trim()}`).join(',')}{`);
  const css = P.map(([k, , c]) => scope(k, c)).join('\n') + `
@keyframes lvpulse{0%{box-shadow:0 0 0 0 rgba(121,189,47,.6)}70%{box-shadow:0 0 0 6px rgba(121,189,47,0)}100%{box-shadow:0 0 0 0 rgba(121,189,47,0)}}
.lvpal-box{position:fixed;right:20px;bottom:20px;z-index:9999;display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:12px;border-radius:14px;background:#fff;box-shadow:0 8px 28px rgba(20,32,58,.22);font-size:12px}
.lvpal-box b{grid-column:1/-1;font-size:12px;margin-bottom:2px}
.lvpal-box button{padding:6px 10px;border:1px solid #E2E6EC;border-radius:8px;background:#fff;text-align:left;cursor:pointer;font-size:12px}
.lvpal-box button.on{border-color:#1B1F24;box-shadow:inset 0 0 0 1px #1B1F24;font-weight:700}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const box = document.createElement('div'); box.className = 'lvpal-box';
  box.innerHTML = '<b>송출 중 배지 디자인 (임시)</b>' + P.map(([k, n]) => `<button type="button" data-k="${k}">${k === '0' ? '' : k + '. '}${n}</button>`).join('');
  document.body.appendChild(box);
  const set = (k) => { document.documentElement.dataset.lvpal = k; localStorage.setItem('lvpal', k); for (const b of box.querySelectorAll('button')) b.classList.toggle('on', b.dataset.k === k); };
  box.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) set(b.dataset.k); });
  set(localStorage.getItem('lvpal') || '0');
})();
