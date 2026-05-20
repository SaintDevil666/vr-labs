'use strict';

function StereoCamera(convergence, eye_sep, aspect, fov_rad, near, far) {
    this.convergence = convergence;
    this.eye_sep = eye_sep;
    this.aspect = aspect;
    this.fov_rad = fov_rad;
    this.near = near;
    this.far = far;

    const top = near * Math.tan(fov_rad / 2);
    const bottom = -top;
    const a = aspect * Math.tan(fov_rad / 2) * convergence;
    const b = a - eye_sep / 2;
    const c = a + eye_sep / 2;

    this.apply_left_frustum = function() {
        const left  = -b * near / convergence;
        const right =  c * near / convergence;
        return {
            projection: m4.frustum(left, right, bottom, top, near, far),
            eye_shift: m4.translation(eye_sep / 2, 0, 0)
        };
    };

    this.apply_right_frustum = function() {
        const left  = -c * near / convergence;
        const right =  b * near / convergence;
        return {
            projection: m4.frustum(left, right, bottom, top, near, far),
            eye_shift: m4.translation(-eye_sep / 2, 0, 0)
        };
    };
}
