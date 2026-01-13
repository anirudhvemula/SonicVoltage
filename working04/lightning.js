export class LightningSystem {
  constructor(gl) {
    this.gl = gl;

    this.maxSegments = 4000;
    this.segments = [];
    this.returnStroke = false;
    this.returnTimer = 0;
    this.flashIntensity = 0;


    this.spawnStrike();

    this.program = this.createProgram();
    this.buffer = gl.createBuffer();

    this.uResolution = gl.getUniformLocation(this.program, "uResolution");
    this.uTime = gl.getUniformLocation(this.program, "uTime");
  }

  setViewport(w, h) {
    this.width = w;
    this.height = h;
  }

  spawnStrike() {
  this.segments.length = 0;

  this.activeLeaders = [];

const strikeCount = Math.floor(5 + Math.random() * 7);     // 3–8 origins

const leadersPerStrike = 5;   // <<<< filaments per origin
const localSpread = 0.03;

for (let s = 0; s < strikeCount; s++) {

  const baseX = (s + 0.5) / strikeCount;
  const leadersPerStrike = Math.floor(7 + Math.random() * 14); // 2–6 filaments

  for (let i = 0; i < leadersPerStrike; i++) {

    this.activeLeaders.push({
        x: baseX + (Math.random() - 0.5) * localSpread,
        y: 1.05,
        dir: { x: 0, y: -1 },
        energy: 1.0,
        branchBias: 0.6 + Math.random() * 1.2   // per-strike personality
    });

    }

    }
}


  update(dt) {
    const newLeaders = [];

    // Return stroke phase
    if (this.returnStroke) {
    this.returnTimer -= dt;
    this.flashIntensity = Math.max(0, this.flashIntensity - dt * 6.0);

    if (this.returnTimer <= 0) {
        this.returnStroke = false;
        this.segments.length = 0;
        this.spawnStrike();
    }
    return;
    }


    for (let leader of this.activeLeaders) {
      // Progress ratio: 0 at ground, 1 at top
      const progress = 1.0 - Math.max(0.0, leader.y);

      const skipProb = 0.55 * leader.energy * (1.0 - progress);
      if (Math.random() < skipProb) continue;


      if (leader.energy < 0.015 || leader.y < -0.45) continue;


      const step = 0.018 + (1.0 - leader.energy) * 0.055;     //MORE BRANCHING & PERSISTENCE

      // Directional jitter
      const jitter = 0.65;
      let dx = leader.dir.x + (Math.random() - 0.5) * jitter + (leader.x - 0.5) * 0.15;

      let dy = leader.dir.y + (Math.random() - 0.5) * jitter;

      // Bias downward
      dy -= 0.3;

      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;

      const nx = leader.x + dx * step;
      const ny = leader.y + dy * step;

      // Trigger return stroke when any leader reaches top
        if (!this.returnStroke && ny < 0.02) {
        this.returnStroke = true;
        this.returnTimer = 0.12;     // duration of return stroke
        this.flashIntensity = 1.0;   // full flash
        }


      this.segments.push({
        x1: leader.x,
        y1: leader.y,
        x2: nx,
        y2: ny,
        energy: leader.energy,
        life: 1.0
      });

      // Branching
      if (Math.random() < 0.14 * leader.energy * leader.branchBias) {
        newLeaders.push({
          x: nx,
          y: ny,
          dir: {
            x: dx + (Math.random() - 0.5),
            y: dy + (Math.random() - 0.5)
          },
          energy: leader.energy * 0.5
        });
      }

      leader.x = nx;
      leader.y = ny;
      leader.dir = { x: dx, y: dy };
      
      if (progress < 0.4) {
        leader.energy *= 0.996;
        } else if (progress < 0.7) {
        leader.energy *= 0.9985;
        } else {
        leader.energy *= 0.9998; // almost immortal near top
      }



      newLeaders.push(leader);
    }

    this.activeLeaders = newLeaders.slice(0, 140);

    // Decay old segments
    for (let s of this.segments) {
      s.life -= dt * 1.5;
    }

    this.segments = this.segments.filter(s => s.life > 0);

    if (this.segments.length === 0) {
      this.spawnStrike();
    }
  }

  render() {
    const gl = this.gl;

    // --- FIX 5: Stable lightning blending ---
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);


    if (this.flashIntensity > 0) {
  gl.clearColor(
    this.flashIntensity,
    this.flashIntensity,
    this.flashIntensity,
    1
  );
} else {
  gl.clearColor(0, 0, 0, 1);
}

gl.clear(gl.COLOR_BUFFER_BIT);

    gl.useProgram(this.program);

    gl.uniform2f(this.uResolution, this.width, this.height);
    gl.uniform1f(this.uTime, performance.now() * 0.001);

    const data = [];
for (let s of this.segments) {
  const life = this.returnStroke ? 1.0 : s.life;

  // --- segment direction ---
  const dx = s.x2 - s.x1;
  const dy = s.y2 - s.y1;
  const len = Math.hypot(dx, dy) || 1.0;

  // --- perpendicular normal ---
  const nx = -dy / len;
  const ny =  dx / len;

  // taper factor: thick at origin, thin at tip
const t = Math.max(0.0, Math.min(1.0, s.life));

// base width controlled by energy
const baseWidth = 0.002 + s.energy * 0.008;

// taper: thicker near start, thinner near tip
const width = baseWidth * (0.3 + 0.7 * t);

  const ox = nx * width;
  const oy = ny * width;

  // --- quad (two triangles) ---

  // triangle 1
  data.push(
    s.x1 + ox, s.y1 + oy,  +1.0, life,
    s.x2 + ox, s.y2 + oy,  +1.0, life,
    s.x1 - ox, s.y1 - oy, -1.0, life
  );

  // triangle 2
  data.push(
    s.x1 - ox, s.y1 - oy, -1.0, life,
    s.x2 + ox, s.y2 + oy,  +1.0, life,
    s.x2 - ox, s.y2 - oy, -1.0, life
  );
}


    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW);

    const stride = 4 * 4; // 4 floats per vertex

    // aPos (location = 0)
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, stride, 0);

    // aData (location = 1) -> energy, life
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, stride, 8);



    gl.drawArrays(gl.TRIANGLES, 0, data.length / 4);
  }

  createProgram() {
    const gl = this.gl;
    const vs = this.compile(gl.VERTEX_SHADER, lightningVS);
    const fs = this.compile(gl.FRAGMENT_SHADER, lightningFS);

    const p = gl.createProgram();
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.linkProgram(p);

    gl.useProgram(p);
    return p;
  }

  compile(type, src) {
    const gl = this.gl;
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  }
}

import lightningVS from "./shaders/lightning.vert.js";
import lightningFS from "./shaders/lightning.frag.js";
