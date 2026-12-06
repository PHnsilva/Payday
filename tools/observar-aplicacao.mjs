import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createStore} from '../src/integracao/windows-store.mjs';
import {refreshSession} from '../src/integracao/oauth-session.mjs';
import {ReadOnlyMcp} from '../src/integracao/mcp.mjs';
import {PicPayReadBank} from '../src/integracao/picpay-read.ts';
import {planSweep} from '../src/dominio/aplicacao.ts';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const directory=path.join(root,'work/picpay');
const config=JSON.parse(await fs.readFile(path.join(root,'config/picpay.json'),'utf8'));
const store=createStore(directory);
let lock;
try {
  // Mesmo mutex da CLI OAuth; preserva refresh token rotacionado entre processos.
  lock=await fs.open(path.join(directory,'refresh.lock'),'wx',0o600);
  let tokens;
  try{tokens=await refreshSession({config,store});}
  finally{await lock.close();lock=null;await fs.unlink(path.join(directory,'refresh.lock'));}
  const client=new ReadOnlyMcp(config,tokens.access_token);await client.initialize();
  const bank=new PicPayReadBank(client,Date.now,()=>false);
  const piggies=await bank.piggies();const snapshot=await bank.snapshot();
  const plan=planSweep(snapshot,Date.now());
  await store.save('observation',{snapshot,piggies,plan,checkedAt:new Date().toISOString()});
  console.log(JSON.stringify({mode:'observation_only',status:plan.status,...('reason' in plan?{reason:plan.reason}:{}),writesEnabled:false,stored:'Resultados protegidos por DPAPI; nenhum valor financeiro impresso.'}));
}catch(error){console.error(error?.code==='EEXIST'?'Outra renovação está em andamento.':error instanceof Error?error.message:'Falha de observação.');process.exitCode=1;}
