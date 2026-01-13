export default `#version 300 es
precision highp float;

in float vEnergy;
in float vLife;
out vec4 outColor;

void main() {
  float core = smoothstep(0.15, 1.0, vEnergy);
  float glow = pow(vEnergy * vLife, 0.45) * (0.8 + 2.4 * core);

  // Return stroke punch
  glow *= 1.0 + 2.5 * step(0.95, vLife);



    vec3 hot = vec3(1.2, 1.2, 1.0);
    vec3 cold = vec3(0.4, 0.7, 1.0);

    vec3 color = mix(cold, hot, core) * glow;
    outColor = vec4(color, glow);

}
`;
