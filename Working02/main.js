import { initGL, resizeGL } from "./gl.js";
import { LightningSystem } from "./lightning.js";

const canvas = document.getElementById("gl");
const gl = initGL(canvas);

let system = new LightningSystem(gl);

function resize() {
  resizeGL(gl, canvas);
  system.setViewport(canvas.width, canvas.height);
}
window.addEventListener("resize", resize);
resize();

let lastTime = 0;

function loop(t) {
  const dt = Math.min((t - lastTime) * 0.001, 0.033);
  lastTime = t;

  system.update(dt);
  system.render();

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
