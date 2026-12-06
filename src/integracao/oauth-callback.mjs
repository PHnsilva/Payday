import { timingSafeEqual } from 'node:crypto';

export function validateCallback(input, expected) {
  if(typeof input!=='string'||input.length>8192)throw new Error('Retorno inválido.');
  const url=new URL(input,expected.redirectUri);
  const target=new URL(expected.redirectUri);
  if(url.origin!==target.origin||url.pathname!==target.pathname||url.hash)throw new Error('Endereço de retorno inválido.');
  for(const field of ['state','code','error','iss'])if(url.searchParams.getAll(field).length>1)throw new Error('Parâmetro OAuth duplicado.');
  const incoming=Buffer.from(url.searchParams.get('state')||'');const correct=Buffer.from(expected.state);
  if(incoming.length!==correct.length||!timingSafeEqual(incoming,correct))throw new Error('Estado OAuth inválido.');
  if(url.searchParams.has('iss')&&url.searchParams.get('iss')!==expected.issuer)throw new Error('Emissor OAuth inválido.');
  if(url.searchParams.has('error'))return {error:true};
  const code=url.searchParams.get('code');
  if(!code)throw new Error('Código OAuth ausente.');
  return {code};
}
