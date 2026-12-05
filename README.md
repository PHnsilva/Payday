# Fluxo Financeiro

**Automação pessoal sem interface:** carteira PicPay zerada após cada processamento, dinheiro primeiro no Turbinado de 121% do CDI, excedente no Cofrinho do Cartão e fatura Platinum quitada no dia 10.

[Regras e casos de uso](docs/casos-de-uso.md) · [Validação da API, tecnologias e custos](docs/implantacao.md) · [PR #7](https://github.com/PHnsilva/fluxo-financeiro/pull/7) · [Projects](https://github.com/users/PHnsilva/projects/16)

## Escopo inicial

1. Detectar Pix/créditos recebidos e aplicar todo o saldo disponível o quanto antes. Saldo transitório é aceitável durante processamento; sucesso exige carteira R$ 0.
2. Aportar no **Cofrinho Turbinado 121%** até a capacidade oficial; só o excedente vai ao **Cofrinho do Cartão**.
3. Retirar dinheiro dos cofrinhos **somente no dia 10**, para pagar integralmente a fatura do **PicPay Card Platinum**; conciliar e aplicar eventual sobra.
4. Registrar resultado, falha e recuperação de forma privada, sem tela própria ou relatórios.

Bradesco está fora: Pedro configura no próprio banco o Pix recorrente do salário para o PicPay. Não há resgate no dia 9, alvo pelo limite de compras ou reaplicação adiada ao dia 11.

## Tecnologia e hospedagem selecionadas para aprovação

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

[Abrir SVG](docs/diagramas/diagrama-implantacao.svg)

Não criar Static Assets, OAuth GitHub, domínio ou API pública de negócios nesta fase. O consentimento oficial PicPay, se necessário à integração, é distinto de uma tela própria do sistema.

## Resultado da validação da API — 04/12/2026

**Ainda não é possível afirmar que o canal oficial fornece tudo para este sistema.** A validação pública foi realizada, e não apenas deixada como tarefa futura:

- Catálogo MCP: consultas de carteira, cofrinhos e faturas documentadas; aporte, resgate, capacidade de novos aportes e quitação da própria fatura não têm contrato suficiente no catálogo consultado.
- Metadados OAuth oficiais: anunciam `piggy_bank.write` e `pix.write`, além de leitura, refresh token, PKCE e registro de cliente. É um indício de escrita; não prova quais operações podem ser executadas na conta nem sua gratuidade.
- Sondagem de inicialização sem credenciais: **HTTP 401**. Conta real e lista autenticada de ferramentas não foram acessadas; nenhum cliente foi registrado.
- APIs Business/Checkout/One-Click são voltadas a lojas. O “Cofre” do Checkout é armazenamento de cartões de compradores, não os cofrinhos de investimento.

A [matriz de evidências e fontes](docs/implantacao.md) explica cada requisito, a cobertura e os bloqueios. A etapa seguinte é obter acesso oficialmente autorizado e contratos/preço para as operações essenciais. Não solicitar senha/PIN/token por chat, usar API privada do app ou simular pagamento de loja como se quitasse a própria fatura.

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
| **S1** | Aplicação automática e recuperação, **sem interface**. | Aceite de Pedro e prova transacional da S0. |
| **S2** | Pagamento integral no dia 10 e conciliação, **sem interface**. | Operação oficialmente suportada e saldo apto. |
| **S3+ futura** | [#8: interface opcional de acompanhamento e acesso](https://github.com/PHnsilva/fluxo-financeiro/issues/8). | Automação aceita primeiro; não bloqueia S1/S2. |

Issues e dependências estão no [Projects privado](https://github.com/users/PHnsilva/projects/16). Sem datas presumidas.

Canônico: `PHnsilva/fluxo-financeiro`, privado, com cópia local em `C:\Users\peecs\Documents\ChatGPT\fluxo-financeiro`. O duplicado vazio `PHnsilva/financeiro` foi arquivado reversivelmente.

**Somente documentação nesta entrega.** Pedro valida e faz o merge antes da implementação. Não houve deploy, recurso cloud, cadastro OAuth PicPay ou movimentação. Publicação e operações reais exigem autorização específica.

## Reproduzir o diagrama

A estrutura foi gerada com a ferramenta PlantUML local do [SlothEngineer](https://github.com/PHnsilva/SlothEngineer), a referência encontrada nos repositórios pessoais. O acabamento glassmorphism, a profundidade dos cards e os logos oficiais são uma camada vetorial local. Não há geração de ícones por IA nem redesenho das marcas.

Com Node.js e npm disponíveis:

```powershell
npm install --prefix tools/documentacao
node tools/documentacao/implantacao.mjs
```

O SVG estrutural está versionado. Para regenerá-lo após editar o PlantUML, veja [procedimento, fontes e licenças](docs/implantacao.md#7-ícones-e-reprodução). Os geradores são ferramentas de documentação; não são implementação do sistema financeiro.
