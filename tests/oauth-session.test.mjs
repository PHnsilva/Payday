import {test} from 'node:test';
import assert from 'node:assert/strict';
import {refreshSession,tokenIsFresh} from '../src/integracao/oauth-session.mjs';
const config={resource:'https://bank.example/mcp',authorizationMetadata:'https://bank.example/metadata'};
const token=()=>({access_token:'old-ficticio',refresh_token:'refresh-ficticio',token_type:'Bearer',obtained_at:0,expires_in:300,scope:'openid wallet.read'});
function fixture(){const data={tokens:token(),client:{client_id:'client-ficticio'}};let saved=0;return {data,store:{load:async name=>data[name],save:async(name,value)=>{data[name]=value;saved++;}},saved:()=>saved};}
test('credencial ainda válida não faz requisição de renovação',async()=>{
  const f=fixture();const result=await refreshSession({config,store:f.store,now:()=>1000,request:()=>{throw new Error('Não chamar rede');}});assert.equal(result.access_token,'old-ficticio');assert.equal(f.saved(),0);
});
test('renovação mantém consentimento e persiste rotação do refresh token',async()=>{
  const f=fixture();const calls=[];const result=await refreshSession({config,store:f.store,now:()=>400000,request:async(url,options)=>{calls.push({url,options});return calls.length===1?Response.json({issuer:config.resource,token_endpoint:'https://bank.example/token'}):Response.json({access_token:'new-ficticio',refresh_token:'next-ficticio',expires_in:300,token_type:'Bearer',scope:'openid wallet.read'});}});
  assert.equal(result.access_token,'new-ficticio');assert.equal(f.saved(),1);assert.equal(f.data.tokens.refresh_token,'next-ficticio');assert.equal(calls[1].options.body.get('grant_type'),'refresh_token');assert.equal(calls[1].options.body.has('scope'),false);
});
test('endpoint externo, ampliação de escopo ou resposta sem token não são persistidos',async()=>{
  for(const scenario of ['endpoint','scope','missing']){const f=fixture();let call=0;await assert.rejects(refreshSession({config,store:f.store,now:()=>400000,request:async()=>++call===1?Response.json({issuer:config.resource,token_endpoint:scenario==='endpoint'?'https://evil.example/token':'https://bank.example/token'}):Response.json(scenario==='missing'?{expires_in:300}:{access_token:'new-ficticio',expires_in:300,token_type:'Bearer',scope:'openid wallet.read pix.write'})}));assert.equal(f.saved(),0);}
});
test('expiração, margem de 30 segundos e HTTP de falha são tratados sem loop',async()=>{
  assert.equal(tokenIsFresh(token(),270000),false);const f=fixture();let calls=0;await assert.rejects(refreshSession({config,store:f.store,now:()=>400000,request:async()=>++calls===1?Response.json({issuer:config.resource,token_endpoint:'https://bank.example/token'}):new Response('',{status:400})}),/HTTP 400/);assert.equal(calls,2);
});
