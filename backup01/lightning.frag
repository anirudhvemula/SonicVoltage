#version 300 es
precision highp float;

uniform sampler2D prevTex;
uniform vec2 resolution;
uniform float time;

out float outValue;

float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
}

void main() {
    ivec2 p = ivec2(gl_FragCoord.xy);
    float prev = texelFetch(prevTex, p, 0).r;

    float value = prev * 0.9;

    float up  = texelFetch(prevTex, p + ivec2(0, 1), 0).r;
    float r = hash(vec2(p) + time);

    float upL = texelFetch(prevTex, p + ivec2(-1, 1), 0).r;
    float upR = texelFetch(prevTex, p + ivec2(1, 1), 0).r;

    float sum = up + upL + upR;


    // MAIN LEADER (always survives)
    if (up > 0.35 && sum < 1.6) {
        value = 1.0;
    }

    // SIDE BRANCHES (probabilistic + inhibited)
    else if ((upL > 0.6 || upR > 0.6) && sum < 1.3 && r > 0.9) {
        value = 1.0;
    }

    outValue = value;
}
