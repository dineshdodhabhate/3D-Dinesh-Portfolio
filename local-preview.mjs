import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { app } from './worker/logic.mjs';

const pages = [
  ['index.html','text/html; charset=utf-8'],
  ['style.css','text/css; charset=utf-8'],
  ['profile.js','text/javascript; charset=utf-8'],
  ['scene.js','text/javascript; charset=utf-8'],
  ['payrollpro-dashboard.png','image/png',true],
  ['jobs.png','image/png',true],
  ['Dinesh-Dodhabhate-Resume.pdf','application/pdf',true],
];
const assets = {};
for (const [file,type,binary=false] of pages) {
  assets[file==='index.html'?'/':'/'+file] = [type,await readFile(new URL('public/'+file,import.meta.url),binary?'base64':'utf8'),binary];
}
assets['/index.html']=assets['/'];
// Local preview is deliberately read-only. Production editing uses
// authenticated ChatGPT Sites identity and R2 storage, not a browser flag.
const worker = app(assets);
const origin = 'http://127.0.0.1:8095';
const BUCKET = { async get(){return null;}, async head(){return null;} };
const server=createServer(async(req,res)=>{
  try {
    const url = new URL(req.url,origin);
    if(url.pathname==='/signin-with-chatgpt'){
      res.writeHead(403,{'Content-Type':'text/plain; charset=utf-8'});
      res.end('Owner editing is available on the hosted portfolio, not in this local read-only preview.');
      return;
    }
    if(!['GET','HEAD'].includes(req.method)){
      res.writeHead(403);res.end('Local preview is read-only.');return;
    }
    // Do not forward identity headers supplied by an untrusted local request.
    const response=await worker.fetch(new Request(origin+url.pathname+url.search,{method:req.method}),{BUCKET});
    res.writeHead(response.status,Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  }catch(err){res.writeHead(500);res.end('Preview error');console.error(err);}
});
server.on('error',e=>{console.error(e.message);process.exitCode=1;});
server.listen(8095,'127.0.0.1',()=>{
  console.log('Portfolio running at '+origin+'/');
  console.log('Keep this window open. Press Ctrl+C to stop.');
});
