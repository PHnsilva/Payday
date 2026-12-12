# Casos de uso e regras de negócio

> Atualização de 12/12/2026: PR único #11 e nova validação em [relatório de viabilidade](viabilidade-2026-12-12.md). Consultas reais continuam funcionando; operação mista é proposta para aceite. A documentação abaixo preserva o objetivo integral e a investigação anterior.

**Objetivo único:** manter a Carteira PicPay zerada após os processamentos, concentrar o dinheiro no Cofrinho Turbinado de 121% do CDI até seu teto e pagar integralmente a fatura do PicPay Card Platinum no próprio dia 10.

Esta versão substitui as regras anteriores de resgate no dia 9, alvo pelo limite do cartão e aporte no dia 11. Escopo aprovado por Pedro em 06/12/2026; nada foi automatizado.

![Casos de uso gerados com Nodiagranm](diagramas/casos-de-uso.png)

[Modelo editável](diagramas/casos-de-uso.json) · [PDF](casos-de-uso.pdf)

## Atores e fronteiras

- **Pedro:** dono da conta, dos cofrinhos e do PicPay Card Platinum; valida escopo/tecnologias e autoriza integrações.
- **PicPay:** fonte e executor oficial dos saldos, capacidade de aporte, disponibilidade de resgate e pagamento.
- **Sistema:** detecta créditos, planeja e executa somente operações oficialmente suportadas, concilia e verifica a carteira zerada.
- **Bradesco:** externo. Pedro agenda o Pix recorrente do salário fixo para o PicPay. O projeto não consulta nem opera o banco.

Em 06/12, Pedro confirmou que o app mostra **Limite Aprovado** e que os cofrinhos vinculados estão sem saldo. Isso identifica a modalidade, não o valor da fatura. Nenhum valor de limite é usado como saldo resgatável ou dívida; o pagamento usa o saldo devedor oficial da fatura.

“Conta zerada” significa o saldo disponível da **carteira**, não o patrimônio total em cofrinhos. Valores bloqueados/em processamento são informados separadamente e não são tratados como livres.

## Regras obrigatórias

| ID | Regra |
|---|---|
| RN01 | **Carteira zerada é regra de negócio.** Cada processamento concluído deve terminar com saldo disponível R$ 0. Não existe reserva permanente ou noturna na carteira. |
| RN02 | Saldo transitório de Pix/créditos recebidos é aceitável apenas durante detecção e aplicação. Identificar entradas e aplicar o quanto antes; manter visível qualquer saldo remanescente, atraso ou falha. Não prometer zero em todos os instantes entre o crédito e a confirmação do banco. |
| RN03 | Aplicar todo o saldo disponível primeiro no Cofrinho Turbinado de **121% do CDI** já existente. Quando sua capacidade de novos aportes acabar, enviar o excedente ao Cofrinho do Cartão. Nunca inverter a ordem silenciosamente. |
| RN04 | A capacidade de aporte deve vir da modalidade/oferta vigente do PicPay. Teto de aporte, saldo total, rendimentos e meta pessoal não são a mesma coisa. Se a capacidade estiver desconhecida, não presumir zero nem “cofrinho cheio”; marcar pendência. |
| RN05 | **Dinheiro só sai dos cofrinhos para pagar a fatura no próprio dia 10**, no fuso America/Sao_Paulo. Não resgatar no dia 9, antecipar pagamento ou movimentar por causa do limite máximo de compras. |
| RN06 | Quitar a fatura integral correta do PicPay Card Platinum. O alvo é o saldo devedor oficial da fatura, e não o limite do cartão, pagamento mínimo ou saldo total dos cofrinhos. Não financiar, parcelar ou usar cheque especial/crédito para completar falta de recursos. |
| RN07 | Preferir pagamento direto do cofrinho quando oficialmente suportado. Se exigir passagem pela carteira, tratar resgate → pagamento → confirmação → aplicação de eventual sobra como uma sequência coordenada, sem varrer para o cofrinho o dinheiro que está pagando a fatura. Não deixar saldo aguardando cobrança futura. |
| RN08 | Proposta de escolha da fonte: usar primeiro o Cofrinho do Cartão na quantia oficialmente apta a pagar a fatura, preservando o Turbinado; usar o Turbinado para o complemento quando necessário. Resgate livre e pagamento direto com garantia têm regras distintas; não inferir um do outro. Confirmar essa preferência com Pedro na validação. |
| RN09 | Saldo que entra no dia 10 enquanto o pagamento está em andamento é conciliado com a obrigação antes de aplicar a sobra. Toda sobra livre deve voltar aos destinos na ordem RN03 assim que a operação permitir, sem esperar o dia 11. |
| RN10 | Falta de saldo, garantia bloqueada, cofrinho indisponível ou ausência de canal autorizado tornam o objetivo pendente/não atendido. Não contratar produto, trocar destino ou usar crédito por conta própria. Pagamento parcial do banco não conta como quitação. |
| RN11 | Confirmar resultado pela fonte oficial. Solicitação enviada, fatura fechada, agendamento ou data de vencimento não comprovam pagamento. Resposta incerta exige conciliação antes de repetir; não reaplicar dinheiro cujo pagamento esteja em processamento. |
| RN12 | Serializar processamento por conta: varredura e pagamento não podem disputar o mesmo dinheiro. Usar chave por operação/ciclo, confirmação de origem e idempotência do provedor quando disponível. Lock local sozinho não garante execução única no banco. |
| RN13 | Se apenas um destino confirmar o aporte, contabilizar só essa parte e retomar apenas o restante. Não resgatar novamente o valor já confirmado nem repetir pagamento de resultado desconhecido. |
| RN14 | Não transferir dinheiro entre os dois cofrinhos por rebalanceamento automático nesta versão. Novos saldos da carteira seguem RN03; qualquer mudança futura dessa regra precisa ser validada. A única saída autorizável de cofrinhos neste escopo é o pagamento do dia 10. |
| RN15 | O sistema só opera dentro do canal oficial, escopos concedidos e custo zero. Não coletar senha/PIN/token por chat ou GitHub, não automatizar a tela do banco e não deduzir APIs privadas. |

## Política objetiva de aplicação

Com dados atuais e uma conta sem pagamento em andamento:

- **S:** saldo disponível da carteira, já descontados os bloqueios pelo PicPay.
- **C:** capacidade oficial de novos aportes no Turbinado.
- **Aporte Turbinado:** menor valor entre S e C.
- **Aporte Cartão:** restante de S, sujeito à aceitação oficial do destino.
- **Estado de sucesso:** dois aportes conciliados e nova consulta da carteira com saldo disponível R$ 0.

Exemplo fictício: S = R$ 2.000 e C = R$ 500 → R$ 500 no Turbinado e R$ 1.500 no Cofrinho do Cartão. Se só os R$ 500 confirmarem, o ciclo continua pendente pelos R$ 1.500. Não declarar “conta zerada” com saldo positivo.

A proposta de detecção é evento oficial quando suportado; na ausência dele, consulta a cada **1 minuto**, a validar com limites e latência. Isso é parâmetro de projeto, não cron já criado ou garantia de tempo real. A latência entre crédito, detecção, envio e confirmação deve ser medida.

## UC01 / HU01 — Aplicar automaticamente cada crédito

**História:** como Pedro, quero que cada Pix ou crédito recebido no PicPay vá automaticamente para os cofrinhos na ordem definida, para não deixar dinheiro parado na carteira.

**Gatilho:** crédito confirmado ou consulta que detecte saldo positivo. **Pré-condições:** integração transacional oficial; sessão/consentimento válidos; destinos e capacidade conhecidos.

1. O sistema detecta a entrada e verifica se existe pagamento em andamento.
2. Obtém saldo atual e capacidade de aporte; calcula a divisão.
3. Executa os aportes pelos canais autorizados, registrando identificadores.
4. Concilia cada resultado e consulta novamente a carteira.
5. Só conclui quando o saldo disponível for R$ 0.

**Alternativas:** falha parcial, rejeição de capacidade ou dado antigo exigem reconsulta/retomada do restante. Durante pagamento, a entrada vai ao processamento coordenado UC02. Ambos os destinos indisponíveis geram falha visível, não sucesso.

**Aceite CT01:** crédito fictício com Turbinado vazio, com capacidade parcial e cheio produz a ordem correta; bloqueios não são aplicados; falha parcial não duplica aporte. **Regras:** RN01–RN04, RN09–RN15.

## UC02 / HU02 — Quitar a fatura no dia 10

**História:** como Pedro, quero que o sistema pague integralmente minha fatura Platinum no dia 10, tirando dinheiro dos cofrinhos apenas nesse dia, para quitar a obrigação sem manter saldo ocioso na carteira.

**Gatilho:** horário de pagamento aprovado para o dia 10. **Pré-condições:** fatura correta identificada, canal de pagamento suportado, saldo apto suficiente e ausência de outro pagamento ativo.

1. Valida data local e estado da fatura; não executa antes do dia 10.
2. Obtém o valor devido atual e a disponibilidade real para o método de pagamento.
3. Coordena um único fluxo com a varredura. Prefere pagamento direto do cofrinho.
4. Se o método exigir carteira, resgata apenas o necessário e inicia o pagamento em sequência, sem aguardar agendamento de outro dia.
5. Confirma liquidação e aplica eventual sobra livre segundo RN03.
6. Verifica fatura quitada e carteira com R$ 0.

**Alternativas:** fatura já paga não gera novo débito. Falta de dinheiro gera alerta crítico antes do prazo, sem mínimo/parcelamento. Timeout mantém conciliação; não repetir nem varrer a quantia em trânsito. Se o PicPay não permitir cumprir a data/janela, registrar inviabilidade daquele método. Garantias comprometidas não viram saldo livre por cálculo próprio.

**Aceite CT02:** fatura fictícia de R$ 1.200 usa exatamente o devido, opera somente no dia 10, não repete em nova chamada e termina com pagamento confirmado e carteira zerada. Dias 9 e 11 nunca causam resgate automático. **Regras:** RN05–RN15.

## UC03 / HU03 — Registrar resultado e recuperar falhas, sem interface

**História:** como Pedro, quero que a automação registre conclusão e falhas e retome com segurança, para funcionar sem uma tela aberta e sem duplicar movimentações.

**Gatilho:** conclusão, falha, reinício ou conciliação pendente. **Pré-condições:** manutenção restrita à conta autorizada do provedor; acesso oficial financeiro separado.

1. Persiste fase, identificador da operação e confirmações mínimas no D1.
2. Concilia resultados antes de repetir ou mudar o destino de dinheiro.
3. Registra falha e atraso no canal operacional privado do provedor, sem extrato ou payload bancário completo em logs.
4. Dispara aviso crítico somente pelo canal gratuito definido/autorizado; nenhum envio externo é configurado nesta entrega.

**Aceite CT03:** dado ausente não vira zero; erro não vira sucesso; retorno incerto não permite pagamento duplicado. Uma intervenção manual de emergência é conciliada, mas não comprova entrega da automação. **Regras:** RN01–RN02, RN10–RN13, RN15.

Não haverá página, login próprio ou API pública de operação financeira na entrega inicial. Interface de acompanhamento foi deslocada para Sprint S3+ futura/opcional no Projects.

## Requisitos e verificação

| ID | Requisito | Origem | Critério |
|---|---|---|---|
| RF01 | Pedro deve poder manter a carteira zerada por aplicação automática dos créditos disponíveis. | HU01 / UC01 | CT01 |
| RF02 | Pedro deve poder priorizar o Turbinado 121% e direcionar somente o excedente ao Cofrinho do Cartão. | HU01 / UC01 | CT01 |
| RF03 | Pedro deve poder quitar a fatura integral Platinum no dia 10, sem resgate em outros dias. | HU02 / UC02 | CT02 |
| RF04 | A automação deve registrar estado e falhas das duas funções e recuperar com confirmação oficial. | HU03 / UC03 | CT03 |
| RNF01 | A execução e a manutenção devem ser privadas, sem rotas HTTP públicas de operação financeira; credenciais ficam no backend. | UC01–UC03 | CT04: rotas financeiras ausentes/negadas, manutenção restrita e segredos protegidos. |
| RNF02 | Uma falha/reinício/repetição não pode duplicar aporte ou pagamento nem disputar o mesmo saldo. | UC01–UC03 | CT05: concorrência, timeout, falha parcial e recuperação conciliados. |
| RNF03 | Detectar créditos o quanto antes, medindo latência; consulta proposta a cada 1 minuto quando não houver evento oficial. | UC01 | CT06: medir detecção e conclusão; atraso aparece como pendência. |
| RNF04 | Operar sem custo incremental, cache financeiro, segredos no cliente ou API privada não autorizada. | Restrição do projeto | CT07: verificar plano, cotas, escopos, CPU e armazenamento mínimo. |
| RNF05 — futuro | Tela opcional em português, celular/teclado e valores/datas legíveis, somente na Sprint S3+. | Interface futura | CT08 futuro: foco, rótulos, zoom, privacidade e tela estreita. |

CT01–CT07 são critérios da automação a implementar; CT08 pertence apenas à interface futura. Não são testes já executados de uma aplicação inexistente.

## Condições de aceite e decisões para Pedro

1. **Resultado mínimo:** aportes automáticos e pagamento automático de fato. Um painel de consulta ou lembrete não atende sozinho.
2. **Integração decisiva:** catálogo público documenta consultas; metadados OAuth anunciam piggy_bank.write/pix.write, mas não comprovam os contratos de aporte/resgate/pagamento necessários. Validação documental e sondagem HTTP 401 realizadas; falta lista autenticada e prova de operações, consentimento, limites e preço. Ver matriz em docs/implantacao.md.
3. **Teto:** confirmar a capacidade da oferta existente. A documentação pública consultada do Turbinado PicPay Mais cita até R$ 10 mil; não contratar assinatura ou aplicar esse teto automaticamente à conta sem verificar.
4. **Janela do dia 10:** definir hora local e prazo oficial de processamento para concluir até o vencimento, inclusive fins de semana/feriados. Não resolver o risco retirando no dia 9, contrariando RN05.
5. **Fonte da fatura:** validar a proposta de usar o Cofrinho do Cartão apto primeiro e Turbinado para complemento. Nunca inferir acesso ao saldo comprometido com garantia.
6. **Falha:** estabelecer canal mínimo de aviso crítico. O sistema precisa indicar incumprimento da regra; não pode garantir banco disponível, dinheiro suficiente ou escrita oficial inexistente.
7. **Fora do escopo inicial:** interface, login próprio, orçamento, categorias, relatórios, IA, gestão de outros bancos e movimentações não ligadas às duas automações. Interface está no Projects como Sprint S3+ futura/opcional, sem bloquear a automação.

## Fontes oficiais

- [PicPay — Cofrinho Turbinado](https://meajuda.picpay.com/hc/pt-br/articles/41947184869779-Como-funciona-o-Cofrinho-Turbinado-com-o-PicPay-Mais): referência pública de 121% e teto para a modalidade consultada; oferta da conta ainda a verificar.
- [PicPay — pagamento com Limite Extra/Aprovado](https://meajuda.picpay.com/hc/pt-br/articles/50495848033171-Como-fica-o-pagamento-da-fatura-do-PicPay-Card-quando-ganho-Limite-Extra-ou-Limite-Aprovado): diferencia carteira e Cofrinho do Cartão; função do app não prova API transacional.
- [PicPay — débito automático](https://meajuda.picpay.com/hc/pt-br/articles/31857287503507-Como-funciona-o-d%C3%A9bito-autom%C3%A1tico-do-PicPay-Card): exige saldo na conta; não presumir compatibilidade com conta zerada ou horário exato.
- [PicPay — tools públicas](https://houston-campaign-cdn.picpay.com/campaigns_repository/com.picpay/houston/content_hub/docs-59f87146.html): consulta de saldo, cofrinhos e faturas; não documenta aporte/resgate/pagamento no catálogo. Os metadados de autenticação anunciam escopos de escrita; contratos e ferramentas autenticadas ainda precisam de validação.
- [PicPay — programação de aportes](https://meajuda.picpay.com/hc/pt-br/articles/21447548686227): valor/frequência pelo app não comprovam varredura contínua com prioridade entre dois destinos.
