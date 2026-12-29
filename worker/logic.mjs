const OWNER = 'dineshdodhabhate@gmail.com';
const ORIGIN = 'https://dinesh-dev-studio.fluffybrine128.chatgpt.site';
const STATE = 'studio-profile.json', RESUME = 'studio-resume.pdf', LIMIT = 5 * 1024 * 1024;
const start = {certs:[
 {id:'java-internship-2025',title:'Java Full Stack Internship Certificate',issuer:'Robowaves · 2025',issued:'',link:''},
 {id:'ncc-c-2025',title:'National Cadet Corps (NCC) C Certificate',issuer:'National Cadet Corps · 2025',issued:'',link:''}
],links:{
 github:'https://github.com/dineshdodhabhate',linkedin:'https://www.linkedin.com/in/dinesh-dodhabhate-006b6a284',
 instagram:'https://www.instagram.com/_dinesh_042_/',email:'dineshdodhabhate@gmail.com'}};
const base = {'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'self'"};
const json = (data,status=200)=>Response.json(data,{status,headers:{...base,'Cache-Control':'no-store'}});
const fail = (error,status)=>json({error},status);
const isOwner = req => Boolean(req.headers.get('oai-authenticated-user-id')?.trim()) && req.headers.get('oai-authenticated-user-email')?.trim().toLowerCase() === OWNER;
const text = (x,len) => {if(typeof x !== 'string' || x.length>len) throw Error('Check the field lengths.'); return x.trim();};
function httpsLink(value,hosts,kind) {
 let s=text(value,500); if(!s)return '';
 if(kind==='instagram'&&!s.includes('/')&&!s.includes(':')){s=s.replace(/^@/,''); if(!/^[a-zA-Z0-9._]{1,30}$/.test(s))throw Error('Enter a valid Instagram handle.');s='https://www.instagram.com/'+s+'/';}
 let u;try{u=new URL(s);}catch{throw Error('Enter a complete https:// link.');}
 if(u.protocol!=='https:'||u.username||u.password||(hosts&&!hosts.includes(u.hostname.toLowerCase()))||u.port)throw Error('Enter an HTTPS link for the correct service.');
 if(kind==='linkedin'&&!/^\/in\/[^/]+\/?$/.test(u.pathname))throw Error('Use a LinkedIn profile link.');
 if(kind==='instagram'&&!/^\/[a-zA-Z0-9._]{1,30}\/?$/.test(u.pathname))throw Error('Use an Instagram profile link.');
 if(kind==='github'&&!/^\/[^/]+\/?$/.test(u.pathname))throw Error('Use a GitHub profile link.');
 if(kind==='project'&&!/^\/[^/]+\/[^/]+\/?$/.test(u.pathname))throw Error('Use a GitHub repository link.');
 return u.href;
}
async function bounded(req,max){
 const reader=req.body?.getReader(); if(!reader)throw Error('Missing request body.');
 let length=0;const parts=[];for(;;){const {done,value}=await reader.read();if(done)break;length+=value.length;if(length>max){await reader.cancel();throw Error('This file or form is too large.');}parts.push(value);}
 const data=new Uint8Array(length);let i=0;for(const p of parts){data.set(p,i);i+=p.length;}return data;
}
function emailAddress(value){const s=text(value,180); if(!s)return '';const parts=s.split('@');if(parts.length!==2||!parts[0]||!parts[1].includes('.')||/\s/.test(s)||!Array.from(parts[0]).every(c=>/[a-zA-Z0-9.!#$%&'+/=_`{|}~-]/.test(c))||!Array.from(parts[1]).every(c=>/[a-zA-Z0-9.-]/.test(c)))throw Error('Enter a valid email address.');return s;}
const readState=async bucket=>{const record=await bucket.get(STATE);return {record,data:record?await record.json():structuredClone(start)};};
async function handle(request, env, assets){
 const url=new URL(request.url), p=url.pathname, m=request.method, bucket=env.BUCKET, owner=isOwner(request);
 if(p==='/api/profile' || p==='/api/resume'){
  if(m!=='GET'){
   if(!owner)return fail('Only the portfolio owner can make changes.',403);
   if(![url.origin,ORIGIN].includes(request.headers.get('Origin'))||request.headers.get('Sec-Fetch-Site')==='cross-site')return fail('Open the portfolio directly and try again.',403);
  }
  if(!bucket)return fail('Profile storage is unavailable. Try again later.',503);
  if(p==='/api/resume'){
   if(m==='DELETE'){await bucket.delete(RESUME);return json({ok:true});}
   if(m!=='PUT') return fail('Method not supported.',405);
   if(request.headers.get('Content-Type')!=='application/pdf')return fail('Choose a PDF file.',415);
   let bytes;try{bytes=await bounded(request,LIMIT);}catch(e){return fail(e.message,413);}
   const decoder=new TextDecoder();
   if(decoder.decode(bytes.subarray(0,5))!=='%PDF-' || !decoder.decode(bytes.subarray(Math.max(0,bytes.length-2048))).includes('%%EOF'))return fail('Choose a valid PDF file.',422);
   await bucket.put(RESUME,bytes,{httpMetadata:{contentType:'application/pdf'}});return json({ok:true});
  }
  const {record,data}=await readState(bucket);
  if(m==='GET')return json({...data,owner,customResume:!!(await bucket.head(RESUME))});
  if(m!=='POST')return fail('Method not supported.',405);
  if(request.headers.get('Content-Type')!=='application/json')return fail('Use the portfolio form.',415);
  try {
   const body=JSON.parse(new TextDecoder().decode(await bounded(request,8192)));
   if(body.action==='links'){
    data.links={github:httpsLink(body.github,['github.com'],'github'),linkedin:httpsLink(body.linkedin,['linkedin.com','www.linkedin.com'],'linkedin'),instagram:httpsLink(body.instagram,['instagram.com','www.instagram.com'],'instagram'),email:emailAddress(body.email)};
   }else if(body.action==='save-cert'){
    const title=text(body.title,120),issuer=text(body.issuer,120),issued=text(body.issued,7),link=httpsLink(body.link);
    if(!title)throw Error('A certification name is required.');
    if(issued&&!/^\d{4}-(0[1-9]|1[0-2])$/.test(issued))throw Error('Enter a valid month and year.');
    const i=data.certs.findIndex(c=>c.id===body.id);
    if(body.id&&i<0)return fail('That certification no longer exists.',404);
    const item={id:i>=0?body.id:crypto.randomUUID(),title,issuer,issued,link};
    if(i>=0)data.certs[i]=item;else {if(data.certs.length>=80)throw Error('Remove an old certification before adding another.'); data.certs.push(item);}
   }else if(body.action==='delete-cert'){
    if(!data.certs.some(c=>c.id===body.id))return fail('That certification no longer exists.',404);
    data.certs=data.certs.filter(c=>c.id!==body.id);
   }else return fail('Unknown update.',400);
  }catch(e){return fail(e.message,400);}
  const saved=await bucket.put(STATE,JSON.stringify(data),{onlyIf:record?{etagMatches:record.etag}:{etagDoesNotMatch:'*'},httpMetadata:{contentType:'application/json'}});
  return saved?json({ok:true}):fail('The portfolio changed. Reload the page and try again.',409);
 }
 if(m!=='GET'&&m!=='HEAD')return fail('Method not supported.',405);
 if(p==='/Dinesh-Dodhabhate-Resume.pdf'&&bucket){
  const custom=await bucket.get(RESUME);
  if(custom)return new Response(m==='GET'?custom.body:null,{headers:{...base,'Content-Type':'application/pdf','Content-Disposition':'attachment; filename="Dinesh-Dodhabhate-Resume.pdf"','Cache-Control':'no-store'}});
 }
 const asset=assets[p];if(!asset)return new Response('Not found',{status:404,headers:base});
 const [type,value,binary]=asset;const headers={...base,'Content-Type':type,'Cache-Control':'no-cache'};
 if(type==='application/pdf')headers['Content-Disposition']='attachment; filename="Dinesh-Dodhabhate-Resume.pdf"';
 return new Response(m==='HEAD'?null:binary?Uint8Array.from(atob(value),c=>c.charCodeAt(0)):value,{headers});
}
export const app = assets=>({async fetch(request,env) {try{return await handle(request,env,assets);}catch{return fail('Something went wrong. Please try again.',500);}}});
