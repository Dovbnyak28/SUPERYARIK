'use strict';

(() => {
  const $ = sel=>document.querySelector(sel);
  const {levels,modes}=World, dialog=$('dialog'),content=$('#content'),home=$('#home'),game=$('#game');
  let mode=1, sound=true, best={}, run=null, paused=false, modal='', previous=0, lag=0, firstMove=0;
  let jump=false, toastUntil=0, statsKey='', saved=true, celebration=0;
  const keys=new Set(), pointers=new Map();
  try{
    const data=JSON.parse(localStorage.getItem('super-yarik.v1'))||{};
    if(Number.isInteger(data.mode)&&modes[data.mode])mode=data.mode;
    sound=data.sound!==false;
    best=data.best||{};
  }catch{saved=false;}
  function save(){
    try{localStorage.setItem('super-yarik.v1',JSON.stringify({mode,sound,best}));}
    catch{saved=false;}
  }
  const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
  const icon=id=>'<i data-icon="'+id+'">'+Type.icon(id)+'</i>';
  function bars(i){
    return '<span class="bars" style="--color:'+modes[i].color+'" aria-hidden="true">'+[0,1,2].map(n=>'<b class="'+(n<=i?'on':'')+'"></b>').join('')+'</span>';
  }
  function showMode(){
    $('.current').innerHTML=bars(mode)+Type.word(modes[mode].name);
    $('.choice').setAttribute('aria-label','Складність — '+modes[mode].name+'. Змінити');
  }
  function changeMode(i){
    mode=(i+3)%3;showMode();save();
  }
  function volumeState(){
    document.querySelectorAll('.volume').forEach(b=>{
      b.innerHTML=icon(sound?'sound':'mute');
      b.setAttribute('aria-pressed',String(sound));
      b.title=sound?'Вимкнути звук':'Увімкнути звук';
    });
  }
  function resetButtons(){
    keys.clear();pointers.clear();jump=false;
    document.querySelectorAll('[data-key]').forEach(b=>b.classList.remove('pressed'));
  }
  function hide(){
    if(dialog.open)dialog.close();
    modal='';
  }
  function show(id,title,html,closable=true){
    resetButtons();
    modal=id;$('#close').hidden=!closable;
    $('#modal-title').textContent=title;
    content.innerHTML=html;
    if(!dialog.open)dialog.showModal();
    const target=content.querySelector('[data-focus]')||content.querySelector('button')||$('#close');
    target.focus({preventScroll:true});
    dialog.scrollTop=0;
  }
  function button(action,label,gold=false){
    return '<button class="tile '+(gold?'gold':'')+'" data-action="'+action+'">'+label+'</button>';
  }
  function difficultyMenu(){
    show('mode','Складність','<div class="stack">'+modes.map((m,i)=>
      '<button class="tile mode-option" data-action="mode'+i+'" '+(i===mode?'data-focus':'')+'>'+bars(i)+
      '<span>'+m.name+'<small>'+['Повільні вороги, менше шипів','Звичайна швидкість ворогів','Швидкі вороги, більше шипів'][i]+'</small></span>'+
      '<span>'+icon('heart')+' × '+m.hp+'</span></button>').join('')+'</div>');
  }
  function modeTabs(){
    return '<div class="tabs">'+modes.map((m,i)=>
      '<button aria-pressed="'+(i===mode)+'" data-action="tab'+i+'">'+m.name+'</button>').join('')+'</div>';
  }
  function recordsOrLevels(id){
    const records=id==='records';
    let html=modeTabs()+'<div class="stack">';
    for(const [i,lvl] of levels.entries()){
      const record=best[mode+'-'+i];
      const data=record ? '<span>'+icon('star')+record.stars+'/3</span><span>'+icon('coin')+record.coins+'</span><span>'+clock(record.time)+'</span>'
        : (records?'Ще немає результату':lvl.landmark);
      html+='<button class="tile card" data-action="level'+i+'"><span class="thumb bg'+i+'"></span>'+
        '<span class="description">'+(i+1)+' · <span lang="ca">'+lvl.name+'</span><small>'+data+'</small></span>'+icon('right')+'</button>';
    }
    html+='</div>';
    if(records)html+='<p class="caption">'+(saved?'Спочатку рахуються зірки, потім монети й час.':'Збереження недоступне. Рекорди діють до закриття сторінки.')+'</p>';
    show(id,records?'Рекорди':'Вибір рівня',html);
  }
  function help(){
    show('help','Як грати','<div class="guide"><p>'+icon('star')+
      '<span>Збери три зірки й монети на кожному рівні. Портал праворуч веде до фінішу.</span></p><p>'+icon('heart')+
      '<span>Червоний знак оклику попереджає про атаку. Герасіон кидається вперед, Ростар метає вогняні кулі. Стрибай на розбійників згори. Прапорець зберігає місце повернення.</span></p>'+
      '<div class="row"><span>Рух</span><span><kbd>←</kbd><kbd>→</kbd> або <kbd>A</kbd><kbd>D</kbd></span></div>'+
      '<div class="row"><span>Стрибок</span><span><kbd>Пробіл</kbd> <kbd>↑</kbd> <kbd>W</kbd></span></div>'+
      '<div class="row"><span>Пауза</span><span><kbd>Esc</kbd> <kbd>P</kbd></span></div>'+
      '<p class="caption">На телефоні користуйся кнопками на екрані. Зручніше грати горизонтально.</p></div>'+
      button('close','Зрозуміло',true));
  }
  function notify(message){
    $('#notice').textContent=message;
    toastUntil=run.t+1.55;
  }
  function event(type,x,y){
    Graphics.burst(type,x,y);
    Sound.play(type==='win' && run.level===2?'bell':type);
    if(type==='flag')notify('Контрольна точка');
    else if(type==='star')notify('Зірки  '+run.starCount+' / 3');
  }
  function updateHUD(){
    const key=[run.hp,run.coinCount,run.starCount].join();
    if(key!==statsKey){
      statsKey=key;
      $('#coins').textContent=run.coinCount;
      $('#stars').textContent=run.starCount+'/3';
      $('#lives').innerHTML=icon('heart').repeat(run.hp);
      $('#lives').setAttribute('aria-label','Життя — '+run.hp);
    }
    $('#distance').style.transform='scaleX('+Math.min(1,run.hero.x/run.goal)+')';
    $('#hint').hidden=firstMove>0 && run.t>firstMove+2.3;
    $('#notice').hidden=run.t>=toastUntil;
    $('#story').hidden=!!firstMove || run.t>7;
  }
  function launch(i){
    hide();resetButtons();paused=false;home.hidden=true;game.hidden=false;
    run=new World.Run(i,mode,event);
    previous=lag=firstMove=toastUntil=celebration=0;
    statsKey='';
    $('#place').textContent=(i+1)+' · '+levels[i].name;
    const faces=['<i class="portrait" aria-hidden="true"></i>','<i class="portrait fire" aria-hidden="true"></i>'];
    const dialogue=[
      '<strong>Герасіон Громолом</strong>Яріку, дзвін ратуші тепер наш! Спробуй наздогнати!',
      '<strong>Ростар Вогнерукий</strong>Герасіон уже забрав дзвін до церкви. А ти через міст не пройдеш!',
      '<strong>Герасіон і Ростар</strong>Удвох ми тебе зупинимо! До порталу не дістанешся!'
    ][i];
    $('#story').style.setProperty('--faces','url("'+$('#bandits').src+'")');
    $('#story').innerHTML=faces[i===1?1:0]+'<span>'+dialogue+'</span>'+(i===2?faces[1]:'');
    Graphics.prepare(run);
    Graphics.paint(run,0);updateHUD();
    $('#screen').focus({preventScroll:true});
    Sound.start(i);
  }
  function goHome(){
    hide();Sound.stop();run=null;paused=false;game.hidden=true;home.hidden=false;
    resetButtons();$('#play').focus({preventScroll:true});
  }
  function pause(){
    if(!run || paused || run.status!=='playing')return;
    paused=true;Sound.stop();
    show('pause','Пауза','<p class="caption">'+levels[run.level].name+' · '+modes[mode].name+'</p>'+
      '<div class="stack">'+button('resume','Продовжити',true)+button('again','Почати рівень спочатку')+button('home','Головне меню')+'</div>');
  }
  function resume(){
    hide();resetButtons();paused=false;previous=0;
    $('#screen').focus({preventScroll:true});
    Sound.start(run.level);
  }
  function close(){
    if(modal==='pause')resume();
    else if(modal!=='result')hide();
  }
  function finish(){
    Sound.stop();resetButtons();
    const won=run.status==='won', i=run.level, last=i===2;
    let record=false;
    if(won){
      const key=mode+'-'+i, old=best[key], score={stars:run.starCount,coins:run.coinCount,time:run.t};
      if(!old || score.stars>old.stars || (score.stars===old.stars && (score.coins>old.coins || (score.coins===old.coins && score.time<old.time)))){
        record=true;best[key]=score;save();
      }
    }else Sound.play('lost');
    const title=won?(last?'Перемога!':'Рівень пройдено!'):'Життя скінчилися';
    const result='<p class="caption">'+levels[i].name+' · '+modes[mode].name+'</p>'+
      '<div class="result-stars">'+[1,2,3].map(n=>'<span class="'+(n>run.starCount?'empty':'')+'">'+icon('star')+'</span>').join('')+'</div>'+
      '<div class="totals">'+icon('coin')+' '+run.coinCount+' / '+run.coins+' <b>·</b> '+clock(run.t)+'</div>'+
      (won?'<p>'+['Герасіон утік із дзвоном до мосту. За ним!','За мостом видно вежу Sant Martí. Там розбійники заховали дзвін.','Ярік повернув дзвін! Над Сант-Селоні знову лунає передзвін.'][i]+'</p>':'')+
      (record?'<p class="pb">Новий рекорд!</p>':'')+'<div class="stack">'+
      (won&&!last?button('next','Наступний рівень',true):'')+button('again','Зіграти ще раз',!won||last)+button('home','Головне меню')+'</div>';
    show('result',title,result,false);
  }
  function frame(now){
    if(run && !paused && run.status==='playing'){
      const dt=previous?Math.min(.075,(now-previous)/1000):0;
      previous=now;lag+=dt;
      const active=key=>keys.has(key)||[...pointers.values()].includes(key);
      const dir=Number(active('Right'))-Number(active('Left'));
      if((dir||jump)&&!firstMove)firstMove=run.t+.001;
      while(lag>=World.STEP && run.status==='playing'){
        run.step(dir,jump);jump=false;lag-=World.STEP;
      }
      const desired=Math.max(0,84-run.hero.y);
      run.lift=(run.lift||0)+(desired-(run.lift||0))*(1-Math.exp(-dt*17));
      Graphics.paint(run,dt);updateHUD();
      if(window.innerWidth<=window.innerHeight){
        const field=$('#screen');
        const margin=field.clientWidth-field.parentElement.clientWidth;
        const pan=(run.hero.x-run.camera)*field.clientWidth/480-field.parentElement.clientWidth*.34;
        field.parentElement.style.setProperty('--shift',-Math.max(0,Math.min(margin,pan))+'px');
      }
      if(run.status==='lost')finish();
      else if(run.status==='won'){
        Sound.stop();resetButtons();celebration=now+550;
      }
    }else if(celebration){
      Graphics.paint(run,Math.min(.075,(now-previous)/1000));
      previous=now;
      if(now>=celebration){celebration=0;finish();}
    }
    requestAnimationFrame(frame);
  }

  Type.render(document);showMode();volumeState();
  content.style.setProperty('--places','url("'+$('#panoramas').src+'")');
  for(let i=0;i<8;i++){
    const leaf=document.createElement('i');
    leaf.className='leaf';
    leaf.style.cssText='--speed:'+(14+i%4*3)+'s;--delay:-'+(3.21*i)+'s;--y:'+(22+i*23%64)+'%';
    $('.breeze').append(leaf);
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b||b.dataset.key)return;
    if(b.classList.contains('volume')){
      sound=!sound;volumeState();save();
      if(run)$('#screen').focus({preventScroll:true});
    }
    Sound.enable(sound);
    Sound.play('select');
  },true);
  $('#play').onclick=()=>launch(0);
  $('#levels').onclick=()=>recordsOrLevels('levels');
  $('#records').onclick=()=>recordsOrLevels('records');
  $('#help').onclick=help;
  $('.prev').onclick=()=>changeMode(mode-1);
  $('.next').onclick=()=>changeMode(mode+1);
  $('.choice').onclick=difficultyMenu;
  $('#pause').onclick=pause;
  $('#close').onclick=close;
  dialog.oncancel=e=>{e.preventDefault();close();};
  dialog.onclick=e=>{if(e.target===dialog)close();};
  content.onclick=e=>{
    const action=e.target.closest('button')?.dataset.action;
    if(!action)return;
    const i=Number(action.at(-1));
    if(action.startsWith('level'))launch(i);
    if(action.startsWith('mode')){changeMode(i);hide();}
    if(action.startsWith('tab')){
      changeMode(i);recordsOrLevels(modal);content.querySelectorAll('.tabs button')[i].focus();
    }
    if(action==='home')goHome();
    if(action==='again')launch(run.level);
    if(action==='resume')resume();
    if(action==='next')launch(run.level+1);
    if(action==='close')close();
  };
  if(!document.fullscreenEnabled)$('#expand').hidden=true;
  $('#expand').onclick=async()=>{
    try{
      if(document.fullscreenElement)await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    }catch{show('fullscreen','На весь екран','<p>Браузер заблокував повноекранний режим. Спробуй клавішу F11.</p>');}
  };
  document.onfullscreenchange=()=>{
    const active=!!document.fullscreenElement;
    $('#expand').innerHTML=icon(active?'shrink':'expand');
    $('#expand').setAttribute('aria-label',active?'Вийти з повноекранного режиму':'На весь екран');
  };

  const mapping={ArrowLeft:'Left',ArrowRight:'Right',KeyA:'Left',KeyD:'Right',Space:'Jump',ArrowUp:'Jump',KeyW:'Jump'};
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return;
    if(modal){
      if(modal==='pause'&&e.code==='KeyP'&&!e.repeat)resume();
      return;
    }
    if(!run){
      if(['ArrowLeft','ArrowRight'].includes(e.code)){
        e.preventDefault();changeMode(mode+(e.code==='ArrowRight'?1:-1));
      }
      if(e.code==='Enter' && !e.repeat && !e.target.closest('button')){
        e.preventDefault();Sound.enable(sound);launch(0);
      }
      return;
    }
    if(e.code==='Escape'||e.code==='KeyP'){
      e.preventDefault();if(!e.repeat)pause();return;
    }
    const key=mapping[e.code];
    if(!key)return;
    if(e.code==='Space' && e.target.closest('button') && e.target.matches(':focus-visible'))return;
    e.preventDefault();
    if(!e.repeat){keys.add(key);if(key==='Jump')jump=true;}
  });
  window.addEventListener('keyup',e=>keys.delete(mapping[e.code]));
  window.addEventListener('blur',pause);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
  for(const btn of document.querySelectorAll('[data-key]')){
    btn.onpointerdown=e=>{
      e.preventDefault();
      btn.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId,btn.dataset.key);
      btn.classList.add('pressed');
      if(btn.dataset.key==='Jump')jump=true;
    };
    btn.onlostpointercapture=btn.onpointercancel=btn.onpointerup=e=>{
      pointers.delete(e.pointerId);
      if(![...pointers.values()].includes(btn.dataset.key))btn.classList.remove('pressed');
    };
    btn.oncontextmenu=e=>e.preventDefault();
  }
  requestAnimationFrame(frame);
})();
