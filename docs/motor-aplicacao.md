# Motor de aplicação implementado

O motor em TypeScript já aplica a regra Turbinado primeiro, Cartão no excedente e carteira zerada somente após consulta confirmada. Está implementado e testado localmente, sem ligação de escrita com o banco.

```powershell
npm.cmd ci --ignore-scripts
npm.cmd run check
npm.cmd test
npm.cmd run simulate
```

A simulação usa dinheiro fictício e SQLite em memória, sem qualquer requisição de rede. O adaptador D1 usa as mesmas instruções SQL testadas localmente; o serviço Cloudflare não foi criado nem testado remotamente.

## Comportamento entregue

- Valores em centavos inteiros e conversão estrita dos valores em reais, sem arredondamento de ponto flutuante.
- Capacidade desconhecida, informação antiga, falta de idempotência oficial ou pagamento em andamento interrompem novos aportes com motivo explícito.
- O diário persiste uma intenção antes da chamada; resposta incerta mantém a intenção para conciliação pela mesma chave. Não cria outro aporte como se o primeiro tivesse falhado.
- Reconsulta depois do aporte no Turbinado antes de decidir o excedente. No máximo duas operações por invocação; crédito novo remanescente não vira sucesso.
- Coordenação persistente por conta, com lease e verificação de dono. Reinício preserva a operação ativa. Registro e limpeza da confirmação usam batch transacional.
- Confirmação parcial/divergente, pendência e erro de rede não são declarados sucesso. Rejeição do banco conserva a intenção até conciliação/intervenção.

## Verificação e limites

Os testes cobrem nove cenários de regras/execução, dois de SQL/coordenação e a suíte do cliente MCP. TypeScript 5.9.3, licença Apache-2.0, é dependência de desenvolvimento; Node 24 executa os testes sem um compilador de runtime. Não há biblioteca paga, pipeline, deploy ou conexão com conta cloud.

O motor depende de contratos ainda a provar no PicPay: capacidade oficial de aporte, consulta por chave idempotente e confirmação de resultado. Os testes simulam esses contratos; não provam que o banco os oferece. A persistência foi validada com SQLite e o contrato D1, não com D1 remoto. Sem esses contratos, o adaptador real não pode habilitar escrita.

A CLI MCP de leitura é separada do motor; sua existência não habilita transferências. O cliente próprio autenticou, consultou dados e renovou a sessão. Mesmo com escopos de escrita concedidos, o catálogo retorna consultas; a ajuda oficial exclui movimentações nesse MCP. A restrição VIP do plugin não impediu as leituras do cliente próprio. Ver docs/conexao-local.md.

Rastreabilidade: UC01/CT01, UC03/CT03-CT07 e issue #5. Pagamento da fatura será outra entrega, issue #6, usando a mesma coordenação por conta.

![Fluxo local](diagramas/motor-aplicacao.png)

## Observação com dados reais

Execute npm.cmd run observe. O adaptador de leitura consulta carteira e cofrinhos pelo cliente próprio, normaliza valores em centavos e entrega um snapshot ao planejador. Resultados ficam protegidos por DPAPI; a saída mostra apenas estado/motivo, sem valores pessoais. Não há chamada de escrita. A capacidade de aporte e o resgatável livre continuam desconhecidos: saldo de cofrinho e limite de quantidade não são usados para inferi-los. O estado de pagamento do modo observacional não está ligado a execução real e não pode habilitar escrita.

O adaptador rejeita erro do banco, saldo ausente, formato ambíguo e precisão inválida. Quatro testes adicionais verificam essas condições. Este modo é distinto da simulação com banco fictício e não comprova capacidade transacional.
