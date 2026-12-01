# Fluxo Financeiro

Planejamento pessoal do ciclo entre o cofrinho vinculado ao **PicPay Card**, a Carteira PicPay e a confirmação da fatura.

**Situação: documentação em revisão.** Não há aplicação implementada ou infraestrutura publicada. Pedro revisa e faz o merge do PR antes do início da implementação.

[Casos de uso e histórias](docs/casos-de-uso.md) · [Implantação e avaliação técnica](docs/implantacao.md) · [Projects privado](https://github.com/users/PHnsilva/projects/16) · [Issues](https://github.com/PHnsilva/fluxo-financeiro/issues)

## O ciclo pretendido

| Quando | Objetivo | Condição |
|---|---|---|
| **Dia 9** | Resgatar do cofrinho para a Carteira PicPay um **valor-alvo igual ao limite máximo do cartão**. | Distinguir alvo e valor que o PicPay libera para resgate. O saldo total do cofrinho não define o alvo. |
| **Dia 10** | Acompanhar a fatura com vencimento nesse dia. | Pedro agenda o pagamento pelo Bradesco; agendamento não comprova liquidação. |
| **Dia 11** | Devolver ao mesmo cofrinho apenas o saldo que sobrou. | Confirmar primeiro a liquidação. Se pendente, aguardar e sinalizar no painel. |

O Pix Agendado Recorrente do Bradesco é independente desse ciclo. Não há direção de transferência entre bancos presumida, nem pagamento de fatura pelo projeto.

**Decisão pendente:** identificar com Pedro qual campo do PicPay significa “limite máximo”: total aprovado/configurado ou disponível para compras. A regra já corrigida é usar o limite como alvo; não substituir esse alvo pelo máximo resgatável. Se o alvo não puder ser atendido, mostrar a diferença e aguardar uma decisão, sem assumir resgate parcial.

## Implantação proposta

![Diagrama de implantação proposto, sem recursos publicados](docs/diagramas/diagrama-implantacao.png)

[Abrir SVG vetorial](docs/diagramas/diagrama-implantacao.svg)

**Cloudflare Workers Free continua como candidato após comparação**, não como tecnologia obrigatória. Uma interface pequena, API leve e agendador no mesmo serviço reduzem a operação. D1 é candidato apenas ao estado persistente dos ciclos e à prevenção de duplicidade, sem cache de aplicação. Autenticação, consumo de CPU, plano/cotas da conta e acesso oficial PicPay ainda precisam de prova. Alternativas e critérios de escolha estão no [documento de implantação](docs/implantacao.md).

## Viabilidade e limites

A [referência pública do MCP PicPay](https://houston-campaign-cdn.picpay.com/campaigns_repository/com.picpay/houston/content_hub/docs-59f87146.html) documenta consultas de saldo, cofrinhos e faturas. Ela não documenta os campos de limite máximo do cartão e de máximo resgatável do cofrinho vinculado, nem operações de aporte e resgate. Publicar uma lista de tools não comprova autorização para um Worker próprio atuar como cliente.

A primeira validação, quando autorizada após o merge, será **somente de leitura**, por canal oficialmente suportado. Movimentações reais dependem de suporte oficial, escopo confirmado e autorização específica. Não coletar senhas, PINs ou tokens em chat, issues, PRs ou arquivos do repositório.

## Escopo e aceite desta entrega

- Um diagrama de implantação em PNG/SVG, com fonte local reproduzível e fronteiras explícitas.
- Um documento de casos de uso com histórias, regras, requisitos e critérios de aceite rastreáveis.
- Este README e o escopo com dependências no Projects privado.
- Um PR de documentação para revisão e merge de Pedro.

Esta etapa não inclui código de aplicação, deploy, cron ativo, criação de conta/serviço, alteração de permissões, pagamento, Pix ou movimentação do cofrinho. Não adicionar serviços pagos, trials ou cobrança por excedente.

## Planejamento e retomada

| Etapa | Entrega | Dependência |
|---|---|---|
| Documentação | [Escopo inicial](https://github.com/PHnsilva/fluxo-financeiro/issues/1) e PR para revisão. | Etapa atual. |
| Definição das regras | [#2](https://github.com/PHnsilva/fluxo-financeiro/issues/2): identificar limite, cofrinho, horário, saldo restante e evidência de liquidação. | Revisão e merge de Pedro. |
| Prova de integração | [#3](https://github.com/PHnsilva/fluxo-financeiro/issues/3): verificar cliente oficial, autorização de leitura, campos e custo zero. | Merge; acesso disponibilizado por canal oficial. |
| Prova de hospedagem | [#4](https://github.com/PHnsilva/fluxo-financeiro/issues/4): confirmar conta pessoal Free, cotas, sessão privada e execução leve. | Merge; nenhuma publicação sem autorização específica. |
| Painel e simulação | [#5](https://github.com/PHnsilva/fluxo-financeiro/issues/5): exibir alvo, disponibilidade, situação e histórico do ciclo. | Regras confirmadas e provas técnicas; primeiro com dados fictícios. |
| Movimentações futuras | [#6](https://github.com/PHnsilva/fluxo-financeiro/issues/6): avaliar aporte/resgate automatizados. | Operações oficiais, consentimento específico e validação de idempotência/conciliação. |

As issues do [Projects](https://github.com/users/PHnsilva/projects/16) detalham o trabalho futuro; sua criação não inicia a implementação. Não há data de entrega presumida.

O código autorizado será mantido neste repositório privado. A cópia canônica local é `C:\Users\peecs\Documents\ChatGPT\fluxo-financeiro`. Trabalhar em branch, um PR focado por issue, e registrar evidências na issue e no PR. Não enviar alterações diretamente à `main`.

## Reproduzir o diagrama

Python 3.12 e Pillow, somente para documentação local:

```powershell
python -m pip install -r tools/documentacao/requirements.txt
python tools/documentacao/implantacao.py
```

O comando apenas grava os arquivos em `docs/diagramas`; não publica infraestrutura. As primitivas de desenho e o padrão visual foram reaproveitados das ferramentas dos repositórios da Siderúrgica por solicitação do proprietário, sem dados corporativos. A origem técnica está identificada no [documento de implantação](docs/implantacao.md).
