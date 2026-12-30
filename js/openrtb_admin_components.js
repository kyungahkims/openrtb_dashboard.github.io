// 공통 컴포넌트 페이지: 색 칸 그리기 · 눌러 보기
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)]
const root = document.documentElement

/* 색: common.css 의 변수 값을 읽어 그림 */
const vars = getComputedStyle(root)
for (const ul of $$('[data-colors]')) {
  for (const name of ul.dataset.colors.split(' ')) {
    const li = document.createElement('li')
    li.innerHTML = `<i></i><b>${name}</b><span>${vars.getPropertyValue(name)}</span>`
    li.firstChild.style.background = `var(${name})`
    ul.append(li)
  }
}

/* 키보드로 움직이는 동안만 포커스 테두리 */
document.addEventListener('keydown', (ev) => { if (ev.key === 'Tab' || ev.key.startsWith('Arrow')) root.classList.add('is_kb') })
document.addEventListener('pointerdown', () => root.classList.remove('is_kb'))

/* 눌러 보기: 하나만 고르는 것 · 접고 펴는 것 */
const pickOne = (btn, sel, attr, on, off) => {
  for (const b of $$(sel, btn.parentElement)) off === null ? b.removeAttribute(attr) : b.setAttribute(attr, off)
  btn.setAttribute(attr, on)
}
document.addEventListener('click', (ev) => {
  const btn = ev.target.closest('.cg_main a, .cg_main button')
  if (!btn) return
  if (btn.matches('a')) ev.preventDefault()
  if (btn.matches('.sb_group_head')) btn.setAttribute('aria-expanded', btn.parentElement.classList.toggle('is_open'))
  else if (btn.matches('.user_menu_btn[aria-expanded]')) {
    const isOpen = btn.parentElement.classList.toggle('is_open')
    btn.setAttribute('aria-expanded', isOpen)
    btn.nextElementSibling.hidden = !isOpen
  } else if (btn.matches('.chip')) pickOne(btn, '.chip', 'aria-pressed', 'true', 'false')
  else if (btn.matches('.pg_btn:not(.pg_nav)')) pickOne(btn, '.pg_btn', 'aria-current', 'page', null)
  else if (btn.matches('[data-tab]')) {
    pickOne(btn, '[data-tab]', 'aria-selected', 'true', 'false')
    for (const p of $$('[data-tab-panel]')) p.hidden = p.dataset.tabPanel !== btn.dataset.tab
  }
})
document.addEventListener('submit', (ev) => ev.preventDefault())
