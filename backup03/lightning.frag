#version 300 es
precision highp float;

uniform sampler2D prevTex;   // kept for compatibility (not used)
uniform vec2 resolution;
uniform float time;

out vec4 outColor;

// --------------------------------------------------
// Constants
// --------------------------------------------------
#define MAX_BRANCHES 5
#define STEPS 80
#define PI 3.14159265359

// --------------------------------------------------
// Hash / noise
// --------------------------------------------------
float hash(float n) {
    return fract(sin(n) * 43758.5453123);
}

float hash2(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

// --------------------------------------------------
// Bolt curve definition
// --------------------------------------------------
vec2 boltPoint(float t, int branch, float seed) {

    // Starting point near top
    float x0 = 0.5 + (hash(seed) - 0.5) * 0.15;
    float y0 = 1.0;

    // Downward progress
    float y = y0 - t;

    // Branch spread
    float branchAngle = (float(branch) - 2.0) * 0.25;

    // Horizontal deviation with noise
    float wiggle =
        sin(t * 18.0 + seed * 10.0 + float(branch) * 7.0) * 0.02 +
        sin(t * 40.0 + seed * 4.0) * 0.01;

    float x = x0 + branchAngle * t + wiggle;

    return vec2(x, y);
}

// --------------------------------------------------
// Distance to lightning polyline
// --------------------------------------------------
float lightning(vec2 uv, float seed) {

    float intensity = 0.0;

    int branches = 1 + int(floor(hash(seed * 2.1) * float(MAX_BRANCHES)));

    for (int b = 0; b < MAX_BRANCHES; b++) {
        if (b >= branches) break;

        for (int i = 0; i < STEPS; i++) {
            float t = float(i) / float(STEPS);

            vec2 p = boltPoint(t, b, seed);

            float d = distance(uv, p);

            // Thickness tapers downward
            float thickness = mix(0.01, 0.002, t);

            intensity += smoothstep(thickness, 0.0, d);
        }
    }

    return intensity;
}



// --------------------------------------------------
// Main
// --------------------------------------------------
void main() {

    vec2 uv = gl_FragCoord.xy / resolution;

    // One seed per strike (stable during strike)
    float seed = floor(time * 0.5);

    float l = lightning(uv, seed);

    // Subtle flicker
    l *= 0.85 + 0.15 * sin(time * 60.0);

    outColor = vec4(l, 0.0, 0.0, 1.0);
}
