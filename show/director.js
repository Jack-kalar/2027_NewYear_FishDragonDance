'use strict';
(async()=>{
  const {canvas,clamp,state:v,lights,drones}=Show;
  const $=s=>document.querySelector(s);
  const buttons=[...document.querySelectorAll('#chapters button')];
  const seek=$('#seek'),dialog=$('#editor'),inputs=Array.from(dialog.querySelectorAll('input'));
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let wishes=['岁岁平安','万事胜意','新年快乐'];
  try{
    let saved=JSON.parse(localStorage.getItem('night2027.wishes'));
    if(Array.isArray(saved)&&saved.length===3&&saved.every(s=>typeof s==='string'&&s.trim()&&s.length<=6))wishes=saved;
  }catch{}
  await Show.ready;
  drones.set(wishes);
  Show.resize();
  let playing=false,scrubbing=false,manualSound=false,enabled=false,clock=0,dirty=true,
    start=0,last=0,lastInput=0,tx=0,ty=0,burstEnd=-1,press=null,stage=-1,resumeAfterDialog=false;
  const label=(what,name,title=name)=>{
    $(what).setAttribute('aria-label',name);$(what).title=title;
  };
  // Short plucked notes and impact sounds, scheduled from the same clock as the lights.
  let audio,master,noise;
  function sound(on){
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return;
    if(on&&!audio){
      audio=new Audio();
      master=audio.createGain();master.gain.value=.54;master.connect(audio.destination);
      noise=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate);
      const sample=noise.getChannelData(0);
      for(let i=0;i<sample.length;i++)sample[i]=Math.random()*2-1;
    }
    enabled=on;
    if(audio)on?audio.resume():audio.suspend();
    $('#sound').setAttribute('aria-pressed',String(on));
    label('#sound',on?'关闭声音':'开启声音',on?'关闭声音 (M)':'开启声音 (M)');
  }
  function note(hz,amp,length,fall=0){
    if(!enabled)return;
    const now=audio.currentTime,o=audio.createOscillator(),a=audio.createGain();
    o.type=fall?'sine':'triangle';o.frequency.setValueAtTime(hz,now);
    if(fall)o.frequency.exponentialRampToValueAtTime(fall,now+length*.56);
    a.gain.setValueAtTime(.0001,now);a.gain.linearRampToValueAtTime(amp,now+.009);
    a.gain.exponentialRampToValueAtTime(.0001,now+length);
    o.connect(a);a.connect(master);o.start();o.stop(now+length+.025);
  }
  function impact(iron){
    if(!enabled)return;
    note(iron?164:88,.45,.83,32);
    const now=audio.currentTime,n=audio.createBufferSource(),f=audio.createBiquadFilter(),a=audio.createGain();
    n.buffer=noise;f.type=iron?'bandpass':'lowpass';f.frequency.setValueAtTime(iron?3700:1550,now);
    f.frequency.exponentialRampToValueAtTime(iron?630:184,now+1.15);
    a.gain.setValueAtTime(.29,now);a.gain.exponentialRampToValueAtTime(.0001,now+1.5);
    n.connect(f);f.connect(a);a.connect(master);n.start();n.stop(now+1.56);
  }
  const scale=[293.66,329.63,369.99,440,493.88,587.33,659.25,739.99,880,987.77];
  const song=[[0,3,5,7,8,-1,7,5,6,7,4,3,5,-1,3,4],[0,3,5,2,4,5,7,8,7,5,4,3,2,3,4,5],
    [5,7,8,9,8,7,5,3,4,6,7,9,8,5,3,5],[3,-1,5,7,8,-1,7,5,4,-1,5,3,2,-1,0,-1]];
  function score(a,b){
    if(!enabled)return;
    let i=Math.floor(b/.42);
    if(i!==Math.floor(a/.42)){
      let n=song[b<8?0:b<15?1:b<21.5?2:3][i%16];
      if(n>=0){note(scale[n],.084,1.8);note(scale[n]*2,.031,.6)}
      if(i%4===0)note(i%8?110:146.83,.109,3.7);
      if(b>7.6&&b<20.3&&i%2===0)note(124,.2,.43,52);
    }
    if(lights.hits.some(t=>t>a&&t<=b))impact(true);
    if(lights.schedule.some(([t])=>t>a&&t<=b))impact(false);
  }
  function ui(){
    const p=v.t;
    const current=p>=21.5?3:p>=15?2:p>=8?1:0;
    if(current!==stage){
      buttons.forEach((b,i)=>b.classList.toggle('on',i===current));
      stage=current;
    }
    $('#line').style.setProperty('--p',p/30*100+'%');
    if(!scrubbing)seek.value=p;
    const time='00:'+String(Math.floor(p)).padStart(2,'0');
    if($('#clock span').textContent!==time)$('#clock span').textContent=time;
  }
  function wake(){
    lastInput=performance.now();
    document.body.classList.remove('quiet');
  }
  function setPlayback(play,home=false){
    wake();
    v.idle=home;
    playing=play;
    document.body.classList.toggle('intro',home);
    $('#cover').inert=!home;
    $('#toggle use').setAttribute('href',play?'#pause':v.t>=30?'#replay':'#play');
    label('#toggle',play?'暂停':v.t>=30?'重新播放':'播放','播放或暂停 (空格)');
    if(play){
      if(!manualSound&&!enabled)sound(true);
      if(enabled)audio.resume();
      if(v.t===0)score(-.01,0);
    }
    if(audio&&!play&&!home&&v.t<30&&enabled)audio.suspend();
    if(home&&enabled)audio.resume();
    last=performance.now();dirty=true;
    ui();
  }
  function jump(t,run){
    v.t=clamp(t,0,30);v.clock=v.t;
    setPlayback(run&&v.t<30);
  }
  function toggle(){
    if(v.t>=30)jump(0,true);
    else setPlayback(!playing);
  }
  $('#enter').onclick=toggle;
  $('#toggle').onclick=toggle;
  $('#restart').onclick=()=>jump(0,true);
  $('#home').onclick=()=>{
    v.t=tx=ty=0;setPlayback(false,true);
  };
  buttons.forEach(b=>b.onclick=()=>jump(+b.dataset.time,true));
  seek.onpointerdown=()=>{scrubbing=true};
  window.addEventListener('pointerup',()=>{scrubbing=false});
  seek.onpointercancel=()=>{scrubbing=false};
  seek.oninput=()=>jump(+seek.value,playing);
  seek.onchange=()=>{scrubbing=false};
  $('#sound').onclick=()=>{
    manualSound=true;sound(!enabled);
    if(enabled)note(587.33,.09,1.6);
  };
  if(!document.fullscreenEnabled)$('#full').hidden=true;
  $('#full').onclick=async()=>{
    if(!document.fullscreenEnabled)return;
    if(document.fullscreenElement)await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  };
  document.addEventListener('fullscreenchange',()=>{
    const full=!!document.fullscreenElement;
    $('#full use').setAttribute('href',full?'#shrink':'#expand');
    label('#full',full?'退出全屏':'全屏',full?'退出全屏 (F)':'全屏 (F)');
  });
  $('#write').onclick=()=>{
    resumeAfterDialog=playing;
    setPlayback(false,v.idle);
    inputs.forEach((el,i)=>{el.value=wishes[i];el.setCustomValidity('')});
    dialog.showModal();
  };
  $('#cancel').onclick=()=>dialog.close();
  dialog.onclose=()=>{if(resumeAfterDialog)setPlayback(true)};
  inputs.forEach(el=>el.oninput=()=>el.setCustomValidity(el.value.trim()?'':'请写下祝福'));
  $('#wishes').onsubmit=e=>{
    e.preventDefault();
    wishes=inputs.map(el=>el.value.trim());
    try{localStorage.setItem('night2027.wishes',JSON.stringify(wishes))}catch{}
    drones.set(wishes);
    resumeAfterDialog=false;dialog.close();jump(21.5,true);
  };
  document.addEventListener('click',e=>{
    if(e.detail&&e.target.closest('button'))e.target.closest('button').blur();
  });
  window.addEventListener('keydown',e=>{
    wake();
    if(dialog.open||e.ctrlKey||e.metaKey||e.altKey||e.target.tagName==='INPUT')return;
    if(e.code==='Space'&&e.target.tagName!=='BUTTON')toggle();
    else if(e.code==='KeyF')$('#full').click();
    else if(e.code==='KeyM')$('#sound').click();
    else if(e.code==='Home')$('#home').click();
    else if(e.code==='ArrowRight'||e.code==='ArrowLeft')jump(v.t+(e.code==='ArrowRight'?2:-2),playing);
    else return;
    e.preventDefault();
  });
  document.addEventListener('pointermove',wake,{passive:true});
  document.addEventListener('pointerdown',wake,{passive:true});
  canvas.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);
    press={x:e.clientX,y:e.clientY,drag:false};
  };
  canvas.onpointermove=e=>{
    if(!press||!e.isPrimary)return;
    const x=e.clientX-press.x,y=e.clientY-press.y;
    if(Math.hypot(x,y)>6)press.drag=true;
    if(press.drag){tx=clamp(x/innerWidth*3,-1,1);ty=clamp(y/innerHeight*3,-1,1)}
  };
  canvas.onpointerup=e=>{
    if(!press||!e.isPrimary)return;
    if(!press.drag){
      lights.burst(e.clientX/innerWidth-.5,e.clientY/innerHeight-.5);
      burstEnd=clock+2.95;
      if(enabled){audio.resume();impact(false)}
    }
    press=null;tx=ty=0;
  };
  canvas.onpointercancel=()=>{press=null;tx=ty=0};
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&playing)setPlayback(false);
    last=performance.now();
  });
  window.addEventListener('resize',()=>{Show.resize();dirty=true});
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();setPlayback(false);$('#problem').hidden=false});
  canvas.addEventListener('webglcontextrestored',()=>location.reload());
  let frames=0,elapsed=0;
  function tick(now){
    const dt=Math.max(0,(now-last)*.001);last=now;
    const run=playing&&!scrubbing&&!dialog.open;
    const animate=v.idle&&!reduced.matches&&!dialog.open;
    if(run||animate){
      if(run){
        const before=v.t;
        v.t=Math.min(30,v.t+dt);
        score(before,v.t);ui();
        if(v.t>=30)setPlayback(false);
        if(playing&&now-lastInput>2650)document.body.classList.add('quiet');
      }
      v.clock+=dt;
      dirty=true;
    }
    if(Math.abs(tx-v.dx)+Math.abs(ty-v.dy)>.0004){
      let k=1-Math.exp(-dt*6.5);
      v.dx+=(tx-v.dx)*k;v.dy+=(ty-v.dy)*k;dirty=true;
    }
    clock+=dt;v.real=clock;
    if(dirty||clock<burstEnd){
      Show.scenery();dirty=false;
      if((run||animate)&&dt<.25&&now-start>750){
        frames++;elapsed+=dt;
        if(elapsed>1.8){
          const fps=frames/elapsed;
          let quality=v.quality;
          if(fps<29)quality=Math.max(.65,quality-.13);
          else if(fps>53)quality=Math.min(1,quality+.05);
          if(quality!==v.quality){v.quality=quality;Show.resize();dirty=true}
          frames=elapsed=0;
        }
      }
    }
    requestAnimationFrame(tick);
  }
  last=start=performance.now();
  ui();tick(last);
})().catch(error=>{document.querySelector('#problem').hidden=false;console.error(error)});
