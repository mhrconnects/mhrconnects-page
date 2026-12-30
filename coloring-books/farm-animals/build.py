"""Builds interior.html (8.5x11 line art) and cover.html (colour front cover)."""
import math, base64
COLOR=False
def f(c): return c if COLOR else '#fff'
def el(x,y,rx,ry,c='#fff',rot=0): return f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="{f(c)}" transform="rotate({rot} {x} {y})"/>'
def p(d,c=None): return f'<path d="{d}" fill="{f(c) if c else "none"}"/>'
def dot(x,y,r): return f'<circle cx="{x}" cy="{y}" r="{r}" fill="#111" stroke="none"/>'
def eye(x,y,r=22): return dot(x,y,r)+f'<circle cx="{x+r*.3}" cy="{y-r*.35}" r="{r*.36}" fill="#fff" stroke="none"/>'
def mir(s): return s+f'<g transform="translate(850 0) scale(-1 1)">{s}</g>'
def eyes(dx,y,r=22): return eye(425-dx,y,r)+eye(425+dx,y,r)
def scallop(cx,cy,rx,ry,n,c):
    q=[(cx+rx*math.cos(2*math.pi*i/n-math.pi/2),cy+ry*math.sin(2*math.pi*i/n-math.pi/2)) for i in range(n)]
    d=f'M{q[0][0]:.1f} {q[0][1]:.1f}'
    for i in range(n):
        a,b=q[i],q[(i+1)%n]; r=math.dist(a,b)*.56
        d+=f' A{r:.1f} {r:.1f} 0 0 1 {b[0]:.1f} {b[1]:.1f}'
    return p(d+'Z',c)
def flower(x,y,s=1,c='#ff8fb1'):
    o=p(f'M{x} {y+20*s}V{y+95*s}')
    for i in range(5):
        a=2*math.pi*i/5-math.pi/2; o+=el(x+25*s*math.cos(a),y+25*s*math.sin(a),19*s,19*s,c)
    return o+el(x,y,16*s,16*s,'#ffd84d')
def cloud(x,y,s=1): return p(f'M{x} {y}a{32*s} {32*s} 0 0 1 {8*s} {-62*s}a{48*s} {48*s} 0 0 1 {90*s} {-14*s}a{38*s} {38*s} 0 0 1 {30*s} {76*s}Z','#ffffff')
def sun(x,y):
    o=''.join(p(f'M{x+72*math.cos(a):.0f} {y+72*math.sin(a):.0f}L{x+98*math.cos(a):.0f} {y+98*math.sin(a):.0f}') for a in [i*math.pi/4 for i in range(8)])
    return o+el(x,y,52,52,'#ffd84d')
def ground(y=850): return p(f'M70 {y}Q425 {y-45} 780 {y}')

def cow():
    b=p('M590 720C700 740 720 660 690 600')+p('M690 610C650 580 660 540 700 515C730 550 730 590 690 610Z','#8a5a44')
    b+=el(425,700,185,175,'#fffaf2')+p('M283 588C340 590 350 670 300 700C270 715 245 700 241 690C242 650 258 612 283 588Z','#8a5a44')
    b+=el(425,740,105,105,'#ffd9d9')
    b+=mir(el(300,845,82,52,'#fffaf2')+p('M237 812C262 830 262 862 240 879C212 862 210 830 237 812Z','#6b5648'))
    b+=mir(p('M300 245C255 235 240 195 255 150C285 185 320 190 350 215Z','#ffe9b8')+el(200,325,85,45,'#8a5a44',20)+el(205,327,45,20,'#ffc2c7',20))
    b+=p('M425 195C560 195 620 280 612 390C605 500 540 580 425 580C310 580 245 500 238 390C230 280 290 195 425 195Z','#fffaf2')
    b+=p('M480 201C570 215 618 285 612 385C560 420 485 400 470 330C462 285 465 240 480 201Z','#8a5a44')
    b+=el(520,335,42,46,'#fffaf2')
    b+=el(425,490,172,100,'#ffc2c7')+mir(el(365,465,17,23,'#e88f9b'))+p('M345 525Q425 580 505 525')
    return ground()+b+eyes(95,335,24)
def pig():
    pk,dk='#ffb3c4','#ff8fa8'
    b=p('M600 720C660 720 680 670 645 655C615 650 610 700 655 705C700 708 715 670 705 640')
    b+=el(425,700,205,170,pk)+el(425,745,120,100,'#ffd3dc')
    b+=mir(el(295,850,80,50,pk)+p('M295 850V898'))
    b+=mir(p('M245 330C190 280 175 200 200 160C265 165 330 200 350 245Z',pk)+p('M250 285C225 255 215 225 220 205C255 212 285 228 300 245',dk))
    b+=el(425,400,225,190,pk)+el(425,435,95,68,dk)+mir(el(392,435,15,25,'#d9647f'))+p('M345 520Q425 575 505 520')
    b+=mir(el(265,450,34,26,dk))
    return ground()+b+eyes(110,350,24)
def sheep():
    w,s='#fffdf5','#cbb8a6'
    b=mir(p('M325 760V870Q325 890 345 890H375Q395 890 395 870V760Z',s)+p('M325 850H395'))
    b+=scallop(425,620,235,195,15,w)
    b+=mir(el(228,405,82,40,s,-18)+el(230,406,45,17,'#ffc2c7',-18))
    b+=p('M425 255C530 255 575 330 565 420C555 520 500 575 425 575C350 575 295 520 285 420C275 330 320 255 425 255Z',s)
    b+=scallop(425,270,135,62,9,w)
    b+=p('M400 478H450Q445 508 425 510Q405 508 400 478Z','#8c7566')+p('M425 510V525M375 520Q400 548 425 525Q450 548 475 520')
    b+=p('M255 690q25 30 50 0M540 690q25 30 50 0M400 700q25 30 50 0M320 760')
    return ground()+b+eyes(70,415,24)
def chick():
    y='#ffdf5e'
    b=mir(p('M215 520C130 500 100 570 135 625C170 645 215 630 240 600Z',y))
    b+=p('M425 215C405 170 370 160 350 170C360 200 385 215 410 222M425 215C420 165 435 130 460 120C475 155 460 190 438 218',y)
    b+=p('M425 210C580 210 650 340 650 480C650 640 560 720 425 720C290 720 200 640 200 480C200 340 270 210 425 210Z',y)
    b+=p('M365 430Q425 385 485 430Q465 490 425 498Q385 490 365 430Z','#ff9f43')+p('M365 430Q425 455 485 430')
    b+=mir(el(280,455,36,27,'#ffb84d'))
    b+=p('M175 620L245 565L305 635L365 570L425 640L485 570L545 635L605 565L675 620C690 790 590 895 425 895C260 895 160 790 175 620Z','#dff3ff')
    b+=mir(el(300,745,30,38,'#a8dcf5',15))+el(425,790,36,42,'#a8dcf5')
    return ground(880)+b+eyes(105,380,28)
def duck():
    y='#ffe27a'
    b=p('M85 740C85 600 765 600 765 740','#a9defa')
    b+=p('M150 560C190 590 240 585 300 540C350 500 400 520 450 520L640 470C690 640 610 770 440 775C270 780 160 700 150 560Z',y)
    b+=p('M645 335C720 325 755 350 765 385C735 420 680 425 635 405Z','#ff9f43')+p('M645 372Q705 385 763 385')
    b+=p('M520 185C610 185 665 250 660 340C655 410 640 440 640 480C650 560 560 590 480 555C420 530 440 480 425 430C360 330 410 185 520 185Z',y)
    b+=p('M500 190C480 150 450 145 430 155C440 180 460 195 480 197M505 188C500 150 515 125 540 118C552 145 540 170 525 185',y)
    b+=p('M265 610C330 575 420 580 480 625C470 700 380 735 310 705C325 700 335 690 338 680C300 680 275 650 265 610Z','#ffcf3f')
    b+=el(545,400,32,24,'#ffb84d')+eye(570,315,27)
    b+=p('M85 740q42.5 -35 85 0t85 0t85 0t85 0t85 0t85 0t85 0t85 0C765 930 85 930 85 740Z','#7cc8ef')
    b+=p('M190 815q30 -22 60 0t60 0M500 820q30 -22 60 0t60 0')
    b+=p('M175 640V400M120 650Q115 540 85 480')+el(175,365,22,55,'#a9744f')
    return b
extra={'COW':lambda:cloud(75,140,.8)+cloud(650,125,.8)+flower(120,745)+flower(745,755,.85),
 'PIG':lambda:cloud(60,115,.8)+cloud(665,115,.8)+flower(115,755,.9)+flower(755,775,.7),
 'SHEEP':lambda:cloud(80,190)+sun(695,175)+flower(105,765,.85)+flower(750,760,.9),
 'CHICK':lambda:sun(140,185)+cloud(620,190,.95)+flower(100,775,.9)+flower(750,775,.9),
 'DUCK':lambda:sun(170,185)}
art=[('COW',cow),('PIG',pig),('SHEEP',sheep),('CHICK',chick),('DUCK',duck)]
font=base64.b64encode(open('fredoka-700.woff2','rb').read()).decode()
def css(w,h): return f'''<meta charset="utf-8"><style>@font-face{{font-family:F;src:url(data:font/woff2;base64,{font})}}@page{{size:{w}in {h}in;margin:0}}*{{margin:0}}svg{{display:block;width:{w}in;height:{h}in;break-after:page}}svg:last-child{{break-after:auto}}text{{font-family:F;font-weight:700;text-anchor:middle}}</style>'''
G='<g stroke="#111" stroke-width="9" stroke-linecap="round" stroke-linejoin="round">'
def svg(s): return f'<svg viewBox="0 0 850 1100">{s}</svg>'
out=css(8.5,11)
for i,(n,d) in enumerate(art):
    out+=svg(G+extra[n]()+d()+f'<text x="425" y="1030" font-size="120" letter-spacing="14" fill="#fff" stroke-width="7">{n}</text></g>')
    if i<len(art)-1: out+=svg('')   # blank back, so pens don't bleed onto the next picture
open('interior.html','w').write(out)
COLOR=True
def put(d,x,y,s): return f'<g transform="translate({x} {y}) scale({s})">{d()}</g>'
def nog(d):
    def r():
        global ground; g=ground; ground=lambda *a:''
        try: return d()
        finally: ground=g
    return r
c='<rect width="850" height="1100" fill="#8fd6f7"/>'
c+=G+sun(775,72)+cloud(45,130,.8)+p('M-20 700Q220 560 450 660T870 620V1120H-20Z','#a5dc74')+p('M-20 880Q300 780 870 870V1120H-20Z','#7fc852')
c+=put(nog(sheep),10,395,.46)+put(nog(pig),445,400,.46)+put(nog(cow),165,425,.62)+put(nog(chick),25,735,.29)+put(nog(chick),580,735,.29)+'</g>'
t=lambda y,s,w,fill:f'<text x="425" y="{y}" font-size="{s}" fill="{fill}" stroke="#16324a" stroke-width="{w}" stroke-linejoin="round" paint-order="stroke">'
c+=t(175,82,20,'#fff')+'My First</text>'+t(290,118,26,'#ffd84d')+'Farm Animals</text>'+t(375,62,18,'#fff')+'Coloring Book</text>'
c+='<rect x="150" y="1000" width="550" height="62" rx="31" fill="#16324a"/><text x="425" y="1043" font-size="34" fill="#fff">Big, easy pictures • Ages 2–5</text>'
open('cover.html','w').write(css(8.5,11)+svg(c))
