/* =========================================================
   프레임 어드민 · 공통 동작
   - 알림 모달 · 상품 수 · 파일 칸 · 끌어 놓기 · 탭
   - 페이지 JS 보다 먼저 불러옵니다
   - [개발] : 서버 연결 위치
   ========================================================= */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const norm = (s) => String(s ?? '').toLowerCase().replace(/\.html$/g, '').replace(/[^a-z0-9가-힣]/g, '');

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------- 검색 결과 글자: 검색어와 같은 부분을 <mark> 로 (광고주 고르기 · 제외 목록 검색) ---------- */
const markText = (s, k) => {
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
  const isInfo = (l) => /^중지하는 동안|등록되지 않습니다|되돌릴 수 없/.test(l);   // 덧붙임 안내 줄 → 하늘 상자
  $('#alertMsg', box).innerHTML = `<p class="alert_lead">${esc(lines[0] ?? '')}</p>${lines.length > 1 ? `<ul class="alert_notes">${lines.slice(1).map((l) => `<li${isInfo(l) ? ' class="is_info"' : ''}>${esc(l)}</li>`).join('')}</ul>` : ''}`;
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
// 잘못된 상품 수면 안내 글, 맞으면 ''. 빈칸 · 0 · 소수는 안 되고, 범위는 최대(m)가 최소(n)보다 커야 함
const isProdNum = (n) => Number.isInteger(Number(n)) && Number(n) >= 1;
const prodError = (box) => {
  const isRange = $('select', box).value === 'range';
  const a = $('.prod_a', box).value;
  const b = $('.prod_b', box).value;
  if (!isProdNum(a) || (isRange && !isProdNum(b))) return '상품 수는 1 이상의 숫자로 입력해 주세요.';
  return isRange && Number(b) <= Number(a) ? '상품 수 범위를 확인해 주세요. 최대 개수가 최소보다 커야 합니다.' : '';
};
const syncProd = (box) => {
  const mode = $('select', box).value;
  box.classList.toggle('is_range', mode === 'range');
  $('.prod_unit', box).textContent = mode === 'min' ? '개 이상' : '개';
  $('.prod_b', box).disabled = mode !== 'range';   // 숨은 칸 값이 저장을 막지 않게
  box.classList.toggle('is_bad', !!prodError(box));   // 고쳐 주지 않고 빨갛게 표시 → 등록 · 수정 버튼에서 막음
};
const bindProd = (box) => {
  syncProd(box);
  for (const el of $$('select, input', box)) {
    el.addEventListener('change', () => syncProd(box));
    el.addEventListener('input', () => syncProd(box));
  }
};
// 잘못된 상품 수 칸의 안내 글 하나, 없으면 '' (숨긴 줄 · "한 번에 바꾸기" 칸은 빼고)
const findBadProd = (scope) => {
  const bad = $$('.prod.is_bad', scope)
    .find((box) => !box.closest('[data-bulk-prod]') && !box.closest('tr[hidden]') && box.offsetParent !== null);
  return bad ? prodError(bad) : '';
};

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

/* ---------- 사이즈 글자 → '300x250' ----------
   300_300 · 300-300 · 300×300 도 됨. 가로 · 세로 1~4자리, 0 은 안 됨 */
const parseSize = (text) => {
  const m = text.replace(/\s+/g, '').replace(/[×*X_-]/g, 'x').match(/^(\d{1,4})x(\d{1,4})$/);
  return m && Number(m[1]) && Number(m[2]) ? `${Number(m[1])}x${Number(m[2])}` : null;
};

/* ---------- 파일 이름에서 사이즈 읽기 ----------
   300x250 · 300X250 · 300×250 · 300_250 · 300-250 · 300*250 모두 '300x250'
   숫자 쌍이 여러 개면(예: 2026_300_250) 표에 있는 사이즈를 먼저, 없으면 마지막 쌍. 5자리부터는 사이즈가 아님 */
const sizeFromName = (fileName) => {
  const base = fileName.replace(/\.[^.]+$/, '');
  const nums = [...base.matchAll(/(?<!\d)\d{2,4}(?!\d)/g)];
  const pairs = [];
  for (let i = 0; i < nums.length - 1; i += 1) {
    const gap = base.slice(nums[i].index + nums[i][0].length, nums[i + 1].index);
    if (/^\s*[xX×*_-]\s*$/.test(gap)) pairs.push(`${Number(nums[i][0])}x${Number(nums[i + 1][0])}`);
  }
  if (!pairs.length) return null;
  return pairs.find((p) => $(`tr[data-file-key="${p}"]`)) ?? pairs.at(-1);
};

/* ---------- 올린 파일 점검 (정책서 6-5 · 6-6) ----------
   괜찮으면 '', 아니면 파일 점검 칸에 빨갛게 나올 글자
   브라우저의 HTML5 파서로 읽어 봄. 태그 짝이 안 맞는 것처럼 브라우저가 고쳐 그리는 파일은 통과
   [개발] 서버에서도 같은 기준으로 확인. zip 안의 HTML 은 서버에서만 볼 수 있음 */
const BROKEN = 'HTML 깨짐';
const FAILED = '업로드 실패';

// 스크립트 안 주석 · 문자열이 안 닫혔거나, </script> 가 없어 뒤의 HTML 까지 먹힌 것. 실행하지 않고 문법만 봄
const isBadScript = (code) => {
  const isBad = (js) => {
    try {
      new Function(js);
      return false;
    } catch (e) {
      return /invalid or unexpected token|unexpected end of input|missing } in template|unterminated|(token|got) '<'/i.test(e.message);
    }
  };
  return isBad(code) && isBad(code.replace(/\{\{[^{}]*\}\}/g, '0'));   // 치환 변수 때문에 틀린 것은 봐줌
};

const htmlError = (text) => {
  if (!text.trim() || text.includes('\0')) return BROKEN;
  // 맨 뒤에 붙인 태그가 살아 있으면 끝까지 읽힌 것. 안 닫힌 <script> · <style> · 주석 · 꺾쇠가 있으면 먹혀서 없어짐
  const doc = new DOMParser().parseFromString(`${text}<i data-file-end></i>`, 'text/html');
  if (!doc.querySelector('i[data-file-end]') || doc.querySelectorAll('head *, body *').length < 2) return BROKEN;
  const scripts = [...doc.querySelectorAll('script:not([src])')].filter((s) => !s.type || /javascript/i.test(s.type));
  return scripts.some((s) => isBadScript(s.textContent)) ? BROKEN : '';
};

const fileError = async (file) => {
  const data = await file.arrayBuffer().catch(() => null);
  if (!data) return FAILED;   // 폴더이거나 읽을 수 없는 파일
  if (/\.zip$/i.test(file.name)) {
    const text = new TextDecoder('latin1').decode(data);   // 파일 이름은 압축되지 않고 그대로 들어 있음
    return text.startsWith('PK') && /\.html?/i.test(text) ? '' : BROKEN;
  }
  if (!/\.html?$/i.test(file.name)) return BROKEN;
  try {
    return htmlError(new TextDecoder('utf-8', { fatal: true }).decode(data));
  } catch {
    return BROKEN;   // UTF-8 이 아님
  }
};

/* 파일 점검 칸 그리기. 줄마다 상태를 기억: file 새 파일, isWrong 파일 사이즈 다름, isEdited 소스 고침, error HTML 깨짐 · 업로드 실패 */
const checkStates = new Map();
const drawCheck = (row, change) => {
  const check = $('[data-check]', row);
  if (!check) return;
  const state = { ...checkStates.get(row), ...change };
  checkStates.set(row, state);
  const isEdit = !!$('.file_cell[data-current]', row);
  const bad = [state.error, state.isWrong && '파일 사이즈 다름'].filter(Boolean);
  const text = [...bad, !bad.length && isEdit && state.file && '새 파일', state.isEdited && '소스 고침'].filter(Boolean).join(', ');
  check.textContent = text || (isEdit ? '그대로' : '');
  check.className = `check_text${bad.length ? ' check_text__warn' : isEdit && !text ? ' check_text__same' : ''}`;
};
// 다시 올려야 하는 파일이 있으면 안내 글 하나, 없으면 ''
const fileNote = (scope) => {
  const row = $$('tr[data-file-key]', scope).find((tr) => checkStates.get(tr)?.error);
  return row ? `${row.dataset.size ? `${row.dataset.size} ` : ''}파일을 다시 올려 주세요. (${checkStates.get(row).error})` : '';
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
  const srcBtn = row?.querySelector('[data-source]');
  if (srcBtn) srcBtn.dataset.file = file?.name ?? cell.dataset.current ?? '';   // 소스보기 파일 이름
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
    const fileSize = sizeFromName(file.name);
    const size = row.dataset.size;
    drawCheck(row, { file, isWrong: !!(size && fileSize && fileSize !== size), isEdited: false, error: '' });
    fileError(file).then((error) => {
      const now = checkStates.get(row);
      if (!error || now?.file !== file || now.isEdited) return;   // 읽는 사이 바꾸거나 지웠으면 버림
      drawCheck(row, { error });
      row.closest('form').dispatchEvent(new Event('filechange'));
    });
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
    drawCheck(row, { file: null, isWrong: false, isEdited: false, error: '' });   // 수정: 새 파일을 취소하면 다시 '그대로'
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
          <h2 class="alert_title" id="pickFileTitle">같은 사이즈 파일이 있습니다</h2>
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
    if (!row && window.addSizeRow) row = window.addSizeRow(size);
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

/* ---------- 목록에 없는 사이즈 추가 (상품 고정 등록 · 수정) ----------
   onAdd(row, size): 만든 줄을 표에 넣는 일은 화면마다 다름. 파일을 끌어 놓았는데 없는 사이즈면 routeFiles 도 이걸 씀 */
const bindAddSize = (form, onAdd) => {
  const input = $('[data-add-size-input]', form);
  if (!input) return;
  const msg = $('[data-add-size-msg]', form);
  const say = (text) => { msg.textContent = text; msg.classList.toggle('is_err', !!text); };
  window.addSizeRow = (size) => {
    const row = $('#sizeRowTpl').content.firstElementChild.cloneNode(true);
    row.dataset.size = size;
    row.dataset.fileKey = size;
    $('[data-fill-size]', row).textContent = size;
    const preview = $('[data-preview]', row);
    preview.dataset.preview = size;
    preview.setAttribute('aria-label', `${size} 미리보기`);
    const source = $('[data-source]', row);
    source.dataset.source = size;
    source.setAttribute('aria-label', `${size} 소스보기`);
    bindProd($('.prod', row));
    bindFileCell($('.file_cell', row));
    onAdd(row, size);
    return row;
  };
  const add = () => {
    const size = parseSize(input.value);
    if (!size) return say('형식: 300x300');
    if ($(`tr[data-file-key="${size}"]`, form)) return say('이미 있는 사이즈입니다.');
    window.addSizeRow(size);
    input.value = '';
    say('');
  };
  $('[data-add-size-btn]', form).addEventListener('click', add);
  input.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') { ev.preventDefault(); add(); }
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

/* ---------- 모달 · 패널 닫기 (× / 바깥 / Esc) ---------- */
const closeLayer = async (layer) => {
  if (!layer || layer.hidden) return;
  if (layer.canClose && !await layer.canClose()) return;   // 제외 배너 · 소스보기: 저장하지 않은 내용이 있으면 묻기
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
  // 바깥을 눌러 닫기 (제외 배너는 빼고)
  for (const m of $$('.modal:not(.excl_modal)')) m.addEventListener('click', (ev) => { if (ev.target === m) closeLayer(m); });
  // 모달 안의 링크(예: 종류 고르기 → 등록 페이지)를 누르면 이동과 함께 모달을 닫음 (뒤로 왔을 때 열려 있지 않도록)
  for (const a of $$('.modal a[href]')) a.addEventListener('click', () => { a.closest('.modal').hidden = true; });
  // 뒤로가기로 돌아왔을 때(브라우저가 페이지를 그대로 되살린 경우) 열려 있던 모달 · 패널은 모두 닫힌 채로
  window.addEventListener('pageshow', (ev) => {
    if (ev.persisted) for (const l of $$('.modal, .drawer')) l.hidden = true;
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') $$('.modal:not(.modal__alert), .drawer').filter((l) => !l.hidden).forEach(closeLayer);
  });
  // 열린 동안 뒤 화면을 잠금 (Tab 이 뒤로 못 넘어가게). 닫으면 열기 전 자리로 포커스
  const opened = [];   // 연 순서대로 [레이어, 돌아갈 곳]
  let locked = [];
  let lastFocus = null;   // 돌아갈 곳. 아직 열린 것으로 적히기 전인 레이어 안은 빼고 (여는 코드가 먼저 포커스를 옮김)
  document.addEventListener('focusin', (ev) => {
    const layer = ev.target.closest('.modal, .drawer');
    if (!layer || opened.some(([l]) => l === layer)) lastFocus = ev.target;
  });
  const lockBehind = () => {
    for (const el of locked) el.inert = false;
    locked = [];
    const top = opened.at(-1)?.[0];
    for (let el = top; el && el !== document.body; el = el.parentElement) {
      for (const s of el.parentElement.children) if (s !== el && !s.matches('script, .modal, .drawer')) { s.inert = true; locked.push(s); }
    }
    for (const [l] of opened) if (l !== top) { l.inert = true; locked.push(l); }
  };
  new MutationObserver((list) => {
    for (const { target: l } of list) {
      if (!l.matches('.modal, .drawer')) continue;
      const i = opened.findIndex(([x]) => x === l);
      let back = null;
      if (!l.hidden && i < 0) opened.push([l, lastFocus]);
      else if (l.hidden && i >= 0) back = opened.splice(i, 1)[0][1];
      else continue;
      lockBehind();   // 잠금을 먼저 풀어야 돌아갈 곳에 포커스가 감
      if (back?.isConnected) back.focus();
    }
  }).observe(document.body, { subtree: true, attributeFilter: ['hidden'] });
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
  // 브라우저 뒤로 가기: 처음 무언가 바꿀 때 기록을 하나 더 쌓아 두고, 뒤로 가기를 누르면 그 자리에서 물음
  // (페이지를 열 때 미리 쌓으면 Chrome 이 "사용자 조작 없이 쌓은 기록"으로 보고 건너뜀)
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
/* 키보드로 움직이는 동안만 포커스 테두리 (CSS 의 .is_kb) */
const kb = (on) => document.documentElement.classList.toggle('is_kb', on);
document.addEventListener('keydown', (ev) => { if (ev.key === 'Tab' || ev.key.startsWith('Arrow')) kb(true); });
document.addEventListener('pointerdown', () => kb(false));
$$('.prod').forEach(bindProd);
$$('[data-bulk-prod]').forEach(bindBulkProd);
$$('.file_cell').forEach(bindFileCell);
$$('[data-dropzone]').forEach(bindDropzone);
$$('[data-tabs]').forEach(bindTabs);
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
  const run = () => document.querySelectorAll(SEL).forEach(alignTable);
  new MutationObserver(run).observe(document.body, { childList: true, subtree: true });   // 화면에 그려지기 전에 붙음
  run();
})();
