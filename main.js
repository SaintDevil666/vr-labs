'use strict';

let gl;
let surface;
let sphere;
let webcam;
let trackball;
let accel;
let audio;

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

const view_z = -5.0;
const wire_bias = -0.001;
const fill_shade = 0.4;
const sphere_orbit_radius = 2.0;
const sphere_color = [1.0, 0.85, 0.0];
const sphere_fill_shade = 0.55;

function build_modelview() {
    const tb = trackball.getViewMatrix();
    const init_tilt = m4.axisRotation([1, 0, 0], 0.5);
    const oriented = m4.multiply(init_tilt, tb);
    return m4.multiply(m4.translation(0, 0, view_z), oriented);
}

function get_source_az_el() {
    const az = (accel.smoothed_roll !== null) ? accel.smoothed_roll : 0;
    let el = (accel.smoothed_pitch !== null) ? accel.smoothed_pitch : 0;
    if (el >  Math.PI / 2) el =  Math.PI / 2;
    if (el < -Math.PI / 2) el = -Math.PI / 2;
    return { az: az, el: el };
}

function sphere_local_position() {
    const ae = get_source_az_el();
    const ce = Math.cos(ae.el);
    return [
        sphere_orbit_radius * ce * Math.sin(ae.az),
        sphere_orbit_radius * ce * Math.cos(ae.az),
        sphere_orbit_radius * Math.sin(ae.el)
    ];
}

function transform_point(mat, p) {
    const x = p[0], y = p[1], z = p[2];
    return [
        mat[0] * x + mat[4] * y + mat[8]  * z + mat[12],
        mat[1] * x + mat[5] * y + mat[9]  * z + mat[13],
        mat[2] * x + mat[6] * y + mat[10] * z + mat[14]
    ];
}

function draw_pass(eye_shift, projection, color, base_mv, sphere_local) {
    const mv = m4.multiply(eye_shift, base_mv);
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

    const sphere_mv = m4.multiply(mv, m4.translation(sphere_local[0], sphere_local[1], sphere_local[2]));
    const sphere_mvp = m4.multiply(projection, sphere_mv);
    gl.uniformMatrix4fv(surf_u_mvp, false, sphere_mvp);
    sphere.bind_positions(surf_a_pos);
    gl.uniform3fv(surf_u_color, [sphere_color[0] * sphere_fill_shade, sphere_color[1] * sphere_fill_shade, sphere_color[2] * sphere_fill_shade]);
    gl.uniform1f(surf_u_bias, 0.0);
    sphere.draw_filled();
    gl.uniform3fv(surf_u_color, sphere_color);
    gl.uniform1f(surf_u_bias, wire_bias);
    sphere.draw_wireframe();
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

    const base_mv = build_modelview();
    const sphere_local = sphere_local_position();
    const sphere_view = transform_point(base_mv, sphere_local);
    audio.set_position(sphere_view[0], sphere_view[1], sphere_view[2]);

    const left = cam.apply_left_frustum();
    gl.colorMask(true, false, false, false);
    draw_pass(left.eye_shift, left.projection, [1.0, 0.0, 0.0], base_mv, sphere_local);

    gl.clear(gl.DEPTH_BUFFER_BIT);

    const right = cam.apply_right_frustum();
    gl.colorMask(false, true, true, false);
    draw_pass(right.eye_shift, right.projection, [0.0, 1.0, 1.0], base_mv, sphere_local);

    gl.colorMask(true, true, true, true);
}

function refresh_readout() {
    const pitch_el = document.getElementById('pitch_v');
    const roll_el = document.getElementById('roll_v');
    const err_el = document.getElementById('sensor_err');
    const audio_err = document.getElementById('audio_err');

    const p = accel.get_pitch_degrees();
    const r = accel.get_roll_degrees();
    pitch_el.textContent = (p === null) ? '—' : p.toFixed(1);
    roll_el.textContent  = (r === null) ? '—' : r.toFixed(1);
    err_el.textContent = accel.connection_error;

    audio_err.textContent = audio.error;
}

function loop() {
    draw();
    refresh_readout();
    requestAnimationFrame(loop);
}

function bind_slider(id, val_id, setter) {
    const s = document.getElementById(id);
    const v = document.getElementById(val_id);
    const fmt = function(x) { return parseFloat(x).toFixed(2); };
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

function bind_audio_panel() {
    const play_btn = document.getElementById('play_btn');
    const filter_cb = document.getElementById('filter_cb');

    play_btn.addEventListener('click', function() {
        audio.toggle();
        play_btn.textContent = audio.is_playing() ? 'pause' : 'play';
    });

    filter_cb.addEventListener('change', function() {
        audio.set_filter_enabled(filter_cb.checked);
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
    sphere = new Sphere(gl);
    webcam = new WebcamQuad(gl);
    accel = new AccelerometerClient();
    audio = new AudioEngine();
    trackball = new TrackballRotator(canvas, null, 0);

    bind_slider('eye_sep', 'eye_sep_v', function(x) { eye_sep = x; });
    bind_slider('fov',     'fov_v',     function(x) { fov_deg = x; });
    bind_slider('near',    'near_v',    function(x) { near_clip = x; });
    bind_slider('conv',    'conv_v',    function(x) { convergence = x; });
    bind_sensor_panel();
    bind_audio_panel();

    start_webcam();
    loop();
}

window.addEventListener('load', init);
