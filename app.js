const T=[['गाड़ी को नुकसान होने पर','किराये के दौरान गाड़ी में किसी भी प्रकार की टूट-फूट या नुकसान होने पर ग्राहक को तुरंत सूचित करना होगा। मरम्मत की जिम्मेदारी वास्तविक नुकसान, बीमा शर्तों और लागू कानून के अनुसार तय होगी।'],['दुर्घटना या चोरी होने पर','दुर्घटना या चोरी होने पर ग्राहक को तुरंत वाहन मालिक और आवश्यकतानुसार पुलिस तथा बीमा कंपनी को सूचित करना होगा। जिम्मेदारी बीमा शर्तों और लागू कानून के अनुसार तय होगी।'],['समय पर गाड़ी वापस करना','ग्राहक को निर्धारित समय पर गाड़ी वापस करनी होगी। देरी होने पर पहले से घोषित अतिरिक्त शुल्क लागू होगा।'],['गाड़ी का गलत उपयोग करना मना है','नशे में गाड़ी चलाना, रेसिंग करना, अवैध गतिविधियों में उपयोग करना और बिना अनुमति किसी अन्य व्यक्ति को गाड़ी चलाने देना मना है।'],['सिक्योरिटी डिपॉजिट और रिफंड','गाड़ी वापस मिलने और जांच पूरी होने के बाद सिक्योरिटी डिपॉजिट वापस किया जाएगा। किसी भी कटौती का उचित विवरण ग्राहक को दिया जाएगा।']];
$('terms').innerHTML=T.map(t=>`<label class="card" style="display:block"><input type="checkbox" required><b>${t[0]}</b><br>${t[1]}</label>`).join('');
let cars=[],S={},f=$('f');
const hours=()=>+$('d').value||24*Math.max(2,+$('days').value||2);
const start=()=>new Date(f.date.value+'T'+f.time.value+':00+05:30');
function calc(){
 $('days').hidden=$('d').value!='0';const b=$('dep').value=='bike';$('bike').hidden=!b;
 ['bike_no','bike_model','bike_owner'].forEach(n=>f[n].required=b);
 const c=cars.find(c=>c.id==$('car').value),h=hours();if(!c)return;
 const rent=h==5?c.r5:h==12?c.r12:c.r24*h/24,s=start();
 $('sum').innerHTML=`${isNaN(s)?'Choose pickup date and time':`Pickup: ${dt(s)}<br>Return: <b>${dt(+s+h*36e5)}</b>`}<br>Rental: ₹${rent}<br>Advance now: ₹${S.advance}<br>Remaining rental: ₹${Math.max(0,rent-S.advance)}<br>Security deposit (refundable, separate): ${b?'2-Wheeler':'₹'+S.cash}`;
}
f.oninput=calc;
async function upload(file,id){if(!file)return null;const p=id+'/'+crypto.randomUUID()+'.'+file.name.split('.').pop();const{error}=await sb.storage.from('private').upload(p,file);if(error)throw error;return p}
f.onsubmit=async e=>{e.preventDefault();const btn=e.submitter;btn.disabled=true;
 try{const p=Object.fromEntries(new FormData(f));p.hours=hours();p.pickup=start().toISOString();
  p.license=await upload($('lic').files[0],'licence');
  const{data,error}=await sb.rpc('create_booking',{p});if(error)throw error;pay(data,p)}
 catch(x){alert(x.code=='23P01'?'This car is already booked for that time. Choose another time or car.':x.message);btn.disabled=false}};
function pay(b,p){f.hidden=true;const el=$('pay');el.hidden=false;
 const note=`New booking ${b.code}\nName: ${p.name}\nMobile: ${p.mobile}\nPickup: ${dt(b.pickup_at)}\nReturn: ${dt(b.return_at)}\nDuration: ${dur(p.hours)}\nDeposit: ${p.deposit=='bike'?'2-Wheeler':'₹'+S.cash}\nPayment: Pending Verification`;
 el.innerHTML=`<h2>Pay ₹${S.advance} for ${esc(b.code)}</h2>${S.qr?`<p>Scan with PhonePe or any UPI app:</p><img src="${media(S.qr)}" alt="PhonePe QR">`:'<p>QR code not added yet. Contact us to pay.</p>'}
 ${S.upi?`<a class="btn alt" href="upi://pay?pa=${encodeURIComponent(S.upi)}&pn=${encodeURIComponent(S.name)}&am=${S.advance}&cu=INR&tn=${b.code}">Pay using PhonePe / UPI app</a>`:''}
 <input id="utr" placeholder="UPI transaction reference (UTR)"><label>Payment screenshot<input id="shot" type="file" accept="image/*"></label><button id="send">Submit payment</button><p id="st">Payment status: not submitted</p>`;
 $('send').onclick=async()=>{const u=$('utr').value.trim(),file=$('shot').files[0];if(u.length<8||!file)return alert('Enter the UTR and attach the screenshot.');
  try{const path=await upload(file,'payment');const{error}=await sb.rpc('submit_payment',{bid:b.id,u,path});if(error)throw error;
  $('send').hidden=true;$('st').innerHTML=`Payment status: <b>Pending Verification</b>. Your booking is not confirmed yet.<a class="btn" href="https://wa.me/91${S.whatsapp}?text=${encodeURIComponent(note)}">Send details to owner on WhatsApp</a>`}catch(x){alert(x.message)}};
 el.scrollIntoView()}
(async()=>{const[a,c]=await Promise.all([sb.from('settings').select('*').single(),sb.from('cars').select('*').eq('available',true)]);
 if(a.error||c.error){$('cars').textContent='Could not load. Please call us.';return}
 S=a.data;cars=c.data;$('dep').options[1].text=`₹${S.cash} cash / online security deposit`;$('policy').textContent=S.policy;
 $('wa').href='https://wa.me/91'+S.whatsapp;$('call').href='tel:+91'+S.phone;$('call').textContent='Call '+S.phone;
 $('car').innerHTML=cars.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join('');
 $('cars').innerHTML=cars.map(c=>`<div class="card">${c.photo?`<img src="${media(c.photo)}" alt="">`:''}<b>${esc(c.name)}</b><br>5h ₹${c.r5}<br>12h ₹${c.r12}<br>24h ₹${c.r24}</div>`).join('')||'No cars listed yet.';calc()})();
