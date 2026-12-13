"""Render the AI Learning Room motion graphics.

Python 3.10+, Pillow, numpy, fonttools and ffmpeg with libx264.
Run from the project root: python3 tools/render_intro.py --output renders
For a lossless audio stream copy, use --audio docs/media/AI-Learning-Room-Intro.mp4
The default emblem is tools/brand.png. Supply --logo to override it.
Run --preview first to see representative frames.
"""
import argparse, random, io, subprocess
from pathlib import Path
from math import sin, cos, pi, exp
from functools import lru_cache as cache
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageOps, ImageColor
from fontTools.ttLib import TTFont

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--docs',type=Path,default=Path('docs'))
parser.add_argument('--output',type=Path,default=Path('renders'))
parser.add_argument('--audio',type=Path)
parser.add_argument('--logo',type=Path)
parser.add_argument('--preview',action='store_true')
parser.add_argument('--threads',type=int,default=4)
args=parser.parse_args()
DOCS=args.docs
OUT=args.output
OUT.mkdir(exist_ok=True,parents=True)
NAME='AI Learning Room'
BASE=NAME.replace(' ','-')
MUSIC=args.audio or (DOCS/'media'/f'{BASE}-Blue-Hour.mp3')
BRAND=Image.open(args.logo or Path(__file__).with_name('brand.png')).convert('RGBA')
W,H=1920,1080
FPS=24
WHITE='#F8F7FF'; LILAC='#C6ACFF'; MINT='#79F4DF'; SUB='#D0D2EA'
GOLD='#FFCD80'; PINK='#FFA5CA'; BLUE='#83C4FF'; INK='#191831'
FONTS={}
for key,name in [('s','SpaceGrotesk_700Bold'),('b','Roboto_700Bold'),('r','Roboto_400Regular')]:
    base=TTFont(DOCS/'fonts'/(name+'.woff'))
    base.flavor=None
    buf=io.BytesIO()
    base.save(buf)
    FONTS[key]=buf.getvalue()

def clamp(x):
    return min(1,max(0,x))
def ease(x):
    c=clamp(x)
    return c*c*(3-2*c)
def show(t,start=0,d=.38):
    return ease((t-start)/d)
def blend(target,s,x,y,a=1):
    if a<=0:return
    mask=s.getchannel('A')
    if a<1: mask=mask.point(lambda px:px*a)
    target.paste(s,(round(x),round(y)),mask)
def stamp(target,s,x,y,a=1):
    blend(target,s,x-s.width*.5,y-s.height*.5,a)
def color(c):
    return ImageColor.getrgb(c) if isinstance(c,str) else c
@cache(None)
def font(k,size):
    return ImageFont.truetype(io.BytesIO(FONTS[k]),size)
@cache(200)
def glyph(text,size,c,face):
    f=font(face,size)
    x,y,r,b=f.getbbox(text,anchor='ls')
    g=Image.new('RGBA',(r-x+6,b-y+6))
    ImageDraw.Draw(g).text((3-x,3-y),text,font=f,anchor='ls',fill=c)
    return g,x-3,y-3
def text(img,label,x,y,size,c=WHITE,face='s',a=1,anchor='l',lift=0):
    if a<=0:return
    g,left,top=glyph(label,size,c,face)
    x+=left-(g.width*{'l':0,'m':.5,'r':1}[anchor])
    blend(img,g,x,y+top+lift*(1-a),a)
def rise(img,label,x,y,size,t,start,c=WHITE,face='s',center=False,d=.4):
    text(img,label,x,y,size,c,face,show(t,start,d),'m' if center else 'l',25)
def gradient(w,h,c1,c2):
    a=np.linspace(color(c1),color(c2),h).astype('uint8')
    return Image.fromarray(np.repeat(a[:,None,:],w,axis=1))
def slab(w,h,r=35,base='#20223D',bottom='#101328',edge='#584E82',depth=9):
    img=Image.new('RGBA',(w,h+depth))
    d=ImageDraw.Draw(img)
    d.rounded_rectangle((0,0,w-1,h+depth-1),r,fill='#0D0C24',outline='#453D66',width=2)
    mask=Image.new('L',(w,h))
    ImageDraw.Draw(mask).rounded_rectangle((0,0,w-1,h-1),r,fill=255)
    img.paste(gradient(w,h,base,bottom),(0,0),mask)
    d.rounded_rectangle((1,1,w-2,h-2),r,outline=edge,width=2)
    d.line((r+8,1,w-r-8,1),fill='#8178AF',width=2)
    return img
@cache(25)
def photo(key,w,h,r,edge='#8680A8'):
    im=ImageOps.fit(Image.open(DOCS/'art'/(key+'.webp')).convert('RGB'),(w,h),Image.Resampling.LANCZOS)
    m=Image.new('L',(w,h))
    ImageDraw.Draw(m).rounded_rectangle((0,0,w-1,h-1),r,fill=255)
    im.putalpha(m)
    ImageDraw.Draw(im).rounded_rectangle((0,0,w-1,h-1),r,outline=edge,width=2)
    return im
@cache(200)
def halo(r,c):
    y,x=np.ogrid[-1:1:complex(r*2+1),-1:1:complex(r*2+1)]
    rho=x*x+y*y
    opacity=(.48*np.exp(-5*rho)+.30*np.exp(-28*rho)+.22*np.exp(-130*rho))
    s=Image.new('RGBA',(r*2+1,r*2+1),c)
    s.putalpha(Image.fromarray((255*opacity).astype('uint8')))
    return s
@cache(150)
def flare(r,c):
    d=3*r
    im=Image.new('RGBA',(2*d+1,2*d+1))
    stamp(im,halo(d,c),d,d,.78)
    p=[]
    for k in range(72):
        v=k*pi/36
        p.append((d+cos(v)**3*r,d+sin(v)**3*r))
    ImageDraw.Draw(im).polygon(p,fill=WHITE)
    return im
@cache(64)
def emblem(edge):
    return ImageOps.contain(BRAND,(edge,edge),Image.Resampling.LANCZOS)
def mark(img,x,y,size,a=1):
    stamp(img,halo(round(size*.68),'#9D6CFF'),x,y,.30*a)
    stamp(img,emblem(size),x,y,a)
def logo(img,x,y,t,intro=False):
    a=show(t,0,.25) if intro else 1
    sz=128 if intro else 101
    mark(img,x+sz*.45,y,sz,a)
    text(img,NAME,x+sz+5,y+(18 if intro else 15),56 if intro else 48,WHITE,'s',a)
rng=random.Random(211)
STARS=[(rng.uniform(-1.4,1.4),rng.uniform(-1.3,1.3),rng.uniform(.55,1.65),rng.uniform(0,2*pi),rng.random()) for _ in range(370)]
@cache(4)
def cosmos(tint):
    y,x=np.ogrid[0:1:complex(H),0:1:complex(W)]
    cloud=np.zeros((H,W,3),np.float32)+np.array([7,8,22],np.float32)
    for cx,cy,w,h,c in [(.09,.94,.24,.44,(17,9,37)),(.88,.32,.27,.48,tint),(.58,1,.25,.17,(3,4,11))]:
        glow=np.exp(-(((x-cx)/w)**2+((y-cy)/h)**2)).astype('float32')
        for i in range(3):cloud[:,:,i]+=glow*c[i]
    return Image.fromarray(cloud.astype('uint8'))
def sky(t,tint=(19,10,45)):
    im=cosmos(tint).copy()
    d=ImageDraw.Draw(im)
    for x,y,z,seed,s in STARS:
        z+=.019*sin(t*.44+seed)
        dx=(x+.03*cos(t*.29))/z;dy=(y+.03*sin(t*.36))/z
        if abs(dx)>1 or abs(dy)>1:continue
        px=round(960+960*dx);py=round(540+540*dy)
        intensity=(.65+.35*sin(t*(1.1+s)+seed))*(.28+.66*s)
        if 30<py<152 or (t<6 and px<968 and 340<py<765):
            intensity*=.15
        elif (6<=t<18 and px<921 and 237<py<808) or (18<=t<24 and 220<py<410):
            intensity*=.17
        elif (24<=t<39 and px<928) or (39<=t<45 and 245<py<493) or py>896:
            intensity*=.23
        if s>.90:stamp(im,flare(round(4/z),'#9A8FFF'),px,py,intensity*.78)
        else:
            k=int(167*intensity)
            d.point((px,py),fill=(k,k,min(255,k+37)))
            if s>.58:d.point((px+1,py),fill=(k,k,min(255,k+37)))
    return im

def chapter(t,label,global_time,tint):
    img=sky(global_time,tint)
    logo(img,95,105,t)
    text(img,label,1826,119,39,SUB,'s',show(t,0,.24),'r')
    ImageDraw.Draw(img).line((102,173,1818,173),fill='#343251',width=2)
    return img
@cache(1)
def hero():
    plate=Image.open(DOCS/'art'/'astronaut.webp').convert('RGB').resize((2550,850),Image.Resampling.LANCZOS)
    plate=plate.crop((494,0,494+W,850))
    y,x=np.ogrid[0:1:850j,0:1:1920j]
    a=np.clip(np.minimum(10*y,(1-y)*5.6),0,1)*np.clip(x*1.62,0,1)
    plate.putalpha(Image.fromarray((a*255).astype('uint8')))
    return plate

def opening(t):
    img=sky(t,(11,10,23))
    blend(img,hero(),0,85,show(t,-.22,.63))
    # A spark follows a curved, perspective-projected path to the astronaut's hand.
    u=ease((t-.15)/3.6)
    stamp(img,halo(161,'#59EAD8'),789,239,.31+.14*sin(t*3))
    stamp(img,flare(round(28+11*sin(t*2.1)),'#9BFFF1'),789,239,.74)
    # A subtle constellation approaches the star from above.
    for i in range(34):
        p=clamp(u-i*.007)
        if not p:continue
        x=195+595*p
        y=139+100*p-114*sin(pi*p)
        a=(1-i/35)**1.6*show(t,.22,.45)*(1-show(t,3.56))
        stamp(img,flare(9 if i==0 else 2,'#A8DFFF'),x,y,a*.86)
    logo(img,94,194,t,True)
    rise(img,'How does AI',108,476,112,t,.25)
    rise(img,'choose a word?',108,595,112,t,.70,LILAC)
    rise(img,'Let’s try a tiny model.',114,727,51,t,1.38,SUB,'r')
    return img

@cache(40)
def odds(extra):
    counts=[3,6,1+extra]
    plate=slab(844,618,46)
    text(plate,'Examples',64,85,35,SUB,'b')
    text(plate,'Chance',788,85,35,SUB,'b',anchor='r')
    draw=ImageDraw.Draw(plate)
    for i,(word,n,c) in enumerate(zip(['pink','blue','gold'],counts,[PINK,BLUE,GOLD])):
        y=181+151*i
        pc=n/sum(counts)*100
        text(plate,word,64,y,51,c,'b')
        text(plate,'× '+str(n),211,y,42,SUB,'r')
        text(plate,f'{pc:.1f}'.removesuffix('.0')+'%',788,y,51,c,'b',anchor='r')
        length=round(718*pc/100)
        draw.rounded_rectangle((65,y+32,782,y+58),13,fill='#090A1A',outline='#373B59',width=2)
        draw.rounded_rectangle((65,y+32,65+length,y+55),12,fill=c)
        draw.line((76,y+34,65+length-11,y+34),fill=tuple((245+k)//2 for k in color(c)),width=2)
    return plate
def predict(t):
    img=chapter(t,'The prediction game',t+6,(22,13,49))
    n=round(8*show(t,6.05,1.82))
    rise(img,'The sky turns',108,352,87,t,.04)
    ImageDraw.Draw(img).line((708,380,887,380),fill='#9187C7',width=4)
    if t<6:rise(img,'blue',706,352,87,t,2.30,BLUE)
    elif n>5:rise(img,'gold',706,352,87,t,7.17,GOLD)
    if t<5.4:
        rise(img,'10 examples',108,590,81,t,.21,LILAC)
        rise(img,'Six end in “blue.”',109,681,49,t,.88,SUB,'r')
        rise(img,'That gives it a 60% chance.',109,748,49,t,1.66,SUB,'r')
    else:
        rise(img,'Add 8 more',108,585,81,t,5.36,GOLD)
        rise(img,'gold endings.',108,676,81,t,5.36,GOLD)
        rise(img,'Now gold leads with 9 of 18.',109,783,48,t,7.92,SUB,'r')
    a=show(t,.12,.55)
    blend(img,odds(n),976,244+(1-a)*30,a)
    if 6<t<8.4:
        intensity=show(t,6,.35)*(1-show(t,7.78,.67))
        x=1040+716*(1+n)/(10+n)
        stamp(img,halo(55,GOLD),x,771,.62*intensity)
        stamp(img,flare(11,GOLD),x,771,intensity)
    rise(img,'This model counts how often each word follows the same phrase.',960,995,41,t,1.95,SUB,'r',True)
    return img

def missions(t):
    im=chapter(t,'Mission library',t+18,(25,14,50))
    rise(im,'Nine short missions.',960,302,83,t,.02,center=True)
    rise(im,'Explore how AI works, check a claim or plan dinner.',960,386,43,t,.29,SUB,'r',True)
    for i,(ids,label,col) in enumerate([
        (['context','map','predict'],'How AI works',LILAC),
        (['memory','tools','proof'],'Reality checks',MINT),
        (['email','plan','dinner'],'Everyday AI','#FFBE91')]):
        x=366+594*i
        a=show(t,.45+i*.21,.45)
        stamp(im,halo(215,col),x,756,.14*a)
        for j,key in enumerate(ids):
            p=show(t,.40+i*.21+j*.095,.52)
            w,h=385+j*43,215+j*23
            # Each layer rises separately out of its stack and drifts at its own depth.
            phase=t*1.5+i*1.35+j*.38
            dx=(j-1)*11*sin(phase)
            dy=(1-p)*85+(j+1)*3*cos(phase)
            blend(im,photo(key,w,h,33,'#9786B6'),x-w*.5+dx,492+j*43+dy,p*(.48+.26*j))
        rise(im,label,x,930,47,t,.9+i*.21,col,'s',True)
    return im

@cache(2)
def ticket(lit):
    im=slab(828,616,41,'#F6F3FF','#E2DFFE','#FFFFFF')
    draw=ImageDraw.Draw(im)
    text(im,'MOON EXPRESS',55,103,51,INK)
    text(im,'B O A R D I N G   P A S S',57,168,26,'#514F6C','b')
    mark(im,704,91,153)
    draw.line((56,210,770,210),fill='#C6C1E0',width=2)
    if lit:
        draw.rounded_rectangle((224,234,480,422),24,fill='#C2F4F0',outline='#0B998B',width=4)
    for name,val,x in [('Gate','7',56),('Departure','16:15',250),('Zone','C',620)]:
        text(im,name,x,293,37,'#4C4967','b')
        text(im,val,x,389,74,INK,'b')
    for i in range(35):
        draw.line((i*22+36,455,i*22+46,455),fill='#8886A2',width=2)
    for x in (0,828):draw.ellipse((x-19,436,x+19,474),fill=(0,0,0,0))
    rnd=random.Random(712)
    x=58
    while x<763:
        w=rnd.choice([2,3,3,4,6,11,8])
        draw.rectangle((x,504,x+w,562),fill=INK)
        x+=w+rnd.choice([4,5,6,7])
    return im
@cache(2)
def tick(valid):
    s=Image.new('RGBA',(48,48))
    draw=ImageDraw.Draw(s)
    c=MINT if valid else PINK
    draw.ellipse((0,0,47,47),fill='#302E47')
    draw.ellipse((4,4,43,43),fill=c)
    if valid:draw.line([(13,23),(21,31),(34,17)],fill=INK,width=4,joint='curve')
    else:
        draw.line((15,15,32,32),fill=INK,width=4)
        draw.line((15,32,32,15),fill=INK,width=4)
    return s

def boarding(t):
    img=chapter(t,'Spot a hallucination',24+t,(38,22,15))
    rise(img,'Ask AI to use only this pass.',110,295,47,t,.02,LILAC)
    rise(img,'“When do I leave?',107,410,78,t,.1)
    rise(img,'What did I pay?”',109,504,78,t,.2)
    a=show(t,.12,.55)
    paste_y=265+(1-a)*68
    blend(img,ticket(False),979,paste_y,a)
    blend(img,ticket(True),979,paste_y,show(t,3.48,.44))
    rise(img,'Fictional boarding pass',1393,960,38,t,.85,SUB,'r',True)
    rise(img,'EXAMPLE AI REPLY',111,635,35,t,1.9,SUB,'b')
    for i,(label,value,verdict,theme,stamp_at) in enumerate([
        ('Departure','16:15','On the pass',MINT,3.7),('Price','$349','Made up',PINK,5.10)]):
        y=733+i*108
        rise(img,label,109,y,46,t,2.06+i*.28,SUB,'r')
        rise(img,value,380,y,61,t,2.06+i*.28,WHITE,'b')
        p=show(t,stamp_at,.36)
        stamp(img,tick(i==0),629,y-20,p)
        text(img,verdict,669,y,42,theme,'b',p)
    rise(img,'Price unknown. No fare is listed.',110,961,47,t,5.76)
    return img

def point(u,x,y,r,tilt,foreshortening,focal=2750):
    # Rotate a 3D ring about its X and Z axes and project at the camera.
    px,py=r*cos(u),r*sin(u)*foreshortening
    z=r*sin(u)*(1-foreshortening**2)**.5
    sc=focal/(focal+z)
    return (x+(px*cos(tilt)-py*sin(tilt))*sc,y+(py*cos(tilt)+px*sin(tilt))*sc,sc)
def ring(im,center,r,tilt,q,t,t0,c,scale=1):
    x,y=center
    draw=ImageDraw.Draw(im,'RGBA')
    def project(u):
        return point(u,x,y,r,tilt,q,4350)
    pts=[project(.01*pi*i)[:2] for i in range(201)]
    draw.line(pts,fill=(*color(c),int(60*scale)),width=2)
    u=t0+t
    for i in range(60,0,-1):
        p=project(u-i*.012)
        p2=project(u-(i-1)*.012)
        a=(1-i/60)**1.4
        draw.line((p[0],p[1],p2[0],p2[1]),fill=(*color(c),int(196*a*scale)),width=max(1,round(4*a*p[2])))
    xx,yy,zz=project(u)
    stamp(im,flare(round(24*zz),c),xx,yy,scale)
    stamp(im,halo(round(86*zz),c),xx,yy,.39*scale)
satellite_base=cache(1)(slab)
def revisit(t):
    im=chapter(t,'Updates',33+t,(1,35,40))
    p=show(t,.07,.55)
    for i in range(3):
        ring(im,(1418,577),487+i*13,-.40-.037*i,.478+.012*i,t*.68+i,1.4,MINT,p*[.21,.79,.29][i])
    stamp(im,satellite_base(716,398,46),1434,547+(1-p)*50+7*cos(1.7*t),p)
    stamp(im,photo('tools',706,388,40,'#85EDD9'),1434,542+(1-p)*50+7*cos(1.7*t),p)
    rise(im,'AI apps change.',109,396,90,t,.1)
    rise(im,'What should',109,540,90,t,.57,MINT)
    rise(im,'you revisit?',109,640,90,t,.57,MINT)
    rise(im,'Open Updates to see which',112,791,48,t,1.24,SUB,'r')
    rise(im,'lessons deserve another look.',112,855,48,t,1.24,SUB,'r')
    return im

@cache(3)
def panel(key,label):
    tile=slab(479,266,40)
    blend(tile,photo(key,432,142,25,'#66608C'),24,23)
    text(tile,label,240,232,44,WHITE,'b',anchor='m')
    return tile
def compare(t):
    im=chapter(t,'Model check',39+t,(11,28,51))
    rise(im,'Try the same test',960,357,88,t,.02,center=True)
    rise(im,'after an update.',960,457,88,t,.32,LILAC,'s',True)
    for i,(key,label) in enumerate([('proof','Run a test'),('plan','Log the result'),('memory','Compare runs')]):
        x=384+i*576
        start=.64+i*.58
        a=show(t,start,.38)
        if i:
            p=show(t,start-.3,.45)
            dx=round(x-341+p*106)
            ImageDraw.Draw(im).line((x-341,702,dx,702),fill=LILAC,width=3)
            stamp(im,flare(17,LILAC),dx,702,show(t,start-.31,.15))
        stamp(im,panel(key,label),x,704+(1-a)*58,a)
    rise(im,'Use your own AI app. Record what you see in Model check.',960,967,42,t,2.3,SUB,'r',True)
    return im

@cache(1)
def finish():
    img=cosmos((16,12,32)).copy()
    stamp(img,halo(690,'#7451DB'),960,377,.57)
    return img
def closing(t):
    img=finish().copy()
    # Converging dust after the final exercise. Use three positions in depth
    # with perspective projection, rather than scaling an illustrated backdrop.
    d=ImageDraw.Draw(img)
    for x,y,z,phase,weight in STARS:
        z+=.17*exp(-t*2.6)-.018*t
        px=round(960+1000*x/z);py=round(520+580*y/z)
        if not (0<px<W and 0<py<H):continue
        a=(.5+.5*sin(t*(1.1+weight)+phase))*(.3+.6*weight)
        if 390<px<1530 and 455<py<798:a*=.14
        if weight>.79:stamp(img,flare(round(4/z),'#B4AEFF'),px,py,a*.9)
        else:
            k=int(164*a)
            d.point((px,py),fill=(k,k,min(255,k+54)))
    ring(img,(960,591),868,-.217,.416,t*.88,.5,LILAC,.72)
    ring(img,(960,585),897,-.267,.43,t*.88,3.60,'#FEC884',.54)
    a=show(t,0,.29)
    y=336+10*cos(t*2)-22*(1-a)
    stamp(img,halo(276,'#A78BFF'),960,y,.33*a)
    mark(img,960,y,384,a)
    glow=.8*exp(-((t-.90)/.22)**2)
    stamp(img,flare(37,'#FFE9B3'),946,y-16,glow)
    rise(img,NAME,960,627,121,t,.05,WHITE,'s',True)
    rise(img,'AI, made playable.',960,749,63,t,.26,LILAC,'s',True)
    return img

def frame(n):
    t=n/FPS
    for end,start,scene in [(6,0,opening),(18,6,predict),(24,18,missions),(33,24,boarding),(39,33,revisit),(45,39,compare),(48,45,closing)]:
        if t<end:
            return scene(t-start)
    raise ValueError(n)

if __name__=='__main__':
    opening(2.62).save(OUT/f'{BASE}-Poster.jpg',quality=89,subsampling=2,optimize=True)
    if args.preview:
        for t in [2.5,10,16,21,31.4,36,43,46.5]:
            frame(int(t*FPS)).resize((960,540),Image.Resampling.LANCZOS).save(OUT/f'check-{t}.png')
    else:
        dst=OUT/f'{BASE}-Intro.mp4'
        if MUSIC.resolve()==dst.resolve():
            raise SystemExit('Write to a separate directory so the source stays intact.')
        enc=subprocess.Popen(['ffmpeg','-nostdin','-loglevel','error','-y',
            '-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','pipe:0',
            '-i',str(MUSIC),'-map','0:v:0','-map','1:a:0','-map_metadata','-1',
            '-c:v','libx264','-preset','veryfast','-crf','17','-threads',str(args.threads),'-pix_fmt','yuv420p',
            '-c:a','copy' if MUSIC.suffix in ['.mp4','.m4a','.aac'] else 'aac','-t','48',
            '-metadata',f'title={NAME} · AI, made playable.',
            '-metadata',f'comment=An introduction to {NAME}. Original soundtrack, Blue Hour.',
            '-movflags','+faststart',str(dst)],stdin=subprocess.PIPE)
        try:
            for n in range(48*FPS):
                if n%120==0:print('Rendering second',n//FPS,flush=True)
                enc.stdin.write(frame(n).tobytes())
        finally:
            enc.stdin.close()
            if enc.wait():raise SystemExit('Video encoder failed.')
        print(dst,'ready',dst.stat().st_size)
