const TYPES=[
  {name:'standard',color:'#ff6a78',hp:2,speed:90,r:16},
  {name:'hunter',color:'#b37bff',hp:3,speed:65,r:18},
  {name:'shooter',color:'#ffad62',hp:4,speed:48,r:20},
  {name:'zigzag',color:'#ffe36c',hp:2,speed:150,r:14},
  {name:'tank',color:'#d7e5f4',hp:9,speed:35,r:25}
];
export class Asteroid{
  constructor(w,h,wave){const t=TYPES[Math.min(TYPES.length-1,Math.floor(Math.random()*Math.min(2+wave,5)))];this.type=t.name;this.color=t.color;this.hp=t.hp;this.maxHp=t.hp;this.speed=t.speed+Math.random()*35;this.r=t.r;this.x=30+Math.random()*(w-60);this.y=-35;this.phase=Math.random()*7;this.fire=Math.random()*2;this.angle=0;}
  update(dt,player,enemyBullets){this.y+=this.speed*dt;this.phase+=dt;if(this.type==='hunter'){this.x+=Math.sign(player.x-this.x)*this.speed*.28*dt;}if(this.type==='zigzag')this.x+=Math.sin(this.phase*4)*this.speed*.7*dt;if(this.type==='shooter'){this.fire-=dt;if(this.fire<=0){const a=Math.atan2(player.y-this.y,player.x-this.x);for(let i=-1;i<=1;i++)enemyBullets.push({x:this.x,y:this.y,vx:Math.cos(a+i*.22)*130,vy:Math.sin(a+i*.22)*130,r:4});this.fire=2.8;}}}
  draw(c){c.save();c.translate(this.x,this.y);c.rotate(this.phase*.25);c.shadowBlur=16;c.shadowColor=this.color;c.fillStyle=this.color+'55';c.strokeStyle=this.color;c.lineWidth=2;c.beginPath();for(let i=0;i<9;i++){const a=i/9*Math.PI*2,r=this.r*(.78+Math.sin(i*12.3)*.2);if(i===0)c.moveTo(Math.cos(a)*r,Math.sin(a)*r);else c.lineTo(Math.cos(a)*r,Math.sin(a)*r);}c.closePath();c.fill();c.stroke();c.restore();if(this.maxHp>4){c.fillStyle='#263044';c.fillRect(this.x-this.r,this.y-this.r-9,this.r*2,3);c.fillStyle='#f5e7ff';c.fillRect(this.x-this.r,this.y-this.r-9,this.r*2*this.hp/this.maxHp,3);}}
}
