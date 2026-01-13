export default `#version 300 es
precision highp float;

in float vEnergy;   // signed across quad
in float vLife;

out vec4 outColor;

void main() {
  // distance from center line
  float d = abs(vEnergy);

  // --- ultra-thin hot core ---
  float core = exp(-d * 18.0);      // VERY sharp

  // --- wide soft halo ---
  float halo = exp(-d * 3.0);

  // life shaping
  float life = pow(max(vLife, 0.001), 0.6);

  // return stroke punch
  float punch = 1.0 + 2.5 * step(0.95, vLife);

  // combine
  float intensity = (core * 1.2 + halo * 0.6) * life * punch;

  vec3 hot  = vec3(1.2, 1.2, 1.0);
  vec3 cold = vec3(0.4, 0.7, 1.0);

  vec3 color = mix(cold, hot, core);

  outColor = vec4(color * intensity, clamp(intensity, 0.0, 1.0));
}

`;
