# Cliente próprio PicPay

Implementado localmente, sem deploy. Este cliente conversa diretamente com o MCP oficial; não depende do plugin ChatGPT ou de uma IA. A fase atual só aceita chamadas de leitura.

## Executar

Com Node 24 ou superior, após npm.cmd ci --ignore-scripts:

```powershell
npm.cmd run picpay -- discover
npm.cmd run picpay -- register
npm.cmd run picpay -- login
npm.cmd run picpay -- tools
npm.cmd run picpay -- read balance_account_get
npm.cmd run picpay -- read piggy_list
```

`register` é uma ação explícita e recusa cadastrar de novo se já houver configuração protegida. O fluxo `login` usa o cadastro próprio, PKCE S256 e callback em `127.0.0.1:43971/callback`. O titular abre o endereço temporário de `work/picpay/login-url.txt` no navegador normal deste computador. Não é necessário publicar callback ou abrir portas da rede.

O login aguarda 15 minutos, verifica state/emissor e troca o código diretamente com o PicPay. Abra `http://127.0.0.1:43971/` para a página local de configuração, com botão para o banco e QR para usar a câmera do celular. O endereço temporário perde validade quando a sessão termina; não deve ser copiado para issues ou PRs.

No celular, o retorno `127.0.0.1:43971/callback` aponta para o próprio aparelho e pode não abrir. A alternativa preparada é copiar esse endereço completo para a barra do navegador **do computador que está executando o cliente**, sem enviá-lo pelo chat. O segredo PKCE permanece no processo local, e o código só é aceito com estado e emissor corretos. O callback concluído foi observado; isso não comprova suporte a qualquer combinação de dispositivos.

Credenciais e resultados financeiros ficam criptografados por DPAPI, vinculados ao usuário Windows, em `work/picpay/*.dpapi`, ignorado pelo Git. Não copiar a pasta para cloud: o mecanismo de proteção e renovação do Worker exige implementação própria. Não se imprime token, segredo ou resultado financeiro no terminal.

## Resultado real de 06/12/2026

- Descoberta HTTP executada: servidor oferece OAuth authorization_code, refresh_token, PKCE S256 e cadastro dinâmico.
- MCP sem credencial retornou HTTP 401.
- **Cadastro dinâmico próprio aceito** pelo PicPay, solicitando apenas `openid wallet.read piggy_bank.read` e cliente público com PKCE. Isso supera a dúvida sobre aceitação técnica do cadastro; não comprova escrita, autonomia recorrente ou preço do produto transacional.
- A primeira tentativa foi aceita pelo servidor, mas falhou no armazenamento local por conflito de módulos entre PowerShell 7 e Windows PowerShell. Um novo cadastro foi necessário; o primeiro não recebeu consentimento bancário. Não imprimir identificadores de nenhum deles. O armazenamento foi corrigido e passa por teste de ida e volta antes de qualquer novo cadastro.
- Cadastro e callback concluídos; consultas autenticadas e renovação verificadas, conforme resultado abaixo.

- As consultas de carteira, cofrinhos e faturas pelo plugin ChatGPT foram efetivamente chamadas: todas retornaram a restrição de lista VIP. Esse é um resultado do perfil do plugin; não comprova a resposta do cliente próprio.

## Limites já identificados

- O MCP exige OAuth; um endpoint descoberto não permite consultas anônimas.
- A configuração inicial é somente leitura. Mesmo que o catálogo exponha escrita, este cliente a rejeita antes de enviar HTTP.
- A existência de escopos públicos write não é prova de ferramentas ou concessão à conta.
- Rate limit do PicPay ainda não medido. O cliente registra cabeçalhos de quota quando presentes e expõe HTTP 429/Retry-After sem repetir. Não fazer teste de carga na conta.
- Tempo máximo local de requisição: 30 segundos; resposta MCP limitada a 2 MB; catálogo a 500 tools. São proteções do cliente, não franquias declaradas pelo banco.
- A renovação automática foi implementada e verificada; sem refresh token ou diante de recusa do banco, interrompe a operação e informa necessidade de autenticação.
- O catálogo anuncia operações de consulta de faturas, mas nenhum contrato de aporte/resgate/pagamento foi assumido.

## Verificação

`npm.cmd test` passa oito testes nesta branch: bloqueio de escrita, sessão/versão MCP, HTTP 429 sem repetição, SSE, paginação e validação do callback. A página local retorna HTTP 200 e contém o QR; callback com estado inválido retorna 400 sem trocar código por token. A sondagem real e o cadastro são testes de integração separados, sem movimentações. QR local: qrcode 1.5.4 (MIT), ferramenta de configuração, sem serviço pago. Fontes: [PicPay MCP](https://houston-campaign-cdn.picpay.com/campaigns_repository/com.picpay/houston/content_hub/docs-59f87146.html) e [autorização MCP HTTP](https://modelcontextprotocol.io/specification/2025-06-18/basic/authorization).

![Conexão local implementada](diagramas/conexao-local.png)

## Resultado autenticado — 06/12/2026

O cliente próprio concluiu autenticação, consultou carteira, cofrinhos, lista de faturas e detalhe da fatura atual. A renovação automática foi implementada e testada contra o banco. O token retornado dura 300 segundos e possui renovação; credenciais continuam protegidas por DPAPI. Não houve movimentação.

O primeiro catálogo apresentou 17 ferramentas declaradas de leitura. Esse resultado corresponde ao consentimento inicial e não demonstra ausência de escrita em outros perfis. Nenhum cabeçalho de franquia ou limite foi observado; isso não significa acesso ilimitado.

A lista de cofrinhos não informou capacidade monetária restante do Turbinado. O campo limite_atingido trata da quantidade de cofrinhos, não do teto de aporte. Saldos de cofrinhos são strings formatadas em reais. O detalhe de fatura informa total e situação, mas não comprova a dívida restante após pagamentos parciais. Esses dados não devem ser presumidos pelo adaptador.

## Perfil ampliado autorizado para inspeção

Pedro autorizou preparar permissões adicionais de cofrinhos/Pix exclusivamente para inspecionar o catálogo. A ampliação no cliente inicial recebeu invalid_scope porque ele não foi registrado com piggy_bank.write. Um cadastro separado com os escopos anunciados foi aceito; aguarda consentimento no banco.

O pedido inclui openid, wallet.read, piggy_bank.read, piggy_bank.write, pix.read e pix.write. A tela oficial agrupa gerenciamento de cofrinhos como criar, excluir e movimentar saldo; Pix inclui transferências. Isso descreve permissões, não operações já testadas nem autorização para movimentar. A próxima chamada após consentimento será somente tools/list. Escrita continua bloqueada pela CLI.

O perfil usa client-capabilities.dpapi e tokens-capabilities.dpapi, preservando as credenciais de leitura. Comandos: npm.cmd run picpay -- register-capabilities; npm.cmd run picpay -- login-capabilities; npm.cmd run picpay -- tools --capabilities. Não repetir cadastro existente.

A renovação usa exclusão por refresh.lock. Se um processo interrompido deixar o arquivo, verificar que terminou antes de removê-lo. Não executar OAuth simultaneamente. Esta branch passa 12 testes automatizados, incluindo quatro de renovação; consultas e renovação também foram verificadas no canal oficial autenticado. O executor de movimentações permanece desconectado.
