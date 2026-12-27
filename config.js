// Paste from Supabase > Project Settings > API. Never put the service_role key here.
const URL_='https://txdijjighdrmculwleuu.supabase.co', KEY_='sb_publishable_ZYBoSoAZqk9Ty8hpDzEqFQ_HFRvicpl';
const sb=supabase.createClient(URL_,KEY_);
const $=i=>document.getElementById(i);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const dt=s=>s?new Date(s).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'}):'';
const dur=h=>h<=24?h+' Hours':h/24+' Days';
const media=p=>sb.storage.from('media').getPublicUrl(p).data.publicUrl;
