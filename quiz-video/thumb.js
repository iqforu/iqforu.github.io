'use strict';
// YouTube thumbnail, 1280 x 720. The bottom right corner stays free: YouTube shows the video length there.
const TW=1280,THH=720;
let tLat=true; // false when a word is in Hindi, Telugu or Odia: those fonts need the heavy weight
const tF=(c,z)=>c.font=`${tLat?400:800} ${z}px Anton,"Noto Sans Devanagari","Noto Sans Telugu","Noto Sans Oriya",Poppins,sans-serif`;
function cover(c,im,x,y,w,h,z=1,px=.5,py=.5){const k=Math.max(w/im.width,h/im.height)*z,iw=im.width*k,ih=im.height*k;c.drawImage(im,x+(w-iw)*px,y+(h-ih)*py,iw,ih)}
// a painted brush mark: rough ends, uneven edges and a few dry streaks
function brush(c,x,y,w,h,col,seed=1){c.save();c.fillStyle=col;c.beginPath();const n=26,m=9;c.moveTo(x,y+h*.1);
  for(let i=0;i<=n;i++)c.lineTo(x+w*i/n,y+h*(.02+.07*rnd(seed+i)));for(let i=0;i<=m;i++)c.lineTo(x+w+h*(.32*rnd(seed+50+i)-.04),y+h*(.05+.9*i/m));
  for(let i=n;i>=0;i--)c.lineTo(x+w*i/n,y+h*(.98-.07*rnd(seed+80+i)));for(let i=m;i>=0;i--)c.lineTo(x-h*(.32*rnd(seed+120+i)-.04),y+h*(.05+.9*i/m));c.closePath();c.fill();
  for(let i=0;i<7;i++){const yy=y+h*(.1+.8*rnd(seed+200+i)),l=h*(.25+.5*rnd(seed+220+i)),t=h*(.02+.03*rnd(seed+240+i));c.fillRect(i%2?x+w+h*.1:x-h*.1-l,yy,l,t)}c.restore()}
const wide=(c,s)=>c.measureText(s).width;
// the biggest size at which the words fit in the box, on one or two lines
function tFit(c,s,w,h,max,lines=2){const W=s.split(/\s+/).filter(Boolean);let best={z:0,l:[s]};const opts=[[W.join(' ')]];if(lines>1)for(let i=1;i<W.length;i++)opts.push([W.slice(0,i).join(' '),W.slice(i).join(' ')]);
  for(const l of opts){tF(c,100);const z=Math.min(max,100*w/Math.max(...l.map(x=>wide(c,x))),h/(l.length*1.16));if(z>best.z)best={z,l}}return best}
function tText(c,s,x,y,z,fill,stroke='#0b0b0b',sw=.14,ex=.05){tF(c,z);c.textAlign='left';c.textBaseline='alphabetic';c.lineJoin='round';
  c.save();c.shadowColor='rgba(0,0,0,.55)';c.shadowBlur=z*.12;c.shadowOffsetY=z*.06;c.strokeStyle=stroke;c.lineWidth=z*sw;c.strokeText(s,x+z*ex,y+z*ex);c.restore();
  c.strokeStyle=stroke;c.lineWidth=z*sw;c.strokeText(s,x,y);if(Array.isArray(fill)){const g=c.createLinearGradient(0,y-z*.9,0,y);fill.forEach((v,i)=>g.addColorStop(i/(fill.length-1),v));fill=g}c.fillStyle=fill;c.fillText(s,x,y)}
const rays=(c,x,y,a,b)=>{c.fillStyle=a;c.fillRect(0,0,TW,THH);c.fillStyle=b;for(let i=0;i<18;i++){const t=i*Math.PI/9;c.beginPath();c.moveTo(x,y);c.lineTo(x+1700*Math.cos(t),y+1700*Math.sin(t));c.lineTo(x+1700*Math.cos(t+.17),y+1700*Math.sin(t+.17));c.fill()}};
const embers=c=>{for(let i=0;i<46;i++){const x=TW*rnd(i+3),y=THH*rnd(i+71),r=1.5+4*rnd(i+140);c.globalAlpha=.25+.6*rnd(i+190);c.fillStyle=i%3?'#ffb300':'#ff5a1f';c.beginPath();c.arc(x,y,r,0,7);c.fill()}c.globalAlpha=1};
function card(c,im,o,x,y,w,h,a,edge){c.save();c.translate(x+w/2,y+h/2);c.rotate(a);c.shadowColor='rgba(0,0,0,.6)';c.shadowBlur=40;c.shadowOffsetY=16;c.fillStyle=edge;c.fillRect(-w/2-14,-h/2-14,w+28,h+28);c.shadowColor='transparent';c.beginPath();c.rect(-w/2,-h/2,w,h);c.clip();cover(c,im,-w/2,-h/2,w,h,o.zoom,o.px,o.py);c.restore()}
function mark(c,x,y,z,col){c.save();c.translate(x,y);c.rotate(.1);tF(c,z);c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.strokeStyle='#0b0b0b';c.lineWidth=z*.08;c.strokeText('?',z*.03,z*.03);c.fillStyle=col;c.fillText('?',0,0);c.restore()}
function drawThumb(c,o){
  const im=o.img,st=o.style;tLat=!/[\u0900-\u0d7f]/.test((o.big||'')+(o.main||'')+(o.tag||''));c.save();c.globalAlpha=1;c.shadowColor='transparent';
  // background and picture
  if(st==='full'){if(im)cover(c,im,0,0,TW,THH,o.zoom,o.px,o.py);else{rays(c,960,340,'#2a0a05','#4a1408');embers(c);mark(c,985,340,560,'#ffd60a')}
    let g=c.createLinearGradient(0,0,960,0);g.addColorStop(0,'rgba(0,0,0,.9)');g.addColorStop(.55,'rgba(0,0,0,.62)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,TW,THH);g=c.createLinearGradient(0,430,0,THH);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.6)');c.fillStyle=g;c.fillRect(0,0,TW,THH)}
  else if(st==='card'){rays(c,1000,330,'#0c1020','#151c38');if(im){c.globalAlpha=.3;cover(c,soft(im),0,0,TW,THH,1.1);c.globalAlpha=1}embers(c);const g=c.createRadialGradient(990,330,40,990,330,460);g.addColorStop(0,'rgba(255,170,0,.55)');g.addColorStop(1,'rgba(255,170,0,0)');c.fillStyle=g;c.fillRect(0,0,TW,THH);if(im)card(c,im,o,800,110,410,440,.06,'#fff');else mark(c,1000,330,520,'#ffd60a')}
  else{rays(c,1010,330,'#ffd60a','#ffc400');if(im)card(c,im,o,806,104,404,440,-.05,'#141414');else mark(c,1010,330,520,'#d3222a')}
  // words: a big number line, the topic, and a strip
  const X=52,Wd=im||st!=='full'?st==='full'?800:700:760,tag=(o.tag||'').trim(),big=(o.big||'').trim(),main=(o.main||'').trim(),H=THH-88,th=tag?104:0,left=H-th-(tag?18:0),lite=st==='yellow';
  let y=44;const bh=big?main?left*.47:left:0,mh=main?left-bh-(big?14:0):0;
  if(big){const parts=big.match(/^(\D*?)\s*(\d[\d,]*\+?)\s*(.*)$/),z0=Math.min(bh/1.02,300);let seg=parts?[[parts[1],.52],[parts[2],1],[parts[3],.52]].filter(p=>p[0]):[[big,.8]];const gap=.12;let w=0;for(const[s,k]of seg){tF(c,100*k);w+=wide(c,s)}w+=100*gap*(seg.length-1);const z=Math.min(z0,100*Wd/w);let x=X;const base=y+bh*.5+z*.4;
    for(const[s,k]of seg){tText(c,s,x,base,z*k,k===1||seg.length===1?lite?['#ff3a2f','#b90f12']:['#fff27a','#ffb300']:lite?'#141414':'#fff',lite?'#fff':'#0b0b0b');tF(c,z*k);x+=wide(c,s)+z*gap}y+=bh+14}
  if(main){const f=tFit(c,main,Wd-50,mh*.96,big?190:260),lh=f.z*1.16,t=lh*f.l.length;let yy=y+(mh-t)/2;f.l.forEach((s,i)=>{tF(c,f.z);const w=wide(c,s);
      if(st==='card'||lite)brush(c,X-4,yy+lh*.02,w+44,lh*.98,lite?'#141414':'#d3121a',11+i*31);tText(c,s,X+(st==='full'?0:18),yy+lh*.5+f.z*.41,f.z,lite?'#ffd60a':'#fff','#0b0b0b',st==='full'?.13:.07,st==='full'?.045:.03);yy+=lh})}
  if(tag){const f=tFit(c,tag,Wd-70,62,60,1);tF(c,f.z);const w=wide(c,f.l[0]),yy=THH-44-th+8;brush(c,X-2,yy,w+56,84,lite?'#d3121a':'#ffd60a',71);c.textAlign='left';c.textBaseline='alphabetic';c.fillStyle=lite?'#fff':'#141414';c.fillText(f.l[0],X+26,yy+42+f.z*.41)}
  if(o.logo&&o.logoImg){const r=62,x=TW-34-r,y=34+r;c.beginPath();c.arc(x,y,r+6,0,7);c.fillStyle='#fff';c.fill();c.save();c.beginPath();c.arc(x,y,r,0,7);c.clip();c.drawImage(o.logoImg,x-r,y-r,2*r,2*r);c.restore();c.strokeStyle='#141414';c.lineWidth=4;c.beginPath();c.arc(x,y,r,0,7);c.stroke()}
  c.restore();
}
