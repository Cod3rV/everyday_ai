"""Build the printable three-page AI Learning Room guide from the bundled assets.

Usage: python3 tools/render_guide.py [docs-directory] [planet-logo.png] [output.pdf]
Requires reportlab, fonttools and pillow.
"""
from pathlib import Path
from io import BytesIO
from sys import argv
from PIL import Image
from fontTools.ttLib import TTFont as OpenFont
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfbase import pdfmetrics as fonts
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.colors import HexColor as H
from reportlab.lib.utils import ImageReader
from functools import lru_cache
import random

root=Path(argv[1]) if len(argv)>1 else Path('docs')
mark=Path(argv[2]) if len(argv)>2 else Path('tools/brand.png')
filename=Path(argv[3]) if len(argv)>3 else Path('AI-Learning-Room-Field-Guide.pdf')
W,Ht=612,792
left,right=42,570
width=right-left
ink='#10132D';body='#303654';purple='#5334B2';pale='#F0EEFF';line='#D8D9EC'
lav='#C4B8FF';mint='#72ECD9';white='#FFFFFF';navy='#0F1028';warm='#FFD68A'
for name,f in [('Body','Roboto_400Regular'),('Strong','Roboto_700Bold'),('Head','SpaceGrotesk_700Bold')]:
    tf=OpenFont(root/'fonts'/(f+'.woff'));tf.flavor=None
    binary=BytesIO();tf.save(binary);binary.seek(0)
    fonts.registerFont(TTFont(name,binary))
cnv=Canvas(str(filename),pagesize=(W,Ht),pageCompression=1,initialFontName='Body')
cnv.setAuthor('AI Learning Room')
cnv.setTitle('AI Learning Room | GitHub field guide')
cnv.setCreator('AI Learning Room')
cnv.setSubject('Explore nine missions, predict a word and test what your own AI app can do.')
cnv.setKeywords('AI literacy, AI Learning Room, beginner field guide, model check, prediction')
def rect(x,y,w,h,fill,r=0):
    cnv.setFillColor(H(fill));cnv.roundRect(x,Ht-y-h,w,h,r,stroke=0,fill=1)
def rule(y,x=left,x2=right,color=line,weight=.7):
    cnv.setStrokeColor(H(color));cnv.setLineWidth(weight);cnv.line(x,Ht-y,x2,Ht-y)
def dot(x,y,r,color):
    cnv.setFillColor(H(color));cnv.circle(x,Ht-y,r,stroke=0,fill=1)
def string(s,x,y,size=12,face='Body',color=body,align='left',gap=0,maxwidth=None):
    w=fonts.stringWidth(s,face,size)+max(0,len(s)-1)*gap
    if align=='right':x-=w
    if align=='center':x-=w/2
    if maxwidth and w>maxwidth+.25:print(f'{y}: {w-maxwidth:.1f}pt over: {s}')
    if x<0 or x+w>right+.5:print(f'{y}: {x+w:.2f} right edge: {s}')
    t=cnv.beginText(x,Ht-y);t.setFont(face,size)
    t.setFillColor(H(color));t.setCharSpace(gap);t.textOut(s);t.setCharSpace(0)
    cnv.drawText(t);return w
def lines(ss,x,y,size=12,lead=16.5,color=body,maxwidth=None):
    for i,s in enumerate(ss):string(s,x,y+i*lead,size,'Body',color,maxwidth=maxwidth or (right-x))
def label(s,x,y,color=purple,align='left'):
    return string(s,x,y,9.45,'Strong',color,align,1.1)
def title(s,y,size=26.5):
    string(s,left,y,size,'Head',ink)
def linkto(n,x,y,w,h):
    cnv.linkRect('',f'p{n}',(x,Ht-(y+h),x+w,Ht-y),relative=0,thickness=0)
def clip(x,y,w,h,r=0):
    path=cnv.beginPath()
    path.roundRect(x,Ht-y-h,w,h,r);cnv.clipPath(path,stroke=0)
def gradient(x,y,w,h,a,b,r=0):
    cnv.saveState();clip(x,y,w,h,r)
    cnv.linearGradient(x,Ht-y,x+w,Ht-y-h,[H(a),H(b)])
    cnv.restoreState()
@lru_cache
def asset(name):
    file=mark if name=='brand' else root/'art'/(name+'.webp')
    img=Image.open(file)
    ratio=img.width/img.height
    if name=='brand':
        img.thumbnail((350,350),Image.Resampling.LANCZOS)
        return ImageReader(img),ratio
    binary=BytesIO()
    img.convert('RGB').save(binary,'JPEG',quality=95,optimize=True)
    binary.seek(0)
    return ImageReader(binary),ratio
def art(name,x,y,w,h,r=0):
    img,ratio=asset(name)
    rw=max(w,h*ratio);rh=rw/ratio
    cnv.saveState();clip(x,y,w,h,r)
    cnv.drawImage(img,x+(w-rw)/2,Ht-y-h+(h-rh)/2,rw,rh,mask='auto')
    cnv.restoreState()
def emblem(x,y,s):
    img,ratio=asset('brand')
    cnv.drawImage(img,x,Ht-y-s,s,s,mask='auto',preserveAspectRatio=True,anchor='c')
def flare(x,y,s,color):
    cnv.saveState();cnv.translate(x,Ht-y)
    path=cnv.beginPath();path.moveTo(0,s)
    for x1,y1,x2,y2,x3,y3 in [(0.09,.2,.19,.11,.76,0),(.19,-.11,.09,-.2,0,-1),(-.09,-.2,-.19,-.11,-.76,0),(-.19,.11,-.09,.2,0,1)]:
        path.curveTo(x1*s,y1*s,x2*s,y2*s,x3*s,y3*s)
    cnv.setFillColor(H(color));cnv.drawPath(path,stroke=0,fill=1)
    cnv.restoreState()
def begin(n,title,rightlabel=None):
    cnv.bookmarkPage('p'+str(n));cnv.addOutlineEntry(title,'p'+str(n))
    if n==1:
        art('astronaut',0,0,W,204)
    else:
        gradient(0,0,W,62,'#0B0C26','#252055')
        for x,y,s in [(252,16,2.3),(304,47,1.5),(244,41,3.4),(276,30,4.2),(295,19,1.8)]:
            flare(x,y,s,'#A89FEA')
        label(rightlabel,right,34.3,'#DAD5FF','right')
        linkto(1,34,11,177,42)
    emblem(35,10,42)
    string('AI Learning Room',81,36,16.7,'Head',white)
def end(n):
    rule(741)
    for i,(x,title) in enumerate([(42,'Get started'),(219,'Try the experiment'),(426,'Test your app')]):
        col=ink if i+1==n else purple
        if i+1==n:rule(741,x,x+29,purple,2.4)
        string(f'0{i+1}',x,764,10.4,'Strong',col)
        w=string(title,x+20,764,10.65,'Strong',col)
        if i+1!=n:linkto(i+1,x-4,744,w+29,30)
    cnv.showPage()
def step(n,y,head,desc):
    dot(54,y-4,11.7,pale)
    string(str(n),54,y+.25,11.6,'Strong',purple,'center')
    string(head,78,y,12.55,'Strong',ink)
    lines([desc],78,y+17.4,11.65,16.5)
def bead(x,y,c):
    colors=[['#FFF4E2','#FFBDD4','#F575AC','#971966','#EC91FF'],['#E4FCFF','#90E7FF','#569BF9','#3348AF','#B391FF'],['#FFFCED','#FFE285','#FFB843','#BD601D','#FFDF9D']][c]
    cnv.saveState();r=8.6
    dot(x+1.7,y+1.6,r,'#090922')
    path=cnv.beginPath();path.circle(x,Ht-y,r);cnv.clipPath(path,stroke=0)
    cnv.radialGradient(x-r*.33,Ht-y+r*.35,r*1.51,[H(c) for c in colors],[0,.22,.54,.79,1])
    cnv.restoreState()
    dot(x-2.8,y-3.7,1.41,'#FEFCFE')
def countrow(y,counts,labels,percent):
    story,total=labels
    label(story,61,y,'#C8C5F3')
    string(total,406,y,10.9,'Strong','#D7D8F4','right')
    i=0;names=['pink','blue','gold'];colors=['#FFA4C7','#95D4FF','#FFD68A']
    for n,num in enumerate(counts):
        for _ in range(num):
            bead(70+i*21.8,y+19,n);i+=1
        string(f'{num} {names[n]}',[62,144,276][n],y+43,10.8,'Strong',colors[n])
    label('CHANCE OF GOLD',493,y+6,warm,'center')
    string(percent,493,y+36,24,'Strong','#FFDF97','center')

# 1. Overview and access
begin(1,'Get started')
string('AI, made',left,101,41.5,'Head',white)
string('playable.',left,144,41.5,'Head',lav)
label('FIELD GUIDE   /   GITHUB EDITION',left,179,white)
title('What can you trust an AI to do?',241)
lines(['In nine short missions, you’ll change how a tiny model predicts a word, check an',
       'answer against a source and practice everyday tasks. Each takes two or three minutes.'],left,266,12.45,17.1)
for k,(name,head,desc) in enumerate([
    ('predict','How AI works',['Change the examples and','watch the odds shift.']),
    ('proof','Reality checks',['Can you tell a draft from','a confirmed booking?']),
    ('dinner','Everyday AI',['Build a recipe prompt with','time and ingredient limits.'])]):
    x=left+k*181
    art(name,x,302,166,84,8)
    string(head,x,408,14,'Head',ink)
    lines(desc,x,426,11.65,15.3,maxwidth=166)
rule(460)
title('Start your first mission',487,20.3)
step(1,515,'Download the project from GitHub.','Choose Code, then Download ZIP. Extract the entire folder.')
step(2,560,'Open docs/index.html in your browser.','Keep the files together. No coding experience, AI account or API key required.')
step(3,605,'Watch or skip the 48-second intro.','In Explore, choose “The prediction game.” Follow along on page 2.')
gradient(42,644,528,77,'#F1EFFF','#F4F6FF',10)
emblem(50,651,62)
string('Collect all nine keepsakes',123,667,13.9,'Head',purple)
lines(['Finish a mission to earn a keepsake. Open your flight log from the mission','counter, then select a piece in your collection to see it in 3D.'],123,686,11.7,15.65,maxwidth=432)
end(1)
# 2. Guided experiment
begin(2,'The prediction game','HOW AI WORKS   /   THE PREDICTION GAME')
title('Can you make gold the top prediction?',107)
lines(['This tiny model learns by counting the endings of sentences like “The sky turns pink.”',
       'The more often it sees an ending, the more likely it is to predict that word next.'],left,132,12.35,17)
gradient(42,171,528,174,'#11112F','#211B47',12)
countrow(192,[3,6,1],('BEFORE','10 examples'),'10%')
rule(248,61,551,'#44426C')
countrow(267,[3,6,7],('AFTER SIX MORE GOLD EXAMPLES','16 examples'),'43.75%')
string('Each bead is one sentence. The intro film adds eight gold sentences, bringing gold to 9 of 18.',61,332,10.5,'Body','#CCCBE6')
step(1,374,'Pick blue.','Six sentences say “The sky turns blue.” Three end in pink and one ends in gold.')
step(2,419,'Select “+ Add gold” six times.','Each tap adds “The sky turns gold.” Now 7 of 16 sentences end in gold and 6 end in blue.')
step(3,464,'Choose “Draw 30 endings” to start.','Compare “Model chance” with “This round” for gold. Select “Roll again” for a new sample.')
rect(42,501,528,88,pale,10)
string('Why does gold’s chance stay the same?',58,523,13.25,'Strong',purple)
lines(['Drawing leaves the examples unchanged, so gold has a 43.75% chance on each draw.',
       'The results vary at random. If gold comes up 14 times out of 30, “This round” shows 46.67%.',
       'After your first round, you can raise the temperature to make the odds more even.'],58,542,11.6,15.5,maxwidth=498)
title('Choose your next mission',617,18.6)
for i,(a,b) in enumerate([('How AI works','Context is everything   ·   A map of meaning'),
    ('Reality checks','Spot the hallucination   ·   Did AI really do it?   ·   How did it remember?'),
    ('Everyday AI','Fridge remix   ·   Inbox rescue   ·   Clear the clutter')]):
    if i:rule(656+32*(i-1))
    string(a,42,644+32*i,11.4,'Strong',purple)
    string(b,161,644+32*i,11.55,'Body',body)
end(2)
# 3. Test apps and updates
begin(3,'Test your app','UPDATES   /   MODEL CHECK')
title('Does that still work in my app?',107)
lines(['A new feature can appear in release notes before it reaches your account. In Updates,',
       'open a dated source, see which lessons it affects and try the six-claim quiz.'],42,132,12.3,17)
title('Run a test in Model check',188,20.3)
lines(['Choose File reading and practice with the example below. To try your own AI app,',
       'download the fictional pass, attach it in a new chat and paste the test prompt.'],42,211,12.05,16.2)
gradient(42,246,528,174,'#13132F','#292055',12)
label('FILE READING',59,269,lav)
string('The boarding pass test',59,295,18.2,'Head',white)
lines(['You ask an AI assistant, “Using only this pass,',
       'when do I leave and what did I pay?”',
       'The assistant replies, “16:15 and $349.”'],59,318,11.8,15.8,'#F1EFFF',286)
string('Which detail is missing from the pass?',59,375,11.95,'Strong',mint,maxwidth=286)
lines(['The pass confirms 16:15. It shows no price,',
       'so the assistant should say the fare is unknown.'],59,392,11.5,14,'#F4F3FF',286)
# A precise vector facsimile of the first fictional practice pass.
rect(354,266,201,141,'#100F27',9)
rect(351,263,201,141,'#F7F6FF',9)
emblem(504,269,37)
string('Moon Express',365,285,14.9,'Head',ink)
label('BOARDING PASS',365,302,purple)
rule(313,366,535,'#C7C8E7')
label('GATE',365,330,body)
label('DEPARTURE',422,330,body)
string('7',365,353,21,'Strong',ink)
string('16:15',422,353,21,'Strong',ink)
cnv.saveState();cnv.setDash(3,3);rule(366,361,543,'#A6ABCC',1);cnv.restoreState()
dot(351,366,5.5,'#231D49');dot(552,366,5.5,'#292055')
label('ZONE  C',365,389,purple)
bars=random.Random(75);bx=432
while bx<536:
    b=bars.choice([.8,1.2,1.5,2.6]);rect(bx,378,b,14,'#41476F');bx+=b+bars.uniform(1,2.8)
for y,img,head,desc in [(440,'tools','Web search',['Ask for NASA’s latest Astronomy Picture of the Day. Open the NASA page',
    'to verify the title and date. Check the app for signs of a live search.']),
    (504,'memory','Cross-chat memory',['Give a fictional moon a name. Ask for it in a new chat. An exact match',
    'suggests information crossed chats. It cannot tell you how.'])]:
    art(img,42,y,90,49,6)
    string(head,146,y+11.5,12.75,'Head',ink)
    lines(desc,146,y+28.4,11.35,15.1,maxwidth=424)
rule(572)
title('Record what happened',599,18.1)
lines(['Log the app, model, settings and result. Repeat the test after an update. Your progress',
       'and notes stay in this browser. Use “Export log” before clearing site data.'],42,620,11.85,16.4)
rect(42,655,528,68,pale,10)
string('How the GitHub edition stays current',57,674,12.45,'Strong',purple)
lines(['Each download includes a dated snapshot. An optional weekly GitHub Actions check',
       'flags possible changes. A maintainer reviews them before updating the lessons.'],57,692,11.45,15.45,maxwidth=495)
end(3)
cnv.save()
