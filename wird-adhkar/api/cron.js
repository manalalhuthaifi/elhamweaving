const webpush=require('web-push');const db=require('./_db');
const MSG={
morning:['☀ صباحكِ طمأنينة.. ابدئي يومكِ بذكر الله','🤍 دقائق مع الذكر تُنير يومكِ كله','☀ يومٌ جديد.. افتتحيه بـ «سبحان الله وبحمده»','🌿 قلبكِ يشتاق لذكر ربّه.. حان وقت أذكار الصباح','✨ بسم الله نبدأ.. وفي حفظه نمضي','☀ لا تتركي صباحكِ بلا ذكر، فهو حصنكِ بإذن الله','🤍 ﴿ألا بذكر الله تطمئن القلوب﴾'],
evening:['☾ ختمتِ يومكِ.. اختميه بذكرٍ يطمئن قلبكِ','🌙 مساؤكِ سكينة.. حان وقت أذكار المساء','✨ كما بدأتِ يومكِ بالذكر، اختميه به','🤍 دقائق قليلة تُهدّئ قلبكِ بعد يومٍ طويل','☾ «اللهم بك أمسينا».. ردّدي أذكار المساء','🌙 أودعي يومكِ عند الله بالذكر والدعاء','🤍 ﴿ألا بذكر الله تطمئن القلوب﴾']};
const HAW=['🌟 «لا حول ولا قوة إلا بالله» كنز من كنوز الجنة','🤍 لا حول ولا قوة إلا بالله.. ردّديها الآن','✨ قولي: لا حول ولا قوة إلا بالله، وارتاحي من همّكِ','🌿 لا حول ولا قوة إلا بالله العلي العظيم'];
const CROWN=['👑 تاج الذِّكر ينتظركِ.. مئة مرة «لا إله إلا الله وحده لا شريك له»','🤍 ردّدي الآن: لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير','👑 دقيقة واحدة تُكمل بها تاج ذكركِ اليوم','✨ لا تتركي قلبكِ بلا ذكر.. هل أكملتِ تاج الذِّكر؟','🌿 «سبحان الله وبحمده، سبحان الله العظيم» كلمتان خفيفتان على اللسان','👑 خذي نفسًا عميقًا وكمّلي تاج الذِّكر','🤍 كل مرة تذكرين فيها الله، يطمئن قلبكِ أكثر','🌟 «لا حول ولا قوة إلا بالله» كنز من كنوز الجنة.. ردّديها الآن','🤍 قولي: لا حول ولا قوة إلا بالله، وارتاحي من همّكِ'];
MSG.crown1=CROWN;MSG.crown2=CROWN.slice(2).concat(CROWN.slice(0,2));MSG.crown3=CROWN.slice(4).concat(CROWN.slice(0,4));
MSG.sleep=['☽ قبل أن تنامي.. اجعلي آخر كلماتكِ ذكرًا لله','🌙 آية الكرسي والتسبيح قبل النوم.. نومًا هانئًا بإذن الله','☽ «باسمك اللهم أموت وأحيا» حان وقت أذكار النوم','🤍 اختمي يومكِ بالذكر.. تصبحين على خير'];
const KINDS={morning:1,crown1:1,crown2:1,evening:1,crown3:1,sleep:1};
const pick=(k,day)=>{const a=MSG[k];return a[Math.floor(Date.parse(day)/86400000)%a.length]};
const WINDOW=20;
function local(tz){const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).formatToParts(new Date()).map(x=>[x.type,x.value]));return{day:p.year+'-'+p.month+'-'+p.day,min:(+p.hour%24)*60+ +p.minute};}
module.exports=async(req,res)=>{
 if(process.env.CRON_SECRET&&req.headers.authorization!=='Bearer '+process.env.CRON_SECRET)return res.status(401).end();
 webpush.setVapidDetails(process.env.VAPID_SUBJECT,process.env.VAPID_PUBLIC_KEY,process.env.VAPID_PRIVATE_KEY);
 let rows;try{rows=await db.all()}catch{return res.status(500).json({error:'db'})}
 let sent=0,removed=0;
 await Promise.all(rows.map(async r=>{
  const {day,min}=local(r.tz||'Asia/Riyadh');const last={...(r.last_sent||{})};let changed=false;
  for(const k of Object.keys(KINDS)){
   const t=r.times&&r.times[k];if(!t||last[k]===day)continue;
   const [h,m]=t.split(':').map(Number);const at=h*60+m;
   if(min>=at&&min<at+WINDOW){
    try{await webpush.sendNotification(r.sub,JSON.stringify({title:'وِرد 🤍',body:pick(k,day),url:'/'}),{TTL:3600,urgency:'high'});last[k]=day;changed=true;sent++;}
    catch(e){if(e.statusCode===404||e.statusCode===410){await db.drop(r.endpoint);removed++;return;}}
   }
  }
  for(const [tk,lk,arr,tag] of [['intervalHaw','ivh',HAW,'haw'],['intervalCrown','ivc',CROWN,'crown']]){
   const iv=r.times&&r.times[tk];if(!iv||!iv.every)continue;
   const f=iv.from.split(':').map(Number),e=iv.to.split(':').map(Number),from=f[0]*60+f[1],to=e[0]*60+e[1];
   if(min<from||min>to)continue;
   const idx=Math.floor((min-from)/iv.every),key=day+'#'+idx;
   if(last[lk]===key)continue;
   try{await webpush.sendNotification(r.sub,JSON.stringify({title:'وِرد 🤍',body:arr[(idx+Math.floor(Date.parse(day)/86400000))%arr.length],url:'/',tag:'iv-'+tag}),{TTL:600,urgency:'high'});last[lk]=key;changed=true;sent++;}
   catch(e){if(e.statusCode===404||e.statusCode===410){await db.drop(r.endpoint);removed++;return;}}
  }
  if(changed)await db.setSent(r.endpoint,last);
 }));
 res.status(200).json({ok:true,subs:rows.length,sent,removed});
};
