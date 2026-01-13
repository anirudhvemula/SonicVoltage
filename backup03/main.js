const canvas = document.getElementById("gl");
const gl = canvas.getContext("webgl2");

// --- REQUIRED VAO (WebGL2) ---
const vao = gl.createVertexArray();
gl.bindVertexArray(vao);


if (!gl) {
  alert("WebGL2 not supported");
}

if (!gl.getExtension("EXT_color_buffer_float")) {
  alert("EXT_color_buffer_float not supported");
}

// ---------- Resize ----------
function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  gl.viewport(0, 0, canvas.width, canvas.height);
}
window.addEventListener("resize", resize);
resize();

// ---------- Utils ----------
async function loadText(url) {
  const res = await fetch(url);
  return await res.text();
}

function compile(type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    console.error(gl.getShaderInfoLog(s));
    throw new Error("Shader compile failed");
  }
  return s;
}

function makeProgram(vsSrc, fsSrc) {
  const p = gl.createProgram();
  gl.attachShader(p, compile(gl.VERTEX_SHADER, vsSrc));
  gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fsSrc));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    console.error(gl.getProgramInfoLog(p));
    throw new Error("Program link failed");
  }
  return p;
}

function makeFloatTexture(w, h) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.R32F,
    w, h,
    0,
    gl.RED,
    gl.FLOAT,
    null
  );
  return t;
}

function makeFBO(tex) {
  const fbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(
    gl.FRAMEBUFFER,
    gl.COLOR_ATTACHMENT0,
    gl.TEXTURE_2D,
    tex,
    0
  );
  return fbo;
}

function clearFBO(fbo) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
}


// ---------- Main ----------
(async function () {
  const [vsSrc, lightningSrc, displaySrc] = await Promise.all([
    loadText("quad.vert"),
    loadText("lightning.frag"),
    loadText("display.frag")
  ]);

  const lightningProgram = makeProgram(vsSrc, lightningSrc);
  const displayProgram = makeProgram(vsSrc, displaySrc);

  const w = canvas.width;
  const h = canvas.height;

  let texA = makeFloatTexture(w, h);
  let texB = makeFloatTexture(w, h);
  let fboA = makeFBO(texA);
  let fboB = makeFBO(texB);

  clearFBO(fboA);
  clearFBO(fboB);

  let strikeTime = 0;
  let isStriking = false;



  

  // ---------- Seed ----------
  function seed() {
  // Clear lightning buffer
  clearFBO(fboA);

  // Write a single seed pixel near the top
  const data = new Float32Array(w * h);
  const x = Math.floor(w * (0.4 + Math.random() * 0.2));
  const y = h - 2;
  data[y * w + x] = 1.0;

  gl.bindTexture(gl.TEXTURE_2D, texA);
  gl.texSubImage2D(
    gl.TEXTURE_2D,
    0,
    0, 0,
    w, h,
    gl.RED,
    gl.FLOAT,
    data
  );

  strikeTime = 0;
  isStriking = true;
}


  // ---------- Render Loop ----------
  let last = performance.now();

  function frame(t) {
    const time = t * 0.001;

    // Auto-start a new strike if none is active
    if (!isStriking) {
      seed();
    }


    const STEPS_PER_FRAME = 12; // increase for longer bolts

    for (let i = 0; i < STEPS_PER_FRAME; i++) {
      gl.useProgram(lightningProgram);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fboB);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texA);
      gl.uniform1i(gl.getUniformLocation(lightningProgram, "prevTex"), 0);
      gl.uniform2f(
        gl.getUniformLocation(lightningProgram, "resolution"),
        w, h
      );
      gl.uniform1f(
        gl.getUniformLocation(lightningProgram, "time"),
        time + i * 0.01
      );

      gl.bindVertexArray(vao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      // ping-pong INSIDE the loop
      [texA, texB] = [texB, texA];
      [fboA, fboB] = [fboB, fboA];
    }


    // Advance strike lifetime
    strikeTime++;

    if (strikeTime > 160) {
      isStriking = false;
    }


    // --- Display pass ---
    gl.useProgram(displayProgram);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texB);
    gl.uniform1i(gl.getUniformLocation(displayProgram, "tex"), 0);
    gl.uniform2f(
      gl.getUniformLocation(displayProgram, "resolution"),
      w, h
    );

    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // --- Swap ---
    [texA, texB] = [texB, texA];
    [fboA, fboB] = [fboB, fboA];

    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);

  // strike again on click
  window.addEventListener("click", seed);
})();
