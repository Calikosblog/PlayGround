const canvas=document.getElementById('game'), ctx=canvas.getContext('2d');
const overlay=document.getElementById('overlay'), startBtn=document.getElementById('start');
const timerEl=document.getElementById('timer'), scoresEl=document.getElementById('scores');
const colors=['#50dcff','#ff5b78','#ffd45b','#64ed97'];
let W,H,dpr,ring,running=false,elapsed=60,last=0,shake=0;
const names=['CYAN','PINK','GOLD','GREEN'];
const keys={};
const controls=[{up:'KeyW',down:'KeyS',left:'KeyA',right:'KeyD'},{up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight'},{up:'KeyI',down:'KeyK',left:'KeyJ',right:'KeyL'},{up:'Numpad8',down:'Numpad5',left:'Numpad4',right:'Numpad6'}];
let players=[], particles=[];
function resize(){dpr=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=W*dpr;canvas.height=H*dpr;canvas.style.width=W+'px';canvas.style.height=H+'px';ctx.setTransform(dpr,0,0,dpr,0,0);ring=Math.min(W,H)*.35;}
addEventListener('resize',resize);resize();
addEventListener('keydown',e=>{keys[e.code]=true;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventEvent?.();e.preventDefault();});
addEventListener('keyup',e=>{keys[e.code]=false;});
function reset(){
  const cx=W/2,cy=H/2+6;
  const spots=[[cx-ring*.48,cy-ring*.48],[cx+ring*.48,cy-ring*.48],[cx-ring*.48,cy+ring*.48],[cx+ring*.48,cy+ring*.48]];
  players=spots.map((p,i)=>({x:p[0],y:p[1],vx:0,vy:0,r:20,alive:true,score:0,index:i,angle:i*Math.PI/2}));
  particles=[];elapsed=60;updateScores();
}
function updateScores(){scoresEl.innerHTML=players.map((p,i)=>`<div class="score" style="color:${colors[i]}"><small>${names[i]}</small><b>${p.score}</b></div>`).join('');}
function burst(x,y,c,n=12){for(let i=0;i<n;i++){let a=Math.random()*Math.PI*2,s=80+Math.random()*220;particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:.5+Math.random()*.5,color:c,r:2+Math.random()*4});}}
function start(){reset();running=true;overlay.classList.add('hidden');last=performance.now();}
startBtn.onclick=start;
function knock(p){p.alive=false;p.score-=1;p.vx*=.15;p.vy*=.15;burst(p.x,p.y,colors[p.index],28);shake=12;setTimeout(()=>{if(running){p.score-=0;p.x=W/2+(p.index%2-.5)*ring*.15;p.y=H/2+(Math.floor(p.index/2)-.5)*ring*.15;p.vx=p.vy=0;p.alive=true;}},900);updateScores();}
function loop(t){let dt=Math.min((t-last)/1000,.025);last=t;if(running){elapsed-=dt;if(elapsed<=0){elapsed=0;running=false;const winner=[...players].sort((a,b)=>b.score-a.score)[0];document.getElementById('message').textContent=winner.score>0?`${names[winner.index]} WINS!`:'ROUND OVER';document.getElementById('subtext').textContent=`Final score: ${winner.score}`;startBtn.textContent='PLAY AGAIN';overlay.classList.remove('hidden');}}
update(dt);draw(t/1000);requestAnimationFrame(loop)}
function update(dt){if(!running)return;
  timerEl.textContent=Math.ceil(elapsed);
  const cx=W/2,cy=H/2+6;
  players.forEach((p,i)=>{if(!p.alive)return;let c=controls[i],ax=0,ay=0;if(keys[c.left])ax-=1;if(keys[c.right])ax+=1;if(keys[c.up])ay-=1;if(keys[c.down])ay+=1;const len=Math.hypot(ax,ay)||1;p.vx+=(ax/len)*950*dt;p.vy+=(ay/len)*950*dt;p.vx*=.965;p.vy*=.965;p.x+=p.vx*dt;p.y+=p.vy*dt;});
  for(let i=0;i<players.length;i++)for(let j=i+1;j<players.length;j++){let a=players[i],b=players[j];if(!a.alive||!b.alive)continue;let dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1;if(d<a.r+b.r){let nx=dx/d,ny=dy/d,over=a.r+b.r-d;a.x-=nx*over*.5;a.y-=ny*over*.5;b.x+=nx*over*.5;b.y+=ny*over*.5;let rel=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;if(rel<0){a.vx+=rel*nx*.8;a.vy+=rel*ny*.8;b.vx-=rel*nx*.8;b.vy-=rel*ny*.8;}}}
  players.forEach(p=>{if(!p.alive)return;let dx=p.x-cx,dy=p.y-cy,d=Math.hypot(dx,dy);if(d>ring-p.r*.25){let nx=dx/(d||1),ny=dy/(d||1);p.vx-=nx*110*dt;p.vy-=ny*110*dt;if(d>ring+30)knock(p);}else{let d2=d-ring+p.r*.25;if(d2>0){p.vx-=dx/(d||1)*d2*5;p.vy-=dy/(d||1)*d2*5;}}});
  particles.forEach(p=>{p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.96;p.vy*=.96});particles=particles.filter(p=>p.life>0);
}
function roundRect(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);}
function draw(t){ctx.fillStyle='#090b16';ctx.fillRect(0,0,W,H);
  const cx=W/2,cy=H/2+6;
  ctx.save();if(shake>0){ctx.translate((Math.random()-1)*shake,(Math.random()-1)*shake);shake*=.85;if(shake<.2)shake=0;}
  ctx.strokeStyle='rgba(117,150,190,.055)';ctx.lineWidth=1;for(let x=cx-ring*2;x<cx+ring*2;x+=28){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke();}for(let y=0;y<H;y+=28){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}
  ctx.beginPath();ctx.arc(cx,cy,ring,0,Math.PI*2);ctx.fillStyle='#11172a';ctx.fill();ctx.strokeStyle='rgba(145,194,235,.22)';ctx.lineWidth=3;ctx.stroke();ctx.beginPath();ctx.arc(cx,cy,ring*.8,0,Math.PI*2);ctx.strokeStyle='rgba(145,194,235,.055)';ctx.stroke();
  ctx.beginPath();ctx.moveTo(cx-ring*.72,cy);ctx.lineTo(cx+ring*.72,cy);ctx.moveTo(cx,cy-ring*.72);ctx.lineTo(cx,cy+ring*.72);ctx.stroke();
  particles.forEach(p=>{ctx.globalAlpha=Math.min(1,p.life*2);ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();});ctx.globalAlpha=1;
  players.forEach(p=>{if(!p.alive)return;ctx.save();ctx.translate(p.x,p.y);ctx.shadowColor=colors[p.index];ctx.shadowBlur=18;ctx.fillStyle=colors[p.index];ctx.beginPath();ctx.arc(0,0,p.r,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.fillStyle='rgba(7,11,22,.72)';ctx.beginPath();ctx.arc(0,0,p.r*.63,0,Math.PI*2);ctx.fill();ctx.strokeStyle='rgba(255,255,255,.85)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,p.r*.63,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#fff';ctx.font='900 12px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(p.index+1),0,1);ctx.restore();});
  ctx.restore();
}
reset();requestAnimationFrame(loop);
