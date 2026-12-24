'use strict';

// Values are in world pixels and seconds. Y coordinates refer to the feet.
const World = (() => {
  const modes = [
    {name:'Легка', hp:5, pace:.68, color:'#71ed81'},
    {name:'Середня', hp:3, pace:1, color:'#ffce21'},
    {name:'Важка', hp:2, pace:1.32, color:'#ff6556'}
  ];
  const levels = [
    {
      name:'Plaça de la Vila',landmark:'Ратуша Сант-Селоні',
      ground:[
        [0,215,412],[458,207,250],[760,186,172],[985,214,287],
        [1332,196,186],[1568,166,135],[1752,203,260],[2078,184,184],[2326,214,326]
      ],
      shelves:[[186,162,100],[345,119,76],[527,144,99],[1050,158,88],[1174,112,92],
               [1360,99,70],[1820,145,82],[1956,105,82],[2160,130,80],[2415,159,80]],
      flags:[[1021,214],[1787,203]], stars:[[383,101],[1219,94],[1998,87]],
      // platform index, min difficulty, species (1 = flying), initial offset
      enemies:[[0,0,0,.81],[1,1,0,.6],[2,2,0,.66],[3,0,0,.73],[4,1,0,.52],
               [5,2,1,.6],[6,0,0,.68],[7,2,0,.5],[8,1,0,.43]],
      spikes:[[635,207,2],[1130,214,1],[1440,196,2],[1922,203,1],[2440,214,0]],
      goal:2565
    },
    {
      name:'Pont Trencat',landmark:'Міст через Тордеру',
      ground:[
        [0,215,288],[340,185,158],[554,218,250],[870,195,120],[1046,164,132],
        [1238,205,273],[1574,180,118,0,15],[1754,204,195],[2016,181,137],
        [2216,152,112],[2386,196,277],[2735,212,329]
      ],
      shelves:[[136,157,72],[275,109,66],[625,160,91],[759,119,74],[933,98,72],
               [1300,148,80],[1434,103,103],[1622,84,86],[1790,147,98],[2076,116,76],
               [2418,141,80],[2559,99,80],[2706,120,75],[2884,161,75]],
      flags:[[1270,205],[2422,196]],stars:[[792,101],[1485,85],[2598,81]],
      enemies:[[0,0,0,.8],[1,2,1,.51],[2,0,0,.42],[3,1,1,.68],[4,2,0,.65],[5,0,0,.64],
               [6,2,1,.5],[7,1,0,.64],[8,0,1,.58],[9,2,0,.5],[10,0,0,.69],[11,1,1,.46]],
      spikes:[[388,185,1],[710,218,0],[1092,164,2],[1388,205,1],[1824,204,0],
              [2067,181,2],[2540,196,1],[2795,212,0],[2900,212,2]],
      goal:2976
    },
    {
      name:'Sant Martí',landmark:'Церква в центрі міста',
      ground:[
        [0,211,278],[338,181,147],[547,155,95],[713,196,227],[1005,175,111,12,0],
        [1178,144,124],[1365,190,258],[1696,173,104,0,13],[1866,147,116],
        [2053,191,202],[2321,165,115,13,0],[2504,201,246],[2814,176,112],
        [2992,149,106],[3166,190,132,0,14],[3360,214,328]
      ],
      shelves:[[106,158,74],[250,116,76],[390,87,68],[752,142,80],[896,98,70],
               [1080,88,68],[1395,138,84],[1526,96,74],[1674,74,68],[2080,135,80],
               [2221,95,78],[2558,146,69],[2684,103,75],[2840,90,68],[3395,149,79]],
      flags:[[1399,190],[2539,201]],stars:[[424,69],[1563,78],[2723,85]],
      enemies:[[0,0,0,.79],[1,1,0,.56],[2,1,1,.34],[3,0,0,.69],[4,2,1,.4],[5,1,0,.49],
               [6,0,0,.65],[7,1,1,.55],[8,2,0,.6],[9,0,0,.5],[10,1,1,.7],[11,0,0,.58],
               [12,2,1,.44],[13,1,0,.66],[14,2,1,.5],[15,0,0,.53]],
      spikes:[[170,211,2],[395,181,0],[821,196,1],[1210,144,2],[1909,147,1],
              [2132,191,1],[2180,191,2],[2664,201,0],[2868,176,1],[3434,214,0],[3532,214,2]],
      goal:3600
    }
  ];
  const clamp = (n,l,h) => Math.min(h,Math.max(l,n));
  const STEP = 1/120;

  class Run {
    constructor(level, mode, onEvent = () => {}) {
      const data = levels[level];
      this.level = level;
      this.mode = mode;
      this.onEvent = onEvent;
      this.t = this.camera = this.starCount = this.coinCount = this.checkpoint = 0;
      this.status = 'playing';
      this.hp = modes[mode].hp;
      this.goal = data.goal;
      this.platforms = [...data.ground,...data.shelves].map(([x,y,w,dx=0,dy=0],i) =>
        ({x,y,w,dx,dy,x0:x,y0:y,id:i,high:i>=data.ground.length}));
      this.flags = [[50,data.ground[0][1]],...data.flags];
      this.spikes = data.spikes.filter(s=>s[2]<=mode);
      this.enemies = data.enemies.filter(e=>e[1]<=mode).map(([id,min,fly,start]) => {
        const base = this.platforms[id];
        const from = id===0 ? 150 : 28;
        const range = base.w - from - 24;
        return {base,fly,from,range,phase:clamp((base.w*start-from)/range,0,1),alive:true};
      });
      const gangs=[
        [[0,0,323],[3,0,214],[8,0,191]],
        [[0,1,242],[2,1,186],[10,1,199]],
        [[0,0,219],[3,1,178],[6,0,131],[6,1,234],[11,1,202],[15,0,172]]
      ][level];
      this.enemies=this.enemies.filter(e=>!gangs.some(([id])=>id===e.base.id));
      for(const [id,kind,offset] of gangs){
        const base=this.platforms[id];
        this.enemies.push({base,kind,alive:true,x:base.x+offset,y:base.y,home:base.x+offset,
          dir:-1,state:'watch',timer:0,shot:0,down:0});
      }
      this.items = data.stars.map(([x,y])=>({x,y,star:true}));
      for (const p of this.platforms) {
        if(p.dx || p.dy) continue;
        const end = Math.min(p.x+p.w-20,this.goal-18);
        let x = p.id === 0 ? 111 : p.x+22;
        for (let j=0; x<=end; x+=26,j++) {
          if(!p.high && (j%5===3 || j%5===4))continue;
          if (this.flags.some(([fx,fy]) => Math.abs(fx-x)<30 && p.y===fy) ||
              this.spikes.some(([sx,sy]) => Math.abs(sx-x)<21 && p.y===sy) ||
              this.items.some(it=>it.star && Math.abs(it.x-x)<25 && Math.abs(it.y-p.y)<30)) continue;
          this.items.push({x,y:p.y-18});
        }
      }
      for(let i=1;i<data.ground.length;i++){
        const [left,y,width]=data.ground[i-1], [right,nextY]=data.ground[i];
        const gap=right-left-width;
        if(gap<45 || gap>94)continue;
        const x=left+width+Math.floor(gap/2);
        const crest=Math.min(y,nextY)-54;
        if(data.shelves.some(([sx,sy,sw])=>x>sx-38 && x<sx+sw+38 && Math.abs(crest-sy)<44))continue;
        for(const offset of [-22,0,22])this.items.push({x:x+offset,y:crest+(offset?9:0)});
      }
      this.coins = this.items.length - 3;
      this.spawn();
      this.moveObjects(0);
    }
    spawn() {
      const [x,y] = this.flags[this.checkpoint];
      const support = this.platforms.find(b=>b.y===y && x>=b.x && x<b.x+b.w);
      this.hero = {x,y,vx:0,vy:0,dir:1,ground:support,grace:.105,buffer:0,inv:0,run:0,land:0};
    }
    bandit(e,dt){
      const h=this.hero, pace=modes[this.mode].pace;
      const dx=h.x-e.x;
      if(e.shot>0){
        e.ball+=e.aim*dt*(87+48*pace);
        e.shot-=dt;
        if(e.ball<e.base.x || e.ball>e.base.x+e.base.w)e.shot=0;
      }
      e.timer-=dt;
      if(e.state==='watch'){
        e.dir=dx<0?-1:1;
        if(Math.abs(dx)<(e.kind?143:121) && Math.abs(h.y-e.y)<80 && h.x>=e.base.x+12){
          e.state='warn';e.timer=.54-.12*pace;
        }
      }else if(e.state==='warn' && e.timer<=0){
        if(e.kind){
          e.shot=1.2;e.aim=e.dir;e.ball=e.x+e.dir*11;
          e.state='rest';e.timer=1.35;
        }else{e.state='dash';e.timer=.49;}
      }else if(e.state==='dash'){
        e.x=clamp(e.x+dt*e.dir*(96+56*pace),e.base.x+17,e.base.x+e.base.w-17);
        if(e.timer<=0){e.state='rest';e.timer=.84;}
      }else if(e.state==='rest' && e.timer<=0){
        e.state='watch';
      }
    }
    moveObjects(dt) {
      for (const b of this.platforms) {
        if (!b.dx && !b.dy) continue;
        const old = b.x;
        const f = Math.sin(this.t*2+b.id);
        b.x = b.x0+b.dx*f;
        b.y = b.y0+b.dy*f;
        if (this.hero.ground===b) {
          this.hero.x += b.x-old;
          this.hero.y = b.y;
        }
      }
      for (const e of this.enemies) {
        if(!e.alive) continue;
        if(e.kind!==undefined){this.bandit(e,dt);continue;}
        e.phase = (e.phase + (e.fly ? 47:32)*modes[this.mode].pace*dt/e.range)%2;
        e.x = e.base.x+e.from+e.range*(1-Math.abs(e.phase-1));
        e.y = e.base.y-(e.fly ? 39+Math.sin(this.t*4+e.base.id)*11 : 0);
      }
    }
    damage(fell) {
      const h = this.hero;
      if (!fell && h.inv>0) return;
      this.hp--;
      this.onEvent('hurt',h.x,h.y-14);
      if(this.hp<=0){this.status='lost';return;}
      if(fell) {
        this.spawn();
        this.hero.inv = 1.5;
        this.camera = Math.max(0,this.hero.x-105);
      } else {
        h.vy=-206;h.vx=-88*h.dir;h.ground=null;h.inv=1.6;
      }
    }
    step(direction,jump,dt=STEP) {
      if(this.status!=='playing')return;
      this.t+=dt;
      this.moveObjects(dt);
      const h = this.hero;
      h.inv=Math.max(0,h.inv-dt);
      h.land=Math.max(0,h.land-dt);
      h.buffer=jump ? .14 : Math.max(0,h.buffer-dt);
      h.grace=h.ground ? .105 : Math.max(0,h.grace-dt);
      if(h.buffer>0 && h.grace>0){
        h.ground=null;h.grace=h.buffer=0;h.vy=-306;
        this.onEvent('jump',h.x,h.y);
      }
      if(direction) h.dir=direction;
      const acc = h.ground ? 1360 : 926;
      h.vx+=clamp(direction*152-h.vx,-acc*dt,acc*dt);
      h.x=clamp(h.x+h.vx*dt,10,this.goal+30);
      if(h.ground) h.run+=Math.abs(h.vx)*dt;
      const oldY=h.y, grounded=h.ground;
      h.vy=Math.min(440,h.vy+712*dt);
      h.y+=h.vy*dt;
      h.ground=null;
      if(h.vy>=0) for(const b of this.platforms){
        if(h.x+6<=b.x || h.x-6>=b.x+b.w || oldY>b.y+.4 || h.y<b.y) continue;
        if(!grounded && h.vy>118){h.land=.09;this.onEvent('land',h.x,h.y);}
        h.y=b.y;h.vy=0;h.ground=b;
      }
      this.camera+= (clamp(h.x-166,0,this.goal+87-480)-this.camera)*(1-Math.exp(-dt*7));
      if(h.y>302){this.damage(true);return;}
      for (const it of this.items) {
        if(!it.taken && Math.abs(it.x-h.x)<(it.star?16:13) && it.y>h.y-35 && it.y<h.y+7){
          it.taken=true;
          if(it.star) this.starCount++; else this.coinCount++;
          this.onEvent(it.star?'star':'coin',it.x,it.y);
        }
      }
      for(let i=this.checkpoint+1;i<this.flags.length;i++) {
        const [x,y]=this.flags[i];
        if(h.x>=x && h.y<=y+2) {
          this.checkpoint=i;this.onEvent('flag',x,y-32);
        }
      }
      for(const e of this.enemies){
        if(!e.alive)continue;
        if(e.shot>0 && Math.abs(h.x-e.ball)<11 && h.y>e.y-16 && h.y<e.y+20){
          e.shot=0;this.damage(false);
        }
        const height=e.kind===undefined?17:31;
        if(Math.abs(h.x-e.x)>16 || h.y<e.y-height || h.y-27>=e.y) continue;
        if(h.vy>0 && oldY<=e.y-height+8){
          e.down=this.t;
          h.vy=-232;h.ground=null;e.alive=false;this.onEvent('stomp',e.x,e.y-8);
        } else this.damage(false);
      }
      for(const [x,y] of this.spikes) {
        if(Math.abs(x-h.x)<16 && h.y>y-11 && h.y-25<y) this.damage(false);
      }
      if(this.status==='playing' && h.x>=this.goal-7 && h.y<=this.platforms[levels[this.level].ground.length-1].y+2){
        this.status='won';this.onEvent('win',h.x,h.y-22);
      }
    }
  }
  return {levels,modes,Run,STEP};
})();
if(typeof module!=='undefined') module.exports = World;
