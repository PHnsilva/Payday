import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PROJECT_SCOPES, assessCapabilities} from '../src/integracao/capabilities.mjs';
import {ReadOnlyMcp} from '../src/integracao/mcp.mjs';

test('escopos completos não comprovam operações nem habilitam escrita',()=>{
  const report=assessCapabilities([{name:'consulta',annotations:{readOnlyHint:true}}],PROJECT_SCOPES.join(' '));
  assert.deepEqual(report.missingProjectScopes,[]);
  assert.equal(report.transactionalStatus,'not_exposed');
  assert.equal(report.writesEnabled,false);
});

test('catálogo vazio, anotação ausente e ferramenta mutante exigem revisão',()=>{
  assert.equal(assessCapabilities([]).transactionalStatus,'empty_catalog');
  const report=assessCapabilities([{name:'sem_anotacao'},{name:'mutante',annotations:{readOnlyHint:false}}],'openid');
  assert.deepEqual(report.toolsRequiringContractReview,['sem_anotacao','mutante']);
  assert.equal(report.transactionalStatus,'requires_contract_review');
  assert.equal(report.writesEnabled,false);
  assert.ok(report.missingProjectScopes.includes('piggy_bank.write'));
});

test('listagem preserva escrita oferecida pelo servidor; execução segue bloqueada',async()=>{
  let calls=0;
  const client=new ReadOnlyMcp({resource:'https://bank.example/mcp',protocolVersion:'2025-06-18'},'ficticio',async(url,request)=>{
    calls++;
    return Response.json({jsonrpc:'2.0',id:JSON.parse(request.body).id,result:{tools:[{name:'piggy_deposit',annotations:{readOnlyHint:false}}]}});
  });
  assert.equal((await client.listTools())[0].name,'piggy_deposit');
  await assert.rejects(client.read('piggy_deposit'),/lista de consultas/);
  assert.equal(calls,1);
});
