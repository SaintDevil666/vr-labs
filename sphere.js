'use strict';

const SPHERE_RADIUS = 0.22;
const SPHERE_LAT = 12;
const SPHERE_LON = 18;

function build_sphere_mesh(radius, lat_segments, lon_segments) {
    const positions = [];
    const fill_indices = [];
    const line_indices = [];

    for (let i = 0; i <= lat_segments; i++) {
        const theta = i * Math.PI / lat_segments;
        const sin_t = Math.sin(theta);
        const cos_t = Math.cos(theta);
        for (let j = 0; j <= lon_segments; j++) {
            const phi = j * 2 * Math.PI / lon_segments;
            const x = radius * sin_t * Math.cos(phi);
            const y = radius * cos_t;
            const z = radius * sin_t * Math.sin(phi);
            positions.push(x, y, z);
        }
    }

    const row = lon_segments + 1;
    for (let i = 0; i < lat_segments; i++) {
        for (let j = 0; j < lon_segments; j++) {
            const v00 = i * row + j;
            const v01 = i * row + j + 1;
            const v10 = (i + 1) * row + j;
            const v11 = (i + 1) * row + j + 1;
            fill_indices.push(v00, v10, v01);
            fill_indices.push(v01, v10, v11);
            line_indices.push(v00, v01);
            line_indices.push(v00, v10);
        }
    }

    return {
        positions: new Float32Array(positions),
        fill_indices: new Uint16Array(fill_indices),
        line_indices: new Uint16Array(line_indices)
    };
}

function Sphere(gl) {
    this.position_buffer = gl.createBuffer();
    this.fill_index_buffer = gl.createBuffer();
    this.line_index_buffer = gl.createBuffer();

    const mesh = build_sphere_mesh(SPHERE_RADIUS, SPHERE_LAT, SPHERE_LON);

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
