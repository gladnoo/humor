// ===== Base
const MOODS=[{key:'Alegria',emoji:'😄'},{key:'Calma',emoji:'🙂'},{key:'Neutro',emoji:'😐'},{key:'Ansiedade',emoji:'😰'},{key:'Tristeza',emoji:'😢'},{key:'Raiva',emoji:'😠'},{key:'Medo',emoji:'😨'}];
const KEY='humor.timeline.v3';
let data=load();
function load(){try{return JSON.parse(localStorage.getItem(KEY)||'[]')}catch{return[]}}
function save(){localStorage.setItem(KEY,JSON.stringify(data))}
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const vibrate=(ms=14)=>navigator.vibrate&&navigator.vibrate(ms);
const fmt=d=>`${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
$('#today').textContent=new Date().toLocaleDateString('pt-BR',{weekday:'long',day:'2-digit',month:'long'});

// ===== Segmented (barra animada)
let currentRange='today';
const segs=$$('[data-range]'), segbar=$('#segbar');
function moveSegbar(btn){const p=btn.parentElement.getBoundingClientRect(); const b=btn.getBoundingClientRect(); const x=(b.left-p.left)+8; segbar.style.width=`${b.width-16}px`; segbar.style.transform=`translateX(${x}px)`;}
function applySeg(){segs.forEach(s=>s.classList.toggle('bg-[#1a2034]',s.dataset.range===currentRange))}
segs.forEach(s=>s.addEventListener('click',()=>{currentRange=s.dataset.range;applySeg();moveSegbar(s);render(true);refreshInsights();}));
applySeg();moveSegbar(segs[0]);

// ===== Sheet
const sheet=$('#sheet'), openSheet=$('#openSheet'), fab=$('#fab'), closeSheet=$('#closeSheet'), sheetBack=$('#sheetBack');
function showSheet(){sheet.classList.remove('hidden');document.body.style.overflow='hidden'}
function hideSheet(){sheet.classList.add('hidden');document.body.style.overflow=''}
openSheet.onclick=showSheet; fab.onclick=showSheet; closeSheet.onclick=hideSheet; sheetBack.onclick=hideSheet;

// ===== Form
const moodsWrap=$('#moods'), intEl=$('#intensity'), intVal=$('#intVal'), notesEl=$('#notes'), saveBtn=$('#saveBtn');
let selectedMood=null;
MOODS.forEach((m,i)=>{const b=document.createElement('button');b.type='button';b.className='mood-btn snap-start';b.innerHTML=`<div class="mood-emoji">${m.emoji}</div><small class="text-[12px] text-[#9ea6bc]">${m.key}</small>`;b.onclick=()=>{$$('.mood-btn',moodsWrap).forEach(x=>x.classList.remove('active'));b.classList.add('active');selectedMood=m.key;b.classList.add('animate-pop');setTimeout(()=>b.classList.remove('animate-pop'),160)}; if(i===0){b.classList.add('active');selectedMood=m.key} moodsWrap.append(b)});
intEl.addEventListener('input',()=>intVal.textContent=intEl.value);

// ===== Save (com ripple)
saveBtn.addEventListener('click',(e)=>{
  if(!selectedMood){alert('Escolha um humor');return}
  const item={id:crypto.randomUUID(),ts:Date.now(),moodKey:selectedMood,intensity:+intEl.value,notes:(notesEl.value||'').trim()};
  data.unshift(item); save(); vibrate(18);

  // ripple
  const r=document.createElement('span'); const rect=saveBtn.getBoundingClientRect(); const size=Math.max(rect.width,rect.height);
  r.className='ripple'; r.style.width=r.style.height=size+'px';
  r.style.left=(e.clientX-rect.left-size/2)+'px'; r.style.top=(e.clientY-rect.top-size/2)+'px';
  r.style.animation='ripple .5s ease-out forwards'; saveBtn.appendChild(r); setTimeout(()=>r.remove(),500);

  intEl.value=5; intVal.textContent='5'; notesEl.value='';
  render(true); renderRecent(); refreshInsights(); refreshWeek(); hideSheet();
});

// ===== Lista / Animations
const listEl=$('#list'), emptyEl=$('#empty'), lbl=$('#currentRangeLabel'), recentWrap=$('#recentWrap');
function filterByRange(arr,range){const now=Date.now(),startToday=(d=>new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime())(new Date()); if(range==='today')return arr.filter(r=>r.ts>=startToday); if(range==='7')return arr.filter(r=>r.ts>=now-7*24*3600*1000); if(range==='30')return arr.filter(r=>r.ts>=now-30*24*3600*1000); return arr}
function rangeText(r){return r==='today'?'Hoje':r==='7'?'Últimos 7 dias':r==='30'?'Últimos 30 dias':'Tudo'}

function render(scrollTop=false){
  const rows=filterByRange(data,currentRange);
  listEl.innerHTML=''; emptyEl.classList.toggle('hidden',!!rows.length);

  // stagger
  rows.forEach((r,i)=>{
    const d=new Date(r.ts); const mood=MOODS.find(m=>m.key===r.moodKey)||{emoji:'❓'};

    const wrap=document.createElement('div'); wrap.className='relative overflow-hidden';
    const item=document.createElement('div');
    item.className='px-4 py-3 flex items-start gap-3 animate-fadeUp transition-transform';
    item.style.animationDelay=`${i*40}ms`;

    item.innerHTML=`
      <div class="text-2xl">${mood.emoji}</div>
      <div class="flex-1 min-w-0">
        <div class="font-bold truncate">${r.moodKey}</div>
        <div class="mt-1 flex flex-wrap items-center gap-2 text-sm text-[#9ea6bc]">
          <div class="h-1.5 rounded-full bg-gradient-to-r from-acc to-acc2" style="width:${Math.max(10,r.intensity*12)}px"></div>
          <span class="shrink-0">${fmt(d)} • ${r.intensity}/10</span>
        </div>
        <div class="mt-1 text-sm text-[#9ea6bc] break-words">${r.notes||'—'}</div>
      </div>
      <button title="Excluir" class="shrink-0 rounded-md border border-line/60 bg-soft/70 px-2 py-1 text-sm hover:bg-danger/20 hover:border-danger/50 hover:text-danger transition-colors">
        🗑
      </button>
    `;

    // botão excluir (clique)
    item.lastElementChild.onclick=()=>{ data=data.filter(x=>x.id!==r.id); save(); render(); renderRecent(); refreshInsights(); refreshWeek(); };

    // swipe-to-delete (mobile)
    let startX=0, curX=0, swiping=false;
    item.addEventListener('touchstart',e=>{startX=e.touches[0].clientX; swiping=true;},{passive:true});
    item.addEventListener('touchmove',e=>{if(!swiping)return; curX=e.touches[0].clientX; const dx=Math.min(0,curX-startX); item.style.transform=`translateX(${dx}px)`;},{passive:true});
    item.addEventListener('touchend',()=>{swiping=false; const dx=parseInt(item.style.transform.replace('translateX(','').replace('px)',''))||0; if(dx<-80){ data=data.filter(x=>x.id!==r.id); save(); render(); renderRecent(); refreshInsights(); refreshWeek(); } else { item.style.transform='translateX(0)'; }});

    wrap.append(item);
    listEl.append(wrap);
  });

  lbl.textContent=`Mostrando: ${rangeText(currentRange)}`;
  if(scrollTop) listEl.scrollTop=0;
}

// ===== Recentes (chips animados)
function renderRecent(){
  recentWrap.innerHTML='';
  data.slice(0,2).forEach((r,i)=>{
    const d=new Date(r.ts); const mood=MOODS.find(m=>m.key===r.moodKey)||{emoji:'❓'};
    const chip=document.createElement('div');
    chip.className='animate-fadeUp rounded-xl border border-line/60 bg-soft/60 px-3 py-2 text-sm flex items-center gap-2';
    chip.style.animationDelay=`${i*40}ms`;
    chip.innerHTML=`<span>${mood.emoji}</span><span class="font-bold truncate max-w-[120px]">${r.moodKey}</span><span class="text-[#9ea6bc]">${r.intensity}/10</span>`;
    recentWrap.append(chip);
  });
}

// ===== Insights / Semana
function refreshInsights(){
  const rows=filterByRange(data,currentRange);
  $('#insCount')&&($('#insCount').textContent=String(rows.length));
  $('#insAvg')&&($('#insAvg').textContent=rows.length?(rows.reduce((a,b)=>a+b.intensity,0)/rows.length).toFixed(1):'—');
  if($('#insTop')){const map={}; rows.forEach(r=>map[r.moodKey]=(map[r.moodKey]||0)+1); $('#insTop').textContent=rows.length?Object.entries(map).sort((a,b)=>b[1]-a[1])[0][0]:'—'}
}
function refreshWeek(){
  const ul=$('#weekSummary'); if(!ul)return; ul.innerHTML='';
  const now=new Date();
  for(let i=0;i<7;i++){
    const d=new Date(now.getFullYear(),now.getMonth(),now.getDate()-i);
    const key=d.toISOString().slice(0,10);
    const rows=data.filter(r=>new Date(r.ts).toISOString().slice(0,10)===key);
    const avg=rows.length?(rows.reduce((a,b)=>a+b.intensity,0)/rows.length).toFixed(1):'—';
    const li=document.createElement('li');
    li.className='animate-fadeUp flex items-center justify-between rounded-lg border border-line/60 bg-soft/50 px-3 py-2';
    li.style.animationDelay=`${i*30}ms`;
    li.innerHTML=`<span>${d.toLocaleDateString('pt-BR',{weekday:'short',day:'2-digit'})}</span><span class="text-[#9ea6bc]">${rows.length} • ${avg}</span>`;
    ul.append(li);
  }
}

// ===== Boot
render(); renderRecent(); refreshInsights(); refreshWeek();

// ===== PWA
let deferredPrompt=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;$('#installHint')&&($('#installHint').textContent='Instalação disponível')});
if('serviceWorker' in navigator){addEventListener('load',()=>navigator.serviceWorker.register('./service-worker.js'))}
if(/iPhone|iPad|iPod/i.test(navigator.userAgent)){$('#installHint')&&($('#installHint').textContent='iOS: Compartilhar → Adicionar à Tela de Início')}
