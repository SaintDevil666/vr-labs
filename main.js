'use strict';

let gl;
let surface;
let webcam;
let trackball;
let accel;

let surf_prog;
let surf_a_pos;
let surf_u_mvp;
let surf_u_color;
let surf_u_bias;

let quad_prog;
let quad_a_pos;
let quad_a_uv;
let quad_u_tex;

let convergence = 4.5;
let eye_sep = 0.15;
let fov_deg = 55;
let near_clip = 0.4;
const far_clip = 40.0;

const view_z = -3.2;
const wire_bias = -0.001;
const fill_shade = 0.4;

function build_modelview() {
    const tb = trackball.getViewMatrix();
    const init_tilt = m4.axisRotation([1, 0, 0], 0.5);
    let oriented = m4.multiply(init_tilt, tb);

    const phone_tilt = accel.get_tilt_matrix();
    if (phone_tilt) {
        oriented = m4.multiply(phone_tilt, oriented);
    }

    return m4.multiply(m4.translation(0, 0, view_z), oriented);
}

function draw_surface_pass(eye_shift, projection, color) {
    const base = build_modelview();
    const mv = m4.multiply(eye_shift, base);
    const mvp = m4.multiply(projection, mv);

    gl.useProgram(surf_prog);
    gl.uniformMatrix4fv(surf_u_mvp, false, mvp);
    surface.bind_positions(surf_a_pos);

    gl.uniform3fv(surf_u_color, [color[0] * fill_shade, color[1] * fill_shade, color[2] * fill_shade]);
    gl.uniform1f(surf_u_bias, 0.0);
    surface.draw_filled();

    gl.uniform3fv(surf_u_color, color);
    gl.uniform1f(surf_u_bias, wire_bias);
    surface.draw_wireframe();
}

function draw_webcam() {
    gl.useProgram(quad_prog);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(quad_u_tex, 0);
    webcam.upload_frame();
    webcam.draw(quad_a_pos, quad_a_uv);
}

function draw() {
    gl.colorMask(true, true, true, true);
    gl.clearColor(0.0, 0.0, 0.0, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    gl.disable(gl.DEPTH_TEST);
    draw_webcam();
    gl.enable(gl.DEPTH_TEST);
    gl.clear(gl.DEPTH_BUFFER_BIT);

    const aspect = gl.canvas.width / gl.canvas.height;
    const cam = new StereoCamera(convergence, eye_sep, aspect, fov_deg * Math.PI / 180, near_clip, far_clip);

    const left = cam.apply_left_frustum();
    gl.colorMask(true, false, false, false);
    draw_surface_pass(left.eye_shift, left.projection, [1.0, 0.0, 0.0]);

    gl.clear(gl.DEPTH_BUFFER_BIT);

    const right = cam.apply_right_frustum();
    gl.colorMask(false, true, true, false);
    draw_surface_pass(right.eye_shift, right.projection, [0.0, 1.0, 1.0]);

    gl.colorMask(true, true, true, true);
}

function refresh_tilt_readout() {
    const pitch_el = document.getElementById('pitch_v');
    const roll_el = document.getElementById('roll_v');
    const err_el = document.getElementById('sensor_err');

    const p = accel.get_pitch_degrees();
    const r = accel.get_roll_degrees();
    pitch_el.textContent = (p === null) ? '—' : p.toFixed(1);
    roll_el.textContent  = (r === null) ? '—' : r.toFixed(1);
    err_el.textContent = accel.connection_error;
}

function loop() {
    draw();
    refresh_tilt_readout();
    requestAnimationFrame(loop);
}

function bind_slider(id, val_id, suffix, setter) {
    const s = document.getElementById(id);
    const v = document.getElementById(val_id);
    const fmt = function(x) { return parseFloat(x).toFixed(2) + suffix; };
    v.textContent = fmt(s.value);
    s.addEventListener('input', function() {
        setter(parseFloat(s.value));
        v.textContent = fmt(s.value);
    });
}

function bind_sensor_panel() {
    const ip_in = document.getElementById('phone_ip');
    const port_in = document.getElementById('port');
    const btn = document.getElementById('connect');
    btn.addEventListener('click', function() {
        accel.connect(ip_in.value.trim(), port_in.value.trim());
    });
}

async function start_webcam() {
    const v = document.createElement('video');
    v.autoplay = true;
    v.muted = true;
    v.playsInline = true;
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        v.srcObject = stream;
        await new Promise(function(res) { v.onloadedmetadata = function() { res(); }; });
        await v.play();
        webcam.attach_video(v);
    } catch (err) {
        document.getElementById('cam_err').textContent =
            'webcam: ' + err.message + ' (serve via localhost or HTTPS, allow camera).';
    }
}

function init() {
    const canvas = document.getElementById('gl_canvas');
    gl = canvas.getContext('webgl');
    if (!gl) {
        document.getElementById('cam_err').textContent = 'WebGL not supported.';
        return;
    }

    surf_prog = build_program(gl, surface_vs, surface_fs);
    surf_a_pos = gl.getAttribLocation(surf_prog, 'a_pos');
    surf_u_mvp = gl.getUniformLocation(surf_prog, 'u_mvp');
    surf_u_color = gl.getUniformLocation(surf_prog, 'u_color');
    surf_u_bias = gl.getUniformLocation(surf_prog, 'u_depth_bias');

    quad_prog = build_program(gl, quad_vs, quad_fs);
    quad_a_pos = gl.getAttribLocation(quad_prog, 'a_pos');
    quad_a_uv = gl.getAttribLocation(quad_prog, 'a_uv');
    quad_u_tex = gl.getUniformLocation(quad_prog, 'u_tex');

    surface = new Surface(gl);
    webcam = new WebcamQuad(gl);
    accel = new AccelerometerClient();
    trackball = new TrackballRotator(canvas, null, 0);

    bind_slider('eye_sep', 'eye_sep_v', '', function(x) { eye_sep = x; });
    bind_slider('fov',     'fov_v',     '', function(x) { fov_deg = x; });
    bind_slider('near',    'near_v',    '', function(x) { near_clip = x; });
    bind_slider('conv',    'conv_v',    '', function(x) { convergence = x; });
    bind_sensor_panel();

    start_webcam();
    loop();
}

window.addEventListener('load', init);
