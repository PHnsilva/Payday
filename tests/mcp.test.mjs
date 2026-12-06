import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ReadOnlyMcp } from '../src/integracao/mcp.mjs';
const config={resource:'https://bank.example/mcp',protocolVersion:'2025-06-18'};

test('cliente rejeita escrita antes de enviar requisição',async()=>{
  let calls=0;const client=new ReadOnlyMcp(config,'secret',async()=>{calls++;});
  await assert.rejects(client.read('piggy_deposit'),/lista de consultas/);
  await assert.rejects(client.rpc('tools/call',{name:'pix_send'}),/consultas aprovadas/);
  assert.equal(calls,0);
});
test('HTTP 429 expõe Retry-After e não repete automaticamente',async()=>{
  let calls=0;const client=new ReadOnlyMcp(config,'secret',async()=>{calls++;return new Response('',{status:429,headers:{'retry-after':'60'}});});
  await assert.rejects(client.listTools(),e=>e.status===429&&e.retryAfter==='60');assert.equal(calls,1);
});
test('sessão MCP e versão negociada acompanham chamadas',async()=>{
  const seen=[];const client=new ReadOnlyMcp(config,'secret',async(url,request)=>{
    const message=JSON.parse(request.body);seen.push({message,headers:request.headers});
    if(!message.id)return new Response(null,{status:202});
    return Response.json({jsonrpc:'2.0',id:message.id,result:message.method==='initialize'?{protocolVersion:'2025-06-18'}:{tools:[]}},{headers:{'mcp-session-id':'session'}});
  });
  await client.initialize();await client.listTools();assert.equal(seen[2].headers['Mcp-Session-Id'],'session');assert.equal(seen[1].message.method,'notifications/initialized');
});
test('SSE é encerrado assim que a resposta correlacionada chega',async()=>{
  let canceled=false;const client=new ReadOnlyMcp(config,'secret',async()=>new Response(new ReadableStream({start(c){c.enqueue(new TextEncoder().encode('data: {"jsonrpc":"2.0","id":1,"result":{"tools":[]}}\n\n'));},cancel(){canceled=true;}}),{headers:{'content-type':'text/event-stream'}}));
  assert.deepEqual(await client.listTools(),[]);assert.equal(canceled,true);
});
test('resposta de outro id e paginação repetida são rejeitadas',async()=>{
  const wrong=new ReadOnlyMcp(config,'secret',async()=>Response.json({jsonrpc:'2.0',id:22,result:{}}));await assert.rejects(wrong.listTools(),/inválida/);
  const loop=new ReadOnlyMcp(config,'secret',async(url,request)=>Response.json({jsonrpc:'2.0',id:JSON.parse(request.body).id,result:{tools:[],nextCursor:'same'}}));await assert.rejects(loop.listTools(),/repetida/);
});
