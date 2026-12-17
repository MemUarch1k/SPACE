(() => {
'use strict';
const $ = id => document.getElementById(id);
const canvas = $('game'), ctx = canvas.getContext('2d');
const W = canvas.width, H = canvas.height;
const ui = {score:$('score'),best:$('best'),coins:$('coins'),combo:$('combo'),hpText:$('hpText'),hpBar:$('hpBar'),shieldText:$('shieldText'),shieldBar:$('shieldBar'),wave:$('wave'),time:$('time'),fps:$('fps'),overlay:$('overlay'),title:$('overlayTitle'),text:$('overlayText'),start:$('startBtn'),sound:$('soundBtn'),boss:$('bossHud'),bossBar:$('bossBar'),toast:$('toast'),dash:$('dashState'),bomb:$('bombState')};
const rand=(a,b)=>a+Math.random()*(b-a), clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
let audio=null, muted=false, running=false, paused=false, last=0, elapsed=0, spawnTimer=0, shake=0, frameCount=0, fpsTimer=0;
let score=0, coins=0, combo=1, comboTimer=0, wave=1, best=+(localStorage.getItem('nebula_best')||0);
let player, bullets=[], enemies=[], particles=[], stars=[], pickups=[], boss=null, keys={}, slow=false, bombs=1, dashCD=0;
ui.best.textContent=String(best).padStart(6,'0');
for(let i=0;i<190;i++) stars.push({x:rand(0,W),y:rand(0,H),z:rand(.25,1),r:rand(.4,1.8),tw:rand(0,7)});
function sound(type){
 if(muted)return;
 try{
  const A=window.AudioContext||window.webkitAudioContext;if(!A)return;
  if(!audio)audio=new A();if(audio.state==='suspended')audio.resume();
  const t=audio.currentTime, o=audio.createOscillator(), g=audio.createGain(), f=audio.createBiquadFilter();
  o.connect(f);f.connect(g);g.connect(audio.destination);f.type='lowpass';
  const cfg={shot:[520,110,.07,'sawtooth'],hit:[180,45,.13,'triangle'],boom:[100,28,.38,'sawtooth'],pickup:[480,1100,.22,'sine'],dash:[260,720,.2,'triangle'],ui:[440,660,.09,'sine'],hurt:[120,55,.24,'square'],boss:[70,36,.55,'sawtooth']};
  const c=cfg[type]||cfg.ui;o.type=c[3];o.frequency.setValueAtTime(c[0],t);o.frequency.exponentialRampToValueAtTime(Math.max(20,c[1]),t+c[2]);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(type==='shot'?.045:.11,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+c[2]);o.start(t);o.stop(t+c[2]+.02);
 }catch(e){}
}
function toast(msg){ui.toast.textContent=msg;ui.toast.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>ui.toast.classList.remove('show'),1500)}
function reset(){
 score=0;coins=0;combo=1;comboTimer=0;wave=1;elapsed=0;spawnTimer=.5;shake=0;bombs=1;dashCD=0;
 player={x:W/2,y:H*.78,vx:0,vy:0,r:15,hp:100,shield:100,inv:0,fire:0,slowEnergy:100,dash:0};
 bullets=[];enemies=[];particles=[];pickups=[];boss=null;ui.boss.classList.add('hidden');updateUI();
}
function start(){reset();running=true;paused=false;ui.overlay.classList.add('hidden');sound('ui');last=performance.now();requestAnimationFrame(loop)}
function endGame(){running=false;shake=16;sound('boom');if(score>best){best=score;localStorage.setItem('nebula_best',best)}ui.best.textContent=String(best).padStart(6,'0');ui.title.textContent='МИССИЯ ЗАВЕРШЕНА';ui.text.textContent=`Ты набрал ${score.toLocaleString('ru-RU')} очков и собрал ${coins} кредитов. Сектор запомнит этот полёт.`;ui.start.innerHTML='ПОВТОРИТЬ МИССИЮ <span>↗</span>';ui.overlay.classList.remove('hidden')}
function pause(){if(!running)return;paused=!paused;if(paused){ui.title.textContent='СИСТЕМА ПРИОСТАНОВЛЕНА';ui.text.textContent='Передохни. Туманность никуда не денется.';ui.start.innerHTML='ПРОДОЛЖИТЬ <span>↗</span>';ui.overlay.classList.remove('hidden')}else{ui.overlay.classList.add('hidden');last=performance.now();requestAnimationFrame(loop)}}
function updateUI(){ui.score.textContent=String(score).padStart(6,'0');ui.coins.textContent=coins+' ◈';ui.combo.textContent='x'+combo.toFixed(1);ui.hpText.textContent=Math.ceil(player.hp)+'%';ui.hpBar.style.width=player.hp+'%';ui.shieldText.textContent=player.shield>0?'АКТИВЕН':'РАЗРЯЖЕН';ui.shieldBar.style.width=player.shield+'%';ui.wave.textContent=String(wave).padStart(2,'0');ui.dash.textContent=dashCD<=0?'READY':dashCD.toFixed(1)+'s';ui.bomb.textContent=bombs+'/1'}
function burst(x,y,color,n=18,power=3){for(let i=0;i<n;i++){let a=rand(0,Math.PI*2),s=rand(.5,power);particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:rand(.25,.8),max:.8,size:rand(1,4),color})}}
function spawnEnemy(){
 const type=Math.random()<.14?'hunter':Math.random()<.12?'shooter':'rock';
 let r=type==='rock'?rand(18,34):type==='hunter'?15:17;
 enemies.push({x:rand(40,W-40),y:-r-10,vx:rand(-.8,.8),vy:rand(1.1,2.1)+wave*.09,r,hp:type==='rock'?Math.ceil(r/15):type==='shooter'?3:2,type,rot:rand(0,7),spin:rand(-.025,.025),fire:rand(1,2.5),phase:rand(0,6),color:type==='hunter'?'#ff7bca':type==='shooter'?'#ffb86b':'#6aaeff'});
}
function shoot(){if(player.fire>0)return;player.fire=.13;bullets.push({x:player.x-6,y:player.y-15,vy:-10,life:1.2,damage:1});bullets.push({x:player.x+6,y:player.y-15,vy:-10,life:1.2,damage:1});sound('shot')}
function damagePlayer(amount){if(player.inv>0)return;if(player.shield>0){player.shield=Math.max(0,player.shield-amount*1.6);player.inv=.3}else{player.hp-=amount;player.inv=.55;sound('hurt');shake=9;burst(player.x,player.y,'#ff6e9a',18,4);if(player.hp<=0)endGame()}updateUI()}
function killEnemy(e){score+=e.type==='rock'?120:e.type==='shooter'?240:180;coins+=Math.random()<.45?1:0;combo=clamp(combo+.1,1,9.9);comboTimer=3;burst(e.x,e.y,e.color,24,4);shake=Math.max(shake,3);sound('boom');if(Math.random()<.1)pickups.push({x:e.x,y:e.y,vy:1.3,r:9,type:Math.random()<.6?'shield':'coin'});updateUI()}
function spawnBoss(){boss={x:W/2,y:110,r:58,hp:100,max:100,t:0,fire:1};ui.boss.classList.remove('hidden');ui.objective.textContent='УНИЧТОЖИТЬ КОЛОССА';toast('ВНИМАНИЕ: ОБНАРУЖЕН КОЛОСС');sound('boss')}
function bomb(){if(!running||bombs<=0)return;bombs--;for(const e of enemies)burst(e.x,e.y,'#79efff',15,5);score+=enemies.length*90;enemies=[];if(boss){boss.hp-=30;ui.bossBar.style.width=(boss.hp/boss.max*100)+'%'}burst(player.x,player.y,'#8efaff',100,9);shake=22;sound('boss');toast('ПЛАЗМЕННЫЙ ИМПУЛЬС');updateUI()}
function update(dt){
 elapsed+=dt;let factor=slow?.42:1;dt*=factor;
 if(player.inv>0)player.inv-=dt;if(player.fire>0)player.fire-=dt;if(dashCD>0)dashCD-=dt;if(player.dash>0)player.dash-=dt;
 const ax=(keys.ArrowRight||keys.d?1:0)-(keys.ArrowLeft||keys.a?1:0), ay=(keys.ArrowDown||keys.s?1:0)-(keys.ArrowUp||keys.w?1:0);
 if(keys.q&&dashCD<=0){player.dash=.18;dashCD=2.2;player.inv=.32;player.vx=ax*18||18;player.vy=ay*18||-5;burst(player.x,player.y,'#62eaff',22,4);sound('dash');keys.q=false}
 if(player.dash<=0){player.vx+=(ax*0.9-player.vx)*Math.min(1,dt*9);player.vy+=(ay*.9-player.vy)*Math.min(1,dt*9)}
 player.x=clamp(player.x+player.vx*dt*60,22,W-22);player.y=clamp(player.y+player.vy*dt*60,30,H-25);
 if(keys[' '])shoot();if(keys.e&&player.slowEnergy>0){slow=true;player.slowEnergy=Math.max(0,player.slowEnergy-dt*28)}else{slow=false;player.slowEnergy=Math.min(100,player.slowEnergy+dt*13)}
 if(keys.b){bomb();keys.b=false}
 player.shield=Math.min(100,player.shield+dt*3);
 if(comboTimer>0)comboTimer-=dt;else combo=Math.max(1,combo-dt*.3);
 spawnTimer-=dt;if(spawnTimer<=0){spawnEnemy();spawnTimer=Math.max(.22,1.05-wave*.045)}
 if(elapsed>wave*22){wave++;if(wave%3===0&&!boss)spawnBoss();toast('ВОЛНА '+String(wave).padStart(2,'0'));updateUI()}
 for(const s of stars){s.y+=s.z*(slow?1.5:3.3)*dt*60;if(s.y>H){s.y=0;s.x=rand(0,W)}}
 for(let i=bullets.length-1;i>=0;i--){let b=bullets[i];b.y+=b.vy*dt*60;b.life-=dt;if(b.y<0||b.life<=0)bullets.splice(i,1)}
 for(let i=enemies.length-1;i>=0;i--){let e=enemies[i];e.y+=e.vy*dt*60;e.x+=Math.sin(elapsed*1.7+e.phase)*.7+e.vx*dt*60;e.rot+=e.spin;
  if(e.type==='shooter'){e.fire-=dt;if(e.fire<=0&&e.y>20&&e.y<H-100){bullets.push({x:e.x,y:e.y+10,vy:4.2,enemy:true,life:2});e.fire=rand(1.5,2.5)}}
  if(dist(e,player)<e.r+player.r){damagePlayer(18);burst(e.x,e.y,e.color,15,3);enemies.splice(i,1);continue}
  if(e.y>H+50)enemies.splice(i,1);
 }
 for(let i=bullets.length-1;i>=0;i--){const b=bullets[i];if(b.enemy){if(dist(b,player)<player.r+5){damagePlayer(10);bullets.splice(i,1)}continue}
  let hit=false;for(let j=enemies.length-1;j>=0;j--){let e=enemies[j];if(dist(b,e)<e.r){e.hp-=b.damage;burst(b.x,b.y,'#75efff',5,1.5);bullets.splice(i,1);hit=true;if(e.hp<=0){killEnemy(e);enemies.splice(j,1)}break}}
  if(!hit&&boss&&dist(b,boss)<boss.r){boss.hp-=1.1;bullets.splice(i,1);if(boss.hp<=0){score+=5000;coins+=10;burst(boss.x,boss.y,'#ff8bdf',130,8);boss=null;ui.boss.classList.add('hidden');ui.objective.textContent='ПЕРЕЖИТЬ ВОЛНУ';toast('КОЛОСС УНИЧТОЖЕН');sound('boss')}else ui.bossBar.style.width=(boss.hp/100*100)+'%'}
 }
 if(boss){boss.t+=dt;boss.x=W/2+Math.sin(boss.t*.8)*W*.28;boss.y=105+Math.sin(boss.t*1.6)*17;boss.fire-=dt;if(boss.fire<=0){for(let a=-2;a<=2;a++)bullets.push({x:boss.x,y:boss.y+boss.r,vy:3.2+Math.abs(a)*.3,vx:a*.8,enemy:true,life:3});boss.fire=.8}}
 for(let i=pickups.length-1;i>=0;i--){let p=pickups[i];p.y+=p.vy*dt*60;if(dist(p,player)<p.r+player.r+8){if(p.type==='shield')player.shield=100;else coins+=3;score+=250;burst(p.x,p.y,'#7effd4',15,3);sound('pickup');pickups.splice(i,1);updateUI()}else if(p.y>H+20)pickups.splice(i,1)}
 for(let i=particles.length-1;i>=0;i--){let p=particles[i];p.x+=p.vx*dt*60;p.y+=p.vy*dt*60;p.vx*=.985;p.vy*=.985;p.life-=dt;if(p.life<=0)particles.splice(i,1)}
 if(shake>0)shake=Math.max(0,shake-dt*35);
 updateUI();ui.time.textContent=String(Math.floor(elapsed/60)).padStart(2,'0')+':'+String(Math.floor(elapsed%60)).padStart(2,'0');
}
function drawShip(x,y){
 ctx.save();ctx.translate(x,y);ctx.shadowBlur=22;ctx.shadowColor='#58eaff';ctx.fillStyle='#b8f8ff';ctx.strokeStyle='#5deaff';ctx.lineWidth=2;
 ctx.beginPath();ctx.moveTo(0,-22);ctx.lineTo(15,13);ctx.lineTo(5,9);ctx.lineTo(0,15);ctx.lineTo(-5,9);ctx.lineTo(-15,13);ctx.closePath();ctx.fill();ctx.stroke();
 ctx.fillStyle='#3989ff';ctx.beginPath();ctx.moveTo(-5,8);ctx.lineTo(0,rand(18,28));ctx.lineTo(5,8);ctx.fill();
 ctx.shadowBlur=12;ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(0,-4,3,7,0,0,Math.PI*2);ctx.fill();
 ctx.restore();
}
function draw(){
 ctx.save();if(shake>0)ctx.translate(rand(-shake,shake),rand(-shake,shake));
 const bg=ctx.createRadialGradient(W*.5,H*.45,10,W*.5,H*.45,H*.8);bg.addColorStop(0,'#111a38');bg.addColorStop(.55,'#090f25');bg.addColorStop(1,'#040713');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
 // distant nebulae
 for(let i=0;i<5;i++){let x=W*(.12+i*.19)+Math.sin(elapsed*.08+i)*25,y=H*(.22+(i%3)*.25);let g=ctx.createRadialGradient(x,y,0,x,y,150);g.addColorStop(0,i%2?'#7739a51b':'#1f9dc01c');g.addColorStop(1,'transparent');ctx.fillStyle=g;ctx.fillRect(x-150,y-150,300,300)}
 for(const s of stars){let a=.35+.55*(.5+.5*Math.sin(elapsed*2+s.tw));ctx.globalAlpha=a;ctx.fillStyle=s.z>.8?'#d9faff':'#7795d8';ctx.shadowBlur=s.z>0.8?8:0;ctx.shadowColor='#74eaff';ctx.fillRect(s.x,s.y,s.r,s.r*(1+s.z*2))}ctx.globalAlpha=1;ctx.shadowBlur=0;
 // faint grid
 ctx.strokeStyle='#6b9bce0c';ctx.lineWidth=1;for(let x=0;x<W;x+=50){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke()}for(let y=0;y<H;y+=50){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()}
 for(const p of pickups){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(elapsed*2);ctx.shadowBlur=18;ctx.shadowColor='#64ffe0';ctx.strokeStyle='#8effdf';ctx.lineWidth=2;ctx.strokeRect(-7,-7,14,14);ctx.fillStyle='#c8fff3';ctx.fillRect(-3,-3,6,6);ctx.restore()}
 for(const e of enemies){ctx.save();ctx.translate(e.x,e.y);ctx.rotate(e.rot);ctx.shadowBlur=18;ctx.shadowColor=e.color;ctx.strokeStyle=e.color;ctx.fillStyle=e.type==='rock'?'#1a2c4a':'#241d3c';ctx.lineWidth=2;ctx.beginPath();for(let k=0;k<9;k++){let a=k*Math.PI*2/9,r=e.r*(k%2?rand(.75,.95):rand(.9,1.08));let xx=Math.cos(a)*r,yy=Math.sin(a)*r;k?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy)}ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle=e.color;ctx.globalAlpha=.5;ctx.beginPath();ctx.arc(-e.r*.2,-e.r*.1,e.r*.22,0,Math.PI*2);ctx.fill();ctx.restore()}
 if(boss){ctx.save();ctx.translate(boss.x,boss.y);ctx.rotate(Math.sin(elapsed)*.08);ctx.shadowBlur=35;ctx.shadowColor='#ff5cb6';ctx.strokeStyle='#ff83d0';ctx.fillStyle='#28152f';ctx.lineWidth=3;for(let k=0;k<12;k++){ctx.rotate(Math.PI/6);ctx.beginPath();ctx.moveTo(0,-boss.r*.45);ctx.lineTo(12,-boss.r*1.2);ctx.lineTo(0,-boss.r*.85);ctx.stroke()}ctx.beginPath();ctx.arc(0,0,boss.r,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle='#ff9fdb';ctx.beginPath();ctx.arc(0,0,18+Math.sin(elapsed*5)*3,0,Math.PI*2);ctx.fill();ctx.restore()}
 for(const b of bullets){ctx.save();ctx.shadowBlur=14;ctx.shadowColor=b.enemy?'#ff6398':'#62eaff';ctx.fillStyle=b.enemy?'#ff78a9':'#b8faff';ctx.fillRect(b.x-2,b.y-8,4,15);ctx.restore()}
 for(const p of particles){ctx.globalAlpha=clamp(p.life/.8,0,1);ctx.fillStyle=p.color;ctx.shadowBlur=10;ctx.shadowColor=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.size,0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1;ctx.shadowBlur=0;
 if(player){if(player.inv<=0||Math.floor(elapsed*18)%2===0)drawShip(player.x,player.y);if(player.shield>0){ctx.strokeStyle=`rgba(87,220,255,${.16+player.shield/500})`;ctx.lineWidth=2;ctx.shadowBlur=14;ctx.shadowColor='#4bdfff';ctx.beginPath();ctx.arc(player.x,player.y,25+Math.sin(elapsed*5)*2,0,Math.PI*2);ctx.stroke();ctx.shadowBlur=0}}
 if(slow&&player){ctx.fillStyle='#6a7dff0b';ctx.fillRect(0,0,W,H);ctx.strokeStyle='#9e8aff55';ctx.lineWidth=2;ctx.strokeRect(8,8,W-16,H-16)}
 ctx.restore();
}
function loop(now){if(!running||paused)return;let dt=Math.min(.033,(now-last)/1000||.016);last=now;update(dt);draw();frameCount++;fpsTimer+=dt;if(fpsTimer>.5){ui.fps.textContent=Math.round(frameCount/fpsTimer);frameCount=0;fpsTimer=0}requestAnimationFrame(loop)}
function keydown(e){const k=e.key.toLowerCase();if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();keys[k===' '? ' ':k]=true;if(k==='escape')pause();if(k==='m'){muted=!muted;ui.sound.innerHTML=muted?'♪ <span>ВЫКЛ</span>':'♫ <span>ЗВУК</span>'} }
function keyup(e){const k=e.key.toLowerCase();keys[k===' '? ' ':k]=false}
window.addEventListener('keydown',keydown,{passive:false});window.addEventListener('keyup',keyup);window.addEventListener('blur',()=>{keys={};if(running&&!paused)pause()});
ui.start.addEventListener('click',()=>{if(running&&paused){paused=false;ui.overlay.classList.add('hidden');last=performance.now();requestAnimationFrame(loop)}else start()});
ui.sound.addEventListener('click',()=>{muted=!muted;ui.sound.innerHTML=muted?'♪ <span>ВЫКЛ</span>':'♫ <span>ЗВУК</span>';if(!muted)sound('ui')});
canvas.addEventListener('pointerdown',()=>{if(running&&!paused)keys[' ']=true});window.addEventListener('pointerup',()=>keys[' ']=false);
reset();draw();
})();
