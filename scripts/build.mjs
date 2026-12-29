import {readFile,mkdir,writeFile,copyFile,rm} from 'node:fs/promises';
const pages=[['index.html','text/html; charset=utf-8'],['style.css','text/css; charset=utf-8'],['scene.js','text/javascript; charset=utf-8'],['profile.js','text/javascript; charset=utf-8'],['payrollpro-dashboard.png','image/png',true],['jobs.png','image/png',true],['Dinesh-Dodhabhate-Resume.pdf','application/pdf',true]];
const assets={};for(const [file,type,binary=false] of pages)assets[file==='index.html'?'/':'/'+file]=[type,await readFile('public/'+file,binary?'base64':'utf8'),binary];assets['/index.html']=assets['/'];
await rm('dist',{recursive:true,force:true});await mkdir('dist/server',{recursive:true});await mkdir('dist/.openai',{recursive:true});
await writeFile('dist/server/index.js',await readFile('worker/logic.mjs','utf8')+'\nexport default app('+JSON.stringify(assets)+');\n');await copyFile('.openai/hosting.json','dist/.openai/hosting.json');
