import type {AccountJournal, DepositIntent} from '../dominio/aplicacao.ts';
import {cents} from '../dominio/aplicacao.ts';
export interface Statement {
  bind(...args:(string|number|null)[]):Statement;
  run():Promise<{success:boolean;meta:{changes?:number}}>;
  first<T>():Promise<T|null>;
}
export interface Database {
  prepare(sql:string):Statement;
  batch(statements:Statement[]):Promise<{success:boolean;meta:{changes?:number}}[]>;
}
export class D1Journal implements AccountJournal {
  private db:Database;
  private now:()=>number;
  private leaseMs:number;
  constructor(db:Database,now:()=>number,leaseMs=180_000) {
    if(!Number.isSafeInteger(leaseMs)||leaseMs<1)throw new Error('Duração de lease inválida.');
    this.db=db;this.now=now;this.leaseMs=leaseMs;
  }
  async claim(account:string,owner:string):Promise<boolean> {
    const now=this.now();
    const result=await this.db.prepare(`INSERT INTO account_cycles(account,owner,expires_at) VALUES(?,?,?)
      ON CONFLICT(account) DO UPDATE SET owner=excluded.owner,expires_at=excluded.expires_at
      WHERE account_cycles.expires_at<=?`).bind(account,owner,now+this.leaseMs,now).run();
    return result.success && result.meta.changes===1;
  }
  async owns(account:string,owner:string):Promise<boolean> {
    return Boolean(await this.db.prepare('SELECT 1 FROM account_cycles WHERE account=? AND owner=? AND expires_at>?').bind(account,owner,this.now()).first());
  }
  async active(account:string):Promise<DepositIntent|null> {
    const row=await this.db.prepare('SELECT op_key,destination,amount_cents FROM account_cycles WHERE account=? AND op_key IS NOT NULL').bind(account).first<{op_key:string;destination:DepositIntent['destination'];amount_cents:number}>();
    return row?{key:row.op_key,destination:row.destination,amountCents:row.amount_cents}:null;
  }
  async prepare(account:string,owner:string,intent:DepositIntent):Promise<void> {
    if(!intent.key || cents(intent.amountCents)===0)throw new Error('Intenção de aporte inválida.');
    const result=await this.db.prepare('UPDATE account_cycles SET op_key=?,destination=?,amount_cents=? WHERE account=? AND owner=? AND expires_at>? AND op_key IS NULL')
      .bind(intent.key,intent.destination,intent.amountCents,account,owner,this.now()).run();
    if(!result.success||result.meta.changes!==1)throw new Error('Não foi possível persistir a operação sob a coordenação atual.');
  }
  async confirm(account:string,owner:string,key:string):Promise<void> {
    const now=this.now();
    const results=await this.db.batch([
      this.db.prepare(`INSERT INTO confirmed_deposits(op_key,account,destination,amount_cents,confirmed_at)
        SELECT op_key,account,destination,amount_cents,? FROM account_cycles
        WHERE account=? AND owner=? AND expires_at>? AND op_key=?`).bind(now,account,owner,now,key),
      this.db.prepare(`UPDATE account_cycles SET op_key=NULL,destination=NULL,amount_cents=NULL
        WHERE account=? AND owner=? AND expires_at>? AND op_key=?
        AND EXISTS(SELECT 1 FROM confirmed_deposits WHERE op_key=? AND account=?)`).bind(account,owner,now,key,key,account)
    ]);
    if(results.some(result=>!result.success||result.meta.changes!==1))throw new Error('Confirmação persistente não concluída; conciliar a operação.');
  }
  async release(account:string,owner:string):Promise<void> {
    const result=await this.db.prepare('UPDATE account_cycles SET owner=NULL,expires_at=0 WHERE account=? AND owner=?').bind(account,owner).run();
    if(!result.success)throw new Error('Falha ao liberar coordenação.');
  }
}
