const app=document.getElementById('app');let priv=null;
const $=s=>app.querySelector(s);
function gate(){
  const first=!Store.isSetup();
  app.innerHTML=`<form class="panel narrow scene" id="f"><h2>${first?'إعداد كلمة مرور الإدارة':'دخول الإدارة'}</h2>
  ${first?'<p>اختاري كلمة مرور من 8 خانات على الأقل واحفظيها؛ لا يمكن استعادتها.</p>':''}
  <label>كلمة المرور<input type="password" name="p" required minlength="${first?8:1}"></label>
  ${first?'<label>تأكيد كلمة المرور<input type="password" name="p2" required></label>':''}
  <p id="fb" role="status"></p><button class="btn">${first?'حفظ':'دخول'}</button></form>`;
  $('#f').onsubmit=async e=>{e.preventDefault();const d=new FormData(e.target),p=d.get('p'),fb=$('#fb');fb.className='bad';
    if(first&&p!==d.get('p2'))return fb.textContent='كلمتا المرور غير متطابقتين';
    try{if(first)await Store.setup(p);priv=await Store.unlock(p);dash()}catch(err){fb.textContent='كلمة المرور غير صحيحة'}};
}
const nDone=r=>TRACKS.filter(t=>r.tracks[t.id]).length;
const avg=a=>a&&a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
const fmt=v=>v==null?'—':v.toFixed(2);
async function dash(){
  const R=await Store.all(priv),stars=Store.stars();
  const rate=R.length?Math.round(R.reduce((a,r)=>a+nDone(r),0)/(R.length*TRACKS.length)*100):0;
  const both=R.filter(r=>r.pre&&r.post);
  const ideas=R.flatMap(r=>TRACKS.filter(t=>r.tracks[t.id]).map(t=>({r,t,d:r.tracks[t.id],key:r.id+':'+t.id})));
  app.innerHTML=`<div class="scene">
  <div class="stats"><div><b>${R.length}</b>المشاركات</div><div><b>${R.filter(r=>nDone(r)===4).length}</b>أكملن الرحلة</div><div><b>${rate}%</b>نسبة إكمال التحديات</div><div><b>${stars.size}</b>أفكار متميزة</div></div>
  <div class="actions"><button class="btn" id="xl">تصدير Excel</button><label class="btn alt">استيراد ملفات المشاركات<input type="file" id="imp" accept=".json" multiple hidden></label><button class="link" id="wipe">حذف كل البيانات</button><button class="link" id="out">خروج</button></div>
  <p id="msg" role="status"></p>
  <h2>أثر البرنامج (${both.length} أجبن على الاستبانتين)</h2>
  <div class="table"><table><tr><th>العبارة</th><th>قبلي</th><th>بعدي</th><th>الفرق</th></tr>${SURVEY.map((q,i)=>{const a=avg(both.map(r=>r.pre[i])),b=avg(both.map(r=>r.post[i]));return`<tr><td>${q}</td><td>${fmt(a)}</td><td>${fmt(b)}</td><td>${a==null?'—':(b-a>0?'+':'')+(b-a).toFixed(2)}</td></tr>`}).join('')}</table></div>
  <h2>المشاركات</h2>
  <div class="table"><table><tr><th>الاسم</th><th>الصف</th><th>المسارات المكتملة</th><th>التاريخ</th></tr>${R.map(r=>`<tr><td>${esc(r.name)}</td><td>${esc(r.grade)}</td><td>${nDone(r)} / 4</td><td>${new Date(r.createdAt).toLocaleDateString('ar-SA-u-ca-gregory')}</td></tr>`).join('')||'<tr><td colspan="4">لا توجد مشاركات بعد</td></tr>'}</table></div>
  <h2>الأفكار والحلول</h2>
  <label class="check"><input type="checkbox" id="only"> المتميزة فقط</label>
  <div class="ideas">${ideas.map(x=>`<article class="${stars.has(x.key)?'star':''}"><small>${x.t.title} · ${esc(x.r.name)} · ${esc(x.r.grade)}</small><p>${esc(x.d.idea)}</p><p><strong>الخطوة:</strong> ${esc(x.d.step)}</p><button class="link" data-k="${esc(x.key)}">${stars.has(x.key)?'★ متميزة':'☆ اختيار كمتميزة'}</button></article>`).join('')}</div></div>`;
  app.querySelectorAll('[data-k]').forEach(b=>b.onclick=async()=>{const y=scrollY;Store.star(b.dataset.k);await dash();scrollTo(0,y)});
  $('#only').onchange=e=>$('.ideas').classList.toggle('only',e.target.checked);
  $('#out').onclick=()=>{priv=null;gate()};
  $('#wipe').onclick=()=>{if(confirm('سيُحذف كل ما في هذا الجهاز من مشاركات نهائيًا. صدّري Excel أولًا. متابعة؟')){Store.clear();dash()}};
  $('#imp').onchange=async e=>{let ok=0,bad=0;const have=new Map((await Store.all(priv)).map(r=>[r.id,r.updatedAt]));
    for(const f of e.target.files){try{const r=clean(JSON.parse(await f.text()));if(!(have.get(r.id)>r.updatedAt)){const u=r.updatedAt;await Store.save(r);have.set(r.id,u)}ok++}catch(err){bad++}}
    await dash();$('#msg').textContent=`تم استيراد ${ok} ملف${bad?`، وتعذّر ${bad}`:''}`};
  $('#xl').onclick=()=>excel(R,ideas,stars);
}
function clean(o){
  const str=(v,n)=>{if(typeof v!=='string'||!v)throw 0;return v.slice(0,n)};
  const sv=a=>Array.isArray(a)&&a.length===SURVEY.length&&a.every(v=>v>=1&&v<=5)?a.map(Number):null;
  if(!/^[a-z0-9]{6,40}$/.test(o.id))throw 0;
  const tracks={};TRACKS.forEach(t=>{const d=o.tracks?.[t.id];if(d)tracks[t.id]={idea:str(d.idea,600),step:str(d.step,200),score:Number(d.score)||0}});
  return{id:o.id,name:str(o.name,60),grade:str(o.grade,30),createdAt:str(o.createdAt,30),updatedAt:str(o.updatedAt,30),pre:sv(o.pre),post:sv(o.post),tracks};
}
async function excel(R,ideas,stars){
  const wb=new ExcelJS.Workbook();
  const sheet=(name,cols,rows)=>{const s=wb.addWorksheet(name,{views:[{rightToLeft:true,state:'frozen',ySplit:1}]});
    s.columns=cols.map(([header,width])=>({header,width}));rows.forEach(r=>s.addRow(r));
    s.getRow(1).eachCell(c=>{c.font={bold:true,color:{argb:'FFFFFFFF'}};c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF2F5D46'}}});
    s.eachRow(r=>r.alignment={wrapText:true,vertical:'top',readingOrder:'rtl'})};
  sheet('المشاركات',[['الاسم',28],['الصف',18],['المسارات المكتملة',18],['نسبة الإكمال %',16],['إجابات صحيحة من أول محاولة',26],['متوسط القبلي',15],['متوسط البعدي',15],['التاريخ',16]],
    R.map(r=>[r.name,r.grade,nDone(r),nDone(r)*25,Object.values(r.tracks).reduce((a,d)=>a+d.score,0),avg(r.pre),avg(r.post),r.createdAt.slice(0,10)]));
  sheet('الأفكار',[['الاسم',28],['الصف',18],['المسار',22],['الفكرة',60],['الخطوة العملية',40],['متميزة',10]],
    ideas.map(x=>[x.r.name,x.r.grade,x.t.title,x.d.idea,x.d.step,stars.has(x.key)?'نعم':'']));
  sheet('الاستبانة',[['الاسم',28],['الصف',18],...SURVEY.flatMap((q,i)=>[[`ع${i+1} قبلي`,11],[`ع${i+1} بعدي`,11]])],
    R.map(r=>[r.name,r.grade,...SURVEY.flatMap((_,i)=>[r.pre?.[i]??'',r.post?.[i]??''])]));
  sheet('عبارات الاستبانة',[['الرمز',10],['العبارة',70]],SURVEY.map((q,i)=>[`ع${i+1}`,q]));
  const u=URL.createObjectURL(new Blob([await wb.xlsx.writeBuffer()]));
  const a=document.createElement('a');a.href=u;a.download='نتائج صناع التغيير.xlsx';a.click();setTimeout(()=>URL.revokeObjectURL(u),2000);
}
gate();
