import assert from 'node:assert/strict';import fs from 'node:fs';import worker from '../dist/server/index.js';
const values=new Map();let rev=0;
const BUCKET={
 async get(k){const row=values.get(k);return row?{etag:row.etag,json:async()=>JSON.parse(row.v),body:row.v}:null;},
 async put(k,v,{onlyIf}={}){const row=values.get(k);if(onlyIf&&(row?row.etag!==onlyIf.etagMatches:onlyIf.etagDoesNotMatch!=='*'))return null;const etag=String(++rev);values.set(k,{etag,v});return {etag};},
 async head(k){return values.get(k);}, async delete(k){values.delete(k);}
};
const url='https://dinesh-dev-studio.fluffybrine128.chatgpt.site';
const invoke=(path,method='GET',body,who='none',more={})=>worker.fetch(new Request(url+path,{method,body,headers:{origin:url,...(who==='none'?{}:{'oai-authenticated-user-id':'local-test','oai-authenticated-user-email':who==='owner'?'dineshdodhabhate@gmail.com':'visitor@example.com'}),...(typeof body==='string'?{'Content-Type':'application/json'}:{}),...more}}),{BUCKET});
const update=(body,who,more)=>invoke('/api/profile','POST',JSON.stringify(body),who,more);
const read=async (who)=>(await invoke('/api/profile','GET',undefined,who)).json();
assert.equal((await read()).owner,false);assert.equal((await read('visitor')).owner,false);assert.equal((await read('owner')).owner,true);
const sample={action:'save-cert',id:'',title:'Practice certification',issuer:'Sample',issued:'2026-12',link:''};
assert.equal((await update(sample,'none')).status,403);
assert.equal((await update(sample,'visitor')).status,403);
assert.equal((await update(sample,'owner',{Origin:'https://example.com'})).status,403);
assert.equal((await update(sample,'owner')).status,200);
let id=(await read()).certs.find(c=>c.title===sample.title).id;
assert.equal((await update({...sample,id,title:'Updated'},'owner')).status,200);
assert.equal((await read()).certs.find(c=>c.id===id).title,'Updated');
assert.equal((await update({action:'delete-cert',id},'visitor')).status,403);
assert.equal((await update({action:'delete-cert',id},'owner')).status,200);
const profile={action:'links',github:'https://github.com/dineshdodhabhate',linkedin:'',instagram:'@my.handle',email:'dineshdodhabhate@gmail.com'};
assert.equal((await update({...profile,github:'https://example.com/evil'},'owner')).status,400);
assert.equal((await update(profile,'visitor')).status,403);
assert.equal((await update(profile,'owner')).status,200);
assert.equal((await read()).links.instagram,'https://www.instagram.com/my.handle/');
const pdf=fs.readFileSync(new URL('../public/Dinesh-Dodhabhate-Resume.pdf',import.meta.url));
assert.equal((await invoke('/api/resume','PUT',pdf,'visitor',{'Content-Type':'application/pdf'})).status,403);
assert.equal((await invoke('/api/resume','PUT','invalid','owner',{'Content-Type':'application/pdf'})).status,422);
assert.equal((await invoke('/api/resume','PUT',pdf,'owner',{'Content-Type':'application/pdf'})).status,200);
assert.equal((await read()).customResume,true);
assert.deepEqual(Buffer.from(await (await invoke('/Dinesh-Dodhabhate-Resume.pdf')).arrayBuffer()),pdf);
assert.equal((await invoke('/api/resume','DELETE',undefined,'visitor')).status,403);
assert.equal((await invoke('/api/resume','DELETE',undefined,'owner')).status,200);
assert.equal((await read()).customResume,false);
assert.match(await (await invoke('/')).text(),/SkyCast Pro/);
console.log('Passed: owner authorization, stranger rejection, origin checks, certification CRUD, link validation, PDF upload/download/reset and page delivery');
