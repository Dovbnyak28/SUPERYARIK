'use strict';

// Each row is a bitmap, with the most significant bit at the left.
const Type = (() => {
  const alphabet = {
    'Г':[63,63,48,48,48,48,48,48,48], 'Р':[62,63,51,51,63,62,48,48,48],
    'А':[30,63,51,51,51,63,63,51,51], 'Т':[63,63,12,12,12,12,12,12,12],
    'И':[99,99,103,103,111,123,115,99,99], 'Я':[63,63,51,51,63,31,27,51,51],
    'С':[30,63,51,48,48,48,51,63,30], 'Л':[31,31,27,27,27,27,27,59,51],
    'В':[62,63,51,51,62,51,51,63,62],
    'к':[0,0,51,51,54,60,54,51,51], 'е':[0,0,30,51,51,63,48,51,30],
    'о':[0,0,30,51,51,51,51,51,30], 'р':[0,0,62,51,51,51,51,51,62,48,48],
    'д':[0,0,62,54,54,54,54,54,127,99],
    'и':[0,0,51,51,55,63,59,51,51], 'в':[0,0,62,51,51,62,51,51,62],
    'і':[3,0,3,3,3,3,3,3,3], 'н':[0,0,51,51,51,63,51,51,51],
    'г':[0,0,31,24,24,24,24,24,24], 'а':[0,0,30,51,3,31,51,51,31],
    'т':[0,0,63,63,12,12,12,12,12], 'я':[0,0,31,51,51,31,27,51,51],
    'з':[0,0,30,51,3,14,3,51,30], 'ж':[0,0,219,219,126,60,126,219,219],
    'л':[0,0,31,27,27,27,27,27,51], ' ':''
  };
  function word(label) {
    let x = 0, path = '';
    for (const ch of label) {
      const glyph = alphabet[ch];
      if (!glyph) { x += 3; continue; }
      const w = Math.ceil(Math.log2(Math.max(...glyph) + 1));
      glyph.forEach((bits, y) => {
        for (let j = 0; j < w; j++)
          if (bits & (1 << (w-j-1))) path += 'M'+(x+j)+' '+y+'h1v1h-1Z';
      });
      x += w+1;
    }
    return '<span class="sr">'+label+'</span><svg aria-hidden="true" viewBox="0 0 '+(x-1)+' 9" fill="currentColor"><path d="'+path+'"/></svg>';
  }

  const paths = {
    left: 'M10 1h3v3h-2v2H9v2H7v1h2v2h2v2h2v3h-3v-1H8v-2H6v-2H4V9H2V7h2V5h2V3h2V1Z',
    play: 'M2 0h3v1h2v1h2v2h2v1h2v2h2v2h-2v2h-2v1H9v2H7v1H5v1H2z',
    pause: 'M2 1h5v14H2zM9 1h5v14H9Z',
    close: 'M2 1h2v2h2v2h4V3h2V1h2v1h1v2h-2v2h-2v4h2v2h2v2h-1v1h-2v-2h-2v-2H6v2H4v2H2v-1H1v-2h2v-2h2V6H3V4H1V2h1Z',
    expand: 'M0 1h6v2H2v4H0ZM10 1h6v6h-2V3h-4ZM0 9h2v4h4v2H0ZM14 9h2v6h-6v-2h4Z',
    shrink: 'M4 1h2v6H0V5h4ZM10 1h2v4h4v2h-6ZM0 9h6v6H4v-4H0ZM10 9h6v2h-4v4h-2Z',
    sound: 'M0 5h3V4h1V3h1V2h1V1h2v14H6v-1H5v-1H4v-1H3v-1H0ZM10 5h1v1h1v4h-1v1h-1ZM12 2h1v1h1v1h1v2h1v4h-1v2h-1v1h-1v1h-1v-2h1v-2h1V6h-1V4h-1Z',
    mute: 'M0 5h3V4h1V3h1V2h1V1h2v14H6v-1H5v-1H4v-1H3v-1H0ZM10 5h2v2h2V5h2v2h-1v2h1v2h-2V9h-2v2h-2V9h1V7h-1Z'
  };
  const sprites = {
    cup:[
      '...yyyyyyyyyy...','...ywwyyyyyyo...','.yyyywyyyyyyooy.','.y.yywyyyyyyo.y.',
      '.y.yywyyyyyyo.y.','.oyoyyyyyyyyooy.','..oooyyyyyyooo..','....oyyyyyyo....',
      '.....ooyyoo.....','.......yy.......','.......yo.......','......oyyo......',
      '....yyyyyyyy....','...ywwyyyyyyo...','...oooooooooo...'],
    pad:[
      '................','................','..wwwww..wwwww..','.wwwwwwwwwwwwww.',
      '.wwwbwwwwwwwyww.','wwwbbbwwwwyooyww','wwbbbbbwwwoyyoww','wwwbbbwwwywwwwww',
      'wwwwbwwwyoowwwww','wwwwwwwwwywwwwww','wwwwwwwccwwwwwww','wwwwcc....ccwwww',
      'wwwc........cwww','.cc..........cc.'],
    map:[
      '.....ww.........','...wwgw....wwww.','.wwgggw..wwgcyw.','wyygcywwwggccyw.',
      'wyycyywgyygccyw.','wyccyywyyyrrryw.','wyccygwygyrrryw.','wccgggwgyyyryyw.',
      'wccgyywgyyyygyw.','wcyyyywygcgwwwy.','wyygggwggccw....','wgggwwwyccw.....',
      'www....www......'],
    heart:[
      '..rrr....rrr..','.rpppr..rpppr.','rpwwprrrpprrrr','rpwprrrrrrrrrr','rprrrrrrrrrrrd',
      'rrrrrrrrrrrrrd','.rrrrrrrrrrrd.','..rrrrrrrrrd..','...rrrrrrrd...','....rrrrrd....','.....rrrd.....','......rd......'],
    coin:[
      '....oooo....','..ooyyyyoo..','.oyywwwwyyo.','.oywyyyyyyo.','oywyyooyyyyo','oywyyooyyyyo',
      'oywyyooyyyyo','oyyyyooyyyyo','oyyyyooyyyyo','ooyyyooyyyoo','.oyyyyyyyoo.','.ooyyyyyyoo.','..ooyyyyoo..','....oooo....']
  };
  const color = {w:'#fffdf0',y:'#ffda2d',o:'#ff8c17',b:'#1c2a52',c:'#65cff9',g:'#62e681',r:'#ff4145',p:'#ff9993',d:'#af274f'};
  function pixels(rows, colors) {
    const shapes = {};
    rows.forEach((row,y) => [...row].forEach((key,x) => {
      if (colors[key]) shapes[key] = (shapes[key] || '')+'M'+x+' '+y+'h1v1h-1Z';
    }));
    return Object.entries(shapes).map(([k,v])=>'<path fill="'+colors[k]+'" d="'+v+'"/>').join('');
  }
  function icon(name) {
    if (name==='star') return '<img src="assets/star.svg" alt="">';
    const rows = sprites[name];
    const id = name==='right' || name==='up' ? 'left' : name;
    const view = rows ? '0 0 '+rows[0].length+' '+rows.length : '0 0 16 16';
    const content = rows ? pixels(rows,color) : '<path fill="currentColor" d="'+paths[id]+'"/>';
    return '<svg aria-hidden="true" viewBox="'+view+'">'+content+'</svg>';
  }
  function render(root) {
    root.querySelectorAll('[data-type]').forEach(node => { node.innerHTML = word(node.textContent); });
    root.querySelectorAll('[data-icon]').forEach(node => { node.innerHTML = icon(node.dataset.icon); });
  }
  return {word,icon,render};
})();
