import { Player } from './player.js';
import { Asteroid } from './asteroids.js';
import { AudioEngine } from './audio.js';

export class Game {
  constructor(canvas, hooks = {}) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d');
    this.w = canvas.width; this.h = canvas.height; this.hooks = hooks;
    this.keys = new Set(); this.player = new Player(this.w/2, this.h/2);
    this.asteroids = []; this.bullets = []; this.enemyBullets = []; this.particles = [];
    this.stars = Array.from({length:110},()=>({x:Math.random()*this.w,y:Math.random()*this.h,z:.3+Math.random()*1.7,r:Math.random()*1.5}));
    this.score=0; this.coins=0; this.best=Number(localStorage.getItem('nebulaBest')||0); this.combo=1;
    this.hp=100; this.shield=false; this.wave=1; this.elapsed=0; this.spawn=0; this.fire=0; this.running=false; this.over=false;
    this.boss=null; this.bossSpawned=false; this.slowTimer=0; this.bombCount=1; this.dashCooldown=0;
    this.audio=new AudioEngine(); this.soundEnabled=true; this.last=0; this.bind();
  }
  bind(){
    window.addEventListener('keydown',e=>{this.keys.add(e.code); if(e.code==='KeyB')this.bomb(); if(e.code==='KeyQ')this.dash(); if(e.code==='KeyE')this.slow();});
    window.addEventListener('keyup',e=>this.keys.delete(e.code));
    this.canvas.addEventListener('pointermove',e=>{const r=this.canvas.getBoundingClientRect();this.pointer={x:(e.clientX-r.left)*this.w/r.width,y:(e.clientY-r.top)*this.h/r.height};});
  }
  start(){
    this.player=new Player(this.w/2,this.h/2); this.asteroids=[];this.bullets=[];this.enemyBullets=[];this.particles=[];
    this.score=0;this.coins=0;this.combo=1;this.hp=100;this.shield=false;this.wave=1;this.elapsed=0;this.spawn=0;this.boss=null;this.bossSpawned=false;this.slowTimer=0;this.bombCount=1;this.running=true;this.over=false;this.last=performance.now();
    this.audio.unlock(); this.hooks.onMessage?.('ЗАБЕГ НАЧАЛСЯ');
  }
  pause(){this.running=false;}
  toggleSound(){this.soundEnabled=!this.soundEnabled;this.audio.enabled=this.soundEnabled;}
  dash(){if(!this.running||this.player.dash>0)return;this.player.invuln=.45;this.player.dash=.9;this.player.x=Math.max(22,Math.min(this.w-22,this.player.x+(this.player.vx||0)*.25));this.player.y=Math.max(22,Math.min(this.h-22,this.player.y+(this.player.vy||-1)*.25));this.burst(this.player.x,this.player.y,'#6ff6ff',18);this.audio.play('dash');}
  slow(){if(!this.running||this.player.slowCharges<=0||this.slowTimer>0)return;this.player.slowCharges--;this.slowTimer=3;this.hooks.onMessage?.('ВРЕМЯ ЗАМЕДЛЕНО');}
  bomb(){if(!this.running||this.bombCount<=0)return;this.bombCount--;this.asteroids.forEach(a=>{this.score+=Math.round(a.hp*10);this.coins+=1;this.burst(a.x,a.y,a.color,10);});this.asteroids=[];this.enemyBullets=[];if(this.boss)this.boss.hp-=22;this.burst(this.player.x,this.player.y,'#b68cff',65);this.audio.play('bomb');this.hooks.onMessage?.('ИМПУЛЬСНАЯ БОМБА!');}
  loop=(now=0)=>{const dt=Math.min(.033,(now-this.last)/1000||0);this.last=now;if(this.running)this.update(dt);this.draw();requestAnimationFrame(this.loop);};
  update(dt){
    this.elapsed+=dt;this.wave=1+Math.floor(this.elapsed/25);this.slowTimer=Math.max(0,this.slowTimer-dt);
    this.player.update(dt,this.keys,this.w,this.h);
    if(this.keys.has('Space')||this.keys.has('Enter')){this.fire-=dt;if(this.fire<=0){this.bullets.push({x:this.player.x,y:this.player.y-17,vx:0,vy:-560,r:4,damage:1});this.fire=.19;this.audio.play('shot');}}
    this.spawn-=dt;if(this.spawn<=0&&this.asteroids.length<24){this.asteroids.push(new Asteroid(this.w,this.h,this.wave));this.spawn=Math.max(.35,1.35-this.wave*.06);}
    if(this.score>=10000&&!this.bossSpawned){this.boss={x:this.w/2,y:95,hp:100,max:100,t:0,fire:1,phase:1};this.bossSpawned=true;this.hooks.onMessage?.('ВНИМАНИЕ: КОЛОСС');}
    const enemyScale=this.slowTimer>0?.25:1;
    this.asteroids.forEach(a=>a.update(dt*enemyScale,this.player,this.enemyBullets));
    this.asteroids=this.asteroids.filter(a=>a.y<this.h+60&&a.hp>0);
    this.bullets.forEach(b=>{b.x+=b.vx*dt;b.y+=b.vy*dt;});
    this.bullets=this.bullets.filter(b=>b.y>-20);
    this.enemyBullets.forEach(b=>{b.x+=b.vx*dt*enemyScale;b.y+=b.vy*dt*enemyScale;});
    this.enemyBullets=this.enemyBullets.filter(b=>b.y<this.h+30&&b.x>-30&&b.x<this.w+30);
    for(const b of this.bullets){for(const a of this.asteroids){if(a.hp>0&&dist(b,a)<a.r+b.r){a.hp-=b.damage;b.dead=true;this.burst(b.x,b.y,'#6beeff',3);break;}}}
    this.bullets=this.bullets.filter(b=>!b.dead);
    for(const a of this.asteroids){if(dist(a,this.player)<a.r+13&&this.player.invuln<=0){a.hp=0;this.hit();}}
    for(const b of this.enemyBullets){if(dist(b,this.player)<b.r+11&&this.player.invuln<=0){b.dead=true;this.hit();}}
    this.enemyBullets=this.enemyBullets.filter(b=>!b.dead);
    this.asteroids=this.asteroids.filter(a=>{if(a.hp<=0){this.score+=Math.round(100*this.combo);this.coins++;this.combo=Math.min(100,this.combo+1);this.burst(a.x,a.y,a.color,12);if(Math.random()<.08)this.dropOrb(a.x,a.y);return false;}return true;});
    if(this.boss){this.boss.t+=dt;this.boss.fire-=dt;this.boss.x=this.w/2+Math.sin(this.boss.t*.7)*this.w*.27;this.boss.phase=this.boss.hp<30?3:this.boss.hp<60?2:1;
      if(this.boss.fire<=0){const count=4+this.boss.phase*2;for(let i=0;i<count;i++){const ang=Math.PI/2+(i-(count-1)/2)*.19;this.enemyBullets.push({x:this.boss.x,y:this.boss.y,vx:Math.cos(ang)*180,vy:Math.sin(ang)*180,r:5});}this.boss.fire=Math.max(.45,1.5-this.boss.phase*.25);}
      for(const b of this.bullets){if(dist(b,this.boss)<42){this.boss.hp-=b.damage;b.dead=true;}}
      this.bullets=this.bullets.filter(b=>!b.dead);
      if(this.boss.hp<=0){this.score+=2500;this.coins+=50;this.boss=null;this.bossSpawned=false;this.hooks.onMessage?.('БОСС УНИЧТОЖЕН · +50 МОНЕТ');}
    }
    this.particles.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;});this.particles=this.particles.filter(p=>p.life>0);
    this.dashCooldown=Math.max(0,this.dashCooldown-dt);
    if(this.elapsed%1<dt)this.combo=Math.max(1,this.combo-1);
    if(this.hp<=0)this.end();
    this.hooks.onUpdate?.({score:this.score,best:this.best,coins:this.coins,combo:this.combo,hp:this.hp,shield:this.shield,wave:this.wave,bossActive:!!this.boss,bossHp:this.boss?this.boss.hp:0,time:fmt(this.elapsed)});
  }
  hit(){if(this.shield){this.shield=false;this.player.invuln=.8;this.hooks.onMessage?.('ЩИТ ПОГЛОТИЛ УДАР');return;}this.hp-=18;this.player.invuln=1;this.combo=1;this.audio.play('hit');this.burst(this.player.x,this.player.y,'#ff5b83',20);}
  dropOrb(x,y){const kinds=['shield','laser','slow','bomb'];const kind=kinds[Math.floor(Math.random()*kinds.length)];this.particles.push({x,y,vx:0,vy:0,life:5,r:8,color:kind==='shield'?'#65eaff':kind==='laser'?'#ffe36a':kind==='slow'?'#a88bff':'#ff9b64',orb:kind});}
  burst(x,y,color,n){for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,s=30+Math.random()*180;this.particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:.25+Math.random()*.55,max:.8,r:1+Math.random()*3,color});}}
  end(){this.running=false;this.over=true;this.best=Math.max(this.best,this.score);localStorage.setItem('nebulaBest',this.best);this.hooks.onGameOver?.(this.score);}
  draw(){
    const c=this.ctx;c.clearRect(0,0,this.w,this.h);c.fillStyle='#050916';c.fillRect(0,0,this.w,this.h);
    for(const s of this.stars){s.y+=s.z*.25;if(s.y>this.h)s.y=0;c.globalAlpha=.25+s.z*.35;c.fillStyle='#b9eaff';c.fillRect(s.x,s.y,s.r,s.r);}c.globalAlpha=1;
    // faint nebula
    const g=c.createRadialGradient(this.w*.5,this.h*.45,5,this.w*.5,this.h*.45,this.w*.65);g.addColorStop(0,'#25326a22');g.addColorStop(1,'#05091600');c.fillStyle=g;c.fillRect(0,0,this.w,this.h);
    this.asteroids.forEach(a=>a.draw(c));
    this.bullets.forEach(b=>glowCircle(c,b.x,b.y,b.r,'#62edff'));
    this.enemyBullets.forEach(b=>glowCircle(c,b.x,b.y,b.r,'#ff638e'));
    if(this.boss){c.save();c.translate(this.boss.x,this.boss.y);c.rotate(Math.sin(this.boss.t)*.08);c.shadowBlur=30;c.shadowColor='#ff477d';c.fillStyle='#702c64';c.strokeStyle='#ff8da8';c.lineWidth=3;c.beginPath();c.moveTo(0,-42);c.lineTo(48,-4);c.lineTo(30,38);c.lineTo(-30,38);c.lineTo(-48,-4);c.closePath();c.fill();c.stroke();c.restore();}
    this.particles.forEach(p=>{if(p.orb){glowCircle(c,p.x,p.y,p.r,p.color);c.fillStyle='#fff';c.font='10px sans-serif';c.fillText('✦',p.x-3,p.y+3);}else{c.globalAlpha=Math.max(0,p.life/(p.max||.8));glowCircle(c,p.x,p.y,p.r,p.color);c.globalAlpha=1;}});
    this.player.draw(c);
  }
}
function dist(a,b){return Math.hypot(a.x-b.x,a.y-b.y);}
function glowCircle(c,x,y,r,color){c.save();c.shadowBlur=17;c.shadowColor=color;c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();c.restore();}
function fmt(t){return `${String(Math.floor(t/60)).padStart(2,'0')}:${String(Math.floor(t%60)).padStart(2,'0')}`;}
