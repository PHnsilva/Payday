# Casos de uso e histórias de usuário

**Fluxo Financeiro · escopo proposto para revisão de Pedro · 01/12/2026.** Documento de requisitos, sem execução de operações. Planejamento no [Projects privado](https://github.com/users/PHnsilva/projects/16).

## Objetivo, atores e fronteiras

Pedro quer acompanhar seu dinheiro próprio no cofrinho vinculado ao PicPay Card, planejar um resgate no dia 9 e devolver o restante no dia 11 depois da liquidação da fatura do dia 10. O limite máximo do cartão define o **alvo do resgate**; não define quanto o PicPay efetivamente libera.

| Ator | Responsabilidade |
|---|---|
| Pedro | Confirmar as regras, acessar o painel privado, verificar pendências e autorizar ações quando cabíveis. |
| PicPay | Fonte oficial de saldos, cofrinhos, limite, disponibilidade de resgate e situação da fatura; executor das operações suportadas. |
| Agendador do projeto, futuro | Avaliar a data local e atualizar o estado do ciclo; não concede autorização para transacionar. |
| Bradesco, externo | Banco em que Pedro configura o pagamento/Pix. O projeto não agenda, paga ou transfere pelo banco. |

O produto é pessoal, de um usuário. Ficam fora: conta corporativa, dados da VDL, gestão de múltiplos clientes, contratação de crédito, gestão de investimentos ampla, cache de aplicação e automação de tela do app bancário.

## Vocabulário e regras

| ID | Regra |
|---|---|
| RN01 | No dia 9, o alvo **A** é o valor do campo de limite máximo do cartão confirmado por Pedro. Não derivar A do saldo total do cofrinho **C**, do valor da fatura ou do máximo resgatável **R**. |
| RN02 | A definição do campo de limite está pendente: total aprovado/configurado ou disponível para compras. Registrar nome, origem e instante da consulta. A regra anterior de excluir Limite Extra/Aprovado do alvo não está confirmada após a correção de Pedro. Nenhuma dessas parcelas vira dinheiro resgatável por cálculo próprio. |
| RN03 | Só o PicPay informa R. Não calcular R subtraindo compras do limite ou do cofrinho. Compras abertas/parceladas podem comprometer a garantia; a informação oficial prevalece. |
| RN04 | Se A e R forem conhecidos e R ≥ A, a proposta é resgatar exatamente A. Se R < A, exibir insuficiência e a diferença A − R, aguardando decisão. Não trocar silenciosamente o alvo por R nem iniciar resgate parcial. Ausência de A/R não equivale a zero. |
| RN05 | Para o Cofrinho do Cartão, a janela pública de resgate é 7h–23h. Validar produto e fuso aplicáveis; usar America/Sao_Paulo como referência do planejamento. O horário específico ainda será escolhido com Pedro. Não ativar cron nesta entrega. |
| RN06 | O dia 10 é a referência de vencimento informada. Agendamento, débito ou chegada do dia 11 não comprovam a liquidação da fatura no PicPay. Identificar a fatura do ciclo para não confirmar outra por engano. |
| RN07 | No dia 11, propor aporte ao mesmo cofrinho apenas após confirmação da liquidação. O valor é o saldo próprio disponível que sobrou na Carteira PicPay, após conciliação do ciclo; não o valor original resgatado, o limite ou crédito novo. Não somar valores do Bradesco nem presumir transferência. |
| RN08 | Enquanto a liquidação estiver pendente, desconhecida ou desatualizada, mostrar “Aguardando liquidação” e não aportar. Confirmada após o dia 11, sinalizar nova avaliação; não executar aporte atrasado automaticamente sem regra aprovada. |
| RN09 | Pix recorrente e pagamento no Bradesco são independentes. Qualquer integração/transferência entre bancos exigirá origem, destino, valor e escopo explícitos. |
| RN10 | Um ciclo é identificado por mês/ano, cofrinho e operação. Agendamentos repetidos, cliques e retomadas não podem gerar duplicidade. Uma resposta incerta de operação futura exige conciliação oficial antes de nova tentativa. |
| RN11 | Acesso a leitura não concede escrita. Toda movimentação exige canal oficial que a suporte, autorização específica e confirmação do resultado. Fluxo manual assistido permanece alternativa quando a integração não estiver disponível. |
| RN12 | Consultas exibem origem, instante e validade. Erros, bloqueios, cota e sessão expirada geram pendência visível; não comprovam sucesso ou saldo zero. Dados financeiros não são cacheados. |

## Histórias e casos de uso

### UC01 / HU01 — Consultar a situação do ciclo

**História:** como Pedro, quero ver o cofrinho selecionado, o limite usado como alvo, o saldo da carteira, o valor disponível para resgate e a situação da fatura, para decidir com informação atual.

**Ator principal:** Pedro. **Apoio:** PicPay. **Pré-condições:** sessão privada; canal oficial autorizado apenas para os dados disponíveis; cofrinho corretamente identificado. **Gatilho:** abrir o painel ou solicitar atualização.

**Fluxo principal:**

1. Pedro acessa a sessão privada e escolhe o ciclo.
2. O sistema consulta somente os dados autorizados e identifica a fonte/instante.
3. Exibe A, C, R e saldo disponível da carteira como grandezas distintas, junto da fatura do ciclo.
4. Exibe a próxima etapa, pendências e último resultado confirmado.

**Alternativas:** campo sem suporte oficial aparece como “Não disponível por integração”; sessão expirada exige reconexão oficial. Dado informado por Pedro é identificado como manual e não libera transação automática. A ausência de um identificador inequívoco do cofrinho impede operação nele.

**Pós-condição:** situação consultada sem movimentação. **Regras:** RN01–RN03, RN11–RN12. **Aceite CT01:** com dados fictícios completos, faltantes e erro de acesso, o painel distingue os valores e a origem, preserva as lacunas e não expõe dados a outro usuário.

### UC02 / HU02 — Preparar o resgate do dia 9 pelo limite máximo

**História:** como Pedro, quero usar meu limite máximo do cartão como alvo do resgate do dia 9, para levar à carteira essa quantia do meu dinheiro guardado.

**Ator principal:** Pedro; agendador futuro pode iniciar a avaliação. **Pré-condições:** campo A confirmado; consulta atual de R; cofrinho e horário identificados. **Gatilho:** avaliação do dia 9.

**Fluxo principal:**

1. O sistema verifica dia/hora local, ciclo e ausência de resgate confirmado ou em conciliação.
2. Atualiza A e R pela fonte autorizada e mantém C separado.
3. Quando R ≥ A e A > 0, apresenta proposta de resgate de A para a Carteira PicPay.
4. No primeiro incremento, orienta Pedro a concluir no app oficial; registra confirmação manual como tal, sem fingir confirmação bancária.
5. Em evolução futura autorizada e suportada, executa apenas a operação oficial aprovada, concilia a resposta e atualiza o histórico.

**Alternativas:** R < A gera pendência sem resgate parcial; dado ausente/antigo, fora da janela ou operação sem suporte impede execução. A = 0 informado oficialmente resulta em “Sem valor-alvo”; erro não vira zero. Retorno incerto exige conciliação antes de repetição.

**Pós-condição:** proposta ou pendência registrada; sucesso somente com confirmação identificada. **Regras:** RN01–RN05, RN10–RN12.

**Aceite CT02 — exemplos fictícios, não valores de Pedro:**

| A: alvo pelo limite | C: saldo do cofrinho | R: liberado pelo PicPay | Resultado esperado |
|---:|---:|---:|---|
| R$ 2.000 | R$ 5.000 | R$ 3.000 | Propor R$ 2.000; não R$ 3.000 ou R$ 5.000. |
| R$ 2.000 | R$ 5.000 | R$ 1.200 | Sinalizar diferença de R$ 800 e aguardar decisão. |
| Desconhecido | R$ 5.000 | R$ 3.000 | Aguardar definição/consulta do limite; não inferir o alvo. |
| R$ 2.000 | R$ 5.000 | Desconhecido | Informar disponibilidade não comprovada; não executar. |

### UC03 / HU03 — Confirmar a liquidação da fatura

**História:** como Pedro, quero distinguir pagamento agendado de fatura liquidada, para não devolver dinheiro ao cofrinho antes da confirmação.

**Ator principal:** Pedro. **Apoio:** PicPay; Bradesco externo. **Pré-condições:** fatura do ciclo identificada e evidência cuja fonte seja conhecida. **Gatilho:** vencimento, consulta ou avaliação do dia 11.

**Fluxo principal:**

1. O sistema identifica a fatura e consulta a situação pelo canal oficial disponível.
2. Confronta a confirmação com a fatura correta e registra o instante e a origem.
3. Só uma situação oficial de liquidação comprovada libera a etapa seguinte para futura execução automática.

**Alternativas:** se a API expuser apenas OPEN/CLOSED/FUTURE ou não documentar liquidação, não mapear “fechada” para “paga”. Confirmação de Pedro pode sustentar um fluxo assistido, identificada como manual. Pagamento agendado no Bradesco ou recibo de agendamento não basta. Fatura pendente mantém o ciclo aguardando.

**Pós-condição:** liquidação confirmada com fonte explícita, ou pendência. **Regras:** RN06, RN08–RN09, RN11–RN12. **Aceite CT03:** uma fatura fechada, uma apenas agendada e uma diferente do ciclo não liberam aporte; uma confirmação válida da fatura correta muda o estado, preservando a origem.

### UC04 / HU04 — Preparar a devolução do restante no dia 11

**História:** como Pedro, quero devolver ao mesmo cofrinho somente o dinheiro que restou depois da fatura liquidada, para recompor minha reserva sem comprometer valores pendentes.

**Ator principal:** Pedro; agendador futuro pode iniciar a avaliação. **Pré-condições:** UC03 concluído; saldo disponível atualizado; mesmo cofrinho identificado. **Gatilho:** avaliação do dia 11 após liquidação.

**Fluxo principal:**

1. O sistema verifica a liquidação da fatura correta e a ausência de aporte duplicado/incerto.
2. Atualiza o saldo próprio disponível na Carteira PicPay e a conciliação do ciclo.
3. Apresenta o restante como proposta de aporte ao mesmo cofrinho.
4. Pedro realiza no app no fluxo assistido; uma evolução oficial autorizada só registra sucesso após confirmação da operação.

**Alternativas:** fatura pendente/desconhecida mantém “Aguardando liquidação”; saldo zero gera “Sem saldo para aportar”; novo crédito ou entrada não conciliada exige conferência; cofrinho indisponível gera pendência. Se a confirmação chegar depois do dia 11, pedir avaliação para retomada, sem executar silenciosamente fora da data.

**Pós-condição:** proposta, pendência ou resultado confirmado registrado. **Regras:** RN07–RN12. **Aceite CT04:** com liquidação válida e restante fictício de R$ 600, propor R$ 600 no mesmo cofrinho; sem liquidação não propor execução, mesmo havendo saldo. Repetição do gatilho não duplica aporte.

### UC05 / HU05 — Acompanhar pendências e retomadas

**História:** como Pedro, quero saber o que faltou e o que foi efetivamente confirmado, para retomar o ciclo com segurança.

**Ator principal:** Pedro. **Pré-condições:** sessão privada e ciclo identificado. **Gatilho:** falha, bloqueio, retorno incerto ou consulta ao histórico.

**Fluxo principal:**

1. O sistema mostra motivo da pendência, origem, horário e operação afetada.
2. Pedro atualiza a consulta ou fornece a confirmação admitida para o fluxo assistido.
3. O sistema reavalia as condições; resultado incerto permanece em conciliação até verificação.
4. Registra apenas os dados necessários à continuidade e prevenção de duplicidade.

**Alternativas:** falta de acesso/cota mantém a pendência; não repetir movimentação de resultado desconhecido. Alterar um registro manual preserva sua origem e revisão.

**Pós-condição:** continuidade rastreável sem presumir sucesso. **Regras:** RN08, RN10–RN12. **Aceite CT05:** timeout, repetição, dado antigo e falha de armazenamento não produzem sucesso falso, nova movimentação ou exposição de segredos.

## Requisitos derivados e verificação

| ID | Requisito | Origem | Verificação |
|---|---|---|---|
| RF01 | Pedro deve poder consultar a situação do ciclo com valores separados, fonte e instante. | HU01 / UC01 | CT01 |
| RF02 | Pedro deve poder preparar um resgate cujo alvo seja o limite máximo confirmado do cartão. | HU02 / UC02 | CT02 |
| RF03 | Pedro deve poder ver insuficiência e dados ausentes sem substituição automática do alvo. | HU02 / UC02 | CT02 |
| RF04 | Pedro deve poder identificar a confirmação de liquidação da fatura correta. | HU03 / UC03 | CT03 |
| RF05 | Pedro deve poder preparar a devolução do restante ao mesmo cofrinho após liquidação. | HU04 / UC04 | CT04 |
| RF06 | Pedro deve poder consultar pendências, origem das confirmações e histórico do ciclo. | HU05 / UC05 | CT05 |
| RF07 | Pedro deve poder distinguir operação manual, consulta e movimentação oficialmente confirmada. | HU01–HU05 | CT01–CT05 |
| RNF01 | Pedro deve poder acessar seus dados apenas em sessão privada, com autorização conferida no serviço. | HU01 / UC01 | CT06: acesso direto sem sessão ou de outro usuário é negado. |
| RNF02 | Pedro deve poder acompanhar erros e retomar sem duplicidade, inclusive após reinício. | HU05 / UC05 | CT07: repetir gatilho/requisição e reiniciar preserva o estado; retorno incerto exige conciliação. |
| RNF03 | Pedro deve poder usar o painel em português por teclado e celular, com datas/valores legíveis. | HU01–HU05 | CT08: foco visível, campos rotulados, zoom 200% e tela estreita sem perda de ação. |
| RNF04 | Pedro deve poder utilizar a solução sem custo incremental e sem depender de cache financeiro. | Restrição do projeto | CT09: comprovar plano/cotas e medir CPU; excedente falha de forma visível sem contratação automática. |

CT01–CT09 são critérios para o trabalho futuro, não testes já executados de uma aplicação inexistente. Nesta entrega, a validação é documental e visual.

## Decisões pendentes antes da implementação

| ID | Decisão/evidência necessária | Efeito |
|---|---|---|
| D01 | Nome exato do campo de “limite máximo” e se inclui parcelas de Limite Extra/Aprovado. | Define A. A correção de Pedro tem precedência sobre a interpretação anterior. |
| D02 | Identificador e modalidade do cofrinho; horário local desejado para avaliação. | Define a origem/destino, a janela válida e a unicidade do ciclo. |
| D03 | Significado de “saldo que sobrou”: confirmar saldo próprio disponível conciliado na carteira e eventuais reservas que Pedro queira preservar. | Evita aportar entrada não relacionada ou quantia ainda comprometida. |
| D04 | Canal oficial, autorização do cliente, escopos e campos para limite, R e liquidação; fonte de confirmação manual caso indisponíveis. | Define a cobertura possível sem inventar operações ou dados. |
| D05 | Política para insuficiência, resgate parcial e retomada após as datas. | Até confirmação, sinalizar e aguardar. |
| D06 | Se haverá transferência separada entre bancos, e em qual direção. | Fora do produto atual; não é pré-condição presumida do resgate. |

## Base oficial e limites da evidência

- [PicPay — resgate do Cofrinho do Cartão](https://meajuda.picpay.com/hc/pt-br/articles/31896417668243-Posso-resgatar-o-dinheiro-do-Cofrinho-do-Cart%C3%A3o-do-meu-PicPay-Card): janela e valores livres de garantia; não promete o resgate do alvo integral.
- [PicPay — resgate de Cofrinhos](https://meajuda.picpay.com/hc/pt-br/articles/11994249627027-Como-resgatar-o-dinheiro-de-um-Cofrinho-PicPay): destino na carteira e regras distintas quando há vínculo com limite.
- [PicPay — referência pública de tools](https://houston-campaign-cdn.picpay.com/campaigns_repository/com.picpay/houston/content_hub/docs-59f87146.html): balance_account_get, piggy_list e consultas de fatura são capacidades documentadas; a lista não comprova cliente próprio autorizado, resgate/aporte ou campos específicos do limite e da disponibilidade resgatável. OPEN/CLOSED/FUTURE não é prova de liquidação.

Fontes públicas consultadas na elaboração. Não foram acessados saldos, limites, faturas ou contas financeiras reais. Os cenários monetários deste documento são fictícios.
