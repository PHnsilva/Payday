# Implantação, validação PicPay e custos

> Atualização de 12/12/2026: PR único #11 e nova validação em [relatório de viabilidade](viabilidade-2026-12-12.md). Consultas reais continuam funcionando; operação mista é proposta para aceite. A documentação abaixo preserva o objetivo integral e a investigação anterior.

**Arquitetura planejada: automação sem interface**, em **TypeScript sobre Cloudflare Workers Free**, com **Cron Triggers, D1 Free e Workers Secrets**. Cliente local, motor de aplicação e planejador de fatura implementados em branches de desenvolvimento; nenhum deploy. Integração transacional ainda não comprovada.

![Diagrama de implantação sem interface](diagramas/diagrama-implantacao.png)

[Modelo JSON editável](diagramas/implantacao.json) · [Regras e casos de uso](casos-de-uso.md) · [Projects](https://github.com/users/PHnsilva/projects/16)

## 1. Resultado da validação da API — 06/12/2026

O cliente próprio foi cadastrado e autenticado com consentimento do titular. Consultou carteira, cofrinhos, lista de faturas e detalhe da fatura atual; a renovação automática também funcionou. O plugin ChatGPT é independente e sua restrição de lista VIP não impediu essas leituras pelo sistema.

O titular concedeu todos os escopos funcionais publicados relevantes ao pedido ampliado: wallet.read, piggy_bank.read, piggy_bank.write, pix.read e pix.write, além de openid. Mesmo assim, tools/list retornou **17 ferramentas declaradas de leitura**. A listagem local não filtra ferramentas mutantes. Não há autorização adicional pendente para esses escopos; repetir login não comprova operações ausentes.

| Necessidade | Evidência atual | Pendência |
| --- | --- | --- |
| Saldo da carteira | Consulta real aceita | Confirmar condições para aporte |
| Cofrinhos e saldos | Consulta real aceita | Capacidade monetária do Turbinado e resgatável livre do Cartão não vieram |
| Fatura Platinum | Lista e detalhe consultados | Total não prova dívida restante após pagamento parcial |
| Aporte/resgate | Escopos concedidos | Nenhum contrato executável exposto no catálogo |
| Quitar a própria fatura | Consulta de dados disponível | Pagamento e confirmação não expostos |
| Renovação | Refresh token e renovação reais | Persistência rotativa segura na cloud ainda pendente |
| Execução autônoma | Nenhuma movimentação foi testada | Exigência de confirmação por ação/idempotência e custos transacionais não comprovados |

**Resultado:** integração de leitura comprovada; automação financeira completa ainda sem canal transacional comprovado para esta conta/cliente. [Procedimento, evidências e limites](conexao-local.md). O motor e o planejador podem ser testados localmente sem simular que já há escrita bancária ligada.

### Canais oficiais e alternativas

O [MCP oficial](https://houston-campaign-cdn.picpay.com/campaigns_repository/com.picpay/houston/content_hub/index-6f3c431d.html) anuncia operações com aprovação pelo celular; o [catálogo público](https://houston-campaign-cdn.picpay.com/campaigns_repository/com.picpay/houston/content_hub/docs-59f87146.html) documenta consultas. O anúncio e os escopos não substituem os contratos ausentes no catálogo autenticado.

As APIs Business/Checkout tratam de recebimentos e e-commerce; não foi comprovado acesso aos cofrinhos PF. Open Finance também não comprova aporte/resgate interno dos cofrinhos para um cliente pessoal gratuito. Não usar endpoints privados do app nem automação de tela para preencher essa lacuna.

A programação nativa de aporte permite valor/dia e comportamento na falta de saldo, mas não foi comprovado gatilho por crédito e divisão por capacidade entre os dois cofrinhos. PicPay AI permite pedidos por conversa, sem prova de regra persistente e autônoma para este sistema.

Pedro confirmou Limite Aprovado. A regra de pagamento automático exclusiva de quem tem somente Limite do Cofrinho não corresponde à conta. Limite de compras não define o resgate: a referência é a dívida real da fatura. Resgate por inadimplência após atraso não atende ao vencimento dia 10.

### O que falta para concluir a integração

Obter contratos oficiais acessíveis ao cliente para aporte, resgate e quitação da fatura, com capacidade monetária, dívida restante, resultado/idempotência, condições de consentimento recorrente e custo zero verificável. Não assumir que outro pedido idêntico de permissões resolve a ausência de ferramentas. Mensagens ao suporte, movimentações e deploy dependem de autorização própria; nenhuma dessas ações foi realizada.

## Implementação existente e restante

| Parte | Estado real |
| --- | --- |
| Cliente MCP/OAuth local — PR #9 | Consultas e renovação verificadas no banco; diagnóstico de escopos e catálogo executável |
| Motor de aplicação — PR #10 | Coordenação, intenção persistente, recuperação e prioridade Turbinado/Cartão implementadas; banco simulado nos testes |
| Diário D1 — PR #10 | SQL e adaptador implementados; testes locais com SQLite, sem banco D1 remoto criado |
| Planejador da fatura — PR #11 | Calcula etapas, dia 10 em São Paulo e condições de bloqueio; ainda não executa resgate/pagamento |
| Adaptadores financeiros reais | Não implementados: faltam os contratos oficiais de aporte/resgate/pagamento e dados de capacidade/dívida restante |
| Executor e conciliação da fatura | Não implementados: precisam executar/retomar etapas e confirmar quitação sem duplicidade |
| Worker agendado e credenciais cloud | Não implementados: faltam entrypoint, configuração, armazenamento/rotação segura e integração com os motores |
| Produção | Sem deploy, agendamento ativo ou dinheiro movimentado |

Portanto, o sistema completo ainda não funciona de ponta a ponta. Os testes das regras não são testes de transações bancárias reais. O bloqueio externo atual e os itens de código restantes são distintos.

O diagnóstico de HTTP/token e a ajuda oficial convergem para um MCP de consulta. [Evidências e conclusão](conexao-local.md). A [ajuda do banco](https://meajuda.picpay.com/hc/pt-br/articles/54860607226003-O-que-%C3%A9-o-PicPay-no-Claude-e-o-que-d%C3%A1-pra-consultar) exclui movimentações nessa integração; não resolver isso pedindo os mesmos escopos novamente.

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

Houve cadastro OAuth, consentimento e testes autenticados de leitura/renovação; não houve deploy nem transação. O escopo foi aprovado em 06/12; o PR continua aberto para revisão dos artefatos.

## 7. Diagramas com Nodiagranm

Ferramenta obrigatória: [PHnsilva/nodiagranm](https://github.com/PHnsilva/nodiagranm), instalação local C:\Users\peecs\Documents\ChatGPT\diagramas, versão 0.2.0 de desenvolvimento. README e avisos locais consultados. Alterações preexistentes da instalação foram preservadas; nenhuma mudança na ferramenta ou release foi feita.

- [Implantação PNG](diagramas/diagrama-implantacao.png) e [JSON](diagramas/implantacao.json): hospedagem, componentes, tecnologias e integração pendente.
- [Casos de uso PNG](diagramas/casos-de-uso.png) e [JSON](diagramas/casos-de-uso.json): UC01-UC03 e participantes; associações não representam telas ou execução manual.

Os modelos não têm coordenadas, imagens externas ou ajustes manuais. A CLI calcula o layout e renderiza offline, sem serviço pago. Os status distinguem proposto/pendente; nada foi implementado ou publicado. Os PNGs foram conferidos em resolução original; a implantação exige zoom no PR.

Limitação do catálogo instalado: sem logos Cloudflare, Workers, D1, TypeScript e PicPay. Identificação por texto; símbolos de hospedagem/banco/instância são notacionais. Não há logos substitutos, retoque ou renderizador alternativo. O gerador customizado e o PlantUML anteriores foram removidos.

Comandos de reprodução no README; --check valida o modelo sem gerar PNG. Código da ferramenta permanece UNLICENSED, com licenças próprias de dependências/fontes. Este projeto continua privado e seus modelos não foram copiados para o repositório público da ferramenta.

A instrução global C:\Users\peecs\.codex\AGENTS.md foi conferida em 06/12: já exige Nodiagranm em projetos novos e revisão dos existentes. A regra também consta do AGENTS.md deste repositório.
