// [임시] 등록 모달 제목의 매체명(구글 · 카카오) 강조 시안
(() => {
  const t = document.getElementById('regTitle');
  if (!t) return;
  t.innerHTML = t.textContent.replace(/(구글|카카오)/, (m) => `<span class="pm" data-m="${m === '구글' ? 'g' : 'k'}">${m}</span>`);
  const S = '#regTitle .pm';
  const P = [
    ['지금 그대로', ''],
    ['노랑 형광펜 (아래 절반)', `${S} { background: linear-gradient(transparent 55%, #FFE58A 55%); padding: 0 2px; }`],
    ['하늘 형광펜 (아래 절반)', `${S} { background: linear-gradient(transparent 52%, #CFE2FD 52%); padding: 0 2px; }`],
    ['매체별 형광펜 · 구글 하늘 / 카카오 노랑', `${S} { padding: 0 2px; } ${S}[data-m="g"] { background: linear-gradient(transparent 52%, #CFE2FD 52%); } ${S}[data-m="k"] { background: linear-gradient(transparent 52%, #FFEB80 52%); }`],
    ['손으로 칠한 듯한 형광펜 (살짝 기울게)', `${S} { position: relative; z-index: 0; padding: 0 3px; } ${S}::before { content: ''; position: absolute; z-index: -1; left: -2px; right: -2px; bottom: 1px; height: 55%; background: #FFE58A; border-radius: 6px 3px 7px 4px; transform: rotate(-2deg); }`],
    ['글자색만 파랑 + 굵게', `${S} { color: var(--c-primary); font-weight: 800; }`],
    ['연한 하늘 배지', `${S} { display: inline-block; padding: 1px 9px; margin: 0 1px; border-radius: 999px; background: #EEF4FE; color: var(--c-primary-dark); font-weight: 800; }`],
    ['매체별 배지 · 구글 하늘 / 카카오 노랑', `${S} { display: inline-block; padding: 1px 9px; margin: 0 1px; border-radius: 999px; font-weight: 800; } ${S}[data-m="g"] { background: #E3EEFE; color: #2463C9; } ${S}[data-m="k"] { background: #FFF2B3; color: #6B5300; }`],
    ['두꺼운 파랑 밑줄', `${S} { color: var(--c-primary-dark); text-decoration: underline; text-decoration-color: var(--c-primary); text-decoration-thickness: 3px; text-underline-offset: 5px; }`],
    ['점선 테두리 상자', `${S} { padding: 0 6px; border: 1.5px dashed var(--c-primary); border-radius: 6px; color: var(--c-primary-dark); }`],
  ];
  const st = document.createElement('style');
  document.head.append(st);
  const bar = document.createElement('div');
  bar.style.cssText = 'position:fixed;z-index:99999;right:16px;bottom:16px;width:300px;padding:12px;border-radius:12px;background:#fff;box-shadow:0 10px 40px rgba(0,0,0,.25);font:13px/1.4 sans-serif';
  bar.innerHTML = '<b style="display:block;margin-bottom:8px">매체명 강조 시안</b>' + P.map(([n], i) => `<button type="button" data-i="${i}" style="display:block;width:100%;text-align:left;margin:2px 0;padding:6px 8px;border:1px solid #DDE3EC;border-radius:8px;background:#fff;cursor:pointer">${i + 1}. ${n}</button>`).join('');
  document.body.append(bar);
  const set = (i) => {
    st.textContent = P[i][1];
    bar.querySelectorAll('button').forEach((b) => (b.style.background = +b.dataset.i === i ? '#EEF4FE' : '#fff'));
  };
  bar.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) set(+b.dataset.i); });
  set(1);
  document.querySelector('[data-open="registerModal"]')?.click();
})();
