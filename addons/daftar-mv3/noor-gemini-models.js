/* Shared model selection for preparation, activities and SCORM.
 * Never pass Gemini keys to Noor's page, URL or diagnostics.
 * Retry only explicit HTTP 503 model-overload responses with capped exponential backoff.
 * Never retry 429, authorization, timeout or network failures automatically.
 * Retry happens BEFORE any Noor save/publish action; the publishing state machine remains independent.
 */
(function(global){'use strict';
 const API='https://generativelanguage.googleapis.com/v1beta';
 const SUPPORTED=['gemini-3.5-flash-lite','gemini-3.1-flash-lite'];
 const DEFAULT=SUPPORTED[0];
 function safeError(status){
   if(status===401||status===403)return 'رفضت Google مفتاح Gemini أو صلاحيات مشروعه ('+status+'). افتح إعداد مفتاح المعلم للتحقق.';
   if(status===402)return 'خدمة Gemini تتطلب رصيدًا أو إعداد فواتير لهذا المشروع (402).';
   if(status===429)return 'تجاوز النموذج الأساسي حد الطلبات أو الحصة (429)، وتمت تجربة النموذج الاحتياطي تلقائيًا إن كان متاحًا.';
   if(status===400)return 'رفض Gemini صيغة الطلب أو إعداداته (400). لم يُنشر أي نشاط.';
   if(status===404)return 'النموذج المحدد غير متاح لهذا المفتاح (404).';
   if(status===503)return 'خدمة Gemini مزدحمة حاليًا (HTTP 503). جرّبت الإضافة محاولات قصيرة ونموذجًا بديلًا إن توفر، وأبقت العملية قابلة للاستئناف دون حفظ أي نشاط.';
   if(status>=500)return 'خدمة Gemini غير متاحة حاليًا (HTTP '+status+'). لم نُكرر الطلب.';
   return 'تعذر الاتصال بـ Gemini (HTTP '+status+').';
 }
 async function jsonFetch(url,key,body,timeoutMs){
   let response;
   try{
     response=await fetch(url,{method:body===undefined?'GET':'POST',
       headers:{'x-goog-api-key':key,'Content-Type':'application/json'},
       ...(body===undefined?{}:{body:JSON.stringify(body)}),
       cache:'no-store',signal:AbortSignal.timeout(timeoutMs)});
   }catch(e){
     throw Error(e?.name==='TimeoutError'||e?.name==='AbortError'?'انتهت مهلة الاتصال بـ Gemini؛ لم نُكرر التوليد.':'تعذر الاتصال بـ Gemini؛ يمكنك إعادة المحاولة دون نشر مكرر.');
   }
   let data={};
   try{data=await response.json()}catch(_){}
   return {status:response.status,ok:response.ok,data};
 }
 async function available(key){
   const found=new Set();
   let pageToken='';
   // The API is paginated. Model visibility is not proof of generation entitlement.
   for(let i=0;i<5;i++){
     const query=new URLSearchParams({pageSize:'100'});
     if(pageToken)query.set('pageToken',pageToken);
     const r=await jsonFetch(API+'/models?'+query.toString(),key,undefined,20000);
     if(!r.ok)throw Error(safeError(r.status));
     for(const m of (Array.isArray(r.data.models)?r.data.models:[])){
       const name=String(m?.name||'').replace(/^models\//,'');
       if(SUPPORTED.includes(name)&&Array.isArray(m.supportedGenerationMethods)&&m.supportedGenerationMethods.includes('generateContent'))found.add(name);
     }
     pageToken=String(r.data.nextPageToken||'');
     if(!pageToken)break;
   }
   return SUPPORTED.filter(m=>found.has(m));
 }
 async function generate(key,body,opts={}){
   if(typeof key!=='string'||key.length<20)throw Error('احفظ مفتاح Gemini الخاص بالمعلم أولًا.');
   let discovered=[];
   try{discovered=await available(key);}
   catch(error){
     // A transient quota/rate-limit on the model-list endpoint must not
     // prevent a direct attempt with the configured primary and fallback.
     const message=String(error?.message||error);
     if(!/429|HTTP 5\d\d|غير متاحة حاليًا|تعذر الاتصال/.test(message))throw error;
     discovered=SUPPORTED.slice();
   }
   if(!discovered.length)throw Error('لا يعرض مشروع Google نموذجًا حديثًا من Gemini Flash-Lite قادرًا على التوليد. تحقق من المشروع والمفتاح في AI Studio.');
   // A saved 2.5 preference is no longer used: some new projects see it but get 404.
   const preferred=SUPPORTED.includes(opts.preferred)?opts.preferred:DEFAULT;
   const sequence=[preferred,...SUPPORTED].filter((name,index,all)=>discovered.includes(name)&&all.indexOf(name)===index);
   const failures=[];
   let overloaded=false,quotaLimited=false;
   const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
   for(const model of sequence){
     // At most two requests per model: first try, then one retry after delay.
     // An explicit 503 carries no generated response; never retry ambiguous timeouts.
     for(let attempt=0;attempt<2;attempt++){
       const r=await jsonFetch(API+'/models/'+model+':generateContent',key,body,opts.timeoutMs||90000);
       if(r.ok)return {model,data:r.data};
       if(r.status===404){failures.push(model);break;}
       if(r.status===429){
         // Quota/rate limit can be model-specific. Do not repeat the exhausted
         // model; move immediately to the next configured lower-tier model.
         quotaLimited=true;failures.push(model);break;
       }
       if(r.status===503){
         overloaded=true;
         if(attempt===0){await sleep(1800+Math.floor(Math.random()*500));continue;}
         break; // Try another discovered Lite model only after bounded backoff.
       }
       if([500,502,504].includes(r.status)){
         overloaded=true;failures.push(model);break;
       }
       // Permission and invalid-request failures are not solved by switching models.
       throw Error(safeError(r.status));
     }
   }
   if(quotaLimited)throw Error(safeError(429));
   if(overloaded)throw Error(safeError(503));
   throw Error('نماذج Gemini Flash-Lite غير متاحة للتوليد بهذا المفتاح ('+failures.join('، ')+'). قد تظهر في قائمة Google رغم تقييد الاستخدام. جرّب مفتاح مشروع يدعم النماذج الحديثة.');
 }
 global.NoorGeminiModels=Object.freeze({generate,available,DEFAULT,safeError});
})(globalThis);
