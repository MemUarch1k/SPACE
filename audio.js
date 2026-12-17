export class AudioEngine{
  constructor(){this.ctx=null;this.enabled=true;}
  unlock(){if(!this.ctx){const AC=window.AudioContext||window.webkitAudioContext;if(AC)this.ctx=new AC();}if(this.ctx?.state==='suspended')this.ctx.resume();}
  play(kind){if(!this.enabled||!this.ctx)return;const now=this.ctx.currentTime;const osc=this.ctx.createOscillator(),gain=this.ctx.createGain();osc.connect(gain);gain.connect(this.ctx.destination);
    const presets={shot:[520,180,.055,'square'],hit:[120,45,.18,'sawtooth'],dash:[260,720,.12,'triangle'],bomb:[90,30,.35,'sawtooth']};const p=presets[kind]||presets.shot;
    osc.type=p[3];osc.frequency.setValueAtTime(p[0],now);osc.frequency.exponentialRampToValueAtTime(Math.max(1,p[1]),now+p[2]);gain.gain.setValueAtTime(.055,now);gain.gain.exponentialRampToValueAtTime(.001,now+p[2]);osc.start(now);osc.stop(now+p[2]);
  }
}
