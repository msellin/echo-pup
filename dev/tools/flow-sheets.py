from PIL import Image,ImageDraw
import os
import sys
d=sys.argv[1].rstrip('/')+'/'  # folder that holds shots/ from flow-shots.cjs; the sheets are written next to it
K=[('1-start-first','start, first visit'),('2-start-daily','start, Daily chosen'),('3-submit-noname','100+ points, no name yet'),('4-submit-empty-error','pressed Submit, no name'),('5-submit-newbest','100+ points, name known'),('5b-submit-typing','typing a name, keyboard open'),('6-result-sending','just submitted'),
('7-result-sent','submitted'),('8-result-notbest','submitted, below own best'),('9-result-declined','chose not to submit'),('A-result-offline','submitted, offline'),('B-start-returning','start again, other mode'),('C-result-short','short run, under 100'),('D-result-endless','Endless run submitted')]
def sheet(keys,size,h,cols,out):
    ims=[]
    for k,t in keys:
        i=Image.open(f'{d}shots/{k}-{size}.png').convert('RGB'); ims.append((i.resize((int(i.width*h/i.height),h)),t))
    w=ims[0][0].width+14; R=-(-len(ims)//cols); s=Image.new('RGB',(cols*w,R*(h+30)),(60,60,60)); g=ImageDraw.Draw(s)
    for n,(i,t) in enumerate(ims):
        x,y=n%cols*w,n//cols*(h+30); g.text((x+6,y+8),t,fill=(255,255,255),font_size=15); s.paste(i,(x,y+28))
    s.save(d+out)
D={k[:2].strip('-'):(k,t) for k,t in K}
def pick(*n): return [D[x] for x in n]
sheet(K[:7],'390x844',760,4,'r1-phone-a.png'); sheet(K[7:],'390x844',760,4,'r1-phone-b.png')
sheet(pick('1','5','5b','7','8','C'),'320x568',568,6,'r2-small-phone.png')
sheet(pick('1','3','5','5b','7','8','A','C'),'844x390',390,2,'r3-landscape.png')
sheet(pick('1','5'),'1440x900',800,1,'r4-desktop-a.png'); sheet(pick('8','D'),'1440x900',800,1,'r4-desktop-b.png')
sheet(pick('1','5','7','8','C'),'390x844-et',700,5,'r5-estonian.png')
