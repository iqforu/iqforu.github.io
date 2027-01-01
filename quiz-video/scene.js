// draw(ctx,W,H,t,o): one frame. o.theme picks the colours.
// o.tl[i] = {t0,intro,think,reveal,q}: when question i starts and how long each stage lasts
const TH={
 yellow:{pill:'#ffd60a',m:'#ffd60a',on:'#141414',ink:'#141414',ring:'#f5a700',sub:'#141414',line:'#ead9a0',strip:'#141414',son:'#fff',wm:'#f5c400',wa:.17},
 blue:{m:'#1557d6',on:'#fff',ink:'#0c1c3d',ring:'#1557d6',sub:'#ffc400',line:'#cfdcf5',strip:'#0c1c3d',son:'#fff',wm:'#1557d6',wa:.07},
 green:{m:'#0b7a43',on:'#fff',ink:'#0d2618',ring:'#0b7a43',sub:'#ffc400',line:'#cbe5d6',strip:'#0d2618',son:'#fff',wm:'#0b7a43',wa:.07},
 red:{m:'#d3222a',on:'#fff',ink:'#2a0c0e',ring:'#d3222a',sub:'#ffc400',line:'#f3d0d2',strip:'#2a0c0e',son:'#fff',wm:'#d3222a',wa:.06}};
const FONT='Poppins,"Noto Sans Devanagari","Noto Sans Telugu","Noto Sans Oriya",sans-serif';
const HI='#ffe11a',RED='#e5322d',GR='#0b8a4a';
const cl=x=>Math.max(0,Math.min(1,x)),eo=x=>1-(1-cl(x))**3,back=x=>{x=cl(x)-1;return 1+2.4*x**3+1.4*x**2},rnd=i=>{const v=Math.sin(i*127.1+3.7)*43758.5;return v-Math.floor(v)};
const F=(c,w,s)=>c.font=`${w} ${s}px ${FONT}`;
const rr=(c,x,y,w,h,r)=>{c.beginPath();c.roundRect(x,y,w,h,r)};
function wrap(c,s,w){const o=[];let l='';for(const x of s.split(' ')){const n=l?l+' '+x:x;if(l&&c.measureText(n).width>w){o.push(l);l=x}else l=n}o.push(l);return o}
function fit(c,s,wt,max,min,w,h,lh){for(let z=max;;z-=2){F(c,wt,z);const l=wrap(c,s,w);if((l.length*z*lh<=h&&l.every(x=>c.measureText(x).width<=w))||z<=min)return{z,l}}}
// frame path: i inset, r corner radius, n = corners curve inwards
function shape(c,W,H,i,r,n){c.beginPath();if(!n)return c.roundRect(i,i,W-2*i,H-2*i,r);const a=W-i,b=H-i,q=Math.PI/2;c.arc(i,i,r,q,0,true);c.lineTo(a-r,i);c.arc(a,i,r,2*q,q,true);c.lineTo(a,b-r);c.arc(a,b,r,3*q,2*q,true);c.lineTo(i+r,b);c.arc(i,b,r,0,-q,true);c.closePath()}
const mat=(c,W,H,i,r,col)=>{c.save();c.beginPath();c.rect(0,0,W,H);c.roundRect(i,i,W-2*i,H-2*i,r);c.fillStyle=col;c.fill('evenodd');c.restore()};
const BD={
 clean:{i:0,r:0,f:(c,W,H,C)=>{c.fillStyle=C.m;c.fillRect(0,0,W,14)}},
 thin:{i:24,r:30,f:(c,W,H,C)=>{},g:(c,W,H,C)=>{shape(c,W,H,24,30);c.strokeStyle=C.ink;c.lineWidth=5;c.stroke()}},
 corners:{i:0,r:0,f:(c,W,H,C)=>{c.lineCap=c.lineJoin='round';for(const[k,l,w]of[[C.m,120,16],[C.ink,60,16]]){c.strokeStyle=k;c.lineWidth=w;for(const[x,y,a,d]of[[34,34,1,1],[W-34,34,-1,1]]){c.beginPath();c.moveTo(x+a*l,y);c.lineTo(x,y);c.lineTo(x,y+d*l*.8);c.stroke()}}}},
 yellow:{i:20,r:38,f:(c,W,H,C)=>mat(c,W,H,20,38,C.m),g:(c,W,H,C)=>mat(c,W,H,20,38,C.m)},
 black:{i:16,r:38,f:(c,W,H,C)=>mat(c,W,H,16,38,C.ink),g:(c,W,H,C)=>{c.fillStyle=C.ink;c.fillRect(0,H-60,40,60);c.fillRect(W-40,H-60,40,60);c.fillRect(0,H-22,W,22)}},
 classic:{i:34,r:34,n:1,f:()=>{},g:(c,W,H,C)=>{shape(c,W,H,18,46,1);c.strokeStyle=C.ink;c.lineWidth=6;c.stroke();shape(c,W,H,34,34,1);c.strokeStyle=C.m;c.lineWidth=5;c.stroke()}}};
// a very soft copy of a photo, so that it does not give the answer away
const SOFT=new WeakMap();
function soft(im){let b=SOFT.get(im);if(b)return b;const w=11,h=Math.max(3,Math.round(w*im.height/im.width)),a=document.createElement('canvas');a.width=w;a.height=h;a.getContext('2d').drawImage(im,0,0,w,h);b=document.createElement('canvas');b.width=440;b.height=Math.round(440*im.height/im.width);const x=b.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(a,0,0,w,h,0,0,b.width,b.height);SOFT.set(im,b);return b}
function draw(c,W,H,t,o){
  const C=o.C||TH[o.theme],P=H>W;let qi=o.qs.length-1;while(qi>0&&o.tl[qi].t0>t+1e-6)qi--;
  const T=o.tl[qi],q=o.qs[qi],u=t-T.t0,ans=u-T.intro-T.think,more=q.ex||q.trap||q.trick;
  // layouts. z: size of the option rows, tz: size of the two tip lines, ph: photo box
  const L=o.calm||o.line
    ?P?{title:[158,92,54,520],dots:[60,176,846],q:[90,340,W-180,300,50],opt:[90,740,136,W-290],ans:740,ex:[850,300,40,W-180],tips:[1160,1308,140,W-180],tm:[W-140,1670,72],logo:[W-126,126,70],strip:[1786,108],meta:276,z:.86,tz:.92}
      :{title:[62,78,44,1000],dots:[34,200,W-200],q:[90,186,W-300,170,46],opt:[90,428,96,1400],ans:428,ex:[500,180,37,W-240],tips:[694,778,80,W-240],tm:[W-128,868,60],logo:[W-134,134,78],strip:[964,90],z:.76,tz:.86}
    :P?{title:[158,104,64,540],dots:[60,176,846],q:[90,350,W-180,330,58],opt:[90,1040,166,W-290],ans:760,ex:[868,360,44,W-180],tips:[1262,1424,140,W-180],tm:[W/2,830,112],logo:[W-126,126,70],strip:[1786,108],meta:290,z:1,tz:1}
      :{title:[66,96,56,1080],dots:[34,200,W-200],q:[90,216,W-180,190,58],opt:[90,478,124,1300],ans:478,ex:[560,186,42,W-180],tips:[762,856,84,W-180],tm:[1690,660,140],logo:[W-134,134,78],strip:[964,90],z:1,tz:1};
  if(o.line&&!P)L.logo=[W-118,106,62];
  // room for a photo: with the explanation, or from the start for picture questions
  if(q.img){
    if(!P){L.ph=o.calm?[1290,372,540,300]:[1300,430,530,310];L.opt[3]=o.calm?1130:1140;L.ex[3]=1150;if(q.pb&&!o.calm)L.tm=[1140,660,100]}
    else if(q.pb){L.ph=[190,660,700,430];L.opt=[90,1180,122,W-330];L.ans=1180;L.ex=[1262,190,36,W-180];L.tips=[1466,1606,130,W-180];L.tm=[W-130,1660,72];L.z=Math.min(L.z,.9)}
    else{L.ph=[190,L.ans+72,700,370];L.ex=[L.ans+494,210,38,W-180];L.tips=[1454,1604,136,W-180]}
  }
  // Shorts and Reels cover the bottom fifth and the lower right side with their own buttons: keep everything clear of them
  if(P&&o.safe){
    Object.assign(L,{title:[144,88,54,500],dots:[70,176,846],logo:[W-122,122,70],meta:254,q:[90,322,W-180,190,46],tm:[820,1432,72],z:.82,tz:.88});
    const after=q.img&&!q.pb;
    if(q.img&&!after){L.ph=[190,562,700,310];L.opt=[90,970,104,W-330];L.ans=970;L.ex=[1036,176,34,780];L.tips=[1232,1384,136,780]}
    else{L.opt=[90,700,136,W-330];L.ans=640;if(after)L.ph=[190,712,700,270];L.ex=after?[1036,176,34,780]:[720,240,40,780];L.tips=after?[1232,1384,136,780]:[1000,1170,140,780];if(!after)L.tm=[820,1360,72]}
  }
  c.textBaseline='middle';c.globalAlpha=1;c.fillStyle='#fff';c.fillRect(0,0,W,H);
  // floating shapes + watermark
  c.save();c.textAlign='center';c.fillStyle=C.wm;
  if(o.deco)for(let i=0;i<12;i++){const s=60+rnd(i)*80,x=80+rnd(i+20)*(W-160)+Math.sin(t*.5+i)*26,y=H-((t*(22+rnd(i+40)*22)+rnd(i+60)*H)%(H+160))+80;c.globalAlpha=C.wa*.8;c.save();c.translate(x,y);c.rotate(Math.sin(t*.7+i)*.35);if(i%3){F(c,800,s);c.fillText('?',0,0)}else{c.strokeStyle=C.wm;c.lineWidth=9;c.beginPath();c.arc(0,0,s*.35,0,7);c.stroke()}c.restore()}
  c.restore();
  const B=BD[o.border||'clean'];B.f(c,W,H,C);
  // title with a shine
  const[ty,th,tz1,tmax]=L.title,tz=fit(c,o.title,800,tz1,26,tmax,th,1).z;F(c,800,tz);const tw=c.measureText(o.title).width+140,tx=(W-tw)/2;
  c.save();c.translate(0,(eo(t/.6)-1)*180);
  const para=(d,e)=>{c.beginPath();c.moveTo(tx+28+d,ty+e);c.lineTo(tx+tw+d,ty+e);c.lineTo(tx+tw-28+d,ty+th+e);c.lineTo(tx+d,ty+th+e);c.closePath()};
  para(-9,10);c.fillStyle=C.sub;c.fill();para(0,0);c.fillStyle=C.m;c.fill();
  c.save();para(0,0);c.clip();const sx=tx-150+((t%4)/1.1)*(tw+300);c.globalAlpha=.5;c.fillStyle='#fff';c.beginPath();c.moveTo(sx+50,ty);c.lineTo(sx+110,ty);c.lineTo(sx+60,ty+th);c.lineTo(sx,ty+th);c.fill();c.restore();
  c.fillStyle=C.on;c.textAlign='center';F(c,800,tz);c.fillText(o.title,W/2,ty+th/2+4);c.restore();
  if(o.line)lineRows(c,W,H,t,o,C,P,qi);
  const[ox,oy,os,ow]=L.opt,pt=x=>cl(x)*cl(x)*(3-2*cl(x));
  if(!o.line){
  // question number, then words pop in one by one
  const[qx,qy,qw,qh,qz]=L.q;F(c,700,P?32:28);const lab=`Question ${String(q.n).padStart(2,'0')} / ${o.total}`,lw=c.measureText(lab).width+52,ly=P?L.meta:ty+12;
  c.save();c.translate((eo(u/.4)-1)*(lw+120),0);c.fillStyle=C.ink;rr(c,qx+(P?0:20),ly,lw,56,28);c.fill();c.fillStyle=C.pill||'#fff';c.textAlign='left';c.fillText(lab,qx+(P?0:20)+26,ly+30);c.restore();
  const k=fit(c,q.q,700,qz,24,qw,qh,1.28);F(c,700,k.z);c.fillStyle=C.ink;c.textAlign='left';
  const y0=P?qy+36:qy+(qh-k.l.length*k.z*1.28)/2,sp=c.measureText(' ').width;let wi=0;const nw=q.q.split(' ').length;
  k.l.forEach((s,i)=>{let x=qx;for(const w of s.split(' ')){const m=c.measureText(w).width,a=o.calm?(u-.15)/.5:(u-.15-wi++*.8/nw)/.28;if(a>0){c.save();c.globalAlpha=cl(a);const z=o.calm?1:.6+.4*back(a);c.translate(x+m/2,y0+(i+.5)*k.z*1.28);c.scale(z,z);c.fillText(w,-m/2,0);c.restore()}x+=m+sp}});
  // options: plain rows under the question; after the answer only the right one stays and moves up
  const tz0=Math.min(...q.o.map(v=>fit(c,v,600,50,28,ow/L.z,(os-16)/L.z,1.18).z));
  const by=oy+q.a*os+(more?(L.ans-oy-q.a*os)*pt((ans-1.2)/.6):0);
  q.o.forEach((v,i)=>{
    const p=(u-.7-i*.14)/.45,ok=ans>=0&&i===q.a,out=ans>=0&&!ok&&more?pt((ans-.75-i*.1)/.4):0;if(p<=0||out>=1)return;
    c.save();c.globalAlpha=cl(p*2)*(1-out)*(ans>=0&&!ok?1-.5*cl(ans/.3):1);
    c.translate(ox-(o.calm?(1-eo(p))*40:(1-back(p))*260)+out*(o.calm?0:220),ok?by:oy+i*os);c.scale(L.z,L.z);
    F(c,600,tz0);const l=wrap(c,v,ow/L.z),mw=Math.max(...l.map(z=>c.measureText(z).width)),lh=tz0*1.18,bh=Math.max(92,l.length*lh+26);
    if(ok){const g=eo(ans/.4);c.save();c.fillStyle=HI;c.beginPath();const a=78,z=a+(mw+58)*g; // highlighter stroke
      c.moveTo(a,-bh/2+9);c.quadraticCurveTo((a+z)/2,-bh/2-3,z,-bh/2+4);c.lineTo(z-9,-bh*.12);c.lineTo(z+5,bh*.16);c.lineTo(z-6,bh/2-5);c.quadraticCurveTo((a+z)/2,bh/2+4,a+4,bh/2-2);c.closePath();c.fill();c.restore()}
    c.fillStyle=ok?C.ink:C.m;c.beginPath();c.arc(42,0,40,0,7);c.fill();c.fillStyle=ok?C.m:C.on;if(ok&&C.on==='#fff')c.fillStyle='#fff';c.textAlign='center';F(c,800,42);c.fillText('ABCD'[i],42,3);
    c.fillStyle=C.ink;c.textAlign='left';F(c,600,tz0);l.forEach((z,j)=>c.fillText(z,106,3+(j-(l.length-1)/2)*lh));
    if(ok&&ans>.35){const z=back((ans-.35)/.35);c.translate(Math.min(106+mw+82,(W-ox*2)/L.z-10),0);c.scale(z,z);c.fillStyle=GR;c.beginPath();c.arc(0,0,34,0,7);c.fill();c.strokeStyle='#fff';c.lineWidth=9;c.lineCap=c.lineJoin='round';c.beginPath();c.moveTo(-14,1);c.lineTo(-4,11);c.lineTo(15,-10);c.stroke()}
    c.restore();
  });
  // explanation, exam trap, remember trick appear on the same screen
  if(ans>1.9){
    const at=(d,f)=>{const p=eo((ans-d)/.5);if(ans<=d)return;c.save();c.globalAlpha=p;c.translate(0,(1-p)*34);f(ans-d);c.restore()};
    if(q.ex){const[ey,eh,ez,ew]=L.ex,k=fit(c,q.ex,600,ez,24,ew,eh,1.42);k.l.forEach((v,i)=>at(1.9+i*.35,()=>{F(c,600,k.z);c.fillStyle=C.ink;c.textAlign='left';c.fillText(v,ox,ey+(i+.5)*k.z*1.42)}))}
    const tip=(d,y,lab,txt,col,icon)=>txt&&at(d,g=>{const h=L.tips[2]/L.tz,tw=L.tips[3]/L.tz;c.translate(ox,y);c.scale(L.tz,L.tz);c.translate(-ox,-y);c.save();c.translate(ox+42,y+h/2);const z=1+.16*Math.max(0,Math.sin(g*6))*cl(1.6-g);c.scale(z,z);icon();c.restore();
      c.textAlign='left';F(c,800,38);const lw=P?0:c.measureText(lab+'  ').width,k=fit(c,txt,600,38,22,tw-106-lw,P?h-46:h,1.18);
      c.fillStyle=col;F(c,800,38);const tot=k.l.length*k.z*1.18+(P?46:0),y0=y+(h-tot)/2;c.fillText(lab,ox+106,P?y0+23:y0+.5*k.z*1.18);c.fillStyle=C.ink;F(c,600,k.z);k.l.forEach((v,i)=>c.fillText(v,ox+106+lw,y0+(P?46:0)+(i+.5)*k.z*1.18))});
    const d1=Math.min(4.4,T.reveal*.37),d2=q.trap?Math.min(6.4,T.reveal*.53):d1,s0=q.ex?L.tips[0]:L.ex[0]+10,s1=q.trap?s0+L.tips[1]-L.tips[0]:s0;
    tip(q.ex?d1:1.9,s0,'Exam trap:',q.trap,'#c4231c',()=>{c.fillStyle='#e5322d';c.strokeStyle='#e5322d';c.lineWidth=12;c.lineJoin='round';c.beginPath();c.moveTo(0,-28);c.lineTo(32,26);c.lineTo(-32,26);c.closePath();c.fill();c.stroke();c.fillStyle='#fff';c.textAlign='center';F(c,800,44);c.fillText('!',0,8)});
    tip(q.ex||q.trap?d2:1.9,s1,'Remember trick:',q.trick,'#0a7040',()=>{c.fillStyle='#ffc400';c.strokeStyle='#141414';c.lineWidth=5;c.lineJoin=c.lineCap='round';c.beginPath();c.arc(0,-8,25,Math.PI*.78,Math.PI*2.22);c.lineTo(10,24);c.lineTo(-10,24);c.closePath();c.fill();c.stroke();c.beginPath();c.moveTo(-9,34);c.lineTo(9,34);c.stroke()});
  }
  // timer
  const[mx,my,r]=L.tm,left=Math.max(0,Math.min(T.think,T.intro+T.think-u)),n=Math.ceil(left),hot=left<=3&&ans<0,sec=n-left;
  c.save();c.translate(mx,my);const za=back((u-.8)/.45)*(more?1-pt((ans-1)/.35):1);if(u>.8&&za>0){c.scale(za,za);
  if(ans<0){if(hot){c.globalAlpha=.5*(1-sec);c.strokeStyle=RED;c.lineWidth=8;c.beginPath();c.arc(0,0,r+14+34*sec,0,7);c.stroke();c.globalAlpha=1;if(!o.calm)c.rotate(Math.sin(t*40)*.03*(1-sec))}}
  c.fillStyle='#fff';c.beginPath();c.arc(0,0,r,0,7);c.fill();c.lineWidth=r*.17;c.strokeStyle=C.line;c.stroke();c.textAlign='center';
  if(ans<0){c.strokeStyle=hot?RED:C.ring;c.lineCap='round';c.beginPath();c.arc(0,0,r,-Math.PI/2,-Math.PI/2+Math.PI*2*left/T.think);c.stroke();
    c.fillStyle=hot?RED:C.ink;c.save();const p=u>T.intro?1+.22*(1-eo(sec/.35)):1;c.scale(p,p);F(c,800,r*.92);c.fillText(n,0,r>90?-2:r*.07);c.restore();if(r>90){F(c,600,28);c.fillText('seconds',0,r*.55)}}
  else{c.strokeStyle=GR;c.beginPath();c.arc(0,0,r,0,7);c.stroke();const s=back(ans/.4);c.scale(s,s);c.fillStyle=GR;if(r>90){F(c,600,30);c.fillText('Answer',0,-r*.52)}F(c,800,r*1.05);c.fillText('ABCD'[q.a],0,r>90?r*.16:r*.07)}}
  c.restore();
  // photo
  if(q.img){const a=q.pb?(u-.5)/.5:(ans-1.7)/.5;if(a>0){const[x,y,w,h]=L.ph,k=Math.min(w/q.img.width,h/q.img.height),iw=q.img.width*k,ih=q.img.height*k,X=x+(w-iw)/2,Y=y+(P?0:(h-ih)/2);
    c.save();c.globalAlpha=eo(a);c.fillStyle='#fff';rr(c,X-8,Y-8,iw+16,ih+16,14);c.fill();c.strokeStyle=C.ink;c.lineWidth=5;c.stroke();const bl=q.blur?1-cl((ans-.3)/.6):0;c.save();rr(c,X,Y,iw,ih,8);c.clip();c.drawImage(q.img,X,Y,iw,ih);if(bl>0){c.globalAlpha=eo(a)*bl;c.drawImage(soft(q.img),X,Y,iw,ih);c.fillStyle='rgba(20,20,20,.72)';c.beginPath();c.arc(X+iw/2,Y+ih/2,58,0,7);c.fill();c.fillStyle='#fff';c.textAlign='center';F(c,800,72);c.fillText('?',X+iw/2,Y+ih/2+5)}c.restore();
    if(q.credit&&!bl){F(c,600,20);c.textAlign='center';c.fillStyle='#6b6b6b';let v=q.credit;while(v.length>8&&c.measureText(v).width>w)v=v.slice(0,-2);c.fillText(v===q.credit?v:v+'…',x+w/2,Y+ih+24)}c.restore()}}
  if(o.calm&&qi<o.qs.length-1&&T.q-u<.35){c.save();c.globalAlpha=1-(T.q-u)/.35;c.fillStyle='#fff';c.fillRect(26,L.q[1]-(P?4:10),W-52,L.strip[0]-L.q[1]+(P?4:10));c.restore()}
  }
  // logo, with a gentle bob
  if(o.logo){  const[lx,lg,lr]=L.logo;c.save();c.translate(lx,lg+Math.sin(t*2)*5);c.rotate(Math.sin(t*1.3)*.04);c.save();c.beginPath();c.arc(0,0,lr,0,7);c.clip();c.drawImage(o.logo,-lr,-lr,lr*2,lr*2);c.restore();c.strokeStyle=C.ink;c.lineWidth=4;c.beginPath();c.arc(0,0,lr,0,7);c.stroke();c.restore()}
  // confetti from the right option
  if(!o.line&&o.confetti!==false&&ans>0&&ans<2){const bx=ox+330,by=oy+q.a*os,col=[C.m,RED,GR,'#1e88ff','#ff7a00'];
    for(let i=0;i<70;i++){const a=rnd(i+qi*99)*6.28,v=380+rnd(i+7)*820,e=(1-Math.exp(-2.4*ans))/2.4,x=bx+Math.cos(a)*v*e*1.3,y=by+Math.sin(a)*v*e-120*ans+420*ans*ans;c.save();c.globalAlpha=cl((2-ans)/.7);c.translate(x,y);c.rotate(a+ans*(4+rnd(i)*8));c.fillStyle=col[i%5];c.fillRect(-9,-5*Math.abs(Math.cos(ans*9+i)),18,10*Math.abs(Math.cos(ans*9+i))+1);c.restore()}}
  // progress: one dot per question, filled when that question is finished
  {const[dy,d0,d1]=L.dots,n=o.total,gp=Math.min(P?46:52,n>1?(d1-d0)/(n-1):0),rd=Math.max(3.5,Math.min(12,gp*.34)),x0=(d0+d1)/2-gp*(n-1)/2,f=cl((u-(T.q-1.5))/.4),a=eo(t/.6),X=i=>x0+i*gp,k=q.n-1;
   c.save();c.globalAlpha=a;c.lineCap='round';c.lineWidth=Math.max(2,rd*.3);c.strokeStyle='#d9d9d9';c.beginPath();c.moveTo(X(0),dy);c.lineTo(X(n-1),dy);c.stroke();
   c.strokeStyle=C.ink;c.beginPath();c.moveTo(X(0),dy);c.lineTo(X(k),dy);c.stroke();
   for(let i=0;i<n;i++){const done=i<k||(i===k&&f>0),cur=i===k&&!done;let z=rd;if(cur)z*=1.25+.12*Math.sin(t*5);if(i===k&&f>0)z*=1+.9*Math.sin(f*Math.PI);
     c.beginPath();c.arc(X(i),dy,z,0,7);c.fillStyle=done?C.m:'#fff';c.fill();c.lineWidth=Math.max(2,rd*.32);c.strokeStyle=done||cur?C.ink:'#c4c4c4';c.stroke();if(cur){c.beginPath();c.arc(X(i),dy,z*.42,0,7);c.fillStyle=C.ink;c.fill()}}
   c.restore()}
  // moving strip, clipped to the frame
  const sy=L.strip[0],sb=H-B.i,mid=(sy+sb)/2;c.save();shape(c,W,H,B.i,B.r,B.n);c.clip();c.beginPath();c.rect(0,sy,W,H);c.clip();c.fillStyle=C.strip;c.fillRect(0,sy,W,H);c.fillStyle=C.m;c.fillRect(0,sy,W,6);
  F(c,600,38);c.textAlign='left';const w=c.measureText(o.strip).width+110;let x=60-(t*150)%w;
  for(;x<W;x+=w){c.fillStyle=C.son;c.fillText(o.strip,x,mid+4);c.beginPath();c.arc(x+w-55,mid+3,9,0,7);c.fill()}c.restore();B.g&&B.g(c,W,H,C);
  // sweep to the next question
  const pl=!o.line||qi%5===4,pf=!o.line||qi%5===0,tl=T.q-u,wp=(x)=>{c.fillStyle=C.m;c.beginPath();c.moveTo(x,0);c.lineTo(x+W*1.35,0);c.lineTo(x+W*1.2,H);c.lineTo(x-W*.15,H);c.fill()};
  if(!o.calm&&pl&&qi<o.qs.length-1&&tl<.35)wp(W*1.2-W*1.3*eo(1-tl/.35));
  if(!o.calm&&pf&&qi>0&&u<.35)wp(-W*.1-W*1.5*(u/.35)**2);
}

// One-liners: five on a page. The line being read is highlighted along with the voice, then its answer
// fills the empty place and its photo turns clear, grows for a moment and goes back.
function lineRows(c,W,H,t,o,C,P,qi){
  const M=o.fc=o.fc||new Map(),ft=(s,wt,max,min,w,h,lh)=>{const k=[s,wt,max,w|0,h|0].join('|');let v=M.get(k);if(!v)M.set(k,v=fit(c,s,wt,max,min,w,h,lh));return v};
  const pt=x=>cl(x)*cl(x)*(3-2*cl(x)),mixn=(a,b,k)=>a+(b-a)*k,pg=Math.floor(qi/5)*5,R=o.qs.slice(pg,pg+5),n=R.length,pu=t-o.tl[pg].t0;
  const[x0,x1,y0,y1]=P?o.safe?[56,912,262,1500]:[56,1024,290,1762]:[64,W-64,182,950],rh=Math.min((y1-y0)/n,(y1-y0)/3.4),top=y0+(y1-y0-rh*n)/2;
  const pw=P?Math.min(rh*.95,o.safe?220:260):Math.min(236,rh*1.6),ph=P?Math.min(pw,rh-28):rh-22,px=x1-pw-10,tx=x0+(P?92:104),ax=P?tx:1120;
  const qw=(P?px-26:ax-36)-tx,qh=P?rh*.5:rh-26,ah=P?rh*.32:rh-34,qz=Math.min(...R.map(q=>ft(q.q,700,P?44:42,22,qw,qh,1.24).z)),sep=C.line;
  const cell=(im,x,y,w,h,k,blur,rad)=>{const a=Math.max(w/im.width,h/im.height),b=Math.min(w/im.width,h/im.height),s=mixn(a,b,k),iw=im.width*s,ih=im.height*s,X=x+(w-iw)/2,Y=y+(h-ih)*(ih>h?.22:.5);c.save();rr(c,x,y,w,h,rad);c.clip();c.fillStyle='#fff';c.fillRect(x,y,w,h);if(k>0){const f=soft(im),z=a*1.15;c.drawImage(f,x+(w-im.width*z)/2,y+(h-im.height*z)/2,im.width*z,im.height*z)}if(blur<1)c.drawImage(im,X,Y,iw,ih);if(blur>0){c.globalAlpha*=blur;c.drawImage(soft(im),X,Y,iw,ih)}c.restore()};
  let pop=null;c.save();
  R.forEach((q,i)=>{
    const T=o.tl[pg+i],u=t-T.t0,on=pg+i===qi,ans=u-T.intro-T.think,y=top+i*rh,cy=y+rh/2,p=eo((pu-.1-i*.09)/.4);if(p<=0)return;
    c.save();c.globalAlpha=p;c.translate((p-1)*60,0);
    if(on){c.save();c.globalAlpha=p*.1;c.fillStyle=C.wm;rr(c,x0,y+5,x1-x0,rh-10,18);c.fill();c.restore()}
    if(i){c.strokeStyle=sep;c.lineWidth=3;c.beginPath();c.moveTo(x0+12,y);c.lineTo(x1-12,y);c.stroke()}
    // number
    const ny=P?y+rh*.3:cy,hot=on||ans>0;c.beginPath();c.arc(x0+50,ny,32,0,7);c.fillStyle=hot?C.m:'#fff';c.fill();c.lineWidth=4;c.strokeStyle=C.ink;c.stroke();c.textAlign='center';F(c,800,q.n>99?26:32);c.fillStyle=hot?C.on:C.ink;c.fillText(q.n,x0+50,ny+2);
    // question, with the highlight running along the voice
    const mz=Math.min(ft(q.q,700,P?44:42,22,qw,qh,1.24).z,qz*1.25);F(c,700,mz);const l=wrap(c,q.q,qw),lh=mz*1.24,ly=P?y+rh*.33-(l.length*lh)/2+(l.length*lh>rh*.52?(l.length*lh-rh*.52)/2:0):cy-l.length*lh/2;c.textAlign='left';
    if(on){const g=cl((u-T.a0)/T.read)*q.q.length;let s=0;c.fillStyle=HI;for(let j=0;j<l.length;j++){const f=cl((g-s)/l[j].length);if(f>0){rr(c,tx-8,ly+j*lh+2,(c.measureText(l[j]).width+16)*f,lh-3,8);c.fill()}s+=l[j].length+1}}
    c.fillStyle=C.ink;l.forEach((v,j)=>c.fillText(v,tx,ly+(j+.5)*lh+2));
    // answer: an empty line until it is told
    const A=q.o[q.a]||'',aw=P?px-26-tx:(q.img?px-28:x1-20)-ax,ay=P?y+rh*.77:cy;
    if(ans<0){c.strokeStyle=on?C.ink:'#9a9a9a';c.lineWidth=5;c.setLineDash([16,11]);c.beginPath();c.moveTo(ax,ay+(P?22:20));c.lineTo(ax+Math.min(aw,P?460:420),ay+(P?22:20));c.stroke();c.setLineDash([])}
    else{const k=ft(A,800,q.img?P?52:50:P?60:64,24,aw-8,ah,1.14),z=.7+.3*back(ans/.35);F(c,800,k.z);const mw=Math.max(...k.l.map(v=>c.measureText(v).width));c.save();c.globalAlpha=p*cl(ans*5);c.translate(ax+mw/2,ay);c.scale(z,z);c.fillStyle=GR;c.textAlign='center';k.l.forEach((v,j)=>{F(c,800,k.z);const w=c.measureText(v).width;c.fillText(v,(w-mw)/2,(j-(k.l.length-1)/2)*k.z*1.14+2)});c.restore()}
    // photo
    if(q.img){const ry=P?y+(rh-ph)/2:y+11,hid=!q.blur&&!q.pb&&ans<.15,bl=q.blur?1-cl((ans-.1)/.45):0;
      if(hid){c.fillStyle='#ece9df';rr(c,px,ry,pw,ph,14);c.fill()}else cell(q.img,px,ry,pw,ph,0,bl,14);c.strokeStyle=C.ink;c.lineWidth=4;rr(c,px,ry,pw,ph,14);c.stroke();
      if(hid||bl>0){c.save();c.globalAlpha=p*(hid?1:bl);c.fillStyle='rgba(20,20,20,.74)';c.beginPath();c.arc(px+pw/2,ry+ph/2,34,0,7);c.fill();c.fillStyle='#fff';c.textAlign='center';F(c,800,42);c.fillText('?',px+pw/2,ry+ph/2+3);c.restore()}
      const e=T.reveal-(T.hold||0)-.5,k=on?pt((ans-.45)/.4)*(1-pt((ans-e)/.4)):0;if(k>0)pop={q,A,k,x:px,y:ry,cy}}
    c.restore();
  });
  if(pop){const{q,A,k}=pop,im=q.img,pad=14,cap=P?0:92;let bx,by,bw,bh;
    // it covers whole rows, so that no line under it is cut in half: three rows beside the question, or two rows below or above it
    const ix=qi-pg,gap=7;
    if(P){const dn=n-1-ix>=ix,m=Math.min(2,dn?n-1-ix:ix);bx=x0;bw=x1-x0;bh=m?m*rh-2*gap:Math.min(520,y1-top-rh-20);by=m?dn?top+(ix+1)*rh+gap:top+(ix-m)*rh+gap:top+rh+gap}
    else{const m=Math.min(3,n),f=Math.max(0,Math.min(n-m,ix-1));bx=ax-26;bw=x1-bx;bh=n>1?m*rh-2*gap:470;by=n>1?top+f*rh+gap:top+rh/2-bh/2}
    const X=mixn(pop.x,bx,k),Y=mixn(pop.y,by,k),w=mixn(pw,bw,k),h=mixn(ph,bh,k),pd=pad*k,cp=cap*k;
    c.fillStyle='#fff';rr(c,X,Y,w,h,mixn(14,22,k));c.fill();cell(im,X+pd,Y+pd,w-2*pd,h-2*pd-cp,k,0,mixn(14,12,k));
    if(cp>1){c.save();rr(c,X,Y,w,h,22);c.clip();c.fillStyle=C.m;c.fillRect(X,Y+h-cp,w,cp);c.globalAlpha=pt(k*2-1);const f=ft(A,800,54,24,bw-50,cap-16,1.1);F(c,800,f.z);c.fillStyle=C.on;c.textAlign='center';f.l.forEach((v,j)=>c.fillText(v,X+w/2,Y+h-cp/2+(j-(f.l.length-1)/2)*f.z*1.1+3));c.restore()}
    if(q.credit&&k>.9){c.save();F(c,600,18);let v=q.credit;while(v.length>8&&c.measureText(v).width>w-60)v=v.slice(0,-2);if(v!==q.credit)v+='…';const cw=c.measureText(v).width+20,cy=Y+h-cp-pd-32;c.globalAlpha=(k-.9)*10;c.fillStyle='rgba(20,20,20,.7)';rr(c,X+w/2-cw/2,cy,cw,28,8);c.fill();c.fillStyle='#fff';c.textAlign='center';c.fillText(v,X+w/2,cy+15);c.restore()}
    c.strokeStyle=C.ink;c.lineWidth=mixn(4,6,k);rr(c,X,Y,w,h,mixn(14,22,k));c.stroke()}
  const T=o.tl[qi],lf=T.q-(t-T.t0);if(o.calm&&qi%5===4&&qi<o.qs.length-1&&lf<.3){c.globalAlpha=1-lf/.3;c.fillStyle='#fff';c.fillRect(x0-8,y0-4,x1-x0+16,y1-y0+8)}
  c.restore();
}

// The last 3 seconds of a Short: where to buy notes, where the full video is
function drawEnd(c,W,H,t,o,kind){
  const C=o.C||TH[o.theme],B=BD[o.border||'clean'],X=510,both=kind==='both';
  c.textBaseline='middle';c.textAlign='center';c.globalAlpha=1;c.fillStyle='#fff';c.fillRect(0,0,W,H);B.f(c,W,H,C);
  const pop=(y,p,f)=>{if(p<=0)return;c.save();c.globalAlpha=cl(p*2.5);c.translate(X,y);const z=.6+.4*back(p);c.scale(z,z);f();c.restore()};
  const line=(s,wt,z,y,w,col)=>{while(z>24&&(F(c,wt,z),c.measureText(s).width>w))z-=2;F(c,wt,z);c.fillStyle=col;c.textAlign='center';c.fillText(s,0,y)};
  const ly=both?330:400,lr=both?150:180;
  if(o.logo)pop(ly,t/.35,()=>{c.save();c.beginPath();c.arc(0,0,lr,0,7);c.clip();c.drawImage(o.logo,-lr,-lr,lr*2,lr*2);c.restore();c.strokeStyle=C.ink;c.lineWidth=7;c.beginPath();c.arc(0,0,lr,0,7);c.stroke()});
  const box=(y,h,bg,d,f)=>pop(y,(t-d)/.35,()=>{c.fillStyle=C.ink;rr(c,-408,-h/2+14,840,h,34);c.fill();c.fillStyle=bg;rr(c,-420,-h/2,840,h,34);c.fill();c.strokeStyle=C.ink;c.lineWidth=6;c.stroke();f()});
  const beat=1+.025*Math.sin(Math.max(0,t-.8)*7);
  if(kind!=='yt')box(both?760:860,both?370:440,C.m,.15,()=>{
    line('BUY NOTES',800,both?104:124,both?-78:-92,760,C.on);
    c.save();c.scale(beat,beat);const h=both?118:136;c.fillStyle='#141414';rr(c,-365,(both?84:98)-h/2,730,h,h/2);c.fill();line('www.iqforu.in',800,both?74:82,both?88:102,660,'#fff');c.restore()});
  if(kind!=='notes')box(both?1220:880,both?390:500,'#fff',both?.35:.15,()=>{
    const y=both?-100:-134,r=both?56:74;c.save();c.translate(0,y);c.scale(beat,beat);c.fillStyle=RED;c.beginPath();c.arc(0,0,r,0,7);c.fill();c.fillStyle='#fff';c.beginPath();c.moveTo(-r*.3,-r*.45);c.lineTo(r*.52,0);c.lineTo(-r*.3,r*.45);c.closePath();c.fill();c.restore();
    line('WATCH FULL VIDEO',800,both?74:80,both?22:28,770,'#141414');line('IQ FOR U YouTube channel',700,both?50:56,both?112:134,770,RED)});
  B.g&&B.g(c,W,H,C);
}
