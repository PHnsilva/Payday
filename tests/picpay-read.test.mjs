import {test} from 'node:test';
import assert from 'node:assert/strict';
import {formattedBrlToCents,normalizePiggies,PicPayReadBank} from '../src/integracao/picpay-read.ts';
import {planSweep} from '../src/dominio/aplicacao.ts';
const reply=available=>({structuredContent:{withdrawable:{available}}});
test('BRL formatado usa agrupamento validado e centavos exatos',()=>{
  assert.equal(formattedBrlToCents('R$ 1.234,56'),123456);
  assert.equal(formattedBrlToCents('R$\u00a00,29'),29);
  for(const invalid of ['1.234,56','R$ 1,234','R$ 1.23,45','R$ -1,00','R$ 01,00','R$ 1e3,00',Infinity])assert.throws(()=>formattedBrlToCents(invalid));
});
test('saldo observado não vira zero quando falta, diverge ou vem em erro',async()=>{
  for(const result of [{isError:true},reply(null),reply(-1),reply('R$ 1,00'),reply(0.30000000000000004),{structuredContent:{}}]){
    const bank=new PicPayReadBank({read:async()=>result},()=>1000,()=>false);
    await assert.rejects(bank.snapshot());
  }
});
test('consulta real normalizada chega ao motor e para por capacidade desconhecida',async()=>{
  const calls=[];const bank=new PicPayReadBank({read:async name=>{calls.push(name);return reply(25.29);}},()=>1000,()=>false);
  const snapshot=await bank.snapshot();assert.equal(snapshot.availableCents,2529);
  assert.deepEqual(planSweep(snapshot,1000),{status:'paused',reason:'Capacidade oficial do Turbinado desconhecida.'});
  await assert.rejects(bank.deposit({key:'ficticia',destination:'turbinado',amountCents:1}),/leitura/);
  assert.deepEqual(await bank.lookupDeposit('ficticia'),{status:'unknown'});assert.deepEqual(calls,['balance_account_get']);
});
test('saldo do cofrinho e limite de quantidade não são capacidade nem resgate livre',()=>{
  const [piggy]=normalizePiggies({structuredContent:{limite_atingido:true,cofrinhos:[{wallet_name:'ficticio',title:'Exemplo',balance:'R$ 50,00'}]}});
  assert.equal(piggy.balanceCents,5000);assert.equal(piggy.depositCapacityCents,null);assert.equal(piggy.withdrawableCents,null);
  assert.throws(()=>normalizePiggies({structuredContent:{cofrinhos:[{balance:'R$ 0,00'}]}}));
});
