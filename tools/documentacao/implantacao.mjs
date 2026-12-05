// Apresentação local do modelo PlantUML: não integra nem movimenta contas.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const { Resvg } = createRequire(import.meta.url)(process.env.RESVG_MODULE || '@resvg/resvg-js');
const base = fs.readFileSync(path.join(here, 'modelo-plantuml.svg'), 'utf8');
if (!base.includes('<?plantuml 1.2026.9?>')) throw new Error('Atualize o modelo com a ferramenta PlantUML 1.2026.9.');
const escape = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;');
const label = (x, y, text, size=22, color='#29445a', weight=400) => `<text x="${x}" y="${y}" font-family="Arial, sans-serif" font-size="${size}" fill="${color}" font-weight="${weight}">${escape(text)}</text>`;
const asset = (name, x, y, w, h) => {
  const mime = name.endsWith('.png') ? 'image/png' : 'image/svg+xml';
  return `<image x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet" href="data:${mime};base64,${fs.readFileSync(path.join(here, 'icons', name)).toString('base64')}"/>`;
};
const glass = (x,y,w,h,r=24) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="url(#glass)" stroke="#fff" stroke-width="2" filter="url(#shadow)"/><path d="M${x+r},${y+2}H${x+w-r}" stroke="#fff" stroke-width="2" opacity=".9"/>`;
// Os nós e textos vêm do SVG da ferramenta SlothEngineer. Somente posição,
// aparência e logos são compostos aqui; o PlantUML continua sendo a fonte estrutural.
function entity(name,x,y,ox,oy,scale=1,icon) {
  const match = base.match(new RegExp(`<g class="entity" data-qualified-name="${name}"[^>]*>([\\s\\S]*?)</g>`));
  if (!match) throw new Error(`Nó ausente: ${name}`);
  let content = match[1].replace(/ textLength="[^"]*"/g,'').replaceAll('fill="#F1F1F1"','fill="url(#glass)" filter="url(#shadow)"').replaceAll('stroke:#181818;stroke-width:0.5;', 'stroke:#fff;stroke-width:1.5;').replaceAll('fill="#000"','fill="#203b50"');
  for (const [from,to] of Object.entries({automacao:'automação',creditos:'créditos',Cartao:'Cartão',operacoes:'operações',recuperacao:'recuperação',Consulta:'Consulta',Operacoes:'Operações',preco:'preço','121 por cento':'121%'})) content=content.replaceAll(from,to);
  return `<g transform="translate(${x} ${y}) scale(${scale}) translate(${-ox} ${-oy})">${content}${icon ? asset(icon,ox+20,oy+22,70,46):''}</g>`;
}
const arrow=(d,dashed=false)=>`<path d="${d}" fill="none" stroke="#5e7e94" stroke-width="2.5" ${dashed?'stroke-dasharray="8 7"':''} marker-end="url(#arrow)"/>`;
const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1800" height="1240" viewBox="0 0 1800 1240">
<title>Fluxo Financeiro — implantação proposta sem interface</title>
<desc>TypeScript no Cloudflare Workers Free, acionado por Cron, com D1 e Workers Secrets; acesso oficial PicPay condicionado à validação. Turbinado primeiro, excedente no Cartão, pagamento da fatura dia 10.</desc>
<defs>
 <linearGradient id="bg" x2="1" y2="1"><stop stop-color="#edf4fb"/><stop offset=".5" stop-color="#f3f1fb"/><stop offset="1" stop-color="#e5f3ec"/></linearGradient>
 <linearGradient id="glass" x2=".3" y2="1"><stop stop-color="#fff" stop-opacity=".91"/><stop offset="1" stop-color="#fff" stop-opacity=".52"/></linearGradient>
 <filter id="shadow" x="-25%" y="-25%" width="160%" height="180%"><feDropShadow dx="0" dy="13" stdDeviation="15" flood-color="#56758e" flood-opacity=".14"/></filter>
 <filter id="blur"><feGaussianBlur stdDeviation="65"/></filter>
 <marker id="arrow" markerWidth="10" markerHeight="10" refX="8" refY="4" orient="auto"><path d="M0 0L8 4L0 8" fill="none" stroke="#5e7e94" stroke-width="1.3"/></marker>
</defs>
<rect width="1800" height="1240" fill="url(#bg)"/>
<g filter="url(#blur)" opacity=".3"><ellipse cx="290" cy="450" rx="260" ry="190" fill="#ffd2ac"/><ellipse cx="850" cy="820" rx="250" ry="180" fill="#bcc9fb"/><ellipse cx="1520" cy="470" rx="230" ry="210" fill="#a1e5bd"/></g>
${label(65,66,'FLUXO FINANCEIRO  /  ARQUITETURA PARA APROVAÇÃO',18,'#526c80',700)}
${label(65,125,'Dinheiro aplicado. Fatura paga no dia 10.',44,'#172f43',700)}
${label(65,169,'Carteira PicPay R$ 0 após cada processamento • saldo transitório aceito • sem interface na entrega inicial',23)}
${glass(65,199,1670,60,18)}${label(88,238,'Créditos recebidos → Turbinado 121% CDI até a capacidade → excedente no Cofrinho do Cartão',25,'#264b42',700)}
${glass(55,290,1040,720,30)}${glass(1235,290,510,720,30)}
${asset('cloudflare-official.svg',84,314,160,57)}${label(274,350,'Conta pessoal • Workers Free',30,'#203b50',700)}
${label(84,387,'EXECUÇÃO E ESTADO  /  SEM SERVIDOR LIGADO',16,'#61768a',700)}
${asset('picpay-official.png',1260,313,90,57)}${label(1367,349,'PicPay',30,'#203b50',700)}
${label(1262,386,'CONTA PESSOAL • DINHEIRO NO BANCO',16,'#61768a',700)}
${entity('CF.CRON',85,445,505.5,889.5,.95)}
${entity('CF.WORKER',400,420,445.5,557.5,1.35,'cloudflare-workers.svg')}
${asset('typescript-official.svg',875,438,35,35)}
${entity('CF.D1',400,800,1193,768,.90,'cloudflare-d1.svg')}
${entity('CF.SECRETS',760,800,1210,565.5,1)}
${entity('PP.API',1260,435,415,133,1,'picpay-official.png')}
${entity('PP.MONEY',1260,800,1164,164,1.10)}
${arrow('M344 525H390')}${label(347,504,'invoca',15)}
${arrow('M930 548H1247',true)}${label(975,509,'HTTPS / MCP',19,'#385a71',700)}${label(959,537,'acesso condicionado',17)}
${arrow('M565 702V790')}${label(578,757,'binding SQL',18)}
${arrow('M840 702V790')}${label(855,757,'credenciais',18)}
${arrow('M1480 625V650H1710V772H1480V790',true)}${label(1288,700,'Aporte, resgate e pagamento:',20,'#356150',700)}${label(1288,730,'operações a comprovar',20)}
${label(90,973,'Proposta: consulta por minuto, condicionada aos limites oficiais do PicPay.',21)}
${label(1262,970,'Nenhuma movimentação nesta entrega.',19,'#356150',700)}
${glass(55,1040,1040,130,24)}${label(83,1083,'Infraestrutura prevista: US$ 0/mês',28,'#203b50',700)}
${label(83,1120,'Workers Free + D1 Free dentro das cotas; plano e uso da conta ainda a conferir.',21)}
${label(83,1150,'Preço e elegibilidade da API PicPay ainda não confirmados. Total zero não comprovado.',20)}
${glass(1235,1040,510,130,24)}${label(1262,1083,'S3+ futura • interface opcional',25,'#203b50',700)}
${label(1262,1120,'Registrada no Projects; não bloqueia',21)}${label(1262,1150,'a automação inicial sem tela.',21)}
${label(65,1210,'Modelo: PlantUML / ferramenta local SlothEngineer • apresentação vetorial glassmorphism • logos obtidos dos fornecedores • 04/12/2026',16,'#60768a')}
</svg>`;
const out=path.join(root,'docs/diagramas');
fs.writeFileSync(path.join(out,'diagrama-implantacao.svg'),svg);
fs.writeFileSync(path.join(out,'diagrama-implantacao.png'),new Resvg(svg,{fitTo:{mode:'width',value:2700},font:{loadSystemFonts:true}}).render().asPng());
console.log('SVG e PNG gerados a partir do modelo PlantUML e assets oficiais.');
