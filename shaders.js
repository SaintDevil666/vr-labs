'use strict';

const surface_vs = `
attribute vec3 a_pos;
uniform mat4 u_mvp;
uniform float u_depth_bias;
void main() {
    gl_Position = u_mvp * vec4(a_pos, 1.0);
    gl_Position.z += u_depth_bias * gl_Position.w;
}
`;

const surface_fs = `
precision mediump float;
uniform vec3 u_color;
void main() {
    gl_FragColor = vec4(u_color, 1.0);
}
`;

const quad_vs = `
attribute vec2 a_pos;
attribute vec2 a_uv;
varying vec2 v_uv;
void main() {
    v_uv = a_uv;
    gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const quad_fs = `
precision mediump float;
varying vec2 v_uv;
uniform sampler2D u_tex;
void main() {
    gl_FragColor = texture2D(u_tex, v_uv);
}
`;

function compile_shader(gl, src, type) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        throw new Error(gl.getShaderInfoLog(sh));
    }
    return sh;
}

function build_program(gl, vs_src, fs_src) {
    const prog = gl.createProgram();
    gl.attachShader(prog, compile_shader(gl, vs_src, gl.VERTEX_SHADER));
    gl.attachShader(prog, compile_shader(gl, fs_src, gl.FRAGMENT_SHADER));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(prog));
    }
    return prog;
}
