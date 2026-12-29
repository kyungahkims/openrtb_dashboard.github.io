/* =========================================================
   미리보기 · 소스보기 모달 (목록 · 등록 · 수정 · 성과 리포트) · 퍼블리싱용
   - 실제 배너 파일은 두지 않음: 미리보기는 빈 상자, 소스보기는 예시 소스. 직접 올린 파일 · 고친 소스는 그대로 보임
   - 배너 읽는 부분 말고는 개발 폴더의 frame_preview.js 와 같음
   - common.js 다음에 불러옵니다
   ========================================================= */
const SAMPLE = `<div class="frame" data-size="300x250">
  <div class="img">
    <img src="{{product[0].image}}" alt="">
  </div>
  <div class="info">
    <span class="label">EDITOR'S PICK</span>
    <p class="name">{{product[0].name}}</p>
    <p class="price">{{product[0].price}}</p>
  </div>
</div>`;

/* ---------- 배너 소스 읽기: 고친 소스 → 새로 올린 파일 → 지금 파일. 없거나 zip 이면 null ---------- */
const drafts = new Map();   // 줄 → 고친 소스
document.addEventListener('filechange', (ev) => {   // 파일을 바꾸거나 취소하면 고친 소스는 버림
  if (ev.target.matches('.file_cell')) drafts.delete(ev.target.closest('tr'));
});
const loadSource = async (row, name = row && $('[data-source]', row)?.dataset.file) => {
  if (drafts.has(row)) return drafts.get(row);
  const file = row && $('input[type=file]', row)?.files[0];
  if (file) return /\.html?$/i.test(file.name) ? file.text() : null;
  return name ? SAMPLE : null;
};

/* ---------- 배너 그리기 ---------- */
const bannerFrame = (source, size) => {
  const [w, h] = size.split('x');
  const real = source && source !== SAMPLE;
  const frame = document.createElement(real ? 'iframe' : 'div');
  frame.className = 'pv_frame';
  frame.style.width = `${w}px`;
  frame.style.height = `${h}px`;
  if (real) {
    frame.title = `${size} 배너`;
    frame.setAttribute('sandbox', 'allow-scripts');   // 배너 안 코드가 어드민 화면을 건드리거나 새 창을 열지 못하게
    frame.setAttribute('scrolling', 'no');   // 실제 광고 자리처럼 넘치는 부분은 잘림
    frame.srcdoc = source.replace(/\{\{\w+\}\}/g, '');
  } else if (!source) {
    frame.classList.add('pv_frame__empty');
    frame.textContent = '배너 파일 없음';
  }
  return frame;
};

/* ---------- 미리보기 모달 ----------
   data-preview="300x250" (하나) / data-preview-sizes="300x250,728x90,…" (칩으로 고르기) */
{
  const pv = $('#previewModal');
  const chips = $('[data-pv-chips]', pv);
  const stage = $('[data-pv-stage]', pv);
  const title = $('[data-pv-title]', pv);
  let opened = null;   // 누른 미리보기 버튼
  let turn = 0;        // 칩을 빨리 바꿔 누르면 마지막 것만 그림
  // 사이즈의 배너: 상품 고정은 그 사이즈 줄의 파일, 상품 오토 · 비상품은 누른 줄의 파일 하나
  // 성과 리포트는 사이즈 줄이 없어 프레임 정보(files)에서 파일을 찾음
  const sourceOf = (size) => {
    const { previewFrame } = opened.dataset;
    if (previewFrame) {
      const { files } = PAGE_DATA.frames.find((f) => f.id === previewFrame);
      return loadSource(null, typeof files === 'string' ? files : files?.[size]);
    }
    const tr = opened.closest('tr');
    const id = tr?.dataset.frame ?? tr?.dataset.id;
    const btn = (id ? $(`tr[data-frame="${id}"] [data-preview="${size}"]`) : $(`[data-preview="${size}"]`, tr?.closest('tbody') ?? document)) ?? opened;
    return loadSource(btn.closest('tr'), btn.dataset.file);
  };
  const frameBox = async (size) => {
    const item = document.createElement('div');
    item.className = 'pv_item';
    item.innerHTML = `<span>${size}</span>`;
    item.prepend(bannerFrame(await sourceOf(size), size));
    return item;
  };
  /* 사이즈 모양 나누기: 모바일(가로 320) · 정방형(가로세로 비 1.2 이하) · 세로형 · 가로형 */
  const SHAPES = [['square'], ['tall'], ['wide'], ['mobile']];   // 정방형 · 세로형 · 가로형 · 모바일형
  const shapeOf = (size) => {
    const [w, h] = size.split('x').map(Number);
    if (w === 320) return 'mobile';
    if (Math.max(w, h) / Math.min(w, h) <= 1.2) return 'square';
    return h > w ? 'tall' : 'wide';
  };
  const byShape = (sizes) => SHAPES.flatMap(([k]) => sizes.filter((s) => shapeOf(s) === k));
  const show = async (sizes, size) => {
    title.textContent = `프레임 미리보기 · ${size === 'all' ? '전체 사이즈' : size}`;
    for (const c of $$('.chip', chips)) c.setAttribute('aria-pressed', String(c.dataset.size === size));
    // 전체 보기: 정방형 → 세로형 → 가로형 → 모바일형 순서로 나열만 (묶음 제목 없음 · sizes 는 이미 그 순서)
    const now = ++turn;
    const boxes = await Promise.all((size === 'all' ? sizes : [size]).map(frameBox));
    if (now === turn) stage.replaceChildren(...boxes);
  };
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-preview], [data-preview-sizes]');
    if (!b) return;
    opened = b;
    // 사이즈 줄에서 눌러도 그 프레임의 사이즈 칩을 모두 보여 줌
    //   목록: 같은 프레임 줄의 data-preview-sizes / 등록 · 수정: 같은 표의 사이즈 버튼들
    let all = b.dataset.previewSizes;
    if (!all && b.dataset.preview) {
      const tr = b.closest('tr');
      const frameBtn = tr?.dataset.frame && $(`tr[data-frame-row][data-id="${tr.dataset.frame}"] [data-preview-sizes]`);
      all = frameBtn?.dataset.previewSizes
        ?? [...new Set($$('[data-preview]', b.closest('tbody') ?? document).map((x) => x.dataset.preview))].join(',');
    }
    const sizes = byShape((all || b.dataset.preview).split(','));
    // 프레임 줄 → 전체 보기로 열기 / 사이즈 줄 → 그 사이즈 칩이 선택된 채로
    const size = b.dataset.preview ?? (sizes.length > 1 ? 'all' : sizes[0]);
    // 상품 오토 · 비상품 (data-preview-custom): 원하는 사이즈를 넣어서 볼 수 있음
    //   넣은 사이즈는 화면에만 보여 주고 칩으로는 추가하지 않음
    const custom = 'previewCustom' in b.dataset;
    const render = (sel) => {
      chips.innerHTML = (sizes.length > 1 ? '<button type="button" class="chip" data-size="all">전체 보기</button>' : '')
        + sizes.map((s) => `<button type="button" class="chip" data-size="${s}">${s}</button>`).join('')
        + (custom ? `<form class="pv_custom" data-pv-custom novalidate>
            <input type="text" class="pv_custom_input" placeholder="예: 300x300" aria-label="보고 싶은 사이즈 (가로x세로)" autocomplete="off">
            <button type="submit" class="btn btn_gray btn_xs">사이즈 보기</button>
            <span class="pv_custom_msg" data-pv-msg role="status"></span>
          </form>` : '');
      chips.hidden = sizes.length < 2 && !custom;
      for (const c of $$('.chip', chips)) c.addEventListener('click', () => show(sizes, c.dataset.size));
      const form = $('[data-pv-custom]', chips);
      form?.addEventListener('submit', (e) => {
        e.preventDefault();
        const input = $('input', form);
        const m = input.value.replace(/\s+/g, '').toLowerCase().replace(/[×*]/g, 'x').match(/^(\d{2,4})x(\d{2,4})$/);
        if (!m) {
          $('[data-pv-msg]', form).textContent = '가로x세로 숫자로 넣어 주세요. (예: 300x300)';
          input.focus();
          return;
        }
        $('[data-pv-msg]', form).textContent = '';
        show(sizes, `${Number(m[1])}x${Number(m[2])}`);   // 목록에 없으면 칩은 아무것도 선택 안 된 채로
      });
      show(sizes, sel);
    };
    render(size);
    stage.replaceChildren();
    pv.hidden = false;
    $('.modal_close', pv).focus();
  });
  // 닫으면 배너도 멈춤
  pv.canClose = () => { turn += 1; stage.replaceChildren(); return true; };
}

/* ---------- 소스보기 모달 (클릭한 사이즈만 · 소스 / 라이브 탭) ---------- */
{
  const sm = $('#sourceModal');
  if (sm) {
    const code = $('textarea', sm);
    const live = $('[data-src-live]', sm);
    let row = null;      // 연 사이즈 줄
    let size = '';
    let before = '';     // 열었을 때 소스
    const isDirty = () => code.value !== before;

    document.addEventListener('click', async (ev) => {
      const b = ev.target.closest('[data-source]');
      if (!b) return;
      row = b.closest('tr');
      size = b.dataset.source;
      const source = await loadSource(row);
      code.value = source ?? '';
      before = code.value;   // 줄바꿈은 입력 칸이 바꾼 값 기준으로 비교
      code.readOnly = source === null;
      code.placeholder = /\.zip$/i.test(b.dataset.file) ? 'zip 파일은 저장한 뒤에 볼 수 있습니다.' : '배너 파일이 없습니다.';
      $('[data-src-title]', sm).textContent = `프레임 소스보기 · ${b.dataset.sourceName ?? size}`;
      $('[data-src-file]', sm).textContent = b.dataset.file;
      $('[data-tab="src"]', sm).click();
      sm.hidden = false;
      code.focus();
      code.setSelectionRange(0, 0);
      code.scrollTop = 0;
    });
    // 라이브: 지금 적힌 소스 그대로 (적용 전에도 보임)
    $('[data-tab="live"]', sm).addEventListener('click', () => {
      const stage = document.createElement('div');
      stage.className = 'pv_stage';
      stage.append(bannerFrame(code.value, size));
      live.replaceChildren(stage);
    });
    $('[data-tab="src"]', sm).addEventListener('click', () => live.replaceChildren());

    sm.canClose = async () => {
      if (isDirty() && !await openAlert({ title: '소스 수정', message: '적용하지 않은 수정 내용이 있습니다. 닫으시겠습니까?', cancel: '취소', ok: '닫기' })) return false;
      live.replaceChildren();
      return true;
    };
    $('[data-src-apply]', sm).addEventListener('click', async () => {
      if (isDirty()) {   // 적용은 화면에만, 저장은 수정 완료에서
        if (!await openAlert({ title: '소스 수정', message: '수정한 소스를 적용하고 닫으시겠습니까?', cancel: '취소', ok: '적용 후 닫기' })) return;
        drafts.set(row, code.value);
        row.classList.add('is_changed');
        const check = $('[data-check]', row);   // 앞선 점검(새 파일 · 파일 사이즈 다름)은 남기고 '소스 고침'을 덧붙임
        const keep = ['파일 사이즈 다름', '새 파일'].filter((t) => check.textContent.includes(t));
        check.textContent = [...keep, '소스 고침'].join(', ');
        check.className = `check_text${keep.includes('파일 사이즈 다름') ? ' check_text__warn' : ''}`;
        $('.file_name', row).classList.add('is_new');
        $('.file_meta', row).textContent = '소스 수정';
        row.closest('form').dispatchEvent(new Event('filechange'));
      }
      live.replaceChildren();
      sm.hidden = true;
    });
  }
}
