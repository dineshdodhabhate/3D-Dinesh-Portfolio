'use strict';
const el=id=>document.getElementById(id);
const certs=el('cert-list'), tools=el('owner-tools'), status=el('cert-status');
const form=el('cert-form'), links=el('link-form'), resume=el('resume-form');
let editId='', busy=false;
const button=(label,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.className='cert-action';b.addEventListener('click',fn);return b;};
const line=(tag,v)=>{const n=document.createElement(tag);n.textContent=v;return n;};
function setLink(a,url){a.hidden=!url;if(url)a.href=url;else a.removeAttribute('href');}
function resetForm(){editId='';form.reset();form.querySelector('button[type=submit]').textContent='Save certification';}
function showCert(c,owner){
 const a=document.createElement('article');a.className='profile-card';a.append(line('h3',c.title));
 if(c.issuer)a.append(line('p',c.issuer));
 if(c.issued){const date=new Date(c.issued+'-01T00:00:00Z');a.append(line('p',new Intl.DateTimeFormat('en',{month:'long',year:'numeric',timeZone:'UTC'}).format(date)));}
 const controls=document.createElement('div');controls.className='link-row';
 if(c.link){const l=line('a','View credential');l.href=c.link;controls.append(l);}
 if(owner)controls.append(button('Edit',()=>{editId=c.id;for(const field of ['title','issuer','issued','link'])form.elements.namedItem(field).value=c[field];el('cert-box').open=true;form.querySelector('button[type=submit]').textContent='Update certification';form.elements.title.focus();}),
 button('Delete',()=>{if(confirm('Delete “'+c.title+'” from the portfolio?'))run(async()=>{await send({action:'delete-cert',id:c.id});if(editId===c.id)resetForm();},'Certification deleted.');}));
 a.append(controls);return a;
}
async function request(path,options){
 const response=await fetch(path,options);const data=await response.json();
 if(!response.ok)throw Error(data.error||'Could not save changes.');return data;
}
const send=data=>request('/api/profile',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
async function refresh(){
 const data=await request('/api/profile');
 certs.replaceChildren(...(data.certs.length?data.certs.map(c=>showCert(c,data.owner)):[line('p','No certifications listed yet.')]));
 tools.hidden=!data.owner;
 setLink(el('linkedin-link'),data.links.linkedin);
 setLink(el('instagram-link'),data.links.instagram);
 for(const a of document.querySelectorAll('[data-github]'))setLink(a,data.links.github);
 const email=el('email-link');email.hidden=!data.links.email;email.textContent=data.links.email;email.href='mailto:'+data.links.email;
 for(const [key,value] of Object.entries(data.links))links.elements.namedItem(key).value=value;
 el('resume-source').textContent=data.customResume?'Using your uploaded résumé.':'Using the included résumé.';
 el('resume-reset').hidden=!data.customResume;
}
async function run(fn,success){if(busy)return;busy=true;status.textContent='Saving…';try{await fn();await refresh();status.textContent=success;}catch(e){status.textContent=e.message;}finally{busy=false;}}
form.addEventListener('submit',e=>{e.preventDefault();const fields=Object.fromEntries(new FormData(form));run(async()=>{await send({action:'save-cert',id:editId,...fields});resetForm();},'Certification saved.');});
el('cert-cancel').addEventListener('click',resetForm);
links.addEventListener('submit',e=>{e.preventDefault();const fields=Object.fromEntries(new FormData(links));run(()=>send({action:'links',...fields}),'Links saved.');});
resume.addEventListener('submit',e=>{e.preventDefault();const file=resume.elements.pdf.files[0];if(!file)return;if(file.size>5*1024*1024){status.textContent='Choose a PDF smaller than 5 MB.';return;}run(async()=>{await request('/api/resume',{method:'PUT',headers:{'Content-Type':'application/pdf'},body:file});resume.reset();},'Résumé uploaded.');});
el('resume-reset').addEventListener('click',()=>{if(confirm('Restore the original résumé and remove the uploaded copy?'))run(()=>request('/api/resume',{method:'DELETE'}),'Included résumé restored.');});
refresh().catch(()=>{certs.replaceChildren(line('p','Certifications are temporarily unavailable. Please refresh.'));});
