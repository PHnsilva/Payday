# Cliente próprio PicPay

> Atualização de 12/12/2026: PR único #11 e nova validação em [relatório de viabilidade](viabilidade-2026-12-12.md). Consultas reais continuam funcionando; operação mista é proposta para aceite. A documentação abaixo preserva o objetivo integral e a investigação anterior.

Implementado e testado localmente em 06/12/2026, sem deploy ou movimentações. O cliente acessa diretamente o MCP oficial por HTTP, sem depender do plugin ChatGPT ou de uma IA. Chamadas de escrita continuam bloqueadas.

## Resultado atual

O titular concluiu a autenticação dos perfis de leitura e de inspeção ampliada. Carteira, cofrinhos, lista de faturas e detalhe da fatura atual foram consultados pelo cliente próprio. A renovação automática funcionou no banco; o token de acesso recebido dura 300 segundos e possui refresh token. A restrição de lista VIP observada no plugin não impediu as leituras do cliente próprio.

O pedido ampliado reuniu todos os escopos funcionais publicados relevantes ao escopo aprovado: openid, wallet.read, piggy_bank.read, piggy_bank.write, pix.read e pix.write. O banco concedeu todos eles e acrescentou consumer_id. Não há escopo funcional faltante nesse pedido; não repetir consentimento para tentar resolver a diferença de catálogo.

Mesmo após a concessão ampliada, tools/list retornou **17 ferramentas, todas declaradas de leitura**. A listagem preserva as ferramentas enviadas pelo servidor, sem filtro local de escrita; um teste automatizado verifica esse comportamento. As descrições mencionam aporte/resgate, mas essas operações não vieram com nome e contrato executáveis no catálogo. A existência de escopos ou menções não comprova disponibilidade transacional para esta conta/cliente.

Nenhum aporte, resgate, preparação de Pix ou pagamento foi chamado. Não foi comprovado canal para executar a automação completa. O bloqueio atual é a ausência de contratos transacionais expostos, não uma nova autorização pendente do titular.

## Diagnóstico adicional solicitado por Pedro

Os escopos da resposta OAuth coincidem com os contidos no JWT. Emissor, audiência e cliente correspondem ao recurso/cadastro próprio; token não expirado. O recurso aceitou a credencial com HTTP 200. Essa inspeção não verifica assinatura localmente nem copia identificadores ou upstream_claims.

Requisições HTTP diretas, independentes do parser do cliente, testaram 2025-06-18 e 2025-11-25: ambas foram aceitas e retornaram uma única página com as mesmas 17 consultas. Uma sondagem adicional de negociação MCP Apps/elicitation também retornou 17 consultas. Não há página omitida, filtro local de escrita ou evidência de exigência de interface explicando a diferença. O servidor se identificou como PicPay MCP Gateway 3.2.4. Nenhuma dessas sondagens chamou ferramenta financeira.

A [ajuda oficial do PicPay](https://meajuda.picpay.com/hc/pt-br/articles/54860607226003-O-que-%C3%A9-o-PicPay-no-Claude-e-o-que-d%C3%A1-pra-consultar) descreve essa integração MCP como consulta e exclui Pix, pagamentos, investimentos/resgates e movimentação. Isso é consistente com o servidor observado, embora a landing page e os escopos sugiram recursos mais amplos. O PicPay não explica publicamente a razão de anunciar escrita sem expô-la nesse catálogo; não atribuir a um flag específico ou erro interno sem evidência.

**Conclusão prática:** a autenticação e o consentimento funcionam. O MCP disponível não entrega as operações necessárias à automação. Trocar a versão negociada ou repetir autorização não resolveu. A implementação não pode criar ferramentas no servidor do banco. Para concluir exatamente o escopo, é necessário um canal oficial transacional acessível ao cliente pessoal, incluindo contratos, idempotência, confirmação e condições de custo. Nenhum canal equivalente foi comprovado nesta rodada; não apresentar programação nativa parcial como entrega integral.

[Evidências sem dados pessoais](evidencias/picpay-mcp-2026-12-06.json). O comando npm.cmd run picpay -- diagnose --capabilities reproduz a inspeção do token e as duas negociações sem executar tools/call. A sondagem UI foi somente diagnóstica: não há host interativo implementado ou movimento autorizado.

## Dados e limites que faltam

- A lista de cofrinhos não informou capacidade monetária restante do Turbinado. O campo limite_atingido indica limite de quantidade de cofrinhos, não teto monetário.
- Saldos de cofrinhos chegam como strings formatadas em reais. A integração deve tratar esse formato explicitamente.
- O detalhe da fatura fornece total e situação; não comprova dívida restante após pagamentos parciais.
- Não foram observados cabeçalhos de franquia ou rate limit. Isso não significa acesso ilimitado. Não fazer teste de carga na conta.
- Escrita, idempotência, confirmação recorrente, custos transacionais e acesso autônomo continuam sem contrato comprovado. O custo gratuito divulgado para a conexão não é prova de preço zero para operações não expostas.
- DPAPI protege arquivos no Windows, vinculado ao usuário. Armazenamento e renovação em cloud exigem implementação própria.

## Configuração e comandos

Use Node 24 ou superior e npm.cmd ci --ignore-scripts. O cadastro de cliente é explícito e recusa duplicação. Reutilize os cadastros existentes.

| Comando após npm.cmd run picpay -- | Finalidade |
| --- | --- |
| discover | Conferir metadados oficiais e proteção do endpoint |
| login | Autenticar o perfil inicial de leitura |
| inspect | Consultar carteira, cofrinhos e fatura atual; proteger resultados |
| refresh | Renovar a sessão do perfil inicial |
| login-capabilities | Autenticar o perfil ampliado, quando realmente necessário |
| diagnose --capabilities | Conferir escopos no token, vínculo ao cliente/recurso e catálogo em duas versões |
| tools --capabilities | Listar catálogo ampliado e avaliar escopos/operações |
| refresh --capabilities | Renovar o perfil ampliado sem ampliar consentimento |

O relatório tools-capabilities.json contém catálogo e assessment; valores financeiros e credenciais não são impressos. Escopos completos não habilitam escrita nem fazem a avaliação declarar o sistema viável. Ferramentas sem anotação de leitura exigem revisão manual do contrato.

O perfil ampliado usa client-capabilities.dpapi e tokens-capabilities.dpapi, preservando o perfil inicial. O primeiro pedido de ampliação no cadastro antigo foi recusado com invalid_scope; o cadastro separado foi aceito e seu consentimento concluído. Não criar outro cliente para repetir esta prova.

## Autorização pelo celular

Durante login, o servidor local fornece link oficial e QR em http://127.0.0.1:43971/. A sessão dura 15 minutos. O endereço temporário também fica em work/picpay/login-url.txt. Quando solicitado no chat, enviar o link completo em bloco de texto copiável para o titular transferir ao celular. Não abrir previamente esse mesmo fluxo no navegador do agente.

O titular deve iniciar e concluir a autorização no mesmo navegador do celular. Foi observado erro de sessão incompatível em uma tentativa; a imagem do erro não permite atribuir sua causa com certeza. Um pedido novo iniciado pelo celular concluiu o callback. Se o retorno para 127.0.0.1 não abrir no aparelho, copiar o endereço completo para a barra do navegador do computador executando o cliente, sem enviá-lo pelo chat.

O cliente usa PKCE S256, confere estado/emissor e aceita o código uma vez. Não publicar o callback nem abrir o servidor na rede. Não solicitar senha, PIN, biometria ou token no chat. Futuras permissões devem ser reunidas em um único pedido com tudo o que faltar ao escopo aprovado, sem incluir acessos alheios ao projeto. Essa preferência não autoriza movimentações reais.

## Persistência e validação

Credenciais e respostas financeiras ficam protegidas por DPAPI em work/picpay, ignorado pelo Git. Nenhum valor financeiro ou identificador da conta deve ir a PRs/issues. A renovação usa refresh.lock: se um processo interrompido deixar o arquivo, confirmar que terminou antes de removê-lo. Não executar comandos OAuth simultaneamente.

Timeout local de 30 segundos, resposta de até 2 MB e catálogo de até 500 ferramentas são proteções do cliente, não limites anunciados pelo PicPay. HTTP 429 expõe Retry-After sem repetição automática. A renovação preserva consentimento e grava eventual refresh token rotacionado.

Nesta branch, 18 testes passam, cobrindo MCP, callback, renovação, relatório de capacidades e bloqueio de escrita. Consultas, renovação e catálogo ampliado também foram verificados no canal oficial. O motor de aplicação e o planejamento da fatura estão nos PRs #10/#11; seus adaptadores transacionais permanecem desconectados.

![Conexão local](diagramas/conexao-local.png)

## Fontes

[Metadados OAuth](https://mcp.svc.picpay.com/.well-known/oauth-authorization-server/v2/mcp), [catálogo público PicPay](https://houston-campaign-cdn.picpay.com/campaigns_repository/com.picpay/houston/content_hub/docs-59f87146.html) e [página oficial MCP](https://houston-campaign-cdn.picpay.com/campaigns_repository/com.picpay/houston/content_hub/index-6f3c431d.html). O anúncio público de operações com aprovação via celular não substitui o contrato ausente no catálogo autenticado.
