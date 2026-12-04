# Fluxo Financeiro

**Carteira PicPay zerada, dinheiro nos cofrinhos e fatura Platinum paga no dia 10.**

Escopo para validação de Pedro. Esta entrega contém documentação e diagrama; não há aplicação, recurso cloud, agendamento bancário ou movimentação financeira implementados.

[Casos de uso e regras](docs/casos-de-uso.md) · [Tecnologias e implantação](docs/implantacao.md) · [PR de revisão](https://github.com/PHnsilva/fluxo-financeiro/pull/7) · [Projects privado](https://github.com/users/PHnsilva/projects/16)

## As três funções do sistema

| Função | Regra |
|---|---|
| **Zerar a carteira** | Detectar Pix e quaisquer créditos recebidos no PicPay e aplicar todo o saldo disponível o quanto antes. Saldo transitório durante o processamento é aceitável; saldo parado não é o estado normal. |
| **Priorizar o rendimento escolhido** | Aportar primeiro no **Cofrinho Turbinado de 121% do CDI** já existente, até a capacidade permitida pelo PicPay. Mandar somente o excedente para o **Cofrinho do Cartão**. |
| **Pagar a fatura** | Quitar integralmente a fatura do **PicPay Card Platinum**, que vence todo dia **10**. Dinheiro só pode sair dos cofrinhos para esse pagamento no próprio dia 10. Ao concluir, a carteira deve voltar a R$ 0. |

O Bradesco está **fora do sistema**: Pedro recebe o salário lá e configura, pelo banco, um Pix agendado recorrente de valor fixo para o PicPay. O sistema começa a atuar quando o dinheiro entra no PicPay. Não lê conta Bradesco, não programa Pix e não transfere entre bancos.

Esta versão substitui o planejamento anterior: **não há resgate no dia 9, valor-alvo pelo limite de compras ou reaplicação adiada para o dia 11**.

## Implantação para validar

![Diagrama de implantação proposto](docs/diagramas/diagrama-implantacao.png)

[Abrir SVG vetorial](docs/diagramas/diagrama-implantacao.svg)

| Tecnologia proposta | Por que usá-la |
|---|---|
| HTML/CSS + TypeScript | Uma tela pequena; sem framework grande ou funções fora do escopo. |
| Cloudflare Worker Free + Static Assets | Interface e uma API leve no mesmo serviço, sem servidor ligado continuamente. |
| Cron Triggers | Detectar saldo por consulta periódica se não existir evento oficial; proposta inicial de intervalo de 1 minuto, a medir. Execução financeira somente com suporte oficial. |
| D1 Free | Configuração dos dois cofrinhos, fatura/ciclo e operações em andamento; proteção contra repetição. Não é cache financeiro. |
| GitHub OAuth + sessão privada | Login de Pedro; autorização por ID no backend, sem acesso a repositórios ou permissões bancárias. |
| Integração oficial PicPay | Consultar e, se o PicPay suportar e autorizar, aportar, resgatar e pagar. É a dependência decisiva. |

Cloudflare é uma **recomendação sujeita à sua validação**, com alternativas e limites detalhados no [documento de implantação](docs/implantacao.md). Nenhum plano pago ou serviço foi ativado.

## Viabilidade: o que falta provar

A [documentação pública do MCP PicPay](https://houston-campaign-cdn.picpay.com/campaigns_repository/com.picpay/houston/content_hub/docs-59f87146.html) lista consultas, mas não documenta aporte, resgate ou pagamento de fatura. Também não comprova autorização para um Worker próprio agir como cliente. Portanto, **a automação completa ainda não está comprovada**.

Débito automático nativo que exige dinheiro parado na carteira antes da cobrança não atende à regra definida. Ele só será uma opção se for possível coordenar o pagamento no dia 10 e confirmar o resultado, sem manter reserva ociosa nem permitir pagamento duplicado. Preferir pagamento direto do cofrinho quando oficialmente disponível e compatível com a prioridade dos saldos.

**Um painel ou lembrete manual não será anunciado como entrega completa:** o aceite exige aplicar os créditos automaticamente e pagar a fatura no dia 10 pelo canal autorizado. A primeira etapa técnica deve ser uma prova de viabilidade dessas operações, antes de construir a aplicação.

## Escopo fechado

Inclui apenas aplicação automática do saldo, prioridade Turbinado → Cartão, pagamento integral no dia 10 e uma tela mínima de estado/erro. Retomada, conciliação e proteção contra duplicidade são parte dessas mesmas funções.

Ficam fora orçamento pessoal, categorias de despesas, relatórios, metas, recomendações de investimento, múltiplos usuários, IA, cache, novas assinaturas e integração Bradesco. Não usar senha/PIN, automação de tela bancária ou APIs privadas obtidas por engenharia reversa.

## Repositório e entrega

- **Canônico:** [PHnsilva/fluxo-financeiro](https://github.com/PHnsilva/fluxo-financeiro), privado.
- **Duplicado:** `PHnsilva/financeiro` estava vazio, sem branches, issues, PRs ou releases; foi arquivado de forma reversível. Não houve exclusão.
- **Cópia local canônica:** `C:\Users\peecs\Documents\ChatGPT\fluxo-financeiro`.
- **Revisão:** atualizar o [PR #7](https://github.com/PHnsilva/fluxo-financeiro/pull/7); Pedro valida tecnologias e escopo e faz o merge antes de iniciar implementação.
- **Backlog:** [#2 regras](https://github.com/PHnsilva/fluxo-financeiro/issues/2), [#3 viabilidade oficial](https://github.com/PHnsilva/fluxo-financeiro/issues/3), [#4 hospedagem](https://github.com/PHnsilva/fluxo-financeiro/issues/4), [#5 aplicação automática](https://github.com/PHnsilva/fluxo-financeiro/issues/5), [#6 pagamento](https://github.com/PHnsilva/fluxo-financeiro/issues/6).

Não fazer merge, deploy, conexão de conta financeira ou movimentações reais como consequência da aprovação documental. Operações financeiras reais exigem o canal oficial e autorização específica.

## Reproduzir o diagrama

Python 3.12 e Pillow 13.0.0 (MIT-CMU), somente para geração local:

```powershell
python -m pip install -r tools/documentacao/requirements.txt
python tools/documentacao/implantacao.py
```

As primitivas de desenho foram reaproveitadas das ferramentas da Siderúrgica por solicitação de Pedro, sem dados corporativos. O gerador apenas salva SVG/PNG.
