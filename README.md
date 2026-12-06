# Fluxo Financeiro

**Automação pessoal sem interface:** carteira PicPay zerada após cada processamento, dinheiro primeiro no Turbinado de 121% do CDI, excedente no Cofrinho do Cartão e fatura Platinum quitada no dia 10.

## Implementação em andamento — 06/12/2026

- [PR #9: cliente próprio MCP/OAuth local](https://github.com/PHnsilva/fluxo-financeiro/pull/9): autenticação concluída, quatro consultas reais e renovação automática testadas. Credenciais protegidas por DPAPI; escrita bloqueada. Consentimento e token conferidos; HTTP direto confirma 17 consultas. A ajuda oficial exclui movimentações neste MCP.
- [PR #10: motor de aplicação e recuperação](https://github.com/PHnsilva/fluxo-financeiro/pull/10): TypeScript, diário SQL/D1 e simulação executável; testado localmente, sem escrita bancária ligada.
- [PR #11: planejamento da fatura](https://github.com/PHnsilva/fluxo-financeiro/pull/11): calcula apenas o necessário no dia 10 e bloqueia pendência/duplicidade; executor bancário ainda pendente.

Os PRs estão empilhados: #7 → #9 → #10 → #11. Não houve merge, deploy ou movimentação. O plugin ChatGPT está conectado, mas três consultas reais retornaram restrição de lista VIP. O cliente próprio autorizado conseguiu consultar os dados e renovar a sessão. Não é necessário reinstalar o plugin.

**Ainda falta implementar:** adaptadores transacionais reais, executor/conciliação da fatura e Worker agendado com credenciais cloud. O motor e o planejador estão testados com banco simulado; não há automação bancária em produção. [Estado detalhado](docs/implantacao.md).

Para configurar o cliente: `npm.cmd ci --ignore-scripts`, `npm.cmd run picpay -- login` e abrir `http://127.0.0.1:43971/`. [Passos e limites observados](docs/conexao-local.md). Não expor esse servidor na rede nem enviar o endereço de retorno, código ou token pelo chat.

[Regras e casos de uso](docs/casos-de-uso.md) · [Validação da API, tecnologias e custos](docs/implantacao.md) · [PR #7](https://github.com/PHnsilva/fluxo-financeiro/pull/7) · [Projects](https://github.com/users/PHnsilva/projects/16)

## Escopo inicial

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

**Painel, lembrete ou execução manual não contam como entrega completa.** Sem suporte transacional suficiente, a implementação completa não deve começar.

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
| **S3+ futura** | [#8: interface opcional de acompanhamento e acesso](https://github.com/PHnsilva/fluxo-financeiro/issues/8). | Automação aceita primeiro; não bloqueia S1/S2. |

Issues e dependências estão no [Projects privado](https://github.com/users/PHnsilva/projects/16). Sem datas presumidas.

Canônico: `PHnsilva/fluxo-financeiro`, privado, com cópia local em `C:\Users\peecs\Documents\ChatGPT\fluxo-financeiro`. O duplicado vazio `PHnsilva/financeiro` foi arquivado reversivelmente.

**Escopo aprovado e implementação autorizada por Pedro em 06/12/2026.** A integração transacional continua pendente de canal oficial suficiente; o PR documental permanece aberto, sem merge automático. Não houve deploy, recurso cloud, cadastro OAuth PicPay ou movimentação. Publicação e operações reais exigem autorização específica.

## Acompanhar o projeto

| Objetivo | Diagrama e aceite | Issue | Situação em 06/12/2026 |
|---|---|---|---|
| Escopo e arquitetura | Implantação PNG + modelos JSON; UC01-UC03 | [#1](https://github.com/PHnsilva/fluxo-financeiro/issues/1) / [PR #7](https://github.com/PHnsilva/fluxo-financeiro/pull/7) | Escopo aprovado; diagramas refeitos com Nodiagranm. |
| Integração da conta comum | Matriz de capacidades e alternativas oficiais | [#3](https://github.com/PHnsilva/fluxo-financeiro/issues/3) | Conexão gratuita existe; operação integral autônoma ainda não comprovada. |
| Aplicar créditos | UC01, CT01, RN01-RN04 | [#5](https://github.com/PHnsilva/fluxo-financeiro/issues/5) | Planejado; depende de capacidade e escrita oficiais. |
| Pagar no dia 10 | UC02, CT02, RN05-RN11 | [#6](https://github.com/PHnsilva/fluxo-financeiro/issues/6) | Planejado; avaliar regra nativa pelo tipo de limite. |
| Recuperação | UC03, CT03-CT07 | [#5](https://github.com/PHnsilva/fluxo-financeiro/issues/5) / [#6](https://github.com/PHnsilva/fluxo-financeiro/issues/6) | Parte obrigatória das duas automações. |
| Interface | CT08 futuro | [#8](https://github.com/PHnsilva/fluxo-financeiro/issues/8) | S3+ futura, opcional. |

[PDF de implantação](docs/implantacao.pdf) · [PDF de casos de uso](docs/casos-de-uso.pdf). Fontes editáveis em Markdown e JSON no repositório. Um item só deve ser concluído com seu critério comprovado; autorização para desenvolver não é prova de integração funcionando.

## Reproduzir os diagramas

Ferramenta obrigatória: [Nodiagranm](https://github.com/PHnsilva/nodiagranm), instalação local em C:\Users\peecs\Documents\ChatGPT\diagramas. Versão instalada: 0.2.0 de desenvolvimento. A entrada descreve elementos e relações; a ferramenta calcula todo o layout e entrega PNG offline. Nenhum conteúdo privado foi copiado para o repositório público da ferramenta.

```powershell
node C:\Users\peecs\Documents\ChatGPT\diagramas\bin\nodiagranm.js docs/diagramas/implantacao.json -o docs/diagramas/diagrama-implantacao.png
node C:\Users\peecs\Documents\ChatGPT\diagramas\bin\nodiagranm.js docs/diagramas/casos-de-uso.json -o docs/diagramas/casos-de-uso.png
```

O catálogo instalado ainda não oferece logos Cloudflare, Workers, D1, TypeScript ou PicPay. Por isso, eles são identificados por texto; os pictogramas de hospedagem/banco/instância representam a notação, não marcas. Não desenhar logos por fora nem usar um gerador alternativo. Versão, evidências e limitações em [implantação](docs/implantacao.md#7-diagramas-com-nodiagranm).
