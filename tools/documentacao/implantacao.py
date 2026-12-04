"""Gera somente o diagrama documental; sem rede, infraestrutura ou transações."""
from desenho import Drawing, INK, MUTED, BLUE, GREEN, ORANGE, PURPLE, WHITE
from PIL import ImageFont

W, H = 1980, 1730
c = Drawing(W, H, "Fluxo Financeiro — implantação proposta", "Carteira zerada, Turbinado 121%, excedente no Cofrinho do Cartão e fatura Platinum paga no dia 10. Integração transacional a comprovar.")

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
c.text(55, 89, 'Implantação proposta · para validar as tecnologias', 36, INK, True)
c.text(55, 147, 'Uma conta pessoal · dois cofrinhos · fatura PicPay Card Platinum · nenhuma integração Bradesco', 23, MUTED)
c.tag(55, 198, 620, 'REGRA DE NEGÓCIO: CARTEIRA TERMINA EM R$ 0', GREEN, '#EFF8F4')
c.tag(1100, 198, 825, 'APORTES, RESGATE E PAGAMENTO: API OFICIAL A COMPROVAR', ORANGE, '#FFF5E8')

c.panel(55, 330, 385, 980, 'Acesso pessoal', 'Dispositivo e identidade externa', BLUE, '#F0F6FD')
c.panel(510, 330, 920, 980, 'Cloudflare · Free proposto',
        'Uma implantação · plano e cotas da conta a conferir', GREEN, '#EFF8F4')
c.panel(1500, 330, 425, 980, 'Ambiente PicPay',
        'O dinheiro permanece no banco', ORANGE, '#FFF7EE')

box(80, 470, 335, 270, 'Uma tela privada', 'Dispositivo · navegador', [
    'HTML / CSS + TypeScript.',
    'Carteira, dois cofrinhos, fatura e exceção. Só isso.'
], BLUE)
box(80, 1000, 335, 270, 'GitHub OAuth', 'Provedor externo · GitHub cloud', [
    'Login somente de Pedro; sem permissão de repositórios.',
    'Sessão e autorização verificadas na API.'
], BLUE)
edge([(245, 740), (245, 1000)], 'OAuth 2.0', 330, 850, BLUE)

box(540, 470, 860, 150, 'Interface estática', 'Workers Static Assets', [
    'HTML, CSS e JavaScript; sem dados bancários ou segredos nos arquivos.'
], GREEN)
box(540, 735, 860, 240, 'Automação e API privada', 'Cloudflare Worker · TypeScript', [
    'Crédito recebido: aplicar no Turbinado; excedente no Cofrinho do Cartão.',
    'Dia 10: quitar a fatura sem reserva ociosa na carteira.',
    'Conciliar cada operação e conferir R$ 0; impedir disputa e duplicidade.'
], GREEN)
box(540, 1110, 405, 170, 'Estado das operações', 'D1 Free · SQL', [
    'Fatura, configuração e retomada. Sem cache financeiro.'
], PURPLE)
box(995, 1110, 405, 170, 'Credenciais de cliente', 'Workers Secrets', [
    'OAuth e integração oficial; sem senha/PIN da conta.'
], PURPLE)

box(1525, 470, 375, 265, 'Canal oficial PicPay', 'HTTPS / MCP · suporte a provar', [
    'Consultas documentadas.',
    'Aporte, resgate e pagamento programáticos ainda não comprovados.'
], ORANGE)
box(1525, 835, 375, 190, 'Turbinado · 121% CDI', 'Primeiro destino dos créditos', [
    'Até a capacidade oficial de novos aportes da sua oferta.'
], ORANGE)
box(1525, 1090, 375, 195, 'Cofrinho do Cartão', 'Segundo destino · excedente', [
    'Garantias e pagamento da fatura seguem as regras do PicPay.'
], ORANGE)

edge([(440, 550), (510, 550)], 'HTTPS', 475, 515, BLUE)
edge([(440, 680), (475, 680), (475, 860), (510, 860)], 'API', 475, 790, BLUE)
c.text(970, 667, 'Sessão privada · nenhuma funcionalidade além do escopo', 21, GREEN, True, 'middle')
edge([(1430, 855), (1465, 855), (1465, 635), (1500, 635)],
     'HTTPS*', 1465, 598, ORANGE, True)
edge([(742, 975), (742, 1110)], 'Binding SQL', 835, 1030, PURPLE)
edge([(1197, 975), (1197, 1110)], 'Backend', 1300, 1030, PURPLE)

box(55, 1400, 590, 200, 'Agendamento no Cloudflare', 'Cron Triggers · UTC + data local', [
    'Consulta proposta a cada 1 min; evento oficial se disponível.',
    'Saída dos cofrinhos somente no dia 10.'
], GREEN, '#F0F8F4')
edge([(645, 1490), (685, 1490), (685, 1340), (970, 1340), (970, 975)],
     'Mesmo serviço · coordenação por conta', 1050, 1365, GREEN, True)
box(1110, 1425, 815, 180, 'Saldo transitório, nunca dinheiro parado', 'Invariante de cada processamento concluído', [
    'Receber → aplicar. No dia 10: pagar → aplicar sobra → R$ 0.',
    'Nenhum resgate no dia 9. Nenhuma espera pelo dia 11.'
], BLUE, '#F2F7FC')
c.line([(55, 1620), (1925, 1620)], '#CFDBE3', 1)
c.text(55, 1640, 'Verde: serviço proposto · Azul: acesso pessoal · Roxo: estado/segredos · Laranja: execução financeira no PicPay', 19, INK)
c.text(55, 1677, '* Tracejado: integração/gatilho condicionado. Arquitetura para revisão; nenhum serviço ou transação foi criado.', 19, MUTED)
c.save('', 'diagrama-implantacao')
print('Diagrama SVG/PNG atualizado; nenhum recurso publicado.')
