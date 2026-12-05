# Implantação, validação PicPay e custos

**Decisão para aprovação: automação sem interface**, em **TypeScript sobre Cloudflare Workers Free**, com **Cron Triggers, D1 Free e Workers Secrets**. Nenhuma aplicação foi implementada ou publicada.

![Diagrama de implantação sem interface](diagramas/diagrama-implantacao.png)

[SVG vetorial](diagramas/diagrama-implantacao.svg) · [Regras e casos de uso](casos-de-uso.md) · [Projects](https://github.com/users/PHnsilva/projects/16)

## 1. Resultado da validação da API — 04/12/2026

**A documentação pública disponível não é suficiente para implementar e validar a automação completa. Há indícios oficiais de escrita nos cofrinhos, mas as operações efetivas da conta ainda não foram inspecionadas com autenticação.** Não concluir que o serviço só permite leitura nem que já permite o sistema inteiro.

| Necessidade | Evidência oficial observada | Conclusão |
|---|---|---|
| Consultar carteira | MCP documenta `balance_account_get`, inclusive saldo disponível e bloqueado. | Contrato público de leitura existe; conta real não foi consultada. |
| Identificar os cofrinhos/saldos | `piggy_list` documenta nome, saldo e identificador. | Leitura documentada. Não comprova a capacidade de novos aportes do Turbinado. |
| Saber quando o Turbinado está cheio | O contrato público não expõe capacidade restante de aporte. `limite_atingido` indica quantidade de cofrinhos, não teto de dinheiro. | Dado essencial ainda não validado. |
| Consultar fatura Platinum | `cards_invoices_list` e `cards_invoice_get` descrevem faturas, vencimento e data de pagamento. | Leitura documentada; provar identidade da fatura e semântica de quitação integral. |
| Aportar/resgatar nos dois cofrinhos | Metadados OAuth oficiais anunciam `piggy_bank.write`; catálogo público consultado não descreve essas operações. | Indício positivo de escrita, sem endpoints/tools, limites, idempotência e regras comprovados. |
| Pagar a própria fatura | Há `pix.write` nos metadados, mas não operação pública de quitação do próprio PicPay Card. | Pix genérico não comprova pagamento da fatura. Falta validar operação e resultado. |
| Detectar cada crédito | Extrato/consulta existem no catálogo; não foi comprovado webhook de crédito da conta PF. | Consulta periódica é o desenho escolhido; frequência permitida pelo PicPay precisa de confirmação. |
| Executar sem confirmação a cada operação | Descoberta OAuth anuncia authorization_code, refresh_token e PKCE S256. | Isso não prova consentimento para transações autônomas ou renovação permanente. |
| Usar cliente pessoal próprio e não pagar API | Metadados anunciam endpoint de registro de cliente; não foram encontradas condições públicas suficientes de elegibilidade e preço para este uso PF. | Não foi cadastrado cliente nem confirmada gratuidade da integração. |

**Verificações efetivamente realizadas:** leitura do catálogo e dos portais oficiais; tentativa anônima de inicialização MCP retornou **HTTP 401**; leitura dos metadados públicos de recurso e autorização confirmou os escopos acima. Não foi feita chamada autenticada a saldo, cofrinhos ou faturas, registro de aplicativo, concessão de acesso ou movimentação financeira.

Metadados observados:
- [Recurso protegido MCP](https://mcp.svc.picpay.com/.well-known/oauth-protected-resource/v2/mcp).
- [Servidor de autorização MCP](https://mcp.svc.picpay.com/.well-known/oauth-authorization-server/v2/mcp).
- Emissor/recurso: `https://mcp.svc.picpay.com/v2/mcp`.
- Registro/authorize/token são divulgados pelo servidor; não foram acionados para cadastrar cliente ou obter tokens.

### Por que as APIs comerciais não resolvem a lacuna

O [portal Developers Business](https://developers-business.picpay.com/) trata de aceitar pagamentos, checkout, Pix de loja, links e emissão de boletos. O [One-Click](https://developers-business.picpay.com/wallet/one-click/guides/oauth2-flow) requer relação de e-commerce com o PicPay. O [“Cofre” do Checkout](https://developers-business.picpay.com/checkout/docs/features/vault) armazena cartões de compradores: não é um Cofrinho de investimento.

Essas integrações não comprovam aporte/resgate dos cofrinhos PF ou pagamento da própria fatura. Também não usar endpoints privados do app, engenharia reversa, senha/PIN, automação de tela bancária ou testes com dinheiro real para preencher a documentação ausente.

### O que falta para concluir a viabilidade

Inspecionar `tools/list` pelo canal oficialmente autorizado, começando com permissões de leitura, e obter do PicPay:
1. Elegibilidade de cliente próprio para esta conta pessoal e condições de preço.
2. Tools/contratos de aporte e resgate, incluindo Turbinado 121%, capacidade de aporte e Cofrinho do Cartão.
3. Método para quitar a fatura Platinum no dia 10, sem antecipar resgate nem deixar reserva ociosa.
4. Consentimento exigido para cada ação, limites de consulta, expiração/renovação e retorno de resultado/idempotência.
5. Ambiente de testes ou procedimento oficial sem movimentação real.

Não registrar cliente nem conceder novas permissões financeiras sem autorização específica. Sem essas respostas, **a implementação transacional fica bloqueada**, e um serviço de consulta ou lembrete não será anunciado como entrega suficiente.

## 2. Tecnologia e hospedagem definidas

| Componente | Escolha inicial | Justificativa |
|---|---|---|
| Linguagem | TypeScript | Regras e adaptador em um código pequeno; valores monetários em centavos, sem ponto flutuante para decisões. |
| Hospedagem | Cloudflare Workers **Free** | Execução gerenciada sem servidor continuamente ligado; HTTPS de saída para o PicPay. |
| Agendamento | Cron Triggers | Um gatilho por minuto, condicionado aos limites PicPay; regra de dia 10 em America/Sao_Paulo, configuração do gatilho em UTC. |
| Persistência | Cloudflare D1 **Free** | Estado/retomada, operação em andamento e unicidade por conta/fatura. Não é cache financeiro. |
| Credenciais | Workers Secrets e mecanismo oficial de renovação | Apenas credenciais autorizadas. Se o protocolo exigir armazenamento rotativo adicional, validar proteção e custo antes de implementar. |
| Integração bancária | MCP/API oficial PicPay | Fonte e executor do dinheiro; contrato transacional ainda não validado. |
| Operação | Console privado Cloudflare, estado mínimo e registro de falhas | Sem página de produto, login próprio, API pública de negócios ou payload financeiro completo em logs. |
| Interface | **Somente Sprint S3+ futura/opcional** | Não é dependência da automação; autenticação e tecnologia de frontend serão decididas nessa etapa. |

Não criar Static Assets, OAuth GitHub, domínio, tela, microserviços, filas, IA ou cache na entrega inicial. O consentimento OAuth do **PicPay** para configurar a integração é diferente de uma interface própria do produto e pode continuar sendo necessário.

O Worker inicial não deve expor rotas HTTP de operação financeira. Eventual callback exigido pelo consentimento oficial deve ser mínimo e validado separadamente. Implantação e acesso de manutenção são feitos pelas ferramentas do provedor e do repositório.

## 3. Funcionamento e limites

Crédito recebido → consulta oficial → coordenação por conta → Turbinado até a capacidade → excedente no Cofrinho do Cartão → conciliação → carteira R$ 0.

Dia 10 → verificar a fatura e dinheiro apto → pagamento direto do cofrinho quando suportado, ou resgate/pagamento coordenados → confirmação → aplicar sobra → carteira R$ 0.

A varredura não pode reaplicar a quantia que está pagando a fatura. Resposta incerta bloqueia repetição até conciliar. D1 preserva o estado, mas lock local não substitui idempotência do banco. Só retirar dos cofrinhos no dia 10 para a fatura; não antecipar no dia 9.

Consulta a cada minuto é a frequência técnica selecionada para a prova, não uma garantia de processamento instantâneo. Se o PicPay limitar consultas ou exigir confirmação interativa a cada transferência, isso pode impedir o requisito de automação autônoma.

## 4. Custos — sem prometer gratuidade não comprovada

| Item | Valor mensal previsto | Base e condição |
|---|---:|---|
| Workers Free + Cron | **US$ 0** | Dentro da franquia pública; não ativar Workers Paid. |
| D1 Free | **US$ 0** | Dentro da franquia pública e dos limites por banco. |
| Domínio, interface, OAuth GitHub, frontend | **US$ 0 nesta fase** | Não serão contratados/criados. |
| Bibliotecas TypeScript/MCP | Sem licença comercial prevista | Selecionar dependências gratuitas e conferir licença antes da implementação. |
| Integração/API PicPay | **Não confirmado** | Não há preço/elegibilidade PF suficiente na evidência consultada. Não contratar ou testar serviços potencialmente cobrados sem confirmar custo zero. |
| Aviso externo de falha | **Não definido** | Canal gratuito ainda a escolher; não pressupor SMS, WhatsApp ou API paga. |
| **Total do sistema funcionando** | **Ainda não validável** | Infraestrutura pode ficar em US$ 0; a gratuidade ponta a ponta depende do PicPay e do canal de aviso. |

Referências públicas verificadas em 04/12/2026:
- [Workers Free](https://developers.cloudflare.com/workers/platform/pricing/): 100 mil requisições/dia e 10 ms de CPU por execução. O [limite de Cron](https://developers.cloudflare.com/workers/platform/limits/) também é 10 ms no Free; espera de rede não é CPU. Há até 5 Cron Triggers por conta.
- [D1 Free](https://developers.cloudflare.com/d1/platform/pricing/): 5 milhões de linhas lidas/dia, 100 mil escritas/dia e 5 GB totais; sujeitas a índices e limites por banco. Franquia excedida interrompe operações no Free.
- Um gatilho/minuto = **1.440 execuções/dia**, ou **43.200 em 30 dias**, antes de repetições e eventos extras. Exemplo de orçamento técnico com 4 leituras indexadas e 2 escritas pequenas por ciclo: 5.760 leituras e 2.880 escritas/dia. É estimativa de desenho, não medição; operação e índices podem alterar a contagem.
- Plano e uso compartilhado da **conta pessoal** Cloudflare ainda não foram consultados. Validar antes de publicar; nenhuma conta VDL deve ser usada.
- Não criar pipeline pago, upgrade, assinatura PicPay nova ou serviço de logs/alertas cobrado. Custos e tributos dos produtos financeiros já existentes não são custo da hospedagem e não foram simulados.

## 5. Alternativas e decisão

| Alternativa | Resultado |
|---|---|
| **Worker Free + D1 + Cron** | Selecionada para aprovação: automação pequena, sem UI e sem servidor ligado. A execução real espera a validação PicPay. |
| Render Free | Serviço hiberna; [Cron Jobs](https://render.com/docs/cronjobs) têm cobrança mínima. Não escolhido para custo zero. |
| GitHub Actions agendado | Não escolhido para rotina financeira por minuto: [agendamento mínimo de 5 minutos e possibilidade de atraso](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule); cota de repo privado também precisaria de validação. |
| Computador pessoal | Dependência de máquina/rede ligadas não atende à autonomia desejada. |
| Só funções nativas PicPay | [Programação de aporte](https://meajuda.picpay.com/hc/pt-br/articles/21447548686227) não comprova divisão automática do excedente entre dois destinos; [débito automático](https://meajuda.picpay.com/hc/pt-br/articles/31857287503507-Como-funciona-o-d%C3%A9bito-autom%C3%A1tico-do-PicPay-Card) depende de saldo na carteira. Não comprovam o escopo integral. |

## 6. Sprints e aceite

- **S0 — Viabilidade:** concluir acesso oficial, operações, autorização, custo zero, capacidade e janela da fatura. Sem essa evidência, não iniciar implementação transacional.
- **S1 — Automação sem interface:** configurar e simular regras, coordenação, recuperação e aplicação dos créditos, após aprovação.
- **S2 — Pagamento do dia 10:** provar quitação, conciliação e retorno à carteira R$ 0. Parte obrigatória do escopo.
- **S3+ — Interface futura/opcional:** tela de acompanhamento e seu acesso, somente depois das automações; registrada no Projects, sem compromisso de data.

Não houve deploy, cadastro OAuth PicPay, teste autenticado ou transação nesta entrega. O PR continua para Pedro validar.

## 7. Ícones e reprodução

### Ferramenta encontrada e aplicada

Referência: [PHnsilva/SlothEngineer — ferramenta PlantUML](https://github.com/PHnsilva/SlothEngineer/blob/main/src/modeling/plantuml.ts), disponível localmente em sofiie-agents. Foi usado o adaptador real renderDiagram com Java local e PlantUML 1.2026.9; não o cliente remoto de referência. A fonte é [diagrama-implantacao.puml](diagramas/diagrama-implantacao.puml), e o SVG estrutural resultante está em tools/documentacao/modelo-plantuml.svg.

O PlantUML gera componentes, textos e relações. A apresentação recompõe os nós em posições legíveis e adiciona transparência, sombras e logos, preservando a topologia. Glassmorphism não é uma função nativa declarada da ferramenta. Não foi alterado o código da referência nem copiado conteúdo de trabalho VDL.

### Assets oficiais

| Identificação | Origem oficial | Asset local |
|---|---|---|
| Cloudflare | [Página de marca](https://www.cloudflare.com/en-gb/logo/) e CDN do fornecedor | cloudflare-official.svg |
| Workers | [cloudflare/cloudflare-docs](https://github.com/cloudflare/cloudflare-docs/blob/production/src/icons/workers.svg) | cloudflare-workers.svg |
| D1 | [cloudflare/cloudflare-docs](https://github.com/cloudflare/cloudflare-docs/blob/production/src/icons/d1.svg) | cloudflare-d1.svg |
| TypeScript | [Branding oficial](https://www.typescriptlang.org/branding/) | typescript-official.svg |
| PicPay | Ícone publicado no [catálogo oficial MCP](https://houston-campaign-cdn.picpay.com/campaigns_repository/com.picpay/houston/content_hub/docs-59f87146.html) | picpay-official.png |

Arquivos preservam proporções e cores originais; Workers/D1 são os pictogramas monocromáticos oficiais da documentação. Cron e Workers Secrets são identificados por texto, sem inventar logos nem usar o ícone de outro produto. Marcas pertencem aos fornecedores e são usadas para identificação; não há alegação de parceria/endosso. Não atribuir CC0 a esses arquivos. Proveniência exata em tools/documentacao/icons/README.md.

### Reprodução local

Para o acabamento a partir do modelo versionado, executar npm install --prefix tools/documentacao e node tools/documentacao/implantacao.mjs. Dependência fixada: @resvg/resvg-js 2.6.2, licença MPL-2.0; usada somente para renderizar SVG/PNG localmente, sem API cobrada.

Para alterar a estrutura:
1. Editar docs/diagramas/diagrama-implantacao.puml.
2. Na cópia local do SlothEngineer, preparar sua ferramenta PlantUML conforme instruções do próprio repositório. Java precisa estar disponível; não é dependência do Worker.
3. Definir SLOTH_ENGINEER_PATH com o caminho dessa cópia e executar o script tools/documentacao/atualizar-modelo.mjs deste projeto com o carregador tsx da referência: node <SlothEngineer>/node_modules/tsx/dist/cli.mjs <FluxoFinanceiro>/tools/documentacao/atualizar-modelo.mjs.
4. Executar o renderizador local. Mudanças de tamanho/layout exigem ajustar as posições da apresentação e inspecionar o PNG novamente.

Validação realizada: renderização pela ferramenta local, composição SVG/PNG com assets oficiais e inspeção visual. Links internos, estrutura SVG e integridade PNG também são verificados. Não é teste da aplicação financeira, que ainda não existe.
