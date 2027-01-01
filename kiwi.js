const stage=document.getElementById('stage'),cv=stage.querySelector('canvas'),ctx=cv.getContext('2d'),tag=document.getElementById('label');
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const img=n=>Object.assign(new Image(),{src:'assets/kiwi/'+n+'.png'});
const up=img('up'),down=img('down'),open=img('open'),kiwi=img('kiwi');
const clip=n=>{const v=document.createElement('video');v.muted=true;v.defaultMuted=true;v.playsInline=true;v.setAttribute('playsinline','');v.preload='auto';v.src='assets/kiwi/'+n+'.mp4';return v};
const minis=clip('clip1'),face=clip('clip2');

// one outline per mini (1920x1080); outlines do not overlap
const areas=[
 ['Social media',[672,350,865,350,865,742,672,742]],
 ['Graphic design',[600,752,880,752,945,975,830,1055,600,1000]],
 ['Video editing',[955,710,1210,710,1235,860,1220,950,1330,978,1530,1050,1530,1080,955,1080]],
 ['AI specialist',[1430,585,1672,585,1672,975,1517,1012,1243,938,1372,895,1430,790]],
 ['Paid ads',[1715,450,1920,450,1920,950,1685,950,1685,840,1715,780]]
].map(([name,p])=>{
 const xs=p.filter((v,i)=>!(i%2)),ys=p.filter((v,i)=>i%2),x=Math.min(...xs),y=Math.min(...ys);
 const path=new Path2D();p.forEach((v,i)=>{if(!(i%2))path[i?'lineTo':'moveTo'](v,p[i+1])});path.closePath();
 return{name,path,x,y,w:Math.max(...xs)-x,h:Math.max(...ys)-y,on:false,stop:false};
});
const head={on:false};
// soft cut-outs that follow only what really moves, so still things (laptop, books) get no border
const cut={"social": [679, 357, 174, 368], "graphic": [659, 736, 211, 257], "video": [951, 692, 576, 388], "ai": [1397, 575, 292, 415], "ads": [1366, 352, 539, 453], "head": [802, 195, 868, 565]};
const shape=(a,k)=>{const [x,y,w,h]=cut[k];a.box={x,y,w,h};a.mask=Object.assign(new Image(),{src:'assets/kiwi/mask-'+k+'.png'});};
['social','graphic','video','ai','ads'].forEach((k,i)=>shape(areas[i],k));shape(head,'head');

// soft-edged cut-out of the current video frame
function soft(a,v){
  if(v.readyState<2||!a.mask.complete||!a.mask.naturalWidth)return;
  const b=a.box,k=v.videoWidth/1920;
  a.c=a.c||Object.assign(document.createElement('canvas'),{width:b.w,height:b.h});
  const c=a.c.getContext('2d');
  c.globalCompositeOperation='source-over';
  c.drawImage(v,b.x*k,b.y*k,b.w*k,b.h*k,0,0,b.w,b.h);
  c.globalCompositeOperation='destination-in';
  c.drawImage(a.mask,0,0);
  ctx.drawImage(a.c,b.x,b.y);
}

const bird={x:1450,y:200},home={x:1480,y:190};
let mouse=null,moved=performance.now(),drop=null,hitAt=-1e9,hover=null,visible=true,lastT=0;

const point=e=>{const r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)*1920/r.width,y:(e.clientY-r.top)*1080/r.height}};
const miniAt=p=>areas.find(a=>ctx.isPointInPath(a.path,p.x,p.y))||null;
let face_=-1,lastX=null,tapTimer;           // -1 looks left, 1 looks right
// part of the picture that is really on screen
function view(){
  const r=cv.getBoundingClientRect(),k=1920/r.width;
  const x0=Math.max(0,-r.left)*k,x1=Math.min(r.width,innerWidth-r.left)*k;
  const y0=Math.max(0,70-r.top)*k,y1=Math.min(r.height,innerHeight-r.top)*k;
  const copy=document.querySelector('.copy');     // never fly over the text and buttons
  const left=getComputedStyle(copy).position==='absolute'?Math.max(x0,(copy.getBoundingClientRect().right-r.left)*k):x0;
  return{x0:left,x1,y0,y1};
}
const clamp=(v,a,b)=>Math.max(a,Math.min(v,Math.max(a,b)));

function play(a){
  if(!areas.some(o=>o.on))minis.currentTime=0;
  a.on=true;a.stop=false;minis.play().catch(()=>{});
}
addEventListener('pointermove',e=>{
  if(e.pointerType==='touch')return;
  mouse=point(e);moved=performance.now();
  if(lastX!==null&&Math.abs(mouse.x-lastX)>6)face_=mouse.x>lastX?1:-1;
  lastX=mouse.x;
});
stage.addEventListener('click',e=>{
  if(calm)return;
  const p=point(e);moved=performance.now();
  if(e.pointerType!=='mouse'){
    mouse=p;clearTimeout(tapTimer);tapTimer=setTimeout(()=>mouse=null,3000);
    if(miniAt(p))return;                    // tap on a mini: only she moves
    face_=p.x>bird.x?1:-1;
    const v=view();bird.x=clamp(p.x,v.x0+170,v.x1-170);bird.y=clamp(p.y-150,v.y0+120,300);
  }
  release();
});
const beak=()=>({x:bird.x+face_*125,y:bird.y+10});
function release(){if(!drop)drop={...beak(),vx:0,vy:0,hit:false};}

function tick(t){
  if(!visible)return;
  if(document.querySelector('.page-wipe.cover')){lastT=t;minis.pause();face.pause();requestAnimationFrame(tick);return;}
  const dt=Math.min((t-lastT)/16.7,3)||1;lastT=t;

  const near=mouse?miniAt(mouse):null;
  if(near!==hover){
    if(hover)hover.stop=true;               // leaving: finish the loop
    if(near&&!calm){areas.forEach(a=>a.on=false);play(near);}  // only this one moves
    hover=near;
    tag.hidden=!near;
    if(near){tag.textContent=near.name;tag.style.left=Math.min(near.x+near.w/2,1800)/19.2+'%';tag.style.top=(near.y-30)/10.8+'%';}
  }
  // clip wrapped round: release the areas that were asked to stop
  if(minis.currentTime<minis.lastTime)areas.forEach(a=>{if(a.stop)a.on=a.stop=false});
  minis.lastTime=minis.currentTime;
  if(!areas.some(a=>a.on))minis.pause();
  else if(minis.paused)minis.play().catch(()=>{});

  const idle=!calm&&t-moved>4000;
  let goal=mouse&&!idle?{x:mouse.x-face_*125,y:mouse.y-10}:{...home};
  if(hover)goal={x:mouse.x-face_*125,y:hover.y-250};   // stay above the mini
  if(idle&&!drop&&t-hitAt>6000){
    goal={x:1270,y:200};
    if(Math.hypot(goal.x-bird.x,goal.y-bird.y)<30)release();
  }
  const v=view();
  goal.x=clamp(goal.x,v.x0+170,v.x1-170);goal.y=clamp(goal.y,v.y0+120,v.y1-120);
  if((idle||!mouse)&&Math.abs(goal.x-bird.x)>25)face_=goal.x>bird.x?1:-1;
  if(!calm){
    bird.x+=(goal.x-bird.x)*.07*dt;bird.y+=(goal.y-bird.y)*.07*dt;
    if(hover)bird.y=Math.min(bird.y,hover.y-190);
    bird.x=clamp(bird.x,v.x0+170,v.x1-170);bird.y=clamp(bird.y,v.y0+120,v.y1-120);
  }

  ctx.clearRect(0,0,1920,1080);
  if(head.on&&face.paused&&!face.ended)face.play().catch(()=>{});
  if(head.on){soft(head,face);if(face.ended)head.on=false;}
  areas.forEach(a=>a.on&&soft(a,minis));

  const since=t-hitAt;
  if(drop){
    drop.vy+=1.1*dt;drop.x+=drop.vx*dt;drop.y+=drop.vy*dt;
    if(!drop.hit&&drop.x>920&&drop.x<1400&&drop.y>240&&drop.y<420&&drop.vy>0){
      drop.hit=true;drop.vy=-16;drop.vx=drop.x<1140?-7:7;hitAt=t;
      head.on=true;face.currentTime=0;face.play().catch(()=>{});
      areas.forEach(a=>{play(a);a.stop=a!==hover});
    }
    if(kiwi.complete)ctx.drawImage(kiwi,drop.x-35,drop.y-37,70,74);
    if(drop.y>1150)drop=null;
  }

  const flap=calm||Math.floor(t/170)%2===0;
  const sprite=drop?open:flap?up:down;
  const by=bird.y+(calm?0:Math.sin(t/220)*7);
  ctx.save();
  ctx.translate(bird.x,by);ctx.scale(-face_,1);   // turn to face the way it flies
  if(sprite.complete&&sprite.width){
    const w=250,h=w*sprite.height/sprite.width;
    ctx.drawImage(sprite,-w/2,-h/2,w,h);
  }
  if(!drop&&kiwi.complete)ctx.drawImage(kiwi,-158,-12,62,65);
  ctx.restore();

  ctx.textAlign='center';
  if(since<1400){
    ctx.fillStyle='#e8b21e';ctx.font='48px sans-serif';
    for(let i=0;i<5;i++){const g=t/300+i*1.257;ctx.fillText('★',1130+Math.cos(g)*180,235+Math.sin(g)*45);}
  }
  if(since>2500&&since<7000){
    ctx.fillStyle='#42261C';
    for(let i=0;i<3;i++){const q=(since/1800+i/3)%1;ctx.globalAlpha=1-q;ctx.font=`900 ${30+q*35}px sans-serif`;ctx.fillText('z',1330+q*90,330-q*170);}
    ctx.globalAlpha=1;
  }
  requestAnimationFrame(tick);
}
// pause everything off screen
new IntersectionObserver(([e])=>{
  const was=visible;visible=e.isIntersecting;
  if(!visible){minis.pause();face.pause();}
  else{moved=performance.now();if(areas.some(a=>a.on))minis.play().catch(()=>{});if(head.on)face.play().catch(()=>{});if(!was)requestAnimationFrame(tick);}
}).observe(stage);
minis.loop=true;
requestAnimationFrame(tick);
