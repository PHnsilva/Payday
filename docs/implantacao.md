# Implantação, validação PicPay e custos

**Arquitetura planejada: automação sem interface**, em **TypeScript sobre Cloudflare Workers Free**, com **Cron Triggers, D1 Free e Workers Secrets**. Nenhuma aplicação foi implementada ou publicada.

![Diagrama de implantação sem interface](diagramas/diagrama-implantacao.png)

[Modelo JSON editável](diagramas/implantacao.json) · [Regras e casos de uso](casos-de-uso.md) · [Projects](https://github.com/users/PHnsilva/projects/16)

## 1. Resultado da validação da API — evidências de 04 e 06/12/2026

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

### Conta comum PicPay: alternativas verificadas em 06/12/2026

Pedro confirmou que usa apenas a conta normal e não possui acesso de desenvolvedor contratado. A pesquisa passa a partir dessa condição, sem exigir que ele já tenha uma API.

| Caminho oficial | O que foi comprovado | Limite para este sistema |
|---|---|---|
| [Conexão PicPay com ChatGPT](https://meajuda.picpay.com/hc/pt-br/articles/54356196742163-Como-conectar-o-PicPay-ao-ChatGPT) | O PicPay descreve conexão gratuita da própria conta, com autenticação pessoal. | Não equivale a acesso transacional autônomo por Worker. Login, senha e biometria só no fluxo oficial, feitos pelo titular. |
| [Página oficial MCP](https://houston-campaign-cdn.picpay.com/campaigns_repository/com.picpay/houston/content_hub/index-6f3c431d.html) | Anuncia operações e gerenciamento de cofrinhos com aprovação pelo celular. | A aprovação interativa pode impedir a execução sem intervenção; catálogo público ainda não descreve os contratos necessários. |
| [Programação nativa de aporte](https://meajuda.picpay.com/hc/pt-br/articles/21447548686227) | Valor/frequência/dia, com opção de guardar o saldo disponível quando inferior ao valor programado. | Não comprova gatilho a cada crédito nem divisão automática por capacidade entre dois cofrinhos. Um valor alto programado não resolve o excedente com garantia. |
| [PicPay AI para guardar dinheiro](https://meajuda.picpay.com/hc/pt-br/articles/53982999156243-Como-guardar-dinheiro-e-consultar-rendimento-do-cofrinho-pelo-PicPay-AI) | Permite pedir aporte por chat e confirmar detalhes. | Não foi encontrada regra persistente de varredura integral nem autorização programática para nosso sistema. |
| [Pagamento nativo do Cofrinho do Cartão](https://meajuda.picpay.com/hc/pt-br/articles/360049446172-Como-pagar-a-fatura-do-meu-PicPay-Card) | Para quem tem apenas Limite do Cofrinho, a ajuda informa pagamento automático após 19h do vencimento, se ainda não pago. | Pedro confirmou Limite Aprovado em 06/12: a condição de somente Limite do Cofrinho não corresponde à conta. Não usar esta regra como solução. |
| [Limite Extra/Aprovado](https://meajuda.picpay.com/hc/pt-br/articles/50495848033171-Como-fica-o-pagamento-da-fatura-do-PicPay-Card-quando-ganho-Limite-Extra-ou-Limite-Aprovado) | Ajuda distingue pagamento manual com cofrinho de débito automático com carteira. | Resgate por inadimplência depois de dias de atraso não é solução: descumpre o dia 10 e gera encargos. |

**Resultado:** existe uma rota gratuita de conexão para a conta comum e recursos nativos úteis. Ainda não foi demonstrada uma combinação que cumpra integralmente as regras sem intervenção. Não afirmar impossibilidade definitiva; também não anunciar o sistema concluído. O conector PicPay não apareceu na busca de plugins do Codex em 06/12, mas foi localizado no diretório web do ChatGPT: [PicPay oficial](https://chatgpt.com/plugins/plugin_asdk_app_69fe28c7b668819198e19fbac2783d2f). A página identifica desenvolvedor PicPay e versão 2.0.1. A sessão do navegador não está autenticada no ChatGPT; conexão e permissões não foram concedidas. Nenhuma integração de terceiro foi instalada.

**Tipo de limite confirmado:** Pedro vê Limite Aprovado no app; o pagamento automático exclusivo do Limite do Cofrinho não atende à conta atual. O limite para compras não define a quantia a resgatar: usar o saldo devedor da fatura.

**Próximo teste concreto:** conectar o plugin oficial encontrado, com login e revisão de permissões pelo titular, e então examinar somente as ferramentas de leitura e sua elegibilidade. A página pública não lista as operações autenticadas nem comprova suporte ao Worker. Qualquer ampliação de permissões será apresentada no fluxo oficial; nada de senha/PIN/token em chat. Se as operações necessárias não estiverem expostas, a pergunta ao suporte é se há consentimento recorrente e canal de integração para aporte, resgate e pagamento da própria fatura. Nenhuma mensagem foi enviada em nome de Pedro.

O escopo e o início do desenvolvimento foram autorizados em 06/12. Isso substitui a espera de nova aprovação do escopo, mas não comprova acesso bancário nem autoriza deploy, merge, novas cobranças ou movimentações de teste. Não implementar endpoints supostos, automação de tela ou captura da sessão privada do app para contornar a lacuna.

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

Não houve deploy, cadastro OAuth PicPay, teste autenticado ou transação nesta entrega. O escopo foi aprovado em 06/12; o PR continua aberto para revisão dos artefatos.

## 7. Diagramas com Nodiagranm

Ferramenta obrigatória: [PHnsilva/nodiagranm](https://github.com/PHnsilva/nodiagranm), instalação local C:\Users\peecs\Documents\ChatGPT\diagramas, versão 0.2.0 de desenvolvimento. README e avisos locais consultados. Alterações preexistentes da instalação foram preservadas; nenhuma mudança na ferramenta ou release foi feita.

- [Implantação PNG](diagramas/diagrama-implantacao.png) e [JSON](diagramas/implantacao.json): hospedagem, componentes, tecnologias e integração pendente.
- [Casos de uso PNG](diagramas/casos-de-uso.png) e [JSON](diagramas/casos-de-uso.json): UC01-UC03 e participantes; associações não representam telas ou execução manual.

Os modelos não têm coordenadas, imagens externas ou ajustes manuais. A CLI calcula o layout e renderiza offline, sem serviço pago. Os status distinguem proposto/pendente; nada foi implementado ou publicado. Os PNGs foram conferidos em resolução original; a implantação exige zoom no PR.

Limitação do catálogo instalado: sem logos Cloudflare, Workers, D1, TypeScript e PicPay. Identificação por texto; símbolos de hospedagem/banco/instância são notacionais. Não há logos substitutos, retoque ou renderizador alternativo. O gerador customizado e o PlantUML anteriores foram removidos.

Comandos de reprodução no README; --check valida o modelo sem gerar PNG. Código da ferramenta permanece UNLICENSED, com licenças próprias de dependências/fontes. Este projeto continua privado e seus modelos não foram copiados para o repositório público da ferramenta.

A instrução global C:\Users\peecs\.codex\AGENTS.md foi conferida em 06/12: já exige Nodiagranm em projetos novos e revisão dos existentes. A regra também consta do AGENTS.md deste repositório.
