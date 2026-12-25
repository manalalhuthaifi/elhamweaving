const db=require('./_db');
const okT=t=>t===null||(typeof t==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t));
const okTz=z=>{try{new Intl.DateTimeFormat('en',{timeZone:z});return true}catch{return false}};
module.exports=async(req,res)=>{
 if(req.method!=='POST')return res.status(405).json({error:'method'});
 try{
  const b=typeof req.body==='string'?JSON.parse(req.body):(req.body||{});
  const ep=b.sub&&b.sub.endpoint;
  if(typeof ep!=='string'||!ep.startsWith('https://')||ep.length>1000)return res.status(400).json({error:'sub'});
  if(b.action==='unsubscribe'){await db.remove(ep);return res.status(200).json({ok:true});}
  const t=b.times||{};
  if(!okT(t.morning??null)||!okT(t.evening??null))return res.status(400).json({error:'times'});
  const tz=okTz(b.tz)?b.tz:'Asia/Riyadh';
  await db.upsert({endpoint:ep,sub:b.sub,times:{morning:t.morning??null,evening:t.evening??null},tz,last_sent:{}});
  res.status(200).json({ok:true});
 }catch(e){res.status(500).json({error:'server'});}
};
