import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'node:http';
import { randomBytes, createHash } from 'node:crypto';
import { ReadOnlyMcp } from '../../src/integracao/mcp.mjs';
import { validateCallback } from '../../src/integracao/oauth-callback.mjs';
import { createStore, protect } from '../../src/integracao/windows-store.mjs';
import { refreshSession } from '../../src/integracao/oauth-session.mjs';
import { PROJECT_SCOPES, assessCapabilities } from '../../src/integracao/capabilities.mjs';
import { inspectTokenMetadata } from '../../src/integracao/token-diagnostic.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const config=JSON.parse(await fs.readFile(path.join(root,'config/picpay.json'),'utf8'));
const local=path.join(root,'work/picpay');
await fs.mkdir(local,{recursive:true});
const store=createStore(local);const {save,load}=store;
async function session(){
  const lockPath=path.join(local,'refresh.lock');let lock;
  try{lock=await fs.open(lockPath,'wx',0o600);}catch(error){if(error.code==='EEXIST')throw new Error('Outra renovação está em andamento; não executar comandos OAuth em paralelo.');throw error;}
  try{return await refreshSession({config,store:profileStore});}
  finally{await lock.close();await fs.unlink(lockPath);}
}
async function metadata() {
  const result={};
  for(const [key,url] of [['resource',config.resourceMetadata],['auth',config.authorizationMetadata]]) {
    const response=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(15000)});
    if(!response.ok) throw new Error(`Descoberta retornou HTTP ${response.status}.`);
    result[key]=await response.json();
  }
  if(result.resource.resource!==config.resource || result.auth.issuer!==config.resource || !result.resource.authorization_servers.includes(result.auth.issuer)) throw new Error('Emissor/recurso inesperado.');
  for(const name of ['authorization_endpoint','token_endpoint','registration_endpoint']) {
    if(new URL(result.auth[name]).origin!==new URL(config.resource).origin || !result.auth[name].startsWith('https://')) throw new Error('Endpoint OAuth inesperado.');
  }
  return result;
}
const command=process.argv[2]||'discover';
const capabilityProfile=command.endsWith('-capabilities')||process.argv.includes('--capabilities');
const profileName=name=>capabilityProfile&&['client','tokens'].includes(name)?name+'-capabilities':name;
const profileStore={load:name=>load(profileName(name)),save:(name,value)=>save(profileName(name),value)};
const requestedScopes=capabilityProfile?PROJECT_SCOPES:config.scopes;
try {
  if(command==='discover') {
    const data=await metadata();
    const report={checkedAt:new Date().toISOString(),...data};
    try {await new ReadOnlyMcp(config).initialize();report.anonymousStatus=200;} catch(e){report.anonymousStatus=e.status||'falha';}
    await fs.writeFile(path.join(local,'discovery.json'),JSON.stringify(report,null,2));
    console.log(JSON.stringify(report,null,2));
  } else if(command==='register'||command==='register-capabilities') {
    const probe='Teste local de proteção';
    if(protect(protect(probe),true)!==probe)throw new Error('Proteção local não passou na verificação.');
    // Cadastro explícito por perfil; não registra novamente se já existe.
    try {await fs.access(path.join(local,profileName('client')+'.dpapi')); throw new Error('Cliente já cadastrado; use login.');} catch(e){if(e.code!=='ENOENT')throw e;}
    const {auth}=await metadata();
    const response=await fetch(auth.registration_endpoint,{method:'POST',redirect:'error',signal:AbortSignal.timeout(30000),headers:{'Content-Type':'application/json'},body:JSON.stringify({client_name:capabilityProfile?'Fluxo Financeiro - Teste de capacidades':'Fluxo Financeiro Local',redirect_uris:[config.redirectUri],grant_types:['authorization_code','refresh_token'],response_types:['code'],token_endpoint_auth_method:'none',scope:requestedScopes.join(' ')})});
    if(!response.ok) {
      const failure=await response.text();
      // Erros de cadastro não incluem tokens. Imprimir apenas os códigos padronizados.
      let code;try{code=JSON.parse(failure).error;}catch{}
      throw new Error(`Cadastro HTTP ${response.status}${typeof code==='string'&&/^[a-z_]+$/.test(code)?' ('+code+')':''}.`);
    }
    const client=await response.json();
    if(!client.client_id)throw new Error('Cadastro sem identificador de cliente.');
    if(client.token_endpoint_auth_method && client.token_endpoint_auth_method!=='none')throw new Error('Banco exige autenticação de cliente diferente da solicitada.');
    await profileStore.save('client',client);
    console.log('Cliente próprio cadastrado. Dados protegidos com DPAPI; nenhuma conta acessada.');
  } else if(command==='login'||command==='login-capabilities') {
    const {auth}=await metadata(); const client=await profileStore.load('client');
    const capabilityMode=capabilityProfile;
    const scopes=requestedScopes;
    if(scopes.some(scope=>!auth.scopes_supported.includes(scope)))throw new Error('Servidor não anuncia os escopos solicitados.');
    const verifier=randomBytes(48).toString('base64url'); const state=randomBytes(32).toString('base64url');
    const url=new URL(auth.authorization_endpoint);
    for(const [key,value] of Object.entries({client_id:client.client_id,response_type:'code',redirect_uri:config.redirectUri,scope:scopes.join(' '),state,code_challenge:createHash('sha256').update(verifier).digest('base64url'),code_challenge_method:'S256',resource:config.resource}))url.searchParams.set(key,value);
    const QRCode=(await import('qrcode')).default;
    const qr=await QRCode.toDataURL(url.href,{width:420,margin:3,errorCorrectionLevel:'M'});
    const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
    const accessDescription=capabilityMode?'Serão solicitadas permissões de movimentação em cofrinhos e Pix para inspecionar o catálogo. Este cliente continua bloqueando chamadas de escrita; nenhum aporte, resgate ou pagamento será executado.':'Só serão solicitadas consultas de carteira e cofrinhos.';
    const displayName=capabilityMode?'Fluxo Financeiro - Teste de capacidades':'Fluxo Financeiro Local';
    const setup=`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Conectar Fluxo Financeiro ao PicPay</title><style>body{font:18px/1.5 system-ui;max-width:760px;margin:32px auto;padding:0 22px;color:#173c36}a{color:#075b41}img{display:block;width:320px;max-width:100%;margin:auto}li{margin:12px 0}</style><h1>Conectar o sistema ao PicPay</h1><p>Esta é a configuração do <strong>${displayName}</strong>, separada do plugin do ChatGPT. ${accessDescription}</p><p><a href="${escape(url.href)}">Abrir autorização oficial neste computador</a></p><h2>Se a biometria exigir seu celular</h2><img alt="QR da autorização oficial do PicPay" src="${qr}"><ol><li>Leia este QR com a câmera do celular. Confira o domínio <strong>mcp.svc.picpay.com</strong> e o solicitante <strong>${displayName}</strong>.</li><li>Confira as permissões e conclua a identificação no banco.</li><li>Ao terminar, o celular pode não conseguir abrir o retorno <strong>127.0.0.1:43971/callback</strong>, pois ele aponta para o próprio aparelho. Nesse caso, copie o endereço completo desse retorno para a barra de endereços do navegador deste computador.</li></ol><p>Não envie o endereço de retorno, senha, PIN ou token pelo chat. O código temporário é usado somente pelo cliente local, junto ao segredo PKCE guardado em memória.</p><p>Não há servidor publicado. A sessão expira após 15 minutos.</p></html>`;
    let used=false;
    const server=createServer(async(req,res)=>{
      res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','text/plain; charset=utf-8');
      res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Content-Type-Options','nosniff');
      if(req.headers.host!==new URL(config.redirectUri).host){res.writeHead(400);res.end('Host inválido.');return;}
      const callback=new URL(req.url,config.redirectUri);
      if(req.method==='GET'&&callback.pathname==='/'){
        res.setHeader('Content-Type','text/html; charset=utf-8');res.setHeader('Content-Security-Policy',"default-src 'none'; img-src data:; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'");res.end(setup);return;
      }
      if(req.method!=='GET'||callback.pathname!=='/callback'){res.writeHead(404);res.end();return;}
      if(used){res.writeHead(400);res.end('Retorno já utilizado.');return;}
      let checked;
      try{checked=validateCallback(callback.href,{redirectUri:config.redirectUri,state,issuer:auth.issuer});}catch{res.writeHead(400);res.end('Retorno inválido.');return;}
      used=true;
      if(checked.error){res.writeHead(400);res.end('Acesso não concedido.');server.close();return;}
      const code=checked.code;
      try {
        const reply=await fetch(auth.token_endpoint,{method:'POST',redirect:'error',signal:AbortSignal.timeout(30000),headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'authorization_code',client_id:client.client_id,code,code_verifier:verifier,redirect_uri:config.redirectUri,resource:config.resource})});
        if(!reply.ok)throw new Error(`Troca do código retornou HTTP ${reply.status}.`);
        const tokens=await reply.json();if(!tokens.access_token)throw new Error('Token de acesso ausente.');
        await profileStore.save('tokens',{...tokens,obtained_at:Date.now()});
        console.log('Autenticação concluída. Credenciais protegidas; consultas podem ser testadas.');
        res.end('Conexão concluída. Pode fechar esta página. Nenhuma movimentação foi realizada.');
      }catch{console.log('Falha na conclusão OAuth; credenciais não foram exibidas.');res.writeHead(502);res.end('Falha de conexão.');}
      finally {server.close();}
    });
    await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(43971,'127.0.0.1',resolve);});
    const timer=setTimeout(()=>{server.close();console.log('Login expirou após 15 minutos. Execute login novamente.');},15*60*1000);timer.unref();
    server.on('close',()=>clearTimeout(timer));
    await fs.writeFile(path.join(local,'login-url.txt'),url.href,{mode:0o600});
    await fs.writeFile(path.join(local,'login-qr.png'),Buffer.from(qr.split(',')[1],'base64'));
    console.log('Aguardando login pessoal. Abra http://127.0.0.1:43971 para o link completo e QR para celular. Callback apenas local.');
  } else if(command==='refresh') {
    const previous=await profileStore.load('tokens');const tokens=await session();
    console.log(JSON.stringify({refreshed:previous.access_token!==tokens.access_token,expiresIn:tokens.expires_in,hasRefreshToken:Boolean(tokens.refresh_token),scope:tokens.scope}));
  } else if(command==='diagnose') {
    const tokens=await session();const client=await profileStore.load('client');
    const report={checkedAt:new Date().toISOString(),token:inspectTokenMetadata(tokens,client,config.resource),probes:[]};
    // Somente negociação e catálogo. Não há tools/call nem alteração de escopo.
    for(const protocolVersion of ['2025-06-18','2025-11-25']){
      const mcp=new ReadOnlyMcp({...config,protocolVersion},tokens.access_token);
      const initialized=await mcp.initialize();const catalog=await mcp.listTools();
      report.probes.push({requestedVersion:protocolVersion,negotiatedVersion:initialized.protocolVersion,serverInfo:initialized.serverInfo,assessment:assessCapabilities(catalog,tokens.scope),toolNames:catalog.map(tool=>tool.name),observedLimits:mcp.observedLimits});
    }
    await fs.writeFile(path.join(local,capabilityProfile?'diagnostic-capabilities.json':'diagnostic.json'),JSON.stringify(report,null,2));
    console.log(JSON.stringify(report,null,2));
  } else if(command==='tools'||command==='read'||command==='inspect') {
    const tokens=await session();
    const mcp=new ReadOnlyMcp(config,tokens.access_token);
    await mcp.initialize();
    if(command==='tools') {
      const catalog=await mcp.listTools();
      const report={checkedAt:new Date().toISOString(),grantedScope:tokens.scope||'Não informado pelo banco',assessment:assessCapabilities(catalog,tokens.scope),observedLimits:mcp.observedLimits,tools:catalog.map(({name,description,inputSchema,annotations})=>({name,description,inputSchema,annotations}))};
      await fs.writeFile(path.join(local,capabilityProfile?'tools-capabilities.json':'tools.json'),JSON.stringify(report,null,2));
      console.log(JSON.stringify(report,null,2));
    } else if(command==='inspect') {
      const report={checkedAt:new Date().toISOString(),reads:[],observedLimits:{}};
      let invoices;
      for(const name of ['balance_account_get','piggy_list','cards_invoices_list']){
        const result=await mcp.read(name);await save('read-'+name.replaceAll('_','-'),{tool:name,result,checkedAt:new Date().toISOString()});
        report.reads.push({tool:name,isError:result.isError===true,hasStructuredData:Boolean(result.structuredContent)});
        if(name==='cards_invoices_list'&&!result.isError)invoices=result.structuredContent;
      }
      const current=invoices?.data?.filter(invoice=>invoice.is_current===true&&invoice.is_future===false)||[];
      if(current.length===1&&typeof current[0].id==='string'){
        const result=await mcp.read('cards_invoice_get',{invoice_id:current[0].id});await save('current-invoice',{result,checkedAt:new Date().toISOString()});
        report.reads.push({tool:'cards_invoice_get',isError:result.isError===true,hasStructuredData:Boolean(result.structuredContent)});
      }else report.invoiceSelection='Não há exatamente uma fatura atual identificável; requer conciliação.';
      report.observedLimits=mcp.observedLimits;
      await fs.writeFile(path.join(local,'inspection.json'),JSON.stringify(report,null,2));
      console.log(JSON.stringify(report,null,2));
    } else {
      const name=process.argv[3];
      const result=await mcp.read(name);
      await save('last-read', {tool:name,result,checkedAt:new Date().toISOString()});
      await save('read-'+name.replaceAll('_','-'),{tool:name,result,checkedAt:new Date().toISOString()});
      console.log(JSON.stringify({tool:name,isError:result.isError===true,stored:'Resultado protegido com DPAPI; sem valores pessoais no terminal.'}));
    }
  }else throw new Error('Comandos: discover, register, register-capabilities, login, login-capabilities, refresh, diagnose, tools, inspect, read <consulta>. Perfil ampliado: --capabilities.');
}catch(error){console.error(error instanceof Error?error.message:'Falha de integração.');process.exitCode=1;}
