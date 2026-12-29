import { Stay, shift, weekday, money, md } from './booking.js'

const el = id => document.getElementById(id)
const icon = name => '<svg aria-hidden="true"><use href="#' + name + '"/></svg>'
const btn = (label, attrs='', cls='') => '<button class="'+cls+'" '+attrs+'>'+label+'</button>'
const dayButton = day => document.querySelector('[data-day="'+day+'"]')
const week = Array.from('一二三四五六日')
const label = day => md(day) + (day ? ' 周' + week[weekday(day)] : '')
const month = d => d.slice(0,7)
let model, data, index, cursor, inspected, drag
const panels = el('panels')

async function load(key) {
  const res = await fetch('../input/'+key+'.json', {cache:'no-store'})
  if (!res.ok) throw new Error('无法读取 '+key)
  return [key, await res.json()]
}
function reset() {
  model = new Stay(data)
  inspected = drag = null
  cursor = model.p.start || model.config.first
  index = Math.min(model.config.months.length-2,model.config.months.indexOf(month(cursor)))
  el('event').replaceChildren(new Option('不模拟变更',''),...data.events.map(e=>new Option(e.label,e.id)))
  el('choices').innerHTML = model.types.map(r => btn(
    '<img alt="" src="../input/'+r.art+'"><span><strong>'+r.name+
    '</strong><small>'+r.area+' m² · 最多 '+r.capacity+' 人<span class="spec">'+r.beds+
    '</span></small></span><span class="mark">'+icon('tick')+'</span>',
    'data-room="'+r.id+'"','choice')).join('')
  for (const [k,name] of [['rooms','房间'],['guests','住客']]) {
    el(k).innerHTML=btn('−','aria-label="减少'+name+'" data-delta="-1"')+
      '<output aria-label="'+name+'数"></output>'+btn('+','aria-label="增加'+name+'" data-delta="1"')
  }
  draw()
}

function drawMonths(q) {
  document.querySelector('.dates').append(el('insight'))
  const {months,lastCheckout} = model.config
  const {start,end} = model.p
  const visible = months.slice(index,index+2)
  if (!visible.includes(month(cursor)) && !(index === months.length-2 && cursor === lastCheckout))
    cursor = visible[0]+'-01'
  el('prev').disabled = !index
  el('next').disabled = index === months.length - 2
  panels.innerHTML=visible.map(m=>{
    const first=m+'-01'
    const n=Number(m.slice(5))
    const title = m.slice(0,4)+' 年 '+n+' 月'
    const cells=[]
    for (let d=first; month(d)===m || (d===lastCheckout && m===months.at(-1)); d=shift(d,1)) {
      const edge = d===lastCheckout
      const [cents,left]=model.stock[d] || [null,null]
      const boundary = d===start ? '入住' : d===end ? '离店' : ''
      const middle = !boundary && start && end && d>start && d<end
      const bad = q.blocked.includes(d)
      const classes=['date',boundary && 'bound',middle && 'mid',bad && 'bad',
        left===0 && 'sold',left===1 && 'limited',weekday(d)>4 && 'weekend',d===inspected && 'inspected']
      const desc=edge ? '仅供离店' : money(cents)+'，'+(left ? '余 '+left+' 间' : '售罄，可离店')
      const name=label(d)+'，'+desc+(boundary ? '，'+boundary : middle ? '，连住' : '')+(bad ? '，余房不足':'')
      const content = '<b>'+(edge ? '10/1' : Number(d.slice(8)))+'</b><small>'+
        (boundary || (edge?'仅离店':left===0?'售罄':money(cents)))+'</small>'
      const attrs = 'data-day="'+d+'" aria-label="'+name+'" title="'+name+'" aria-pressed="'+
        Boolean(boundary||middle)+'" tabindex="'+(d===cursor?'0':'-1')+'"'+
        (d===first?' style="grid-column:'+(weekday(d)+1)+'"':'')
      cells.push(btn(content,attrs,classes.filter(Boolean).join(' ')))
    }
    return '<div class="month" role="group" aria-label="'+title+'"><h3>'+title+'</h3><div class="week" aria-hidden="true">'+
      week.map(x=>'<span>'+x+'</span>').join('')+'</div><div class="days">'+cells.join('')+'</div></div>'
  }).join('')
  if (inspected && model.stock[inspected]) {
    const [c,l]=model.stock[inspected]
    showInsight(label(inspected)+' · '+money(c)+' / 间 · '+(l?'余 '+l+' 间':'售罄，可离店'))
  } else if (inspected) showInsight('10 月 1 日仅供离店，不计房费。')
  else if (!start) showInsight('请选择入住日期，或用鼠标拖选一段行程。')
  else if (!end) showInsight('已选 '+md(start)+' 入住，请选离店日期。')
  else showInsight('每晚为单间含税价，离店当天不占房。可点选两次或拖选日期。')
}

function showInsight(text) {
  el('insight').innerHTML = icon('info')+'<span>'+text+'</span>'
}
function jumpLink(day,text) {
  return btn(text,'data-jump="'+day+'" aria-label="查看'+md(day)+'库存"','limit')
}
function showBill(q) {
  const {start,end,rooms,guests} = model.p
  const {name,capacity,view,beds} = model.type
  const {lines,blocked,min,total,over} = q
  const count = lines.length
  el('nights').textContent = count ? count+' 晚' : '待选'
  for (const [id,title,day] of [['in','入住',start],['out','离店',end]]) {
    const b=el(id)
    b.disabled=!day
    b.innerHTML='<small>'+title+(day?' · 周'+week[weekday(day)]:'')+'</small><strong>'+md(day)+'</strong>'
    b.setAttribute('aria-label',title+' '+label(day))
    if(day) b.dataset.jump=day
    else delete b.dataset.jump
  }
  for(const [k,max] of [['rooms',4],['guests',8]]) {
    const s=el(k)
    s.querySelector('output').value=model.p[k]
    s.firstElementChild.disabled=model.p[k]<=1
    s.lastElementChild.disabled=model.p[k]>=max
  }
  el('roomName').textContent=name
  el('cap').textContent=view+' · 每间 '+capacity+' 人'
  el('roomName').title=beds
  el('charges').innerHTML=lines.map(({date,cents,amount,left}) =>
    '<div class="charge'+(left<rooms?' short':'')+'" data-night="'+date+'">'+
    jumpLink(date,md(date))+'<span>'+money(cents)+' × '+rooms+'</span><b>'+money(amount)+'</b>'+
    '<small>余 '+left+' 间</small></div>').join('')
  const limited=lines.filter(x=>x.left===min).map(x=>jumpLink(x.date,md(x.date)))
  el('limits').innerHTML = !count ? '选择入住和离店日期后查看逐晚费用。' :
    '连续 '+count+' 晚最多可订 <strong>'+min+' 间</strong><div>受限夜 '+limited.join(' ')+'</div>'
  const errors=[]
  if(model.phase==='changed') {
    const e=model.events.find(x=>x.id===model.applied.at(-1))
    errors.push('<div class="update">房态已更新 · '+e.label+'。已保留选择，请核对新明细。</div>')
  }
  if(over) errors.push('<div class="warning">'+rooms+' 间最多住 '+rooms*capacity+' 人，您选择了 '+guests+' 人。请增加房间或减少人数。</div>')
  if(blocked.length) {
    const trouble=blocked.map(day=>{
      const left=model.stock[day][1]
      return jumpLink(day,md(day))+(left?'仅余 '+left+' 间':'已售罄')
    }).join('、')
    errors.push('<div class="warning">'+trouble+'。'+(min?'请减少间数或更改日期。':'请调整入住日期或更换房型。')+'</div>')
  }
  el('issues').innerHTML=errors.join('')
  el('price').textContent=el('compactPrice').textContent=money(total)
  el('confirm').disabled=!q.canBook||model.phase==='booked'
  el('confirm').innerHTML=!q.canBook ? (!count?'请先选齐日期':'请调整行程') :
    model.phase==='booked'?'已模拟预订':(model.phase==='changed'?'确认更新后的预订':'确认预订')+icon('go')
  el('compact').textContent=(count?count+' 晚 · ':'')+rooms+' 间 · '+guests+' 人'+
    (count && !q.canBook?' · 不可订':'')
  el('tools').innerHTML=icon('lines')+(model.queued?'已设置变更':'模拟与导出')
}
function draw() {
  const q=model.quote()
  for(const b of el('choices').children) b.setAttribute('aria-pressed',b.dataset.room===model.p.room)
  drawMonths(q)
  showBill(q)
}
function locate(d,focus=true) {
  const {months,lastCheckout}=model.config
  const pos=d===lastCheckout?months.length-1:months.indexOf(month(d))
  if(pos<index) index=pos
  else if(pos>index+1) index=pos-1
  cursor=d
  inspected=focus ? d : null
  drawMonths(model.quote())
  if(focus) {
    const b=dayButton(d)
    if (matchMedia('(max-width:760px)').matches) b.closest('.month').append(el('insight'))
    b.focus({preventScroll:true})
    b.scrollIntoView({block:'center'})
    if (window.innerWidth<=760 && el('insight').getBoundingClientRect().bottom-b.getBoundingClientRect().top<innerHeight-120) el('insight').scrollIntoView({block:'nearest'})
  }
}
function pick(d) {
  if (!model.pick(d)) {
    showInsight('10 月 1 日只可离店，请先选择入住日期。')
    return
  }
  inspected=null
  cursor=d
  draw()
  dayButton(d).focus({preventScroll:true})
}
function configure() {
  el('choices').onclick=e=>{
    const b=e.target.closest('[data-room]')
    if(!b)return
    model.p.room=b.dataset.room
    model.phase='editing'
    draw()
  }
  for (const k of ['rooms','guests']) el(k).onclick=e=>{
    const b=e.target.closest('[data-delta]')
    if(!b||b.disabled)return
    model.p[k]+=Number(b.dataset.delta)
    model.phase='editing'
    draw()
  }
  for(const [id,delta] of [['prev',-1],['next',1]]) el(id).onclick=()=>{
    index+=delta
    inspected=null
    drawMonths(model.quote())
  }
  el('clear').onclick=()=>{
    model.p.start=model.p.end=null
    model.phase='editing'
    inspected=null
    draw()
  }
  el('summary').onclick=e=>{
    const day=e.target.closest('[data-jump]')?.dataset.jump
    if(day) locate(day)
  }
  panels.onclick=e=>{
    const d=e.target.closest('[data-day]')?.dataset.day
    if(d) pick(d)
  }
  panels.onkeydown=e=>{
    const from=e.target.dataset.day
    const offset={ArrowRight:1,ArrowLeft:-1,ArrowDown:7,ArrowUp:-7}[e.key]
    if(!from||!offset)return
    e.preventDefault()
    const target=shift(from,offset)
    if(target>=model.config.first && target<=model.config.lastCheckout) locate(target)
  }
  panels.onpointerdown=e=>{
    if(e.pointerType==='mouse' && e.button===0)
      drag=e.target.closest('[data-day]')?.dataset.day || null
  }
  panels.onpointerover=e=>{
    const end=e.target.closest('[data-day]')?.dataset.day
    if(!drag||!end)return
    for(const b of panels.querySelectorAll('[data-day]'))
      b.classList.toggle('preview',b.dataset.day>=drag && b.dataset.day<=end ||
        b.dataset.day>=end && b.dataset.day<=drag)
  }
  const cancel=()=>{
    drag=null
    for (const x of panels.querySelectorAll('.preview'))x.classList.remove('preview')
  }
  window.addEventListener('blur',cancel)
  window.addEventListener('pointercancel',cancel)
  window.addEventListener('pointerup',e=>{
    if(!drag)return
    const from=drag
    const to=e.target.closest('[data-day]')?.dataset.day
    cancel()
    if(!to||to===from)return
    const [start,end]=[from,to].sort()
    Object.assign(model.p,{start,end})
    inspected=null
    cursor=to
    model.phase='editing'
    draw()
    dayButton(to).focus({preventScroll:true})
  })
  el('help').onclick=()=>el('notice').showModal()
  el('reset').onclick=()=>{reset(); window.scrollTo(0,0)}
  el('jump').onclick=()=>{
    el('summary').focus({preventScroll:true})
    el('summary').scrollIntoView({block:'start'})
  }
  for(const b of document.querySelectorAll('[data-close]'))
    b.onclick=()=>b.closest('dialog').close()
  el('tools').onclick=()=>{
    el('version').textContent='当前房态版本 v'+model.version+' · 所有变更仅在当前页面生效。'
    el('event').value=model.queued
    el('lab').showModal()
  }
  el('event').onchange=e=>{model.queued=e.target.value;showBill(model.quote())}
  el('export').onclick=el('saveResult').onclick=download
  el('confirm').onclick=()=>{
    model.confirm()
    draw()
    if(model.phase==='changed') {
      el('issues').scrollIntoView({block:'nearest'})
      return
    }
    if(model.phase!=='booked')return
    const q=model.snapshot()
    el('result').innerHTML='<p>'+model.type.name+' · '+q.rooms+' 间 · '+q.guests+' 人</p>'+
      '<p>'+md(q.start)+' 入住 → '+md(q.end)+' 离店，共 '+q.lines.length+' 晚</p>'+
      '<strong>合计 '+money(q.total)+' · 已核对房态 v'+q.version+'</strong>'
    el('receipt').showModal()
  }
  el('back').onclick=()=>el('receipt').close()
  el('receipt').onclose=()=>{
    model.phase='editing'
    draw()
    el('confirm').focus({preventScroll:true})
  }
}
function download() {
  const out=model.snapshot()
  out.screen={
    total:el('price').textContent,confirmDisabled:el('confirm').disabled,
    notice:el('issues').textContent,receipt:el('receipt').open,
    nights:[...document.querySelectorAll('[data-night]')].map(b=>[b.dataset.night,b.querySelector('b').textContent])
  }
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([JSON.stringify(out,null,2)+'\n'],{type:'application/json'}))
  link.download='stay.json'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
try {
  data=Object.fromEntries(await Promise.all(['calendar','rooms','nights','events'].map(load)))
  configure()
  reset()
  el('booking').hidden=false
  el('loading').hidden=true
} catch(err) {
  el('loading').textContent='房态加载失败。请从项目根目录启动本地服务，检查 input 文件并刷新。'
  console.error(err)
}
