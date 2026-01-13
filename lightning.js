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

const leadersPerStrike = 3;   // <<<< filaments per origin
const localSpread = 0.03;

for (let s = 0; s < strikeCount; s++) {

  const baseX = (s + 0.5) / strikeCount;
  const leadersPerStrike = Math.floor(3 + Math.random() * 5); // 2–6 filaments

  for (let i = 0; i < leadersPerStrike; i++) {

    // choose spawn edge: 0=top, 1=left, 2=right
    const edge = Math.floor(Math.random() * 3);

    let x, y, dir;

    if (edge === 0) {            // TOP
      x = baseX + (Math.random() - 0.5) * localSpread;
      y = 1.05;
      dir = { x: 0, y: -1 };

    } else if (edge === 1) {     // LEFT
      x = -0.05;
      y = Math.random();
      dir = { x: 1, y: 0 };

    } else {                     // RIGHT
      x = 1.05;
      y = Math.random();
      dir = { x: -1, y: 0 };
    }

    this.activeLeaders.push({
      x,
      y,
      dir,
      energy: 1.0,
      branchBias: 0.6 + Math.random() * 1.2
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
      // Progress ratio: 0 at top (cloud), 1 at ground
      const progress = Math.min(1.0, Math.max(0.0, leader.y));


      const skipProb = 0.55 * leader.energy * (1.0 - progress);
      if (Math.random() < skipProb) continue;


      // kill leader once it reaches ground
      if (leader.energy < 0.015 || leader.y <= 0.0) continue;


      const step = 0.018 + (1.0 - leader.energy) * 0.055;     //MORE BRANCHING & PERSISTENCE

      const jitter = 0.15 + 0.35 * leader.energy;


      // random exploration
      let dx = leader.dir.x + (Math.random() - 0.5) * jitter;
      let dy = leader.dir.y + (Math.random() - 0.5) * jitter;

      const distFromCenter = Math.hypot(leader.x - 0.5, leader.y - 0.5);

      if (distFromCenter > 0.4) {
        dx += (0.5 - leader.x) * 0.18;
        dy += (0.5 - leader.y) * 0.10;
      }


      // enforce vertical dominance when motion is too horizontal
      const horiz = Math.abs(dx);
      const vertPull = 0.25 + 0.45 * horiz; // stronger if moving sideways
      dy -= vertPull;


      const sideways = Math.abs(leader.dir.x);
      const inertia = 0.88 - 0.35 * sideways;

      dx = inertia * leader.dir.x + (1.0 - inertia) * dx;
      dy = inertia * leader.dir.y + (1.0 - inertia) * dy;




      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;

      // prevent near-horizontal runaway
    if (Math.abs(dy) < 0.15) {
      dy = dy < 0 ? -0.15 : 0.15;
      dx = Math.sign(dx) * Math.sqrt(1.0 - dy * dy);
    }


      const nx = leader.x + dx * step;
      const ny = leader.y + dy * step;

        // Trigger return stroke when any leader reaches ground
        if (!this.returnStroke && ny <= 0.02) {
        this.returnStroke = true;
        this.returnTimer = 0.12;
        this.flashIntensity = 1.0;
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
      const branchAngle = (Math.random() - 0.5) * 0.8; // radians
      const cosA = Math.cos(branchAngle);
      const sinA = Math.sin(branchAngle);
      if (Math.random() < 0.1 * leader.energy * leader.branchBias) {
        newLeaders.push({
          x: nx,
          y: ny,
          dir: {
            x: dx * cosA - dy * sinA,
            y: dx * sinA + dy * cosA
          },
          energy: leader.energy * 0.5
        });
      }

      leader.x = nx;
      leader.y = ny;
      leader.dir = { x: dx, y: dy };
      
      if (progress < 0.3) {
        leader.energy *= 0.9998; // strong near cloud
        } else if (progress < 0.7) {
        leader.energy *= 0.9985;
        } else {
        leader.energy *= 0.996;  // fades near ground
      }




      newLeaders.push(leader);
    }

    this.activeLeaders = newLeaders.slice(0, 60);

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

  // use segment vertical position for taper
const yMid = 0.5 * (s.y1 + s.y2);

// 1 at top, 0 at bottom
const t = Math.min(1.0, Math.max(0.0, yMid));

// base width controlled by energy
const baseWidth = 0.002 + s.energy * 0.008;
const width = baseWidth * (0.25 + 0.75 * (1.0 - t));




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
