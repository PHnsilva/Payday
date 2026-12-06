import {cents} from './aplicacao.ts';
export interface Invoice {
  id:string; dueDate:string; remainingCents:number;
  status:'due'|'paid'|'processing'|'unknown';
}
export interface PaymentSnapshot {
  invoice:Invoice; observedAt:number; walletCents:number;
  cardWithdrawableCents:number|null; turboWithdrawableCents:number|null;
  cardDirectPayableCents:number|null;
  supportsCardDirectPayment:boolean; supportsWalletPayment:boolean;
  previousPaymentUncertain:boolean;
}
export type PaymentStep =
  | {kind:'withdraw';source:'cartao'|'turbinado';amountCents:number}
  | {kind:'pay_wallet'|'pay_card_piggy';invoiceId:string;amountCents:number}
  | {kind:'confirm_invoice';invoiceId:string}
  | {kind:'apply_remaining_wallet'};
export type PaymentPlan =
  | {status:'paid'|'no_amount_due'|'not_due'|'pending'|'blocked';reason:string}
  | {status:'ready';steps:PaymentStep[]};

function localTime(now:number) {
  if(!Number.isFinite(now))throw new Error('Horário inválido.');
  const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'}).formatToParts(now);
  const get=(type:string)=>parts.find(p=>p.type===type)?.value;
  return {date:`${get('year')}-${get('month')}-${get('day')}`,day:Number(get('day')),hour:Number(get('hour'))};
}
function validDate(date:string) {
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date))return false;
  const time=new Date(date+'T12:00:00Z');return !Number.isNaN(time.getTime())&&time.toISOString().slice(0,10)===date;
}
export function planInvoice(s:PaymentSnapshot,now:number):PaymentPlan {
  const local=localTime(now);
  if(!s.invoice.id||!validDate(s.invoice.dueDate))return {status:'blocked',reason:'Identificação ou vencimento oficial ausente.'};
  if(!Number.isFinite(s.observedAt)||now-s.observedAt>60_000||s.observedAt-now>5_000)return {status:'blocked',reason:'Dados da fatura antigos ou inválidos.'};
  const amount=cents(s.invoice.remainingCents);cents(s.walletCents);
  if(s.invoice.status==='paid')return amount===0?{status:'paid',reason:'Quitação oficial confirmada.'}:{status:'blocked',reason:'Fatura paga com valor remanescente divergente.'};
  if(s.previousPaymentUncertain||s.invoice.status==='processing')return {status:'pending',reason:'Conciliar o pagamento anterior antes de qualquer nova ação.'};
  if(s.invoice.status!=='due')return {status:'blocked',reason:'Situação oficial da fatura não permite planejar pagamento.'};
  if(amount===0)return {status:'no_amount_due',reason:'Não há valor devido; não solicitar um débito de valor zero.'};
  if(!s.invoice.dueDate.endsWith('-10'))return {status:'blocked',reason:'Vencimento diverge do dia 10 configurado.'};
  if(local.date<s.invoice.dueDate)return {status:'not_due',reason:'Aguardar o dia 10, sem resgatar antecipadamente.'};
  if(local.date!==s.invoice.dueDate||local.day!==10)return {status:'blocked',reason:'Janela do vencimento perdida; não resgatar automaticamente em outro dia.'};
  const after:PaymentStep[]=[{kind:'confirm_invoice',invoiceId:s.invoice.id},{kind:'apply_remaining_wallet'}];
  // Pagamento direto e resgate livre são capacidades distintas: não inferir uma da outra.
  if(s.supportsCardDirectPayment && s.cardDirectPayableCents!==null && cents(s.cardDirectPayableCents)>=amount)
    return {status:'ready',steps:[{kind:'pay_card_piggy',invoiceId:s.invoice.id,amountCents:amount},...after]};
  if(!s.supportsWalletPayment)return {status:'blocked',reason:'Canal de pagamento da própria fatura ainda não comprovado.'};
  let needed=Math.max(0,amount-s.walletCents);
  const steps:PaymentStep[]=[];
  if(needed>0){
    if(s.cardWithdrawableCents===null||s.turboWithdrawableCents===null)return {status:'blocked',reason:'Disponibilidade oficial de resgate desconhecida.'};
    // Janela documentada do resgate livre do Cofrinho do Cartão; não limita por si só pagamento direto.
    const card=local.hour>=7&&local.hour<23?cents(s.cardWithdrawableCents):0;
    const fromCard=Math.min(needed,card);
    if(fromCard){steps.push({kind:'withdraw',source:'cartao',amountCents:fromCard});needed-=fromCard;}
    const fromTurbo=Math.min(needed,cents(s.turboWithdrawableCents));
    if(fromTurbo){steps.push({kind:'withdraw',source:'turbinado',amountCents:fromTurbo});needed-=fromTurbo;}
    if(needed>0)return {status:'blocked',reason:'Recursos aptos insuficientes para quitar integralmente; não usar crédito ou parcelamento.'};
  }
  return {status:'ready',steps:[...steps,{kind:'pay_wallet',invoiceId:s.invoice.id,amountCents:amount},...after]};
}
