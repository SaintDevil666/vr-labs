'use strict';

// Surface of Conjugation of Two Coaxial Cylinders
// r(α) = (R2 - R1)/2 · (1 - cos(π·α/(2B))) + R1
// x = r·cos(β), y = r·sin(β), z = α - B

const R1 = 0.5;
const R2 = 1.5;
const B = 1.0;
const N_ALPHA = 32;
const N_BETA = 48;

function calc_radius(alpha) {
    const k = Math.PI / (2 * B);
    return (R2 - R1) / 2 * (1 - Math.cos(k * alpha)) + R1;
}

function surface_point(alpha, beta) {
    const r = calc_radius(alpha);
    return [r * Math.cos(beta), r * Math.sin(beta), alpha - B];
}

function build_surface_mesh() {
    const positions = [];
    const fill_indices = [];
    const line_indices = [];

    const d_alpha = (2 * B) / N_ALPHA;
    const d_beta = (2 * Math.PI) / N_BETA;

    for (let i = 0; i <= N_ALPHA; i++) {
        const alpha = i * d_alpha;
        for (let j = 0; j < N_BETA; j++) {
            const beta = j * d_beta;
            const p = surface_point(alpha, beta);
            positions.push(p[0], p[1], p[2]);
        }
    }

    for (let i = 0; i < N_ALPHA; i++) {
        for (let j = 0; j < N_BETA; j++) {
            const j_next = (j + 1) % N_BETA;
            const v00 =  i      * N_BETA + j;
            const v01 =  i      * N_BETA + j_next;
            const v10 = (i + 1) * N_BETA + j;
            const v11 = (i + 1) * N_BETA + j_next;

            fill_indices.push(v00, v10, v01);
            fill_indices.push(v01, v10, v11);

            line_indices.push(v00, v01);
            line_indices.push(v00, v10);
        }
    }

    // Top rim: lines along β at α = 2B (last α-row, not covered by the quad loop)
    const top_base = N_ALPHA * N_BETA;
    for (let j = 0; j < N_BETA; j++) {
        line_indices.push(top_base + j, top_base + ((j + 1) % N_BETA));
    }

    return {
        positions: new Float32Array(positions),
        fill_indices: new Uint16Array(fill_indices),
        line_indices: new Uint16Array(line_indices)
    };
}

function Surface(gl) {
    this.position_buffer = gl.createBuffer();
    this.fill_index_buffer = gl.createBuffer();
    this.line_index_buffer = gl.createBuffer();

    const mesh = build_surface_mesh();

    gl.bindBuffer(gl.ARRAY_BUFFER, this.position_buffer);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.positions, gl.STATIC_DRAW);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.fill_index_buffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.fill_indices, gl.STATIC_DRAW);
    this.fill_count = mesh.fill_indices.length;

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.line_index_buffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.line_indices, gl.STATIC_DRAW);
    this.line_count = mesh.line_indices.length;

    this.bind_positions = function(attrib_loc) {
        gl.bindBuffer(gl.ARRAY_BUFFER, this.position_buffer);
        gl.vertexAttribPointer(attrib_loc, 3, gl.FLOAT, false, 0, 0);
        gl.enableVertexAttribArray(attrib_loc);
    };

    this.draw_filled = function() {
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.fill_index_buffer);
        gl.drawElements(gl.TRIANGLES, this.fill_count, gl.UNSIGNED_SHORT, 0);
    };

    this.draw_wireframe = function() {
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.line_index_buffer);
        gl.drawElements(gl.LINES, this.line_count, gl.UNSIGNED_SHORT, 0);
    };
}
