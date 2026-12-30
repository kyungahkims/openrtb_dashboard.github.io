// 컴포넌트 페이지: 색 칸 그리기 · 값 넣기 · 눌러 보기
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

/* 줄마다 다른 값 (선 색 · 막대 길이) */
for (const el of $$('[data-style]')) el.style.cssText = el.dataset.style

/* 밀 때 고정되는 칸 위치: 칸 너비 · 머리 줄 높이를 재서 --l1 … · --t1 … 에 넣음 */
for (const box of $$('[data-stick]')) {
  const { tHead, tBodies } = box.querySelector('table')
  const [a, b] = [tHead.rows[1].cells, tBodies[0].rows[0].cells]
  const cells = [...(a.length > b.length ? a : b)].slice(0, 5)
  const sum = (els, side, name) => {
    let n = 0
    els.forEach((el, i) => { n += el.getBoundingClientRect()[side]; box.style.setProperty(name + (i + 1), n + 'px') })
  }
  const measure = () => { sum(cells, 'width', '--l'); sum([...tHead.rows], 'height', '--t') }
  measure()
  const watch = new ResizeObserver(measure)
  for (const el of [tHead, ...cells]) watch.observe(el)
}

/* 왼쪽 목록: 지금 보는 곳. 눌러서 간 곳은 직접 밀기 전까지 그대로 */
const nav = document.querySelector('.cg_nav'), links = $$('li a', nav), secs = $$('.cg_sec')
let picked = secs.findIndex((s) => '#' + s.id === location.hash)
const spy = () => {
  const isEnd = scrollY > 0 && innerHeight + scrollY >= root.scrollHeight - 2
  const now = picked >= 0 ? picked : isEnd ? secs.length - 1 : Math.max(0, secs.findLastIndex((s) => s.getBoundingClientRect().top < 160))
  if (links[now].hasAttribute('aria-current')) return
  links.forEach((a, i) => (i === now ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')))
  const { top, bottom } = links[now].getBoundingClientRect()
  if (top < 100 || bottom > innerHeight - 24) nav.scrollTop += top - innerHeight / 2
}
for (const type of ['wheel', 'touchmove', 'keydown', 'pointerdown']) addEventListener(type, () => { picked = -1 }, { passive: true })
links.forEach((a, i) => a.addEventListener('click', () => { picked = i; spy() }))
addEventListener('scroll', spy, { passive: true })
spy()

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
  } else if (btn.matches('.chip, .pf_seg button')) pickOne(btn, 'button', 'aria-pressed', 'true', 'false')
  else if (btn.matches('.pg_btn:not(.pg_nav)')) pickOne(btn, '.pg_btn', 'aria-current', 'page', null)
  else if (btn.matches('[data-tab]')) {
    pickOne(btn, '[data-tab]', 'aria-selected', 'true', 'false')
    for (const p of $$('[data-tab-panel]')) p.hidden = p.dataset.tabPanel !== btn.dataset.tab
  }
})
document.addEventListener('submit', (ev) => ev.preventDefault())
