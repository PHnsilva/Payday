import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateCallback} from '../src/integracao/oauth-callback.mjs';
const expected={redirectUri:'http://127.0.0.1:43971/callback',state:'nonce-ficticio',issuer:'https://bank.example/mcp'};
test('retorno no computador valida state e emissor sem exigir dados do plugin',()=>{
  assert.deepEqual(validateCallback('/callback?state=nonce-ficticio&code=temporario&iss=https%3A%2F%2Fbank.example%2Fmcp',expected),{code:'temporario'});
});
test('retorno de outro host, emissor, state ou com campos duplicados é rejeitado',()=>{
  for(const input of ['https://evil.example/callback?state=nonce-ficticio&code=a','/callback?state=wrong&code=a','/callback?state=nonce-ficticio&code=a&iss=https://evil.example','/callback?state=nonce-ficticio&code=a&code=b','/callback?state=nonce-ficticio'])assert.throws(()=>validateCallback(input,expected));
});
test('cancelamento do titular é tratado como erro sem reproduzir conteúdo remoto',()=>{
  assert.deepEqual(validateCallback('/callback?state=nonce-ficticio&error=access_denied',expected),{error:true});
});
