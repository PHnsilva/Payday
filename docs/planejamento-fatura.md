# Planejamento da fatura implementado

O planejador TypeScript calcula os passos do pagamento com dados fictícios ou fornecidos por um adaptador. Ele não chama ferramentas financeiras e não realiza resgates ou pagamentos.

- Usa o valor oficial ainda devido da fatura identificada, sem campo para limite de compras.
- Verifica vencimento e data em America/Sao_Paulo: não resgata no dia 9 nem tenta compensar atraso no dia 11.
- Fatura paga não gera novo débito; processamento ou resposta incerta exigem conciliação.
- Pagamento direto do cofrinho só é escolhido quando esse método e a quantia apta forem explicitamente confirmados pelo adaptador.
- Caso seja necessário passar pela carteira, usa o saldo livre já disponível, resgata primeiro a parte apta do Cartão e complementa pelo Turbinado, apenas no necessário para quitar integralmente.
- Resgate livre do Cofrinho do Cartão respeita a janela documentada das 7h às 23h. Essa regra não é inferida para o pagamento direto.
- Ausência de canal, disponibilidade desconhecida ou recursos insuficientes bloqueiam o plano inteiro, sem pagamento mínimo, crédito ou parcelamento.
- O plano termina com confirmação da fatura antes de aplicar eventual sobra. A execução transacional e sua coordenação persistente ainda precisam ser ligadas ao contrato real do banco.

## Verificação e continuidade

`npm.cmd test` passa 24 testes nesta branch; `npm.cmd run check` passa. Oito testes novos cobrem datas UTC/São Paulo, pagamento direto versus resgate, uso da carteira, insuficiência, pendências e divergências. Testes de planejamento não comprovam pagamento bancário.

Rastreabilidade: UC02/CT02, RN05-RN11 e issue #6. Ainda falta executor real de pagamento com idempotência e resultado oficial, além da autenticação do cliente próprio. O plugin do ChatGPT está conectado, mas suas consultas retornaram restrição de lista VIP.

![Planejador local](diagramas/planejamento-fatura.png)
