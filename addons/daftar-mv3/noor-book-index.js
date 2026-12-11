/* Lesson-level book indexes: exact PDF page per lesson, per ministry book.
   Live data from GitHub Pages (public, read-only, no secrets), cached in
   storage.local, bundled copy as final fallback. Data only, never code. */
(function(){'use strict';
const BASE='https://rouhous.github.io/noor-book-indexes/';
const CK='stnBookIndex:v1:';
const get=async k=>(await browser.storage.local.get(k))[k];
const set=k=>v=>browser.storage.local.set({[k]:v}).catch(()=>{});
async function fetchJSON(url){const r=await fetch(url,{cache:'no-store'});if(!r.ok)throw Error('index '+r.status);return r.json();}
async function bundled(file){const r=await fetch(browser.runtime.getURL('book-indexes/'+file));if(!r.ok)throw Error('bundled '+r.status);return r.json();}
async function manifest(){
 try{const m=await fetchJSON(BASE+'manifest.json');if(m&&Array.isArray(m.books)){set(CK+'manifest')(m);return m;}}catch(_){}
 const c=await get(CK+'manifest');if(c&&Array.isArray(c.books))return c;
 return bundled('manifest.json').catch(()=>null);
}
async function book(id){
 const m=await manifest();if(!m)return null;
 const e=m.books.find(b=>b.id===id);if(!e)return null;
 try{const d=await fetchJSON(BASE+e.file);if(d&&d.book===id&&Array.isArray(d.lessons)){set(CK+'book:'+id)(d);return d;}}catch(_){}
 const c=await get(CK+'book:'+id);if(c&&c.book===id)return c;
 return bundled(e.file).catch(()=>null);
}
const norm=s=>String(s||'').replace(/[ً-ْٰ]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\s+/g,' ').trim();
// Exact PDF page range for a unit/lesson in book `id`, or null (caller falls back to Gemini locate).
async function locate(id,unit,lesson,maxPages){
 const d=await book(id);if(!d)return null;
 const nu=norm(unit),nl=norm(lesson);if(!nl)return null;
 const ls=(d.lessons||[]).slice().sort((a,b)=>a.pdfpage-b.pdfpage);
 const un=(nu.match(/\d+/)||[])[0];
 const okU=L=>!un||String(L.unit||'')===un;
 const exact=ls.filter(L=>norm(L.title)===nl&&okU(L));
 const part=ls.filter(L=>{const t=norm(L.title);return (t.includes(nl)||nl.includes(t)&&t.length>4)&&okU(L);});
 const hit=exact.length?exact:part;
 if(hit.length!==1)return null; // ambiguous or missing: let the Gemini path decide
 const L=hit[0],max=maxPages||10;
 const next=ls.find(x=>x.pdfpage>L.pdfpage);
 const end=Math.min((next?next.pdfpage-1:L.pdfpage+max-1),L.pdfpage+max-1,d.pages||L.pdfpage+max-1);
 return {start:L.pdfpage,end,title:L.title,readable:d.readable!==false};
}
globalThis.NoorBookIndex={manifest,book,locate};
})();
