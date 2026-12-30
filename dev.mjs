import {createServer} from 'node:http';
import worker from './dist/server/index.js';
const port=Number(process.env.PORT||3000);
createServer(async(req,res)=>{
  try{
    const request=new Request('http://localhost:'+port+req.url,{method:req.method});
    const response=await worker.fetch(request,process.env);
    res.writeHead(response.status,Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  }catch{res.writeHead(500,{'Content-Type':'application/json'});res.end(JSON.stringify({error:'Local preview failed.'}))}
}).listen(port,'0.0.0.0',()=>console.log('Fieldwork preview on port '+port));
