import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planSweep, reaisToCents, runSweep } from '../src/dominio/aplicacao.ts';
const NOW=Date.UTC(2026,11,6,12);
const snapshot=(availableCents=200000,turboCapacityCents=50000)=>({availableCents,turboCapacityCents,paymentInFlight:false,observedAt:NOW});

function fixture(initial=snapshot()) {
  const state={...initial}; const submitted=[];const operations=new Map();let lock=null;let active=null;let id=0;
  const bank={supportsIdempotentDeposit:true,snapshot:async()=>({...state}),lookupDeposit:async key=>operations.get(key)||{status:'not_found'},deposit:async intent=>{
    if(operations.has(intent.key))return operations.get(intent.key);
    submitted.push({...intent});state.availableCents-=intent.amountCents;
    if(intent.destination==='turbinado')state.turboCapacityCents-=intent.amountCents;
    const result={status:'confirmed',amountCents:intent.amountCents};operations.set(intent.key,result);return result;
  }};
  const journal={claim:async(account,owner)=>{if(lock)return false;lock=owner;return true;},owns:async(account,owner)=>lock===owner,active:async()=>active,prepare:async(account,owner,intent)=>{assert.equal(lock,owner);assert.equal(active,null);active={...intent};},confirm:async(account,owner,key)=>{assert.equal(lock,owner);assert.equal(active.key,key);active=null;},release:async(account,owner)=>{if(lock===owner)lock=null;}};
  const run=()=>runSweep({account:'conta-ficticia',owner:'worker-'+ ++id,bank,journal,now:()=>NOW,newKey:()=>`operacao-${id}-${submitted.length}`});
  return {state,submitted,operations,bank,journal,run};
}
test('conversão monetária não usa multiplicação com arredondamento binário',()=>{
  assert.equal(reaisToCents('0.29'),29);assert.equal(reaisToCents(10.1),1010);
  for(const invalid of ['1.001','R$ 1,00','1e2',NaN,Infinity,-1,'90071992547409.92'])assert.throws(()=>reaisToCents(invalid));
});
test('capacidade parcial divide na prioridade correta e confere carteira zerada',async()=>{
  const f=fixture();assert.equal((await f.run()).status,'zero');assert.deepEqual(f.submitted.map(x=>[x.destination,x.amountCents]),[['turbinado',50000],['cartao',150000]]);assert.equal(f.state.availableCents,0);
});
test('Turbinado cheio envia ao cartão; vazio recebe tudo antes do cartão',async()=>{
  for(const [capacity,destination] of [[0,'cartao'],[999999,'turbinado']]){const f=fixture(snapshot(100,capacity));assert.equal((await f.run()).status,'zero');assert.equal(f.submitted[0].destination,destination);}
});
test('capacidade desconhecida e pagamento em andamento bloqueiam aporte',async()=>{
  for(const state of [snapshot(100,null),{...snapshot(),paymentInFlight:true}, {...snapshot(),observedAt:NOW-60001}]){const f=fixture(state);assert.equal((await f.run()).status,'paused');assert.equal(f.submitted.length,0);}
  assert.equal(planSweep(snapshot(0,null),NOW).status,'zero');
});
test('timeout depois do débito é conciliado sem novo aporte',async()=>{
  const f=fixture(snapshot(100,100));const original=f.bank.deposit;let first=true;
  f.bank.deposit=async intent=>{const result=await original(intent);if(first){first=false;throw new Error('timeout');}return result;};
  assert.equal((await f.run()).status,'pending');assert.equal((await f.run()).status,'zero');assert.equal(f.submitted.length,1);
});
test('pendência no banco mantém operação e não gera nova chave',async()=>{
  const f=fixture();let calls=0;f.bank.deposit=async intent=>{calls++;f.operations.set(intent.key,{status:'pending'});return {status:'pending'};};
  assert.equal((await f.run()).status,'pending');assert.equal((await f.run()).status,'pending');assert.equal(calls,1);
});
test('concorrência na conta só deixa um processamento entrar',async()=>{
  const f=fixture();const results=await Promise.all([f.run(),f.run()]);assert.equal(results.filter(x=>x.status==='busy').length,1);assert.equal(f.state.availableCents,0);
});
test('dado inválido, confirmação parcial e falta de idempotência não viram sucesso',async()=>{
  assert.throws(()=>planSweep(snapshot(10.5,0),NOW));
  const f=fixture();f.bank.deposit=async()=>({status:'confirmed',amountCents:1});assert.equal((await f.run()).status,'pending');
  const g=fixture();g.bank.supportsIdempotentDeposit=false;assert.equal((await g.run()).status,'paused');assert.equal(g.submitted.length,0);
});
test('novo crédito no fim de um ciclo impede declarar carteira zerada',async()=>{
  const f=fixture();const deposit=f.bank.deposit;f.bank.deposit=async intent=>{const result=await deposit(intent);if(intent.destination==='cartao')f.state.availableCents+=123;return result;};
  assert.equal((await f.run()).status,'remaining');assert.equal(f.state.availableCents,123);
});
