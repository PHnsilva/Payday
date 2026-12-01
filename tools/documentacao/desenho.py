"""Desenho SVG/PNG reutilizado por autorização do proprietário.

Origem: siderurgica-itabirito-ti/SITA-apresentacoes-kpis,
tools/documentacao/desenho.py, blob 4adb9e19238392464b30cb9b6ad6cec038317e03.
Apenas primitivas gráficas; nenhum dado corporativo foi incorporado.
Dependência de geração local: Pillow (MIT-CMU); não pertence ao produto.
"""
from pathlib import Path
from html import escape
import math, textwrap
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "docs/diagramas"
INK, MUTED = "#18334D", "#486078"
GRAY, ORANGE, BLUE, GREEN, PURPLE = "#64748B", "#E97919", "#2677DE", "#247C62", "#7854A5"
WHITE = "#FFFFFF"
SCALE = 2

class Drawing:
    def __init__(self, width, height, title, desc):
        self.w, self.h = width, height
        self.im = Image.new("RGB", (width*SCALE, height*SCALE), WHITE)
        self.d = ImageDraw.Draw(self.im)
        self.svg = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}" role="img" aria-labelledby="title desc">',
                    f'<title id="title">{escape(title)}</title><desc id="desc">{escape(desc)}</desc>',
                    f'<rect width="{width}" height="{height}" fill="white"/>']
        self.bounds = []

    def rect(self, x,y,w,h, fill=WHITE, stroke=None, radius=10, width=1):
        self.d.rounded_rectangle((x*SCALE,y*SCALE,(x+w)*SCALE,(y+h)*SCALE), radius=radius*SCALE,
                                 fill=fill, outline=stroke, width=width*SCALE)
        self.svg.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{radius}" fill="{fill}" stroke="{stroke or "none"}" stroke-width="{width}"/>')

    def line(self, points, color=INK, width=2):
        self.d.line([(int(x*SCALE),int(y*SCALE)) for x,y in points],fill=color,width=width*SCALE,joint="curve")
        self.svg.append('<polyline points="'+' '.join(f'{x},{y}' for x,y in points)+f'" fill="none" stroke="{color}" stroke-width="{width}" stroke-linecap="round" stroke-linejoin="round"/>')

    def ellipse(self,x,y,w,h,fill,stroke,width=2):
        self.d.ellipse((x*SCALE,y*SCALE,(x+w)*SCALE,(y+h)*SCALE),fill=fill,outline=stroke,width=width*SCALE)
        self.svg.append(f'<ellipse cx="{x+w/2}" cy="{y+h/2}" rx="{w/2}" ry="{h/2}" fill="{fill}" stroke="{stroke}" stroke-width="{width}"/>')

    def polygon(self,points,fill,stroke=None):
        xy=[(x*SCALE,y*SCALE) for x,y in points]
        self.d.polygon(xy,fill=fill,outline=stroke,width=2*SCALE)
        self.svg.append('<polygon points="'+' '.join(f'{x},{y}' for x,y in points)+f'" fill="{fill}" stroke="{stroke or "none"}" stroke-width="2"/>')

    def text(self,x,y,value,size=23,color=INK,bold=False,anchor="start"):
        font_path=Path('C:/Windows/Fonts')/('arialbd.ttf' if bold else 'arial.ttf')
        if not font_path.exists():
            font_path=Path('/usr/share/fonts/truetype/dejavu')/('DejaVuSans-Bold.ttf' if bold else 'DejaVuSans.ttf')
        font=ImageFont.truetype(str(font_path),size*SCALE)
        box=self.d.textbbox((0,0),value,font=font)
        tw=self.d.textlength(value,font=font)/SCALE
        start=x-(tw/2 if anchor=="middle" else tw if anchor=="end" else 0)
        if start < -1 or start+tw > self.w+1 or y < 0 or y+size*1.15 > self.h:
            raise ValueError(f"Texto fora da imagem: {value}")
        self.d.text((start*SCALE,y*SCALE-box[1]),value,font=font,fill=color)
        self.svg.append(f'<text x="{x}" y="{y}" dominant-baseline="text-before-edge" text-anchor="{anchor}" font-family="Arial,sans-serif" font-size="{size}" font-weight="{700 if bold else 400}" fill="{color}">{escape(value)}</text>')
        self.bounds.append((value,start,y,tw,size))
        return tw

    def lines(self,x,y,values,size=23,color=INK,bold=False,anchor="start",gap=None):
        for i,value in enumerate(values):
            self.text(x,y+i*(gap or size*1.4),value,size,color,bold,anchor)

    def arrow(self,points,color=INK,width=2):
        self.line(points,color,width)
        a,b=points[-2],points[-1]
        theta=math.atan2(b[1]-a[1],b[0]-a[0])
        left=(b[0]-12*math.cos(theta-.6),b[1]-12*math.sin(theta-.6))
        right=(b[0]-12*math.cos(theta+.6),b[1]-12*math.sin(theta+.6))
        self.line([left,b,right],color,width)

    def tag(self,x,y,w,value,color=INK,fill=WHITE):
        self.rect(x,y,w,34,fill,"#D5DEE8",5)
        self.text(x+w/2,y+8,value,18,color,False,"middle")

    def panel(self,x,y,w,h,title,sub,color,fill):
        self.rect(x+3,y+5,w,h,"#E8ECF0",None,15)
        self.rect(x,y,w,h,fill,color,15)
        self.text(x+24,y+22,title,28,color,True)
        self.text(x+24,y+62,sub,20,color)
        self.line([(x+24,y+102),(x+w-24,y+102)],color,1)

    def card(self,x,y,w,h,title,body,color,fill=WHITE):
        self.rect(x+1,y+3,w,h,"#E7EBEF",None,10)
        self.rect(x,y,w,h,fill,color,10)
        heading = {"#EDB77F": "#9A531F", "#7BA8E6": "#1756A1"}.get(color, color)
        self.text(x+18,y+18,title,24,heading,True)
        self.lines(x+18,y+57,body,21,MUTED)

    def actor(self,x,y,label,sub=None,color=GRAY):
        self.ellipse(x-16,y,32,32,WHITE,color)
        self.line([(x,y+33),(x,y+91)],color,3)
        self.line([(x-34,y+53),(x+34,y+53)],color,3)
        self.line([(x,y+91),(x-30,y+126)],color,3)
        self.line([(x,y+91),(x+30,y+126)],color,3)
        self.text(x,y+143,label,24,INK,True,"middle")
        if sub:self.text(x,y+178,sub,20,MUTED,False,"middle")

    def save(self,folder,name):
        dest=OUT/folder
        dest.mkdir(parents=True,exist_ok=True)
        (dest/(name+".svg")).write_text("\n".join(self.svg+["</svg>"]),encoding="utf8")
        self.im.save(dest/(name+".png"),optimize=True)
