export function tokenIsFresh(tokens,now=Date.now()){
  return typeof tokens.access_token==='string' && tokens.access_token.length>0 && tokens.token_type?.toLowerCase()==='bearer' && Number.isFinite(tokens.obtained_at) && Number.isFinite(tokens.expires_in) && tokens.expires_in>0 && now<tokens.obtained_at+tokens.expires_in*1000-30_000;
}

// Não amplia consentimento. Renova usando o mesmo cliente e refresh token próprio.
export async function refreshSession({config,store,request=fetch,now=Date.now}) {
  const old=await store.load('tokens');
  if(tokenIsFresh(old,now()))return old;
  if(typeof old.refresh_token!=='string'||!old.refresh_token)throw new Error('Sessão expirada sem renovação disponível; autenticação pessoal necessária.');
  const client=await store.load('client');
  const discovery=await request(config.authorizationMetadata,{redirect:'error',signal:AbortSignal.timeout(15000)});
  if(!discovery.ok)throw new Error(`Descoberta de renovação HTTP ${discovery.status}.`);
  const auth=await discovery.json();
  if(auth.issuer!==config.resource||new URL(auth.token_endpoint).origin!==new URL(config.resource).origin||!auth.token_endpoint.startsWith('https://'))throw new Error('Emissor ou endpoint de renovação inesperado.');
  const response=await request(auth.token_endpoint,{method:'POST',redirect:'error',signal:AbortSignal.timeout(30000),headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'refresh_token',client_id:client.client_id,refresh_token:old.refresh_token,resource:config.resource})});
  if(!response.ok)throw new Error(`Renovação OAuth recusada (HTTP ${response.status}); não repetir indefinidamente.`);
  const renewed=await response.json();
  const next={...old,...renewed,obtained_at:now()};
  if(!Object.hasOwn(renewed,'access_token')||!tokenIsFresh(next,now()))throw new Error('Resposta de renovação inválida.');
  if(renewed.scope){const granted=new Set((old.scope||'').split(' '));if(renewed.scope.split(' ').some(scope=>!granted.has(scope)))throw new Error('A renovação mudou os escopos; revisão necessária.');}
  await store.save('tokens',next);
  return next;
}
