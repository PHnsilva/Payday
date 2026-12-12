# Payday: viabilidade e proposta de operação mista
Data da revisão: 12/12/2026. Status: testes de leitura concluídos; proposta de escopo para validação de Pedro.

## Resultado
A autenticação funciona. O canal oficial acessível ao cliente próprio continua somente de consulta: não fornece contratos executáveis de aporte, resgate ou pagamento. O escopo integral permanece bloqueado. A alternativa viável é usar o Payday para consultas e identificação de pendências, com movimentações no app e automações nativas quando disponíveis na conta.

Não houve movimentação, novo cadastro, mudança de permissões, contratação, deploy ou merge nesta revisão. O consentimento existente foi reutilizado: estava válido e já abrangia todos os escopos funcionais relevantes publicados. Novo login não acrescentaria as operações ausentes.

## Autorização e teste do servidor
- Descoberta oficial consultada novamente. Endpoint protegido sem credencial retornou HTTP 401.
- Renovação/acesso autenticado funcionaram; escopos da resposta OAuth e do JWT coincidem. Emissor, audiência e cliente conferem; o recurso aceitou o token. Assinatura não verificada localmente.
- wallet.read, piggy_bank.read/write e pix.read/write já concedidos. offline_access consta dos metadados, mas refresh_token já funciona: não é permissão para movimentar.
- MCP 2025-06-18 e 2025-11-25 retornaram 17 consultas, nenhuma operação declarada mutante; servidor PicPay MCP Gateway 3.2.4. Não há escopo funcional faltante na avaliação.
- Consultas reais de carteira, cofrinhos, lista e detalhe da fatura concluíram sem erro, com dados estruturados. Resultados pessoais protegidos com DPAPI, fora do Git.
- Modo observe executado: observation_only, paused, motivo capacidade oficial do Turbinado desconhecida, writesEnabled=false.
- TypeScript sem erros e 41 testes aprovados, incluindo recusa de escrita, renovação e recuperação simulada. Esses testes não comprovam movimentação bancária.
- Nenhum limite de requisições foi observado nos cabeçalhos inspecionados. Não presumir acesso ilimitado nem iniciar consultas por minuto sem limites acordados.

O problema comprovado não é falta de consentimento, filtro do cliente ou versão MCP. O banco anuncia escopos write, mas não entrega ferramentas correspondentes neste catálogo. A razão interna dessa diferença não foi publicada. Não enviar nomes adivinhados de operações nem usar API privada ou automação da tela bancária.

## O que pode ser automatizado
| Processo | Disponível hoje | Limite |
|---|---|---|
| Conectar e renovar sessão | Implementado e testado no cliente próprio | Reautenticar se o banco revogar ou expirar a renovação |
| Consultar carteira e cofrinhos | Implementado e testado | Saldo não é capacidade restante nem resgate livre |
| Consultar fatura e vencimento | Leitura real comprovada | Total não comprova dívida restante após pagamento parcial |
| Detectar carteira com saldo e preparar ação humana | Viável com as consultas existentes | Hoje há execução local sob demanda; monitor recorrente e aviso ainda precisam de implementação |
| Aportar Turbinado e mandar excedente ao Cartão | Manual no app; sem operação MCP | Não inferir capacidade pelo saldo ou limite do cartão |
| Resgatar e pagar a fatura no dia 10 | Manual no app; opções nativas parciais abaixo | Payday não pode executar nem garantir quitação |
| Confirmar pagamento | Consulta pode apoiar conciliação | Sem status conclusivo, manter pendência e conferir comprovante/app |

## Automações nativas: aproveitamento e limites
O app permite programar valor, frequência e dia para guardar dinheiro, com escolha de comportamento quando faltar saldo. Isso pode atender parte do salário fixo. Não comprova varredura de qualquer Pix recebido, programação disponível no Turbinado específico nem transbordo automático ao Cofrinho do Cartão. Confirmar esses recursos na oferta da conta antes de configurar. Nenhuma programação foi criada.

Com Limite Aprovado ou Extra, a ajuda do banco informa que o Cofrinho do Cartão não quita automaticamente a fatura integral no vencimento. Débito automático exige dinheiro na Conta PicPay; portanto ainda é necessário disponibilizar manualmente o valor no dia 10. Para preservar a regra de não antecipar resgates, o caminho mais previsível é conferir, resgatar o necessário e pagar manualmente no próprio dia 10. Débito automático só deve integrar o fluxo após confirmar horário, vigência e ausência de disputa com aportes. A ativação após fechamento vale para a próxima fatura.

Pagamento direto com Cofrinho do Cartão pode aparecer como método no app após o fechamento. A disponibilidade e o valor precisam ser conferidos no banco; usar esse método reduz o limite correspondente. Não contar com cobrança após atraso como estratégia.

O Cofrinho Dia a Dia permite pagamentos agendados/repetidos no app. É outro produto: as páginas verificadas não comprovam que ele paga automaticamente a própria fatura Platinum nem preserva o Turbinado 121%. Fica como alternativa a avaliar, sem mudar o destino do dinheiro nesta entrega.

A ajuda pública do Turbinado descreve teto de novos depósitos e condições de elegibilidade. Isso não substitui a capacidade disponível da oferta existente de Pedro nem autoriza contratar assinatura. Nenhum plano será contratado para viabilizar o projeto.

## Proposta de escopo mínimo
História: como titular da conta, quero que o Payday consulte meus saldos e minha fatura e indique o que precisa da minha ação, para manter o dinheiro aplicado e quitar a fatura no dia 10 com o menor trabalho manual possível.

1. Ao executar a rotina, consultar carteira e cofrinhos, registrar horário e indicar necessidade de aplicação se houver saldo. Pedro aplica no Turbinado até o limite mostrado pelo app e envia somente o excedente ao Cartão.
2. No dia 10, consultar a fatura correta e indicar conferência/pagamento. Pedro confirma dívida restante no app, escolhe método permitido e paga integralmente. Retirar somente o necessário e nunca antecipar para o dia 9.
3. Após ação humana, consultar novamente. Declarar carteira zerada só com leitura válida de saldo zero; declarar fatura quitada só com evidência conclusiva. Sobra disponível volta aos destinos na prioridade original.
4. Falha de consulta, valor ambíguo, dívida não conclusiva, indisponibilidade ou saldo remanescente ficam como pendência. Não usar limite de compras como dívida ou saldo resgatável.

A prioridade Turbinado -> Cartão e a regra de saída apenas para a fatura do dia 10 continuam sendo os objetivos. No modo misto, carteira zerada depende do prazo da ação humana; essa limitação exige aceite de Pedro e não deve ser apresentada como a garantia automática original.

Critérios da próxima entrega: execução de consulta com sucesso/falha explícitos, detecção de saldo positivo, fatura selecionada por identidade/vencimento, pendência manual rastreável, nova verificação depois da ação e ausência de chamadas de escrita. Monitoramento recorrente precisa de controle de frequência, tratamento de 429 e aviso de credencial expirada.

## Tecnologia, custos e o que falta
Manter Node.js 24, TypeScript/JavaScript e armazenamento local DPAPI nesta etapa. Execução local sob demanda funciona, sem criar infraestrutura ou cobrança de serviço. Energia e disponibilidade do computador são responsabilidade do ambiente existente. Sem dependência de IA paga por consulta.

Ainda faltam monitor recorrente, canal de aviso escolhido por Pedro e acompanhamento de conclusão manual. A CLI observe atual fornece snapshot protegido e resultado do planejamento; ainda não é um serviço de alertas. Interface própria continua opcional e futura.

Cloudflare Workers/D1 permanece opção futura, sem deploy. DPAPI não migra para cloud: seriam necessários proteção de tokens, renovação, agendamento e tratamento de concorrência próprios, além de confirmar cotas e termos da conta. Hospedar agora não habilitaria movimentações ausentes. Não foi confirmada franquia para operação transacional inexistente.

Para retomar o escopo integral, falta PicPay disponibilizar canal oficial PF com aporte, resgate, pagamento da própria fatura, capacidade, dívida restante, idempotência, consentimento recorrente e condições gratuitas. Uma resposta oficial/documentação nova deve motivar nova avaliação; repetir o login atual não resolve.

## PRs e continuidade
Entrega consolidada no PR #11, comparada diretamente à main, incluindo documentação, cliente de leitura, motor simulado e planejador. PRs #7, #9 e #10 substituídos pelo consolidado, com branches/commits preservados. Nada integrado à main. Issues #3, #5 e #6 permanecem com os bloqueios reais; o modo misto é proposta para validação, não aceite automático do escopo original.

![Implantação e responsabilidades no modo misto](diagramas/operacao-mista.png)
[Modelo editável](diagramas/operacao-mista.json). Componentes propostos estão identificados; não há serviço cloud publicado.

## Fontes oficiais verificadas
- [Catálogo público MCP](https://houston-campaign-cdn.picpay.com/campaigns_repository/com.picpay/houston/content_hub/docs-59f87146.html): referência de consultas; sem contratos de movimentação para este fluxo.
- [Metadados OAuth](https://mcp.svc.picpay.com/.well-known/oauth-authorization-server/v2/mcp): escopos anunciados e renovação.
- [Ajuda PicPay no Claude](https://meajuda.picpay.com/hc/pt-br/articles/54860607226003-O-que-%C3%A9-o-PicPay-no-Claude-e-o-que-d%C3%A1-pra-consultar): integração de consulta, sem movimentações. O resultado do cliente próprio foi verificado separadamente.
- [Programar dinheiro no cofrinho](https://meajuda.picpay.com/hc/pt-br/articles/21447548686227): valor/frequência/dia e comportamento sem saldo.
- [Fatura com Limite Aprovado/Extra](https://meajuda.picpay.com/hc/pt-br/articles/50495848033171-Como-fica-o-pagamento-da-fatura-do-PicPay-Card-quando-ganho-Limite-Extra-ou-Limite-Aprovado): pagamento manual ou débito na carteira.
- [Ativar débito automático](https://meajuda.picpay.com/hc/pt-br/articles/4412670627347-Como-ativar-ou-desativar-o-d%C3%A9bito-autom%C3%A1tico-do-PicPay-Card): vigência na próxima fatura se já fechada.
- [Cofrinho Dia a Dia](https://meajuda.picpay.com/hc/pt-br/articles/53747768814227-Como-agendar-ou-repetir-um-pagamento-com-o-Cofrinho-Dia-a-Dia): programação nativa de pagamentos, outro produto.
- [Turbinado](https://meajuda.picpay.com/hc/pt-br/articles/41495804881299-O-que-%C3%A9-o-Cofrinho-Turbinado-do-PicPay): condições públicas, sujeitas à oferta da conta.

Evidência técnica sanitizada: docs/evidencias/picpay-mcp-2026-12-12.json. Os dados de saldo, faturas, identificadores e credenciais não estão neste relatório.

