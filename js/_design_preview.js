// [임시] 미리보기 아이콘(.pf-pv) 시안 — 고르면 이 파일과 common.js 의 불러오기 줄을 지움
(() => {
  const KEY = 'pf-pv-preview';
  const svg = (d, w = 2, fill = 'none') => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${fill}" stroke="#000" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`)}")`;
  const ICON = {
    eye: svg('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
    eyeFill: `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#000" fill-rule="evenodd" d="M12 4.5c-6.4 0-10.3 6.6-10.5 6.9a1.2 1.2 0 0 0 0 1.2C1.7 12.9 5.6 19.5 12 19.5s10.3-6.6 10.5-6.9a1.2 1.2 0 0 0 0-1.2C22.3 11.1 18.4 4.5 12 4.5zm0 4a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7z"/></svg>')}")`,
    image: svg('<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="9.5" r="1.6"/><path d="M21 15.5l-5-5-9 9.5"/>'),
    search: svg('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>'),
    open: svg('<path d="M14 4h6v6"/><path d="M20 4l-8.5 8.5"/><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/>'),
    expand: svg('<path d="M15 4h5v5M9 20H4v-5M20 4l-6 6M4 20l6-6"/>'),
    frame: svg('<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18M9 9v12"/>'),
  };
  const use = (k, size = 16) => `
    .pf-pv svg { display: none; }
    .pf-pv::before { content: ''; width: ${size}px; height: ${size}px; background: currentColor; -webkit-mask: ${ICON[k]} center / contain no-repeat; mask: ${ICON[k]} center / contain no-repeat; }`;
  const P = [
    ['지금 그대로 (회색 눈 · 올리면 하늘)', ''],
    ['하늘 눈 · 연한 하늘 동그라미 (늘 보임)', use('eye', 14) + `
      body .pf-pv.pf-pv { border-radius: 50%; background: #EEF4FE; color: var(--c-primary); }
      body .pf-pv.pf-pv:hover { background: var(--c-primary); color: #FFFFFF; }`],
    ['눈 · 흰 네모 테두리 버튼', use('eye', 14) + `
      body .pf-pv.pf-pv { border: 1px solid var(--c-line); border-radius: 6px; background: #FFFFFF; color: var(--c-text-3); }
      body .pf-pv.pf-pv:hover { border-color: var(--c-primary); background: #FFFFFF; color: var(--c-primary-dark); }`],
    ['꽉 찬 눈 (속 채움) · 연한 회색', use('eyeFill', 16) + `
      body .pf-pv.pf-pv { color: #A7B1C2; }
      body .pf-pv.pf-pv:hover { background: #EEF4FE; color: var(--c-primary); }`],
    ['사진 아이콘 · 연한 하늘 네모', use('image', 15) + `
      body .pf-pv.pf-pv { border-radius: 7px; background: #EEF4FE; color: var(--c-primary-dark); }
      body .pf-pv.pf-pv:hover { background: var(--c-primary); color: #FFFFFF; }`],
    ['돋보기 아이콘 · 회색 → 올리면 하늘', use('search', 15) + `
      body .pf-pv.pf-pv { color: #8D98AD; }
      body .pf-pv.pf-pv:hover { background: #EEF4FE; color: var(--c-primary-dark); }`],
    ['새 창 열기 아이콘 (네모 + 화살표)', use('open', 14) + `
      body .pf-pv.pf-pv { color: #8D98AD; }
      body .pf-pv.pf-pv:hover { background: #EEF4FE; color: var(--c-primary-dark); }`],
    ['확대 아이콘 (⤢) · 연한 하늘 동그라미', use('expand', 13) + `
      body .pf-pv.pf-pv { border-radius: 50%; background: #EEF4FE; color: var(--c-primary-dark); }
      body .pf-pv.pf-pv:hover { background: var(--c-primary); color: #FFFFFF; }`],
    ['프레임 모양 아이콘 (칸 나뉜 네모)', use('frame', 15) + `
      body .pf-pv.pf-pv { color: #8D98AD; }
      body .pf-pv.pf-pv:hover { background: #EEF4FE; color: var(--c-primary-dark); }`],
  ];
  const st = document.createElement('style');
  document.head.append(st);
  const bar = document.createElement('div');
  bar.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:9999;display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:12px;background:#1B2540;color:#fff;font:600 13px/1.3 sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.25)';
  bar.innerHTML = '<button data-d="-1" style="padding:4px 10px;border-radius:8px;background:#33405F;color:#fff">‹ 이전</button><span></span><button data-d="1" style="padding:4px 10px;border-radius:8px;background:#33405F;color:#fff">다음 ›</button>';
  document.body.append(bar);
  let i = Math.min(+localStorage.getItem(KEY) || 0, P.length - 1);
  const show = () => { st.textContent = P[i][1]; bar.querySelector('span').textContent = `아이콘 ${i + 1}번 ${P[i][0]} (${i + 1}/${P.length})`; localStorage.setItem(KEY, i); };
  const go = (d) => { i = (i + d + P.length) % P.length; show(); };
  bar.addEventListener('click', (e) => { const b = e.target.closest('[data-d]'); if (b) go(+b.dataset.d); });
  addEventListener('keydown', (e) => { if (e.target.closest('input')) return; if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); } if (e.key === 'ArrowRight') { e.preventDefault(); go(1); } });
  show();
})();
