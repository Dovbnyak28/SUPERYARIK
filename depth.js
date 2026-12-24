'use strict';

// Perspective geometry shares the z = 0 play plane with the platform physics.
// A separate transparent layer keeps the illustrated character readable even
// while jumping through a one-way platform.
const Depth = (() => {
  const palettes=[
    {top:0x9fda42,rim:0xc9f45a,edge:0x50872d,soil:0x543442,stone:[0x884a47,0x71404a,0x93585a,0xa05f50],
      bush:0x287048,bright:0x72a939,fog:0x88cbed,sky:0xfff6df,sun:0xffe6c1},
    {top:0x41dabc,rim:0x85ffdc,edge:0x11818a,soil:0x241939,stone:[0x523c73,0x473369,0x624681,0x392859],
      bush:0x134366,bright:0x127982,fog:0x6379da,sky:0xcce2ff,sun:0xb1e5ff},
    {top:0xffa45b,rim:0xffdb7a,edge:0xc65843,soil:0x42223e,stone:[0x834666,0x623760,0x985373,0x784164],
      bush:0x632859,bright:0xbd5050,fog:0xfa95a1,sky:0xffdeee,sun:0xffce94}
  ];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const {sin,cos,PI}=Math;
  const screen=document.querySelector('#screen');
  let renderer,T,scene,camera,layer,level,palette,assets;
  let terrain=[],items=[],enemies=[],lanterns=[],rings=[],shadow,goalLight,seed,failed=false;
  const rand=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
  const pick=a=>a[Math.floor(rand()*a.length)];

  function start(){
    if(failed || !window.THREE)return false;
    if(renderer)return true;
    try{
      T=window.THREE;
      layer=document.createElement('canvas');
      layer.className='depth-layer';layer.setAttribute('aria-hidden','true');
      const options={alpha:true,antialias:true,powerPreference:'high-performance'};
      const context=layer.getContext('webgl2',options);
      if(!context){failed=true;return false;}
      renderer=new T.WebGLRenderer({...options,canvas:layer,context});
      renderer.setSize(1200,675,false);
      renderer.setClearColor(0,0);
      layer.addEventListener('webglcontextlost',()=>{failed=true;layer.hidden=true;});
      screen.before(layer);
      camera=new T.PerspectiveCamera(2*Math.atan(135/560)*180/PI,16/9,1,1600);
      return true;
    } catch {failed=true;return false;}
  }
  function keep(res){assets.add(res);return res;}
  function material(color,shine=false){
    return keep(shine ? new T.MeshPhongMaterial({color,specular:0xffe5b3,shininess:27,flatShading:true}):
      new T.MeshLambertMaterial({color,flatShading:true}));
  }
  function mesh(parent,geometry,mat,x=0,y=0,z=0){
    const m=new T.Mesh(geometry,mat);
    m.position.set(x,y,z);parent.add(m);return m;
  }
  function group(parent,x=0,y=0,z=0){
    const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
  }
  function shadeTexture(){
    const tex=document.createElement('canvas');tex.width=tex.height=96;
    const g=tex.getContext('2d'),fade=g.createRadialGradient(48,48,0,48,48,48);
    fade.addColorStop(0,'#fff');fade.addColorStop(.24,'#ffffffaa');
    fade.addColorStop(.61,'#ffffff35');fade.addColorStop(1,'#ffffff00');
    g.fillStyle=fade;g.fillRect(0,0,96,96);
    return keep(new T.CanvasTexture(tex));
  }
  function glow(parent,x,y,z,size,color,intensity=.65){
    const s=new T.Sprite(keep(new T.SpriteMaterial({map:radial,color,transparent:true,
      opacity:intensity,blending:T.AdditiveBlending,depthWrite:false})));
    s.position.set(x,y,z);s.scale.set(size,size,1);parent.add(s);return s;
  }
  let cube,stone,leaves,glass,radial,shadowMat,plane;
  // Batch masonry, turf, flowers and bushes by material and geometry.
  function batch(parent,geometry,mat){
    const entries=[];
    return {
      add(x,y,z,w,h,d,c,rot=0){
        entries.push([x,y,z,w,h,d,c,rot]);
      },
      finish(){
        if(!entries.length)return;
        const instances=keep(new T.InstancedMesh(geometry,mat,entries.length)),unit=new T.Object3D();
        entries.forEach(([x,y,z,w,h,d,col,rot],i)=>{
          unit.position.set(x,y,z);unit.scale.set(w,h,d);unit.rotation.z=rot;
          unit.updateMatrix();instances.setMatrixAt(i,unit.matrix);instances.setColorAt(i,new T.Color(col));
        });
        parent.add(instances);
      }
    };
  }
  function ground(b){
    const p=palette,root=group(scene,b.x,-b.y),w=b.w;
    const floating=b.high||b.dx||b.dy;
    const height=floating?19:365-b.y;
    const blocks=batch(root,cube,stone);
    const add=blocks.add;
    add(w/2,-height/2-3,0,w-2,height,26,p.soil);
    for(let y=7;y<height;y+=11){
      for(let x=1;x<w-1;){
        let size=Math.min(w-1-x,12+Math.floor(rand()*14));
        if(w-x-size<6)size=w-x-1;
        if(size<1)break;
        const h=Math.min(height+2-y,10);
        add(x+size/2,-y-h/2,13,size-.75,h,1+rand()*2.6,pick(p.stone));
        if(rand()>.36)add(x+size/2,-y-.6,14,size-.8,.9,1.3,p.stone[3]);
        x+=size;
      }
    }
    add(w/2,-4.5,0,w+1,5,30,p.edge);
    add(w/2,-1.62,0,w+2,3.2,32,p.top);
    add(w/2,-.68,16.2,w+2,1.32,1,p.rim);
    for(let x=2;x<w-1;x+=4){
      const size=rand()*4+1;
      add(x,-2-size*.5,16,4.2,size,1.4,rand()<.52?p.top:p.edge);
      if(rand()<.19)add(x,-7,15.2,1.6,6+rand()*8,1.4,p.edge);
      if(rand()<.5)add(x,.08,4+rand()*10,2+rand()*3,.2,1+rand()*3,rand()>.5?p.top:p.rim);
    }
    for(let x=4;x<w-3;x+=5+rand()*9){
      const z=-8-rand()*6;
      add(x,1.5,z,1.4,3.5+rand()*3,1.2,p.edge,.35);
      add(x+2,1.6,z,1.2,4,1.1,p.rim,-.4);
      if(rand()<.34){
        const h=4+rand()*6;
        add(x,h*.5,z,1,h,1,p.edge);
        if(level===1){
          add(x,h,z,6,2.4,4,0x26ffff);add(x,h+1.6,z,3.6,1.6,3,0x97fffe);
        }else{
          const color=rand()<.7?0xfffddc:0xff7c58;
          add(x,h,z,4.8,1.6,1.5,color);add(x,h,z,1.6,4.8,1.5,color);
          add(x,h,z+1,1.7,1.7,1,0xffb000);
        }
      }
    }
    if(b.dx||b.dy){
      add(w/2,-15,15.6,w-9,1.5,1.1,0x89ffff);
      add(w/2,-20,0,w*.7,2,20,0x43b2ff);
      glow(root,w/2,-21,0,40,0x3efaff,.54);
    }
    blocks.finish();
    return {root,b};
  }
  function scenery(game){
    const p=palette;
    const clumps=batch(scene,leaves,stone), posts=batch(scene,cube,stone);
    for(let x=-260;x<game.goal+420;x+=24+rand()*29){
      const y=-284+rand()*26, z=-74-rand()*48;
      for(let i=0;i<5;i++){
        const d=12+rand()*15;
        const bx=x+rand()*26,by=y+rand()*21,bz=z+rand()*12;
        clumps.add(bx,by-26,bz,d,58,d,p.bush);
        clumps.add(bx,by+10,bz,d,d*.9,d,rand()>.57?p.bush:p.bright,rand()*.45);
        clumps.add(bx+7,by+11,bz+12,d*.65,d*.75,d*.69,p.bush);
      }
    }
    // A row of period street lamps stands well behind the play plane.
    for(let x=-52;x<game.goal+200;x+=295+rand()*135){
      const z=-104,y=-176-rand()*23;
      const shade=level===1?0x302452:0x363048;
      posts.add(x,y-54,z,3,112,3,shade);
      posts.add(x,y-22,z,5,2,5,0x997442);
      posts.add(x,y-5,z,10,2,10,shade);
      posts.add(x,y+7,z,12,2,12,shade);
      posts.add(x,y+9,z,7,3,7,shade);
      posts.add(x,y+12,z,2,4,2,shade);
      posts.add(x-4,y+1,z+4,1.3,12,1,shade);posts.add(x+4,y+1,z+4,1.3,12,1,shade);
      const lantern=mesh(scene,cube,glass,x,y+1,z);lantern.scale.set(8,11,8);
      lanterns.push(glow(scene,x,y+1,z+7,level===0?28:58,0xffbe4c));
    }
    posts.finish();clumps.finish();

    const spikes=batch(scene,keep(new T.ConeGeometry(1,1,5)),material(0xffffff,true));
    const bases=batch(scene,cube,stone);
    for(const [x,y] of game.spikes){
      bases.add(x,-y-1,2,26,3,13,0x681b39);
      for(const z of [-3,4])for(let i=-1;i<=1;i++)spikes.add(x+8*i,6.6-y,z,4.9,13,4.4,z>0?0xff475b:0xc42260);
    }
    spikes.finish();bases.finish();
  }
  function treasures(game){
    const metal=material(0xffac12,true),bright=material(0xffdf2d,true);
    metal.emissive.setHex(0x9d5404);bright.emissive.setHex(0xc5850b);
    const bevel=material(0xffc634,true);
    const disc=keep(new T.CylinderGeometry(5.5,5.5,1.8,16));
    const rim=keep(new T.TorusGeometry(5,.69,5,16));
    const diamond=keep(new T.OctahedronGeometry(1));
    const outline=new T.Shape();
    for(let i=0;i<10;i++){
      const angle=PI*.5+PI*i/5,r=i%2?5.4:10.4;
      if(i)outline.lineTo(r*cos(angle),r*sin(angle));
      else outline.moveTo(r*cos(angle),r*sin(angle));
    }
    outline.closePath();
    const star=keep(new T.ExtrudeGeometry(outline,{depth:2.5,bevelSize:1.05,bevelThickness:1.05,bevelSegments:1}));
    star.translate(0,0,-1.25);
    for(const item of game.items){
      const root=group(scene,item.x,-item.y,0);
      if(item.star){
        mesh(root,star,[bright,metal]);
        glow(root,0,0,-1,50,0xffc42a,.7);
      }else{
        mesh(root,disc,metal).rotation.x=PI/2;
        for(const z of [-1,1]){
          mesh(root,rim,bevel,0,0,z);
          mesh(root,diamond,bright,0,0,z).scale.set(2.1,3.7,1.35);
        }
      }
      items.push({root,item});
    }
  }
  function contact(parent){
    const s=mesh(parent,plane,shadowMat);
    s.rotation.x=-PI/2;
    return s;
  }
  function foes(game){
    const body=keep(new T.SphereGeometry(1,14,9,0,2*PI,0,PI*.55));
    const black=material(0x281632),jelly=material(0xff315f,true);
    const white=material(0xfff6da);
    for(const e of game.enemies){
      if(e.fly || e.kind!==undefined)continue;
      const base=group(scene),root=group(base);
      const s=contact(base);s.position.y=.17;s.scale.set(28,14,1);
      mesh(root,body,jelly,0,1.2,0).scale.set(10,12.5,8);
      for(const d of [-1,1]){
        mesh(root,cube,white,3.8*d,7.3,6.5).scale.set(4.5,4,1.2);
        mesh(root,cube,black,3.1*d,7,7.2).scale.set(2.4,3.3,1);
        const brow=mesh(root,cube,black,3.6*d,9.3,7.4);
        brow.scale.set(5.7,1.5,1);brow.rotation.z=.35*d;
      }
      mesh(root,cube,black,0,4.2,7.8).scale.set(3.2,1.3,1);
      enemies.push({root,base,e});
    }
  }
  function portal(game){
    const y=World.levels[level].ground.at(-1)[1];
    const center=group(scene,game.goal,27-y,-5);
    const metal=material(0x9c6ced,true);
    const neon=keep(new T.MeshBasicMaterial({color:0x99fcff}));
    const ring=keep(new T.TorusGeometry(1,.086,6,24));
    for(let i=0;i<3;i++){
      const r=mesh(center,ring,i===0?metal:neon,0,0,i*1.6);
      rings.push(r);
    }
    goalLight=glow(center,0,0,1,97,0x6cf8ff,.98);
    const core=mesh(center,keep(new T.CircleGeometry(1,30)),keep(new T.MeshBasicMaterial({color:0x138deb})),0,0,-2);
    core.scale.set(19,27,1);
    shadow=contact(scene);
  }

  function build(game){
    if(!start())return false;
    if(assets)for(const res of assets)res.dispose();
    assets=new Set();
    level=game.level;seed=7919+level;
    items=[];lanterns=[];enemies=[];rings=[];
    palette=palettes[level];scene=new T.Scene();
    scene.fog=new T.Fog(palette.fog,568,860);
    scene.add(new T.HemisphereLight(palette.sky,0x866594,1.66));
    const sun=new T.DirectionalLight(palette.sun,2.12);
    sun.position.set(-135,210,120);scene.add(sun);
    const rim=new T.DirectionalLight(level===1?0x43dcff:0xadcfff,1.22);
    rim.position.set(45,76,-90);scene.add(rim);
    cube=keep(new T.BoxGeometry());leaves=keep(new T.IcosahedronGeometry(1));
    plane=keep(new T.PlaneGeometry());stone=material(0xffffff);
    glass=keep(new T.MeshBasicMaterial({color:0xffedb5}));
    radial=shadeTexture();
    shadowMat=keep(new T.MeshBasicMaterial({color:0x211032,transparent:true,opacity:.83,map:radial,depthWrite:false}));
    terrain=game.platforms.map(ground);
    scenery(game);treasures(game);foes(game);portal(game);
    return true;
  }
  function render(game){
    if(failed)return false;
    const t=game.t,cam=game.camera,hero=game.hero, lift=game.lift||0;
    camera.position.set(cam+240,70,560);
    // Off-axis frustum: true depth for the side walls but no distortion on z=0.
    camera.setViewOffset(480,270,0,205-lift,480,270);
    let floor=Infinity;
    for(const {root,b} of terrain){
      root.visible=b.x+b.w>cam-18 && b.x<cam+498;
      root.position.set(b.x,-b.y,0);
      if(hero.x>=b.x && hero.x<=b.x+b.w && b.y>=hero.y-.5)floor=Math.min(floor,b.y);
    }
    shadow.visible=floor<hero.y+93;
    if(shadow.visible){
      shadow.position.set(hero.x,.35-floor,0);
      const k=1-(floor-hero.y)*.0065;
      shadow.scale.set(33*k,14*k,1);
    }
    for(const {root,item} of items){
      root.visible=!item.taken && item.x>cam-28 && item.x<cam+508;
      if(!root.visible)continue;
      const phase=t*3.6+item.x*.06;
      root.position.y=-item.y-sin(phase)*(item.star?3:1.5);
      root.rotation.y=item.star?sin(t*2.7)*.56:(reduced?.38:t*3.4+item.x*.022);
      root.rotation.z=item.star?.15*sin(t*3):.14;
    }
    for(const {root,base,e} of enemies){
      base.position.set(e.x,-e.y,0);
      base.visible=e.alive && e.x>cam-20 && e.x<cam+500;
      root.scale.y=1+.09*sin(t*7+e.base.id);
      root.rotation.y=.27*sin(t*3+e.base.id);
    }
    for(const l of lanterns)l.material.opacity=(level===0?.34:.9)+.07*sin(t*4+l.position.x);
    rings.forEach((r,i)=>{
      const radius=23-i*2.5;
      r.scale.set(radius,radius*1.24,13);
      r.rotation.y=(i===0?0:sin(t*3+i*1.1)*.52);
      r.rotation.z=.08*cos(t*2+i);
    });
    goalLight.material.opacity=.85+.14*sin(t*4);
    renderer.render(scene,camera);
    return true;
  }
  return {build,render};
})();
