import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {D1Journal} from '../src/persistencia/d1-journal.ts';
function fixture(){
  const sqlite=new DatabaseSync(':memory:');sqlite.exec(readFileSync(new URL('../migrations/0001_journal.sql',import.meta.url),'utf8'));
  const wrap=(sql,args=[])=>({bind:(...values)=>wrap(sql,values),run:async()=>({success:true,meta:{changes:Number(sqlite.prepare(sql).run(...args).changes)}}),first:async()=>sqlite.prepare(sql).get(...args)||null});
  const db={prepare:sql=>wrap(sql),batch:async statements=>{sqlite.exec('BEGIN IMMEDIATE');try{const result=[];for(const statement of statements)result.push(await statement.run());sqlite.exec('COMMIT');return result;}catch(error){sqlite.exec('ROLLBACK');throw error;}}};
  let clock=1000;return {sqlite,db,journal:()=>new D1Journal(db,()=>clock,100),advance:()=>clock+=101};
}
test('coordenação persistente impede dono concorrente e retoma intenção após reinício',async()=>{
  const f=fixture();try{const a=f.journal();assert.equal(await a.claim('a','one'),true);assert.equal(await a.claim('a','two'),false);
    await a.prepare('a','one',{key:'op1',destination:'turbinado',amountCents:100});f.advance();
    const restarted=f.journal();assert.equal(await restarted.claim('a','two'),true);assert.equal(await a.owns('a','one'),false);assert.equal((await restarted.active('a')).key,'op1');
    await assert.rejects(a.confirm('a','one','op1'));assert.equal((await restarted.active('a')).key,'op1');
    await restarted.confirm('a','two','op1');assert.equal(await restarted.active('a'),null);assert.equal(f.sqlite.prepare('SELECT COUNT(*) AS n FROM confirmed_deposits').get().n,1);
  }finally{f.sqlite.close();}
});
test('falha na confirmação mantém intenção para conciliação, sem apagar dono novo',async()=>{
  const f=fixture();try{const j=f.journal();await j.claim('a','one');await j.prepare('a','one',{key:'op1',destination:'cartao',amountCents:100});
    await assert.rejects(j.confirm('a','one','wrong'));assert.equal((await j.active('a')).key,'op1');
    f.advance();await j.claim('a','two');await j.release('a','one');assert.equal(await j.owns('a','two'),true);
  }finally{f.sqlite.close();}
});
