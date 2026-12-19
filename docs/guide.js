'use strict'
const find = q => document.querySelector(q)
const all = q => [...document.querySelectorAll(q)]
const links = all('.steps a')
const bar = find('.steps')
const steps = all('main .step')
function highlight(){
  const y = bar.offsetHeight + 65
  const index = Math.max(0, steps.filter(el => el.getBoundingClientRect().top <= y).length - 1)
  links.forEach((a,i) => {
    if(i === index && find('#faq').getBoundingClientRect().top > y) a.setAttribute('aria-current','step')
    else a.removeAttribute('aria-current')
  })
}
addEventListener('scroll',highlight,{passive:true})
addEventListener('resize',highlight)
addEventListener('load',highlight)
function choose(key){
  all('.platform').forEach(panel => { panel.hidden = panel.id !== key })
  all('.platform h3').forEach(title => { title.hidden = true })
  all('[data-key]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.key === key)))
  highlight()
}
find('.options').hidden = false
all('[data-key]').forEach(el => el.addEventListener('click',() => choose(el.dataset.key)))
const platform = navigator.userAgentData?.platform || navigator.platform
choose(/Mac/.test(platform) && navigator.maxTouchPoints < 2 ? 'macos' : 'pc')
function reveal(){
  const item = document.getElementById(location.hash.slice(1))
  if(item?.tagName === 'DETAILS') item.open = true
}
addEventListener('hashchange',reveal)
all('a[href^="#"]').forEach(a => a.addEventListener('click',() => {
  const target = document.getElementById(a.hash.slice(1))
  if(target?.tagName === 'DETAILS') target.open = true
}))
reveal()
const viewer = find('#viewer')
const image = viewer.querySelector('img')
const resize = find('#resize')
const scrollArea = find('.scroll')
function setSize(large){
  scrollArea.classList.toggle('large',large)
  resize.textContent = large ? '适应屏幕' : '查看原图'
  scrollArea.scrollTo(0,0)
}
if(viewer.showModal){
  all('.shot').forEach(a => a.addEventListener('click',event => {
    if(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    image.src = a.href
    image.alt = a.querySelector('img').alt
    viewer.showModal()
    setSize(false)
    resize.hidden = image.clientWidth >= a.querySelector('img').naturalWidth && image.clientWidth > 0
    find('#dismiss').focus()
  }))
  resize.onclick = () => setSize(!scrollArea.classList.contains('large'))
  find('#dismiss').onclick = () => viewer.close()
  viewer.addEventListener('click',e => { if(e.target === viewer) viewer.close() })
}
const copy = find('#copyLink')
if(navigator.clipboard?.writeText){
  copy.hidden = false
  copy.addEventListener('click',async () => {
    const label = copy.querySelector('span')
    const url = 'https://luyi210.github.io/huishenglu/'
    try{
      await navigator.clipboard.writeText(url)
      label.textContent = '已复制指南链接'
    }catch{
      window.prompt('复制指南链接',url)
    }
    setTimeout(() => { label.textContent = '复制指南链接' },2600)
  })
}
