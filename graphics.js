'use strict';

const Graphics = (() => {
  const landscapes = document.querySelector('#panoramas');
  const moves = document.querySelector('#moves');
  const canvas = document.querySelector('#screen');
  const backdrop=document.createElement('canvas');
  backdrop.width=canvas.width;backdrop.height=canvas.height;
  backdrop.className='depth-layer';
  backdrop.setAttribute('aria-hidden','true');
  canvas.before(backdrop);
  const bg=backdrop.getContext('2d',{alpha:false});
  bg.setTransform(2,0,0,2,0,0);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(2,0,0,2,0,0);
  ctx.imageSmoothingEnabled=false;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ink='#1c1738';
  const themes = [
    {edge:'#242244',dark:'#362745',mid:'#674162',rock:'#925564',light:'#bd785e',
      deep:'#226155',leaf:'#4b992f',grass:'#94d82d',shine:'#e0f751',sun:'#fff59e'},
    {edge:'#171443',dark:'#241946',mid:'#40265b',rock:'#593f7d',light:'#865298',
      deep:'#164863',leaf:'#158880',grass:'#21cfb5',shine:'#79ffed',sun:'#fbf0ff'},
    {edge:'#251b46',dark:'#3f2a59',mid:'#694477',rock:'#955987',light:'#d37b8c',
      deep:'#803856',leaf:'#cd5649',grass:'#f59043',shine:'#ffd864',sun:'#fff0af'}
  ];
  // Source rectangles and anchor x in the original sprite sheet.
  const frames=[
    [107,19,205,406,224],[509,29,312,376,667],[979,28,232,396,1105],[1396,28,318,367,1555],
    [96,474,235,396,221],[524,451,272,335,668],[952,445,302,410,1101],[1413,457,277,416,1567]
  ];
  const box=(x,y,w,h,c,g=ctx)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h);};
  function sprite(rows, colors) {
    const off=document.createElement('canvas');
    off.width=Math.max(...rows.map(s=>s.length));off.height=rows.length;
    const g=off.getContext('2d');
    rows.forEach((s,y)=>[...s].forEach((ch,x)=>{if(colors[ch])box(x,y,1,1,colors[ch],g);}));
    return off;
  }
  const star=sprite([
    '.......##.......','......#wy#......','......#wy#......','.....#wyyy#.....','.....#wyyy#.....',
    '.####wyyyyy####.','#wwwwyyyyyyyyyy#','#oyyyyyyyyyyyyo#','.#oyyyyyyyyyyo#.','..#oyyyyyyyyo#..',
    '...#yyyyyyyy#...','...#yyyoyyyy#...','..#yyyo##oyyy#..','..#yo##..##oy#..','..#o#......#o#..','...#........#...'
  ],{'#':'#703222',w:'#fffed2',y:'#ffdf20',o:'#ff8e16'});
  const coin=sprite([
    '...####...','..#wwyy#..','.#wyyyyo#.','#wyoooyyo#','#wyoyoyyo#','#wyoyoyyo#',
    '#yyoyoyyo#','#yyoyoyyo#','#yyoooyyo#','.#oyyyyo#.','..#oooo#..','...####...'
  ],{'#':'#a34a24',w:'#fffcca',y:'#ffdf37',o:'#f99316'});
  const jelly=sprite([
    '.......######.......','.....##wwpppp##.....','....#wwpppppppp#....','...#wppppppppppp#...',
    '..#wp##pppppp##pp#..','..#ppww##pp##wwpp#..','.#pppwww#pp#wwwppp#.','.#pppww##pp##wwppp#.',
    '.#pppppppppppppppp#.','#pprrrppp##ppprrrpp#','#pppppppppppppppppp#','#rppppppppppppppppr#',
    '.#rrrrrrrrrrrrrrrr#.','..################..'
  ],{'#':ink,p:'#fb4e67',w:'#fff5dc',r:'#bd275a'});
  const bat=sprite([
    '.#........#.', '.##......##.', '.#p######p#.', '#pppppppppp#', '#p##pppp##p#',
    '#pyy#pp#yyp#','#pppppppppp#','.#mpwwwwpm#.','..#mwmmwm#..','...######...'
  ],{'#':ink,p:'#9d53ef',m:'#6128aa',w:'white',y:'#ffda58'});
  const spike=sprite([
    '....#....','....#....','...#w#...','...#w#...','...#wr#..','..#wwr#..','..#wsr#..',
    '..#wsrr#.','.#wwsrr#.','.#wssrr#.','.#wssrrr#','#rrrrrrr#','#########'
  ],{'#':'#501a43',w:'#fff4df',s:'#ff8293',r:'#d53552'});

  function terrain(b,level) {
    const off=document.createElement('canvas');
    off.width=b.w+8;off.height=b.high || b.dx || b.dy ? 60 : 350-b.y;
    const g=off.getContext('2d'), c=themes[level], w=b.w;
    const r=(x,y,width,height,fill)=>box(x,y,width,height,fill,g);
    let seed=(level+2)*122+b.id*103;
    const rand=n=>{seed=seed*16807%2147483647;return Math.floor(seed/2147483647*n);};
    g.translate(4,30);
    const depth=off.height-34;
    r(1,2,w-2,depth,c.edge);
    r(3,3,w-6,depth-2,c.dark);
    g.save();g.beginPath();g.rect(3,6,w-6,depth-5);g.clip();
    for(let y=7;y<depth;y+=13){
      for(let x=-rand(16);x<w;){
        const width=14+rand(14);
        const stone=rand(3)?c.mid:c.rock;
        r(x+1,y,width-3,11,stone);
        if(level===2){
          r(x+1,y,width-2,2,c.light);r(x+1,y,2,11,c.rock);
          r(x+width-5,y+3,2,8,c.mid);
        } else {
          r(x,y+3,width-1,5,stone);r(x+3,y-2,width-8,14,stone);
          r(x+1,y+1,width-8,rand(2)+1,c.rock);
          r(x+5,y,rand(6)+2,2,c.light);r(x+width-8,y+7,5,4,c.mid);
        }
        if(!rand(3))r(x+5,y+5,4,2,c.dark);
        x+=width;
      }
    }
    const shade=g.createLinearGradient(0,8,0,Math.min(depth,62));
    shade.addColorStop(0,'#1b103313');shade.addColorStop(1,'#160d32a6');
    r(0,7,w,depth,shade);g.restore();

    for(let x=7+rand(30);x<w-10;x+=22+rand(34)){
      const h=4+rand(9);
      if(level===1){
        r(x,-h,3,h,c.grass);r(x-4,-h,11,2,c.leaf);r(x-3,-h-3,9,3,c.grass);
        r(x-1,-h-5,5,3,c.shine);r(x,-h-4,2,2,c.sun);
      }else if(level===2 && !rand(2)){
        r(x,-h,4,h,c.dark);r(x-2,-h,8,3,c.rock);r(x-2,-h,8,1,c.light);
      }else{
        r(x,-h,2,h,c.deep);r(x-3,-4,4,2,c.leaf);r(x+1,-6,4,2,c.grass);
        const petals=rand(3)?'#fffad6':'#ff9b37';
        r(x-2,-h-1,6,2,petals);r(x,-h-3,2,6,petals);r(x,-h-1,2,2,'#ffb617');
      }
    }
    r(-1,0,w+2,9,c.edge);r(0,0,w,7,c.deep);
    for(let x=0;x<w-1;x+=3){
      const h=rand(5);
      r(x,5,3,h+4,c.edge);r(x,2,3,h+5,c.deep);r(x,2,3,h+3,c.leaf);
      r(x,0,3,h+2,c.grass);r(x,0,3,1+rand(2),c.shine);
      if(rand(4)===1){r(x,-2,2,4,c.grass);r(x+1,-3,1,3,c.shine);}
      if(rand(7)===2)r(x,0,3,1,c.sun);
      if(!rand(13)){
        const len=8+rand(11);
        r(x,6,1,len,c.deep);
        for(let i=8;i<len+6;i+=4) r(x+rand(4)-2,i,3,3,c.leaf);
      }
    }
    if(b.dx || b.dy)for(let x=9;x<w-8;x+=10)r(x,17,5,2,c.sun);
    return off;
  }

  let scenery=[],particles=[],depth=false;
  function prepare(game){
    scenery=game.platforms.map(b=>terrain(b,game.level));
    depth=Depth.build(game);
    canvas.dataset.engine=depth?'Three.js':'Canvas';
    particles=[];
  }
  function burst(type,x,y) {
    if(reduced)return;
    const palettes={
      coin:['#ffda30','#fffcb8'],star:['#ffdc19','#fff9de'],land:['#ffe6b4','#fff4d5'],
      jump:['#fff','#e8f7ff'],hurt:['#ff304e','#ff9e7c'],stomp:['#f290ff','#ff5068'],
      flag:['#ffdc35','#58c5ff'],win:['#4fc4ff','#ffdf36','#ff6f94','#afff81']
    };
    const colors=palettes[type];
    const small=type==='jump'||type==='land'||type==='coin';
    const count=type==='win'?52:small?5:15;
    for(let i=0;i<count;i++){
      const dx=(Math.random()-.5)*(small?56:144);
      particles.push({x,y,vx:dx,vy:-Math.random()*(small?43:125),life:(small?.21:.58)+Math.random()*.15,
                      c:colors[i%colors.length],size:small?1:2});
    }
  }
  function drawParticles(dt){
    particles=particles.filter(p=>p.life>0);
    for(const p of particles){
      p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=230*dt;
      box(p.x,p.y,p.size,p.size,p.c);
    }
  }
  function sparkle(x,y,c,size=2){
    box(x-size,y,size*2+1,1,c);box(x,y-size,1,size*2+1,c);
  }
  function drawFlag(x,y,active,time){
    box(x-5,y-3,11,3,ink);box(x-2,y-48,4,47,ink);
    box(x-1,y-48,2,46,'#fff6b8');box(x-3,y-51,6,5,ink);box(x-2,y-50,4,3,'#ffcd16');
    for(let i=0;i<20;i++){
      const offset=Math.round(Math.sin(time*5+i*.33)*i*.09);
      box(x+2+i,y-45+offset,1,14,ink);
      if(i<19) {
        box(x+2+i,y-44+offset,1,6,active?'#1282fb':'#716d98');
        box(x+2+i,y-38+offset,1,6,active?'#ffde28':'#efe9ff');
      }
    }
  }
  function drawGoal(x,y,t){
    box(x-17,y-47,34,47,'#382257');box(x-12,y-51,24,7,ink);
    for(let i=0;i<10;i++){
      const width=26-i*2;
      box(x-width/2,y-44+i,width,44-i,i%2?'#576ceb':'#509ee9');
    }
    box(x-12,y-42,24,42,'#41c3ed');box(x-10,y-40,20,40,'#8bf7ff');
    for(const dir of [-1,1]){
      const ax=x+(dir<0?-22:12);
      for(let i=1;i<=5;i++){
        box(ax,y-i*10,10,10,ink);box(ax+1,y-i*10+1,8,8,'#9681b0');
        box(ax+2,y-i*10+1,5,7,'#e1c4cb');box(ax+1,y-i*10+1,8,2,'#ffedcb');
      }
      box(ax-1,y-52,12,6,ink);box(ax,y-51,10,4,'#ffb037');
      box(ax-1,y-6,12,6,ink);box(ax,y-5,10,4,'#ffb037');
    }
    box(x-18,y-57,36,9,ink);box(x-17,y-56,34,6,'#a4718b');box(x-17,y-56,34,3,'#fff2c3');
    ctx.drawImage(star,x-8,y-64);
    for(let i=0;i<6;i++)sparkle(x+Math.sin(i*42+t)*8,y-3-(i*29+19*t)%38,'white',1);
  }
  function drawSign(x,y){
    box(x-3,y-23,6,23,ink);box(x-2,y-21,4,21,'#ad5938');
    box(x-13,y-29,26,16,ink);box(x-12,y-28,24,14,'#b96331');box(x-11,y-27,22,10,'#ed9841');
    box(x-7,y-23,12,4,ink);for(let i=0;i<5;i++)box(x+i,y-26+i,3,10-2*i,ink);
  }
  function drawEnemy(e,t){
    const x=Math.round(e.x), y=Math.round(e.y);
    if(!e.fly){
      const n=Math.round(Math.sin(t*7+e.base.id));
      ctx.drawImage(jelly,x-10,y-14+n,20,14-n);
      return;
    }
    for(const d of [-1,1]){
      const n= Math.round(Math.sin(t*15)*4);
      box(x+(d<0?-13:3),y-13+n,10,7,ink);
      box(x+(d<0?-11:4),y-11+n,7,6,'#803cbb');
      box(x+(d<0?-14:12),y-15+n,2,7,ink);
    }
    ctx.drawImage(bat,x-6,y-16);
  }
  const bandits=document.querySelector('#bandits');
  // Left, top, width, height, pivot at the feet.
  const raiders=[
    [30,85,235,490,150],[285,105,352,445,447],[658,95,230,475,770],[898,108,350,455,1071],
    [6,699,240,484,139],[255,698,294,485,385],[525,710,424,473,671],[952,715,284,469,1088]
  ];
  function drawBandit(e,t){
    const elapsed=t-e.down, warning=e.state==='warn',dash=e.state==='dash';
    const f=e.kind ? (!e.alive?7:warning?5:e.shot>1?6:4)
      : (dash?[1,2,3,2][Math.floor(t*13)%4]:warning?2:0);
    const [sx,sy,w,h,pivot]=raiders[f];
    const x=e.x,y=e.y;
    if(!e.alive && elapsed>.35)return;
    if(e.alive){
      box(x-10,y-1,21,3,'#15183466');
      if(warning){
        box(x-6,y-54,12,14,'#5e152d');box(x-5,y-53,10,12,'#ff3141');
        box(x-1,y-52,2,6,'white');box(x-1,y-45,2,2,'white');
        for(let i=0;i<5;i++)box(x+(15+i*8)*e.dir,y-3,5,2,'#ff493c');
      }
      if(e.shot>0){
        const px=e.ball,py=y-11;
        ctx.save();ctx.shadowColor='#ff4d00';ctx.shadowBlur=10;
        for(let i=3;i>=0;i--)box(px-5-e.aim*i*4,py-5+i,10,10-2*i,i?'#ff7130aa':'#d82d20');
        box(px-3,py-3,6,6,'#ffdd36');box(px-2,py-2,3,3,'#fff');ctx.restore();
      }
    }
    ctx.save();ctx.translate(x,y);
    if(!e.alive){ctx.globalAlpha=1-elapsed/.35;ctx.translate(-e.dir*elapsed*48,-Math.sin(elapsed*9)*13);}
    ctx.scale(e.dir,1);
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    if(bandits.naturalWidth)ctx.drawImage(bandits,sx,sy,w,h,(sx-pivot)*.084,1-h*.084,w*.084,h*.084);
    ctx.restore();
  }
  function drawHero(game,t){
    const h=game.hero, moving=Math.abs(h.vx)>6, x=Math.round(h.x*2)/2, y=Math.round(h.y*2)/2;
    if(h.ground && !depth){
      box(x-9,y-1,19,2,'#1e163b77');box(x-6,y-2,12,1,'#1e163b44');
    }
    if (h.inv>0 && Math.floor(t*13)%2===0 && !reduced)ctx.globalAlpha=.5;
    let id=0;
    if(game.status==='won')id=7;
    else if(!h.ground)id=h.vy<15?5:6;
    else if(moving)id=1+Math.floor(h.run/11)%4;
    const [sx,sy,sw,sh,anchor]=frames[id];
    const scale=.098;
    const height=sh*scale-(h.land>0?2:0)-(id===0 && Math.sin(t*3)>.4?1:0);
    ctx.save();ctx.translate(x,y);ctx.scale(h.dir,1);
    ctx.imageSmoothingEnabled=true;
    ctx.imageSmoothingQuality='high';
    if(moves.naturalWidth) ctx.drawImage(moves,sx,sy,sw,sh,(sx-anchor)*scale,-height+.5,sw*scale,height);
    ctx.restore();ctx.globalAlpha=1;
  }
  function atmosphere(game){
    const level=game.level,t=reduced?0:game.t,horizon=level===1?238:200;
    bg.save();bg.globalCompositeOperation='screen';
    const fog=bg.createLinearGradient(0,84,0,268);
    fog.addColorStop(0,'#00000000');
    fog.addColorStop(1,['#aed8ff75','#3859c588','#ffae8570'][level]);
    bg.fillStyle=fog;bg.fillRect(0,0,480,270);
    const x=[364,302,90][level]-game.camera*.014;
    const y=[-35,40,130][level];
    const light=bg.createRadialGradient(x,y,0,x,y,level===1?81:154);
    light.addColorStop(0,['#fffadaec','#8be7ffa9','#ffcc54e5'][level]);
    light.addColorStop(1,'#00000000');bg.fillStyle=light;bg.fillRect(0,0,480,270);
    if(level!==1){
      for(let j=0;j<7;j++){
        const dx=(j*31-111+Math.sin(t*.4+j)*5)*(level===0?-1:1);
        const end=x+dx+(level===0?-111:110);
        const beam=bg.createLinearGradient(0,y,0,horizon);
        beam.addColorStop(0,level===0?'#fffbd427':'#ffd69140');beam.addColorStop(1,'#00000000');
        bg.fillStyle=beam;bg.beginPath();bg.moveTo(x+dx*.22,y);
        bg.lineTo(end,270);bg.lineTo(end+13+j*3,270);bg.closePath();bg.fill();
      }
    }
    bg.restore();
  }
  function paint(game,dt) {
    const t=game.t,cam=Math.round(game.camera),level=game.level;
    ctx.clearRect(0,0,480,270);
    if(depth)depth=Depth.render(game);
    if(landscapes.naturalWidth){
      const offset=2+Math.round(65*cam/(game.goal-393));
      bg.drawImage(landscapes,offset,[3,574,1089][level],896,504,0,0,480,270);
      box(0,0,480,270,['#92bcff3b','#7777ef1b','#ffbda32a'][level],bg);
    } else box(0,0,480,270,'#4ba7e4',bg);
    atmosphere(game);
    if(!reduced)for(let i=0;i<30;i++){
      const x=(i*313+t*(level===1?6:14)-cam*.31+1920)%490;
      const y=(i*151+Math.sin(i+t*1.1)*9+t*2)%266;
      if(level===1 && i%4===0)sparkle(x,y,'#bafff7',1);
      else box(x,y,2,1,level===1?'#fff790':'#fff6b7b0');
    }
    ctx.save();
    ctx.translate(-cam,Math.round(game.lift || 0));
    const visible=x=>x>cam-35 && x<cam+515;
    if(!depth)for(const b of game.platforms)if(b.x+b.w>cam-5 && b.x<cam+485)ctx.drawImage(scenery[b.id],Math.round(b.x)-4,Math.round(b.y)-30);
    if(cam<120)drawSign(88,game.flags[0][1]);
    game.flags.forEach(([x,y],i)=>{if(i && visible(x))drawFlag(x,y,i<=game.checkpoint,t);});
    if(visible(game.goal)){
      const y=World.levels[level].ground.at(-1)[1];
      if(level===2 && game.status!=='won'){
        const x=game.goal,cy=y-70+Math.round(2*Math.sin(t*3));
        box(x-2,cy-10,4,4,ink);box(x-5,cy-7,10,3,ink);
        box(x-7,cy-5,14,10,ink);box(x-10,cy+4,20,5,ink);
        box(x-3,cy+9,6,3,ink);box(x-2,cy+9,4,2,'#ffb527');
        box(x-4,cy-6,8,2,'#fff677');box(x-6,cy-4,12,9,'#ffad18');
        box(x-5,cy-4,8,9,'#ffdd35');box(x-4,cy-3,2,6,'#fff8a9');
        box(x-9,cy+5,18,3,'#ffcb13');box(x-8,cy+5,14,1,'#fffab3');
        sparkle(x+10,cy-6,'white',2);
      }
      if(!depth)drawGoal(game.goal,y,t);
      else for(let j=0;j<15;j++){
        const angle=t*1.7+j*2.39;
        sparkle(game.goal+21*Math.cos(angle),y-27+24*Math.sin(angle),'#eaffff',j%3===0?2:1);
      }
    }
    if(!depth)for(const [x,y] of game.spikes) if(visible(x))for(let i=-1;i<=1;i++)ctx.drawImage(spike,x-4+i*8,y-13);
    for(const item of game.items){
      if(item.taken || !visible(item.x))continue;
      const x=item.x,y=item.y+Math.round(Math.sin(t*3.6+x*.06)*(item.star?3:1.5));
      if(item.star){
        if(!depth)ctx.drawImage(star,x-10,y-10,20,20);
        sparkle(x+10,y-9,'#fffef1',Math.floor(2+Math.sin(t*4)));
        sparkle(x-11,y+5,'#fff598',1);
      }else if(!depth){
        const w=Math.round(2+3*Math.abs(Math.cos(t*3.4+x*.022)));
        ctx.drawImage(coin,x-w,y-6,w*2,12);
      }
    }
    for(const e of game.enemies){
      if(e.kind!==undefined){if(visible(e.x)||e.shot>0)drawBandit(e,t);}
      else if(e.alive && visible(e.x) && (!depth || e.fly))drawEnemy(e,t);
    }
    drawHero(game,t);
    drawParticles(dt);
    ctx.restore();
  }
  return {prepare,paint,burst};
})();
