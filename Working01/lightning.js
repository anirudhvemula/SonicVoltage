export class LightningSystem {
  constructor(gl) {
    this.gl = gl;

    this.maxSegments = 4000;
    this.segments = [];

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

  const count = 8;               // number of initial strands
  const spread = 0.04;           // horizontal spread

  for (let i = 0; i < count; i++) {
    this.activeLeaders.push({
      x: 0.5 + (Math.random() - 0.5) * spread,
      y: 1.05,
      dir: { x: 0, y: -1 },
      energy: 1.0
    });
  }
    }


  update(dt) {
    const newLeaders = [];

    for (let leader of this.activeLeaders) {
      if (leader.energy < 0.05 || leader.y < -0.1) continue;

      const step = 0.02;                                                //MORE BRANCHING & PERSISTENCE

      // Directional jitter
      const jitter = 0.65;
      let dx = leader.dir.x + (Math.random() - 0.5) * jitter;
      let dy = leader.dir.y + (Math.random() - 0.5) * jitter;

      // Bias downward
      dy -= 0.3;

      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;

      const nx = leader.x + dx * step;
      const ny = leader.y + dy * step;

      this.segments.push({
        x1: leader.x,
        y1: leader.y,
        x2: nx,
        y2: ny,
        energy: leader.energy,
        life: 1.0
      });

      // Branching
      if (Math.random() < 0.14 * leader.energy) {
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
      leader.energy *= 0.992;

      newLeaders.push(leader);
    }

    this.activeLeaders = newLeaders.slice(0, 90);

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

    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.program);

    gl.uniform2f(this.uResolution, this.width, this.height);
    gl.uniform1f(this.uTime, performance.now() * 0.001);

    const data = [];
    for (let s of this.segments) {
      data.push(
        s.x1, s.y1, s.energy, s.life,
        s.x2, s.y2, s.energy, s.life
      );
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW);

    const stride = 4 * 4;

    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, stride, 0);

    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, stride, 8);

    gl.drawArrays(gl.LINES, 0, data.length / 4);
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
