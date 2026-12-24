'use strict';

const Sound = (() => {
  let context, output, enabled = true, music=null;
  function enable(value){
    enabled=value;
    if(!value) {if(output)output.gain.value=0;return;}
    if(!window.AudioContext) return;
    if(!context){
      context=new AudioContext();
      output=context.createGain();
      output.connect(context.destination);
    }
    output.gain.value=.45;
    if(context.state==='suspended')context.resume().catch(()=>{});
  }
  function note(frequency,duration,delay=0,wave='square',volume=.1,end=frequency){
    if(!enabled || !context)return;
    const start=context.currentTime+delay;
    const o=context.createOscillator(),v=context.createGain();
    o.type=wave;
    o.frequency.setValueAtTime(frequency,start);
    o.frequency.exponentialRampToValueAtTime(end,start+duration);
    v.gain.setValueAtTime(.0001,start);
    v.gain.exponentialRampToValueAtTime(volume,start+.009);
    v.gain.exponentialRampToValueAtTime(.0001,start+duration);
    o.connect(v);v.connect(output);o.start(start);o.stop(start+duration+.01);
  }
  const sounds={coin:[988,1319],star:[784,988,1175,1568],select:[587,880],
    flag:[587,740,880,1175],win:[523,659,784,1047,784,1047,1319,1568],lost:[392,330,294,220]};
  function play(id){
    if(id==='bell'){
      [523,659,784,1047].forEach((f,i)=>{
        note(f,1.7,i*.32,'sine',.26);
        note(f*2.01,.92,i*.32,'sine',.11);
      });
    }
    if(id==='jump')note(290,.19,0,'square',.095,780);
    if(id==='hurt')note(230,.32,0,'sawtooth',.16,58);
    if(id==='stomp')note(120,.14,0,'triangle',.28,400);
    if(sounds[id])sounds[id].forEach((f,i)=>note(f,id==='coin'?.14:.24,i*(id==='coin'?.055:.095)));
  }
  const patterns=[
    [0,4,7,11,12,11,7,4,5,9,12,16,14,12,9,7,2,5,9,12,14,12,9,5,7,11,14,19,16,14,11,7],
    [0,3,7,10,14,10,7,3,8,12,15,19,17,15,12,8,5,8,12,15,19,15,12,8,7,10,14,17,14,10,7,2],
    [0,4,7,12,16,12,7,4,7,11,14,19,16,14,11,7,9,12,16,21,19,16,12,9,5,9,12,17,14,12,9,7]
  ];
  function stop(){clearInterval(music);music=null;}
  function start(level){
    stop();
    let n=0;
    music=setInterval(()=>{
      const i=n++%32,base=[196,174.61,220][level],f=base*2**(patterns[level][i]/12);
      if(i%8===0)note(f/2,1.3,0,'triangle',.115);
      if(i%4!==3)note(f*2,.44,0,'triangle',.068);
      if(i%8===4)note(f,.5,0,'square',.018);
    },[200,242,173][level]);
  }
  return {enable,play,start,stop};
})();
