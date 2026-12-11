// Privacy-conscious real-user Core Web Vitals. No identifiers, query strings, IPs or referrers.
// Load measurement logic only after explicit analytics consent and keep this path outside critical render.
const names=new Set(['LCP','INP','CLS']);
let started=false;
const consent=()=>{
 try{return ['accepted','all'].includes(localStorage.getItem('ro_analytics_consent'));}
 catch{return false;}
};
const device=()=>{
 if(typeof navigator==='undefined')return 'unknown';
 if(/tablet|ipad/i.test(navigator.userAgent))return 'tablet';
 return /mobile|iphone|android/i.test(navigator.userAgent)?'mobile':'desktop';
};
function sendMetric(metric,path,language){
 if(!consent()||!names.has(metric.name))return;
 const raw=Number(metric.value);
 if(!Number.isFinite(raw)||raw<0||raw>600000)return;
 const url=import.meta.env.VITE_SUPABASE_URL;
 const key=import.meta.env.VITE_SUPABASE_ANON_KEY;
 if(!url||!key)return;
 const value=metric.name==='CLS'?Number(raw.toFixed(4)):Math.round(raw);
 const payload={
  event_name:'web_vital_'+metric.name.toLowerCase(),
  page:path,
  device:device(),
  language,
  source:'web-vitals',
  metadata:{
   value,rating:metric.rating,
   navigation_type:String(metric.navigationType||'navigate').slice(0,32)
  }
 };
 // keepalive is needed for final LCP/CLS/INP callbacks fired while the tab becomes hidden.
 fetch(url.replace(/\/$/,'')+'/rest/v1/analytics_events',{
  method:'POST',keepalive:true,credentials:'omit',
  headers:{apikey:key,'Content-Type':'application/json','Prefer':'return=minimal'},
  body:JSON.stringify(payload)
 }).catch(()=>{});
}
async function loadVitals(){
 if(started||!consent())return;
 started=true;
 try{
  const {onLCP,onINP,onCLS}=await import('web-vitals/attribution');
  const path=location.pathname.slice(0,240);
  const language=(document.documentElement.lang||'es').slice(0,5);
  const report=metric=>sendMetric(metric,path,language);
  onLCP(report);
  onINP(report);
  onCLS(report);
 }catch{
  started=false;
 }
}
export function startCoreWebVitals(){
 if(typeof window==='undefined')return()=>{};
 const onChange=()=>{if(consent())void loadVitals();};
 window.addEventListener('ro:analytics-consent',onChange);
 if(consent()){
  if('requestIdleCallback' in window){
   window.requestIdleCallback(()=>{void loadVitals();},{timeout:1200});
  }else{
   void loadVitals();
  }
 }
 return()=>window.removeEventListener('ro:analytics-consent',onChange);
}
