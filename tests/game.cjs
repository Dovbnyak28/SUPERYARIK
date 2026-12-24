const {Run,levels,modes}=require('../world.js');
const {test}=require('node:test');
const assert=require('node:assert/strict');
for(const level of [0,1]){
  test(['Ривок Герасіона','Вогняна куля Ростара'][level],()=>{
    const g=new Run(level,1);
    const e=g.enemies.find(enemy=>enemy.kind===level);
    const states=new Set();
    for(let i=0;i<290;i++){
      g.step(g.hero.x<(level===1?116:245)?1:0,false);
      states.add(e.state);
      if(e.shot>0)states.add('shot');
    }
    assert.ok(states.has('warn'));
    assert.ok(states.has(level?'shot':'dash'));
    assert.equal(g.hp,2);
  });
}

// Hold right and jump on the listed simulation ticks. No state modifications.
const routes=[
  [
    [0,0,112,192,288,400,528,640,768,848,928,1120,1216,1328,1440,1536,1696,1824,1904],
    [0,0,112,192,288,400,528,640,768,848,944,1088,1216,1328,1440,1536,1696,1824,1904],
    [0,0,112,192,288,464,592,720,816,944,1088,1312,1440,1536,1696,1824,1904]
  ],[
    [0,16,112,192,320,448,528,624,720,848,976,1056,1136,1296,1440,1568,1680,1776,1904,2000,2112,2256],
    [0,16,112,192,320,448,528,624,720,896,1024,1120,1264,1376,1456,1632,1728,1856,1936,2032,2144,2272],
    [80,16,112,192,320,448,528,624,736,960,1040,1120,1296,1440,1568,1728,1856,1936,2032,2144,2272]
  ],[
    [0,0,96,192,288,416,544,624,704,832,928,1056,1136,1232,1328,1472,1600,1680,1904,2016,2112,2256,2368,2528,2656,2768],
    [0,0,84,192,288,468,600,720,828,972,1092,1188,1404,1500,1620,1728,1860,1980,2052,2136,2268,2520,2652],
    [240,0,84,192,288,468,600,696,864,996,1104,1200,1332,1548,1656,1740,1896,2004,2112,2244,2556,2652,2784]
  ]
];
for(const [level,data] of levels.entries())for(const [mode,config] of modes.entries()){
  test(data.name+' / '+config.name,()=>{
    const [wait,...jumps]=routes[level][mode];
    const g=new Run(level,mode);
    for(let i=0;i<wait;i++)g.step(0,false);
    for(let i=0;i<4000;i++)g.step(1,jumps.includes(i));
    assert.equal(g.status,'won');
    assert.equal(g.starCount,3);
    assert.ok(g.coinCount>0);
    assert.equal(g.checkpoint,2);
    assert.equal(g.hp,config.hp);
  });
}
test('Після падіння зберігаються зірки та контрольна точка',()=>{
  const g=new Run(0,0);
  const jumps=routes[0][0].slice(1);
  for(let i=0;i<820;i++)g.step(1,jumps.includes(i));
  assert.equal(g.checkpoint,1);
  const stars=g.starCount, coins=g.coinCount;
  for(let i=0;g.hero.x>1040 && i<1000;i++)g.step(1,false);
  assert.equal(g.hero.x,g.flags[1][0]);
  assert.ok(g.starCount>=stars && g.coinCount>=coins);
  assert.ok(g.hp>0 && g.hp<5);
});
test('Вичерпані життя зупиняють гру',()=>{
  const g=new Run(0,2);
  for(let i=0;i<3000;i++)g.step(1,false);
  assert.equal(g.status,'lost');
  assert.equal(g.hp,0);
  const time=g.t;
  g.step(1,true);
  assert.equal(g.t,time);
});
