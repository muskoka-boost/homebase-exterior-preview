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
 let inView=!('IntersectionObserver' in window);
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

// Load map tiles only when the service region is close to view.
document.addEventListener('DOMContentLoaded',()=>{
 const canvas=document.querySelector('#service-region-map');
 if(!canvas)return;
 const status=document.querySelector('.service-map-status');
 let started=false;
 function startMap(){
  if(started)return;started=true;
  const L=window.L;
  if(!L){status.textContent='Explore the area using the larger map link below.';return;}
  status.textContent='Loading the map…';
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const map=L.map(canvas,{scrollWheelZoom:false,zoomControl:false,minZoom:6,maxZoom:14,zoomAnimation:!reduced,fadeAnimation:!reduced,markerZoomAnimation:!reduced});
  L.control.zoom({position:'topright'}).addTo(map);
  map.attributionControl.setPrefix('<a href="https://leafletjs.com/" target="_blank" rel="noopener noreferrer">Leaflet</a>');
  const tiles=L.tileLayer(canvas.dataset.tiles,{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors'});
  tiles.once('tileload',()=>{status.hidden=true;});
  tiles.on('tileerror',()=>{status.hidden=false;status.textContent='Map not loading? Use the larger map link below.';});
  tiles.addTo(map);
  const pin=L.divIcon({className:'homebase-map-pin',html:'<span></span>',iconSize:[24,24],iconAnchor:[12,12]});
  L.marker([44.3894,-79.6903],{icon:pin,title:'Barrie — our home community',alt:'Barrie — our home community'}).addTo(map)
   .bindTooltip('Barrie',{permanent:true,direction:'right',offset:[14,0],className:'map-home-label'})
   .bindPopup('<strong>Barrie</strong><br>Our home community. Contact HomeBase to confirm your property’s coverage.');
  // Regional labels provide context; they do not draw an unverified service boundary.
  L.tooltip({permanent:true,direction:'center',className:'map-region-label',opacity:1}).setLatLng([44.62,-79.98]).setContent('SIMCOE COUNTY').addTo(map);
  L.tooltip({permanent:true,direction:'center',className:'map-region-label',opacity:1}).setLatLng([45.14,-79.43]).setContent('MUSKOKA').addTo(map);
  map.fitBounds([[44.18,-80.05],[45.38,-79.0]],{padding:[20,20],animate:false});
  if('ResizeObserver' in window)new ResizeObserver(()=>map.invalidateSize({pan:false})).observe(canvas);
 }
 if('IntersectionObserver' in window){
  const observer=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting)){observer.disconnect();startMap();}},{rootMargin:'100px'});
  observer.observe(canvas);
 }else startMap();
},{once:true});

// Keep contact actions within reach after the opening has scrolled away.
const contactDock=document.querySelector('.mobile-contact-dock');
if(contactDock&&'IntersectionObserver' in window){
 const primaryAction=document.querySelector('.hero-actions')||document.querySelector('.service-hero .button')||document.querySelector('main h1');
 const siteFooter=document.querySelector('footer');
 let openingPassed=false;
 let footerVisible=false;
 function updateContactDock(){contactDock.hidden=!openingPassed||footerVisible;}
 if(primaryAction){
  new IntersectionObserver(entries=>{openingPassed=entries[0].boundingClientRect.bottom<0;updateContactDock();},{threshold:0}).observe(primaryAction);
 }
 if(siteFooter){
  new IntersectionObserver(entries=>{footerVisible=entries[0].isIntersecting;updateContactDock();},{threshold:0}).observe(siteFooter);
 }
}
