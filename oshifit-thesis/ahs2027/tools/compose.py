# Compose the 1920x1080 captioned demo video from the screencast frames (video/frames.txt, marks.json, start.json)
import json,subprocess,os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'video'))
m=json.load(open('marks.json'));st=json.load(open('start.json'))
off=st['firstFrame']-st['wallStart']
T0=m[0][0]-off;end=m[-1][0]-off
FB='/root/.fonts/BIZUDPGothic-Bold.ttf';FR='/root/.fonts/BIZUDPGothic-Regular.ttf'
def esc(t): return t.replace(':','\\:').replace("'","\u2019").replace(',','\\,')
dt=[f"drawtext=fontfile={FB}:text='OshiFit':x=900:y=180:fontsize=84:fontcolor=0x1a1d29",
    f"drawtext=fontfile={FR}:text='{esc('Two avatar futures of your fan activities')}':x=900:y=290:fontsize=40:fontcolor=0x4a5060",
    f"drawtext=fontfile={FR}:text='{esc('English demo, no data stored')}':x=900:y=350:fontsize=34:fontcolor=0x7a8090"]
for k in range(len(m)-1):
    a=m[k][0]-off-T0;b=m[k+1][0]-off-T0;t=m[k][1]
    num,rest=(t.split('  ',1) if t[0].isdigit() else ('',t))
    en=f":enable='between(t,{a:.2f},{b:.2f})'"
    if num: dt.append(f"drawtext=fontfile={FB}:text='{num}':x=900:y=520:fontsize=120:fontcolor=0x0057c2"+en)
    l1=[];l2=[]
    for w in rest.split(' '): (l1 if not l2 and len(' '.join(l1+[w]))<=26 else l2).append(w)
    dt.append(f"drawtext=fontfile={FB}:text='{esc(' '.join(l1))}':x=900:y=680:fontsize=58:fontcolor=0x1a1d29"+en)
    if l2: dt.append(f"drawtext=fontfile={FB}:text='{esc(' '.join(l2))}':x=900:y=760:fontsize=58:fontcolor=0x1a1d29"+en)
vf=f"[0:v]fps=30,trim=start={T0:.2f}:end={end:.2f},setpts=PTS-STARTPTS,scale=-2:1000[ph];color=c=0xf4f5fa:s=1920x1080:r=30[bg];[bg][ph]overlay=x=300:y=40:shortest=1,"+",".join(dt)+"[v]"
subprocess.run(['ffmpeg','-y','-loglevel','error','-f','concat','-safe','0','-i','frames.txt','-filter_complex',vf,'-map','[v]','-c:v','libx264','-pix_fmt','yuv420p','-crf','22','-movflags','+faststart','OshiFit_AHs2027_demo.mp4'],check=True)
