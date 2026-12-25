const rpc=async(fn,args)=>{const k=process.env.SUPABASE_ANON_KEY;const r=await fetch(process.env.SUPABASE_URL.replace(/\/$/,'')+'/rest/v1/rpc/'+fn,{method:'POST',headers:{apikey:k,Authorization:'Bearer '+k,'Content-Type':'application/json'},body:JSON.stringify(args)});if(!r.ok)throw new Error(fn+' '+r.status);const t=await r.text();return t?JSON.parse(t):null;};
const S=()=>process.env.CRON_SECRET;
exports.upsert=row=>rpc('upsert_sub',{p_endpoint:row.endpoint,p_sub:row.sub,p_times:row.times,p_tz:row.tz});
exports.remove=endpoint=>rpc('remove_sub',{p_endpoint:endpoint});
exports.all=()=>rpc('all_subs',{p_secret:S()});
exports.setSent=(endpoint,last)=>rpc('set_sent',{p_secret:S(),p_endpoint:endpoint,p_last:last});
exports.drop=endpoint=>rpc('drop_sub',{p_secret:S(),p_endpoint:endpoint});
