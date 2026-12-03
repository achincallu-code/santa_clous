(() => {
  "use strict";
  const canvas = document.getElementById("world"), ctx = canvas.getContext("2d",{alpha:false});
  const wrap = document.getElementById("worldWrap");
  let W=0,H=0,DPR=1,last=0,elapsed=0,raf=0;
  const initialZoom=window.innerWidth>980?1.18:.7;
  const camera={x:0,y:0,zoom:initialZoom,zoomTarget:initialZoom};
  const keys=new Set();
  const player={x:0,y:35,dir:0,walk:0,speed:2.15};
  let snow=[],motes=[],footprints=[],footstepTimer=0,footstepSide=1,weather="snow",sound=false,travel=null;
  let pointer={x:-100,y:-100},drag=null,toastTimer=null,activeZone="square",hoverTarget=null,discovered=new Set(["square"]);
  const places={
    square:{title:"Plaza de los deseos",emoji:"⌂",desc:"El corazón del pueblo está iluminado por un árbol gigantesco. Las familias se reúnen aquí para cantar villancicos, compartir chocolate y pedir deseos.",quote:"✧ Cada luz guarda un deseo de Navidad ✧",x:0,y:20,zone:"PLAZA DE LOS DESEOS"},
    bakery:{title:"Panadería de Noel",emoji:"✣",desc:"Noel hornea galletas de jengibre, pan dulce y tartas de manzana. El olor a canela se extiende por toda la calle.",quote:"✧ Una galleta caliente siempre alegra el corazón ✧",x:-245,y:-130,zone:"PANADERÍA DE NOEL"},
    toyshop:{title:"Taller de juguetes",emoji:"⚒",desc:"Los artesanos trabajan sin parar preparando sorpresas. Hay trenes de madera, ositos, muñecas y regalos envueltos con enormes moños.",quote:"✧ Aquí los sueños se convierten en regalos ✧",x:338,y:-215,zone:"TALLER DE JUGUETES"},
    forest:{title:"Bosque de los renos",emoji:"♧",desc:"Entre pinos cubiertos de nieve descansan los renos de Santa. Rodolfo está practicando para guiar el trineo durante la gran noche.",quote:"✧ Sigue las huellas y encontrarás magia ✧",x:385,y:210,zone:"BOSQUE DE LOS RENOS"},
    post:{title:"Correo del Polo Norte",emoji:"✉",desc:"Las cartas y los deseos viajan desde esta pequeña oficina hasta el Polo Norte. Puedes escribir un mensaje especial para alguien que quieras.",quote:"✧ Los mejores deseos siempre encuentran su camino ✧",x:-380,y:175,zone:"CORREO DEL POLO NORTE"},
    lake:{title:"Lago congelado",emoji:"❄",desc:"El lago está cubierto por una capa de hielo brillante. Por la noche refleja las luces del pueblo y parece un cielo lleno de estrellas.",quote:"✧ Que nunca falten motivos para sonreír ✧",x:120,y:365,zone:"LAGO CONGELADO"}
  };
  const props=[
    {type:"santa",x:202,y:-79,s:1.15},{type:"bakery",x:-245,y:-130,s:1.05},
    {type:"toyshop",x:338,y:-215,s:1.05},{type:"post",x:-380,y:175,s:.95},
    {type:"inn",x:479,y:63,s:.95},{type:"workshop",x:193,y:382,s:1},
    {type:"townhall",x:-40,y:200,s:1},{type:"house",x:377,y:294,s:.9,variant:0},
    {type:"house",x:117,y:-512,s:.85,variant:1},{type:"tree",x:-470,y:-250,s:1.1},{type:"tree",x:-390,y:-300,s:.9},
    {type:"tree",x:350,y:-285,s:1.1},{type:"tree",x:455,y:-230,s:.8},{type:"tree",x:385,y:210,s:1.2},
    {type:"tree",x:475,y:270,s:.9},{type:"tree",x:-470,y:290,s:1},{type:"tree",x:-300,y:380,s:.8},
    {type:"tree",x:250,y:420,s:1},{type:"tree",x:-130,y:-360,s:.8},
    {type:"lake",x:120,y:365,s:1}
  ];
  const buildingCards={
    santa:{theme:"theme-santa-house",kicker:"RESIDENCIA DE SANTA CLAUS",title:"La casa de Santa",emoji:"✧",desc:"Tras las ventanas doradas, Santa y la señora Claus preparan la víspera entre mapas antiguos, cartas y el aroma del chocolate especiado.",quote:"Cada regalo comienza con un deseo.",zone:"CASA DE SANTA",placeId:"square"},
    bakery:{theme:"theme-bakery",kicker:"MENÚ DE TEMPORADA · HORNO DE LEÑA",...places.bakery},
    toyshop:{theme:"theme-toyshop",kicker:"CATÁLOGO DEL MAESTRO JUGUETERO",...places.toyshop},
    post:{theme:"theme-post",kicker:"CORREO CERTIFICADO DEL POLO NORTE",...places.post},
    inn:{theme:"theme-inn",kicker:"LIBRO DE HUÉSPEDES · DESDE 1897",title:"Posada La Estrella",emoji:"✶",desc:"La posada recibe a viajeros con mantas de lana, sopa caliente y una vista privilegiada de las luces del valle.",quote:"Siempre queda una habitación para quien llega con frío.",zone:"POSADA LA ESTRELLA"},
    workshop:{theme:"theme-workshop",kicker:"TALLER DE REGALOS · ACCESO DE ARTESANOS",title:"Taller de Santa",emoji:"⚒",desc:"Madera, herramientas y papel de envolver cubren las mesas. Aquí los ayudantes terminan los últimos regalos antes del amanecer.",quote:"Hecho a mano, pensado para alguien.",zone:"TALLER DE REGALOS"},
    townhall:{theme:"theme-townhall",kicker:"ARCHIVO MUNICIPAL · RELOJ DEL VALLE",title:"Ayuntamiento",emoji:"◷",desc:"El reloj de la torre marca la hora de la cena de Nochebuena. Bajo su esfera se guardan las crónicas y los mapas más antiguos del pueblo.",quote:"El tiempo se detiene un instante cada Nochebuena.",zone:"AYUNTAMIENTO"},
    residence:{theme:"theme-home",kicker:"HOGAR DE LOS VECINOS",title:"Casa de los Alerces",emoji:"⌂",desc:"Una casa familiar de vigas oscuras y ventanas encendidas. Se oyen risas y platos mientras la nieve se acumula en el alero.",quote:"La calidez de un hogar también ilumina el valle.",zone:"BARRIO DE LOS ALERCES"},
    cabin:{theme:"theme-home",kicker:"REFUGIO JUNTO AL BOSQUE",title:"Casa del Guardabosques",emoji:"⌂",desc:"Un refugio de montaña lleno de leña seca, mapas del bosque y pequeñas huellas que llegan hasta el porche.",quote:"Alguien dejó una taza caliente junto a la ventana.",zone:"BORDE DEL BOSQUE"}
  };
  const buildingBounds={santa:{w:75,h:160,b:24},bakery:{w:76,h:120,b:25},toyshop:{w:70,h:145,b:25},post:{w:74,h:130,b:25},inn:{w:90,h:145,b:26},workshop:{w:85,h:120,b:27},townhall:{w:96,h:185,b:28},house:{w:68,h:125,b:26}};
  const buildingProps=[...props.filter(prop=>buildingBounds[prop.type])].sort((a,b)=>(a.x+a.y)-(b.x+b.y)).reverse();
  const placeThemes={square:"theme-square",bakery:"theme-bakery",toyshop:"theme-toyshop",forest:"theme-forest",post:"theme-post",lake:"theme-lake"};
  const secrets=[
    {x:-455,y:-18,icon:"✉",theme:"theme-secret-letter",kicker:"HALLAZGO · CARTA EXTRAVIADA",title:"Una carta sin remite",desc:"Una carta sellada quedó medio enterrada junto al camino. Dentro, alguien escribió un deseo para todo el pueblo.",quote:"Si encuentras esto, deja una luz encendida.",found:false},
    {x:85,y:350,icon:"✦",theme:"theme-secret-bell",kicker:"HALLAZGO · CAMPANILLA DE COBRE",title:"La campanilla perdida",desc:"Una campanilla antigua, cubierta de nieve, conserva un sonido claro y diminuto. Parece pertenecer a un arnés de reno.",quote:"Sigue el tintineo cuando cae la noche.",found:false}
  ];
  const villagers=[
    {x:-30,y:155,coat:"#713f3d",scarf:"#c4a06a",hat:"fur",age:"elder",activity:"talk",phase:0,scale:1.08},
    {x:48,y:145,coat:"#315148",scarf:"#9d5148",hat:"knit",age:"adult",activity:"talk",phase:1.7,scale:1.02},
    {x:145,y:-10,coat:"#47576a",scarf:"#c39a5d",hat:"hood",age:"adult",activity:"walk",phase:2.4,scale:1.04},
    {x:-150,y:-35,coat:"#896541",scarf:"#e0d1b3",hat:"flat",age:"adult",activity:"carry",phase:3.1,scale:1.06},
    {x:290,y:80,coat:"#394c59",scarf:"#9f5548",hat:"fur",age:"elder",activity:"walk",phase:4.2,scale:1.1},
    {x:-330,y:65,coat:"#795044",scarf:"#758e7c",hat:"hood",age:"adult",activity:"carry",phase:5.1,scale:1.03}
  ];
  const santa={x:236,y:-48,phase:0,activity:"walk"};
  const gifts=["¡Que tu Navidad esté llena de amor y alegría!","La magia está en compartir momentos especiales.","Nunca dejes de creer en los pequeños milagros.","Que todos tus deseos encuentren su camino.","¡Feliz Navidad! Que la ilusión te acompañe siempre."];
  function resize(){
    const r=wrap.getBoundingClientRect();DPR=Math.min(window.devicePixelRatio||1,2);W=r.width;H=r.height;canvas.width=Math.round(W*DPR);canvas.height=Math.round(H*DPR);ctx.setTransform(DPR,0,0,DPR,0,0);
    const count=Math.max(110,Math.min(360,Math.floor(W*H/2400)));
    snow=Array.from({length:count},()=>{const depth=.2+Math.random()*.8;return{x:Math.random()*W,y:Math.random()*H,r:.45+depth*1.7,v:.35+depth*1.55,wind:.25+Math.random()*.85,depth,phase:Math.random()*Math.PI*2};});
    motes=Array.from({length:24},()=>({x:Math.random()*W,y:H*.28+Math.random()*H*.66,r:.65+Math.random()*1.1,v:3+Math.random()*8,phase:Math.random()*Math.PI*2}));
  }
  window.addEventListener("resize",resize);resize();
  const iso=(x,y,z=0)=>({x:W/2+(x-y)*.66+camera.x,y:H*.56+(x+y)*.31-z+camera.y});
  const round=(x,y,w,h,r,c)=>{ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=c;ctx.fill();};
  const ellipse=(x,y,rx,ry,c)=>{ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=c;ctx.fill();};
  const polygon=(pts,c,stroke)=>{ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fillStyle=c;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke();}};
  const line=(pts,c,w=1)=>{ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineCap="round";ctx.stroke();};
  function background(){
    const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,"#08142b");sky.addColorStop(.38,"#172e56");sky.addColorStop(.76,"#6482ac");sky.addColorStop(1,"#c4d5eb");ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
    const haze=ctx.createRadialGradient(W*.5,H*.4,8,W*.5,H*.4,W*.56);haze.addColorStop(0,"#9ccaf52b");haze.addColorStop(1,"#9ccaf500");ctx.fillStyle=haze;ctx.fillRect(0,0,W,H*.8);
    polygon([{x:0,y:H*.5},{x:W*.12,y:H*.22},{x:W*.2,y:H*.39},{x:W*.37,y:H*.17},{x:W*.53,y:H*.4},{x:W*.68,y:H*.2},{x:W*.84,y:H*.4},{x:W,y:H*.23},{x:W,y:H*.79},{x:0,y:H*.79}],"#24385d");
    polygon([{x:0,y:H*.47},{x:W*.12,y:H*.22},{x:W*.17,y:H*.34},{x:W*.2,y:H*.39},{x:W*.37,y:H*.17},{x:W*.43,y:H*.33},{x:W*.53,y:H*.4},{x:W*.68,y:H*.2},{x:W*.75,y:H*.34},{x:W*.84,y:H*.4},{x:W,y:H*.23},{x:W,y:H*.79},{x:0,y:H*.79}],"#7893b5");
    polygon([{x:W*.07,y:H*.34},{x:W*.12,y:H*.22},{x:W*.18,y:H*.34},{x:W*.145,y:H*.31},{x:W*.12,y:H*.34},{x:W*.10,y:H*.3}],"#e4effb");
    polygon([{x:W*.31,y:H*.25},{x:W*.37,y:H*.17},{x:W*.43,y:H*.33},{x:W*.39,y:H*.29},{x:W*.37,y:H*.32},{x:W*.35,y:H*.28}],"#e4effb");
    polygon([{x:W*.63,y:H*.29},{x:W*.68,y:H*.2},{x:W*.75,y:H*.34},{x:W*.71,y:H*.3},{x:W*.68,y:H*.33},{x:W*.66,y:H*.28}],"#e4effb");
  }
  function drawSkyEffects(){
    ctx.save();ctx.setTransform(DPR,0,0,DPR,0,0);
    ctx.beginPath();ctx.rect(0,0,W,H*.25);ctx.clip();
    const veil=ctx.createLinearGradient(0,0,0,H*.25);veil.addColorStop(0,"#07152bc9");veil.addColorStop(.58,"#285b8790");veil.addColorStop(1,"#526e9e00");ctx.fillStyle=veil;ctx.fillRect(0,0,W,H*.25);
    ctx.globalCompositeOperation="screen";
    for(let band=0;band<3;band++){
      ctx.beginPath();
      for(let x=-20;x<=W+20;x+=22){const y=H*(.07+band*.055)+Math.sin(x*.009+elapsed*.13+band*1.7)*H*.018+Math.sin(x*.017-elapsed*.09)*H*.008;if(x===-20)ctx.moveTo(x,y);else ctx.lineTo(x,y);}
      const aurora=ctx.createLinearGradient(0,0,W,0);aurora.addColorStop(0,"#67bdf000");aurora.addColorStop(.24,"#79c9ff5c");aurora.addColorStop(.53,"#a4ddff55");aurora.addColorStop(.8,"#a6b8ff48");aurora.addColorStop(1,"#86c7ff00");
      ctx.globalAlpha=.16+.045*Math.sin(elapsed*.22+band);ctx.strokeStyle=aurora;ctx.lineWidth=band===0?19:band===1?11:4;ctx.shadowColor="#8ecfff";ctx.shadowBlur=21;ctx.stroke();
    }
    ctx.globalAlpha=1;
    for(let i=0;i<66;i++){
      const x=(i*83.71)%W,y=(i*47.19)%(H*.22),a=.18+.32*(.5+.5*Math.sin(elapsed*.8+i));
      ctx.globalAlpha=a;ellipse(x,y,.55+(i%3)*.35,.55+(i%3)*.35,"#e7f2ff");
      if(i%19===0){line([{x:x-2.2,y},{x:x+2.2,y}],"#e7f2ff",.55);line([{x,y:y-2.2},{x,y:y+2.2}],"#e7f2ff",.55);}
    }
    const mx=W*.81,my=H*.105,glow=ctx.createRadialGradient(mx,my,2,mx,my,82);glow.addColorStop(0,"#d9edffb8");glow.addColorStop(.26,"#9ccaff54");glow.addColorStop(1,"#8fc5ff00");ctx.fillStyle=glow;ctx.fillRect(mx-86,my-86,172,172);ellipse(mx,my,13,13,"#e8f3ff");
    ctx.restore();
  }
  function drawGround(){
    ctx.save();
    ctx.setTransform(DPR,0,0,DPR,0,0);
    ctx.beginPath();ctx.moveTo(0,H*.43);ctx.bezierCurveTo(W*.14,H*.38,W*.25,H*.48,W*.39,H*.45);ctx.bezierCurveTo(W*.53,H*.41,W*.65,H*.49,W*.77,H*.44);ctx.bezierCurveTo(W*.88,H*.4,W*.95,H*.46,W,H*.42);ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.closePath();ctx.clip();
    ctx.translate(W/2,H*.56);ctx.scale(camera.zoom,camera.zoom);ctx.translate(-W/2,-H*.56);
    const ground=ctx.createLinearGradient(0,H*.39,0,H);ground.addColorStop(0,"#b8cce2");ground.addColorStop(.5,"#e2edf9");ground.addColorStop(1,"#a9c0da");polygon([iso(-1000,-1000),iso(1000,-1000),iso(1000,1000),iso(-1000,1000)],ground);
    for(let i=0;i<94;i++){const x=(i*139%1450)-725,y=(i*217%1200)-600,p=iso(x,y),size=10+(i%6)*7;ctx.globalAlpha=.12+(i%3)*.035;ellipse(p.x,p.y,size*1.5,size*.24,i%2?"#f8fbff":"#728eaf");}ctx.globalAlpha=1;
    drawTrail([-35,-650],[-65,-300],[0,25],[-60,650],[45,650],[85,280],[10,-230],[40,-650],1.4);
    drawTrail([-700,0],[-300,-20],[80,25],[700,36],[700,-2],[250,-46],[-250,-46],[-700,0],1.2);
    drawTrail([-160,100],[-35,175],[120,320],[230,390],[170,450],[35,340],[-70,210],[-80,75],1.3);
    for(let i=0;i<44;i++){const x=(i*97%1000)-500,y=(i*181%850)-430,p=iso(x,y);line([{x:p.x-2,y:p.y},{x:p.x+2,y:p.y-1}],"#748eae55",.7);}
    ctx.restore();
  }
  function drawTrail(startA,controlA1,controlA2,endA,startB,controlB1,controlB2,endB,lineWidth){
    const points=[startA,controlA1,controlA2,endA,startB,controlB1,controlB2,endB].map(([x,y])=>iso(x,y));
    ctx.beginPath();ctx.moveTo(points[0].x,points[0].y);ctx.bezierCurveTo(points[1].x,points[1].y,points[2].x,points[2].y,points[3].x,points[3].y);ctx.lineTo(points[4].x,points[4].y);ctx.bezierCurveTo(points[5].x,points[5].y,points[6].x,points[6].y,points[7].x,points[7].y);ctx.closePath();ctx.fillStyle="#7890af";ctx.fill();ctx.strokeStyle="#edf5ffad";ctx.lineWidth=lineWidth;ctx.stroke();
  }
  function drawTree(x,y,s=1,decor=true){
    const p=iso(x,y);ellipse(p.x+3*s,p.y+8*s,29*s,8*s,"#526b806e");
    ellipse(p.x+1*s,p.y+5*s,21*s,6*s,"#d6e2ed");
    ctx.save();ctx.translate(p.x,p.y-4*s);ctx.rotate(Math.sin(elapsed*.62+x*.021)*.012);ctx.translate(-p.x,-p.y+4*s);
    const trunk=ctx.createLinearGradient(p.x-5*s,p.y,p.x+5*s,p.y);trunk.addColorStop(0,"#493c32");trunk.addColorStop(.45,"#82634a");trunk.addColorStop(1,"#3d392f");round(p.x-4*s,p.y-13*s,8*s,25*s,2*s,trunk);
    for(let i=0;i<5;i++){
      const base=p.y-(i*11+3)*s,half=(32-i*5.2)*s,top=base-34*s;
      const foliage=ctx.createLinearGradient(p.x-half,top,p.x+half,base);foliage.addColorStop(0,i%2?"#25433a":"#1c3832");foliage.addColorStop(.48,i%2?"#315649":"#294c40");foliage.addColorStop(1,"#172f2b");
      polygon([{x:p.x,y:top},{x:p.x-half*.55,y:top+18*s},{x:p.x-half,y:base+3*s},{x:p.x-half*.38,y:base-2*s},{x:p.x+half*.45,y:base+4*s},{x:p.x+half,y:base+2*s},{x:p.x+half*.48,y:top+17*s}],foliage);
      line([{x:p.x-half*.76,y:base},{x:p.x-half*.38,y:base-5*s},{x:p.x,y:base-2*s},{x:p.x+half*.4,y:base+1*s},{x:p.x+half*.76,y:base-1*s}],"#dbe1d2",2.4*s);
      line([{x:p.x-half*.43,y:base-7*s},{x:p.x-half*.18,y:base-12*s},{x:p.x+half*.2,y:base-10*s},{x:p.x+half*.48,y:base-7*s}],"#eef0e5",1.6*s);
      for(let j=0;j<3;j++){const snowX=p.x+(-.52+j*.52)*half,snowY=base-(j===1?4:1)*s;ellipse(snowX,snowY,2.2*s,1.15*s,"#f0f0e7");}
      for(let j=0;j<4;j++){const bx=p.x+(j-1.5)*half*.34;line([{x:bx,y:base-3*s},{x:bx+(j%2?7:-7)*s,y:base-12*s}],"#446957",1.4*s);}
    }
    const exposedTrunk=ctx.createLinearGradient(p.x-3*s,p.y,p.x+3*s,p.y);
    exposedTrunk.addColorStop(0,"#49392f");exposedTrunk.addColorStop(.5,"#896849");exposedTrunk.addColorStop(1,"#41372f");
    round(p.x-3*s,p.y-1*s,6*s,13*s,1.5*s,exposedTrunk);
    line([{x:p.x-2*s,y:p.y+7*s},{x:p.x-6*s,y:p.y+10*s}],"#65503c",1.5*s);
    line([{x:p.x+2*s,y:p.y+7*s},{x:p.x+6*s,y:p.y+10*s}],"#65503c",1.5*s);
    ellipse(p.x,p.y+8*s,14*s,4.2*s,"#eef4f4");
    line([{x:p.x-10*s,y:p.y+8*s},{x:p.x-5*s,y:p.y+6*s},{x:p.x,y:p.y+7*s},{x:p.x+6*s,y:p.y+6*s},{x:p.x+11*s,y:p.y+8*s}],"#ffffffd9",1.2*s);
    if(decor){
      for(let i=0;i<17;i++){const tier=i%5,yy=p.y-(i*3.1+9)*s,spread=Math.max(4,22-tier*4.5)*s,dx=Math.sin(i*1.63)*spread,color=i%5===0?"#9c5548":i%3===0?"#d1b372":"#e0c58c";ctx.shadowColor=color;ctx.shadowBlur=6*s;ellipse(p.x+dx,yy,1.35*s,1.65*s,color);ctx.shadowBlur=0;}
      line(Array.from({length:12},(_,i)=>({x:p.x+Math.sin(i*.94)*((22-i*1.6)*s),y:p.y-(i*3.5+10)*s})),"#cfb982",.8*s);
      const star=iso(x,y);ctx.shadowColor="#e9ce8e";ctx.shadowBlur=12*s;polygon([{x:star.x,y:star.y-58*s},{x:star.x-3*s,y:star.y-51*s},{x:star.x,y:star.y-48*s},{x:star.x+3*s,y:star.y-51*s}],"#e6cc91");ctx.shadowBlur=0;
    }
    ctx.restore();
  }
  function drawWarmWindow(x,y,w,h,s=1,shutter="#59483b"){
    round(x-2*s,y-2*s,w+4*s,h+5*s,2*s,"#292923");
    const glass=ctx.createLinearGradient(x,y,x+w,y+h);glass.addColorStop(0,"#f9d99a");glass.addColorStop(.48,"#d69d54");glass.addColorStop(1,"#7e5740");
    ctx.save();ctx.shadowColor="#ffc96b";ctx.shadowBlur=10*s*(.82+.18*Math.sin(elapsed*2.7+x*.07+y*.04));round(x,y,w,h,1*s,glass);ctx.restore();
    round(x+2*s,y+2*s,w-4*s,h-4*s,0,"#f9d99555");
    line([{x:x+w*.5,y:y+1*s},{x:x+w*.5,y:y+h-1*s}],"#51483a",1.4*s);
    line([{x:x+1*s,y:y+h*.52},{x:x+w-1*s,y:y+h*.52}],"#51483a",1.4*s);
    line([{x:x+2*s,y:y+2*s},{x:x+w*.34,y:y+2*s},{x:x+w*.44,y:y+h*.43}],"#fff4d17a",.8*s);
    line([{x:x+w*.62,y:y+h*.58},{x:x+w-2*s,y:y+h-2*s}],"#fff0c52b",.7*s);
    round(x-4*s,y+h+1*s,w+8*s,3*s,1*s,"#c6c2ae");
    round(x-5*s,y+2*s,3*s,h-1*s,0,shutter);round(x+w+2*s,y+2*s,3*s,h-1*s,0,shutter);
    for(let i=0;i<2;i++){line([{x:x-4*s,y:y+(i+1)*h/3},{x:x-1*s,y:y+(i+1)*h/3}],"#b99b6b",.8*s);line([{x:x+w+2*s,y:y+(i+1)*h/3},{x:x+w+5*s,y:y+(i+1)*h/3}],"#b99b6b",.8*s);}
  }
  function drawWoodDoor(x,y,w,h,s=1,wood="#5b3e31",wreath=true){
    round(x-3*s,y-3*s,w+6*s,h+5*s,2*s,"#d1c5a5");
    const grain=ctx.createLinearGradient(x,y,x+w,y);grain.addColorStop(0,"#382b25");grain.addColorStop(.45,wood);grain.addColorStop(1,"#3e2e27");round(x,y,w,h,1*s,grain);
    line([{x:x+w*.18,y:y+h*.48},{x:x+w*.82,y:y+h*.48}],"#251e1a77",1*s);
    line([{x:x+w*.2,y:y+h*.77},{x:x+w*.8,y:y+h*.77}],"#251e1a77",1*s);
    line([{x:x+w*.25,y:y+3*s},{x:x+w*.25,y:y+h*.44}],"#d1a96c33",.8*s);
    for(let i=0;i<3;i++){const grainY=y+(i+1)*h*.22;line([{x:x+2*s,y:grainY},{x:x+w*.42,y:grainY-1*s},{x:x+w*.72,y:grainY+.5*s}],"#e0bc8050",.55*s);}
    ellipse(x+w*.78,y+h*.54,1.5*s,1.5*s,"#d5b66e");
    if(wreath){
      for(let i=0;i<8;i++){const angle=i*Math.PI/4,cx=x+w*.5+Math.cos(angle)*3.2*s,cy=y+h*.24+Math.sin(angle)*3.2*s;ellipse(cx,cy,1.7*s,1.1*s,i%2?"#244a38":"#356747");}
      ellipse(x+w*.5,y+h*.24,1.2*s,1.2*s,"#bd5849");
      ellipse(x+w*.5-2*s,y+h*.24+2*s,.7*s,.7*s,"#d8ae68");
    }
    polygon([{x:x-5*s,y:y+h+5*s},{x:x+w+6*s,y:y+h+5*s},{x:x+w+12*s,y:y+h+11*s},{x:x-9*s,y:y+h+11*s}],"#9e9d8b");
    polygon([{x:x-8*s,y:y+h+11*s},{x:x+w+12*s,y:y+h+11*s},{x:x+w+18*s,y:y+h+17*s},{x:x-12*s,y:y+h+17*s}],"#c5c6b7");
  }
  function drawAnimatedChimney(x,y,s=1,brick="#71483b"){
    round(x-7*s,y-30*s,15*s,32*s,1*s,brick);
    round(x-9*s,y-33*s,19*s,5*s,1*s,"#e7e8dc");
    for(let i=0;i<3;i++)line([{x:x-6*s,y:y-(22-i*8)*s},{x:x+6*s,y:y-(22-i*8)*s}],"#2d292433",.8*s);
    ctx.save();
    for(let i=0;i<5;i++){
      const age=(elapsed*.28+i*.19+(x+y)*.001)%1,rise=age*37*s,drift=Math.sin(elapsed*.55+i*1.7+x*.018)*5*s;
      ctx.globalAlpha=(1-age)*.17;ctx.shadowColor="#e5ece8";ctx.shadowBlur=7*s;
      ellipse(x+drift+age*4*s,y-38*s-rise,(3+age*4.5)*s,(2+age*2.8)*s,"#e3e8e3");
    }
    ctx.restore();
  }
  function drawLightString(points,s=1){
    ctx.save();line(points,"#504735",1*s);
    points.forEach((point,index)=>{
      const color=index%4===0?"#a64f43":index%3===0?"#c09a53":"#e0c27c",glow=.62+.38*(.5+.5*Math.sin(elapsed*3.3+index*1.9+point.x*.035));
      ctx.globalAlpha=.65+.35*glow;ctx.shadowColor=color;ctx.shadowBlur=(4+glow*5)*s;ellipse(point.x,point.y+2*s,1.8*s,2.1*s,color);
    });
    ctx.restore();
  }
  function drawFacadeTexture(points,s=1){
    const [a,b,c,d]=points,shade=ctx.createLinearGradient(a.x,a.y,b.x,b.y);
    shade.addColorStop(0,"#0b17252d");shade.addColorStop(.52,"#f7e3c41e");shade.addColorStop(1,"#08131f2a");
    ctx.save();polygon(points,shade);
    const between=(from,to,t)=>({x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t});
    for(let row=1;row<7;row++){
      const t=row/7,left=between(a,d,t),right=between(b,c,t);
      line([left,right],row%2?"#f6e2c34d":"#15212a3b",.85*s);
      const seam=between(left,right,row%2?.34:.68);
      line([{x:seam.x,y:seam.y-2.2*s},{x:seam.x,y:seam.y+2.2*s}],"#17212b3b",.7*s);
    }
    const foundationTop=between(a,d,.88),foundationInner=between(b,c,.88),foundationBottom=between(a,d,.99),foundationToe=between(b,c,.99);
    polygon([foundationTop,foundationInner,foundationToe,foundationBottom],"#25354140");
    line([foundationTop,foundationInner],"#e6e9e55c",.9*s);
    for(let i=1;i<6;i++){
      const jointTop=between(foundationTop,foundationInner,i/6),jointBottom=between(foundationBottom,foundationToe,i/6);
      line([jointTop,jointBottom],"#26343e4a",.7*s);
    }
    for(const t of [.12,.88]){
      const top=between(a,b,t),bottom=between(d,c,t);
      line([top,bottom],"#261e1833",1.15*s);
      line([{x:top.x+.8*s,y:top.y},{x:bottom.x+.8*s,y:bottom.y}],"#f1dfc124",.55*s);
    }
    ctx.restore();
  }
  function drawHouse(x,y,s=1,variant=0){
    const p=iso(x,y),w=75*s,h=53*s,plaster=variant===0?"#655448":"#b3a184",wood=variant===0?"#4a3730":"#4e4337";
    ellipse(p.x,p.y+8*s,57*s,14*s,"#4f625b72");
    polygon([{x:p.x,y:p.y-h},{x:p.x+w*.62,y:p.y-h-15*s},{x:p.x+w*.62,y:p.y+38*s},{x:p.x,y:p.y+51*s}],variant===0?"#473b34":"#6c6858");
    polygon([{x:p.x-w*.62,y:p.y-h-15*s},{x:p.x,y:p.y-h},{x:p.x,y:p.y+51*s},{x:p.x-w*.62,y:p.y+38*s}],plaster);
    polygon([{x:p.x-w*.62,y:p.y+31*s},{x:p.x,y:p.y+43*s},{x:p.x,y:p.y+51*s},{x:p.x-w*.62,y:p.y+38*s}],"#777565");
    drawFacadeTexture([{x:p.x-w*.62,y:p.y-h-15*s},{x:p.x,y:p.y-h},{x:p.x,y:p.y+51*s},{x:p.x-w*.62,y:p.y+38*s}],s);
    for(let i=0;i<5;i++){const yy=p.y+34*s+i*2.7*s;line([{x:p.x-w*.6,y:yy},{x:p.x, y:yy+12*s}],"#e0d4bd44",.8*s);}
    for(let i=0;i<5;i++){const t=i/6;line([{x:p.x-w*.58,y:p.y-h-13*s+t*(h+51*s)},{x:p.x,y:p.y-h+t*(h+51*s)}],variant===0?"#d0b38b38":"#584a3c35",.9*s);}
    [-.56,-.08].forEach((ratio)=>line([{x:p.x+w*ratio,y:p.y-h-14*s},{x:p.x+w*ratio,y:p.y+39*s}],wood,2.2*s));
    const roof=variant===0?"#573e37":"#4b5148";
    polygon([{x:p.x-w*.8,y:p.y-h-12*s},{x:p.x,y:p.y-h-65*s},{x:p.x+w*.77,y:p.y-h-16*s},{x:p.x+w*.62,y:p.y-h-5*s},{x:p.x,y:p.y-h-51*s},{x:p.x-w*.62,y:p.y-h-4*s}],roof);
    polygon([{x:p.x-w*.81,y:p.y-h-12*s},{x:p.x,y:p.y-h-65*s},{x:p.x-w*.62,y:p.y-h-4*s},{x:p.x-w*.71,y:p.y-h+1*s}],"#dfe2d7");
    polygon([{x:p.x,y:p.y-h-65*s},{x:p.x+w*.77,y:p.y-h-16*s},{x:p.x+w*.62,y:p.y-h-5*s},{x:p.x,y:p.y-h-51*s}],"#aab4a9");
    for(let i=1;i<6;i++){const t=i/6;line([{x:p.x-w*.8*(1-t),y:p.y-h-(12+53*t)*s},{x:p.x+w*.77*t,y:p.y-h-(65-49*t)*s}],"#d4d8ca55",.8*s);}
    line([{x:p.x-w*.81,y:p.y-h-12*s},{x:p.x,y:p.y-h-65*s},{x:p.x+w*.77,y:p.y-h-16*s}],"#f1f0e5",2.5*s);
    drawWarmWindow(p.x-w*.48,p.y-h+4*s,13*s,16*s,s,wood);
    drawWarmWindow(p.x-w*.19,p.y-h+10*s,12*s,15*s,s,wood);
    drawWoodDoor(p.x-w*.38,p.y+5*s,14*s,31*s,s,wood,true);
    drawAnimatedChimney(p.x+20*s,p.y-h-25*s,s,variant===0?"#603d35":"#705343");
    if(variant===0){
      line([{x:p.x+5*s,y:p.y-h+16*s},{x:p.x+35*s,y:p.y-h+16*s},{x:p.x+35*s,y:p.y-h+32*s}],"#554234",2*s);
      line([{x:p.x+5*s,y:p.y-h+16*s},{x:p.x+5*s,y:p.y-h+30*s},{x:p.x+35*s,y:p.y-h+30*s}],"#d2c5a4",1.6*s);
      for(let i=0;i<4;i++)line([{x:p.x+7*s+i*8*s,y:p.y-h+16*s},{x:p.x+7*s+i*8*s,y:p.y-h+30*s}],"#634b39",.9*s);
    }else{
      polygon([{x:p.x+w*.32,y:p.y-h+13*s},{x:p.x+w*.58,y:p.y-h+8*s},{x:p.x+w*.58,y:p.y-h+30*s},{x:p.x+w*.32,y:p.y-h+35*s}],"#806d50");
      drawWarmWindow(p.x+w*.37,p.y-h+15*s,10*s,11*s,s,"#544437");
    }
    const lights=Array.from({length:11},(_,i)=>({x:p.x-w*.69+i*w*.14,y:p.y-h-(18+Math.abs(5-i)*3.1)*s}));
    drawLightString(lights,s);
  }
  function drawSantaHouse(x,y,s=1){
    const p=iso(x,y),w=95*s,h=72*s;
    ellipse(p.x,p.y+12*s,74*s,17*s,"#42514988");
    polygon([{x:p.x,y:p.y-h},{x:p.x+w*.62,y:p.y-h-15*s},{x:p.x+w*.62,y:p.y+48*s},{x:p.x,y:p.y+62*s}],"#4b3b34");
    polygon([{x:p.x-w*.62,y:p.y-h-15*s},{x:p.x,y:p.y-h},{x:p.x,y:p.y+62*s},{x:p.x-w*.62,y:p.y+48*s}],"#765047");
    polygon([{x:p.x-w*.62,y:p.y+42*s},{x:p.x,y:p.y+56*s},{x:p.x,y:p.y+62*s},{x:p.x-w*.62,y:p.y+48*s}],"#55564a");
    drawFacadeTexture([{x:p.x-w*.62,y:p.y-h-15*s},{x:p.x,y:p.y-h},{x:p.x,y:p.y+62*s},{x:p.x-w*.62,y:p.y+48*s}],s);
    for(let i=0;i<7;i++)line([{x:p.x-w*.59,y:p.y-h+12*s+i*12*s},{x:p.x,y:p.y-h+24*s+i*12*s}],"#ddc69a48",1*s);
    for(let i=0;i<3;i++)line([{x:p.x-w*.5+i*19*s,y:p.y-h-11*s},{x:p.x-w*.5+i*19*s,y:p.y+46*s}],"#442f29",2.8*s);
    polygon([{x:p.x-w*.77,y:p.y-h-15*s},{x:p.x,y:p.y-h-87*s},{x:p.x+w*.77,y:p.y-h-17*s},{x:p.x+w*.62,y:p.y-h-4*s},{x:p.x,y:p.y-h-68*s},{x:p.x-w*.62,y:p.y-h-3*s}],"#552f2c");
    polygon([{x:p.x-w*.79,y:p.y-h-13*s},{x:p.x,y:p.y-h-87*s},{x:p.x-w*.62,y:p.y-h-3*s}],"#e3e5da");
    polygon([{x:p.x,y:p.y-h-87*s},{x:p.x+w*.78,y:p.y-h-16*s},{x:p.x+w*.62,y:p.y-h-3*s},{x:p.x,y:p.y-h-68*s}],"#a6b0a5");
    for(let i=0;i<7;i++){const t=i/7;line([{x:p.x-w*.78*(1-t),y:p.y-h-(13+74*t)*s},{x:p.x+w*.75*t,y:p.y-h-(87-70*t)*s}],"#d5d9cd55",1*s);}
    line([{x:p.x-w*.8,y:p.y-h-13*s},{x:p.x,y:p.y-h-87*s},{x:p.x+w*.78,y:p.y-h-16*s}],"#faf8eb",3*s);
    drawWarmWindow(p.x-w*.48,p.y-h+3*s,16*s,19*s,s,"#684b3b");
    drawWarmWindow(p.x-w*.2,p.y-h+8*s,16*s,19*s,s,"#684b3b");
    drawWarmWindow(p.x+w*.2,p.y-h+5*s,14*s,18*s,s,"#5b4135");
    drawWoodDoor(p.x-w*.37,p.y+10*s,19*s,38*s,s,"#4f302a",true);
    polygon([{x:p.x-w*.43,y:p.y+51*s},{x:p.x-w*.28,y:p.y+47*s},{x:p.x-w*.28,y:p.y-h-2*s},{x:p.x-w*.43,y:p.y-h-5*s}],"#9c7658");
    drawAnimatedChimney(p.x+24*s,p.y-h-47*s,s,"#713d34");
    drawAnimatedChimney(p.x-w*.32,p.y-h-59*s,s*.8,"#615048");
    const garland=Array.from({length:13},(_,i)=>({x:p.x-w*.73+i*w*.12,y:p.y-h-(21+Math.abs(6-i)*4.2)*s}));drawLightString(garland,s);
    ctx.fillStyle="#ead8b4";ctx.font=`${7*s}px Georgia`;ctx.textAlign="center";ctx.fillText("SANTA CLAUS",p.x-w*.28,p.y-h-8*s);
    ellipse(p.x-w*.28,p.y+22*s,6*s,6*s,"#315740");ellipse(p.x-w*.28,p.y+22*s,2*s,2*s,"#b85045");
  }
  function drawBakery(x,y,s=1){
    const p=iso(x,y),w=91*s,h=48*s;
    ellipse(p.x,p.y+8*s,67*s,14*s,"#4a595088");
    polygon([{x:p.x,y:p.y-h},{x:p.x+w*.63,y:p.y-h-13*s},{x:p.x+w*.63,y:p.y+38*s},{x:p.x,y:p.y+49*s}],"#805442");
    polygon([{x:p.x-w*.63,y:p.y-h-13*s},{x:p.x,y:p.y-h},{x:p.x,y:p.y+49*s},{x:p.x-w*.63,y:p.y+38*s}],"#a17a5b");
    drawFacadeTexture([{x:p.x-w*.63,y:p.y-h-13*s},{x:p.x,y:p.y-h},{x:p.x,y:p.y+49*s},{x:p.x-w*.63,y:p.y+38*s}],s);
    for(let row=0;row<5;row++)for(let col=0;col<4;col++){const bx=p.x+8*s+col*12*s,by=p.y-h+row*10*s;line([{x:bx, y:by},{x:bx+8*s,y:by-2*s}],"#3b302b55",1*s);}
    polygon([{x:p.x-w*.8,y:p.y-h-12*s},{x:p.x,y:p.y-h-63*s},{x:p.x+w*.8,y:p.y-h-15*s},{x:p.x+w*.64,y:p.y-h-3*s},{x:p.x,y:p.y-h-46*s},{x:p.x-w*.63,y:p.y-h-3*s}],"#553b32");
    polygon([{x:p.x-w*.82,y:p.y-h-10*s},{x:p.x,y:p.y-h-63*s},{x:p.x-w*.63,y:p.y-h-3*s}],"#e4e6dc");
    polygon([{x:p.x,y:p.y-h-63*s},{x:p.x+w*.8,y:p.y-h-15*s},{x:p.x+w*.64,y:p.y-h-3*s},{x:p.x,y:p.y-h-46*s}],"#b2b9ae");
    for(let i=0;i<6;i++)line([{x:p.x-w*.76+i*w*.12,y:p.y-h-(16+i*5)*s},{x:p.x-w*.62+i*w*.12,y:p.y-h-(7+i*4)*s}],"#d8d9d044",.9*s);
    line([{x:p.x-w*.82,y:p.y-h-10*s},{x:p.x,y:p.y-h-63*s},{x:p.x+w*.8,y:p.y-h-15*s}],"#faf5e8",2.7*s);
    drawWarmWindow(p.x-w*.51,p.y-h+6*s,25*s,25*s,s,"#744c35");
    drawWoodDoor(p.x-w*.13,p.y+5*s,16*s,31*s,s,"#573c30",false);
    drawWarmWindow(p.x+w*.1,p.y-h+8*s,22*s,25*s,s,"#714c35");
    polygon([{x:p.x-w*.55,y:p.y-h+4*s},{x:p.x+w*.4,y:p.y-h+4*s},{x:p.x+w*.43,y:p.y-h+10*s},{x:p.x-w*.55,y:p.y-h+10*s}],"#4f3029");
    ctx.fillStyle="#f0d7a4";ctx.font=`bold ${6*s}px Georgia`;ctx.textAlign="center";ctx.fillText("PANADERÍA DE NOEL",p.x-w*.08,p.y-h+9*s);
    polygon([{x:p.x-w*.58,y:p.y-h+14*s},{x:p.x+w*.45,y:p.y-h+14*s},{x:p.x+w*.4,y:p.y-h+27*s},{x:p.x-w*.55,y:p.y-h+27*s}],"#8b463d");
    for(let i=0;i<7;i++){const xx=p.x-w*.53+i*w*.15;polygon([{x:xx,y:p.y-h+14*s},{x:xx+8*s,y:p.y-h+14*s},{x:xx+5*s,y:p.y-h+27*s},{x:xx-3*s,y:p.y-h+27*s}],i%2?"#eee3c7":"#9d5448");}
    drawAnimatedChimney(p.x+27*s,p.y-h-49*s,s,"#8a4c39");
    drawLightString(Array.from({length:11},(_,i)=>({x:p.x-w*.7+i*w*.14,y:p.y-h-(17+Math.abs(5-i)*3.4)*s})),s);
    ellipse(p.x+w*.27,p.y-h+33*s,2.4*s,2.4*s,"#d8ad67");ellipse(p.x+w*.36,p.y-h+34*s,2*s,2*s,"#b15e43");
  }
  function drawToyshop(x,y,s=1){
    const p=iso(x,y),w=77*s,h=68*s;
    ellipse(p.x,p.y+8*s,59*s,14*s,"#4a595088");
    polygon([{x:p.x,y:p.y-h},{x:p.x+w*.62,y:p.y-h-17*s},{x:p.x+w*.62,y:p.y+40*s},{x:p.x,y:p.y+52*s}],"#3d4d43");
    polygon([{x:p.x-w*.62,y:p.y-h-17*s},{x:p.x,y:p.y-h},{x:p.x,y:p.y+52*s},{x:p.x-w*.62,y:p.y+40*s}],"#875d44");
    drawFacadeTexture([{x:p.x-w*.62,y:p.y-h-17*s},{x:p.x,y:p.y-h},{x:p.x,y:p.y+52*s},{x:p.x-w*.62,y:p.y+40*s}],s);
    for(let i=0;i<5;i++)line([{x:p.x-w*.57,y:p.y-h+8*s+i*12*s},{x:p.x,y:p.y-h+19*s+i*12*s}],"#d6b58a55",1*s);
    polygon([{x:p.x-w*.77,y:p.y-h-14*s},{x:p.x,y:p.y-h-78*s},{x:p.x+w*.79,y:p.y-h-17*s},{x:p.x+w*.63,y:p.y-h-4*s},{x:p.x,y:p.y-h-59*s},{x:p.x-w*.62,y:p.y-h-3*s}],"#4c3b33");
    polygon([{x:p.x-w*.79,y:p.y-h-12*s},{x:p.x,y:p.y-h-78*s},{x:p.x-w*.62,y:p.y-h-3*s}],"#e4e5da");
    polygon([{x:p.x,y:p.y-h-78*s},{x:p.x+w*.79,y:p.y-h-17*s},{x:p.x+w*.63,y:p.y-h-4*s},{x:p.x,y:p.y-h-59*s}],"#aab3a9");
    for(let i=0;i<6;i++)line([{x:p.x-w*.72+i*w*.12,y:p.y-h-(18+i*6)*s},{x:p.x-w*.61+i*w*.12,y:p.y-h-(5+i*5)*s}],"#d9dace55",.9*s);
    line([{x:p.x-w*.8,y:p.y-h-12*s},{x:p.x,y:p.y-h-78*s},{x:p.x+w*.8,y:p.y-h-16*s}],"#f8f5e8",2.8*s);
    drawWarmWindow(p.x-w*.49,p.y-h+8*s,25*s,31*s,s,"#463a30");
    drawWoodDoor(p.x-w*.12,p.y+7*s,16*s,30*s,s,"#46332a",true);
    drawWarmWindow(p.x+w*.12,p.y-h+7*s,22*s,30*s,s,"#4c3a30");
    for(let i=0;i<4;i++){const xx=p.x-w*.45+i*6*s,yy=p.y-h+25*s;round(xx,yy+(i%2)*7*s,4*s,7*s,1*s,["#a84f43","#d0aa60","#547b62","#7797a0"][i]);}
    round(p.x-w*.47,p.y-h+20*s,6*s,2*s,1*s,"#d4bd8d");round(p.x+w*.17,p.y-h+23*s,9*s,2*s,1*s,"#d4bd8d");
    polygon([{x:p.x-w*.38,y:p.y-h-10*s},{x:p.x-w*.11,y:p.y-h-31*s},{x:p.x+w*.16,y:p.y-h-10*s}],"#87614a");
    drawWarmWindow(p.x-w*.12,p.y-h-9*s,13*s,14*s,s,"#46382d");
    drawAnimatedChimney(p.x+25*s,p.y-h-55*s,s,"#68483b");
    polygon([{x:p.x-w*.44,y:p.y-h+4*s},{x:p.x+w*.28,y:p.y-h+4*s},{x:p.x+w*.28,y:p.y-h+11*s},{x:p.x-w*.44,y:p.y-h+11*s}],"#47352c");
    ctx.fillStyle="#e1c48b";ctx.font=`bold ${6*s}px Georgia`;ctx.textAlign="center";ctx.fillText("JUGUETES",p.x-w*.08,p.y-h+10*s);
    drawLightString(Array.from({length:9},(_,i)=>({x:p.x-w*.65+i*w*.16,y:p.y-h-(19+Math.abs(4-i)*4)*s})),s);
  }
  function drawPostOffice(x,y,s=1){
    const p=iso(x,y),w=81*s,h=56*s;
    ellipse(p.x,p.y+8*s,60*s,13*s,"#50625a88");
    polygon([{x:p.x,y:p.y-h},{x:p.x+w*.62,y:p.y-h-14*s},{x:p.x+w*.62,y:p.y+39*s},{x:p.x,y:p.y+51*s}],"#4f5749");
    polygon([{x:p.x-w*.62,y:p.y-h-14*s},{x:p.x,y:p.y-h},{x:p.x,y:p.y+51*s},{x:p.x-w*.62,y:p.y+39*s}],"#b39e7a");
    drawFacadeTexture([{x:p.x-w*.62,y:p.y-h-14*s},{x:p.x,y:p.y-h},{x:p.x,y:p.y+51*s},{x:p.x-w*.62,y:p.y+39*s}],s);
    for(let i=0;i<5;i++){const yy=p.y-h+8*s+i*11*s;line([{x:p.x-w*.57,y:yy},{x:p.x,y:yy+11*s}],"#53443566",.9*s);}
    [-.54,-.07].forEach(r=>line([{x:p.x+w*r,y:p.y-h-12*s},{x:p.x+w*r,y:p.y+41*s}],"#504137",2.5*s));
    polygon([{x:p.x-w*.79,y:p.y-h-14*s},{x:p.x,y:p.y-h-69*s},{x:p.x+w*.79,y:p.y-h-16*s},{x:p.x+w*.63,y:p.y-h-4*s},{x:p.x,y:p.y-h-55*s},{x:p.x-w*.63,y:p.y-h-3*s}],"#52604f");
    polygon([{x:p.x-w*.8,y:p.y-h-12*s},{x:p.x,y:p.y-h-69*s},{x:p.x-w*.63,y:p.y-h-3*s}],"#e5e5d8");
    polygon([{x:p.x,y:p.y-h-69*s},{x:p.x+w*.79,y:p.y-h-16*s},{x:p.x+w*.63,y:p.y-h-4*s},{x:p.x,y:p.y-h-55*s}],"#aeb8a9");
    for(let i=0;i<5;i++)line([{x:p.x-w*.7+i*w*.14,y:p.y-h-(19+i*7)*s},{x:p.x-w*.57+i*w*.11,y:p.y-h-(5+i*6)*s}],"#d5d9cc55",.8*s);
    line([{x:p.x-w*.8,y:p.y-h-12*s},{x:p.x,y:p.y-h-69*s},{x:p.x+w*.79,y:p.y-h-16*s}],"#faf7e9",2.6*s);
    drawWarmWindow(p.x-w*.48,p.y-h+7*s,17*s,20*s,s,"#65513d");
    drawWoodDoor(p.x-w*.17,p.y+6*s,17*s,31*s,s,"#50614b",false);
    drawWarmWindow(p.x+w*.15,p.y-h+9*s,17*s,20*s,s,"#64513d");
    polygon([{x:p.x-w*.29,y:p.y-h+2*s},{x:p.x+w*.32,y:p.y-h+2*s},{x:p.x+w*.29,y:p.y-h+10*s},{x:p.x-w*.31,y:p.y-h+10*s}],"#69453a");
    ctx.fillStyle="#e6d3a9";ctx.font=`bold ${6*s}px Georgia`;ctx.textAlign="center";ctx.fillText("CORREOS",p.x,p.y-h+8*s);
    round(p.x+w*.25,p.y+17*s,11*s,9*s,1*s,"#8c493d");round(p.x+w*.25,p.y+14*s,11*s,4*s,1*s,"#b6a276");
    line([{x:p.x+w*.3,y:p.y+14*s},{x:p.x+w*.3,y:p.y+11*s},{x:p.x+w*.42,y:p.y+9*s}],"#80654a",1*s);
    drawAnimatedChimney(p.x+22*s,p.y-h-47*s,s,"#754a3b");
    drawLightString(Array.from({length:9},(_,i)=>({x:p.x-w*.65+i*w*.16,y:p.y-h-(18+Math.abs(4-i)*3.5)*s})),s);
  }
  function drawInn(x,y,s=1){
    const p=iso(x,y),w=104*s,h=59*s;
    ellipse(p.x,p.y+9*s,78*s,15*s,"#485a5188");
    polygon([{x:p.x,y:p.y-h},{x:p.x+w*.64,y:p.y-h-16*s},{x:p.x+w*.64,y:p.y+44*s},{x:p.x,y:p.y+57*s}],"#493d36");
    polygon([{x:p.x-w*.64,y:p.y-h-16*s},{x:p.x,y:p.y-h},{x:p.x,y:p.y+57*s},{x:p.x-w*.64,y:p.y+44*s}],"#805d48");
    drawFacadeTexture([{x:p.x-w*.64,y:p.y-h-16*s},{x:p.x,y:p.y-h},{x:p.x,y:p.y+57*s},{x:p.x-w*.64,y:p.y+44*s}],s);
    for(let i=0;i<6;i++)line([{x:p.x-w*.61,y:p.y-h+8*s+i*12*s},{x:p.x,y:p.y-h+18*s+i*12*s}],"#d6c39b44",1*s);
    for(let i=0;i<4;i++)line([{x:p.x-w*.54+i*20*s,y:p.y-h-12*s},{x:p.x-w*.54+i*20*s,y:p.y+43*s}],"#47362d",2.7*s);
    polygon([{x:p.x-w*.8,y:p.y-h-13*s},{x:p.x,y:p.y-h-64*s},{x:p.x+w*.8,y:p.y-h-15*s},{x:p.x+w*.64,y:p.y-h-3*s},{x:p.x,y:p.y-h-49*s},{x:p.x-w*.64,y:p.y-h-3*s}],"#504039");
    polygon([{x:p.x-w*.82,y:p.y-h-11*s},{x:p.x,y:p.y-h-64*s},{x:p.x-w*.64,y:p.y-h-3*s}],"#e2e4d8");
    polygon([{x:p.x,y:p.y-h-64*s},{x:p.x+w*.8,y:p.y-h-15*s},{x:p.x+w*.64,y:p.y-h-3*s},{x:p.x,y:p.y-h-49*s}],"#aab4a8");
    for(let i=0;i<6;i++)line([{x:p.x-w*.72+i*w*.12,y:p.y-h-(18+i*5.5)*s},{x:p.x-w*.57+i*w*.1,y:p.y-h-(5+i*5)*s}],"#d6dace55",.8*s);
    line([{x:p.x-w*.82,y:p.y-h-11*s},{x:p.x,y:p.y-h-64*s},{x:p.x+w*.8,y:p.y-h-15*s}],"#f9f6e8",2.8*s);
    for(let i=0;i<4;i++)drawWarmWindow(p.x-w*.51+i*15*s,p.y-h+6*s,11*s,16*s,s,"#4b3930");
    drawWoodDoor(p.x-w*.12,p.y+10*s,17*s,34*s,s,"#4b342d",true);
    for(let i=0;i<4;i++)drawWarmWindow(p.x-w*.52+i*15*s,p.y+16*s,10*s,14*s,s,"#4e3b31");
    polygon([{x:p.x-w*.61,y:p.y-h+3*s},{x:p.x+w*.54,y:p.y-h+3*s},{x:p.x+w*.54,y:p.y-h+8*s},{x:p.x-w*.61,y:p.y-h+8*s}],"#47342c");
    ctx.fillStyle="#dfc18b";ctx.font=`bold ${6*s}px Georgia`;ctx.textAlign="center";ctx.fillText("POSADA · LA ESTRELLA",p.x,p.y-h+7*s);
    const balconyY=p.y-h+32*s;line([{x:p.x-w*.6,y:balconyY},{x:p.x+w*.02,y:balconyY+11*s}],"#d1c1a0",2*s);
    for(let i=0;i<7;i++){const bx=p.x-w*.56+i*9*s;line([{x:bx,y:balconyY},{x:bx,y:balconyY+10*s}],"#4b392f",1*s);}
    line([{x:p.x-w*.6,y:balconyY+10*s},{x:p.x+w*.02,y:balconyY+21*s}],"#69513a",2*s);
    drawAnimatedChimney(p.x+31*s,p.y-h-47*s,s,"#74483a");drawAnimatedChimney(p.x-w*.32,p.y-h-44*s,s*.8,"#67463c");
    drawLightString(Array.from({length:12},(_,i)=>({x:p.x-w*.7+i*w*.12,y:p.y-h-(17+Math.abs(5-i)*3.5)*s})),s);
  }
  function drawWorkshop(x,y,s=1){
    const p=iso(x,y),w=96*s,h=49*s;
    ellipse(p.x,p.y+9*s,73*s,16*s,"#47574e88");
    polygon([{x:p.x,y:p.y-h},{x:p.x+w*.65,y:p.y-h-14*s},{x:p.x+w*.65,y:p.y+43*s},{x:p.x,y:p.y+54*s}],"#51453a");
    polygon([{x:p.x-w*.65,y:p.y-h-14*s},{x:p.x,y:p.y-h},{x:p.x,y:p.y+54*s},{x:p.x-w*.65,y:p.y+43*s}],"#75543e");
    drawFacadeTexture([{x:p.x-w*.65,y:p.y-h-14*s},{x:p.x,y:p.y-h},{x:p.x,y:p.y+54*s},{x:p.x-w*.65,y:p.y+43*s}],s);
    for(let i=0;i<7;i++)line([{x:p.x-w*.61,y:p.y-h+8*s+i*10*s},{x:p.x,y:p.y-h+19*s+i*10*s}],"#d7bd91",1.4*s);
    for(let i=0;i<3;i++)line([{x:p.x-w*.54+i*25*s,y:p.y-h-11*s},{x:p.x-w*.54+i*25*s,y:p.y+43*s}],"#46372c",3*s);
    polygon([{x:p.x-w*.83,y:p.y-h-11*s},{x:p.x-w*.2,y:p.y-h-49*s},{x:p.x-w*.2,y:p.y-h-15*s},{x:p.x+w*.12,y:p.y-h-48*s},{x:p.x+w*.12,y:p.y-h-13*s},{x:p.x+w*.48,y:p.y-h-41*s},{x:p.x+w*.48,y:p.y-h-5*s},{x:p.x+w*.75,y:p.y-h-16*s},{x:p.x+w*.62,y:p.y-h-2*s},{x:p.x,y:p.y-h+8*s},{x:p.x-w*.62,y:p.y-h-2*s}],"#4c4037");
    polygon([{x:p.x-w*.83,y:p.y-h-11*s},{x:p.x-w*.2,y:p.y-h-49*s},{x:p.x-w*.2,y:p.y-h-38*s},{x:p.x-w*.74,y:p.y-h-3*s}],"#e0e3d8");
    polygon([{x:p.x-w*.2,y:p.y-h-49*s},{x:p.x+w*.12,y:p.y-h-48*s},{x:p.x+w*.12,y:p.y-h-13*s},{x:p.x-w*.2,y:p.y-h-15*s}],"#aab5a8");
    polygon([{x:p.x+w*.12,y:p.y-h-48*s},{x:p.x+w*.48,y:p.y-h-41*s},{x:p.x+w*.48,y:p.y-h-5*s},{x:p.x+w*.12,y:p.y-h-13*s}],"#e3e5da");
    polygon([{x:p.x+w*.48,y:p.y-h-41*s},{x:p.x+w*.75,y:p.y-h-16*s},{x:p.x+w*.62,y:p.y-h-2*s},{x:p.x+w*.48,y:p.y-h-5*s}],"#aab4a8");
    for(let i=0;i<7;i++)line([{x:p.x-w*.78+i*w*.19,y:p.y-h-(15+i*4)*s},{x:p.x-w*.62+i*w*.15,y:p.y-h-(3+i*3)*s}],"#d5d9cd66",.9*s);
    drawWarmWindow(p.x-w*.48,p.y-h+5*s,19*s,20*s,s,"#514239");
    drawWoodDoor(p.x-w*.13,p.y+9*s,17*s,31*s,s,"#4a362c",false);
    drawWarmWindow(p.x+w*.16,p.y-h+10*s,20*s,18*s,s,"#493c32");
    for(let i=0;i<4;i++){const yy=p.y-h+13*s+i*4*s;line([{x:p.x+w*.18,y:yy},{x:p.x+w*.34,y:yy}],"#c4a875",.8*s);}
    drawAnimatedChimney(p.x+w*.27,p.y-h-54*s,s,"#704536");
    round(p.x+w*.36,p.y+24*s,15*s,13*s,1*s,"#9d5140");round(p.x+w*.34,p.y+20*s,19*s,5*s,1*s,"#d3bd8f");
    ctx.fillStyle="#e0c495";ctx.font=`bold ${6*s}px Georgia`;ctx.textAlign="center";ctx.fillText("TALLER DE REGALOS",p.x-w*.08,p.y-h+7*s);
    drawLightString(Array.from({length:10},(_,i)=>({x:p.x-w*.7+i*w*.14,y:p.y-h-(16+Math.abs(4-i)*2.5)*s})),s);
  }
  function drawTownHall(x,y,s=1){
    const p=iso(x,y),w=102*s,h=57*s;
    ellipse(p.x,p.y+10*s,78*s,16*s,"#46574e88");
    polygon([{x:p.x,y:p.y-h},{x:p.x+w*.65,y:p.y-h-13*s},{x:p.x+w*.65,y:p.y+46*s},{x:p.x,y:p.y+59*s}],"#666052");
    polygon([{x:p.x-w*.65,y:p.y-h-13*s},{x:p.x,y:p.y-h},{x:p.x,y:p.y+59*s},{x:p.x-w*.65,y:p.y+46*s}],"#b5a786");
    polygon([{x:p.x-w*.6,y:p.y+43*s},{x:p.x,y:p.y+55*s},{x:p.x,y:p.y+59*s},{x:p.x-w*.6,y:p.y+47*s}],"#77796c");
    drawFacadeTexture([{x:p.x-w*.65,y:p.y-h-13*s},{x:p.x,y:p.y-h},{x:p.x,y:p.y+59*s},{x:p.x-w*.65,y:p.y+46*s}],s);
    for(let i=0;i<5;i++)line([{x:p.x-w*.6,y:p.y-h+8*s+i*11*s},{x:p.x,y:p.y-h+19*s+i*11*s}],"#514d4255",1*s);
    for(let i=0;i<3;i++)line([{x:p.x-w*.52+i*25*s,y:p.y-h-10*s},{x:p.x-w*.52+i*25*s,y:p.y+45*s}],"#685d47",2.5*s);
    polygon([{x:p.x-w*.76,y:p.y-h-11*s},{x:p.x,y:p.y-h-54*s},{x:p.x+w*.76,y:p.y-h-13*s},{x:p.x+w*.61,y:p.y-h-2*s},{x:p.x,y:p.y-h-39*s},{x:p.x-w*.61,y:p.y-h-2*s}],"#53574b");
    polygon([{x:p.x-w*.78,y:p.y-h-9*s},{x:p.x,y:p.y-h-54*s},{x:p.x-w*.61,y:p.y-h-2*s}],"#e1e3d8");
    polygon([{x:p.x,y:p.y-h-54*s},{x:p.x+w*.76,y:p.y-h-13*s},{x:p.x+w*.61,y:p.y-h-2*s},{x:p.x,y:p.y-h-39*s}],"#a8b2a7");
    line([{x:p.x-w*.78,y:p.y-h-9*s},{x:p.x,y:p.y-h-54*s},{x:p.x+w*.76,y:p.y-h-13*s}],"#f9f6e9",2.6*s);
    for(let i=0;i<3;i++){drawWarmWindow(p.x-w*.5+i*20*s,p.y-h+10*s,13*s,17*s,s,"#65583f");drawWarmWindow(p.x-w*.5+i*20*s,p.y+20*s,12*s,15*s,s,"#65583f");}
    drawWoodDoor(p.x-w*.13,p.y+14*s,18*s,34*s,s,"#62503c",true);
    polygon([{x:p.x-w*.22,y:p.y-h-2*s},{x:p.x,y:p.y-h-24*s},{x:p.x+w*.22,y:p.y-h-2*s}],"#68614f");
    polygon([{x:p.x-w*.29,y:p.y-h-1*s},{x:p.x,y:p.y-h-28*s},{x:p.x+w*.29,y:p.y-h-1*s}],"#e1e3d8");
    polygon([{x:p.x-w*.25,y:p.y-h+25*s},{x:p.x+w*.25,y:p.y-h+25*s},{x:p.x+w*.25,y:p.y-h-93*s},{x:p.x-w*.25,y:p.y-h-93*s}],"#9d9071");
    polygon([{x:p.x-w*.2,y:p.y-h+20*s},{x:p.x+w*.2,y:p.y-h+20*s},{x:p.x+w*.2,y:p.y-h-89*s},{x:p.x-w*.2,y:p.y-h-89*s}],"#bcb18e");
    for(let i=0;i<4;i++)line([{x:p.x-w*.23+i*12*s,y:p.y-h+18*s},{x:p.x-w*.23+i*12*s,y:p.y-h-88*s}],"#71654e",1.5*s);
    for(let i=0;i<3;i++)line([{x:p.x-w*.19,y:p.y-h-5*s-i*24*s},{x:p.x+w*.19,y:p.y-h-5*s-i*24*s}],"#70644d",1.4*s);
    const clockY=p.y-h-57*s;ellipse(p.x,clockY,12*s,12*s,"#e4d6b4");ellipse(p.x,clockY,9*s,9*s,"#34413a");
    for(let i=0;i<12;i++){const a=i*Math.PI/6;line([{x:p.x+Math.sin(a)*6*s,y:clockY-Math.cos(a)*6*s},{x:p.x+Math.sin(a)*7.5*s,y:clockY-Math.cos(a)*7.5*s}],"#dfc98e",.9*s);}
    line([{x:p.x,y:clockY},{x:p.x,y:clockY-5*s}],"#f0dca9",1.3*s);line([{x:p.x,y:clockY},{x:p.x+4*s,y:clockY+2*s}],"#f0dca9",1.2*s);ellipse(p.x,clockY,1.5*s,1.5*s,"#f0dca9");
    polygon([{x:p.x-w*.28,y:p.y-h-93*s},{x:p.x,y:p.y-h-116*s},{x:p.x+w*.28,y:p.y-h-93*s},{x:p.x+w*.2,y:p.y-h-87*s},{x:p.x,y:p.y-h-105*s},{x:p.x-w*.2,y:p.y-h-87*s}],"#4a4b41");
    polygon([{x:p.x-w*.3,y:p.y-h-91*s},{x:p.x,y:p.y-h-116*s},{x:p.x-w*.2,y:p.y-h-87*s}],"#e5e5d9");
    polygon([{x:p.x,y:p.y-h-116*s},{x:p.x+w*.28,y:p.y-h-93*s},{x:p.x+w*.2,y:p.y-h-87*s},{x:p.x,y:p.y-h-105*s}],"#aab2a7");
    line([{x:p.x,y:p.y-h-120*s},{x:p.x,y:p.y-h-115*s}],"#c4a96e",1.4*s);
    polygon([{x:p.x-w*.68,y:p.y-h-6*s},{x:p.x+w*.52,y:p.y-h-6*s},{x:p.x+w*.52,y:p.y-h+1*s},{x:p.x-w*.68,y:p.y-h+1*s}],"#756348");
    ctx.fillStyle="#e5d6b3";ctx.font=`bold ${6*s}px Georgia`;ctx.textAlign="center";ctx.fillText("AYUNTAMIENTO",p.x,p.y-h-1*s);
    drawAnimatedChimney(p.x+w*.43,p.y-h-37*s,s,"#705145");
    drawLightString(Array.from({length:13},(_,i)=>({x:p.x-w*.67+i*w*.11,y:p.y-h-(13+Math.abs(6-i)*2.5)*s})),s);
  }
  function drawPerson(person){
    const {x,y,phase,scale,coat,scarf,hat,age,activity}=person,p=iso(x,y),walk=Math.sin(elapsed*4.4+phase),gesture=Math.sin(elapsed*1.7+phase);
    const moving=activity==="walk",stride=moving?walk*3.8*scale:Math.sin(elapsed*2.1+phase)*.8*scale,bob=(moving?Math.abs(walk)*1.1:Math.sin(elapsed*1.9+phase)*.6)*scale;
    ellipse(p.x,p.y+4*scale,12*scale,4*scale,"#40534a77");
    ctx.save();ctx.translate(p.x,p.y+bob);
    const leg=ctx.createLinearGradient(-6*scale,-7*scale,7*scale,9*scale);leg.addColorStop(0,"#363734");leg.addColorStop(1,"#1f2726");
    for(let side=-1;side<=1;side+=2){
      const swing=stride*side,kneeX=side*4*scale+swing*.42;
      ctx.beginPath();ctx.moveTo(side*4*scale,-10*scale);ctx.quadraticCurveTo(side*5*scale+swing*.3,-4*scale,kneeX,-1*scale);ctx.lineTo(side*4*scale+swing,6*scale);ctx.strokeStyle=leg;ctx.lineWidth=4.2*scale;ctx.lineCap="round";ctx.lineJoin="round";ctx.stroke();
      ellipse(kneeX,-1*scale,2.1*scale,2.3*scale,coat);
      round(side*4*scale+swing-3*scale,5*scale,7*scale,4*scale,1.5*scale,"#242b29");
      line([{x:side*4*scale+swing-2*scale,y:8*scale},{x:side*4*scale+swing+3*scale,y:8*scale}],"#c5b99c",.7*scale);
    }
    const body=ctx.createLinearGradient(-11*scale,-37*scale,12*scale,-5*scale);body.addColorStop(0,"#8a7760");body.addColorStop(.18,coat);body.addColorStop(.72,coat);body.addColorStop(1,"#242c28");
    ctx.beginPath();ctx.moveTo(-7*scale,-37*scale);ctx.quadraticCurveTo(-11*scale,-34*scale,-10*scale,-26*scale);ctx.lineTo(-8*scale,-11*scale);ctx.quadraticCurveTo(0,-8*scale,8*scale,-11*scale);ctx.lineTo(10*scale,-27*scale);ctx.quadraticCurveTo(10*scale,-35*scale,6*scale,-37*scale);ctx.closePath();ctx.fillStyle=body;ctx.fill();
    polygon([{x:-6*scale,y:-35*scale},{x:-1*scale,y:-32*scale},{x:-3*scale,y:-12*scale},{x:-8*scale,y:-12*scale}],"#ffffff12");
    line([{x:-8*scale,y:-13*scale},{x:8*scale,y:-13*scale}],"#d7c8aa",1.1*scale);
    for(let i=0;i<3;i++)ellipse(0,-29*scale+i*6*scale,1.1*scale,1.1*scale,"#c6a66f");
    polygon([{x:-8*scale,y:-35*scale},{x:-2*scale,y:-31*scale},{x:0,y:-25*scale},{x:-5*scale,y:-28*scale}],"#d6c6a8");
    round(-10*scale,-37*scale,20*scale,4*scale,1.8*scale,scarf);
    const scarfSwing=Math.sin(elapsed*2.2+phase)*1.8*scale;line([{x:5*scale,y:-34*scale},{x:9*scale,y:-26*scale+scarfSwing},{x:7*scale,y:-20*scale+scarfSwing}],scarf,2.4*scale);
    for(let side=-1;side<=1;side+=2){
      const elbowY=activity==="talk"?-26*scale+gesture*1.8*scale:-25*scale+stride*side*.3;
      const handX=activity==="talk"?side*(13+gesture*2)*scale:side*(11+stride*side*.55)*scale;
      ctx.beginPath();ctx.moveTo(side*7*scale,-33*scale);ctx.quadraticCurveTo(side*12*scale,elbowY,handX,-18*scale+stride*side*.35);ctx.strokeStyle=body;ctx.lineWidth=5.1*scale;ctx.lineCap="round";ctx.stroke();
      ellipse(handX,-17*scale+stride*side*.35,2.3*scale,2.5*scale,"#bd9d7c");
      if(activity==="carry"&&side===1){round(handX+1*scale,-17*scale,5*scale,5*scale,1*scale,"#845642");line([{x:handX+2*scale,y:-18*scale},{x:handX+5*scale,y:-18*scale}],"#d2b673",.8*scale);}
    }
    const skin=ctx.createRadialGradient(-2*scale,-45*scale,1*scale,0,-43*scale,9*scale);skin.addColorStop(0,"#e5c4a0");skin.addColorStop(1,"#ad8169");
    ellipse(0,-44*scale,5.5*scale,7.2*scale,skin);
    ellipse(-5.4*scale,-43.7*scale,1.3*scale,2*scale,"#b98e72");ellipse(5.4*scale,-43.7*scale,1.3*scale,2*scale,"#b98e72");
    ellipse(-2*scale,-44.3*scale,.65*scale,.75*scale,"#2b2b26");ellipse(2*scale,-44.3*scale,.65*scale,.75*scale,"#2b2b26");
    line([{x:-3*scale,y:-47*scale},{x:-1.5*scale,y:-47.3*scale}],"#625247",.7*scale);line([{x:1.5*scale,y:-47.3*scale},{x:3*scale,y:-47*scale}],"#625247",.7*scale);
    ellipse(0,-42*scale,.7*scale,1*scale,"#9c735f");
    if(age==="elder"){line([{x:-3.8*scale,y:-40*scale},{x:-2.7*scale,y:-39.7*scale}],"#856a5b",.55*scale);line([{x:2.7*scale,y:-39.7*scale},{x:3.8*scale,y:-40*scale}],"#856a5b",.55*scale);ellipse(-5.4*scale,-43.5*scale,1.2*scale,2*scale,"#d9d4c7");ellipse(5.4*scale,-43.5*scale,1.2*scale,2*scale,"#d9d4c7");}
    if(hat==="fur"){
      polygon([{x:-6*scale,y:-48*scale},{x:-4*scale,y:-54*scale},{x:2*scale,y:-57*scale},{x:7*scale,y:-51*scale},{x:6*scale,y:-48*scale}],"#403a33");
      round(-7*scale,-50*scale,14*scale,3*scale,1.5*scale,"#d9d1c0");line([{x:-4*scale,y:-53*scale},{x:-1*scale,y:-55*scale},{x:2*scale,y:-55*scale}],"#897b68",.7*scale);
    }else if(hat==="hood"){
      ctx.beginPath();ctx.ellipse(0,-45*scale,7.5*scale,9*scale,0,Math.PI,Math.PI*2);ctx.lineTo(7*scale,-43*scale);ctx.strokeStyle="#d0c3a9";ctx.lineWidth=2.2*scale;ctx.stroke();
      ctx.beginPath();ctx.ellipse(0,-45*scale,7.5*scale,9*scale,0,Math.PI,Math.PI*2);ctx.fillStyle=coat;ctx.fill();
    }else if(hat==="flat"){
      round(-7*scale,-51*scale,13*scale,4*scale,2*scale,"#594738");polygon([{x:-7*scale,y:-49*scale},{x:5*scale,y:-49*scale},{x:8*scale,y:-47*scale},{x:-7*scale,y:-47*scale}],"#4b3b31");
    }else{
      ctx.beginPath();ctx.ellipse(0,-50*scale,7*scale,5*scale,0,Math.PI,Math.PI*2);ctx.fillStyle=coat;ctx.fill();round(-7*scale,-50*scale,14*scale,2.5*scale,1*scale,scarf);
      for(let i=-2;i<=2;i++)line([{x:i*2.2*scale,y:-53*scale},{x:i*2.2*scale,y:-50*scale}],"#d3c4a955",.6*scale);
    }
    ctx.restore();
  }
  function drawSantaFigure(x,y,s=1,activity="walk",phase=0,grounded=true){
    const walk=Math.sin(phase*5.2),wave=Math.sin(phase*8),bob=activity==="walk"?Math.abs(walk)*1.4*s:Math.sin(phase*2)*.45*s;
    if(grounded)ellipse(x,y+5*s,14*s,4*s,"#3d464077");
    ctx.save();ctx.translate(x,y+bob);ctx.scale(s,s);
    const seated=activity==="ride";
    const stride=activity==="walk"?walk*4:0;
    const trouser=ctx.createLinearGradient(-8,-15,8,7);trouser.addColorStop(0,"#5b3734");trouser.addColorStop(1,"#2c2927");
    if(seated){
      line([{x:-5,y:-12},{x:-10,y:-5},{x:-1,y:-1}],"#302c29",5);line([{x:3,y:-12},{x:10,y:-7},{x:15,y:-8}],"#302c29",5);
      line([{x:-1,y:-1},{x:6,y:1}],"#151a1b",3.5);line([{x:14,y:-8},{x:20,y:-7}],"#151a1b",3.5);
    }else{
      for(let side=-1;side<=1;side+=2){const legX=side*4+stride*side,kneeX=side*5+stride*side*.4;ctx.beginPath();ctx.moveTo(side*4,-12);ctx.quadraticCurveTo(kneeX,-5,legX,1);ctx.lineTo(legX+stride*.3,8);ctx.strokeStyle=trouser;ctx.lineWidth=5;ctx.lineCap="round";ctx.stroke();ellipse(kneeX,-5,2.4,2.2,"#6e3d37");round(legX+stride*.3-4,6,9,4,2,"#171c1e");line([{x:legX+stride*.3-2,y:8},{x:legX+stride*.3+3,y:8}],"#b9a783",.8);}
    }
    ctx.beginPath();ctx.moveTo(-8,-41);ctx.quadraticCurveTo(-12,-38,-12,-29);ctx.lineTo(-9,-12);ctx.quadraticCurveTo(0,-9,10,-12);ctx.lineTo(12,-29);ctx.quadraticCurveTo(11,-38,7,-41);ctx.closePath();
    const coat=ctx.createLinearGradient(-12,-37,13,-12);coat.addColorStop(0,"#a34c43");coat.addColorStop(.42,"#873833");coat.addColorStop(1,"#572d2b");ctx.fillStyle=coat;ctx.fill();
    polygon([{x:-11,y:-15},{x:0,y:-12},{x:10,y:-15},{x:10,y:-11},{x:-9,y:-10}],"#eee7d7");
    round(-10,-31,20,3.5,1.5,"#eee8d7");round(-9,-22,18,4,1,"#232725");
    round(-2,-22,5,4,1,"#c6a057");ellipse(.5,-20,1,1,"#f1d58a");
    for(let i=0;i<4;i++)ellipse(0,-36+i*5,1,1,"#d9bb77");
    polygon([{x:-9,y:-40},{x:-2,y:-37},{x:0,y:-29},{x:-5,y:-32}],"#b96b5d");polygon([{x:9,y:-40},{x:2,y:-37},{x:0,y:-29},{x:5,y:-32}],"#6d302c");
    round(-12,-39,6,4,2,"#f1ece0");round(7,-39,6,4,2,"#eee8d7");
    const sack=ctx.createRadialGradient(-14,-31,2,-13,-26,11);sack.addColorStop(0,"#9b6150");sack.addColorStop(1,"#59372f");ellipse(-14,-27,8,11,sack);line([{x:-10,y:-37},{x:-7,y:-31},{x:-7,y:-25}],"#c5a15e",1.3);
    const waving=activity==="wave",delivering=activity==="deliver";
    ctx.beginPath();ctx.moveTo(-8,-38);ctx.quadraticCurveTo(-14,-31,-12+stride*.35,-24);ctx.strokeStyle=coat;ctx.lineWidth=6;ctx.lineCap="round";ctx.stroke();
    ellipse(-12+stride*.35,-23,3,3,"#eee8d7");ellipse(-12+stride*.35,-20,2.3,2.3,"#282b28");
    let elbowX=waving?12:delivering?14:11+walk*2;
    let elbowY=waving?-43:delivering?-23:-27-walk*2;
    let handX=waving?15:delivering?20:11-walk*2;
    let handY=waving?-52:delivering?-17:-21+walk*2;
    ctx.beginPath();ctx.moveTo(8,-38);ctx.quadraticCurveTo(elbowX,elbowY,handX,handY);ctx.strokeStyle=coat;ctx.lineWidth=6;ctx.lineCap="round";ctx.stroke();
    round(handX-2.7,handY-2.4,5.5,5,2.2,"#292c29");
    if(waving){ctx.beginPath();ctx.moveTo(handX,handY);ctx.quadraticCurveTo(handX+3,-54+wave,handX+1,-59+wave);ctx.strokeStyle="#292c29";ctx.lineWidth=3.3;ctx.lineCap="round";ctx.stroke();}
    if(delivering){
      const gx=handX+5,gy=handY-1;round(gx-4,gy-4,9,8,1,"#9d4b3f");round(gx-.8,gy-4,2,8,.5,"#d8ba75");round(gx-4.5,gy-5,10,2,1,"#d4b16a");
      ctx.shadowColor="#f1c976";ctx.shadowBlur=8;ellipse(gx,gy-7,1.3,1.3,"#ffe7aa");ctx.shadowBlur=0;
    }
    const face=ctx.createRadialGradient(-2,-51,1,0,-49,10);face.addColorStop(0,"#f0cfaa");face.addColorStop(1,"#bd8e6e");ellipse(0,-50,7.6,9,face);
    ellipse(-7.1,-49,1.6,2.2,"#bd8d6e");ellipse(7.1,-49,1.6,2.2,"#bd8d6e");
    ellipse(-2.8,-51,1,1.1,"#382d29");ellipse(2.8,-51,1,1.1,"#382d29");
    ellipse(-4.5,-47,2,1,"#d89579");ellipse(4.5,-47,2,1,"#d89579");ellipse(0,-47,1.5,1.7,"#cc9876");
    ctx.beginPath();ctx.moveTo(-6,-46);ctx.quadraticCurveTo(-9,-40,-6,-34);ctx.quadraticCurveTo(0,-29,6,-34);ctx.quadraticCurveTo(10,-41,6,-46);ctx.quadraticCurveTo(4,-41,0,-42);ctx.quadraticCurveTo(-4,-41,-6,-46);ctx.closePath();
    const beard=ctx.createLinearGradient(-8,-46,8,-31);beard.addColorStop(0,"#fffdf3");beard.addColorStop(.48,"#e4e0d5");beard.addColorStop(1,"#bdb9ae");ctx.fillStyle=beard;ctx.fill();
    for(let i=-3;i<=3;i++){ctx.beginPath();ctx.moveTo(i*1.6,-43);ctx.quadraticCurveTo(i*2.2,-37,i*1.4,-33-Math.abs(i)*.45);ctx.strokeStyle=i%2?"#fffdf5":"#a8a69e";ctx.lineWidth=.65;ctx.stroke();}
    ctx.beginPath();ctx.moveTo(-7,-44);ctx.quadraticCurveTo(-4,-49,0,-45);ctx.quadraticCurveTo(4,-49,7,-44);ctx.quadraticCurveTo(5,-41,0,-43);ctx.quadraticCurveTo(-4,-41,-7,-44);ctx.fillStyle="#f8f5eb";ctx.fill();
    ctx.beginPath();ctx.moveTo(-8,-56);ctx.quadraticCurveTo(-6,-62,0,-63);ctx.quadraticCurveTo(8,-62,8,-54);ctx.lineTo(6,-53);ctx.quadraticCurveTo(0,-56,-7,-52);ctx.closePath();ctx.fillStyle="#963b34";ctx.fill();
    polygon([{x:-8,y:-55},{x:7,y:-55},{x:8,y:-52},{x:-8,y:-52}],"#f0ece1");
    for(let i=0;i<5;i++)ellipse(-6+i*3,-53,1.1,.7,i%2?"#c9c4b8":"#fffdf5");
    ellipse(1,-63,2.3,2.3,"#f2eee2");
    ctx.restore();
  }
  function drawSnowman(x,y){
    const p=iso(x,y),drift=Math.sin(elapsed*1.3)*.4;ellipse(p.x,p.y+4,15,5,"#65786f88");
    const lower=ctx.createRadialGradient(p.x-5,p.y-12,2,p.x,p.y-10,15);lower.addColorStop(0,"#fffef7");lower.addColorStop(.72,"#e2e5df");lower.addColorStop(1,"#aebbb4");ellipse(p.x,p.y-10,13,14,lower);
    const middle=ctx.createRadialGradient(p.x-4,p.y-26,1,p.x,p.y-25,10);middle.addColorStop(0,"#fffef9");middle.addColorStop(1,"#c6d0cc");ellipse(p.x,p.y-25,9,9,middle);
    const head=ctx.createRadialGradient(p.x-2,p.y-37,1,p.x,p.y-37,7);head.addColorStop(0,"#fffef7");head.addColorStop(1,"#cbd4cf");ellipse(p.x,p.y-37,6.4,7,head);
    line([{x:p.x-10,y:p.y-28},{x:p.x-15,y:p.y-33},{x:p.x-20+drift,y:p.y-35}],"#665441",1.7);line([{x:p.x+9,y:p.y-28},{x:p.x+14,y:p.y-34},{x:p.x+18-drift,y:p.y-35}],"#665441",1.7);
    for(let i=0;i<4;i++)ellipse(p.x-1+i*1.3,p.y-37, .65,.65,"#343934");
    ellipse(p.x-2,p.y-39,.65,.8,"#27312f");ellipse(p.x+2,p.y-39,.65,.8,"#27312f");
    polygon([{x:p.x+3,y:p.y-37},{x:p.x+14,y:p.y-35+drift},{x:p.x+3,y:p.y-34}],"#c87946");
    line([{x:p.x-8,y:p.y-21},{x:p.x+8,y:p.y-22}],"#70463c",3.4);line([{x:p.x-6,y:p.y-18},{x:p.x+7,y:p.y-19}],"#d0b57c",1);
    for(let i=0;i<3;i++)ellipse(p.x,p.y-27+i*6,1,1,"#37423f");
    polygon([{x:p.x-8,y:p.y-46},{x:p.x-6,y:p.y-53},{x:p.x+4,y:p.y-53},{x:p.x+8,y:p.y-46}],"#493d35");
    ellipse(p.x,p.y-53,7,1.4,"#e4e1d7");
    for(let i=0;i<3;i++)ellipse(p.x-4+i*4,p.y-53,.8,.6,"#d6d3ca");
  }
  function drawDeerModel(x,y,s=1,phase=0,redNose=false,airborne=false){
    const gait=Math.sin(phase),lift=Math.sin(phase*2.1)*1.1*s,bob=Math.sin(phase*2)*.65*s;
    ctx.save();ctx.translate(x,y+bob);ctx.scale(s,s);
    if(!airborne)ellipse(0,4,23,5,"#47585066");
    const legColor=ctx.createLinearGradient(-15,-9,16,2);legColor.addColorStop(0,"#704a35");legColor.addColorStop(1,"#392e28");
    const legs=[[-15,-21,1],[-7,-18,-1],[7,-19,1],[15,-21,-1]];
    legs.forEach(([hipX,hipY,direction],i)=>{
      const swing=Math.sin(phase*1.4+i*Math.PI)*4*s*(airborne?1.35:1),kneeX=hipX+direction*2*s+swing*.45,kneeY=-8*s+(i%2)*2*s+lift;
      ctx.beginPath();ctx.moveTo(hipX*s,hipY*s);ctx.quadraticCurveTo((hipX*s+kneeX)/2,kneeY-5*s,kneeX,kneeY);ctx.lineTo(hipX*s+swing,2*s+lift);ctx.strokeStyle=legColor;ctx.lineWidth=3.5;ctx.lineCap="round";ctx.lineJoin="round";ctx.stroke();
      ellipse(kneeX,kneeY,2*s,2.2*s,"#815a3d");
      polygon([{x:hipX*s+swing-2*s,y:1*s+lift},{x:hipX*s+swing+2*s,y:1*s+lift},{x:hipX*s+swing+3*s,y:4*s+lift},{x:hipX*s+swing-2*s,y:4*s+lift}],"#332c27");
    });
    const fur=ctx.createLinearGradient(-22,-34,20,-8);fur.addColorStop(0,"#b78657");fur.addColorStop(.35,"#8d5b3b");fur.addColorStop(.72,"#70482f");fur.addColorStop(1,"#49372c");
    ctx.beginPath();ctx.moveTo(-24,-24);ctx.quadraticCurveTo(-23,-34,-13,-34);ctx.quadraticCurveTo(-4,-39,8,-31);ctx.quadraticCurveTo(21,-30,22,-21);ctx.quadraticCurveTo(18,-12,7,-12);ctx.quadraticCurveTo(-7,-10,-20,-15);ctx.quadraticCurveTo(-26,-18,-24,-24);ctx.closePath();ctx.fillStyle=fur;ctx.fill();
    ctx.beginPath();ctx.moveTo(5,-30);ctx.quadraticCurveTo(9,-37,10,-47);ctx.quadraticCurveTo(14,-53,21,-50);ctx.lineTo(29,-45);ctx.quadraticCurveTo(28,-39,21,-37);ctx.quadraticCurveTo(17,-30,14,-23);ctx.closePath();
    const neck=ctx.createLinearGradient(8,-50,25,-25);neck.addColorStop(0,"#bd8d5e");neck.addColorStop(.55,"#97643f");neck.addColorStop(1,"#50382c");ctx.fillStyle=neck;ctx.fill();
    ctx.beginPath();ctx.moveTo(16,-51);ctx.quadraticCurveTo(18,-59,26,-58);ctx.quadraticCurveTo(33,-56,34,-50);ctx.quadraticCurveTo(32,-46,26,-44);ctx.lineTo(17,-46);ctx.closePath();ctx.fillStyle=fur;ctx.fill();
    ctx.beginPath();ctx.moveTo(25,-46);ctx.quadraticCurveTo(32,-48,37,-44);ctx.quadraticCurveTo(35,-40,28,-40);ctx.lineTo(23,-42);ctx.closePath();ctx.fillStyle="#9f6946";ctx.fill();
    const earTilt=Math.sin(phase*.7)*1.5;
    ctx.beginPath();ctx.moveTo(18,-54);ctx.quadraticCurveTo(11,-61+earTilt,7,-60);ctx.quadraticCurveTo(10,-54,18,-51);ctx.fillStyle="#8d5d3c";ctx.fill();
    ctx.beginPath();ctx.moveTo(23,-55);ctx.quadraticCurveTo(28,-63-earTilt,32,-62);ctx.quadraticCurveTo(31,-55,25,-52);ctx.fillStyle="#765036";ctx.fill();
    const antler="#d9c8a4";
    ctx.beginPath();ctx.moveTo(20,-56);ctx.quadraticCurveTo(17,-64,15,-69);ctx.quadraticCurveTo(14,-73,11,-75);ctx.moveTo(16,-68);ctx.quadraticCurveTo(20,-72,20,-76);ctx.moveTo(17,-64);ctx.quadraticCurveTo(12,-67,10,-70);
    ctx.moveTo(26,-56);ctx.quadraticCurveTo(29,-64,31,-69);ctx.quadraticCurveTo(33,-73,36,-74);ctx.moveTo(31,-68);ctx.quadraticCurveTo(27,-72,27,-76);ctx.moveTo(30,-64);ctx.quadraticCurveTo(35,-67,37,-70);
    ctx.strokeStyle="#5b4735";ctx.lineWidth=3.4;ctx.lineCap="round";ctx.stroke();ctx.strokeStyle=antler;ctx.lineWidth=2.2;ctx.stroke();
    const blink=(Math.sin((elapsed+phase)*1.7)>0.985)?0.35:1;ellipse(27,-51,2.7,3*blink,"#f1e8d5");ellipse(28,-51,1.1,1.5*blink,"#29302b");ellipse(28.3,-51.6,.45,.5,"#fff");
    line([{x:23,y:-55},{x:28,y:-55}],"#593d2e",1.1);
    for(let i=0;i<9;i++){const fx=-19+i*4.2,fy=-26+Math.sin(i*1.7)*3;line([{x:fx,y:fy},{x:fx+2,y:fy-1.6}],"#e2c18e55",.8);}
    ctx.beginPath();ctx.moveTo(-20,-28);ctx.quadraticCurveTo(0,-17,16,-24);ctx.strokeStyle="#4a3329";ctx.lineWidth=2.5;ctx.stroke();
    ctx.beginPath();ctx.moveTo(-9,-32);ctx.quadraticCurveTo(-3,-24,2,-17);ctx.strokeStyle="#53392b";ctx.lineWidth=2;ctx.stroke();
    ellipse(2,-17,3.4,3.2,"#c4a05f");ellipse(2,-17,1.2,1.5,"#f0d68e");
    line([{x:-22,y:-23},{x:-26,y:-18},{x:-30+Math.sin(phase*3)*2,y:-20}],"#70482f",2);
    if(redNose){ctx.save();ctx.shadowColor="#f04a3f";ctx.shadowBlur=13;ellipse(36,-44,2.7,2.7,"#fa5149");ctx.restore();}else ellipse(36,-44,1.8,1.5,"#573a2d");
    ctx.restore();
  }
  function drawReindeer(x,y,s=1,redNose=false,phase=0){
    const p=iso(x,y);drawDeerModel(p.x,p.y,s,elapsed*2.2+phase,redNose,false);
  }
  function drawPlayer(){
    const p=iso(player.x,player.y),step=Math.sin(player.walk),breath=Math.sin(elapsed*2)*.5,bob=(player.walk?Math.abs(step)*1.2:breath)*1.1;
    ellipse(p.x,p.y+5,12,4,"#42544d88");
    ctx.save();ctx.translate(p.x,p.y+bob);
    const leg=ctx.createLinearGradient(-6,-5,6,9);leg.addColorStop(0,"#39413c");leg.addColorStop(1,"#202725");
    for(let side=-1;side<=1;side+=2){const swing=step*side*3.5,knee=side*4+swing*.4;ctx.beginPath();ctx.moveTo(side*4,-12);ctx.quadraticCurveTo(knee,-5,side*4+swing,1);ctx.lineTo(side*4+swing,8);ctx.strokeStyle=leg;ctx.lineWidth=4.7;ctx.lineCap="round";ctx.stroke();ellipse(knee,-5,2,2,"#465149");round(side*4+swing-3,6,8,4,1.5,"#1d2222");}
    const coat=ctx.createLinearGradient(-10,-39,11,-8);coat.addColorStop(0,"#587064");coat.addColorStop(.45,"#365347");coat.addColorStop(1,"#263b35");
    ctx.beginPath();ctx.moveTo(-7,-39);ctx.quadraticCurveTo(-11,-36,-10,-28);ctx.lineTo(-9,-12);ctx.quadraticCurveTo(0,-8,9,-12);ctx.lineTo(10,-29);ctx.quadraticCurveTo(9,-37,6,-39);ctx.closePath();ctx.fillStyle=coat;ctx.fill();
    polygon([{x:-7,y:-38},{x:-1,y:-34},{x:-3,y:-12},{x:-9,y:-12}],"#ffffff12");
    round(-10,-39,20,4,2,"#d4c7a8");line([{x:0,y:-35},{x:0,y:-12}],"#d0b57b",1);
    for(let i=0;i<3;i++)ellipse(0,-29+i*6,1,1,"#c8a86c");
    line([{x:-6,y:-38},{x:-10,y:-30},{x:-8,y:-23+step*1.5}],"#ad5148",3);line([{x:-8,y:-23+step*1.5},{x:-6,y:-19+step*1.5}],"#caa96b",2);
    for(let side=-1;side<=1;side+=2){const swing=step*side;ctx.beginPath();ctx.moveTo(side*7,-35);ctx.quadraticCurveTo(side*12,-28+swing*.4,side*10+swing*.4,-19);ctx.strokeStyle=coat;ctx.lineWidth=5.2;ctx.lineCap="round";ctx.stroke();round(side*10+swing*.4-2.3,-20,4.5,4,2,"#292c28");}
    ellipse(-11,-28,6,8,"#604a3b");line([{x:-7,y:-33},{x:-5,y:-18}],"#c5a56c",1.2);
    const face=ctx.createRadialGradient(-2,-48,1,0,-47,9);face.addColorStop(0,"#e1c09a");face.addColorStop(1,"#aa8069");ellipse(0,-47,5.8,7.2,face);
    ellipse(-2,-48, .65,.8,"#292b27");ellipse(2,-48,.65,.8,"#292b27");ellipse(0,-45,.7,.9,"#98725f");
    ctx.beginPath();ctx.ellipse(0,-52,7,5,0,Math.PI,Math.PI*2);ctx.fillStyle="#713f39";ctx.fill();round(-7,-52,14,2.5,1,"#e2d8c3");
    for(let i=-2;i<=2;i++)line([{x:i*2.5,y:-55},{x:i*2.5,y:-52}],"#d8c39b77",.6);
    round(5,-37,7,8,2,"#9b7450");line([{x:7,y:-36},{x:9,y:-31}],"#d6bd8b",1);
    ctx.restore();
  }
  function drawSleigh(){
    const x=(elapsed*48)%(W+260)-130,y=58+Math.sin(elapsed*1.35)*16;
    ctx.save();ctx.translate(x,y);
    for(let i=0;i<3;i++)drawDeerModel(-74+i*22,-4+Math.sin(elapsed*8+i)*1.5,.58,elapsed*5+i*1.7,i===0,true);
    ctx.beginPath();ctx.moveTo(-83,2);ctx.quadraticCurveTo(-35,14,1,7);ctx.strokeStyle="#8b6940";ctx.lineWidth=1.5;ctx.stroke();
    ctx.beginPath();ctx.moveTo(5,2);ctx.quadraticCurveTo(18,-4,25,-12);ctx.quadraticCurveTo(30,-18,24,-22);ctx.quadraticCurveTo(17,-25,12,-20);ctx.lineTo(13,-14);ctx.quadraticCurveTo(20,-18,22,-14);ctx.lineTo(19,5);ctx.closePath();
    const sleigh=ctx.createLinearGradient(12,-23,30,7);sleigh.addColorStop(0,"#a64c40");sleigh.addColorStop(.5,"#77332e");sleigh.addColorStop(1,"#4d2927");ctx.fillStyle=sleigh;ctx.fill();
    ctx.strokeStyle="#d1ac68";ctx.lineWidth=2;ctx.stroke();
    ctx.beginPath();ctx.moveTo(9,8);ctx.quadraticCurveTo(25,15,41,7);ctx.quadraticCurveTo(48,5,45,2);ctx.strokeStyle="#d7bb7f";ctx.lineWidth=2;ctx.stroke();
    line([{x:16,y:-18},{x:31,y:-20},{x:40,y:-14}],"#e0c989",1.2);
    drawSantaFigure(28,-4,.56,Math.sin(elapsed*.5)>.5?"wave":"ride",elapsed,false);
    ctx.restore();
  }
  function drawSanta(){
    const p=iso(santa.x,santa.y),cycle=elapsed%16;
    santa.activity=cycle<8?"walk":cycle<11?"wave":"deliver";
    santa.phase=elapsed;
    drawSantaFigure(p.x,p.y,1.16,santa.activity,santa.phase,true);
  }
  function drawBunting(){
    const a=iso(-190,-150,105),b=iso(190,-150,105),flags=7;
    const cord=Array.from({length:25},(_,i)=>{const t=i/24;return{x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t+Math.sin(t*Math.PI)*9};});
    line(cord,"#564a38",1);
    for(let i=0;i<flags;i++){
      const t=(i+1)/(flags+1),x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t+Math.sin(t*Math.PI)*9,sway=Math.sin(elapsed*2+i*.9)*2;
      polygon([{x:x-5,y:y-1},{x:x+5,y:y-1},{x:x+sway,y:y+11+sway*.4} ],["#9c5145","#c2a15d","#44634f"][i%3]);
      line([{x:x-4,y:y},{x:x+4,y:y}],"#e2d3b1a0",.7);
    }
  }
  function drawLanterns(){
    for(let i=0;i<6;i++){
      const p=iso(-330+i*130,35),flicker=.82+.18*Math.sin(elapsed*2.5+i*1.8);
      const glow=ctx.createRadialGradient(p.x,p.y-28,2,p.x,p.y-28,36);glow.addColorStop(0,`rgba(255,213,142,${.2*flicker})`);glow.addColorStop(1,"rgba(255,213,142,0)");
      ctx.save();ctx.fillStyle=glow;ellipse(p.x,p.y-28,36,37,glow);ctx.restore();
      ellipse(p.x,p.y-1,17,4,"#e2c47a20");round(p.x-2,p.y-41,4,42,2,"#594d42");round(p.x-5,p.y-49,10,3,1,"#51483c");
      ellipse(p.x,p.y-44,7,7,"#f2d18a");ctx.save();ctx.globalAlpha=.72+.28*flicker;ctx.shadowColor="#ffdf9a";ctx.shadowBlur=12*flicker;ellipse(p.x,p.y-44,3.2,3.4,"#fff0bd");ctx.restore();
    }
  }
  function drawLake(){
    const p=iso(120,365);ellipse(p.x,p.y+3,68,24,"#a7b6aa");const ice=ctx.createLinearGradient(p.x-40,p.y-16,p.x+40,p.y+18);ice.addColorStop(0,"#9eb8b7");ice.addColorStop(.42,"#d9e3d8");ice.addColorStop(1,"#a8c0bd");ellipse(p.x,p.y,62,20,ice);
    line([{x:p.x-43,y:p.y-5},{x:p.x-18,y:p.y-12},{x:p.x+3,y:p.y-9}],"#f5f2e8cc",1.5);line([{x:p.x+8,y:p.y+7},{x:p.x+41,y:p.y+1}],"#f9f6e8aa",1.2);line([{x:p.x-8,y:p.y+3},{x:p.x+1,y:p.y-2},{x:p.x+9,y:p.y-1}],"#8aa5a355",.8);
    ctx.save();ctx.globalAlpha=.2+.08*Math.sin(elapsed*1.6);ctx.shadowColor="#f5d894";ctx.shadowBlur=7;
    for(let i=0;i<4;i++){const shimmer=Math.sin(elapsed*.8+i*1.7)*23;line([{x:p.x+shimmer-7,y:p.y-5+i*4},{x:p.x+shimmer+7,y:p.y-5+i*4}],"#fff2c9",.8);}
    ctx.restore();
  }
  function drawFootprints(){
    footprints.forEach(mark=>{const p=iso(mark.x,mark.y);ctx.save();ctx.globalAlpha=(1-mark.life/24)*.27;ctx.translate(p.x,p.y);ctx.rotate(mark.angle);ellipse(0,0,2.1,3.5,"#f2f1e8");ellipse(0,-1.7,1.2,1.2,"#fffdf4");ctx.restore();});
  }
  function drawAtmosphere(){
    const fog=ctx.createLinearGradient(0,H*.48,0,H);fog.addColorStop(0,"#d8eaff00");fog.addColorStop(.55,"#c5ddf31b");fog.addColorStop(1,"#adc9eb12");ctx.fillStyle=fog;ctx.fillRect(0,H*.48,W,H*.52);
    for(let i=0;i<3;i++){
      const x=(elapsed*(7+i*2)+i*W*.43)%(W+W*.45)-W*.22,y=H*(.62+i*.1)+Math.sin(elapsed*.22+i)*8;
      const bank=ctx.createRadialGradient(x,y,2,x,y,W*.28);bank.addColorStop(0,"#d9eaff16");bank.addColorStop(.58,"#c8dff20c");bank.addColorStop(1,"#bfd9f000");
      ctx.fillStyle=bank;ctx.fillRect(x-W*.28,y-24,W*.56,48);
    }
    motes.forEach(mote=>{const alpha=.12+.26*(.5+.5*Math.sin(elapsed*1.4+mote.phase));ctx.save();ctx.globalAlpha=alpha;ctx.shadowColor="#ffe7ad";ctx.shadowBlur=6;ellipse(mote.x,mote.y,mote.r,mote.r,"#f5e4ad");ctx.restore();});
  }
  function drawSecrets(){
    secrets.forEach(secret=>{
      if(secret.found||Math.hypot(player.x-secret.x,player.y-secret.y)>105)return;
      const p=iso(secret.x,secret.y),pulse=.5+.5*Math.sin(elapsed*3.2);
      ctx.save();ctx.globalAlpha=.35+.55*pulse;ctx.shadowColor="#f3d590";ctx.shadowBlur=8;ctx.fillStyle="#f3d590";ctx.font="12px Georgia";ctx.textAlign="center";ctx.fillText(secret.icon,p.x,p.y-17);ctx.restore();
    });
  }
  function villagerPosition(v){
    const walking=v.activity==="walk",t=elapsed*.18+v.phase;
    return{x:v.x+(walking?Math.sin(t)*25:Math.sin(elapsed*.3+v.phase)*1.5),y:v.y+(walking?Math.cos(t)*14:0)};
  }
  function reindeerPositions(){
    return[
      {x:385+Math.sin(elapsed*.32)*13,y:210+Math.cos(elapsed*.32)*6,s:1.12,redNose:true,phase:0},
      {x:425+Math.sin(elapsed*.29+2)*11,y:245+Math.cos(elapsed*.29+2)*5,s:.96,redNose:false,phase:2.1}
    ];
  }
  function drawRoofTexture(building){
    const dimensions={house:[75,53,65],santa:[95,72,87],bakery:[91,48,63],toyshop:[77,68,78],post:[81,56,69],inn:[104,59,64]}[building.type];
    if(!dimensions)return;
    const [width,height,rise]=dimensions,s=building.s,p=iso(building.x,building.y);
    const peak={x:p.x,y:p.y-(height+rise)*s};
    const leftOuter={x:p.x-width*.8*s,y:p.y-(height+12)*s};
    const leftInner={x:p.x-width*.62*s,y:p.y-(height+4)*s};
    const rightInner={x:p.x+width*.62*s,y:p.y-(height+4)*s};
    const rightOuter={x:p.x+width*.8*s,y:p.y-(height+15)*s};
    const interpolate=(from,to,t)=>({x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t});
    ctx.save();
    line([leftOuter,peak,rightOuter],"#34465b80",4*s);
    line([leftOuter,peak,rightOuter],"#f4f8f7d9",2.2*s);
    for(let i=1;i<=4;i++){
      const t=i/5;
      const leftA=interpolate(peak,leftOuter,t),leftB=interpolate(peak,leftInner,t);
      const rightA=interpolate(peak,rightOuter,t),rightB=interpolate(peak,rightInner,t);
      line([leftA,leftB],"#607c9852",.8*s);
      line([rightA,rightB],"#18283844",.8*s);
      line([{x:leftA.x,y:leftA.y+1.1*s},{x:leftB.x,y:leftB.y+1.1*s}],"#ffffff55",.55*s);
    }
    ctx.restore();
  }
  function renderWorld(){
    ctx.clearRect(0,0,W,H);background();
    ctx.save();ctx.translate(W/2,H*.56);ctx.scale(camera.zoom,camera.zoom);ctx.translate(-W/2,-H*.56);
    drawGround();drawSkyEffects();drawFootprints();
    // distant forest silhouettes
    for(let i=0;i<16;i++)drawTree(-650+i*87,-390+(i%3)*30,.62,false);
    drawBunting();
    // objects sorted by depth
    const sorted=[...props].sort((a,b)=>(a.x+a.y)-(b.x+b.y));
    sorted.forEach(o=>{
      if(o.type==="house")drawHouse(o.x,o.y,o.s,o.variant);
      else if(o.type==="santa")drawSantaHouse(o.x,o.y,o.s);
      else if(o.type==="bakery")drawBakery(o.x,o.y,o.s);
      else if(o.type==="toyshop")drawToyshop(o.x,o.y,o.s);
      else if(o.type==="post")drawPostOffice(o.x,o.y,o.s);
      else if(o.type==="inn")drawInn(o.x,o.y,o.s);
      else if(o.type==="workshop")drawWorkshop(o.x,o.y,o.s);
      else if(o.type==="townhall")drawTownHall(o.x,o.y,o.s);
      else if(o.type==="tree")drawTree(o.x,o.y,o.s,true);
      else drawLake();
      if(buildingBounds[o.type])drawRoofTexture(o);
    });
    // plaza decorated central tree
    drawTree(0,20,1.7,true);
    drawLanterns();
    // wrapped gifts around central tree
    let gift=iso(47,67);round(gift.x-9,gift.y-11,18,14,2,"#b74e4c");round(gift.x-2,gift.y-11,4,14,1,"#e9c77e");round(gift.x-10,gift.y-13,20,4,2,"#d87568");
    drawSnowman(-100,110);
    reindeerPositions().forEach(deer=>drawReindeer(deer.x,deer.y,deer.s,deer.redNose,deer.phase));
    villagers.forEach(v=>drawPerson({...v,...villagerPosition(v)}));
    drawSanta();
    drawPlayer();
    // player marker ring
    let pp=iso(player.x,player.y);ctx.globalAlpha=.5+.3*Math.sin(elapsed*4);ellipse(pp.x,pp.y+8,15,4,"#8ec6e2");ctx.globalAlpha=1;
    // interactive location glows
    Object.entries(places).forEach(([id,p])=>{let q=iso(p.x,p.y);let near=Math.hypot(player.x-p.x,player.y-p.y)<58;let pulse=.45+.25*Math.sin(elapsed*3);if(near){ctx.globalAlpha=pulse;ellipse(q.x,q.y-28,26,12,"#f0d18c");ctx.globalAlpha=1;}if(!discovered.has(id)){ctx.fillStyle="#f2d18b";ctx.font="bold 10px DM Sans";ctx.textAlign="center";ctx.fillText("✦",q.x,q.y-48+Math.sin(elapsed*3)*3);}});
    drawSecrets();
    ctx.restore();
    drawAtmosphere();
    // weather overlay
    snow.forEach(f=>{
      ctx.globalAlpha=.2+f.depth*.55;
      if(weather==="blizzard"&&f.depth>.58)line([{x:f.x,y:f.y},{x:f.x-f.wind*4,y:f.y+f.r*2.4}],"#e5f2ff",.55*f.depth);
      else{if(f.r>1.65){ctx.save();ctx.shadowColor="#e4f2ff";ctx.shadowBlur=3*f.depth;}ellipse(f.x,f.y,f.r,f.r,"#f7fbff");if(f.r>1.65)ctx.restore();}
    });ctx.globalAlpha=1;
    drawSleigh();
  }
  function worldToScreen(x,y,z=0){const p=iso(x,y,z);return{x:W/2+(p.x-W/2)*camera.zoom,y:H*.56+(p.y-H*.56)*camera.zoom};}
  function screenToWorld(px,py){
    const dx=((px-W/2)/camera.zoom-camera.x)/.66,dy=((py-H*.56)/camera.zoom-camera.y)/.31;
    return{x:(dx+dy)/2,y:(dy-dx)/2};
  }
  function clampPlayerPosition(x,y){
    const zoom=Math.max(.01,camera.zoom),marginX=Math.min(36,W*.12);
    const minA=(-W/2+marginX)/(.66*zoom),maxA=(W/2-marginX)/(.66*zoom);
    const minB=(H*.47-H*.56)/(.31*zoom),maxB=(H*.91-H*.56)/(.31*zoom);
    let a=x-y,b=x+y;
    for(let i=0;i<2;i++){
      a=Math.max(minA,Math.min(maxA,a));b=Math.max(minB,Math.min(maxB,b));
      x=Math.max(-620,Math.min(620,(a+b)/2));y=Math.max(-540,Math.min(580,(b-a)/2));
      a=x-y;b=x+y;
    }
    return{x,y};
  }
  function travelPlayerTo(x,y){
    const target=clampPlayerPosition(x,y);
    travel={fromX:player.x,fromY:player.y,toX:target.x,toY:target.y,elapsed:0,duration:.72};
  }
  function recordFootstep(dx,dy){
    const side=footstepSide*5;footprints.push({x:player.x-dx*5-dy*side,y:player.y-dy*5+dx*side,angle:Math.atan2((dy+dx)*.31,(dx-dy)*.66),life:0});
    footstepSide*=-1;footstepTimer=0;if(footprints.length>32)footprints.shift();
  }
  function update(dt){
    const run=keys.has("shift"),speed=player.speed*(run?1.7:1);
    let dx=0,dy=0;if(keys.has("w")||keys.has("arrowup"))dy-=1;if(keys.has("s")||keys.has("arrowdown"))dy+=1;if(keys.has("a")||keys.has("arrowleft"))dx-=1;if(keys.has("d")||keys.has("arrowright"))dx+=1;
    if(dx||dy){
      travel=null;let l=Math.hypot(dx,dy);dx/=l;dy/=l;
      const next=clampPlayerPosition(player.x+dx*speed*dt*60,player.y+dy*speed*dt*60);
      dx=next.x-player.x;dy=next.y-player.y;player.x=next.x;player.y=next.y;
      if(Math.hypot(dx,dy)>.001){player.walk+=dt*13;player.dir=Math.atan2(dy,dx);footstepTimer+=dt;if(footstepTimer>.3)recordFootstep(dx/Math.hypot(dx,dy),dy/Math.hypot(dx,dy));}
      else{player.walk=0;footstepTimer=0;}
    }else if(travel){
      travel.elapsed=Math.min(travel.duration,travel.elapsed+dt);const t=travel.elapsed/travel.duration,eased=t*t*(3-2*t),oldX=player.x,oldY=player.y;
      player.x=travel.fromX+(travel.toX-travel.fromX)*eased;player.y=travel.fromY+(travel.toY-travel.fromY)*eased;
      const stepX=player.x-oldX,stepY=player.y-oldY,stepLength=Math.hypot(stepX,stepY);player.walk+=dt*9;
      if(stepLength>.1){footstepTimer+=dt;if(footstepTimer>.3)recordFootstep(stepX/stepLength,stepY/stepLength);}
      if(t>=1){travel=null;player.walk=0;}
    }else{footstepTimer=0;player.walk=0;}
    const bounded=clampPlayerPosition(player.x,player.y);player.x=bounded.x;player.y=bounded.y;
    const santaRoute=elapsed*.13;santa.x=205+Math.sin(santaRoute)*175;santa.y=-45+Math.cos(santaRoute)*110;
    snow.forEach(f=>{const gust=weather==="blizzard"?2.6+Math.sin(elapsed*.8+f.phase)*.8:.5;f.y+=f.v*(weather==="blizzard"?2.2:1)*dt*60;f.x+=(Math.sin(elapsed+f.y*.02+f.phase)*.4+f.wind*gust)*dt*60;if(f.y>H+5){f.y=-5;f.x=Math.random()*W;}if(f.x>W+5)f.x=-5;if(f.x< -5)f.x=W+5;});
    motes.forEach(mote=>{mote.y-=mote.v*dt;mote.x+=Math.sin(elapsed*.7+mote.phase)*2*dt;if(mote.y<H*.26){mote.y=H*.93;mote.x=Math.random()*W;}if(mote.x>W)mote.x=0;if(mote.x<0)mote.x=W;});
    footprints.forEach(mark=>mark.life+=dt);footprints=footprints.filter(mark=>mark.life<24);
    camera.zoom+=(camera.zoomTarget-camera.zoom)*(1-Math.exp(-dt*6));
    for(const [id,p] of Object.entries(places)){const distance=Math.hypot(player.x-p.x,player.y-p.y);if(distance<48&&!discovered.has(id))discover(id);if(!travel&&distance<72&&activeZone!==id)setZone(id);}
    document.getElementById("playerStatus").textContent=run?"VIAJERO · CORRIENDO":travel?"VIAJERO · CAMINANDO":"VIAJERO · EXPLORANDO";
  }
  function frame(now){let dt=Math.min(.04,(now-last)/1000||.016);last=now;elapsed+=dt;update(dt);renderWorld();raf=requestAnimationFrame(frame);}
  function discover(id){discovered.add(id);updateProgress();showToast("✦ ¡Has descubierto "+places[id].title+"!");}
  function updateProgress(){document.getElementById("discoverCount").textContent=discovered.size;document.getElementById("progress").style.width=(discovered.size/6*100)+"%";}
  function showToast(msg){let el=document.getElementById("toast");el.textContent=msg;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2500);}
  function openModal(id){const el=document.getElementById(id);el.classList.add("open");el.setAttribute("aria-hidden","false");}
  function closeModals(){document.querySelectorAll(".modal-layer").forEach(m=>{m.classList.remove("open");m.setAttribute("aria-hidden","true");});}
  document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",closeModals));
  document.querySelectorAll(".modal-layer").forEach(m=>m.addEventListener("click",e=>{if(e.target===m)closeModals();}));
  window.addEventListener("keydown",e=>{const k=e.key.toLowerCase();if(["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright","shift"].includes(k)){keys.add(k);if(k.startsWith("arrow"))e.preventDefault();}if(k==="escape")closeModals();});
  window.addEventListener("keyup",e=>keys.delete(e.key.toLowerCase()));window.addEventListener("blur",()=>keys.clear());
  const placeThemeClasses=["theme-square","theme-bakery","theme-toyshop","theme-forest","theme-post","theme-lake","theme-santa-house","theme-inn","theme-workshop","theme-townhall","theme-home","theme-secret-letter","theme-secret-bell","theme-character","theme-reindeer"];
  function setZone(id){
    const place=places[id];if(!place)return;activeZone=id;
    document.getElementById("locationName").textContent=place.zone;
    document.getElementById("coordText").textContent="ZONA "+String(Object.keys(places).indexOf(id)+1).padStart(2,"0")+" · "+place.zone.split(" ")[0];
    document.querySelectorAll(".place").forEach(button=>button.classList.toggle("active",button.dataset.place===id));
  }
  function fillPlaceCard(card,theme){
    const modal=document.querySelector("#placeModal .modal");
    modal.classList.remove(...placeThemeClasses);modal.classList.add(theme||"theme-square");
    document.getElementById("placeEmoji").textContent=card.emoji||"✧";
    document.getElementById("placeKicker").textContent=card.kicker||"RINCÓN DEL VALLE";
    document.getElementById("placeTitle").textContent=card.title;
    document.getElementById("placeDescription").textContent=card.desc;
    document.getElementById("placeQuote").textContent=card.quote;
  }
  function showPlace(id){
    const place=places[id];if(!place)return;
    setZone(id);if(!discovered.has(id))discover(id);
    fillPlaceCard({...place,kicker:"RINCÓN DEL VALLE · "+place.zone},placeThemes[id]);
    travelPlayerTo(place.x+(place.x>0?-40:40),place.y+40);openModal("placeModal");
  }
  function showBuilding(prop){
    const card=prop.type==="house"?buildingCards[prop.variant===0?"residence":"cabin"]:buildingCards[prop.type];if(!card)return;
    if(card.placeId){setZone(card.placeId);if(!discovered.has(card.placeId))discover(card.placeId);}
    else{document.getElementById("locationName").textContent=card.zone.toUpperCase();document.getElementById("coordText").textContent="EDIFICIO · "+card.title.toUpperCase();document.querySelectorAll(".place").forEach(button=>button.classList.remove("active"));}
    const destination=card.placeId?places[card.placeId]:null;
    fillPlaceCard(card,card.theme);travelPlayerTo(destination?destination.x+(destination.x>0?-40:40):prop.x+(prop.x>0?-55:55),destination?destination.y+40:prop.y+55);openModal("placeModal");
  }
  function showCharacter(card){
    document.getElementById("locationName").textContent=("ENCUENTRO · "+card.title).toUpperCase();
    document.getElementById("coordText").textContent="PERSONAJE · "+card.title.toUpperCase();
    fillPlaceCard(card,card.theme);openModal("placeModal");
  }
  function showSecret(secret){
    secret.found=true;document.getElementById("locationName").textContent="RINCÓN SECRETO";
    document.getElementById("coordText").textContent="HALLAZGO · EL PUEBLO DE LOS SUEÑOS";
    fillPlaceCard(secret,secret.theme);showToast("✦ Has encontrado un secreto");openModal("placeModal");
  }
  document.querySelectorAll(".place").forEach(b=>b.addEventListener("click",()=>showPlace(b.dataset.place)));
  function pointInTarget(px,py,x,y,width,above,below,scale=1){
    const p=worldToScreen(x,y),size=scale*camera.zoom;
    return px>=p.x-width*size&&px<=p.x+width*size&&py>=p.y-above*size&&py<=p.y+below*size;
  }
  function pickSecret(sx,sy){
    for(const secret of secrets){if(secret.found||Math.hypot(player.x-secret.x,player.y-secret.y)>105)continue;const p=worldToScreen(secret.x,secret.y,17);if(Math.hypot(sx-p.x,sy-p.y)<19*camera.zoom)return{kind:"secret",secret,prompt:"Descubrir un pequeño secreto"};}
    return null;
  }
  function pickCharacter(sx,sy){
    if(pointInTarget(sx,sy,santa.x,santa.y,25,78,10,1.16))return{kind:"character",card:{theme:"theme-santa-house",kicker:"EL ANFITRIÓN DEL VALLE",title:"Santa Claus",emoji:"✧",desc:"Santa recorre las calles para comprobar que todo esté listo. Se detiene a saludar y todavía lleva una sorpresa en su saco.",quote:"La noche es larga; aún queda tiempo para un último deseo."},prompt:"Saludar a Santa"};
    const names=["Doña Elvira","Mateo","Inés","Tomás","Lucía","Gabriel"];
    for(let i=villagers.length-1;i>=0;i--){
      const villager=villagers[i],position=villagerPosition(villager);
      if(pointInTarget(sx,sy,position.x,position.y,17,62,8,villager.scale))return{kind:"character",card:{theme:"theme-character",kicker:"HABITANTE DEL VALLE",title:names[i],emoji:"♧",desc:"Una persona del pueblo disfruta la víspera entre recados, conversaciones y preparativos. Su abrigo guarda copos de nieve recién caídos.",quote:"En esta plaza todos tienen una historia que contar."},prompt:"Conversar con "+names[i]};
    }
    const deer=reindeerPositions();
    for(let i=deer.length-1;i>=0;i--){
      const animal=deer[i],name=i===0?"Rodolfo":"Cometa";
      if(pointInTarget(sx,sy,animal.x,animal.y,39,76,8,animal.s))return{kind:"character",card:{theme:"theme-reindeer",kicker:"COMPAÑERO DEL TRINEO",title:name,emoji:"♧",desc:i===0?"Rodolfo ensaya el camino entre los abetos. Su nariz roja ilumina apenas la nieve mientras mueve las campanillas del arnés.":"Cometa descansa junto al bosque y escucha el tintineo de los faroles antes del gran viaje.",quote:"Un pequeño tintineo puede guiarte hasta casa."},prompt:"Acercarse al reno"};
    }
    if(pointInTarget(sx,sy,-100,110,18,57,6,1))return{kind:"character",card:{theme:"theme-character",kicker:"GUARDIÁN DE LA PLAZA",title:"El muñeco de nieve",emoji:"❄",desc:"Tiene una bufanda gastada, una nariz de zanahoria y una ramita torcida a modo de brazo. Alguien le dejó una campanilla.",quote:"A veces, el mejor vigilante no necesita hablar."},prompt:"Mirar de cerca al muñeco de nieve"};
    return null;
  }
  function pickBuilding(sx,sy){
    for(const prop of buildingProps){const bounds=buildingBounds[prop.type];if(pointInTarget(sx,sy,prop.x,prop.y,bounds.w,bounds.h,bounds.b,prop.s))return{kind:"building",prop,prompt:"Abrir la ficha de "+(prop.type==="house"?"la casa":buildingCards[prop.type].title.toLowerCase())};}
    return null;
  }
  function pickLocation(sx,sy){
    const q=screenToWorld(sx,sy);let best=null,dist=Infinity;
    for(const [id,place] of Object.entries(places)){const d=Math.hypot(q.x-place.x,q.y-place.y);if(d<95&&d<dist){best=id;dist=d;}}
    return best;
  }
  function pickTarget(sx,sy){
    return pickSecret(sx,sy)||pickCharacter(sx,sy)||pickBuilding(sx,sy)||(()=>{const id=pickLocation(sx,sy);return id?{kind:"place",id,prompt:"Explorar "+places[id].title}:null;})();
  }
  function displayTarget(target){
    hoverTarget=target;const hint=document.getElementById("interactionHint");
    hint.hidden=!target;
    if(target){document.getElementById("interactionText").textContent=target.prompt;canvas.style.cursor="pointer";}
    else canvas.style.cursor="crosshair";
  }
  canvas.addEventListener("pointerdown",e=>{const r=canvas.getBoundingClientRect();drag={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:false};pointer={x:e.clientX-r.left,y:e.clientY-r.top};canvas.setPointerCapture(e.pointerId);});
  canvas.addEventListener("pointermove",e=>{
    const r=canvas.getBoundingClientRect();pointer={x:e.clientX-r.left,y:e.clientY-r.top};
    if(!drag){displayTarget(pickTarget(pointer.x,pointer.y));return;}
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>6)drag.moved=true;
    if(drag.moved){
      const worldDX=(dx/(.66*camera.zoom)+dy/(.31*camera.zoom))*.5;
      const worldDY=(dy/(.31*camera.zoom)-dx/(.66*camera.zoom))*.5;
      const next=clampPlayerPosition(player.x+worldDX,player.y+worldDY),moveX=next.x-player.x,moveY=next.y-player.y;
      player.x=next.x;player.y=next.y;travel=null;canvas.style.cursor="grabbing";document.getElementById("interactionHint").hidden=true;
      if(Math.hypot(moveX,moveY)>.01){player.dir=Math.atan2(moveY,moveX);player.walk+=.3;footstepTimer+=.1;if(footstepTimer>.3)recordFootstep(moveX/Math.hypot(moveX,moveY),moveY/Math.hypot(moveX,moveY));}
    }
    drag.x=e.clientX;drag.y=e.clientY;
  });
  canvas.addEventListener("pointerup",e=>{
    if(!drag)return;const r=canvas.getBoundingClientRect(),moved=drag.moved;drag=null;
    if(!moved){
      const sx=e.clientX-r.left,sy=e.clientY-r.top,target=pickTarget(sx,sy);
      if(target?.kind==="secret")showSecret(target.secret);
      else if(target?.kind==="character")showCharacter(target.card);
      else if(target?.kind==="building")showBuilding(target.prop);
      else if(target?.kind==="place")showPlace(target.id);
      else{const q=screenToWorld(sx,sy);travelPlayerTo(q.x,q.y);showToast("✧ ¡Vamos a explorar!");}
    }else displayTarget(null);
  });
  canvas.addEventListener("pointercancel",()=>{drag=null;displayTarget(null);});
  canvas.addEventListener("pointerleave",()=>{if(!drag)displayTarget(null);});
  function setZoomTarget(value){camera.zoomTarget=Math.max(.42,Math.min(1.55,value));}
  document.getElementById("zoomPlus").onclick=()=>setZoomTarget(camera.zoomTarget+.1);document.getElementById("zoomMinus").onclick=()=>setZoomTarget(camera.zoomTarget-.1);
  document.getElementById("mapBtn").onclick=()=>openModal("mapModal");
  document.getElementById("cardBtn").onclick=()=>openModal("greetingModal");
  document.getElementById("giftBtn").onclick=()=>{let i=Math.floor(Math.random()*gifts.length);document.getElementById("giftEmoji").textContent=["◇","✦","✣","♧","❄"][i];document.getElementById("giftTitle").textContent=["¡Un regalo del valle!","Una estrella para ti","Aroma de Navidad","Un detalle especial","Un deseo de invierno"][i];document.getElementById("giftText").textContent=gifts[i];openModal("giftModal");};
  document.getElementById("santaBtn").onclick=()=>{showToast("🎅 ¡Mira el cielo! Santa está volando sobre el pueblo.");};
  const toName=document.getElementById("toName"),messageText=document.getElementById("messageText"),preview=document.getElementById("messagePreview");
  function updatePreview(){preview.textContent=(toName.value.trim()?"Para "+toName.value.trim()+": ":"")+(messageText.value.trim()||"Con cariño, ¡Feliz Navidad! ✨");}
  toName.addEventListener("input",updatePreview);messageText.addEventListener("input",updatePreview);
  document.getElementById("createCard").onclick=()=>{showToast("💌 ¡Tu felicitación está lista para compartir!");closeModals();};
  const music=new Audio("./Navi.mp3");
  music.loop=true;music.preload="none";music.volume=.55;
  const soundButton=document.getElementById("soundBtn");
  function setSoundState(active){
    sound=active;soundButton.classList.toggle("active",active);
    soundButton.setAttribute("aria-pressed",String(active));
    soundButton.title=active?"Pausar música":"Reproducir Navi.mp3";
    soundButton.setAttribute("aria-label",active?"Pausar música":"Reproducir música");
  }
  soundButton.onclick=()=>{
    if(sound){music.pause();setSoundState(false);showToast("♫ Navi.mp3 pausada");return;}
    setSoundState(true);
    const playback=music.play();
    if(playback)playback.then(()=>{if(sound)showToast("♫ Reproduciendo Navi.mp3");}).catch(error=>{
      if(!sound&&error.name==="AbortError")return;
      setSoundState(false);console.error("No se pudo reproducir Navi.mp3",error);showToast("No se pudo reproducir Navi.mp3");
    });
  };
  document.getElementById("weatherBtn").onclick=()=>{weather=weather==="snow"?"blizzard":"snow";document.getElementById("weatherBtn").classList.toggle("active",weather==="blizzard");document.getElementById("weatherText").textContent=weather==="blizzard"?"Nevada intensa":"Nieve ligera";document.getElementById("temperature").textContent=weather==="blizzard"?"−7° C":"−3° C";showToast(weather==="blizzard"?"❄ ¡Comenzó una gran nevada!":"❄ La nieve vuelve a caer suavemente");};
  document.getElementById("fullBtn").onclick=()=>{if(!document.fullscreenElement)document.documentElement.requestFullscreen?.();else document.exitFullscreen?.();};
  function updateClock(){let d=new Date();let t=d.toLocaleTimeString("es-MX",{hour:"2-digit",minute:"2-digit",hour12:false});document.getElementById("clock").textContent="24 DIC · "+t;document.getElementById("worldTime").textContent=t;}
  updateClock();setInterval(updateClock,30000);updateProgress();
  document.addEventListener("visibilitychange",()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;last=0;}else if(!raf)raf=requestAnimationFrame(frame);});
  raf=requestAnimationFrame(frame);
  setTimeout(()=>{let tip=document.getElementById("centerTip");if(tip)tip.style.opacity="0";},6500);
})();
