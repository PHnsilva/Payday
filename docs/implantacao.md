# Implantação proposta

**Para validar com Pedro:** uma aplicação pequena para zerar a carteira PicPay e pagar a fatura Platinum no dia 10, sem funções adicionais. Esta proposta substitui o ciclo anterior 9/10/11.

![Diagrama de implantação](diagramas/diagrama-implantacao.png)

[SVG vetorial](diagramas/diagrama-implantacao.svg) · [Casos de uso e regras](casos-de-uso.md) · [Fonte do desenho](../tools/documentacao/implantacao.py)

## Decisão técnica recomendada

**TypeScript + Cloudflare Worker Free + Static Assets + D1 Free**, com GitHub OAuth para o único usuário. Um único serviço contém regras e adaptador PicPay; não criar microserviços, filas, IA ou framework grande. Separar o planejador de valores do executor bancário para testar com dados fictícios.

A escolha atende ao perfil pequeno e evita servidor permanentemente ligado. **Não resolve a ausência de operações oficiais PicPay.** Provar aporte, resgate e pagamento é condição para continuar; não entregar um painel como substituto silencioso da automação solicitada.

## Nós e tecnologias

| Onde executa | Tecnologia | Responsabilidade |
|---|---|---|
| Dispositivo de Pedro | Navegador; HTML/CSS + TypeScript | Uma tela: carteira, dois cofrinhos, fatura e exceção. Sem dados bancários embutidos nos assets. |
| Cloudflare | Static Assets | Entregar a interface, separada da autorização da API. Sem SSR/framework pesado. |
| Cloudflare | Worker TypeScript, Fetch API e Web Crypto | API privada; RN01–RN15; divisão dos aportes; fluxo de pagamento; autenticação, conciliação e adaptador oficial. |
| Cloudflare | Cron Triggers | Consulta proposta a cada 1 minuto caso não exista evento oficial. Avalia fuso local e dia 10. Não implica cron já ativo. |
| Cloudflare | D1 Free | Configuração mínima, ciclo da fatura, operações em andamento, locks/estados e chaves de unicidade. Persistência de negócio, não cache de saldo. |
| Cloudflare | Secrets | Segredo OAuth e credenciais oficiais admitidas pelo PicPay; nunca senha/PIN da conta, cliente web ou GitHub. Protocolo de renovação a provar. |
| GitHub cloud | OAuth, fluxo oficial com PKCE/state | Login de Pedro e validação do ID estável autorizado no backend. Sem escopo de repositórios. Cookie Secure/HttpOnly/SameSite; registrar app só depois de validar proposta. |
| PicPay | Canal oficialmente suportado, a comprovar | Eventos/consulta, aportes nos dois cofrinhos, resgate quando necessário e pagamento da fatura. Setas tracejadas representam a dependência transacional não comprovada. |
| PicPay | Carteira, Turbinado 121%, Cofrinho do Cartão e PicPay Card Platinum | O dinheiro permanece aqui. D1 só registra estado; não recebe/custodia dinheiro. |

**Bradesco não integra a implantação.** O Pix recorrente de salário, configurado por Pedro, apenas aparece como crédito recebido no PicPay.

## Processamentos e concorrência

**Entrada de dinheiro:** evento oficial ou consulta detecta saldo → lock por conta → leitura atual → dividir Turbinado/excedente Cartão → aportar → conciliar → conferir carteira R$ 0. O intervalo de consulta proposto é 1 minuto; atrasos do banco e tempo de confirmação precisam ser medidos, sem promessa de zero instantâneo.

**Pagamento no dia 10:** lock por conta → verificar dia/fatura/devido → escolher método e dinheiro oficialmente aptos → pagar direto do cofrinho ou resgatar e pagar em sequência → conciliar → aplicar sobra → conferir quitação e carteira R$ 0. Durante essa sequência, a varredura não reaplica a quantia destinada ao pagamento.

**Não manter reserva na carteira:** nada de resgatar no dia 9 ou deixar saldo parado para débito automático futuro. Dinheiro só sai dos cofrinhos para esse pagamento no dia 10. Se o débito automático não permitir coordenação e confirmação compatíveis, rejeitar esse método. O app pode permitir pagamento direto com Cofrinho do Cartão, mas uma função na tela não comprova API ou consentimento para execução programática.

O estado mínimo inclui identificador da fatura e dos dois cofrinhos, fonte/instante da informação, fase, valores confirmados e identificadores de operação. Não guardar extrato amplo ou respostas financeiras como cache. Definir retenção e recuperação antes de dados reais.

Persistir uma intenção antes da chamada não garante execução única no banco. Exigir idempotência oficial e consulta de resultado quando existirem; uma resposta incerta deve bloquear repetição até conciliação. Uma falha pode deixar saldo transitório: registrar regra não atendida e recuperar, em vez de informar sucesso.

## Acesso e custo zero

- Sessão do painel pertence apenas a Pedro; testar acesso direto às rotas e usuário diferente. Autenticação GitHub não autoriza finanças; o consentimento PicPay é separado.
- Evitar cache financeiro no navegador, intermediários e API. Assets estáticos sem dados privados podem usar a entrega normal do provedor.
- Workers Free: referência pública de 100 mil requisições/dia, 10 ms de CPU por chamada/cron e 5 Cron Triggers por conta. Provar autenticação, parsing e regras dentro da CPU; espera de rede não conta como CPU.
- D1 Free: referência pública de 5 milhões de linhas lidas/dia, 100 mil escritas/dia e 5 GB totais. Verificar cotas compartilhadas, índices e limite por banco; excedente não autoriza upgrade.
- Um gatilho por minuto corresponde a 1.440 invocações/dia, antes de painel/eventos e das regras específicas do provedor. É estimativa de carga, não confirmação de franquia ou desempenho.
- Conferir conta pessoal Free, recursos consumidos por outros projetos, condições do OAuth e da integração PicPay. Sem billing, trial, nova assinatura PicPay ou compra de créditos.
- Sem pipeline/CI nesta entrega: geração e conferência locais. Licença da ferramenta de desenho: Pillow MIT-CMU; não roda no serviço.

## Alternativas avaliadas

| Alternativa | Avaliação |
|---|---|
| **Worker Free + Static Assets + D1** | Recomendada para prova: uma implantação, backend HTTPS e cron; conta/cotas e protocolo PicPay ainda precisam de validação. |
| Pages/Functions | Possível interface, mas separar cron em Worker não simplifica este escopo. |
| Render Free | Backend convencional, porém hiberna; Cron Jobs têm cobrança mínima. Não atende ao caminho de custo zero para rotina própria contínua. |
| GitHub Pages | Só estático; não guarda credenciais nem executa integração/cron financeiro. Plano de repo privado também precisa de verificação. |
| Computador pessoal | Adequado para simular; dependência de máquina ligada não atende à rotina autônoma desejada. |
| Só recursos nativos PicPay | Primeira alternativa a verificar: só atende se conseguir aporte por entrada, prioridade com excedente e pagamento do dia 10 sem reserva ociosa. Programação de valor fixo ou lembrete isolado não basta. |

A escolha definitiva depende da operação oficial, não apenas do preço da hospedagem. Se o PicPay exigir runtime incompatível ou não admitir cliente próprio, rever a arquitetura. Se não houver execução oficial, declarar a automação completa inviável naquele canal, sem reconstruir APIs privadas.

## Marcos de decisão e aceite

1. Pedro valida escopo e tecnologias no PR; apenas documentação nesta etapa.
2. Confirmar oferta/capacidade do Turbinado, identificadores, fonte apta ao pagamento, janela do dia 10 e mecanismo de aviso.
3. **Prova oficial da automação completa:** consultar primeiro sem movimentar; comprovar depois as operações e o consentimento necessários. Sem essa prova, não iniciar um “MVP de painel” como se resolvesse a demanda.
4. Provar localmente o desenho, concorrência, retorno incerto, CPU e cotas com dados fictícios.
5. Implementar por issues/PRs após os aceites. Publicação e operações reais continuam sujeitas à autorização específica; merge documental não liga a automação.

Critérios CT01–CT08 estão no documento de casos de uso. A infraestrutura é candidata; nenhum serviço, OAuth app, webhook, cron ou conta foi criado.

## Fontes e autoria do desenho

- [Cloudflare — limites](https://developers.cloudflare.com/workers/platform/limits/), [Static Assets](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/), [Cron Triggers em UTC](https://developers.cloudflare.com/workers/configuration/cron-triggers/) e [D1 Free](https://developers.cloudflare.com/d1/platform/pricing/).
- [GitHub — OAuth](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps).
- [Render — Cron Jobs](https://render.com/docs/cronjobs), [plano gratuito](https://render.com/docs/free) e [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits).
- [PicPay — tools públicas](https://houston-campaign-cdn.picpay.com/campaigns_repository/com.picpay/houston/content_hub/docs-59f87146.html), [débito automático](https://meajuda.picpay.com/hc/pt-br/articles/31857287503507-Como-funciona-o-d%C3%A9bito-autom%C3%A1tico-do-PicPay-Card) e [pagamento com cofrinho](https://meajuda.picpay.com/hc/pt-br/articles/50495848033171-Como-fica-o-pagamento-da-fatura-do-PicPay-Card-quando-ganho-Limite-Extra-ou-Limite-Aprovado).
- [C4 — implantação](https://c4model.com/diagrams/deployment). Primitivas de desenho reutilizadas, a pedido de Pedro, de `siderurgica-itabirito-ti/SITA-apresentacoes-kpis/tools/documentacao/desenho.py`, blob `4adb9e19238392464b30cb9b6ad6cec038317e03`. Nenhum dado corporativo foi incorporado.

As recomendações arquiteturais são uma avaliação para este escopo, não resultado de acesso à conta financeira ou medição do serviço.
