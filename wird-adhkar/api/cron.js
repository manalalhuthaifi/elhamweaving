const webpush=require('web-push');const db=require('./_db');
const KINDS={morning:'☀ حان وقت أذكار الصباح',evening:'☾ حان وقت أذكار المساء'};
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
    try{await webpush.sendNotification(r.sub,JSON.stringify({title:'وِرد',body:KINDS[k]+' — ابدئي وِردكِ الآن',url:'/'}),{TTL:3600,urgency:'high'});last[k]=day;changed=true;sent++;}
    catch(e){if(e.statusCode===404||e.statusCode===410){await db.remove(r.endpoint);removed++;return;}}
   }
  }
  if(changed)await db.setSent(r.endpoint,last);
 }));
 res.status(200).json({ok:true,subs:rows.length,sent,removed});
};
