import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { randomBytes, createHash } from 'node:crypto';
import { ReadOnlyMcp } from '../../src/integracao/mcp.mjs';
import { validateCallback } from '../../src/integracao/oauth-callback.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const config=JSON.parse(await fs.readFile(path.join(root,'config/picpay.json'),'utf8'));
const local=path.join(root,'work/picpay');
await fs.mkdir(local,{recursive:true});
function protect(value,decrypt=false) {
  if(process.platform!=='win32') throw new Error('Armazenamento local exige DPAPI do Windows.');
  const script=decrypt
    ? '$s=ConvertTo-SecureString ([Console]::In.ReadToEnd());$p=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($s);try{[Console]::Write([Runtime.InteropServices.Marshal]::PtrToStringBSTR($p))}finally{[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($p)}'
    : '$s=ConvertTo-SecureString ([Console]::In.ReadToEnd()) -AsPlainText -Force;[Console]::Write((ConvertFrom-SecureString $s))';
  const bootstrap="$ErrorActionPreference='Stop';[Console]::InputEncoding=[Text.Encoding]::UTF8;[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false);";
  // O processo pai pode ser PowerShell 7: seu PSModulePath não é compatível com Windows PowerShell 5.
  const env={...process.env,PSModulePath:path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/Modules')};
  try { return execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',bootstrap+script],{input:value,encoding:'utf8',windowsHide:true,env,stdio:['pipe','pipe','pipe']}); }
  catch { throw new Error('Falha no armazenamento protegido DPAPI.'); }
}
async function save(name,value) {
  const target=path.join(local,name+'.dpapi');
  await fs.writeFile(target+'.tmp',protect(JSON.stringify(value)),{mode:0o600});
  await fs.rename(target+'.tmp',target);
}
async function load(name) { return JSON.parse(protect(await fs.readFile(path.join(local,name+'.dpapi'),'utf8'),true)); }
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
try {
  if(command==='discover') {
    const data=await metadata();
    const report={checkedAt:new Date().toISOString(),...data};
    try {await new ReadOnlyMcp(config).initialize();report.anonymousStatus=200;} catch(e){report.anonymousStatus=e.status||'falha';}
    await fs.writeFile(path.join(local,'discovery.json'),JSON.stringify(report,null,2));
    console.log(JSON.stringify(report,null,2));
  } else if(command==='register') {
    const probe='Teste local de proteção';
    if(protect(protect(probe),true)!==probe)throw new Error('Proteção local não passou na verificação.');
    // Cadastro explícito, somente leitura; não registra novamente se já existe.
    try {await fs.access(path.join(local,'client.dpapi')); throw new Error('Cliente já cadastrado; use login.');} catch(e){if(e.code!=='ENOENT')throw e;}
    const {auth}=await metadata();
    const response=await fetch(auth.registration_endpoint,{method:'POST',redirect:'error',signal:AbortSignal.timeout(30000),headers:{'Content-Type':'application/json'},body:JSON.stringify({client_name:'Fluxo Financeiro Local',redirect_uris:[config.redirectUri],grant_types:['authorization_code','refresh_token'],response_types:['code'],token_endpoint_auth_method:'none',scope:config.scopes.join(' ')})});
    if(!response.ok) {
      const failure=await response.text();
      // Erros de cadastro não incluem tokens. Imprimir apenas os códigos padronizados.
      let code;try{code=JSON.parse(failure).error;}catch{}
      throw new Error(`Cadastro HTTP ${response.status}${typeof code==='string'&&/^[a-z_]+$/.test(code)?' ('+code+')':''}.`);
    }
    const client=await response.json();
    if(!client.client_id)throw new Error('Cadastro sem identificador de cliente.');
    if(client.token_endpoint_auth_method && client.token_endpoint_auth_method!=='none')throw new Error('Banco exige autenticação de cliente diferente da solicitada.');
    await save('client',client);
    console.log('Cliente próprio cadastrado. Dados protegidos com DPAPI; nenhuma conta acessada.');
  } else if(command==='login') {
    const {auth}=await metadata(); const client=await load('client');
    const verifier=randomBytes(48).toString('base64url'); const state=randomBytes(32).toString('base64url');
    const url=new URL(auth.authorization_endpoint);
    for(const [key,value] of Object.entries({client_id:client.client_id,response_type:'code',redirect_uri:config.redirectUri,scope:config.scopes.join(' '),state,code_challenge:createHash('sha256').update(verifier).digest('base64url'),code_challenge_method:'S256',resource:config.resource}))url.searchParams.set(key,value);
    const QRCode=(await import('qrcode')).default;
    const qr=await QRCode.toDataURL(url.href,{width:420,margin:3,errorCorrectionLevel:'M'});
    const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
    const setup=`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Conectar Fluxo Financeiro ao PicPay</title><style>body{font:18px/1.5 system-ui;max-width:760px;margin:32px auto;padding:0 22px;color:#173c36}a{color:#075b41}img{display:block;width:320px;max-width:100%;margin:auto}li{margin:12px 0}</style><h1>Conectar o sistema ao PicPay</h1><p>Esta é a configuração do <strong>Fluxo Financeiro Local</strong>, separada do plugin do ChatGPT. Só serão solicitadas consultas de carteira e cofrinhos.</p><p><a href="${escape(url.href)}">Abrir autorização oficial neste computador</a></p><h2>Se a biometria exigir seu celular</h2><img alt="QR da autorização oficial do PicPay" src="${qr}"><ol><li>Leia este QR com a câmera do celular. Confira o domínio <strong>mcp.svc.picpay.com</strong> e o solicitante <strong>Fluxo Financeiro Local</strong>.</li><li>Autorize as consultas e conclua a identificação no banco.</li><li>Ao terminar, o celular pode não conseguir abrir o retorno <strong>127.0.0.1:43971/callback</strong>, pois ele aponta para o próprio aparelho. Nesse caso, copie o endereço completo desse retorno para a barra de endereços do navegador deste computador.</li></ol><p>Não envie o endereço de retorno, senha, PIN ou token pelo chat. O código temporário é usado somente pelo cliente local, junto ao segredo PKCE guardado em memória.</p><p>Esta alternativa por celular ainda precisa ser validada com o PicPay. Nenhum servidor foi publicado. A sessão expira após 15 minutos.</p></html>`;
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
        await save('tokens',{...tokens,obtained_at:Date.now()});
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
  } else if(command==='tools'||command==='read') {
    const tokens=await load('tokens');
    if(tokens.expires_in && Date.now()>=tokens.obtained_at+tokens.expires_in*1000-30000)throw new Error('Acesso expirado; execute login novamente.');
    const mcp=new ReadOnlyMcp(config,tokens.access_token);
    await mcp.initialize();
    if(command==='tools') {
      const catalog=await mcp.listTools();
      const report={checkedAt:new Date().toISOString(),grantedScope:tokens.scope||'Não informado pelo banco',observedLimits:mcp.observedLimits,tools:catalog.map(({name,description,inputSchema,annotations})=>({name,description,inputSchema,annotations}))};
      await fs.writeFile(path.join(local,'tools.json'),JSON.stringify(report,null,2));
      console.log(JSON.stringify(report,null,2));
    } else {
      const name=process.argv[3];
      const result=await mcp.read(name);
      await save('last-read', {tool:name,result,checkedAt:new Date().toISOString()});
      console.log(JSON.stringify({tool:name,isError:result.isError===true,stored:'Resultado protegido com DPAPI; sem valores pessoais no terminal.'}));
    }
  }else throw new Error('Comandos: discover, register, login, tools, read <consulta>.');
}catch(error){console.error(error instanceof Error?error.message:'Falha de integração.');process.exitCode=1;}
