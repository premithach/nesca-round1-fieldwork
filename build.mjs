import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises';
const assets=Object.fromEntries(await Promise.all(['index.html','style.css','app.js'].map(async name=>[name,await readFile(new URL('./'+name,import.meta.url),'utf8')])));
const core=await readFile(new URL('./core.mjs',import.meta.url),'utf8');
const worker=await readFile(new URL('./worker.mjs',import.meta.url),'utf8');
await mkdir(new URL("./dist/server/",import.meta.url),{recursive:true});
await writeFile(new URL('./dist/server/index.js',import.meta.url),core+'\nconst ASSETS='+JSON.stringify(assets)+';\n'+worker);
