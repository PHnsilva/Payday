import {reaisToCents, type Bank, type Snapshot, type DepositIntent, type OperationResult} from '../dominio/aplicacao.ts';

export interface ReadPort { read(name:string,args?:Record<string,unknown>):Promise<unknown> }
function object(value:unknown):Record<string,unknown> {
  if(!value || typeof value!=='object' || Array.isArray(value))throw new Error('Resposta bancária inválida.');
  return value as Record<string,unknown>;
}
function data(result:unknown):Record<string,unknown> {
  const reply=object(result);
  if(reply.isError===true)throw new Error('Consulta bancária recusada.');
  return object(reply.structuredContent);
}

// Formato explicitamente identificado como BRL; não adivinhar unidade/separador.
export function formattedBrlToCents(value:unknown):number {
  if(typeof value!=='string'||value.length>64)throw new Error('Valor BRL inválido.');
  const match=/^R\$[ \u00a0\u202f]?(0|[1-9]\d*|[1-9]\d{0,2}(?:\.\d{3})*),(\d{2})$/.exec(value);
  if(!match)throw new Error('Valor BRL inválido.');
  return reaisToCents(match[1]!.replaceAll('.','')+'.'+match[2]);
}

export function normalizePiggies(result:unknown) {
  const source=data(result);
  if(!Array.isArray(source.cofrinhos))throw new Error('Lista de cofrinhos ausente.');
  return source.cofrinhos.map(item=>{
    const piggy=object(item);
    if(typeof piggy.wallet_name!=='string'||!piggy.wallet_name||typeof piggy.title!=='string')throw new Error('Cofrinho sem identificação válida.');
    return {walletName:piggy.wallet_name,title:piggy.title,balanceCents:formattedBrlToCents(piggy.balance),depositCapacityCents:null,withdrawableCents:null};
  });
}

// Adaptador deliberadamente de leitura. Não cumpre o contrato transacional.
export class PicPayReadBank implements Bank {
  readonly supportsIdempotentDeposit=false;
  readonly client:ReadPort;readonly now:()=>number;readonly paymentInFlight:()=>boolean;
  constructor(client:ReadPort,now:()=>number,paymentInFlight:()=>boolean){this.client=client;this.now=now;this.paymentInFlight=paymentInFlight;}
  async snapshot():Promise<Snapshot>{
    const source=data(await this.client.read('balance_account_get'));
    const available=object(source.withdrawable).available;
    if(typeof available!=='number'&&typeof available!=='string')throw new Error('Saldo disponível ausente.');
    return {availableCents:reaisToCents(available),turboCapacityCents:null,paymentInFlight:this.paymentInFlight(),observedAt:this.now()};
  }
  async piggies(){return normalizePiggies(await this.client.read('piggy_list'));}
  async deposit(_intent:DepositIntent):Promise<OperationResult>{throw new Error('Adaptador de leitura não realiza aporte.');}
  async lookupDeposit(_key:string):Promise<OperationResult>{return {status:'unknown'};}
}
