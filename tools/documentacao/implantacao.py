"""Gera apenas o diagrama documental em SVG/PNG, sem rede ou deploy.

Padrão visual inspirado nas ferramentas dos repositórios da Siderúrgica,
por solicitação do proprietário. Nenhum dado corporativo é utilizado.
Executar da raiz: python tools/documentacao/implantacao.py
"""
from desenho import Drawing, INK, MUTED, BLUE, GREEN, ORANGE, PURPLE, WHITE
from PIL import ImageFont

W, H = 1980, 1730
c = Drawing(W, H, 'Fluxo Financeiro — diagrama de implantação C4',
            'Proposta revisável: dispositivo pessoal, Cloudflare Free, canal PicPay condicionado e Bradesco independente. Nenhum recurso publicado.')


def wrap(value, width, size=21, bold=False):
    """Quebra pelo comprimento real da fonte, preservando palavras."""
    from pathlib import Path
    path = Path('C:/Windows/Fonts') / ('arialbd.ttf' if bold else 'arial.ttf')
    if not path.exists():
        path = Path('/usr/share/fonts/truetype/dejavu') / ('DejaVuSans-Bold.ttf' if bold else 'DejaVuSans.ttf')
    font = ImageFont.truetype(str(path), size)
    rows, line = [], ''
    for word in value.split():
        candidate = (line + ' ' + word).strip()
        if font.getlength(candidate) > width and line:
            rows.append(line)
            line = word
        else:
            line = candidate
    if line:
        rows.append(line)
    return rows


def box(x, y, w, h, title, kind, body, color=BLUE, fill=WHITE):
    c.rect(x+3, y+5, w, h, '#E7EDF2', radius=12)
    c.rect(x, y, w, h, fill, color, 12)
    c.rect(x, y+12, 5, h-24, color, radius=0)
    headings = wrap(title, w-40, 25, True)
    c.lines(x+20, y+20, headings, 25, color, True, gap=31)
    top = y+23+len(headings)*31
    c.text(x+20, top, kind, 17, MUTED)
    top += 34
    c.line([(x+20, top-9), (x+w-20, top-9)], '#D7E1E9', 1)
    for paragraph in body:
        lines = wrap(paragraph, w-40, 21)
        if top+len(lines)*27 > y+h-13:
            raise ValueError(f'Conteúdo excede o cartão: {title}')
        c.lines(x+20, top, lines, 21, INK, gap=27)
        top += len(lines)*27+13


def edge(points, label, x, y, color=BLUE, conditional=False):
    if conditional:
        # Segmentos curtos: condição visível também no PNG.
        import math
        for start, end in zip(points, points[1:]):
            length = math.dist(start, end)
            for distance in range(0, int(length), 18):
                finish = min(distance+10, length)
                c.line([(start[0]+(end[0]-start[0])*distance/length,
                         start[1]+(end[1]-start[1])*distance/length),
                        (start[0]+(end[0]-start[0])*finish/length,
                         start[1]+(end[1]-start[1])*finish/length)], color, 2)
        # Ponta sem tornar sólido o percurso tracejado.
        a, b = points[-2:]
        theta = math.atan2(b[1]-a[1], b[0]-a[0])
        c.line([(b[0]-11*math.cos(theta-.6), b[1]-11*math.sin(theta-.6)), b,
                (b[0]-11*math.cos(theta+.6), b[1]-11*math.sin(theta+.6))], color, 2)
    else:
        c.arrow(points, color, 2)
    c.text(x, y, label, 17, color, True, 'middle')


c.rect(0, 0, W, 14, '#15384B', radius=0)
c.text(55, 44, 'FLUXO FINANCEIRO', 24, GREEN, True)
c.text(55, 89, 'Diagrama de implantação · C4', 39, INK, True)
c.text(55, 148, 'Escopo pessoal · ciclo 9 / 10 / 11 · um usuário · sem cache de aplicação', 24, MUTED)
c.tag(55, 197, 570, 'PROPOSTA PARA REVISÃO · NADA PUBLICADO', ORANGE, '#FFF5E8')

# Nós de implantação; todos os recursos Cloudflare são apenas candidatos.
c.panel(55, 290, 385, 1020, 'Dispositivo pessoal', 'Nó cliente · Pedro', BLUE, '#F0F6FD')
c.panel(510, 290, 920, 1020, 'Cloudflare · plano Free a validar',
        'Ambiente proposto · conta pessoal e cotas a conferir', GREEN, '#EFF8F4')
c.panel(1500, 290, 425, 1020, 'Serviços financeiros',
        'Externos · acesso não comprovado', ORANGE, '#FFF7EE')

box(80, 455, 335, 380, 'Painel privado', 'Navegador · HTML / CSS / JS', [
    'Limite como alvo; saldo do cofrinho e valor resgatável separados.',
    'Fatura, saldo restante e pendências do ciclo.',
    'Sessão de Pedro; sem segredos bancários no cliente.'
], BLUE)
box(80, 1000, 335, 250, 'Conferência de Pedro', 'Apps oficiais · fluxo assistido', [
    'Operações fora do painel enquanto não houver canal oficial autorizado.'
], BLUE)

box(540, 430, 860, 145, 'Interface estática', 'Static Assets · artefato de interface', [
    'Sem dados financeiros nos arquivos; a página não concede acesso à API.'
], GREEN)
box(540, 690, 860, 260, 'API e regras do ciclo', 'Worker · TypeScript como candidato', [
    'Sessão privada e autorização por rota; provedor de identidade a comprovar.',
    'Dia 9: alvo pelo limite; dia 11: restante após liquidação confirmada.',
    'Adaptador PicPay de leitura condicionado ao suporte oficial. Sem aporte/resgate automático nesta etapa.'
], GREEN)
box(540, 1090, 405, 180, 'Estado do ciclo', 'D1 Free · candidato, não criado', [
    'Pendências, confirmações e unicidade. Persistência, não cache.'
], PURPLE)
box(995, 1090, 405, 180, 'Credenciais oficiais', 'Secrets · somente se exigidas', [
    'No backend; nunca no GitHub ou navegador. Protocolo a validar.'
], PURPLE)

box(1525, 430, 375, 200, 'App PicPay', 'Canal usado por Pedro', [
    'Conferência e operações assistidas; sem automação de tela.'
], ORANGE)
box(1525, 740, 375, 280, 'Canal oficial PicPay', 'HTTPS / MCP · condicionado', [
    'Saldo, cofrinhos e faturas documentados.',
    'Limite máximo, resgatável e autorização de cliente a provar.'
], ORANGE)
box(1525, 1100, 375, 190, 'App Bradesco', 'Independente do Worker', [
    'Pagamento/Pix por Pedro. Sem direção de transferência presumida.'
], ORANGE)

edge([(440, 500), (510, 500)], 'HTTPS', 475, 465, BLUE)
edge([(440, 765), (510, 765)], 'API', 475, 731, BLUE)
c.text(970, 623, 'Dados privados somente na API · sem cache financeiro', 21, GREEN, True, 'middle')
edge([(1428, 835), (1500, 835)], 'HTTPS*', 1465, 798, ORANGE, True)
edge([(742, 950), (742, 1090)], 'Binding interno', 835, 1005, PURPLE)
edge([(1197, 950), (1197, 1090)], 'Backend', 1300, 1005, PURPLE)

# Agendamento é outro gatilho do mesmo Worker, sem serviço pago adicional.
box(55, 1395, 590, 190, 'Cloudflare · agendador futuro', 'Cron Triggers · UTC', [
    'Avalia datas locais e consultas autorizadas.',
    'Sem cron ativo; não autoriza movimentação.'
], GREEN, '#F0F8F4')
edge([(645, 1487), (685, 1487), (685, 1330), (970, 1330), (970, 950)],
     'Invoca a mesma camada de regras', 1005, 1360, GREEN, True)
box(1060, 1410, 865, 175, 'Repositório privado e ambiente local', 'GitHub · revisão antes da implementação', [
    'Branch → PR → revisão e merge de Pedro. Sem pipeline ou deploy ativo.',
    'Movimentações reais exigem suporte oficial e autorização específica.'
], BLUE, '#F2F7FC')

c.line([(55, 1620), (1925, 1620)], '#CFDBE3', 1)
c.text(55, 1640, 'Verde: serviço proposto · Azul: cliente/desenvolvimento · Roxo: estado/segredos · Laranja: sistema externo', 20, INK)
c.text(55, 1677, '* Tracejado: integração/gatilho condicionado. Bradesco sem conexão ao backend. Todos os nós de execução são propostos.', 19, MUTED)
c.save('', 'diagrama-implantacao')
print('Diagrama SVG/PNG gerado; nenhum recurso publicado.')
