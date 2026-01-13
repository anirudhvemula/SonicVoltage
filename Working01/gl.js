export function initGL(canvas) {
  const gl = canvas.getContext("webgl2", { antialias: false });
  gl.clearColor(0, 0, 0, 0.12);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
  return gl;
}

export function resizeGL(gl, canvas) {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  gl.viewport(0, 0, canvas.width, canvas.height);
}
