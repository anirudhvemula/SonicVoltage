export default `#version 300 es
precision highp float;

layout(location = 0) in vec2 aPos;
layout(location = 1) in vec2 aData; // x = energy, y = life

uniform vec2 uResolution;

out float vEnergy;
out float vLife;

void main() {
  vec2 clip = aPos * 2.0 - 1.0;
  gl_Position = vec4(clip * vec2(1.0, -1.0), 0.0, 1.0);

  vEnergy = aData.x;
  vLife   = aData.y;
}
`;