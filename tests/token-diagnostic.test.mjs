import {test} from 'node:test';
import assert from 'node:assert/strict';
import {inspectTokenMetadata} from '../src/integracao/token-diagnostic.mjs';
const resource='https://bank.example/mcp';
const client={client_id:'cliente-privado'};
const encoded=claims=>'header.'+Buffer.from(JSON.stringify(claims)).toString('base64url')+'.assinatura-privada';
const claims=()=>({iss:resource,aud:[resource],client_id:client.client_id,scope:'wallet.read piggy_bank.write',exp:100,sub:'titular-privado',upstream_claims:{consumer_id:'consumidor-privado'}});

test('diagnóstico compara escopos e vínculo ao recurso sem expor credenciais ou titular',()=>{
  const value=encoded(claims());const report=inspectTokenMetadata({access_token:value,scope:'piggy_bank.write wallet.read'},client,resource,1000);
  for(const key of ['scopesAgree','issuerMatches','audienceMatches','clientMatches','notExpired'])assert.equal(report[key],true);
  assert.equal(report.signatureVerifiedLocally,false);
  const output=JSON.stringify(report);
  for(const forbidden of [value,'titular-privado','cliente-privado','consumidor-privado','assinatura-privada'])assert.equal(output.includes(forbidden),false);
});

test('resposta OAuth não mascara scope, recurso, cliente ou expiração divergentes no JWT',()=>{
  const report=inspectTokenMetadata({access_token:encoded({...claims(),scope:'wallet.read',aud:'outro',iss:'outro',client_id:'outro'}),scope:'piggy_bank.write wallet.read'},client,resource,101000);
  for(const key of ['scopesAgree','issuerMatches','audienceMatches','clientMatches','notExpired'])assert.equal(report[key],false);
});

test('token opaco não é tratado como JWT verificado',()=>{
  const report=inspectTokenMetadata({access_token:'opaco-privado',scope:'wallet.read'},client,resource);
  assert.equal(report.format,'opaque_or_unreadable');assert.equal(report.signatureVerifiedLocally,false);
  assert.equal(JSON.stringify(report).includes('opaco-privado'),false);
});
