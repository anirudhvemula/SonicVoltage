export default `#version 300 es
layout(location = 0) in vec2 aPos;
layout(location = 1) in vec2 aData;

uniform vec2 uResolution;

out float vEnergy;
out float vLife;

void main() {
  vec2 pos = aPos * vec2(uResolution.x, uResolution.y);
  vec2 clip = pos / uResolution * 2.0 - 1.0;

  gl_Position = vec4(clip * vec2(1, -1), 0, 1);

  vEnergy = aData.x;
  vLife = aData.y;
}
`;
