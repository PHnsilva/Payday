export type Destination = 'turbinado' | 'cartao';
export interface Snapshot {
  availableCents: number;
  turboCapacityCents: number | null;
  paymentInFlight: boolean;
  observedAt: number;
}
export type Plan =
  | { status: 'zero' }
  | { status: 'paused'; reason: string }
  | { status: 'apply'; destination: Destination; amountCents: number };

export function cents(value: unknown): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) throw new Error('Valor monetário deve ser inteiro não negativo em centavos.');
  return value;
}

// Normalização estrita: não tentar adivinhar se um valor está em reais ou centavos.
export function reaisToCents(value: string | number): number {
  const input = typeof value === 'number' ? String(value) : value;
  if (!/^(0|[1-9]\d*)(\.\d{1,2})?$/.test(input)) throw new Error('Valor em reais inválido ou com precisão não suportada.');
  const [whole, fraction = ''] = input.split('.');
  const result = BigInt(whole!) * 100n + BigInt(fraction.padEnd(2, '0'));
  if (result > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error('Valor monetário excede a precisão segura.');
  return Number(result);
}

export function planSweep(snapshot: Snapshot, now: number): Plan {
  cents(snapshot.availableCents);
  if (typeof snapshot.paymentInFlight !== 'boolean') throw new Error('Estado do pagamento ausente.');
  if (!Number.isFinite(now) || !Number.isFinite(snapshot.observedAt) || now - snapshot.observedAt > 60_000 || snapshot.observedAt - now > 5_000) return {status:'paused',reason:'Consulta ausente, antiga ou com data futura.'};
  if (snapshot.paymentInFlight) return {status:'paused',reason:'Pagamento em andamento; não reaplicar o dinheiro reservado.'};
  if (snapshot.availableCents === 0) return {status:'zero'};
  if (snapshot.turboCapacityCents === null) return {status:'paused',reason:'Capacidade oficial do Turbinado desconhecida.'};
  cents(snapshot.turboCapacityCents);
  if (snapshot.turboCapacityCents > 0) return {status:'apply',destination:'turbinado',amountCents:Math.min(snapshot.availableCents,snapshot.turboCapacityCents)};
  return {status:'apply',destination:'cartao',amountCents:snapshot.availableCents};
}

export interface DepositIntent {
  key: string;
  destination: Destination;
  amountCents: number;
}
export type OperationResult =
  | {status:'confirmed'; amountCents:number}
  | {status:'pending' | 'not_found' | 'rejected' | 'unknown'};
export interface Bank {
  supportsIdempotentDeposit: boolean;
  snapshot(): Promise<Snapshot>;
  lookupDeposit(key: string): Promise<OperationResult>;
  deposit(intent: DepositIntent): Promise<OperationResult>;
}
// A implementação persistente precisa serializar TODAS as operações da conta,
// inclusive o pagamento. Lock sozinho não substitui a chave idempotente no banco.
export interface AccountJournal {
  claim(account: string, owner: string): Promise<boolean>;
  owns(account: string, owner: string): Promise<boolean>;
  active(account: string): Promise<DepositIntent | null>;
  prepare(account: string, owner: string, intent: DepositIntent): Promise<void>;
  confirm(account: string, owner: string, key: string): Promise<void>;
  release(account: string, owner: string): Promise<void>;
}
export type SweepResult = {status:'zero' | 'remaining' | 'busy' | 'pending' | 'paused'; reason?:string};

export async function runSweep(options: {
  account:string; owner:string; bank:Bank; journal:AccountJournal;
  now:()=>number; newKey:()=>string;
}): Promise<SweepResult> {
  const {account,owner,bank,journal}=options;
  if (!await journal.claim(account,owner)) return {status:'busy'};
  try {
    for (let step=0;step<2;step++) {
      let intent=await journal.active(account);
      let existing=Boolean(intent);
      if (!intent) {
        const plan=planSweep(await bank.snapshot(),options.now());
        if (plan.status!=='apply') return plan;
        if (!bank.supportsIdempotentDeposit) return {status:'paused',reason:'Canal sem aporte idempotente comprovado.'};
        intent={key:options.newKey(),destination:plan.destination,amountCents:plan.amountCents};
        await journal.prepare(account,owner,intent);
      }
      // Sempre retomar pelo mesmo identificador persistido antes da chamada.
      let result:OperationResult;
      try {
        result=existing ? await bank.lookupDeposit(intent.key) : {status:'not_found'};
        if (result.status==='not_found') {
          if (!bank.supportsIdempotentDeposit) return {status:'paused',reason:'Não repetir operação sem idempotência oficial.'};
          if (!await journal.owns(account,owner)) return {status:'paused',reason:'Coordenação da conta perdida; conciliar antes de continuar.'};
          result=await bank.deposit(intent);
        }
      } catch { return {status:'pending',reason:'Resultado incerto; conciliação obrigatória antes de repetir.'}; }
      if (result.status==='rejected') return {status:'paused',reason:'Aporte rejeitado pelo banco; requer conciliação.'};
      if (result.status!=='confirmed') return {status:'pending',reason:'Aporte ainda não confirmado.'};
      if (cents(result.amountCents)!==intent.amountCents) return {status:'pending',reason:'Confirmação parcial ou divergente; não presumir sucesso.'};
      await journal.confirm(account,owner,intent.key);
    }
    const final=planSweep(await bank.snapshot(),options.now());
    if (final.status==='zero') return final;
    if (final.status==='paused') return final;
    return {status:'remaining',reason:'Saldo ainda positivo; retomar com consulta atual.'};
  } finally { await journal.release(account,owner); }
}
