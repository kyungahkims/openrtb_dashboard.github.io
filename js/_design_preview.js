// [임시] 일별 추이 프레임 칩 디자인 시안 — 고르면 이 파일과 common.js 의 불러오기 줄을 지움
(() => {
  const KEY = 'pf-chip-preview';
  const C = '.pf-trend-chip';
  const P = [
    ['지금 그대로', ''],
    ['꽉 찬 색 알약 (켜면 선 색으로 채움 · 흰 글씨)', `
      ${C}.is-on { background: var(--c); border-color: var(--c); }
      ${C}.is-on button { color: #FFFFFF; }
      ${C}.is-on button i { background: #FFFFFF; }
      ${C}.is-on .pf-pv { color: #FFFFFF; }
      ${C}.is-on .pf-pv:hover { background: rgba(255,255,255,.2); }`],
    ['연한 색 알약 · 테두리 없음 · 색 글씨', `
      ${C} { border-color: transparent; background: #EDF1F6; }
      ${C}.is-on { border-color: transparent; background: color-mix(in srgb, var(--c) 15%, #FFFFFF); }
      ${C}.is-on button { color: color-mix(in srgb, var(--c) 70%, #1B2540); font-weight: 700; }`],
    ['네모 칩 + 왼쪽 색 막대', `
      ${C} { border-radius: 8px; }
      ${C}.is-on { background: #FFFFFF; border-color: var(--c-line-3); box-shadow: inset 3px 0 0 var(--c); }
      ${C}.is-on button i { display: none; }
      ${C} .pf-pv { border-radius: 6px; }`],
    ['체크 동그라미 (켜면 색 동그라미 안에 ✓)', `
      ${C} button i { position: relative; width: 14px; height: 14px; }
      ${C}.is-on { background: #FFFFFF; border-color: var(--c); }
      ${C}.is-on button i::after { content: ''; position: absolute; left: 4.5px; top: 2.5px; width: 3px; height: 6px; border: solid #FFFFFF; border-width: 0 1.6px 1.6px 0; transform: rotate(45deg); }`],
    ['그래프 선 범례 모양 (점 대신 짧은 선) · 흰 카드', `
      ${C} { border-color: transparent; background: transparent; }
      ${C} button i { width: 16px; height: 3px; border-radius: 2px; box-shadow: none; background: #CDD3DC; }
      ${C}.is-on { border-color: transparent; background: #FFFFFF; box-shadow: 0 1px 3px rgba(20,32,58,.12); }
      ${C}:not(.is-on) button { color: var(--c-text-4); }`],
    ['밑줄 (켜면 선 색 밑줄 · 꺼지면 흐리게)', `
      ${C} { border: 0; border-radius: 0; background: transparent; }
      ${C}.is-on { background: transparent; box-shadow: inset 0 -2px 0 var(--c); }
      ${C}:not(.is-on) button { color: var(--c-text-4); }
      ${C}:not(.is-on) button i { opacity: .6; }`],
    ['꺼짐 = 점선 · 켜짐 = 흰 배경 + 굵은 색 테두리', `
      ${C} { border-style: dashed; background: transparent; }
      ${C}:not(.is-on) button { color: var(--c-text-4); }
      ${C}.is-on { border: 1.5px solid var(--c); background: #FFFFFF; box-shadow: 0 2px 6px color-mix(in srgb, var(--c) 22%, transparent); }`],
    ['흰 알약 + 왼쪽 색 동그라미 크게 (켜짐만 색)', `
      ${C} { background: #FFFFFF; }
      ${C} button { padding-left: 4px; }
      ${C} button i { width: 22px; height: 22px; box-shadow: inset 0 0 0 1.5px #D5DAE2; }
      ${C}.is-on { background: #FFFFFF; border-color: var(--c-line-3); }
      ${C}.is-on button i { box-shadow: inset 0 0 0 5px color-mix(in srgb, var(--c) 30%, #FFFFFF); }`],
  ];
  const st = document.createElement('style');
  document.head.append(st);
  const bar = document.createElement('div');
  bar.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:9999;display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:12px;background:#1B2540;color:#fff;font:600 13px/1.3 sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.25)';
  bar.innerHTML = '<button data-d="-1" style="padding:4px 10px;border-radius:8px;background:#33405F;color:#fff">‹ 이전</button><span></span><button data-d="1" style="padding:4px 10px;border-radius:8px;background:#33405F;color:#fff">다음 ›</button>';
  document.body.append(bar);
  let i = Math.min(+localStorage.getItem(KEY) || 0, P.length - 1);
  const show = () => { st.textContent = P[i][1]; bar.querySelector('span').textContent = `칩 ${i + 1}번 ${P[i][0]} (${i + 1}/${P.length})`; localStorage.setItem(KEY, i); };
  const go = (d) => { i = (i + d + P.length) % P.length; show(); };
  bar.addEventListener('click', (e) => { const b = e.target.closest('[data-d]'); if (b) go(+b.dataset.d); });
  addEventListener('keydown', (e) => { if (e.target.closest('input')) return; if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1); });
  show();
})();
