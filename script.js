const toggle=document.querySelector('.menu-toggle');
const nav=document.querySelector('#navigation');
function closeMenu(){toggle.setAttribute('aria-expanded','false');nav.classList.remove('open');}
toggle.addEventListener('click',()=>{const open=toggle.getAttribute('aria-expanded')!=='true';toggle.setAttribute('aria-expanded',String(open));nav.classList.toggle('open',open);});
nav.addEventListener('click',event=>{if(event.target.closest('a'))closeMenu();});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&nav.classList.contains('open')){closeMenu();toggle.focus();}});
window.matchMedia('(min-width:1101px)').addEventListener('change',event=>{if(event.matches)closeMenu();});
document.querySelector('#year').textContent=new Date().getFullYear();
const heroVideo=document.querySelector('#hero-video');
if(heroVideo){
 const videoToggle=document.querySelector('#hero-video-toggle');
 const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
 let manuallyPaused=false;
 let inView=true;
 heroVideo.muted=true;
 function updateVideoButton(){
  videoToggle.textContent=heroVideo.paused?'Play video':'Pause video';
  videoToggle.setAttribute('aria-label',heroVideo.paused?'Play hero video':'Pause hero video');
 }
 async function playHeroVideo(){
  if(!heroVideo.getAttribute('src'))heroVideo.src=heroVideo.dataset.src;
  try{await heroVideo.play();}catch{updateVideoButton();}
 }
 function resumeAutomatically(){if(!reducedMotion.matches&&!manuallyPaused&&inView&&!document.hidden)playHeroVideo();}
 heroVideo.addEventListener('play',updateVideoButton);
 heroVideo.addEventListener('pause',updateVideoButton);
 heroVideo.addEventListener('error',()=>{
  // Restore the original still if loading fails; never leave a broken player.
  heroVideo.removeAttribute('src');heroVideo.load();videoToggle.hidden=true;
 });
 videoToggle.addEventListener('click',()=>{
  if(heroVideo.paused){manuallyPaused=false;playHeroVideo();}
  else{manuallyPaused=true;heroVideo.pause();}
 });
 reducedMotion.addEventListener('change',()=>{if(reducedMotion.matches)heroVideo.pause();else resumeAutomatically();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)heroVideo.pause();else resumeAutomatically();});
 if('IntersectionObserver' in window){
  const observer=new IntersectionObserver(entries=>{inView=entries[0].isIntersecting;if(inView)resumeAutomatically();else heroVideo.pause();},{threshold:0.05});
  observer.observe(heroVideo);
 }
 videoToggle.hidden=false;
 resumeAutomatically();
}
const form=document.querySelector('#quote-form');
if(form){
 const feedback=document.querySelector('#form-feedback');
 const submit=form.querySelector('[type="submit"]');
 const choices=[...form.querySelectorAll('[name="services"]')];
 const selected=new URLSearchParams(location.search).get('service');
 choices.forEach(input=>{if(input.value===selected)input.checked=true;});
 const contactOptions=[...form.querySelectorAll('[name="contactMethod"]')];
 const contactFields=[...form.querySelectorAll('[data-contact-field]')];
 function updateContactFields(){
  const method=form.querySelector('[name="contactMethod"]:checked').value;
  contactFields.forEach(label=>{const active=label.dataset.contactField===method;label.hidden=!active;const input=label.querySelector('input');input.disabled=!active;input.required=active;});
 }
 contactOptions.forEach(input=>input.addEventListener('change',updateContactFields));
 updateContactFields();
 if(new URLSearchParams(location.search).get('type')==='commercial'){
  form.elements.enquiryType.value='commercial';
  document.querySelector('[data-quote-intro]').textContent='Tell us about your business property and window-cleaning needs. We’ll get in touch using your preferred contact method to discuss a free, no-obligation quote.';
 }
 let requestId=crypto.randomUUID();
 let previousPayload='';
 function servicesValid(){const valid=choices.some(input=>input.checked);choices[0].setCustomValidity(valid?'':'Please choose at least one service.');return valid;}
 choices.forEach(input=>input.addEventListener('change',servicesValid));
 // Set the native constraint before the browser's form validation runs.
 servicesValid();
 Promise.resolve({ok:false}).then(response=>response.ok?response.json():null).then(status=>{
  if(status?.ready){const notice=document.querySelector('#form-availability');notice.textContent='Free, no-obligation quotes. We’ll contact you to discuss your property.';notice.classList.add('ready');}
 }).catch(()=>{});
 form.addEventListener('submit',async event=>{
  event.preventDefault();
  if(!servicesValid()||!form.reportValidity())return;
  if(document.querySelector('meta[name="homebase-preview"]')){feedback.textContent="This form is a preview. Your request has not been sent or saved. Please call 705-305-0565 or email Info@homebaseexterior.com.";feedback.classList.add('error');feedback.focus();return;}
  const fields=new FormData(form);
  const payload={fullName:fields.get('fullName'),address:fields.get('address'),contactMethod:fields.get('contactMethod'),phone:fields.get('phone')||'',email:fields.get('email')||'',enquiryType:fields.get('enquiryType'),services:fields.getAll('services'),message:fields.get('message'),companyWebsite:fields.get('companyWebsite'),consent:fields.get('consent')==='on'};
  const signature=JSON.stringify(payload);
  if(previousPayload&&previousPayload!==signature)requestId=crypto.randomUUID();
  previousPayload=signature;
  submit.disabled=true;submit.textContent='Sending your request…';feedback.textContent='';feedback.className='form-feedback';
  try{
   const response=await fetch('/api/quote',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...payload,requestId}),signal:AbortSignal.timeout(20000)});
   const result=await response.json();
   if(!response.ok)throw new Error(result.message||'Your request could not be sent. Please try again or call 705-305-0565.');
   feedback.textContent='Your request has been sent to HomeBase. We’ll contact you to arrange your quote.';
   feedback.classList.add('success');form.reset();updateContactFields();servicesValid();if(new URLSearchParams(location.search).get('type')==='commercial')form.elements.enquiryType.value='commercial';requestId=crypto.randomUUID();previousPayload='';
  }catch(error){
   feedback.textContent=error.name==='TimeoutError'?'We could not confirm your request. Please retry with the same details, or call 705-305-0565.':error.message==='Failed to fetch'?'Your request could not be sent. Check your connection and try again, or call 705-305-0565.':error.message;
   feedback.classList.add('error');
  }finally{submit.disabled=false;submit.textContent='Request my free quote';feedback.focus();}
 });
}
