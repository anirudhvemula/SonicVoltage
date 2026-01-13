export default `#version 300 es
precision highp float;

in float vEnergy;
in float vLife;
out vec4 outColor;

void main() {
  //float glow = vEnergy * vLife;
  float glow = pow(vEnergy * vLife, 0.6);

  vec3 color = vec3(0.6, 0.8, 1.0) * glow;
  //outColor = vec4(color, glow);
  outColor = vec4(color, glow * 1.4);
}
`;
