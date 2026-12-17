export class Player {
  constructor(x,y){this.x=x;this.y=y;this.vx=0;this.vy=0;this.speed=280;this.invuln=0;this.dash=0;this.slowCharges=2;}
  update(dt,keys,w,h){
    let dx=0,dy=0;if(keys.has('KeyA')||keys.has('ArrowLeft'))dx--;if(keys.has('KeyD')||keys.has('ArrowRight'))dx++;if(keys.has('KeyW')||keys.has('ArrowUp'))dy--;if(keys.has('KeyS')||keys.has('ArrowDown'))dy++;
    const len=Math.hypot(dx,dy)||1;this.vx=dx/len*this.speed;this.vy=dy/len*this.speed;
    this.x=Math.max(18,Math.min(w-18,this.x+this.vx*dt));this.y=Math.max(18,Math.min(h-18,this.y+this.vy*dt));
    this.invuln=Math.max(0,this.invuln-dt);this.dash=Math.max(0,this.dash-dt);
  }
  draw(c){
    c.save();c.translate(this.x,this.y);c.shadowBlur=22;c.shadowColor='#58eaff';c.fillStyle='#b8faff';c.strokeStyle='#54dff4';c.lineWidth=2;
    c.beginPath();c.moveTo(0,-20);c.lineTo(15,15);c.lineTo(0,9);c.lineTo(-15,15);c.closePath();c.fill();c.stroke();
    c.shadowColor='#8a78ff';c.fillStyle='#8c78ff';c.beginPath();c.moveTo(-5,14);c.lineTo(0,25+Math.random()*5);c.lineTo(5,14);c.fill();
    if(this.invuln>0){c.strokeStyle='#8df8ff';c.globalAlpha=.5+Math.sin(performance.now()*.03)*.3;c.beginPath();c.arc(0,0,23,0,Math.PI*2);c.stroke();}
    c.restore();
  }
}
