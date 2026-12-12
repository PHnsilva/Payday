"""Exporta os Markdown existentes. Requer ReportLab local; não acessa rede."""
from pathlib import Path
from html import escape
import re
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.pagesizes import A4

ROOT = Path(__file__).resolve().parents[2]
FONT = Path('C:/Windows/Fonts')
pdfmetrics.registerFont(TTFont('DocArial', str(FONT / 'arial.ttf')))
pdfmetrics.registerFont(TTFont('DocArialBold', str(FONT / 'arialbd.ttf')))
pdfmetrics.registerFontFamily('DocArial', normal='DocArial', bold='DocArialBold', italic='DocArial', boldItalic='DocArialBold')
styles = getSampleStyleSheet()
for style in styles.byName.values():
    style.fontName = 'DocArial'
    style.textColor = colors.HexColor('#203b50')
styles['BodyText'].fontSize = 9.3
styles['BodyText'].leading = 13
styles['BodyText'].spaceAfter = 5
for name, size in [('Title', 23), ('Heading1', 17), ('Heading2', 14), ('Heading3', 11)]:
    styles[name].fontName = 'DocArialBold'
    styles[name].fontSize = size
    styles[name].leading = size * 1.25
    styles[name].spaceBefore = 12
    styles[name].keepWithNext = True
styles.add(ParagraphStyle('CellText', parent=styles['BodyText'], fontSize=8, leading=11, alignment=TA_LEFT, spaceAfter=0))

def inline(text):
    text = escape(text).replace('`', '')
    text = re.sub(r'\[([^\]]+)\]\(([^)]+)\)', lambda m: '<link color="#2266a0" href="' + m[2] + '">' + m[1] + '</link>' if m[2].startswith('https://') else m[1], text)
    return re.sub(r'\*\*([^*]+)\*\*', r'<b>\1</b>', text)

def footer(canvas, doc):
    canvas.saveState()
    canvas.setFont('DocArial', 8)
    canvas.setFillColor(colors.HexColor('#587084'))
    canvas.drawString(40, 25, 'Payday | revisão de 12/12/2026 | consultas locais; movimentações não habilitadas')
    canvas.drawRightString(A4[0] - 40, 25, str(doc.page))
    canvas.restoreState()

def export(name):
    source = ROOT / 'docs' / (name + '.md')
    lines = source.read_text(encoding='utf-8').splitlines()
    story = []
    i = 0
    while i < len(lines):
        line = lines[i].strip()
        if line.startswith('|'):
            rows = []
            while i < len(lines) and lines[i].strip().startswith('|'):
                row = [c.strip() for c in lines[i].strip().strip('|').split('|')]
                if not all(re.fullmatch(r':?-+:?', c) for c in row):
                    rows.append([Paragraph(inline(c), styles['CellText']) for c in row])
                i += 1
            count = len(rows[0])
            table = Table(rows, colWidths=[(A4[0]-80)/count]*count, repeatRows=1, hAlign='LEFT')
            table.setStyle(TableStyle([
                ('BACKGROUND',(0,0),(-1,0),colors.HexColor('#e4edf6')),
                ('VALIGN',(0,0),(-1,-1),'TOP'),
                ('GRID',(0,0),(-1,-1),.35,colors.HexColor('#c9d5df')),
                ('LEFTPADDING',(0,0),(-1,-1),6),('RIGHTPADDING',(0,0),(-1,-1),6),
                ('TOPPADDING',(0,0),(-1,-1),5),('BOTTOMPADDING',(0,0),(-1,-1),5)
            ]))
            story.extend([table, Spacer(1,8)])
            continue
        if line.startswith('!['):
            story.append(Paragraph('Diagrama disponível no PNG original e no repositório; abrir em resolução original para leitura.', styles['BodyText']))
        elif line.startswith('# '):
            story.append(Paragraph(inline(line[2:]), styles['Title']))
        elif line.startswith('## '):
            story.append(Paragraph(inline(line[3:]), styles['Heading2']))
        elif line.startswith('### '):
            story.append(Paragraph(inline(line[4:]), styles['Heading3']))
        elif line and not line.startswith('```'):
            story.append(Paragraph(inline(line), styles['BodyText']))
        i += 1
    output = source.with_suffix('.pdf')
    SimpleDocTemplate(str(output), pagesize=A4, rightMargin=40, leftMargin=40, topMargin=38, bottomMargin=46, title=lines[0].lstrip('# '), author='Payday').build(story, onFirstPage=footer, onLaterPages=footer)
    print(output.name)

if __name__ == '__main__':
    import sys
    for document in sys.argv[1:] or ['implantacao', 'casos-de-uso']:
        if document not in ['implantacao', 'casos-de-uso', 'conexao-local', 'motor-aplicacao', 'planejamento-fatura', 'viabilidade-2026-12-12', 'dados-financeiros']:
            raise SystemExit('Documento não permitido.')
        export(document)
