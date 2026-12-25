const base=()=>process.env.SUPABASE_URL.replace(/\/$/,'')+'/rest/v1/push_subs';
const hdr=()=>({apikey:process.env.SUPABASE_SERVICE_ROLE_KEY,Authorization:'Bearer '+process.env.SUPABASE_SERVICE_ROLE_KEY,'Content-Type':'application/json'});
exports.upsert=async row=>{const r=await fetch(base()+'?on_conflict=endpoint',{method:'POST',headers:{...hdr(),Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(row)});if(!r.ok)throw new Error('db '+r.status);};
exports.remove=async endpoint=>{await fetch(base()+'?endpoint=eq.'+encodeURIComponent(endpoint),{method:'DELETE',headers:hdr()});};
exports.all=async()=>{const r=await fetch(base()+'?select=*&limit=5000',{headers:hdr()});if(!r.ok)throw new Error('db '+r.status);return r.json();};
exports.setSent=async(endpoint,last_sent)=>{await fetch(base()+'?endpoint=eq.'+encodeURIComponent(endpoint),{method:'PATCH',headers:hdr(),body:JSON.stringify({last_sent})});};
