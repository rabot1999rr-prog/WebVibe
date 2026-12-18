const WHATSAPP_PHONE = "79841231268";

document.addEventListener("DOMContentLoaded", () => {
  const $ = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tween = window.gsap;
  const trigger = window.ScrollTrigger;
  if (trigger && tween) { tween.registerPlugin(trigger); trigger.config({ignoreMobileResize:true}); }
  window.lucide?.createIcons();
  if (!window.lucide) {
    const paths = {
      monitor:"M2 4H22V17H2ZM12 17V21M7 21H17",
      "code-xml":"M7 6L1 12L7 18M17 6L23 12L17 18M14 3L10 21",
      box:"M12 2L22 7V17L12 22L2 17V7ZM2 7L12 12L22 7M12 12V22"
    };
    all(".switcher i").forEach(icon => {
      icon.outerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round"><path d="' + paths[icon.dataset.lucide] + '"/></svg>';
    });
  }

  const whatsapp = message => "https://wa.me/" + WHATSAPP_PHONE +
    (message ? "?text=" + encodeURIComponent(message) : "");
  all("[data-wa]").forEach(link => {
    const plan = link.dataset.wa;
    link.href = whatsapp(plan && 'Здравствуйте! Хочу обсудить тариф «' + plan + '».');
  });
  $("#brief").addEventListener("submit", event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const message = 'Здравствуйте! Меня зовут ' + data.get("client").trim() +
      '. Сфера бизнеса — ' + data.get("business").trim() + '. Хочу обсудить создание сайта.';
    window.open(whatsapp(message), "_blank", "noopener,noreferrer");
  });

  const menu = $(".toggle");
  const setMenu = open => {
    menu.setAttribute("aria-expanded", open);
    menu.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
    $("nav").classList.toggle("active", open);
  };
  document.addEventListener("click", e => setMenu(menu.contains(e.target) && menu.getAttribute("aria-expanded") !== "true"));
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
      setMenu(false);
      menu.focus();
    }
  });
  const questions = all(".questions article");
  questions.forEach((item, i) => {
    const button = item.querySelector("button");
    const panel = item.querySelector("div");
    panel.id = "answer-" + i;
    button.setAttribute("aria-controls", panel.id);
    button.setAttribute("aria-expanded", false);
    panel.setAttribute("aria-hidden", true);
    button.addEventListener("click", () => {
      questions.forEach(other => {
        const active = other === item && !item.classList.contains("open");
        other.classList.toggle("open", active);
        other.querySelector("button").setAttribute("aria-expanded", active);
        other.querySelector("div").setAttribute("aria-hidden", !active);
      });
    });
  });
  const track = $(".track");
  track.append(track.firstChild.cloneNode(true), track.firstChild.cloneNode(true));
  const hero = $(".hero");
  const stage = $("#stage");
  const wrapper = $("#heroZoomWrapper");
  const zoom = {value:0};
  const target = {x:0, y:0};
  const controls = all(".switcher button");
  let active = 0;
  let scene;
  try {
    if (window.THREE) scene = createStudio(hero, stage, target, zoom, reduced, tween);
  } catch (error) {
    console.warn("WebGL", error);
  }
  if (!scene) {
    $("#scene")?.remove();
    scene = createFallback(stage, target, zoom);
  }
  controls.forEach((button, index) => {
    button.addEventListener("click", () => {
      if (index === active) return;
      active = index;
      controls.forEach((el, i) => el.setAttribute("aria-pressed", index === i));
      stage.setAttribute("aria-label", ["Изогнутый монитор с анимированным кодом","Неоновые скобки кода","Кристалл со светящимся ядром"][index]);
      scene.select(index);
    });
  });

  function layout() {
    const stacked = getComputedStyle($(".hero-content")).display === "flex";
    const introHeight = $(".intro").offsetHeight;
    const sceneHeight = $(".showcase").offsetHeight;
    const minHeight = $("header").offsetHeight + $(".marquee").offsetHeight + (stacked
      ? introHeight + sceneHeight + 42 + parseFloat(getComputedStyle($(".hero-content")).gap)
      : Math.max(introHeight + 64, sceneHeight + 24));
    hero.style.setProperty("--min-hero", minHeight + "px");
    // Let short screens scroll naturally before the camera move.
    const extra = Math.max(0, hero.offsetHeight - innerHeight);
    hero.style.top = -extra + "px";
    wrapper.style.height = reduced || !trigger || !tween ? "auto" : (extra ? "calc(220vh + " + extra + "px)" : "");
    scene.resize();
  }
  layout();
  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer=setTimeout(layout,150);
  }, {passive:true});
  document.fonts?.ready.then(() => { layout(); trigger?.refresh(); });
  if (!reduced) {
    hero.addEventListener("pointermove", e => {
      const rect = stage.getBoundingClientRect();
      target.x = Math.max(-1, Math.min(1, (e.clientX - rect.left) / rect.width * 2 - 1));
      target.y = Math.max(-1, Math.min(1, (e.clientY - rect.top) / rect.height * 2 - 1));
    }, {passive:true});
    const reset = () => { target.x = target.y = 0; };
    hero.addEventListener("pointerleave", reset);
    hero.addEventListener("pointercancel", reset);
    hero.addEventListener("pointerup", e => { if (e.pointerType !== "mouse") reset(); });
    if (tween && trigger) {
      tween.from(".intro > *", {y:16,opacity:0,stagger:.07,duration:.68,ease:"power3.out",clearProps:"transform,opacity"});
      document.body.classList.add("zooming");
      const timeline = tween.timeline({scrollTrigger:{
        trigger:wrapper,start:() => "top top-=" + Math.max(0, hero.offsetHeight-innerHeight),
        end:"bottom bottom",scrub:1
      }});
      timeline.to(zoom,{value:1,duration:1,ease:"power1.inOut",onUpdate:scene.composite},0)
        .to(".intro",{y:-40,autoAlpha:0,duration:.28,ease:"power1.in"},0)
        .to(".switcher",{y:24,autoAlpha:0,duration:.22},0)
        .to("#stage",{opacity:0,duration:.48},.52)
        .to(".marquee",{autoAlpha:0,duration:.2},.25)
        .fromTo("#types",{opacity:0},{opacity:1,duration:.27,ease:"power2.out"},.68)
        .to("#scene",{opacity:0,duration:.24,ease:"power1.in"},.76)
        .to(".grid-light",{opacity:0,duration:.3},.7);
      all(".block h2, .cards, .hosting, .questions, .contact .wrap").forEach(el => {
        tween.from(el,{scrollTrigger:{trigger:el,start:"top 97%",once:true},
          y:28,opacity:0,duration:.66,ease:"power2.out",clearProps:"transform,opacity"});
      });
    }
  }
});

// Paint the editor background once. Only the typing layer changes during rendering.
function editorTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 1536;
  canvas.height = 800;
  const ctx = canvas.getContext("2d");
  const back = document.createElement("canvas");
  back.width = canvas.width;
  back.height = canvas.height;
  const c = back.getContext("2d");
  let seed = 155;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const background = c.createLinearGradient(0,0,1536,800);
  background.addColorStop(0,"#102344");
  background.addColorStop(.38,"#061226");
  background.addColorStop(.85,"#040b1a");
  background.addColorStop(1,"#0c2144");
  c.fillStyle = background;
  c.fillRect(0,0,1536,800);
  function glow(x,y,r,color) {
    const g = c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color); g.addColorStop(1,"rgba(0,50,255,0)");
    c.fillStyle = g; c.fillRect(0,0,1536,800);
  }
  glow(1430,530,520,"#0048c285");
  glow(1150,710,460,"#002db269");
  c.globalCompositeOperation = "lighter";
  for(let n=0;n<160;n++){
    const t = n/160;
    const ribbon = c.createLinearGradient(630,0,1540,0);
    ribbon.addColorStop(0,"rgba(0,30,220,0)");
    ribbon.addColorStop(.55,"rgba(5,73,255,.31)");
    ribbon.addColorStop(.95,"rgba(15,140,255,.63)");
    c.strokeStyle = ribbon;
    c.lineWidth = n%9 === 0 ? 3 : .95;
    if(n===0||n===90||n===159){c.shadowBlur=19;c.shadowColor="#159cff";c.lineWidth=7;}
    else c.shadowBlur=0;
    c.beginPath();
    c.moveTo(570,820-340*t);
    c.bezierCurveTo(910,700-435*t,1100,180+530*t+120*Math.sin(3*t),1590,145+166*t);
    c.stroke();
  }
  c.shadowBlur=0;
  for(let i=0;i<3400;i++){
    const x = random(), y = random();
    c.fillStyle = "rgba(50,134,255," + x*x*random()*.75 + ")";
    c.fillRect(600+940*x,90+y*700,random()*3,random()*3);
  }
  c.globalCompositeOperation = "source-over";
  c.fillStyle = "#081122ce"; c.fillRect(0,0,1536,76);
  c.fillStyle = "#132544";c.fillRect(146,0,280,75);
  c.fillStyle = "#4f9fff";c.fillRect(146,0,280,4);
  ["#6598ef","#416bad","#314776"].forEach((color,i)=>{
    c.fillStyle=color;c.beginPath();c.arc(40+i*32,38,9,0,Math.PI*2);c.fill();
  });
  c.font = "25px 'JetBrains Mono',monospace";
  c.fillStyle="#53bdff";c.fillText("</>",175,48);
  c.fillStyle="#d9e8ff";c.fillText("index.html",239,48);
  c.fillStyle="#73839e";c.fillText("×",392,48);c.fillText("style.css",501,48);
  c.fillStyle="#538bfc";c.fillText("#",460,48);
  c.fillStyle="#68819a";c.fillText("•••",1450,45);
  c.fillStyle="#7ebcff29";c.fillRect(0,75,1536,2);c.fillRect(100,76,2,724);
  for(let i=0;i<3;i++) c.fillRect(141+46*i,212+46*i,1,475-92*i);
  const lines = [
    '<!DOCTYPE html>', '<html lang="ru">','  <head>', '    <title>WebVibe</title>', '  </head>',
    '  <body>', '    <section class="webvibe">', '      <h1>WebVibe.</h1>',
    '      <p>Сайты для бизнеса</p>', '      <button>Обсудить проект</button>',
    '    </section>', '  </body>', '</html>'
  ];
  const baseline = i => 137 + 49*i;
  c.font="28px 'JetBrains Mono',monospace";
  c.fillStyle="#526c93";c.textAlign="right";
  lines.forEach((line,i)=>c.fillText(i+1,70,baseline(i)));
  const syntax = /(<\/?[!\w]+|>|"[^"]*"|[^<>"]+)/g;
  function paint(count) {
    ctx.drawImage(back,0,0);
    ctx.font="600 34px 'JetBrains Mono',monospace";
    ctx.shadowColor="#1889ff80";ctx.shadowBlur=10;
    for(let i=0;i<lines.length;i++){
      const amount = i<8 ? lines[i].length : Math.min(count,lines[i].length);
      if(i>=8) count-=amount;
      let x=135, left=amount;
      for (const token of lines[i].match(syntax)) {
        const part = token.slice(0,left);
        ctx.fillStyle = token.startsWith("<") || token===">" ? "#4598ff" :
          token.startsWith('"') ? "#69e4ff" : token.includes("=") ? "#9bb1ff" : "#dbebff";
        ctx.fillText(part,x,baseline(i));
        x+=ctx.measureText(part).width;
        left-=part.length;
      }
      if (count<=0 && i>=8 || i===lines.length-1) {
        ctx.fillStyle="#64dcff";ctx.fillRect(x+5,baseline(i)-30,4,38);break;
      }
    }
    ctx.shadowBlur=0;
  }
  paint(1000);
  return {canvas,paint};
}

function createStudio(hero, stage, target, zoom, reduced, gsap) {
  const T = window.THREE;
  const renderer = new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:"high-performance"});
  const view = renderer.domElement;
  view.id = "scene";
  view.setAttribute("aria-hidden","true");
  hero.append(view);
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(30,1,.05,65);
  const light = (lamp,x,y,z) => {
    lamp.position.set(x,y,z);
    scene.add(lamp);
    return lamp;
  };
  light(new T.AmbientLight(0xbecfff,.7),0,0,0);
  const key = light(new T.DirectionalLight(0xe6eeff,1.37),-3,7,5);
  key.castShadow = true;
  key.shadow.mapSize.set(512,512);
  key.shadow.bias = -.001;
  key.shadow.radius = 4;
  light(new T.PointLight(0x1873ff,5,11),-2,1,-2.6);
  light(new T.PointLight(0x246eff,3,9),3.8,-1,-1.3);
  light(new T.DirectionalLight(0xffdabd,.86),4,4,-5);
  // Studio softboxes reflected in the machined surfaces.
  const env = new T.CubeTexture(Array.from({length:6},(_,i)=>{
    const canvas = document.createElement("canvas");
    canvas.width=canvas.height=256;
    const c=canvas.getContext("2d");
    const g=c.createLinearGradient(0,0,38,256);
    ['#15243e','#9fb9e2','#192335','#060a11','#323e57','#080d14'].forEach((s,j)=>g.addColorStop(j/5,s));
    c.fillStyle=g;c.fillRect(0,0,256,256);
    c.fillStyle=i===1?"#589bff":"#e5eeff";
    c.fillRect(15,0,26,220);c.fillRect(190,0,4,200);
    c.fillStyle="#0b51ed";c.fillRect(0,203,256,16);
    if(i===2){c.fillStyle="#a0bad9";c.fillRect(0,0,256,170);}
    return canvas;
  }));
  env.encoding=T.sRGBEncoding;
  env.needsUpdate=true;
  const metal = (color, options={}) => new T.MeshStandardMaterial({
    color,metalness:.8,roughness:.25,envMap:env,envMapIntensity:.86,...options
  });
  const flat = color => new T.MeshBasicMaterial({color});
  const group = parent => {const obj = new T.Group();parent.add(obj);return obj;};
  function mesh(parent,geometry,material,x=0,y=0,z=0) {
    const m=new T.Mesh(geometry,material);
    m.position.set(x,y,z);parent.add(m);return m;
  }
  const steel=metal(0x536178), black=metal(0x151a22), rim=metal(0xb6c9e5);
  const neon=flat(0x66caff);
  const ring = (parent,r,t,material) => mesh(parent,new T.TorusGeometry(r,t,8,128),material);
  function polygon(points) {
    const shape=new T.Shape();
    points.forEach(([x,y],i)=>i ? shape.lineTo(x,y) : shape.moveTo(x,y));
    shape.closePath();
    return shape;
  }
  function rounded(w,h,r) {
    const x=w/2,y=h/2,s=new T.Shape();
    s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);
    s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);
    s.lineTo(-x+r,y);s.quadraticCurveTo(-x,y,-x,y-r);
    s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y);
    return s;
  }
  const extrude=(shape,depth,b)=>new T.ExtrudeGeometry(shape,{
    depth,bevelEnabled:b>0,bevelSegments:4,bevelThickness:b,bevelSize:b,curveSegments:8
  });
  // Subdivide the long edges before bending the shell into a cylindrical arc.
  function curved(w,h,r,depth,bevel,screen=false) {
    const shape = rounded(w,h,r);
    const outline = shape.getPoints(10);
    const path = new T.Shape();
    outline.forEach((v,i)=>{
      if(!i) return path.moveTo(v.x,v.y);
      const prev=outline[i-1];
      const n=Math.ceil(Math.abs(v.x-prev.x)*14)||1;
      for(let j=1;j<=n;j++) path.lineTo(prev.x+(v.x-prev.x)*j/n,v.y);
    });
    const geo=screen ? new T.PlaneGeometry(w,h,96,1) : extrude(path,depth,bevel);
    // Earcut spans the full face with diagonal triangles. Rebuild the caps as
    // narrow strips so the bezel never cuts through the curved display.
    if(!screen){
      const sides=geo.groups[1];
      geo.setDrawRange(sides.start,sides.count);
    }
    const pos=geo.attributes.position;
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i);
      pos.setZ(i,pos.getZ(i)+.042*x*x);
    }
    geo.computeVertexNormals();
    return geo;
  }
  const luminous = document.createElement("canvas");
  luminous.width=luminous.height=128;
  const ctx=luminous.getContext("2d");
  const halo=ctx.createRadialGradient(64,64,0,64,64,64);
  [[0,1],[.13,.88],[.32,.34],[.65,.075],[1,0]].forEach(([at,v])=>halo.addColorStop(at,"rgba(255,255,255,"+v+")"));
  ctx.fillStyle=halo;ctx.fillRect(0,0,128,128);
  const flare=new T.CanvasTexture(luminous);
  function glow(parent,x,y,z,w,h,color,alpha) {
    const s=new T.Sprite(new T.SpriteMaterial({map:flare,color,opacity:alpha,transparent:true,
      blending:T.AdditiveBlending,depthWrite:false}));
    s.position.set(x,y,z);s.scale.set(w,h,1);parent.add(s);return s;
  }
  function particles(parent,count,size,bright) {
    const pos=[],colors=[];
    for(let i=0;i<count;i++){
      const x=(Math.random()-.5)*10.5,y=(Math.random()-.5)*6.3;
      pos.push(x,y,-.7-Math.random()*2.6);
      const intensity=Math.random()*.75+.25;
      colors.push(.06*intensity,.4*intensity,intensity);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));
    geo.setAttribute("color",new T.Float32BufferAttribute(colors,3));
    const obj=new T.Points(geo,new T.PointsMaterial({map:flare,size,vertexColors:true,opacity:bright,
      transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
    parent.add(obj);
  }
  const dust=group(scene);
  particles(dust,220,.093,.8);particles(dust,42,.19,.88);
  const pivot=group(scene);
  const monitor=group(pivot);
  monitor.scale.x=1.045;
  const display=group(monitor);
  display.position.y=.54;
  const shell=mesh(display,curved(6.06,3.26,.095,.138,.038),black,0,0,-.165);
  shell.castShadow=true;
  mesh(display,curved(6.062,3.265,.08,.018,.018),steel,0,0,-.024);
  mesh(display,curved(6.05,3.248,.07,.014,.014),flat(0x05070b),0,0,.006);
  mesh(display,curved(6.055,3.246,0,0,0,true),flat(0x03050a),0,0,.025);
  const editor=editorTexture();
  const map=new T.CanvasTexture(editor.canvas);
  document.fonts?.load("600 34px 'JetBrains Mono'").then(()=>{
    editor.paint(1000);
    map.needsUpdate=true;
    requestFrame();
  }).catch(()=>{});
  map.encoding=T.sRGBEncoding;
  map.generateMipmaps=renderer.capabilities.isWebGL2;
  map.minFilter=map.generateMipmaps ? T.LinearMipmapLinearFilter : T.LinearFilter;
  map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
  mesh(display,curved(5.944,3.092,.02,0,0,true),new T.MeshBasicMaterial({map}),0,.032,.044);
  mesh(display,curved(6.02,.095,0,0,0,true),metal(0x10131c),0,-1.568,.038);
  mesh(display,new T.BoxGeometry(.064,.011,.009),neon,2.75,-1.563,.371);
  glow(display,2.75,-1.563,.39,.2,.12,0x2daeff,.9);
  glow(display,0,-1.28,-2.45,10,2.1,0x005bff,.7);
  glow(display,2.45,.8,-2.1,4,6,0x0a56ff,.45);
  glow(display,-2.45,.4,-2.1,4,6,0x075fff,.4);

  // Anodised aluminium stand, with a bevelled plinth and a dark rubber foot.
  function brushed(color,axis,gradient){
    const material=metal(color);
    material.onBeforeCompile=shader=>{
      shader.vertexShader='varying float coord;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\ncoord = '+axis+';');
      shader.fragmentShader='varying float coord;\n'+shader.fragmentShader.replace('#include <output_fragment>',
        'outgoingLight *= '+gradient+';\n#include <output_fragment>');
      if(!shader.fragmentShader.includes(gradient)){
        shader.fragmentShader=shader.fragmentShader.replace('gl_FragColor = vec4( outgoingLight,',
          'gl_FragColor = vec4( outgoingLight * ('+gradient+'),');
      }
    };
    material.customProgramCacheKey=()=>axis+gradient;
    return material;
  }
  const neckFinish=brushed(0x798195,'position.y+position.x*.16',
    '(.033+.6*exp(-pow(abs(coord+1.98)*3.5,2.0)))');
  const baseFinish=brushed(0x4f5764,'position.x+position.y*.68',
    '(.24+.18*sin(coord*2.5)+.75*exp(-abs(coord+1.45)*5.0))');
  const neck=mesh(monitor,extrude(polygon([[-.47,-2.02],[.47,-2.02],[.32,-.54],[-.32,-.54]]),.19,.035),
    neckFinish,0,0,-.4);
  neck.receiveShadow=true;
  mesh(monitor,extrude(rounded(.92,.22,.04),.29,.02),black,0,-.98,-.41);
  const joint=mesh(monitor,extrude(rounded(1.02,.32,.052),.06,.024),black,0,-1.99,-.31);
  joint.rotation.x=-Math.PI/2;
  const foot=group(monitor);
  foot.position.set(0,-2.04,.02);
  foot.rotation.x=-Math.PI/2;
  mesh(foot,extrude(rounded(2.52,1.52,.14),.054,.026),black,0,0,-.082);
  const base=mesh(foot,extrude(rounded(2.58,1.54,.15),.043,.032),baseFinish,0,0,-.018);
  base.receiveShadow=true;
  mesh(foot,extrude(rounded(2.53,1.49,.13),.01,.009),baseFinish,0,0,.04);
  const reflection=glow(monitor,0,-2.63,-1.85,6,.84,0x0459ff,.72);
  const shadow=mesh(monitor,new T.PlaneGeometry(6.5,4.8),new T.MeshBasicMaterial({
    color:0x000000,transparent:true,map:flare,opacity:.94,depthWrite:false
  }),0,-2.15,0);
  shadow.rotation.x=-Math.PI/2;
  renderer.shadowMap.needsUpdate=true;

  const code=group(pivot);
  const titanium=brushed(0x435273,'position.y+position.x*.68','(.34+.65*abs(sin(coord*2.15)))');
  const blue=metal(0x0047bb,{emissive:0x004dff});
  function glyph(points) {
    const shape=polygon(points);
    mesh(code,extrude(shape,.42,.115),titanium,0,0,-.21);
    mesh(code,extrude(shape,.016,.05),blue,0,0,.309);
    mesh(code,extrude(shape,.012,.015),neon,0,0,.37);
    mesh(code,extrude(shape,.016,.003),brushed(0x242d41,'position.y+position.x*.5','(.16+1.12*abs(sin(coord*1.5)))'),0,0,.403);
  }
  const left=[[-1.08,1.13],[-2.48,.13],[-2.48,-.13],[-1.08,-1.13],[-.89,-.84],[-2.04,0],[-.89,.84]];
  glyph(left);glyph(left.map(([x,y])=>[-x,y]));
  glyph([[-.7,-1.53],[-.34,-1.53],[.7,1.53],[.34,1.53]]);
  const energy=group(code);
  energy.rotation.x=1.17;
  ring(energy,2.94,.016,blue);
  ring(energy,2.94,.006,neon).position.z=.015;
  ring(energy,3.02,.004,blue);
  for(let i=0;i<4;i++){
    const angle=i*Math.PI/2;
    const x=Math.cos(angle)*2.94,y=Math.sin(angle)*2.94;
    mesh(energy,new T.SphereGeometry(.035,12,8),neon,x,y,0);
    glow(energy,x,y,0,.8,.8,0x1687ff,1);
  }
  glow(code,0,0,-.5,8,5,0x0055ff,.8);
  const core=group(pivot);
  const cage=group(core);
  const crystal=new T.IcosahedronGeometry(1.94,0);
  const glass=new T.MeshPhysicalMaterial({color:0x346dff,metalness:.4,roughness:.09,
    clearcoat:1,envMap:env,envMapIntensity:1.4,opacity:.34,transparent:true,depthWrite:false,flatShading:true});
  mesh(cage,crystal,glass);
  const edges=new T.EdgesGeometry(crystal).attributes.position;
  const a=new T.Vector3(), b=new T.Vector3();
  const joints=new Set();
  for(let i=0;i<edges.count;i+=2){
    a.fromBufferAttribute(edges,i); b.fromBufferAttribute(edges,i+1);
    const beam=mesh(cage,new T.CylinderGeometry(.039,.039,a.distanceTo(b),8),rim);
    beam.position.lerpVectors(a,b,.5);
    beam.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize());
    for(const v of [a,b]){
      const id=v.toArray().join();
      if(joints.has(id))continue;
      joints.add(id);
      mesh(cage,new T.IcosahedronGeometry(.106,1),steel,...v.toArray());
      mesh(cage,new T.SphereGeometry(.048,10,8),neon,...v.clone().multiplyScalar(1.05).toArray());
      glow(cage,...v.toArray(),.6,.6,0x118bff,.95);
    }
  }
  mesh(core,new T.IcosahedronGeometry(1.32),metal(0x003dd5,{emissive:0x0032e4,wireframe:true}));
  const inner=mesh(core,new T.IcosahedronGeometry(.91,1),metal(0x007aff,{emissive:0x0017b0,flatShading:true}));
  glow(core,0,0,1,3.8,3.8,0x007aff,1);
  glow(core,0,0,1.15,1.8,1.8,0x3ecaff,1);
  const orbits=[-1,1].map(side=>{
    const path=group(core);
    path.rotation.set(1.13,side*.52,.5);
    ring(path,2.7,.007,blue);
    for(let i=0;i<3;i++){
      const x=2.7*Math.cos(i*2.094),y=2.7*Math.sin(i*2.094);
      mesh(path,new T.SphereGeometry(.049,12,8),neon,x,y);
      glow(path,x,y,0,.58,.58,0x0d94ff,1);
    }
    return path;
  });
  const models=[monitor,code,core];
  let index=0, centerX,centerY,width,height,scale,ratio;
  let x=0,y=0,time=0,frame=0,prev=0,lastText=-1,visible=true;
  let samples=0,elapsed=0,ready=false;
  // Reuse the last GPU frame during the dolly. Only the compositor moves it.
  function composite(){
    const p=zoom.value;
    if(!p){
      view.style.transform="";
      prev=0;
      requestFrame();
      return;
    }
    const pan=1-Math.pow(1-Math.min(p*1.65,1),2);
    const factor=11.4/(11.4-9.15*p);
    const dx=(width/2-centerX)*pan;
    const dy=(height/2-centerY)*pan+(index===0 ? .54*scale*p*factor : 0);
    const turn=index===0 ? -monitor.rotation.y*p : 0;
    view.style.transform="translate3d("+dx+"px,"+dy+"px,0) scale("+factor+") perspective("+
      (11.4*scale)+"px) rotateY("+turn+"rad) rotateZ("+(-monitor.rotation.z*p*(index===0?1:0))+"rad)";
  }
  function resize() {
    const area=hero.getBoundingClientRect(),rect=stage.getBoundingClientRect();
    width=hero.clientWidth; height=hero.clientHeight;
    centerX=rect.left-area.left+rect.width/2;
    centerY=rect.top-area.top+rect.height/2;
    scale=Math.min(rect.width/6.25,rect.height/5.22);
    view.style.transformOrigin=centerX+"px "+centerY+"px";
    ready=false;
    composite();
    ratio=Math.min(devicePixelRatio||1,2,Math.sqrt(1900000/(width*height)));
    renderer.setPixelRatio(ratio);
    renderer.setSize(width,height,false);
    samples=elapsed=0;
    requestFrame();
  }
  function select(n) {
    const previous=index;
    index=n;
    ready=false;
    models.forEach((model,i)=>model.visible=i===index);
    if (!reduced && gsap && previous!==index) {
      gsap.fromTo(pivot.scale,{x:.62,y:.62,z:.62},{x:1,y:1,z:1,duration:.58,overwrite:true,ease:"back.out(1.3)"});
      gsap.fromTo(pivot.rotation,{y:.55},{y:0,duration:.58,overwrite:true,ease:"power3.out"});
    }
    renderer.shadowMap.needsUpdate=true;
    requestFrame();
  }
  function render(stamp) {
    frame=0;
    if(ready && zoom.value>0) return;
    const dt=prev ? Math.min(.08,(stamp-prev)*.001) : 1/60;
    prev=stamp;
    if(!reduced)time+=dt;
    // Lower the render resolution if frames repeatedly miss the refresh interval.
    if(!reduced && ratio>.85) {
      elapsed+=dt;
      if(++samples===90){
        if(elapsed>1.9){
          ratio=Math.max(.85,ratio*.8);
          renderer.setPixelRatio(ratio);
        }
        samples=elapsed=0;
      }
    }
    const ease=1-Math.exp(-dt*4.8);
    x+=(target.x-x)*ease;
    y+=(target.y-y)*ease;

    const distance=11.4;
    camera.fov=360/Math.PI*Math.atan(height/(2*distance*scale));
    camera.position.z=distance;

    camera.setViewOffset(width,height,(width/2-centerX),(height/2-centerY),width,height);
    dust.rotation.z=Math.sin(time*.16)*.09;
    dust.position.y=Math.sin(time*.41)*.1;
    if(index===0) {
      monitor.rotation.set((.145+y*.095+Math.sin(time*.57)*.014),
        (-.36+x*.17+Math.sin(time*.46)*.058),(.075-x*.017));
      monitor.position.y=(-.06+Math.sin(time*.8)*.025);
      reflection.material.opacity=.68+.08*Math.sin(time*1.65);
      const typed=Math.floor((time+4.1)%10*17);
      if(!reduced && typed!==lastText && (typed<=115 || lastText<115)) {
        lastText=typed;
        editor.paint(typed);
        map.needsUpdate=true;
      }
    } else if(index===1) {
      code.rotation.set(.12+y*.22,-.26+x*.38+Math.sin(time*.65)*.21,.07+Math.cos(time*.5)*.05);
      energy.rotation.z=time*1.2;
      energy.rotation.y=.35*Math.cos(time*.67);
    } else {
      core.rotation.set(y*.32,x*.5,.12);
      cage.rotation.set(.4+time*.18,.58+time*.36,.15);
      inner.rotation.y=-time*.43;
      orbits.forEach((path,i)=>path.rotation.z=time*(i?-.7:.8));
    }
    renderer.render(scene,camera);
    ready=true;
    if(zoom.value>0) composite();
    if(!reduced) requestFrame();
  }
  function requestFrame(){
    if(!frame && visible && !document.hidden)frame=requestAnimationFrame(render);
  }
  new IntersectionObserver(entries=>{
    visible=entries[0].isIntersecting;
    if(visible){prev=0;requestFrame();}
  }).observe(hero);
  document.addEventListener("visibilitychange",requestFrame);
  view.addEventListener("webglcontextrestored",()=>{ready=false;renderer.shadowMap.needsUpdate=true;requestFrame();});
  select(0);
  return {resize,select,composite};
}

// Lightweight alternative for browsers without WebGL.
function createFallback(stage, target, zoom) {
  const screen = editorTexture();
  const container = document.createElement("div");
  container.id = "scene";
  container.className = "fallback";
  container.setAttribute("aria-hidden","true");
  const model = document.createElement("div");
  model.className = "proxy";
  const code = document.createElement("span");
  code.textContent = "</>";
  const crystal = document.createElement("div");
  crystal.innerHTML = '<svg viewBox="0 0 300 300" fill="#005aff40" stroke="#a1cdff" stroke-width="2"><path d="M150 8 270 78 278 208 150 290 22 208 30 78Z"/><path d="M150 8 84 104 30 78 45 174 22 208 150 236 150 290 255 174 278 208 216 104 270 78 150 8 216 104 150 236 84 104 216 104 255 174 150 236 45 174 84 104 22 208 M45 174 150 290 M150 236 278 208"/></svg>';
  model.append(screen.canvas,code,crystal);
  container.append(model);
  stage.closest(".hero").append(container);
  function resize(){
    const a=stage.getBoundingClientRect(), b=container.getBoundingClientRect();
    model.style.width=Math.min(a.width*.92,a.height*1.22)+"px";
    model.style.left=a.left+a.width/2-b.left+"px";
    model.style.top=a.top+a.height/2-b.top+"px";
  }
  function select(index){model.dataset.index=index;}
  select(0);
  if(!matchMedia("(prefers-reduced-motion: reduce)").matches){
    let visible=true, last=0;
    const animate=now=>{
      if(!visible) return;
      const p=zoom.value;
      if(model.dataset.index==="0" && now-last>90){
        screen.paint(Math.floor((now*.014+60)%165)); last=now;
      }
      model.style.transform="translate(-50%,-50%) perspective(1050px) scale("+(1+3*p)+") rotateY("+
        (-19+target.x*8+Math.sin(now*.001)*3)*(1-p)+"deg) rotateX("+target.y*5+"deg) rotateZ(-3deg)";
      requestAnimationFrame(animate);
    };
    new IntersectionObserver(entries=>{
      visible=entries[0].isIntersecting;
      if(visible) requestAnimationFrame(animate);
    }).observe(container);
  }
  return {resize,select};
}
