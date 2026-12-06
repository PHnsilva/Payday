# Cliente próprio PicPay

Implementado localmente, sem deploy. Este cliente conversa diretamente com o MCP oficial; não depende do plugin ChatGPT ou de uma IA. A fase atual só aceita chamadas de leitura.

## Executar

Com Node 24 ou superior, sem instalar dependências para a CLI:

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

No celular, o retorno `127.0.0.1:43971/callback` aponta para o próprio aparelho e pode não abrir. A alternativa preparada é copiar esse endereço completo para a barra do navegador **do computador que está executando o cliente**, sem enviá-lo pelo chat. O segredo PKCE permanece no processo local, e o código só é aceito com estado e emissor corretos. Este fluxo entre dispositivos ainda precisa ser validado com a autenticação real; não afirmar que o banco o suporta antes desse teste.

Credenciais e resultados financeiros ficam criptografados por DPAPI, vinculados ao usuário Windows, em `work/picpay/*.dpapi`, ignorado pelo Git. Não copiar a pasta para cloud: o mecanismo de proteção e renovação do Worker exige implementação própria. Não se imprime token, segredo ou resultado financeiro no terminal.

## Resultado real de 06/12/2026

- Descoberta HTTP executada: servidor oferece OAuth authorization_code, refresh_token, PKCE S256 e cadastro dinâmico.
- MCP sem credencial retornou HTTP 401.
- **Cadastro dinâmico próprio aceito** pelo PicPay, solicitando apenas `openid wallet.read piggy_bank.read` e cliente público com PKCE. Isso supera a dúvida sobre aceitação técnica do cadastro; não comprova escrita, autonomia recorrente ou preço do produto transacional.
- A primeira tentativa foi aceita pelo servidor, mas falhou no armazenamento local por conflito de módulos entre PowerShell 7 e Windows PowerShell. Um novo cadastro foi necessário; o primeiro não recebeu consentimento bancário. Não imprimir identificadores de nenhum deles. O armazenamento foi corrigido e passa por teste de ida e volta antes de qualquer novo cadastro.
- Segundo cadastro guardado com sucesso por DPAPI; callback local iniciado para autenticação do titular. A primeira sessão de login expirou sem retorno e foi renovada usando o mesmo cadastro, sem criar outro cliente. Ainda pendente: concluir login e obter o catálogo autenticado.
- As consultas de carteira, cofrinhos e faturas pelo plugin ChatGPT foram efetivamente chamadas: todas retornaram a restrição de lista VIP. Esse é um resultado do perfil do plugin; não comprova a resposta do cliente próprio.

## Limites já identificados

- O MCP exige OAuth; um endpoint descoberto não permite consultas anônimas.
- A configuração inicial é somente leitura. Mesmo que o catálogo exponha escrita, este cliente a rejeita antes de enviar HTTP.
- A existência de escopos públicos write não é prova de ferramentas ou concessão à conta.
- Rate limit do PicPay ainda não medido. O cliente registra cabeçalhos de quota quando presentes e expõe HTTP 429/Retry-After sem repetir. Não fazer teste de carga na conta.
- Tempo máximo local de requisição: 30 segundos; resposta MCP limitada a 2 MB; catálogo a 500 tools. São proteções do cliente, não franquias declaradas pelo banco.
- Expiração de token interrompe a consulta e pede novo login. Renovação automática ainda não implementada; a emissão efetiva de refresh token será verificada após consentimento.
- O catálogo anuncia operações de consulta de faturas, mas nenhum contrato de aporte/resgate/pagamento foi assumido.

## Verificação

`npm.cmd test` passa oito testes nesta branch: bloqueio de escrita, sessão/versão MCP, HTTP 429 sem repetição, SSE, paginação e validação do callback. A página local retorna HTTP 200 e contém o QR; callback com estado inválido retorna 400 sem trocar código por token. A sondagem real e o cadastro são testes de integração separados, sem movimentações. QR local: qrcode 1.5.4 (MIT), ferramenta de configuração, sem serviço pago. Fontes: [PicPay MCP](https://houston-campaign-cdn.picpay.com/campaigns_repository/com.picpay/houston/content_hub/docs-59f87146.html) e [autorização MCP HTTP](https://modelcontextprotocol.io/specification/2025-06-18/basic/authorization).

![Conexão local implementada](diagramas/conexao-local.png)
