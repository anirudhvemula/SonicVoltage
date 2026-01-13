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

vec2 spawnPoint(float seed);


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

    vec2 origin = spawnPoint(seed);
    float x0 = origin.x;
    float y0 = origin.y;


    // Downward progress
    float y = y0 - t;

    // Branch spread
    float branchAngle = (hash(seed + float(branch) * 13.0) - 0.5) * 0.9;


    // Horizontal deviation with noise
    float k = floor(t * mix(8.0, 18.0, hash(seed)));
    float base = hash(seed + k * 17.0 + float(branch) * 31.0) - 0.5;
    float wiggle = base * base * sign(base) * 0.08;

    //Microjitter

    wiggle += (hash(seed * 3.7 + t * 91.0) - 0.5) * 0.01;




    float x = x0 + branchAngle * t + wiggle;

    return vec2(x, y);
}


float distToSegment(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a;
    vec2 ba = b - a;
    float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
    return length(pa - ba * h);
}

vec2 spawnPoint(float seed) {
    float r = hash(seed * 3.1);

    // 0–0.5: top edge
    if (r < 0.5) {
        return vec2(hash(seed * 7.3), 1.0);
    }

    // 0.5–0.75: left edge (top 15%)
    if (r < 0.75) {
        return vec2(0.0, 1.0 - hash(seed * 11.1) * 0.15);
    }

    // 0.75–1.0: right edge (top 15%)
    return vec2(1.0, 1.0 - hash(seed * 13.7) * 0.15);
}


// --------------------------------------------------
// Distance to lightning polyline
// --------------------------------------------------
float lightning(vec2 uv, float seed) {
    int maxSteps = 40;
    float intensity = 0.0;

    int branches = 1 + int(floor(hash(seed * 2.1) * float(MAX_BRANCHES)));

    for (int b = 0; b < MAX_BRANCHES; b++) {
        if (b >= branches) break;

        for (int i = 0; i < maxSteps - 1; i++) {
            float t0 = float(i) / float(STEPS);
            float t1 = float(i + 1) / float(STEPS);

            vec2 p0 = boltPoint(t0, b, seed);
            vec2 p1 = boltPoint(t1, b, seed);

            float thickness = mix(0.01, 0.002, t0);

            float d = distToSegment(uv, p0, p1);

            float core = smoothstep(thickness * 0.4, 0.0, d);
            float halo = smoothstep(thickness * 1.2, thickness * 0.6, d);
            intensity += core * 1.2 + halo * 0.3;

            if (intensity > 1.2) break;


        }

    }

    return intensity;
}





// --------------------------------------------------
// Main
// --------------------------------------------------
void main() {

    vec2 uv = gl_FragCoord.xy / resolution;
    float strikeID = floor(time * 0.5);

    // Random bolt count per strike: 1–5
    int boltCount = 1 + int(floor(hash(strikeID * 17.3) * 5.0));
    if (boltCount > 4) boltCount = 4;



    float l = 0.0;

    for (int i = 0; i < 5; i++) {
        if (i >= boltCount) break;

        float seed = strikeID * 31.7 + float(i) * 19.1;
        l += lightning(uv, seed);
    }



    // Subtle flicker
    l *= 0.85 + 0.15 * sin(time * 60.0);

    l = min(l, 1.0);
    outColor = vec4(l, 0.0, 0.0, 1.0);
}
