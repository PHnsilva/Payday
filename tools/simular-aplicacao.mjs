import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { D1Journal } from '../src/persistencia/d1-journal.ts';
import { runSweep } from '../src/dominio/aplicacao.ts';
const sqlite = new DatabaseSync(':memory:');
sqlite.exec(readFileSync(new URL('../migrations/0001_journal.sql', import.meta.url), 'utf8'));
const wrap=(sql,args=[])=>({bind:(...values)=>wrap(sql,values),run:async()=>({success:true,meta:{changes:Number(sqlite.prepare(sql).run(...args).changes)}}),first:async()=>sqlite.prepare(sql).get(...args)||null});
const db={prepare:sql=>wrap(sql),batch:async statements=>{sqlite.exec('BEGIN IMMEDIATE');try{const results=[];for(const statement of statements)results.push(await statement.run());sqlite.exec('COMMIT');return results;}catch(e){sqlite.exec('ROLLBACK');throw e;}}};
const state={availableCents:200000,turboCapacityCents:50000,paymentInFlight:false};
const deposited=[];const results=new Map();
const bank={supportsIdempotentDeposit:true,snapshot:async()=>({...state,observedAt:Date.now()}),lookupDeposit:async key=>results.get(key)||{status:'not_found'},deposit:async intent=>{
  if(results.has(intent.key))return results.get(intent.key);
  state.availableCents-=intent.amountCents;if(intent.destination==='turbinado')state.turboCapacityCents-=intent.amountCents;
  const result={status:'confirmed',amountCents:intent.amountCents};results.set(intent.key,result);deposited.push({destination:intent.destination,amountCents:intent.amountCents});return result;
}};
try {
  const result=await runSweep({account:'ficticia',owner:crypto.randomUUID(),bank,journal:new D1Journal(db,Date.now),now:Date.now,newKey:()=>crypto.randomUUID()});
  console.log(JSON.stringify({mode:'SIMULAÇÃO LOCAL - sem rede e sem dados reais',result,deposited,finalWalletCents:state.availableCents},null,2));
}finally{sqlite.close();}
