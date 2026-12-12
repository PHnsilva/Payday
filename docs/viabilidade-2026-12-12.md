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

## Refinamento após explicação do titular
Pedro separou salário fixo, pagamento do dia 10 e outras entradas. O Pix Bradesco -> PicPay será configurado por ele e segue fora da integração. Aceita que a sobra após o pagamento fique temporariamente na carteira e volte ao cofrinho em outro dia. Isso flexibiliza a regra anterior de reaplicação imediata; não implica manter uma reserva permanente na carteira.

### Salário fixo
Usar programação nativa de aporte com valor/frequência/dia, se disponível no Turbinado da conta. É aporte interno, não um Pix recorrente entre carteira e cofrinho. Programar para depois da disponibilidade do crédito; as fontes não garantem ordem entre dois agendamentos do mesmo dia. A programação não verifica automaticamente o teto e troca de destino sem recurso comprovado. Cofrinho cheio ou falha deve virar pendência; não criar dois aportes concorrentes que disputem o mesmo saldo.

### Dia 10: quitar a fatura, preferindo o próprio Turbinado
A correção mais recente de Pedro substitui a hipótese de retirada fixa: o objetivo é quitar a dívida exata no dia 10. Preferir pagamento direto do Turbinado, se o banco disponibilizar essa origem; se precisar passar pela carteira, retirar só o necessário. Não programar R$ 1.500, nem retirar dinheiro em excesso para depois devolvê-lo.

A [ajuda de pagamento da fatura](https://meajuda.picpay.com/hc/pt-br/articles/360049446172-Como-pagar-a-fatura-do-meu-PicPay-Card) documenta Conta PicPay, Pix e Cofrinho do Cartão. Estende as regras do Cartão a cofrinhos ativados como limite, mas isso não comprova o Turbinado de Pedro como origem direta nem a conveniência de vinculá-lo ao cartão. Não alterar essa configuração nesta investigação.

A ajuda do Cofrinho Dia a Dia informa que os outros cofrinhos de até 121% do CDI precisam ser resgatados antes do uso. Pagamento direto do Turbinado permanece sem suporte comprovado. O PicPay AI anuncia pagamento de fatura e resgate separadamente: falta confirmar se o fluxo nativo permite combinar essas etapas, com qual origem e quantas confirmações. Não comprova execução recorrente ou API para o Payday.

Alternativa de cálculo: retirada necessária = máximo entre zero e (dívida restante oficial - saldo livre da carteira apto ao pagamento). Exemplo fictício: dívida R$ 920 e carteira R$ 70 -> retirada de R$ 850; paga R$ 920 e não há sobra criada pelo resgate. Nova entrada ou mudança da dívida durante o processo exige nova conciliação.

cards_invoice_get foi consultado de verdade em 12/12: o retorno contém total_value, closing_date, due_date, paid_date e status. O total não deve ser assumido como dívida restante depois de pagamento parcial. O catálogo atual descreve cards_invoice_summary_get como totais por categoria, sem comprovar campo de dívida restante; não foi chamado. Uma tentativa inicial foi recusada pela lista local de consultas, antes da rede; após conferir o schema, não foi necessário ampliar essa lista. O sistema deve exigir informação conclusiva de saldo devedor ou conferência pelo titular antes de calcular uma instrução de retirada.

O planejador local já usa dívida restante e saldo da carteira para calcular resgate exato. Não há adaptador que preencha todos esses dados com garantia, executor bancário nem suporte implementado a pagamento direto pelo Turbinado. Consultar/calcular e executar são capacidades distintas. O MCP atual não expõe resgate nem pagamento.

### Outras entradas e menos toques no app
Payday consegue consultar saldo e extrato para detectar créditos e valores. A rotina deve distinguir crédito de terceiros, resgate próprio e dinheiro destinado a pagamento, com chave do lançamento e conciliação; aumento de saldo sozinho não identifica sua origem. O monitor recorrente e essa classificação ainda precisam de implementação. O MCP não permite efetuar o aporte identificado.

A ajuda oficial do PicPay AI afirma que o assistente do banco permite depositar/resgatar cofrinhos e consultar/pagar fatura. Pode reduzir navegação por comandos no app, sujeitos à disponibilidade, confirmação e método oferecido na conta. Isso não comprova agendamento permanente, sequência composta em um único comando ou API para o Payday. Próxima validação útil: verificar essas capacidades no assistente nativo sem confirmar movimentações nesta investigação.

Cofrinho Dia a Dia permite Pix/boletos com seu próprio saldo e pagamentos agendados. Rende 100% do CDI segundo a ajuda; não foi comprovado que pague a própria fatura Platinum automaticamente. É alternativa para uma reserva operacional se Pedro aceitar outro destino/rendimento, não substituição automática do Turbinado.

### Escopo recomendado para validação
Automatizar aporte fixo nativo quando disponível; Payday acompanhar entradas extraordinárias, saldo remanescente e fatura; minimizar a ação mensal de conferência/resgate/pagamento usando os recursos nativos. Deixar reaplicação de sobra para outra ocasião após quitação. Não prometer conta sempre zerada nem pagamento autônomo enquanto faltar resgate recorrente oficial. Um modo totalmente automático exigiria recurso nativo adicional confirmado ou API transacional do banco.

Fontes adicionais: [PicPay AI e suas operações](https://meajuda.picpay.com/hc/pt-br/articles/53982388314643-Para-que-posso-usar-o-PicPay-AI), [guardar pelo AI](https://meajuda.picpay.com/hc/pt-br/articles/53982999156243-Como-guardar-dinheiro-e-consultar-rendimento-do-cofrinho-pelo-PicPay-AI), [saldo insuficiente na programação](https://meajuda.picpay.com/hc/pt-br/articles/21447571822099-O-que-acontece-se-n%C3%A3o-houver-saldo-no-dia-programado-para-guardar-no-Cofrinho-PicPay), [resgate comum/Turbinado](https://meajuda.picpay.com/hc/pt-br/articles/11994249627027-Como-resgatar-o-dinheiro-de-um-Cofrinho-PicPay), [Cofrinho Dia a Dia e rendimento](https://meajuda.picpay.com/hc/pt-br/articles/53747637819539-Como-funciona-o-Cofrinho-Dia-a-Dia-no-PicPay) e [contrato do cartão, versão vigente nas páginas 14-26](https://comunica.picpay.com/content/dam/20261201_contrato_de_cartao_de_credito_picpay.pdf).

## Critérios da proposta
Acompanhar saldos e fatura, indicar a ação humana necessária e verificar o resultado depois dela. Fatura ambígua ou pagamento sem confirmação ficam pendentes; carteira zerada exige leitura válida de saldo zero.

A prioridade Turbinado -> Cartão e a regra de saída apenas para a fatura do dia 10 continuam sendo os objetivos. No modo misto, carteira zerada depende do prazo da ação humana; essa limitação exige aceite de Pedro e não deve ser apresentada como a garantia automática original.

Critérios da próxima entrega: execução de consulta com sucesso/falha explícitos, detecção de saldo positivo, fatura selecionada por identidade/vencimento, pendência manual rastreável, nova verificação depois da ação e ausência de chamadas de escrita. Monitoramento recorrente precisa de controle de frequência, tratamento de 429 e aviso de credencial expirada.

## Tecnologia, custos e o que falta
Manter Node.js 24, TypeScript/JavaScript e armazenamento local DPAPI nesta etapa. Execução local sob demanda funciona, sem criar infraestrutura ou cobrança de serviço. Energia e disponibilidade do computador são responsabilidade do ambiente existente. Sem dependência de IA paga por consulta.

Ainda faltam monitor recorrente, canal de aviso escolhido por Pedro e acompanhamento de conclusão manual. A CLI observe atual fornece snapshot protegido e resultado do planejamento; ainda não é um serviço de alertas. Interface própria continua opcional e futura.

Cloudflare Workers/D1 permanece opção futura, sem deploy. DPAPI não migra para cloud: seriam necessários proteção de tokens, renovação, agendamento e tratamento de concorrência próprios, além de confirmar cotas e termos da conta. Hospedar agora não habilitaria movimentações ausentes. Não foi confirmada franquia para operação transacional inexistente.


## PRs e continuidade
Entrega consolidada no PR #11, comparada diretamente à main, incluindo documentação, cliente de leitura, motor simulado e planejador. PRs #7, #9 e #10 substituídos pelo consolidado, com branches/commits preservados. Nada integrado à main. Issues #3, #5 e #6 permanecem com os bloqueios reais; o modo misto é proposta para validação, não aceite automático do escopo original.

![Implantação e responsabilidades no modo misto](diagramas/operacao-mista.png)
[Modelo editável](diagramas/operacao-mista.json). Componentes propostos estão identificados; não há serviço cloud publicado.

Evidência técnica sanitizada: docs/evidencias/picpay-mcp-2026-12-12.json. Os dados de saldo, faturas, identificadores e credenciais não estão neste relatório.

## Fontes oficiais verificadas
- [Catálogo público MCP](https://houston-campaign-cdn.picpay.com/campaigns_repository/com.picpay/houston/content_hub/docs-59f87146.html): referência de consultas; sem contratos de movimentação para este fluxo.
- [Metadados OAuth](https://mcp.svc.picpay.com/.well-known/oauth-authorization-server/v2/mcp): escopos anunciados e renovação.
- [Ajuda PicPay no Claude](https://meajuda.picpay.com/hc/pt-br/articles/54860607226003-O-que-%C3%A9-o-PicPay-no-Claude-e-o-que-d%C3%A1-pra-consultar): integração de consulta, sem movimentações. O resultado do cliente próprio foi verificado separadamente.
- [Programar dinheiro no cofrinho](https://meajuda.picpay.com/hc/pt-br/articles/21447548686227): valor/frequência/dia e comportamento sem saldo.
- [Fatura com Limite Aprovado/Extra](https://meajuda.picpay.com/hc/pt-br/articles/50495848033171-Como-fica-o-pagamento-da-fatura-do-PicPay-Card-quando-ganho-Limite-Extra-ou-Limite-Aprovado): pagamento manual ou débito na carteira.
- [Ativar débito automático](https://meajuda.picpay.com/hc/pt-br/articles/4412670627347-Como-ativar-ou-desativar-o-d%C3%A9bito-autom%C3%A1tico-do-PicPay-Card): vigência na próxima fatura se já fechada.
- [Cofrinho Dia a Dia](https://meajuda.picpay.com/hc/pt-br/articles/53747768814227-Como-agendar-ou-repetir-um-pagamento-com-o-Cofrinho-Dia-a-Dia): programação nativa de pagamentos, outro produto.
- [Turbinado](https://meajuda.picpay.com/hc/pt-br/articles/41495804881299-O-que-%C3%A9-o-Cofrinho-Turbinado-do-PicPay): condições públicas, sujeitas à oferta da conta.
