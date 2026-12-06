import {test} from 'node:test';
import assert from 'node:assert/strict';
import {planInvoice} from '../src/dominio/fatura.ts';
const now=Date.parse('2026-12-10T10:00:00Z');
const snap=()=>({invoice:{id:'fatura-ficticia',dueDate:'2026-12-10',remainingCents:120000,status:'due'},observedAt:now,walletCents:0,cardWithdrawableCents:50000,turboWithdrawableCents:100000,cardDirectPayableCents:0,supportsCardDirectPayment:false,supportsWalletPayment:true,previousPaymentUncertain:false});
test('resgata só o valor da dívida, preservando o restante no Turbinado',()=>{
  const p=planInvoice(snap(),now);assert.equal(p.status,'ready');assert.deepEqual(p.steps.slice(0,3),[{kind:'withdraw',source:'cartao',amountCents:50000},{kind:'withdraw',source:'turbinado',amountCents:70000},{kind:'pay_wallet',invoiceId:'fatura-ficticia',amountCents:120000}]);
  assert.equal(p.steps.at(-2).kind,'confirm_invoice');assert.equal(p.steps.at(-1).kind,'apply_remaining_wallet');
});
test('a data é de São Paulo: dia 9 local não resgata mesmo se UTC já for dia 10',()=>{
  for(const date of ['2026-12-09T18:00:00Z','2026-12-10T02:59:59Z']){const t=Date.parse(date);const s=snap();s.observedAt=t;assert.equal(planInvoice(s,t).status,'not_due');}
  const t=Date.parse('2026-12-11T12:00:00Z');const s=snap();s.observedAt=t;assert.equal(planInvoice(s,t).status,'blocked');
});
test('pagamento direto do cofrinho não exige resgate livre e nunca é inferido do limite',()=>{
  const s=snap();s.supportsCardDirectPayment=true;s.cardDirectPayableCents=120000;s.cardWithdrawableCents=0;
  const p=planInvoice(s,now);assert.equal(p.status,'ready');assert.equal(p.steps[0].kind,'pay_card_piggy');assert.equal(p.steps[0].amountCents,120000);
});
test('saldo já disponível na carteira reduz o resgate necessário',()=>{
  const s=snap();s.walletCents=120000;s.cardWithdrawableCents=null;s.turboWithdrawableCents=null;
  const p=planInvoice(s,now);assert.equal(p.status,'ready');assert.equal(p.steps[0].kind,'pay_wallet');
});
test('capacidade desconhecida, banco não suportado e falta de recursos bloqueiam integralmente',()=>{
  const a=snap();a.turboWithdrawableCents=null;assert.equal(planInvoice(a,now).status,'blocked');
  const b=snap();b.supportsWalletPayment=false;assert.equal(planInvoice(b,now).status,'blocked');
  const c=snap();c.cardWithdrawableCents=0;c.turboWithdrawableCents=0;assert.equal(planInvoice(c,now).status,'blocked');
});
test('fatura paga não gera novo débito e resultado incerto mantém conciliação',()=>{
  const a=snap();a.invoice.status='paid';a.invoice.remainingCents=0;assert.equal(planInvoice(a,now).status,'paid');
  const b=snap();b.previousPaymentUncertain=true;assert.equal(planInvoice(b,now).status,'pending');
  const c=snap();c.invoice.status='processing';assert.equal(planInvoice(c,now).status,'pending');
});
test('resgate do Cartão fora da janela não é tratado como dinheiro livre',()=>{
  const t=Date.parse('2026-12-10T09:59:59Z');const s=snap();s.observedAt=t;s.cardWithdrawableCents=120000;s.turboWithdrawableCents=0;assert.equal(planInvoice(s,t).status,'blocked');
});
test('fatura errada, antiga, inválida ou com divergência não passa',()=>{
  const a=snap();a.invoice.dueDate='2026-12-11';assert.equal(planInvoice(a,now).status,'blocked');
  const b=snap();b.observedAt=now-60001;assert.equal(planInvoice(b,now).status,'blocked');
  const c=snap();c.invoice.dueDate='2026-02-30';assert.equal(planInvoice(c,now).status,'blocked');
  const d=snap();d.invoice.status='paid';assert.equal(planInvoice(d,now).status,'blocked');
});
