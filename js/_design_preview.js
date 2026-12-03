// [임시] 알림 · 확인 모달 디자인 시안 — 고르면 이 파일과 common.js 의 불러오기 줄을 지움
(() => {
  const KEY = 'pf-alert-preview';
  const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  // 본문을 첫 줄(무엇을 하는지) + 나머지 줄(덧붙임)로 나눔. "중지하는 동안 …" 같은 안내 줄은 am-info
  const fmt = () => {
    const box = document.getElementById('alertModal');
    if (!box) return;
    const m = box.querySelector('#alertMsg');
    if (m.dataset.done === '1') return;
    const lines = m.textContent.split('\n').map((l) => l.trim()).filter(Boolean);
    m.innerHTML = `<p class="am-lead">${esc(lines[0] || '')}</p>${lines.length > 1 ? `<ul class="am-notes">${lines.slice(1).map((l) => `<li class="${/중지하는 동안|등록되지 않습니다|되돌릴 수 없/.test(l) ? 'am-info' : ''}">${esc(l)}</li>`).join('')}</ul>` : ''}`;
    m.dataset.done = '1';
    const ok = box.querySelector('[data-alert-ok]');
    box.querySelector('.alert-box').classList.toggle('am-danger', ok.classList.contains('btn-danger-fill'));
    if (!box.querySelector('.am-ic')) box.querySelector('.alert-title').insertAdjacentHTML('beforebegin', '<span class="am-ic" aria-hidden="true"></span>');
  };
  const watch = () => {
    const box = document.getElementById('alertModal');
    if (!box || box.dataset.watch) return;
    box.dataset.watch = '1';
    new MutationObserver(() => { const m = box.querySelector('#alertMsg'); if (m.dataset.done === '1' && !m.querySelector('.am-lead')) m.dataset.done = ''; fmt(); }).observe(box, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden'] });
    fmt();
  };
  new MutationObserver(watch).observe(document.body, { childList: true });

  const A = '#alertModal .alert-box';
  const ICON_PAUSE = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect x="7" y="6" width="3.5" height="12" rx="1" fill="#000"/><rect x="13.5" y="6" width="3.5" height="12" rx="1" fill="#000"/></svg>')}")`;
  const ICON_INFO = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2.4" stroke-linecap="round"><path d="M12 11v6"/><circle cx="12" cy="7.5" r=".6" fill="#000"/></svg>')}")`;
  const base = `
    ${A} .am-ic { display: none; }
    ${A} .alert-msg { white-space: normal; }
    ${A} .am-lead { margin: 0; }
    ${A} .am-notes { margin: 0; padding: 0; list-style: none; }`;
  const ic = (size, r) => `
    ${A} .am-ic { display: grid; place-items: center; flex: none; width: ${size}px; height: ${size}px; border-radius: ${r}; background: #E8F1FE; }
    ${A} .am-ic::before { content: ''; width: ${size * 0.5}px; height: ${size * 0.5}px; background: var(--c-primary); -webkit-mask: ${ICON_INFO} center / contain no-repeat; mask: ${ICON_INFO} center / contain no-repeat; }
    ${A}.am-danger .am-ic { background: #FDEDEE; }
    ${A}.am-danger .am-ic::before { background: #E5484D; -webkit-mask-image: ${ICON_PAUSE}; mask-image: ${ICON_PAUSE}; }`;
  const roomy = `
    ${A} { width: 440px; gap: 12px; padding: 28px; border-radius: 16px; }
    ${A} .alert-title { font-size: 18px; color: var(--c-text); }
    ${A} .am-lead { font-size: 15px; font-weight: 600; line-height: 1.55; color: var(--c-text); }
    ${A} .alert-actions { margin-top: 14px; }
    ${A} .alert-actions .btn { min-height: 44px; padding: 0 20px; border-radius: 10px; font-size: 14px; }`;
  const notesDots = `
    ${A} .am-notes { display: flex; flex-direction: column; gap: 6px; margin-top: 10px; }
    ${A} .am-notes li { position: relative; padding-left: 14px; font-size: 13px; line-height: 1.5; color: var(--c-text-2); }
    ${A} .am-notes li::before { content: ''; position: absolute; left: 3px; top: 8px; width: 4px; height: 4px; border-radius: 50%; background: var(--c-text-4); }`;
  const infoBox = `
    ${A} .am-notes li.am-info { margin-top: 4px; padding: 10px 12px 10px 34px; border-radius: 10px; background: #F1F6FE; color: var(--c-primary-darker, #1C3A6B); font-weight: 600; }
    ${A} .am-notes li.am-info::before { content: 'i'; display: grid; place-items: center; left: 11px; top: 11px; width: 16px; height: 16px; border-radius: 50%; background: var(--c-primary); color: #FFFFFF; font: 800 11px/1 sans-serif; }`;
  const svgUrl = (d) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`)}")`;
  const WARN = svgUrl('<path d="M10.3 4.3 2.7 17.6A2 2 0 0 0 4.4 20.6h15.2a2 2 0 0 0 1.7-3L13.7 4.3a2 2 0 0 0-3.4 0z"/><path d="M12 9.5v4.2"/><path d="M12 17.1h.01" stroke-width="2.8"/>');
  const BANG = svgUrl('<path d="M12 6.5v7"/><path d="M12 17.5h.01" stroke-width="3.2"/>');
  const INFO = svgUrl('<path d="M12 11v6"/><path d="M12 7.3h.01" stroke-width="3"/>');
  const mask = (u, s = 'contain') => `-webkit-mask: ${u} center / ${s} no-repeat; mask: ${u} center / ${s} no-repeat;`;
  // 아이콘 칸: 위험(중지 · 삭제) = 경고, 그 밖 = 하늘 안내
  //   shape: 'circle' | 'square' / fill: 'soft' (연한 바탕 + 색 아이콘) | 'solid' (색 바탕 + 흰 아이콘) / warnColor
  const icon = ({ size = 40, shape = 'circle', fill = 'soft', glyph = 'tri', warn = '#E5484D' } = {}) => {
    const r = shape === 'circle' ? '50%' : '12px';
    const g = glyph === 'tri' ? WARN : BANG;
    const soft = fill === 'soft';
    return `
    ${A} .am-ic { display: grid; place-items: center; flex: none; width: ${size}px; height: ${size}px; border-radius: ${r}; background: ${soft ? '#E8F1FE' : 'var(--c-primary)'}; }
    ${A} .am-ic::before { content: ''; width: ${Math.round(size * 0.55)}px; height: ${Math.round(size * 0.55)}px; background: ${soft ? 'var(--c-primary)' : '#FFFFFF'}; ${mask(INFO)} }
    ${A}.am-danger .am-ic { background: ${soft ? `color-mix(in srgb, ${warn} 13%, #FFFFFF)` : warn}; }
    ${A}.am-danger .am-ic::before { background: ${soft ? warn : '#FFFFFF'}; -webkit-mask-image: ${g}; mask-image: ${g}; }`;
  };
  const side = `
    ${A} { display: grid; grid-template-columns: auto 1fr; column-gap: 14px; row-gap: 6px; }
    ${A} .am-ic { grid-row: 1 / span 2; }
    ${A} .alert-title { align-self: center; }
    ${A} .alert-msg { grid-column: 2; }
    ${A} .alert-actions { grid-column: 1 / -1; }`;
  const center = `
    ${A} { align-items: center; text-align: center; padding-top: 32px; }
    ${A} .am-notes { align-items: center; }
    ${A} .am-notes li { padding-left: 0; }
    ${A} .am-notes li:not(.am-info)::before { display: none; }
    ${A} .am-notes li.am-info { text-align: left; }
    ${A} .alert-actions { width: 100%; }
    ${A} .alert-actions .btn { flex: 1; }`;
  // 위험 창의 덧붙임 안내 상자: 연한 주황 + ⚠
  const warnBox = `
    ${A}.am-danger .am-notes li.am-info { background: #FFF6E5; color: #8A5A00; }
    ${A}.am-danger .am-notes li.am-info::before { content: ''; background: #E89A0C; border-radius: 0; ${mask(WARN)} }`;
  const P = [
    ['지금 그대로', base + `
      ${A} .am-notes li { display: block; }`],
    ['왼쪽 경고 아이콘 · 연한 빨강 동그라미 + 빨강 ⚠', base + roomy + notesDots + infoBox + icon({}) + side],
    ['왼쪽 경고 아이콘 · 빨강 동그라미 꽉 채움 + 흰 !', base + roomy + notesDots + infoBox + icon({ fill: 'solid', glyph: 'bang' }) + side],
    ['왼쪽 경고 아이콘 · 연한 빨강 둥근 네모 + ⚠', base + roomy + notesDots + infoBox + icon({ shape: 'square' }) + side],
    ['왼쪽 경고 아이콘 · 주황 ⚠ (덜 무섭게) + 안내 상자도 주황', base + roomy + notesDots + infoBox + warnBox + icon({ warn: '#E89A0C' }) + side],
    ['가운데 큰 경고 아이콘 (두 겹 동그라미) · 버튼 반반', base + roomy + notesDots + infoBox + icon({ size: 56 }) + center + `
      ${A}.am-danger .am-ic { box-shadow: 0 0 0 8px color-mix(in srgb, #E5484D 6%, #FFFFFF); margin-bottom: 6px; }
      ${A}:not(.am-danger) .am-ic { box-shadow: 0 0 0 8px #F5F9FF; margin-bottom: 6px; }`],
    ['가운데 큰 경고 아이콘 · 주황 + 안내 상자 주황', base + roomy + notesDots + infoBox + warnBox + icon({ size: 56, warn: '#E89A0C' }) + center + `
      ${A} .am-ic { margin-bottom: 4px; }`],
    ['제목 앞 작은 ⚠ · 위험 창은 제목도 빨강', base + roomy + notesDots + infoBox + icon({ size: 26, fill: 'soft' }) + `
      ${A} { display: grid; grid-template-columns: auto 1fr; column-gap: 10px; row-gap: 10px; }
      ${A} .am-ic { background: none !important; width: 24px; height: 24px; }
      ${A} .am-ic::before { width: 22px; height: 22px; }
      ${A} .alert-title { align-self: center; }
      ${A}.am-danger .alert-title { color: #C9353A; }
      ${A} .alert-msg, ${A} .alert-actions { grid-column: 1 / -1; }`],
    ['머리 띠 안에 ! + 제목 (위험 = 연한 빨강 · 그 밖 = 연한 하늘)', base + notesDots + infoBox + icon({ size: 32, fill: 'solid', glyph: 'bang' }) + `
      ${A} { width: 440px; display: grid; grid-template-columns: auto 1fr; gap: 0; padding: 0; overflow: hidden; border-radius: 16px; background: linear-gradient(#EEF4FE, #EEF4FE) top / 100% 64px no-repeat, #FFFFFF; }
      ${A}.am-danger { background: linear-gradient(#FDEDEE, #FDEDEE) top / 100% 64px no-repeat, #FFFFFF; }
      ${A} .am-ic { margin: 16px 0 16px 22px; }
      ${A} .alert-title { align-self: center; padding: 0 22px 0 12px; font-size: 17px; color: var(--c-primary-dark); }
      ${A}.am-danger .alert-title { color: #C9353A; }
      ${A} .alert-msg { grid-column: 1 / -1; padding: 20px 24px 22px; }
      ${A} .am-lead { font-size: 15px; font-weight: 600; line-height: 1.55; color: var(--c-text); }
      ${A} .alert-actions { grid-column: 1 / -1; margin: 0; padding: 14px 20px; background: #F7F9FC; border-top: 1px solid var(--c-line-2); }
      ${A} .alert-actions .btn { min-height: 42px; padding: 0 18px; border-radius: 10px; }`],
    ['왼쪽 색 테두리 (위험 = 빨강) + 왼쪽 ⚠', base + roomy + notesDots + infoBox + icon({ size: 36 }) + side + `
      ${A} { box-shadow: inset 5px 0 0 var(--c-primary), 0 20px 60px rgba(20, 24, 31, .25); }
      ${A}.am-danger { box-shadow: inset 5px 0 0 #E5484D, 0 20px 60px rgba(20, 24, 31, .25); }`],
  ];
  const st = document.createElement('style');
  document.head.append(st);
  const bar = document.createElement('div');
  bar.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:9999;display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:12px;background:#1B2540;color:#fff;font:600 13px/1.3 sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.25)';
  bar.innerHTML = '<button data-d="-1" style="padding:4px 10px;border-radius:8px;background:#33405F;color:#fff">‹ 이전</button><span></span><button data-d="1" style="padding:4px 10px;border-radius:8px;background:#33405F;color:#fff">다음 ›</button><button data-demo="off" style="padding:4px 10px;border-radius:8px;background:#E5484D;color:#fff">중지 예시</button><button data-demo="on" style="padding:4px 10px;border-radius:8px;background:#4F93F2;color:#fff">송출 예시</button>';
  document.body.append(bar);
  let i = Math.min(+localStorage.getItem(KEY) || 0, P.length - 1);
  const show = () => { st.textContent = P[i][1]; bar.querySelector('span').textContent = `모달 ${i + 1}번 ${P[i][0]} (${i + 1}/${P.length})`; localStorage.setItem(KEY, i); };
  const go = (d) => { i = (i + d + P.length) % P.length; show(); };
  const demo = (k) => openAlert(k === 'off'
    ? { title: '프레임 전체 송출 중지', message: '블랙골드 커스텀 프레임 전체를 송출 중지합니다.\n사이즈 5개가 모두 송출 중지됩니다.\n중지하는 동안 adv_car01 광고는 일반 상품 고정 프레임으로 나갑니다.', cancel: '취소', ok: '송출 중지', danger: true }
    : { title: '프레임 전체 송출', message: '블랙골드 커스텀 프레임 전체를 송출합니다.\n사이즈 5개가 모두 송출됩니다.', cancel: '취소', ok: '송출' });
  bar.addEventListener('click', (e) => { const b = e.target.closest('[data-d]'); if (b) go(+b.dataset.d); const d = e.target.closest('[data-demo]'); if (d) demo(d.dataset.demo); });
  addEventListener('keydown', (e) => { if (e.target.closest('input')) return; if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1); });
  show();
})();
