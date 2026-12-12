# Payday

**Objetivo de automação pessoal sem interface:** carteira PicPay zerada após cada processamento, dinheiro primeiro no Turbinado de 121% do CDI, excedente no Cofrinho do Cartão e fatura Platinum quitada no dia 10.

## Situação em 12/12/2026

**Extrato da conta também testado com sucesso.** O cliente consulta saldos, cofrinhos, faturas e movimentações recentes. Novo escopo candidato: [Payday como fornecedor de dados para o Slothmind](docs/dados-financeiros.md), sem outra interface. A API HTTP/integração ainda não existe; o consumidor correto precisa ser confirmado. [Diagrama da proposta](docs/diagramas/dados-financeiros.png). O teto de R$ 20 mil do Turbinado foi informado por Pedro como condição da própria oferta, sem comprovação de capacidade via API. Separar dinheiro no Cofrinho do Cartão não comprova pagamento automático quando há Limite Aprovado.

Consultar extrato local: `npm.cmd run picpay -- read statements_list --capabilities`. Resultado protegido por DPAPI; consulta padrão recente, não histórico completo. Aporte, resgate e pagamento continuam sem operação exposta pelo servidor.

Pedro aceita sobra temporária na carteira após quitar a fatura. Salário fixo, outras entradas e pagamento mensal foram separados no [refinamento do escopo](docs/viabilidade-2026-12-12.md#refinamento-após-explicação-do-titular): aporte nativo programado a validar na conta, monitoramento pelo Payday e operações assistidas pelo app/PicPay AI. A prioridade é quitar a dívida exata no dia 10, de preferência diretamente do Turbinado. Se houver passagem pela carteira, calcular somente o necessário; não adotar retirada fixa de R$ 1.500. Pagamento direto do Turbinado e execução recorrente não foram comprovados.

**Leitura funciona; movimentações não são expostas pelo MCP oficial.** A autorização existente foi reutilizada, quatro consultas reais funcionaram e o catálogo continua com 17 consultas em duas versões MCP. TypeScript e 41 testes passaram.

[Relatório de viabilidade e proposta mista](docs/viabilidade-2026-12-12.md) · [PDF](docs/viabilidade-2026-12-12.pdf) · [PR consolidado #11](https://github.com/PHnsilva/payday/pull/11) · [Projects](https://github.com/users/PHnsilva/projects/16)

Os PRs #7, #9 e #10 foram substituídos pelo #11, agora contra main; branches e commits preservados. Sem merge ou deploy. O código do motor e planejador é local/simulado; não há executor bancário real.

**Proposta para validar:** Payday consulta e identifica pendências; Pedro aplica/resgata/paga no app. Programação nativa pode reduzir tarefas, mas não comprova varredura de todo crédito nem pagamento automático direto dos cofrinhos para esta modalidade de cartão. Carteira sempre zerada deixa de ser garantia automática neste modo e depende de ação humana. O objetivo original abaixo permanece como referência, com integração transacional bloqueada.

Execução disponível: npm.cmd run picpay -- inspect --capabilities para leituras e npm.cmd run observe para snapshot/planejamento protegido. Se a capacidade do Turbinado for desconhecida, o planejamento para; não presume cofrinho cheio. Monitor recorrente e avisos ainda não implementados. Reutilize as credenciais existentes; veja [conexão local](docs/conexao-local.md).

![Operação mista proposta e responsabilidades](docs/diagramas/operacao-mista.png)

## Objetivo original - integração integral bloqueada

1. Detectar Pix/créditos recebidos e aplicar todo o saldo disponível o quanto antes. Saldo transitório é aceitável durante processamento; sucesso exige carteira R$ 0.
2. Aportar no **Cofrinho Turbinado 121%** até a capacidade oficial; só o excedente vai ao **Cofrinho do Cartão**.
3. Retirar dinheiro dos cofrinhos **somente no dia 10**, para pagar integralmente a fatura do **PicPay Card Platinum**; conciliar e aplicar eventual sobra.
4. Registrar resultado, falha e recuperação de forma privada, sem tela própria ou relatórios.

Bradesco está fora: Pedro configura no próprio banco o Pix recorrente do salário para o PicPay. Não há resgate no dia 9, alvo pelo limite de compras ou reaplicação adiada ao dia 11.

## Tecnologia e hospedagem planejadas

| Componente | Escolha |
|---|---|
| Linguagem | **TypeScript** |
| Hospedagem e execução | **Cloudflare Workers Free** |
| Agendamento | **Cron Triggers**, referência de 1 minuto, sujeita aos limites PicPay |
| Estado e recuperação | **D1 Free**, sem cache financeiro |
| Credenciais autorizadas | **Workers Secrets** |
| Integração financeira | **MCP/API oficial PicPay**, com validação transacional ainda bloqueada por acesso/contratos |
| Interface e login próprio | **Fora da entrega inicial; Sprint S3+ futura/opcional no Projects** |

![Implantação sem interface, com ícones das tecnologias](docs/diagramas/diagrama-implantacao.png)

[Modelo editável](docs/diagramas/implantacao.json) · [Casos de uso em PNG](docs/diagramas/casos-de-uso.png)

Não criar Static Assets, OAuth GitHub, domínio ou API pública de negócios nesta fase. O consentimento oficial PicPay, se necessário à integração, é distinto de uma tela própria do sistema.

## Resultado da validação da API — 04/12/2026

**Ainda não é possível afirmar que o canal oficial fornece tudo para este sistema.** A validação pública foi realizada, e não apenas deixada como tarefa futura:

- Catálogo MCP: consultas de carteira, cofrinhos e faturas documentadas; aporte, resgate, capacidade de novos aportes e quitação da própria fatura não têm contrato suficiente no catálogo consultado.
- Metadados OAuth oficiais: anunciam `piggy_bank.write` e `pix.write`, além de leitura, refresh token, PKCE e registro de cliente. É um indício de escrita; não prova quais operações podem ser executadas na conta nem sua gratuidade.
- Sondagem de inicialização sem credenciais: **HTTP 401**. Conta real e lista autenticada de ferramentas não foram acessadas; nenhum cliente foi registrado.
- APIs Business/Checkout/One-Click são voltadas a lojas. O “Cofre” do Checkout é armazenamento de cartões de compradores, não os cofrinhos de investimento.

A [matriz de evidências e fontes](docs/implantacao.md) explica cada requisito, a cobertura e os bloqueios. A investigação de 06/12 encontrou conexão oficial gratuita para clientes comuns e funções nativas parciais; ainda falta comprovar um canal que execute todas as regras sem intervenção. Veja a avaliação atualizada no documento de implantação. Não solicitar senha/PIN/token por chat, usar API privada do app ou simular pagamento de loja como se quitasse a própria fatura.

O escopo integral exige suporte transacional. Em 12/12, Pedro autorizou avaliar uma entrega mista; ela está descrita no relatório e não equivale à garantia automática original.

## Custos

- **Infraestrutura prevista: US$ 0/mês**, permanecendo em Workers Free/D1 Free e dentro das franquias.
- **PicPay/API e canal de aviso: custo ainda não confirmado.**
- **Total ponta a ponta: não pode ser garantido como zero ainda.** Nenhuma contratação, assinatura nova ou upgrade será feita sem comprovar a condição gratuita.
- Referência de carga: 1.440 gatilhos/dia para consulta por minuto. Plano/cotas livres da conta pessoal e CPU ainda precisam de prova antes de publicar.

Fontes e cálculo estão no [documento de implantação](docs/implantacao.md).

## Planejamento e continuidade

| Sprint | Entrega | Condição |
|---|---|---|
| **S0** | Elegibilidade/API, operações oficiais, capacidade e custo zero; arquitetura local. | Bloqueio atual de acesso/contratos; apenas documentação por enquanto. |
| **S1** | Aplicação automática e recuperação, **sem interface**. | Desenvolvimento autorizado; depende da prova transacional da S0. |
| **S2** | Pagamento integral no dia 10 e conciliação, **sem interface**. | Operação oficialmente suportada e saldo apto. |
| **S3+ futura** | [#8: interface opcional de acompanhamento e acesso](https://github.com/PHnsilva/payday/issues/8). | Automação aceita primeiro; não bloqueia S1/S2. |

Issues e dependências estão no [Projects privado](https://github.com/users/PHnsilva/projects/16). Sem datas presumidas.

Canônico: `PHnsilva/payday`, privado, com cópia local em `C:\Users\peecs\Documents\ChatGPT\payday`. O duplicado vazio `PHnsilva/financeiro` foi arquivado reversivelmente.

**Escopo aprovado e implementação autorizada por Pedro em 06/12/2026.** A integração transacional continua pendente de canal oficial suficiente; o PR documental permanece aberto, sem merge automático. Não houve deploy, recurso cloud, cadastro OAuth PicPay ou movimentação. Publicação e operações reais exigem autorização específica.

## Acompanhar o projeto

| Objetivo | Diagrama e aceite | Issue | Situação em 06/12/2026 |
|---|---|---|---|
| Escopo e arquitetura | Implantação PNG + modelos JSON; UC01-UC03 | [#1](https://github.com/PHnsilva/payday/issues/1) / [PR #11 consolidado](https://github.com/PHnsilva/payday/pull/11) | Escopo aprovado; diagramas refeitos com Nodiagranm. |
| Integração da conta comum | Matriz de capacidades e alternativas oficiais | [#3](https://github.com/PHnsilva/payday/issues/3) | Conexão gratuita existe; operação integral autônoma ainda não comprovada. |
| Aplicar créditos | UC01, CT01, RN01-RN04 | [#5](https://github.com/PHnsilva/payday/issues/5) | Planejado; depende de capacidade e escrita oficiais. |
| Pagar no dia 10 | UC02, CT02, RN05-RN11 | [#6](https://github.com/PHnsilva/payday/issues/6) | Planejado; avaliar regra nativa pelo tipo de limite. |
| Recuperação | UC03, CT03-CT07 | [#5](https://github.com/PHnsilva/payday/issues/5) / [#6](https://github.com/PHnsilva/payday/issues/6) | Parte obrigatória das duas automações. |
| Interface | CT08 futuro | [#8](https://github.com/PHnsilva/payday/issues/8) | S3+ futura, opcional. |

[PDF de implantação](docs/implantacao.pdf) · [PDF de casos de uso](docs/casos-de-uso.pdf). Fontes editáveis em Markdown e JSON no repositório. Um item só deve ser concluído com seu critério comprovado; autorização para desenvolver não é prova de integração funcionando.

## Reproduzir os diagramas

Ferramenta obrigatória: [Nodiagranm](https://github.com/PHnsilva/nodiagranm), instalação local em C:\Users\peecs\Documents\ChatGPT\diagramas. Versão instalada: 0.2.0 de desenvolvimento. A entrada descreve elementos e relações; a ferramenta calcula todo o layout e entrega PNG offline. Nenhum conteúdo privado foi copiado para o repositório público da ferramenta.

```powershell
node C:\Users\peecs\Documents\ChatGPT\diagramas\bin\nodiagranm.js docs/diagramas/implantacao.json -o docs/diagramas/diagrama-implantacao.png
node C:\Users\peecs\Documents\ChatGPT\diagramas\bin\nodiagranm.js docs/diagramas/casos-de-uso.json -o docs/diagramas/casos-de-uso.png
```

O catálogo instalado ainda não oferece logos Cloudflare, Workers, D1, TypeScript ou PicPay. Por isso, eles são identificados por texto; os pictogramas de hospedagem/banco/instância representam a notação, não marcas. Não desenhar logos por fora nem usar um gerador alternativo. Versão, evidências e limitações em [implantação](docs/implantacao.md#7-diagramas-com-nodiagranm).
