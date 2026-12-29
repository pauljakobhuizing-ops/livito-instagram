import json,glob,os
from PIL import Image,ImageDraw,ImageFont
W=os.path.dirname(os.path.abspath(__file__));P=json.load(open(W+'/plan-jahresstart.json'))
g=glob.glob('/usr/share/fonts/**/DejaVuSans.ttf',recursive=True);f=ImageFont.truetype(g[0],24) if g else ImageFont.load_default(24)
def blatt(L,n,out):
  r=-(-len(L)//n);s=Image.new('RGB',(n*440+20,r*690+20),'#fff');d=ImageDraw.Draw(s)
  for i,p in enumerate(L):
    x,y=(i%n)*440+20,(i//n)*690+20;d.text((x,y),f"{p['datum'][8:]}.01. {p['zeit']} Uhr",fill='#201E1A',font=f)
    s.paste(Image.open(W+'/../../'+p['bild']).convert('RGB').resize((420,630),Image.LANCZOS),(x,y+36));d.rectangle((x,y+36,x+420,y+666),outline='#ccc')
  s.save('/mnt/project-files/pinterest/'+out)
blatt(P,6,'Jahresstart-Pins-Uebersicht.png');blatt([p for p in P if p['id'][0]=='s'],4,'Jahresstart-Neue-Challenge-Pins.png')
