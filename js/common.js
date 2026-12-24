/* =========================================================
   프레임 어드민 · 공통 동작
   - 알림 모달 · 상품 수 · 파일 칸 · 끌어 놓기 · 탭 · 미리보기 / 소스보기 모달
   - 페이지 JS 보다 먼저 불러옵니다
   - [개발] : 서버 연결 위치
   ========================================================= */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const norm = (s) => String(s ?? '').toLowerCase().replace(/\.html$/g, '').replace(/[^a-z0-9가-힣]/g, '');
// 광고주 목록 (광고주 맞춤 프레임 고르기 · 광고주별 제외 배너) · [개발] 광고주 검색 API 로 바꾸면 됨 (지금은 예시 값)
const ADVS = [
  ['adv_car01', '예시 자동차 A'], ['adv_car02', '예시 자동차 B'], ['adv_fashion02', '예시 패션몰'],
  ['adv_travel03', '예시 여행사'], ['adv_mall04', '예시 종합몰'], ['adv_beauty05', '예시 뷰티'],
  ['adv_shop06', '예시 생활용품'], ['adv_food07', '예시 식품'], ['adv_kids08', '예시 유아용품'],
  ['adv_home09', '예시 가구'], ['adv_sports10', '예시 스포츠'], ['adv_book11', '예시 서점'],
].map(([id, name]) => ({ id, name }));

/* ---------- 검색 결과 글자: 검색어와 같은 부분을 <mark> 로 (광고주 고르기 · 제외 목록 검색) ---------- */
const markText = (s, k) => {
  const esc = (t) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const i = k ? s.toLowerCase().indexOf(k.toLowerCase()) : -1;
  return i < 0 ? esc(s) : `${esc(s.slice(0, i))}<mark>${esc(s.slice(i, i + k.length))}</mark>${esc(s.slice(i + k.length))}`;
};

/* ---------- 알림 · 확인 모달 ----------
   await openAlert({ title, message })                                            → 확인만
   await openAlert({ title, message, cancel: '취소', ok: '삭제', danger: true }) → true / false
   message 는 줄(\n)로 나눔: 첫 줄 = 무엇을 하는지(진하게), 나머지 = 점 목록, "중지하는 동안 …" 같은 안내 줄은 하늘 상자
   danger 면 머리 띠 · 아이콘이 빨강(!), 아니면 하늘(i) */
const openAlert = ({ title = '알림', message = '', ok = '확인', cancel = null, danger = false } = {}) => new Promise((resolve) => {
  let box = $('#alertModal');
  if (!box) {
    document.body.insertAdjacentHTML('beforeend', `
      <div class="modal modal__alert" id="alertModal" role="alertdialog" aria-modal="true" aria-labelledby="alertTitle" aria-describedby="alertMsg" hidden>
        <div class="alert_box">
          <span class="alert_ic" aria-hidden="true"></span>
          <h2 class="alert_title" id="alertTitle"></h2>
          <div class="alert_msg" id="alertMsg"></div>
          <div class="alert_actions">
            <button type="button" class="btn btn_gray" data-alert-cancel></button>
            <button type="button" class="btn btn_primary" data-alert-ok></button>
          </div>
        </div>
      </div>`);
    box = $('#alertModal');
  }
  const okBtn = $('[data-alert-ok]', box);
  const cancelBtn = $('[data-alert-cancel]', box);
  const back = document.activeElement;
  $('#alertTitle', box).textContent = title;
  const lines = String(message).split('\n').map((l) => l.trim()).filter(Boolean);
  const escText = (t) => t.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const isInfo = (l) => /^중지하는 동안|등록되지 않습니다|되돌릴 수 없/.test(l);   // 덧붙임 안내 줄 → 하늘 상자
  $('#alertMsg', box).innerHTML = `<p class="alert_lead">${escText(lines[0] ?? '')}</p>${lines.length > 1 ? `<ul class="alert_notes">${lines.slice(1).map((l) => `<li${isInfo(l) ? ' class="is_info"' : ''}>${escText(l)}</li>`).join('')}</ul>` : ''}`;
  $('.alert_box', box).classList.toggle('is_danger', danger);
  okBtn.textContent = ok;
  okBtn.className = `btn ${danger ? 'btn_danger_fill' : 'btn_primary'}`;
  cancelBtn.textContent = cancel ?? '';
  cancelBtn.hidden = !cancel;
  const done = (result) => {
    box.hidden = true;
    okBtn.onclick = null;
    cancelBtn.onclick = null;
    box.onkeydown = null;
    back?.focus?.();
    resolve(result);
  };
  okBtn.onclick = () => done(true);
  cancelBtn.onclick = () => done(false);
  box.onkeydown = (ev) => {
    if (ev.key === 'Escape') { ev.stopPropagation(); done(false); }
  };
  box.hidden = false;
  okBtn.focus();
});

/* ---------- 상품 수 (고정 · 범위 · 이상) ---------- */
const syncProd = (box) => {
  const mode = $('select', box).value;
  box.classList.toggle('is_range', mode === 'range');
  $('.prod_unit', box).textContent = mode === 'min' ? '개 이상' : '개';
  const a = $('.prod_a', box);
  const b = $('.prod_b', box);
  // 범위는 최대(m)가 최소(n)보다 커야 함. 고쳐 주지 않고 빨갛게 표시 → 등록 · 수정 버튼에서 막음 (3~2, 3~3 은 안 됨)
  box.classList.toggle('is_bad', mode === 'range' && Number(b.value) <= Number(a.value));
};
const bindProd = (box) => {
  syncProd(box);
  for (const el of $$('select, input', box)) {
    el.addEventListener('change', () => syncProd(box));
    el.addEventListener('input', () => syncProd(box));
  }
};
// 범위가 잘못된 상품 수 칸 수 (숨긴 줄 · "한 번에 바꾸기" 칸은 빼고)
const badProdCount = (scope) => $$('.prod.is_bad', scope)
  .filter((box) => !box.closest('[data-bulk-prod]') && !box.closest('tr[hidden]') && box.offsetParent !== null).length;
const BAD_PROD_NOTE = '상품 수 범위를 확인해 주세요. 최대 개수가 최소보다 커야 합니다.';

/* 상품 수 한 번에 바꾸기: data-bulk-prod 줄의 값을 보이는 [data-prod-row] 에 복사 */
const bindBulkProd = (bar) => {
  const src = $('.prod', bar);
  $('[data-bulk-apply]', bar).addEventListener('click', () => {
    const targets = $$('tr[data-prod-row]').filter((tr) => !tr.hidden && tr.offsetParent !== null);
    for (const tr of targets) {
      const box = $('.prod', tr);
      $('select', box).value = $('select', src).value;
      $('.prod_a', box).value = $('.prod_a', src).value;
      $('.prod_b', box).value = $('.prod_b', src).value;
      syncProd(box);
      box.dispatchEvent(new Event('change', { bubbles: true }));
    }
  });
};

/* ---------- 파일 이름에서 사이즈 읽기 ----------
   300x250 · 300X250 · 300×250 · 300_250 · 300-250 · 300*250 모두 '300x250'
   숫자 쌍이 여러 개면(예: 2026_300_250) 표에 있는 사이즈를 먼저, 없으면 마지막 쌍 */
const sizeFromName = (fileName) => {
  const base = fileName.replace(/\.[^.]+$/, '');
  const nums = [...base.matchAll(/\d{2,4}/g)];
  const pairs = [];
  for (let i = 0; i < nums.length - 1; i += 1) {
    const gap = base.slice(nums[i].index + nums[i][0].length, nums[i + 1].index);
    if (/^\s*[xX×*_-]\s*$/.test(gap)) pairs.push(`${Number(nums[i][0])}x${Number(nums[i + 1][0])}`);
  }
  if (!pairs.length) return null;
  return pairs.find((p) => $(`tr[data-file-key="${p}"]`)) ?? pairs.at(-1);
};

/* ---------- 파일 칸 ----------
   - 등록: [＋ 파일 등록] → 파일 이름 + ×
   - 수정(data-current 있음): [파일 올리기] → 새 파일 이름 + × (×는 지금 파일로 되돌림) */
const setFile = (cell, file) => {
  const name = $('.file_name', cell);
  const meta = $('.file_meta', cell);
  const add = $('.file_add', cell);
  const up = $('.file_up', cell);
  const x = $('.icon_x', cell);
  const row = cell.closest('tr');
  const check = row?.querySelector('[data-check]');
  const isEdit = cell.hasAttribute('data-current');

  if (file) {
    name.textContent = file.name;
    name.hidden = false;
    name.classList.toggle('is_new', isEdit);
    if (meta) meta.textContent = isEdit ? '새 파일' : `${Math.max(1, Math.round(file.size / 1024))}KB`;
    if (add) add.hidden = true;
    if (up) up.hidden = true;
    if (x) x.hidden = false;
    row?.classList.remove('is_missing');
    row?.classList.toggle('is_changed', isEdit);
    const srcBtn = row?.querySelector('[data-source]');
    if (srcBtn) srcBtn.dataset.file = file.name;   // 소스보기는 올린 파일 이름으로
    if (check) {
      const fileSize = sizeFromName(file.name);
      const size = row.dataset.size;
      const bad = size && fileSize && fileSize !== size;
      check.textContent = bad ? '파일 사이즈 다름' : (isEdit ? '새 파일' : '');
      check.className = `check_text${bad ? ' check_text__warn' : ''}`;
    }
  } else {
    const input = $('input[type=file]', cell);
    if (input) input.value = '';
    if (isEdit) {
      name.textContent = cell.dataset.current;
      name.classList.remove('is_new');
      if (meta) meta.textContent = cell.dataset.currentMeta ?? '';
      if (up) up.hidden = false;
      row?.classList.remove('is_changed');
    } else {
      name.textContent = '';
      name.hidden = true;
      if (meta) meta.textContent = '';
      if (add) add.hidden = false;
      if (row?.hasAttribute('data-required')) row.classList.add('is_missing');
    }
    if (x) x.hidden = true;
    if (check) {   // 수정: 새 파일을 취소하면 다시 '그대로'
      check.textContent = isEdit ? '그대로' : '';
      check.className = `check_text${isEdit ? ' check_text__same' : ''}`;
    }
  }
  cell.dispatchEvent(new Event('filechange', { bubbles: true }));
};
const bindFileCell = (cell) => {
  for (const input of $$('input[type=file]', cell)) {
    input.addEventListener('change', () => {
      const file = input.files[0] ?? null;
      setFile(cell, file);
    });
  }
  $('.icon_x', cell)?.addEventListener('click', () => setFile(cell, null));
};

/* 끌어 놓기 / 여러 파일 한 번에
   - 상품 고정 (사이즈 칸): 파일 이름의 사이즈(300x250)로 칸을 찾음
   - 상품 오토 · 비상품 (사이즈 칸 없음): 파일 이름 상관없이 칸마다 1개, 위 칸부터 차례로 */
const putFile = (row, f) => {
  const cell = $('.file_cell', row);
  const input = $('input[type=file]', cell);
  try {
    const dt = new DataTransfer();
    dt.items.add(f);
    input.files = dt.files;
  } catch { /* files 를 바꿀 수 없는 브라우저 */ }
  setFile(cell, f);
};
/* ---------- 프레임 이름 중복 검사 (입력 중 바로) ----------
   같은 매체 · 같은 유형의 기존 이름은 입력 칸의 data-existing 에 "|" 로 (지금은 예시 값). 수정 화면은 자기 이름(defaultValue)은 빼고 봄.
   [개발] data-existing 대신 서버에 이름 중복 확인 API 를 부르면 됨 (입력이 멈춘 뒤 300ms 쯤) */
const nameDup = (input) => {
  if (!input) return false;
  const norm = (t) => t.trim().replace(/\s+/g, ' ').toLowerCase();
  const list = (input.dataset.existing || '').split('|').map(norm).filter(Boolean);
  const v = norm(input.value);
  const dup = !!v && v !== norm(input.defaultValue || '') && list.includes(v);
  let msg = input.parentElement.querySelector('[data-name-dup]');
  if (!msg) {
    msg = document.createElement('span');
    msg.className = 'field_err';
    msg.dataset.nameDup = '';
    msg.textContent = '이미 같은 유형에 있는 프레임 이름입니다.';
    input.insertAdjacentElement('afterend', msg);
  }
  msg.hidden = !dup;
  input.classList.toggle('is_invalid', dup);
  return dup;
};

/* ---------- 넣을 파일 고르기 (같은 사이즈 파일 · 칸보다 많은 파일) ----------
   groups: [[칸 이름, [File, ...]], ...] → Map(칸 이름 → 고른 File) / 취소하면 null
   text: { title, message } 를 주면 제목 · 안내 바꿈 */
const openPickFiles = (groups, text = {}) => new Promise((resolve) => {
  let box = $('#pickFileModal');
  if (!box) {
    document.body.insertAdjacentHTML('beforeend', `
      <div class="modal modal__alert" id="pickFileModal" role="dialog" aria-modal="true" aria-labelledby="pickFileTitle" hidden>
        <div class="alert_box pick_file_box">
          <span class="alert_ic" aria-hidden="true"></span>
          <h2 class="alert_title pick_file_title" id="pickFileTitle">같은 사이즈 파일이 있습니다</h2>
          <p class="alert_msg">사이즈별로 파일을 하나씩 골라 주세요.</p>
          <div class="pick_file_list" data-pick-list></div>
          <div class="alert_actions">
            <button type="button" class="btn btn_gray" data-pick-cancel>취소</button>
            <button type="button" class="btn btn_primary" data-pick-ok>선택 완료</button>
          </div>
        </div>
      </div>`);
    box = $('#pickFileModal');
  }
  $('#pickFileTitle', box).textContent = text.title ?? '같은 사이즈 파일이 있습니다';
  $('.alert_msg', box).textContent = text.message ?? '사이즈별로 파일을 하나씩 골라 주세요.';
  const list = $('[data-pick-list]', box);
  list.innerHTML = '';
  groups.forEach(([size, files], gi) => {
    const row = document.createElement('label');
    row.className = 'pick_file_row';
    const name = document.createElement('span');
    name.className = 'pick_file_size';
    name.textContent = size;
    const sel = document.createElement('select');
    sel.dataset.g = String(gi);
    sel.setAttribute('aria-label', `${size}에 넣을 파일`);
    files.forEach((f, i) => sel.add(new Option(f.name, String(i))));
    // 처음 선택: 칸이 여러 개고 같은 파일 목록이면 차례로(1번 칸 → 1번 파일 …), 아니면 첫 파일
    sel.value = String(groups.length > 1 && files === groups[0][1] ? Math.min(gi, files.length - 1) : 0);
    row.append(name, sel);
    list.append(row);
  });
  const back = document.activeElement;
  const done = (ok) => {
    box.hidden = true;
    box.onkeydown = null;
    back?.focus?.();
    if (!ok) return resolve(null);
    resolve(new Map(groups.map(([size, files], gi) => [size, files[Number($(`select[data-g="${gi}"]`, box).value)]])));
  };
  $('[data-pick-ok]', box).onclick = () => done(true);
  $('[data-pick-cancel]', box).onclick = () => done(false);
  box.onkeydown = (ev) => { if (ev.key === 'Escape') { ev.stopPropagation(); done(false); } };
  box.hidden = false;
  $('select', box)?.focus();
});
const routeFiles = async (files) => {
  if (!$('tr[data-file-key][data-size]')) {
    // 상품 오토 · 비상품: 칸마다 파일 1개. 칸보다 파일이 많으면 칸마다 넣을 파일을 고르게 함
    const rows = $$('tr[data-file-key]:not([hidden])');
    const list = [...files];
    if (list.length <= rows.length) {
      list.forEach((f, i) => putFile(rows[i], f));
      return;
    }
    const label = (tr, i) => {
      const t = tr.querySelector('td')?.textContent.trim() || `${i + 1}번째 칸`;
      return rows.filter((r) => r.querySelector('td')?.textContent.trim() === t).length > 1 ? `${t} ${i + 1}` : t;
    };
    const groups = rows.map((tr, i) => [label(tr, i), list]);
    const picked = await openPickFiles(groups, {
      title: '파일이 여러 개입니다',
      message: rows.length > 1 ? `칸마다 파일 1개만 넣을 수 있습니다.\n칸별로 파일을 하나씩 골라 주세요.` : '파일은 1개만 넣을 수 있습니다.\n넣을 파일을 하나 골라 주세요.',
    });
    if (!picked) return;
    groups.forEach(([name], i) => putFile(rows[i], picked.get(name)));
    return;
  }
  const missed = [];
  // 사이즈별로 묶기 (끌어 놓은 순서 그대로)
  const bySize = new Map();
  for (const f of files) {
    const size = sizeFromName(f.name);
    if (!size) { missed.push(f.name); continue; }   // 사이즈가 없는 이름은 사이즈 칸에 넣지 않음
    if (!bySize.has(size)) bySize.set(size, []);
    bySize.get(size).push(f);
  }
  // 같은 사이즈 파일이 2개 이상이면 넣을 파일을 고르게 함 (취소하면 그 사이즈들은 넣지 않음)
  const dups = [...bySize].filter(([, list]) => list.length > 1);
  const chosen = dups.length ? await openPickFiles(dups) : new Map();
  for (const [size, list] of bySize) {
    const f = list.length > 1 ? chosen?.get(size) : list[0];
    if (!f) continue;
    let row = $(`tr[data-file-key="${size}"]`);
    // 수정 화면: 체크 안 된 사이즈면 체크해서 보이게
    if (row?.hidden && row.dataset.pickRow) {
      const pick = $(`input[data-pick="${size}"]`);
      if (pick) { pick.checked = true; pick.dispatchEvent(new Event('change', { bubbles: true })); }
    }
    // 등록 화면: 목록에 없는 사이즈면 표 맨 위에 줄을 새로 추가
    if (!row && typeof window.addSizeRow === 'function') row = window.addSizeRow(size);
    if (!row || row.hidden) { missed.push(...list.map((x) => x.name)); continue; }
    putFile(row, f);
  }
  if (missed.length) {
    openAlert({ title: '넣지 못한 파일', message: `맞는 사이즈 칸이 없습니다.\n${missed.join('\n')}` });
  }
};
const bindDropzone = (zone) => {
  const input = $('input[type=file]', zone);
  input?.addEventListener('change', () => { routeFiles(input.files); input.value = ''; });
  zone.addEventListener('dragover', (ev) => { ev.preventDefault(); zone.classList.add('is_over'); });
  zone.addEventListener('dragleave', () => zone.classList.remove('is_over'));
  zone.addEventListener('drop', (ev) => {
    ev.preventDefault();
    zone.classList.remove('is_over');
    routeFiles(ev.dataTransfer.files);
  });
};

/* ---------- 탭 (data-tabs > [data-tab] ↔ [data-tab-panel]) ---------- */
const bindTabs = (group) => {
  const tabs = $$('[data-tab]', group);
  for (const t of tabs) {
    t.addEventListener('click', () => {
      for (const x of tabs) x.setAttribute('aria-selected', String(x === t));
      const scope = group.closest('[data-tab-scope]') ?? document;
      for (const p of $$('[data-tab-panel]', scope)) p.hidden = p.dataset.tabPanel !== t.dataset.tab;
    });
  }
};

/* ---------- 미리보기 모달 ----------
   data-preview="300x250" (하나) / data-preview-sizes="300x250,728x90,…" (칩으로 고르기) */
const initPreview = () => {
  const pv = $('#previewModal');
  if (!pv) return;
  const chips = $('[data-pv-chips]', pv);
  const stage = $('[data-pv-stage]', pv);
  const title = $('[data-pv-title]', pv);
  const frameBox = (size) => {
    const [w, h] = size.split('x');
    return `<div class="pv_item"><div class="pv_frame" style="width:${w}px;height:${h}px"></div><span>${size}</span></div>`;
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
  const show = (sizes, size) => {
    title.textContent = `프레임 미리보기 · ${size === 'all' ? '전체 사이즈' : size}`;
    for (const c of $$('.chip', chips)) c.setAttribute('aria-pressed', String(c.dataset.size === size));
    // 전체 보기: 정방형 → 세로형 → 가로형 → 모바일형 순서로 나열만 (묶음 제목 없음 · sizes 는 이미 그 순서)
    stage.innerHTML = (size === 'all' ? sizes : [size]).map(frameBox).join('');
  };
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-preview], [data-preview-sizes]');
    if (!b) return;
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
    pv.hidden = false;
    $('.modal_close', pv).focus();
  });
};

/* ---------- 소스보기 모달 (클릭한 사이즈만 · 소스 / 라이브 탭) ---------- */
const source = { row: null, dirty: false };
const initSource = () => {
  const sm = $('#sourceModal');
  if (!sm) return;
  const code = $('textarea', sm);
  const live = $('[data-src-live]', sm);
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-source]');
    if (!b) return;
    source.row = b.closest('tr');
    source.dirty = false;
    const size = b.dataset.source;
    const [w, h] = /^\d+x\d+$/.test(size) ? size.split('x') : ['300', '250'];
    $('[data-src-title]', sm).textContent = `프레임 소스보기 · ${size}`;
    $('[data-src-file]', sm).textContent = b.dataset.file ?? '';
    live.innerHTML = `<div class="pv_stage"><div class="pv_frame" style="width:${w}px;height:${h}px"></div></div>`;
    sm.hidden = false;
    code.focus();
  });
  code.addEventListener('input', () => { source.dirty = true; });
  $('[data-src-apply]', sm).addEventListener('click', async () => {
    const row = source.row;
    if (source.dirty) {   // 고친 게 있으면 한 번 묻기 (적용은 화면에만, 저장은 수정 완료에서)
      const ok = await openAlert({ title: '소스 수정', message: '수정한 소스를 적용하고 닫으시겠습니까?', cancel: '취소', ok: '적용 후 닫기' });
      if (!ok) return;
    }
    if (source.dirty && row) {
      row.classList.add('is_changed');
      const chk = row.querySelector('[data-check]');
      if (chk) {   // 앞선 점검(새 파일 · 파일 사이즈 다름)은 남기고 '소스 고침'을 덧붙임
        const keep = ['파일 사이즈 다름', '새 파일'].filter((t) => chk.textContent.includes(t));
        chk.textContent = [...keep, '소스 고침'].join(', ');
        const warn = keep.includes('파일 사이즈 다름');
        chk.className = `check_text${warn ? ' check_text__warn' : ''}`;
      }
      row.querySelector('.file_name')?.classList.add('is_new');
      const mt = row.querySelector('.file_meta');
      if (mt) mt.textContent = '소스 수정';
      row.closest('form')?.dispatchEvent(new Event('filechange'));
    }
    source.dirty = false;
    sm.hidden = true;
  });
};

/* ---------- 모달 · 패널 닫기 (× / 바깥 / Esc) ---------- */
const closeLayer = async (layer) => {
  if (!layer || layer.hidden) return;
  if (layer.id === 'sourceModal' && source.dirty) {
    const ok = await openAlert({ title: '소스 수정', message: '적용하지 않은 수정 내용이 있습니다. 닫으시겠습니까?', cancel: '취소', ok: '닫기' });
    if (!ok) return;
    source.dirty = false;
  }
  if (layer.canClose && !await layer.canClose()) return;   // 광고주별 제외 배너: 저장하지 않은 내용이 있으면 묻기
  layer.hidden = true;
};
const initLayers = () => {
  // data-open="모달 id" 버튼으로 열기 (예: 전체 보기의 [프레임 등록] → 종류 고르기)
  for (const b of $$('[data-open]')) {
    b.addEventListener('click', () => {
      const m = document.getElementById(b.dataset.open);
      if (!m) return;
      m.hidden = false;
      $('a, button:not([data-close])', m)?.focus();
    });
  }
  for (const b of $$('[data-close]')) b.addEventListener('click', () => closeLayer(b.closest('.modal, .drawer')));
  for (const m of $$('.modal')) m.addEventListener('click', (ev) => { if (ev.target === m) closeLayer(m); });
  // 모달 안의 링크(예: 종류 고르기 → 등록 페이지)를 누르면 이동과 함께 모달을 닫음 (뒤로 왔을 때 열려 있지 않도록)
  for (const a of $$('.modal a[href]')) a.addEventListener('click', () => { a.closest('.modal').hidden = true; });
  // 뒤로가기로 돌아왔을 때(브라우저가 페이지를 그대로 되살린 경우) 열려 있던 모달 · 패널은 모두 닫힌 채로
  window.addEventListener('pageshow', (ev) => {
    if (ev.persisted) for (const l of $$('.modal, .drawer')) l.hidden = true;
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') $$('.modal:not(.modal__alert), .drawer').filter((l) => !l.hidden).forEach(closeLayer);
  });
};

/* ---------- 왼쪽 메뉴: 매체 그룹 접기 / 펼치기 ----------
   처음엔 모든 그룹을 펼친 채로 시작. 제목 줄을 눌러 펼치고 접은 상태는 브라우저에 기억 (다른 화면에서도 그대로) */
const setGroupOpen = (g, open) => {
  g.classList.toggle('is_open', open);
  $('.sb_group_head', g).setAttribute('aria-expanded', String(open));
};
const NAV_KEY = 'sbGroupsOpen';   // 묶음별 펼침 상태 저장 (다른 화면으로 가도 누른 그대로)
const readNavState = () => { try { return JSON.parse(localStorage.getItem(NAV_KEY)) || {}; } catch (e) { return {}; } };
const saveNavState = () => {
  const state = {};
  for (const g of $$('.sb_group[data-group]')) state[g.dataset.group] = g.classList.contains('is_open');
  try { localStorage.setItem(NAV_KEY, JSON.stringify(state)); } catch (e) {}
};
const initNav = () => {
  const saved = readNavState();
  for (const g of $$('.sb_group[data-group]')) {
    // 처음엔 모두 펼침 · 제목 줄을 눌러 접거나 펼치면 그 상태를 기억해서 다른 화면에서도 그대로
    setGroupOpen(g, saved[g.dataset.group] !== false);
    $('.sb_group_head', g).addEventListener('click', () => { setGroupOpen(g, !g.classList.contains('is_open')); saveNavState(); });
  }
};

/* ---------- 고치다가 나갈 때 확인 (등록 · 수정 페이지) ----------
   guardLeave(isDirty) → { leave() }: isDirty() 가 true 일 때 링크 · 브라우저 뒤로 가기는 공통 확인 창,
   새로 고침 · 창 닫기는 브라우저 기본 창. 저장 · 삭제로 나갈 때는 leave() 를 먼저 불러 묻지 않게 해요 */
const guardLeave = (isDirty, { title = '수정 취소', cancel = '계속 수정' } = {}) => {
  let leaving = false;
  const dirty = () => !leaving && isDirty();
  const ask = () => openAlert({
    title,
    message: '저장하지 않은 내용이 있습니다.\n이 화면을 나가면 입력한 내용이 사라집니다. 나가시겠습니까?',
    cancel, ok: '나가기', danger: true,
  });
  // 화면 안 링크 (왼쪽 메뉴 · 위치 · [취소] …)
  document.addEventListener('click', async (ev) => {
    const a = ev.target.closest('a[href]');
    if (!a || ev.defaultPrevented || ev.button !== 0 || ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.altKey) return;
    if (a.target === '_blank' || a.hasAttribute('download') || a.getAttribute('href').startsWith('#')) return;
    if (!dirty()) return;
    ev.preventDefault();
    if (!(await ask())) return;
    leaving = true;
    location.href = a.href;
  }, true);
  // 브라우저 뒤로 가기: 처음 무언가 바꿀 때 기록을 하나 더 쌓아 두고, 뒤로 가기를 누르면 그 자리에서 물어요
  // (페이지를 열 때 미리 쌓으면 Chrome 이 "사용자 조작 없이 쌓은 기록"으로 보고 건너뛰어요)
  let guarded = false, asking = false;
  const guard = () => { if (!guarded && dirty()) { guarded = true; history.pushState({ leaveGuard: true }, ''); } };
  for (const t of ['input', 'change', 'filechange']) document.addEventListener(t, guard);
  addEventListener('popstate', async () => {
    if (asking || !guarded) return;
    guarded = false;
    if (!dirty()) { history.back(); return; }   // 되돌려서 바뀐 게 없으면 그대로 한 번 더 뒤로
    history.pushState({ leaveGuard: true }, '');
    guarded = true; asking = true;
    const ok = await ask();
    asking = false;
    if (!ok) return;
    leaving = true;
    history.go(-2);
  });
  // 새로 고침 · 창 닫기: 브라우저가 직접 띄우는 기본 창 (모양 · 문구를 바꿀 수 없음)
  addEventListener('beforeunload', (ev) => { if (dirty()) { ev.preventDefault(); ev.returnValue = ''; } });
  return { leave: () => { leaving = true; } };
};

/* ---------- 시작 ---------- */
initNav();
$$('.prod').forEach(bindProd);
$$('[data-bulk-prod]').forEach(bindBulkProd);
$$('.file_cell').forEach(bindFileCell);
$$('[data-dropzone]').forEach(bindDropzone);
$$('[data-tabs]').forEach(bindTabs);
initPreview();
initSource();
initLayers();

/* ---------- 설명 툴팁: [data-tip] (? 동그라미 .pc_q · 태그) 에 마우스 · 포커스 → 흰 카드 .pc_tip (common.css). 위 막대에 안 가리게, 위 공간 없으면 아래 ---------- */
(() => {
  const tip = document.createElement('div');
  tip.className = 'pc_tip';
  tip.setAttribute('role', 'tooltip');
  tip.hidden = true;
  document.body.appendChild(tip);
  const showTip = (el) => {
    tip.textContent = el.dataset.tip;
    tip.hidden = false;
    const r = el.getBoundingClientRect();
    const t = tip.getBoundingClientRect();
    const x = Math.max(8, Math.min(r.left + r.width / 2 - t.width / 2, innerWidth - t.width - 8));
    const y = r.top - t.height - 8 < 68 ? r.bottom + 8 : r.top - t.height - 8;
    tip.style.left = `${x}px`;
    tip.style.top = `${y}px`;
  };
  const onTip = (ev) => { const el = ev.target.closest?.('[data-tip]'); if (el) showTip(el); else tip.hidden = true; };
  document.addEventListener('click', (ev) => { if (ev.target.closest?.('.pc_q')) { ev.stopPropagation(); ev.preventDefault(); } }, true);   // ? 는 정렬 안 함
  document.addEventListener('mouseover', onTip);
  document.addEventListener('focusin', onTip);
  document.addEventListener('focusout', () => { tip.hidden = true; });
  addEventListener('scroll', () => { tip.hidden = true; }, true);
})();







/* ---------- 상단 담당자 메뉴: 이름을 누르면 정보 수정 · 로그아웃 ----------
   [개발] OpenRTB통계 · 정보 수정 · 로그아웃 주소 연결 */
(() => {
  const user = $('.topbar_user');
  if (!user || user.closest('.user_menu')) return;
  const txt = user.textContent.trim();
  const sp = txt.lastIndexOf(' ');
  const dept = sp > 0 ? txt.slice(0, sp) : '';
  const name = sp > 0 ? txt.slice(sp + 1) : txt;
  const ic = {
    admin: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="14" rx="2.5"/><path d="M3 9h18M8 21h8"/></svg>',
    edit: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10" cy="8" r="4"/><path d="M3 21c1.2-3.6 3.8-5.5 7-5.5"/><path d="M17.5 13.5l3 3-5 5H12.5v-3z"/></svg>',
    out: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4"/><path d="M10 16l-4-4 4-4M6 12h10"/></svg>',
  };
  const wrap = document.createElement('div');
  wrap.className = 'user_menu';
  wrap.innerHTML = `<button type="button" class="topbar_user user_menu_btn" aria-haspopup="menu" aria-expanded="false">${user.innerHTML}<svg class="user_menu_caret" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>
    <div class="user_menu_pop" role="menu" hidden>
      <div class="user_menu_head"><span class="user_menu_av" aria-hidden="true">${name.slice(0, 1)}</span><span><b>${name}</b><small>${dept}</small></span></div>
      <a href="#" role="menuitem" class="user_menu_item">${ic.admin}OpenRTB통계</a>
      <a href="#" role="menuitem" class="user_menu_item">${ic.edit}정보 수정</a>
      <a href="#" role="menuitem" class="user_menu_item is_out">${ic.out}로그아웃</a>
    </div>`;
  user.replaceWith(wrap);
  const btn = $('.user_menu_btn', wrap);
  const pop = $('.user_menu_pop', wrap);
  const set = (open) => { pop.hidden = !open; btn.setAttribute('aria-expanded', String(open)); wrap.classList.toggle('is_open', open); };
  btn.addEventListener('click', () => { set(pop.hidden); });
  pop.addEventListener('click', (ev) => { if (ev.target.closest('.user_menu_item')) { ev.preventDefault(); set(false); } });   // [개발] 각 주소로 이동
  document.addEventListener('click', (ev) => { if (!wrap.contains(ev.target)) set(false); });
  wrap.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && !pop.hidden) { set(false); btn.focus(); }
    if ((ev.key === 'ArrowDown' || ev.key === 'ArrowUp') && !pop.hidden) {
      ev.preventDefault();
      const items = $$('.user_menu_item', pop);
      const i = items.indexOf(document.activeElement);
      items[(i + (ev.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus();
    }
  });
})();

/* ---------- 성과 리포트 표 정렬 통일 ----------
   머리 이름으로 칸마다 정렬을 정해 머리 · 본문에 같이 붙임 (표가 다시 그려질 때마다)
   이름(프레임 · 지면 · 광고주 · 카테고리) = 왼쪽 / 날짜 · 사이즈 · 순위 · 번호 · 상태 · 송출 프레임 · CTR = 가운데 / 그 밖 숫자 · 금액 · % · 차이 = 오른쪽
   여러 칸을 묶는 머리(기간 · 프레임 묶음)는 가운데 그대로 */
(() => {
  const SEL = 'table.pf_tbl, table.pc_tbl, table.pc_size_tbl';
  if (!document.querySelector(SEL)) return;
  const alignOf = (label) => {
    const t = label.replace(/\s+/g, ' ').trim();
    if (/차이/.test(t)) return 'r';   // CTR 차이도 금액처럼 오른쪽
    if (/CTR/.test(t)) return 'c';
    if (/ 수$|소진|금액|ROAS|차이|매출|수익률/.test(t)) return 'r';
    if (/날짜|사이즈|순위|번호|상태|송출 프레임|유형|관리|보기/.test(t)) return 'c';
    if (/^(프레임|지면|광고주|카테고리)/.test(t)) return 'l';
    return 'r';
  };
  const labelOf = (th) => {
    const b = th.querySelector('.pf_sort') || th;
    let s = '';
    for (const n of b.childNodes) if (n.nodeType === 3 || (n.nodeType === 1 && !n.matches('.pc_q, .pc_th_sub, small'))) s += n.textContent;
    return s;
  };
  const CLS = ['al_l', 'al_c', 'al_r'];
  const mark = (el, a) => { if (!el.classList.contains(`al_${a}`)) { el.classList.remove(...CLS); el.classList.add(`al_${a}`); } };
  const alignTable = (t) => {
    if (!t.tHead || !t.tBodies[0]) return;
    // 머리 격자 (rowspan · colspan 펼침) → 칸 번호마다 마지막 줄 머리
    const grid = [];
    [...t.tHead.rows].forEach((r, ri) => {
      let ci = 0;
      for (const c of r.cells) {
        while (grid[ri]?.[ci]) ci++;
        for (let a = 0; a < c.rowSpan; a++) for (let b = 0; b < c.colSpan; b++) (grid[ri + a] ||= [])[ci + b] = c;
        ci += c.colSpan;
      }
    });
    const last = grid[grid.length - 1] || [];
    const cols = last.map((th) => (th && th.colSpan === 1 ? alignOf(labelOf(th)) : null));
    last.forEach((th, i) => { if (th && th.colSpan === 1 && cols[i]) mark(th, cols[i]); });
    for (const tb of t.tBodies) for (const r of tb.rows) {
      if ([...r.cells].some((c) => c.colSpan > 1)) continue;   // 빈 줄 · 묶음 줄은 건드리지 않음
      [...r.cells].forEach((c, i) => { if (cols[i]) mark(c, cols[i]); });
    }
  };
  let queued = false;
  const run = () => { queued = false; document.querySelectorAll(SEL).forEach(alignTable); };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(run); } };
  new MutationObserver(queue).observe(document.body, { childList: true, subtree: true });
  queue();
})();
