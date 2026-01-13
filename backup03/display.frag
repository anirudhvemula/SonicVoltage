#version 300 es
precision highp float;

uniform sampler2D tex;
uniform vec2 resolution;

out vec4 outColor;

void main() {
    vec2 uv = gl_FragCoord.xy / resolution;
    float v = texture(tex, uv).r;

    // FORCE visibility
    //outColor = vec4(v * 50.0, v * 50.0, v * 50.0, 1.0);
    outColor = vec4(v * 100.0, v * 100.0, v * 100.0, 1.0);

}
