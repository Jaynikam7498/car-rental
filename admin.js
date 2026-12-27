let B=[],S={},C=[];
const ST=['New Request','Payment Pending','Payment Verified','Confirmed','Vehicle Handed Over','Completed','Cancelled','Rejected'];
const ok=r=>{if(r.error){alert(r.error.message);throw r.error}return r.data};
$('login').onsubmit=async e=>{e.preventDefault();ok(await sb.auth.signInWithPassword({email:$('em').value,password:$('pw').value}));load()};
$('forgot').onclick=async()=>{ok(await sb.auth.resetPasswordForEmail($('em').value,{redirectTo:location.href}));alert('Check your email.')};
sb.auth.onAuthStateChange(async e=>{if(e=='PASSWORD_RECOVERY'){const password=prompt('New password');if(password)ok(await sb.auth.updateUser({password}))}});
$('out').onclick=async()=>{await sb.auth.signOut();location.reload()};
async function load(){
 B=ok(await sb.from('bookings').select('*,cars(name)').order('created_at',{ascending:false}));
 for(const b of B.filter(b=>b.purged&&(b.license||b.shot))){ok(await sb.storage.from('private').remove([b.license,b.shot].filter(Boolean)));ok(await sb.from('bookings').update({license:null,shot:null}).eq('id',b.id))}
 S=ok(await sb.from('settings').select('*').single());C=ok(await sb.from('cars').select('*'));
 $('login').hidden=true;$('app').hidden=false;draw();
 $('cars').innerHTML=C.map(c=>`<div class="card"><b>${esc(c.name)}</b> (${c.available?'available':'hidden'})<br>₹${c.r5} / ₹${c.r12} / ₹${c.r24}<button onclick="car(${c.id})">Edit name and rates</button><button class="alt" onclick="toggle(${c.id})">Show or hide</button><label>Photo<input type="file" accept="image/*" onchange="photo(this,${c.id})"></label></div>`).join('');
 $('set').innerHTML=['name','phone','whatsapp','upi','advance','cash','policy'].map(k=>`<label>${k}<input name="${k}" value="${esc(S[k])}"></label>`).join('')+`<label>Delete customer data after<select name="retention"><option value="10">10 days</option><option value="30">30 days</option></select></label><button>Save settings</button>`;
 $('set').retention.value=S.retention}
const shown=()=>{const q=$('q').value.toLowerCase(),d=+$('range').value,from=d==1?new Date().setHours(0,0,0,0):d?Date.now()-d*864e5:0;return B.filter(b=>new Date(b.created_at)>=from&&((b.name||'')+b.mobile).toLowerCase().includes(q))};
function draw(){const n=f=>B.filter(f).length,live=['Confirmed','Vehicle Handed Over','Completed'],today=new Date().toDateString();
 $('stats').innerHTML=Object.entries({'Total':B.length,'Today':n(b=>new Date(b.created_at).toDateString()==today),'Pending':n(b=>['New Request','Payment Pending','Payment Verified'].includes(b.status)),'Confirmed':n(b=>b.status=='Confirmed'),'Cancelled':n(b=>b.status=='Cancelled'),'Pending payments':n(b=>b.payment=='Pending Verification'),'Verified payments':n(b=>b.payment=='Verified'),'Revenue':'₹'+B.filter(b=>live.includes(b.status)).reduce((s,b)=>s+b.rent,0)}).map(([k,v])=>`<div class="card">${k}<br><b>${v}</b></div>`).join('');
 $('list').innerHTML=shown().map(b=>`<div class="card"><b>${b.code}</b> ${esc(b.name)}<br>${esc(b.mobile)} | WhatsApp ${esc(b.whatsapp)}<br>${esc(b.address)}<br>${esc(b.cars?.name)}, ${dur(b.hours)}<br>${dt(b.pickup_at)} to ${dt(b.return_at)}<br>Deposit: ${b.deposit=='bike'?esc(`2-Wheeler ${b.bike_no} ${b.bike_model} ${b.bike_owner}`):'₹'+b.cash}<br>Rent ₹${b.rent}, advance ₹${b.advance}, balance ₹${b.rent-b.advance}<br>Payment: ${b.payment}, UTR ${esc(b.utr)}<br>Terms accepted ${dt(b.terms_at)}
 ${b.shot?`<button class="alt" onclick="file('${b.id}','shot')">View screenshot</button>`:''}${b.license?`<button class="alt" onclick="file('${b.id}','license')">View licence</button>`:''}
 ${b.payment=='Pending Verification'?`<button onclick="up('${b.id}',{payment:'Verified',status:'Payment Verified'})">Money received: verify payment</button>`:''}
 <label>Status<select onchange="up('${b.id}',{status:this.value})">${ST.map(s=>`<option ${s==b.status?'selected':''}>${s}</option>`).join('')}</select></label>
 <label>Deposit status<select onchange="up('${b.id}',{deposit_status:this.value})">${['Not received','Held','Refunded','Deducted'].map(s=>`<option ${s==b.deposit_status?'selected':''}>${s}</option>`).join('')}</select></label>
 <button class="alt" onclick="edit('${b.id}')">Edit return time</button><button onclick="msg('${b.id}')">WhatsApp customer</button><button class="alt" onclick="receipt('${b.id}')">Receipt</button></div>`).join('')||'No bookings.'}
$('q').oninput=$('range').onchange=draw;
const get=id=>B.find(b=>b.id==id);
async function up(id,v){try{ok(await sb.from('bookings').update(v).eq('id',id))}finally{load()}}
async function file(id,k){location.href=ok(await sb.storage.from('private').createSignedUrl(get(id)[k],60)).signedUrl}
function edit(id){const v=prompt('New return (YYYY-MM-DD HH:MM). Adjust any extra charge separately.');if(v)up(id,{return_at:v.replace(' ','T')+':00+05:30'})}
function msg(id){const b=get(id),good=['Confirmed','Vehicle Handed Over'].includes(b.status)&&b.payment=='Verified';
 const t=good?`नमस्कार ${b.name} जी! 😊\n\nSELF-DRIVE RENTAL AMRAVATI में आपका हार्दिक स्वागत है।\n\nआपकी बुकिंग सफलतापूर्वक कन्फर्म हो गई है।\n\nआपकी बुकिंग की जानकारी:\n\nनाम: ${b.name}\n\nबुकिंग ID: ${b.code}\n\nबुकिंग अवधि: ${dur(b.hours)}\n\nगाड़ी लेने की तारीख: ${new Date(b.pickup_at).toLocaleDateString('en-IN')}\n\nगाड़ी लेने का समय: ${new Date(b.pickup_at).toLocaleTimeString('en-IN',{timeStyle:'short'})}\n\nवापसी की तारीख: ${new Date(b.return_at).toLocaleDateString('en-IN')}\n\nवापसी का समय: ${new Date(b.return_at).toLocaleTimeString('en-IN',{timeStyle:'short'})}\n\nबुकिंग एडवांस: ₹${b.advance}\n\nडिपॉजिट: ${b.deposit=='bike'?'2-Wheeler':'₹'+b.cash}\n\nहमारे साथ जुड़ने के लिए आपका बहुत-बहुत धन्यवाद!\n\nआपका सफर सुखद, सुरक्षित और आनंदमय हो। 🚗❤️\n\nशुभ यात्रा!\n\nSELF-DRIVE RENTAL AMRAVATI`:`Hello ${b.name}, regarding your booking ${b.code}:`;
 location.href=`https://wa.me/91${b.whatsapp}?text=${encodeURIComponent(t)}`}
function receipt(id){const b=get(id);if(b.payment!='Verified')return alert('Verify the payment first.');
 document.body.innerHTML=`<main><h1>${esc(S.name)}</h1><h2>Receipt ${b.code}</h2><p>${esc(b.name)}<br>Advance received: ₹${b.advance}<br>UTR: ${esc(b.utr)}<br>Rent: ₹${b.rent}<br>Security deposit: ${b.deposit=='bike'?'2-Wheeler':'₹'+b.cash} (${b.deposit_status})</p><button onclick="print()">Print / Save PDF</button><button onclick="location.reload()">Back</button></main>`}
$('csv').onclick=()=>{const k=['code','created_at','name','mobile','pickup_at','return_at','hours','deposit','deposit_status','rent','advance','utr','payment','status'];
 const q=v=>'"'+String(v??'').replace(/^[=+\-@]/,"'$&").replace(/"/g,'""')+'"';
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+[k,...shown().map(b=>k.map(x=>b[x]))].map(r=>r.map(q).join()).join('\n')],{type:'text/csv'}));a.download='bookings.csv';a.click()};
async function car(id){const c=C.find(c=>c.id==id)||{},v={};for(const[k,l]of[['name','Car name'],['r5','5 hour rate'],['r12','12 hour rate'],['r24','24 hour rate']]){const x=prompt(l,c[k]??'');if(!x)return;v[k]=x}ok(await(id?sb.from('cars').update(v).eq('id',id):sb.from('cars').insert(v)));load()}
$('addcar').onclick=()=>car();
async function toggle(id){ok(await sb.from('cars').update({available:!C.find(c=>c.id==id).available}).eq('id',id));load()}
async function put(file){const p=crypto.randomUUID()+'.'+file.name.split('.').pop();ok(await sb.storage.from('media').upload(p,file));return p}
async function photo(i,id){ok(await sb.from('cars').update({photo:await put(i.files[0])}).eq('id',id));load()}
$('qr').onchange=async e=>{ok(await sb.from('settings').update({qr:await put(e.target.files[0])}).eq('id',1));alert('QR saved');load()};
$('set').onsubmit=async e=>{e.preventDefault();ok(await sb.from('settings').update(Object.fromEntries(new FormData(e.target))).eq('id',1));alert('Saved');load()};
sb.auth.getSession().then(r=>r.data.session&&load());
