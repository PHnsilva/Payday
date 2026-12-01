# Implantação proposta e avaliação técnica

**Fluxo Financeiro · proposta revisável · 01/12/2026.** Esta é uma visão de implantação C4, com nós de execução e serviços externos previstos. Não representa infraestrutura existente. [Casos de uso](casos-de-uso.md) · [README](../README.md) · [Projects](https://github.com/users/PHnsilva/projects/16).

![Implantação proposta do Fluxo Financeiro](diagramas/diagrama-implantacao.png)

[SVG vetorial](diagramas/diagrama-implantacao.svg) · [Fonte de geração local](../tools/documentacao/implantacao.py)

## Decisão proposta

Recomendar **Cloudflare Workers Free como candidato para prova**, reunindo assets estáticos e uma API pequena em um único serviço. O agendador pode avaliar datas e consultas autorizadas, sem um servidor permanentemente ligado. A sugestão inicial de Pedro foi avaliada; não é uma exigência tecnológica nem uma decisão de implantação aprovada.

O domínio financeiro fica separado do adaptador PicPay. Se o canal oficial exigir outro ambiente de execução, não autorizar o cliente próprio ou não fornecer os dados, rever a hospedagem/integração. Trocar de host não cria uma API de resgate inexistente. Sem suporte, o caminho disponível é painel com informações identificadas e operações assistidas no app oficial.

## Alternativas comparadas

| Alternativa | Adequação ao projeto | Limitação e decisão |
|---|---|---|
| **Workers Free + Static Assets** | Interface, API HTTPS e Cron Triggers no mesmo runtime; administração pequena para um usuário. | Candidato preferido. CPU, autenticação, acesso PicPay e cotas precisam ser medidos/confirmados. Assets e execução dinâmica têm limites distintos. |
| Cloudflare Pages + Functions | Pode hospedar a interface e funções com franquias do ecossistema Workers. | Viável para a interface, mas o agendamento exige componente Worker; não simplifica este recorte. Não criar dois hosts equivalentes. |
| Render Free | Backend convencional se o protocolo futuro exigir bibliotecas incompatíveis com Workers. | Não escolhido: serviço gratuito hiberna após inatividade; Cron Jobs têm cobrança mínima mensal, contrariando custo incremental zero. Reavaliar somente um caminho gratuito comprovado. |
| GitHub Pages | Adequado para documentação/interface estática sem segredos. | Não executa API financeira ou cron de backend. A disponibilidade para repositórios privados depende de plano; não presumir licença nem tornar o repositório público. |
| Execução local | Útil para simulação com dados fictícios e testes de documentação, sem contratar hospedagem. | Alternativa para desenvolvimento. Não oferece operação contínua com o computador desligado e não resolve acesso oficial PicPay. |

Estas conclusões são uma avaliação de adequação ao escopo, apoiada nas fontes abaixo; não são medições de desempenho ou confirmação de franquia disponível na conta de Pedro.

## Nós, artefatos e comunicações

| Nó / ambiente | Conteúdo previsto | Comunicação e fronteira |
|---|---|---|
| Dispositivo pessoal / navegador | Painel pequeno em português, datas/valores, pendências e origem das confirmações. | HTTPS com o serviço. Sem senha/PIN PicPay e sem segredo de integração nos assets ou armazenamento local do navegador. |
| Cloudflare / Static Assets | HTML, CSS e JavaScript da interface. | Entrega da interface sem dados financeiros embutidos. A disponibilidade da página não concede acesso à API. |
| Cloudflare / Worker | API privada, sessão de Pedro, regras 9/10/11, verificação das pré-condições e adaptador oficial de leitura. | Verificar autorização em cada rota. Provedor de identidade/sessão e seu custo ainda serão comprovados; não publicar com essa decisão em aberto. |
| Cloudflare / Cron Triggers, futuro | Avaliação de datas e atualização de pendências/consultas autorizadas. | Invoca a mesma camada de regras. Não contorna autenticação, consentimento ou suporte transacional. Nenhum cron configurado nesta entrega. |
| Cloudflare / D1, candidato | Estado mínimo de cada ciclo, confirmações, pendências e unicidade das operações. | Binding interno do Worker. Persistência de negócio, **não cache de saldos**. Não armazenar senha/PIN ou copiar todo o extrato. Sem banco provisionado. |
| Cloudflare / Secrets, futuro | Apenas credenciais de cliente oficialmente autorizadas, se o protocolo exigir. | Acesso do backend; nunca no navegador, diagrama, GitHub ou logs. D1 não é um cofre de credenciais. Renovação/armazenamento dependerão do protocolo oficial. |
| PicPay / canal oficial | Saldo, cofrinhos e faturas documentados; demais campos a comprovar. | HTTPS autenticado apenas após comprovação de cliente suportado, escopos mínimos e custo zero. Conexão tracejada no diagrama indica condição, não acesso existente. |
| PicPay / app oficial | Conferência e operações feitas por Pedro no fluxo assistido. | Fluxo externo ao backend. Nenhuma automação de tela de app bancário. |
| Bradesco / app ou internet banking | Pagamento/Pix configurado por Pedro. | Independente; não há chamada do Worker, rota de transferência ou direção presumida. |
| Ambiente de desenvolvimento / GitHub | Repositório privado, branch, revisão do PR e fontes de documentação. | Aprovação/merge de Pedro antes da implementação. Publicação futura requer autorização própria; merge não dispara deploy nesta entrega. |

O Worker será um serviço único, com módulos internos para regra e integração. Não criar microserviços, filas, cache, IA, gateways ou infraestrutura corporativa para este recorte.

## Estado persistente e confiabilidade

O ciclo precisa sobreviver ao fechamento do navegador e a reinícios. D1 é candidato para registros como mês/ano, identificador do cofrinho, etapa, fonte de confirmação, horário, valor confirmado de uma operação e chave de unicidade. A lista final de dados, prazo de retenção e recuperação serão definidos na prova de hospedagem, antes de receber dados reais.

Consultas financeiras são atualizadas pela origem; respostas devem impedir armazenamento intermediário e no navegador. Não usar Cache API, KV como cache, service worker de dados financeiros ou snapshots de saldo para disfarçar consulta atual. Um resultado histórico confirmado pode ser guardado deliberadamente como evidência, com sua data/origem; ele não é um saldo atual.

Um gatilho pode repetir e uma chamada pode terminar sem resposta conclusiva. Unicidade local não garante execução única no banco. Em eventual integração transacional, exigir idempotência oficial quando disponível, reconciliação por identificador e bloqueio de repetição enquanto o resultado estiver incerto. Sem essas provas, não liberar movimentação automática.

## Calendário e tempo

- Regras de negócio usam `America/Sao_Paulo`; Cron Triggers são expressos em UTC. Converter a hora escolhida usando o fuso, com testes nas viradas de dia/mês. Não fixar um deslocamento sem verificar a regra vigente.
- Dia 9: avaliar alvo A e disponibilidade R na janela aplicável ao produto; o horário específico depende de Pedro.
- Dia 10: referência de vencimento; não executar pagamento nem presumir compensação.
- Dia 11: avaliar aporte somente com liquidação confirmada e saldo restante conciliado. Confirmada depois, manter pendência para retomada definida com Pedro.
- Cron não garante confirmação de pagamento nem pontualidade bancária. Falha/cota/atraso aparece como pendência. Um lembrete fora do painel exigirá canal e escopo definidos, não incluídos agora.

## Custo, licença e cotas

Objetivo: **custo incremental zero**, sem upgrade, trial, compra de créditos ou faturamento por excedente. As franquias públicas não comprovam a situação da conta pessoal e podem ser compartilhadas com outros projetos.

| Recurso candidato | Referência pública consultada | Prova necessária antes de uso |
|---|---|---|
| Static Assets | Requisições estáticas gratuitas e ilimitadas; execução de Worker tem contabilização própria. | Conferir plano e roteamento; autenticação dinâmica pode consumir execução mesmo ao proteger assets. |
| Workers Free | 100 mil requisições/dia; 10 ms de CPU por requisição e por Cron Trigger; até 5 Cron Triggers por conta. Espera de rede não é CPU. | Inventário da conta, uso compartilhado e medição de sessão, parsing, consulta e gravação. Não prometer capacidade apenas pelo baixo volume. |
| D1 Free | 5 milhões de linhas lidas/dia, 100 mil escritas/dia e 5 GB totais da conta; sujeito a limites próprios por banco. | Volume/indexação, cotas livres, retenção e recuperação. Ao exceder franquia Free, falhar visivelmente; não migrar para plano pago. |
| Autenticação e PicPay | Provedor da sessão e condições de cliente PicPay ainda não comprovados. | Confirmar plano/licença, registro de cliente, protocolo, escopos e custo sem nova cobrança. Caso não comprovado, usar simulação local e fluxo assistido. |
| Documentação local | Ferramenta de desenho Python/Pillow; Pillow sob licença MIT-CMU. | Dependência apenas de geração de arquivos. Não roda no Worker nem chama API paga. |

Não criar pipelines de CI/deploy nesta entrega: a cota de Actions da conta privada não foi verificada. A documentação será gerada e validada localmente. Observabilidade gerenciada só será ativada após checar os preços vigentes; histórico do ciclo não depende de logs pagos.

## Provas e sequência de implantação futura

1. **Revisão e merge documental por Pedro:** aprovar este escopo e resolver as decisões D01–D06 quando aplicáveis; não iniciar aplicação antes desse marco.
2. **Prova oficial de leitura:** obter documentação e autorização do cliente, identificar cofrinho, conferir campos e semântica de liquidação. Não solicitar segredo por chat.
3. **Prova gratuita de execução local:** sessão privada, adaptador com respostas fictícias, CPU/runtime compatíveis e persistência mínima. Escolher o provedor de autenticação, retenção e recuperação.
4. **Conferência da conta pessoal:** plano Free, franquias disponíveis e compatibilidade das APIs, sem conectar contas ou dados da VDL.
5. **Publicação apenas se autorizada:** separar dados fictícios dos reais, bloquear API sem sessão e validar acesso direto/erro/cota. Não configurar movimentações como consequência do deploy.
6. **Movimentações como evolução própria:** somente com suporte PicPay e nova autorização específica; validar idempotência e conciliação antes de qualquer operação real.

Se uma prova falhar, registrar a limitação no Projects e reavaliar com a alternativa gratuita disponível. Nenhum item desta sequência foi executado como implantação nesta entrega.

## Referências e padrão do diagrama

A organização `siderurgica-itabirito-ti` foi consultada a pedido de Pedro. O levantamento usou data de push como indício de atividade recente, não como medida de uso em produção. Datello — Rotas, SITA — Portal de Acesso e SITA — Central de Dados estavam entre os primeiros nesse levantamento; SITA — Apresentações e KPIs forneceu a referência consolidada de desenho C4 e renderização SVG/PNG. Somente estrutura visual e primitivas de desenho foram reaproveitadas; requisitos, identidades, dados, arquivos e infraestrutura corporativa não pertencem ao Fluxo Financeiro.

- [C4 — diagrama de implantação](https://c4model.com/diagrams/deployment).
- [Ferramenta de desenho de referência](https://github.com/siderurgica-itabirito-ti/SITA-apresentacoes-kpis/blob/main/tools/documentacao/desenho.py), blob de origem `4adb9e19238392464b30cb9b6ad6cec038317e03`, reaproveitada por solicitação do proprietário.
- [Cloudflare — Static Assets](https://developers.cloudflare.com/workers/static-assets/) e [cobrança/limites](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/).
- [Cloudflare — Workers Free e preços](https://developers.cloudflare.com/workers/platform/pricing/) e [limites de execução](https://developers.cloudflare.com/workers/platform/limits/).
- [Cloudflare — Cron Triggers e UTC](https://developers.cloudflare.com/workers/configuration/cron-triggers/).
- [Cloudflare — D1 Free e comportamento ao exceder franquias](https://developers.cloudflare.com/d1/platform/pricing/).
- [Cloudflare — Pages Functions e preços](https://developers.cloudflare.com/pages/functions/pricing/).
- [Render — plano gratuito](https://render.com/docs/free) e [custo de Cron Jobs](https://render.com/docs/cronjobs).
- [GitHub — limites e planos do Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits).
- [PicPay — tools públicas](https://houston-campaign-cdn.picpay.com/campaigns_repository/com.picpay/houston/content_hub/docs-59f87146.html).
- [Pillow — licença](https://pillow.readthedocs.io/en/stable/about.html#license).

As decisões de arquitetura acima são inferências técnicas para este escopo. Não foi feita chamada autenticada ao PicPay nem validação de plano/cota na Cloudflare.
