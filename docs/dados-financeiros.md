# Payday como fornecedor de dados financeiros
Revisão: 12/12/2026. Direcionamento candidato para validação; a API HTTP e a integração ao consumidor ainda não foram implementadas.

## Resultado comprovado
O cliente próprio acessa o MCP oficial PicPay, renova o consentimento existente e consulta a conta. O catálogo autenticado oferece 17 consultas. Não expõe aporte, resgate ou pagamento: o escopo de investir dinheiro e quitar faturas automaticamente não está viável por esse canal. O motor e o planejador locais não movimentam dinheiro no banco.

A consulta de extrato da conta foi executada com sucesso pelo cliente próprio nesta revisão. Retornou dados estruturados e movimentações reais. Dados financeiros, nomes, identificadores e tokens foram protegidos por DPAPI fora do Git. A evidência publicada contém somente status e nomes de campos. TypeScript e 41 testes passaram depois de habilitar explicitamente essa consulta de leitura no cliente; escrita continua recusada.

## Cobertura por recurso
| Recurso | Situação comprovada | Limitação |
|---|---|---|
| Saldo da carteira | Consulta real testada | Não representa patrimônio dos cofrinhos |
| Cofrinhos | Lista e saldos consultados de verdade | Não comprova capacidade restante, rendimento contratado ou resgate livre |
| Faturas do cartão | Lista e detalhe consultados de verdade | Total não comprova dívida restante após pagamento parcial |
| Extrato da conta | statements_list executado com dados estruturados e lançamentos | Somente recente; não é extrato de cofrinho, fatura detalhada nem pagamentos futuros |
| Lançamentos do cartão | Ferramenta consta no catálogo | Ainda não testada pelo cliente local |
| Contas/boletos e lançamentos futuros | bills_slips_list consta no catálogo | Ainda não testada; não equivale a pagamento executável |
| Extrato individual de cofrinho | Mencionado em descrições do servidor | Ferramenta correspondente não aparece no catálogo observado; não prometer esse recurso |
| Aporte, resgate e quitação | Nenhuma ferramenta transacional exposta | Não atendido pelo Payday atual |

## Extrato: teste e limites
Comando já disponível: npm.cmd run picpay -- read statements_list --capabilities.

O retorno testado contém dias e período, com transações agrupadas. Os lançamentos incluem data/hora, descrição, contraparte, tipo, fluxo, status, forma de pagamento e valor. Há identificador técnico para conciliação; não expor esse identificador ao usuário da interface. A estrutura real diverge de nomes simplificados da descrição pública; o futuro adaptador precisa normalizar o contrato observado.

O catálogo anuncia últimos 7 dias por padrão, período máximo de 90 dias e limite padrão de 15. O teste foi com parâmetros padrão. Não foi verificado histórico completo, paginação, ausência de truncamento ou carga contínua. A CLI read atual não recebe filtros de período; uma API deverá validar e encaminhar filtros e indicar cobertura/incompletude. Não prometer 90 dias completos ou histórico permanente com base nessa única consulta.

Evidência sanitizada: docs/evidencias/extrato-2026-12-12.json. Não armazenar payload financeiro em Markdown, issues ou logs. Falha de consulta é erro/indisponibilidade, nunca saldo zero nem lista vazia fabricada.

## Novo escopo candidato
História: como usuário do meu sistema de gestão econômica, quero consultar saldos, movimentações e faturas PicPay por uma integração de leitura, para acompanhar receitas, despesas e obrigações sem lançar tudo manualmente.

Payday pode fornecer a camada de integração e o sistema consumidor manter a interface de gestão. Não é necessário criar outra interface no Payday. Slothmind é o nome informado pelo titular; o repositório correspondente não foi identificado. PHnsilva/SlothMint foi encontrado e seu README trata de produtos digitais, freelance e recebimentos; confirmar se é o mesmo sistema antes de integrar.

Proposta de contrato interno, ainda não implementado:
- GET /v1/balances: saldo disponível/bloqueado, moeda, fonte e horário da consulta.
- GET /v1/piggies: cofrinhos e saldos; capacidade ou resgate desconhecidos continuam desconhecidos.
- GET /v1/statements: movimentos da conta com filtro de período e limite, cobertura declarada e chave interna estável quando fornecida pelo banco.
- GET /v1/invoices e GET /v1/invoices/:id: identificação, vencimento, situação e total; dívida restante somente se comprovada.
- Lançamentos detalhados e contas a pagar entram depois de teste específico das ferramentas disponíveis.

Requisitos da próxima entrega: autenticar o consumidor, não expor tokens PicPay, representar valores monetários sem perda de precisão, evitar duplicação de movimentos e separar transferência interna de receita/despesa. Identificação fiscal e contraparte devem ser minimizadas ao que a gestão realmente precisa. Não registrar corpo financeiro em logs.

A API deve responder com erro e contexto de falha quando o banco negar acesso, limitar frequência ou exigir reautenticação. Limite padrão de resultados e consulta parcial não podem ser apresentados como extrato integral. Uma sincronização incremental persistente exige projeto próprio de armazenamento e política de retenção; cache de aplicação continua fora do escopo.

## Divisão dos cofrinhos e pagamento
Pedro informou que seu Turbinado tem teto de R$ 20.000. Registrar como condição da oferta da conta informada pelo titular, não como teto universal validado nem capacidade calculável pela API. Não substituir por valor público genérico e não codificar esse valor fixo no motor de aporte sem contrato/configuração próprios.

Ele considera separar dinheiro entre Turbinado e Cofrinho do Cartão para pagar pelo segundo. Isso não comprova automação integral. Na modalidade com Limite Extra ou Aprovado, a ajuda oficial informa que pagamento direto do cofrinho exige escolha no app; o débito automático utiliza saldo na carteira. O pagamento automático do cofrinho no vencimento documentado para quem tem somente Limite do Cofrinho não deve ser presumido para a conta que já declarou Limite Aprovado.

Não alterar a modalidade de crédito ou vínculos dos cofrinhos para tentar encaixar a solução. Não contratar produtos nem contar com pagamento por atraso. A distribuição entre cofrinhos também não pode ser executada pela API atual.

## Tecnologia e continuidade
Reaproveitar o cliente Node.js 24/TypeScript/JavaScript e a proteção DPAPI para execução local. Nesta revisão não foi criado servidor HTTP nem serviço permanente; não há URL de dados disponível para o consumidor. Para um Slothmind hospedado, é necessário escolher um caminho de execução acessível e proteger a sessão fora do DPAPI antes de publicar.

Hospedagem, disponibilidade, cotas e custo de uma API cloud devem ser verificados quando o local de execução do consumidor for confirmado. Nenhum recurso pago, deploy ou serviço recorrente foi criado. O diagrama diferencia consultas locais implementadas de API e consumidor propostos.

Aceite desta rodada: extrato real consultado, limites documentados e opção de novo escopo registrada. Aceite futuro: contrato consumido de ponta a ponta pelo sistema correto, dados financeiros protegidos, tratamento de indisponibilidade e prova de cobertura dos movimentos. Automação de pagamentos/investimentos permanece não atendida e não deve ser encerrada como concluída.

![Payday como fornecedor de consultas](diagramas/dados-financeiros.png)
[Modelo editável](diagramas/dados-financeiros.json).

## Fontes
- Referência de engenharia consultada: [Triangulum, revisão 42a9c8d](https://github.com/PHnsilva/Triangulum/tree/42a9c8d7d11754849c920fd345a48081895795e5) (README, AGENTS e guia iniciar-projeto). Aplicada a separação entre evidência, proposta e aceite, sem copiar estrutura do acervo. Nodiagranm local 0.2.0 foi usado para o PNG. [Dodocx, revisão 8c736ae](https://github.com/PHnsilva/Dodocx/tree/8c736ae0a4d6a50463123c640281b2e906568c22): o README integrado ainda se apresenta como docuforma e não documenta comando executável; foi mantido o exportador ReportLab já existente no Payday, com inspeção do PDF. Não há wireframe ou mudança de Projects nesta rodada.
- [Catálogo oficial](https://houston-campaign-cdn.picpay.com/campaigns_repository/com.picpay/houston/content_hub/docs-59f87146.html), complementado pelo schema e retorno autenticados de statements_list.
- [Pagamento com Limite Extra/Aprovado](https://meajuda.picpay.com/hc/pt-br/articles/50495848033171-Como-fica-o-pagamento-da-fatura-do-PicPay-Card-quando-ganho-Limite-Extra-ou-Limite-Aprovado).
- [Como pagar a fatura](https://meajuda.picpay.com/hc/pt-br/articles/360049446172-Como-pagar-a-fatura-do-meu-PicPay-Card).
