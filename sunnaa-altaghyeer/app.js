const app=document.getElementById('app'),bar=document.getElementById('bar');
let S=JSON.parse(sessionStorage.getItem('snc_cur')||'null');
const keep=async()=>{await Store.save(S);sessionStorage.setItem('snc_cur',JSON.stringify(S))};
const done=()=>TRACKS.filter(t=>S.tracks[t.id]).length;
function view(html,cls=''){
  app.innerHTML=`<section class="scene ${cls}">${html}</section>`;scrollTo(0,0);
  bar.hidden=!S;
  if(S) bar.innerHTML=`<div class="segs">${TRACKS.map(t=>`<i class="${S.tracks[t.id]?'on':''}" title="${t.title}"></i>`).join('')}</div><span>${done()} من ${TRACKS.length} مسارات</span>`;
}
const $=s=>app.querySelector(s),$$=s=>[...app.querySelectorAll(s)];

function home(){
  view(`<div class="hero"><div class="intro">
    <h1>صُنّاع التغيير</h1>
    <p class="lead">تغيير صغير اليوم… أثر كبير غدًا.</p>
    <p>رحلة تفاعلية نحو مجتمع أكثر وعيًا ومسؤولية.</p>
    <form id="f">
      <label>اسمكِ<input name="name" required maxlength="60" autocomplete="off" placeholder="الاسم الثلاثي"></label>
      <label>الصف<select name="grade" required><option value="">اختاري الصف</option><option>الأول المتوسط</option><option>الثاني المتوسط</option><option>الثالث المتوسط</option></select></label>
      <button class="btn">ابدئي رحلة التغيير</button>
    </form></div>
    <img src="assets/environment.webp" alt="طالبات يفرزن النفايات في ساحة المدرسة"></div>`);
  $('#f').onsubmit=async e=>{e.preventDefault();const d=new FormData(e.target),name=d.get('name').trim();if(!name)return;
    S={id:Date.now().toString(36)+Math.random().toString(36).slice(2,8),name,grade:d.get('grade'),createdAt:new Date().toISOString(),pre:null,post:null,tracks:{}};
    await keep();survey('pre')};
}

function survey(kind){
  view(`<div class="panel"><h2>${kind==='pre'?'قبل أن نبدأ':'بعد الرحلة'}</h2><p>أربع عبارات سريعة، اختاري ما يعبّر عنكِ.</p>
  <form id="f">${SURVEY.map((q,i)=>`<fieldset><legend>${q}</legend><div class="scale">${SCALE.map((s,v)=>`<label><input type="radio" name="s${i}" value="${v+1}" required><span>${s}</span></label>`).join('')}</div></fieldset>`).join('')}
  <button class="btn">متابعة</button></form></div>`);
  $('#f').onsubmit=async e=>{e.preventDefault();const d=new FormData(e.target);S[kind]=SURVEY.map((_,i)=>+d.get('s'+i));await keep();kind==='pre'?map():finale()};
}

function map(){
  const all=done()===TRACKS.length;
  view(`<h2>${all?'أكملتِ المسارات الأربعة':'اختاري مسار التحدي'}</h2><p class="sub">أهلًا ${esc(S.name)}</p>
  ${all?`<p class="center"><button class="btn" id="end">إلى ختام الرحلة</button></p>`:''}
  <div class="cards">${TRACKS.map(t=>`<button class="card ${S.tracks[t.id]?'done':''}" data-id="${t.id}" ${S.tracks[t.id]?'disabled':''}>
    <img src="${t.img}" alt=""><span><b>${t.title}</b><small>${t.goal}</small><em>${S.tracks[t.id]?'✓ مكتمل':'ابدئي'}</em></span></button>`).join('')}</div>`);
  $$('.card:not(.done)').forEach(c=>c.onclick=()=>scene(TRACKS.find(t=>t.id===c.dataset.id)));
  if(all)$('#end').onclick=()=>S.post?finale():survey('post');
}

function scene(t){
  view(`<div class="hero"><img src="${t.img}" alt=""><div class="intro"><h2>${t.title}</h2><p class="story">${t.story}</p>
  <button class="btn" id="go">ابدئي الأسئلة</button> <button class="link" id="back">العودة للمسارات</button></div></div>`);
  $('#go').onclick=()=>question(t,0,0);$('#back').onclick=map;
}

const shuffle=a=>a.map(x=>[Math.random(),x]).sort((p,q)=>p[0]-q[0]).map(x=>x[1]);
function question(t,n,score){
  const q=t.q[n];let tries=0,body;
  if(q.type==='sort') body=q.items.map(([x],i)=>`<div class="row" data-i="${i}"><span>${x}</span><div class="pick"><button type="button" data-v="0">سبب</button><button type="button" data-v="1">أثر</button></div></div>`).join('');
  else body=`<div class="opts">${shuffle(q.opts.map((o,i)=>i)).map(i=>`<button type="button" class="opt" data-i="${i}">${q.opts[i]}</button>`).join('')}</div>`;
  view(`<div class="split"><aside><img src="${t.img}" alt=""><p>${t.story}</p></aside>
  <div class="panel" id="qp"><small class="tag">${q.label} · ${n+1} من ${t.q.length}</small><h2>${q.text}</h2>${body}
  <p id="fb" role="status"></p><button class="btn" id="check" disabled>تحققي</button></div></div>`);
  const check=$('#check'),fb=$('#fb'),panel=$('#qp');let sel=new Set(),ans={};
  const clearFb=()=>{fb.className='';fb.textContent=''};
  $$('.opt').forEach(b=>b.onclick=()=>{const i=+b.dataset.i;clearFb();
    if(q.type==='one'){sel=new Set([i]);$$('.opt').forEach(x=>x.classList.toggle('sel',x===b))}
    else{sel.has(i)?sel.delete(i):sel.add(i);b.classList.toggle('sel')}
    check.disabled=!sel.size});
  $$('.pick button').forEach(b=>b.onclick=()=>{const r=b.closest('.row');clearFb();ans[r.dataset.i]=+b.dataset.v;
    r.querySelectorAll('button').forEach(x=>x.classList.toggle('sel',x===b));check.disabled=Object.keys(ans).length<q.items.length});
  let solved=false;
  check.onclick=()=>{
    if(solved) return n+1<t.q.length?question(t,n+1,score):idea(t,score);
    const ok=q.type==='one'?sel.has(q.a):q.type==='multi'?sel.size===q.a.length&&q.a.every(i=>sel.has(i)):q.items.every((it,i)=>ans[i]===it[1]);
    if(ok){solved=true;if(!tries)score++;fb.className='good';fb.textContent='أحسنتِ! إجابة صحيحة.';panel.classList.add('glow');
      $$('.opt,.pick button').forEach(b=>b.disabled=true);check.textContent=n+1<t.q.length?'السؤال التالي':'اقترحي حلّكِ'}
    else{tries++;fb.className='bad';fb.textContent='محاولة جميلة، جرّبي مرة أخرى. '+q.hint;check.disabled=true}
  };
}

function idea(t,score){
  view(`<div class="panel narrow"><small class="tag">${t.title}</small><h2>لو كنتِ صانعة التغيير، ما الحل الذي تقترحينه؟</h2>
  <form id="f"><label>فكرتكِ<textarea name="idea" required maxlength="600" rows="4"></textarea></label>
  <label>خطوة عملية تستطيعين تنفيذها داخل المدرسة<input name="step" required maxlength="200"></label>
  <button class="btn">إكمال المسار</button></form></div>`);
  $('#f').onsubmit=async e=>{e.preventDefault();const d=new FormData(e.target),i=d.get('idea').trim(),s=d.get('step').trim();if(!i||!s)return;
    S.tracks[t.id]={idea:i,step:s,score};await keep();done()===TRACKS.length?survey('post'):map()};
}

async function certificate(){
  await Promise.all(['400 40px Tajawal','700 40px Tajawal','700 90px Messiri'].map(f=>document.fonts.load(f,'صانعة التغيير')));
  const img=new Image();img.src=window.CERT_IMG;await img.decode();
  const c=document.createElement('canvas');c.width=2000;c.height=1414;const x=c.getContext('2d');
  x.fillStyle='#fbf8f0';x.fillRect(0,0,2000,1414);
  x.strokeStyle='#2f5d46';x.lineWidth=14;x.strokeRect(40,40,1920,1334);x.strokeStyle='#c9b48a';x.lineWidth=3;x.strokeRect(68,68,1864,1278);
  x.textAlign='center';x.direction='rtl';
  const T=(s,y,size,color,fam='Tajawal',w=400,max=1700)=>{do{x.font=`${w} ${size}px ${fam}`;size-=2}while(x.measureText(s).width>max&&size>20);x.fillStyle=color;x.fillText(s,1000,y)};
  T('معهد الرياض النموذجي المتوسط',150,42,'#5d6b60');
  T('صانعة التغيير',280,110,'#2f5d46','Messiri',700);
  T('تُمنح هذه الشهادة للطالبة',360,40,'#5d6b60');
  T(S.name,465,80,'#8a6d3b','Messiri',700);
  T(`${S.grade} · لإكمالها مسارات رحلة «صُنّاع التغيير» الأربعة`,540,38,'#333d35');
  x.drawImage(img,510,575,980,551);
  T('أنتِ الآن إحدى صانعات التغيير… لأن المستقبل يبدأ بخطوة منكِ',1200,40,'#2f5d46','Tajawal',700);
  T('إعداد النشاط الطلابي: أ. عزيزة الشهري | أ. غادة العتيبي',1270,32,'#5d6b60');
  T(new Date(S.createdAt).toLocaleDateString('ar-SA-u-ca-islamic-umalqura',{day:'numeric',month:'long',year:'numeric'}),1320,30,'#5d6b60');
  return c.toDataURL('image/png');
}

function download(url,name){const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove()}
async function finale(){
  const url=await certificate();
  view(`<div class="finale"><h2>أنتِ الآن إحدى صانعات التغيير… لأن المستقبل يبدأ بخطوة منكِ</h2>
  <img id="cert" src="${url}" alt="شهادة صانعة التغيير">
  <div class="actions"><button class="btn" id="dl">تحميل الشهادة</button><button class="btn alt" id="pr">طباعة</button><button class="btn alt" id="file">تنزيل ملف مشاركتي</button></div>
  <p class="sub">أرسلي ملف مشاركتكِ لمعلمة النشاط إذا شاركتِ من جهازكِ الخاص.</p>
  <button class="link" id="new">إنهاء وبدء مشاركة طالبة أخرى</button></div>`);
  $('#dl').onclick=()=>download(url,'شهادة صانعة التغيير.png');
  $('#pr').onclick=()=>print();
  $('#file').onclick=()=>{const u=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));download(u,`مشاركة ${S.name.replace(/[^\p{L}\p{N} ]/gu,'')}.json`);setTimeout(()=>URL.revokeObjectURL(u),2000)};
  $('#new').onclick=()=>{if(confirm('هل حمّلتِ شهادتكِ؟ ستبدأ مشاركة جديدة.')){sessionStorage.removeItem('snc_cur');S=null;home()}};
}

!S?home():!S.pre?survey('pre'):S.post?finale():map();
