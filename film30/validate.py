from film import *
ff=get_ffmpeg_exe()
probe=subprocess.run([ff,'-hide_banner','-i',str(OUT),'-filter_complex','[0:v]scale=320:180:flags=area,format=rgb24[v];[0:a]volumedetect[a]','-map','[v]','-pix_fmt','rgb24','-vcodec','rawvideo','-f','rawvideo','-','-map','[a]','-f','null','-'],stdout=subprocess.PIPE,stderr=subprocess.PIPE,check=True)
print(probe.stderr.decode('utf8',errors='replace')[-2500:])
a=np.frombuffer(probe.stdout,dtype='u1').reshape(-1,180,320,3)
assert len(a)==900
luma=np.mean(a,axis=(1,2,3))
dif=np.mean(np.abs(np.diff(a.astype('i2'),axis=0)),axis=(1,2,3))
print('frames',len(a),'dark',np.where(luma<4)[0],'duplicates',np.where(dif==0)[0])
print('largest frame delta by second',[(round((i+1)/30,3),round(float(dif[i]),2)) for i in dif.argsort()[-14:]])
print('frame delta by cut',[(i,round(float(dif[i-1]),2)) for i in [96,189,405,582,807]])
print('one second mean luminance',np.round(luma.reshape(30,-1).mean(axis=1),2))
frames=[21,128,212,281,322,366,404,430,483,526,566,614,639,682,721,766,814,844,873,889]
sheet=Image.new('RGB',(4*400,5*225))
for j,i in enumerate(frames):
    im=Image.fromarray(a[i]).resize((400,225),Image.Resampling.LANCZOS)
    sheet.paste(im,((j%4)*400,(j//4)*225))
sheet.save('check/review.jpg',quality=94)
