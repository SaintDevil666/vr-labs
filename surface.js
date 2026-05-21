'use strict';

// Variant 7: Surface of Conjugation of Two Coaxial Cylinders
// r(α) = (R2 - R1)/2 · (1 - cos(π·α/(2B))) + R1
// x = r·cos(β), y = r·sin(β), z = α - B
// Same parameters as v7/pa1/src/surface.js.

const R1 = 0.5;
const R2 = 1.5;
const B = 1.0;
const N_ALPHA = 32;
const N_BETA = 48;

const FILL_COLOR = 0x4a90c8;
const WIRE_COLOR = 0xc8e6ff;
const VISUAL_SCALE = 0.5;

function calc_radius(alpha) {
    const k = Math.PI / (2 * B);
    return (R2 - R1) / 2 * (1 - Math.cos(k * alpha)) + R1;
}

function build_surface_geometries() {
    const positions = [];
    const fill_idx = [];
    const line_idx = [];

    const d_alpha = (2 * B) / N_ALPHA;
    const d_beta = (2 * Math.PI) / N_BETA;

    for (let i = 0; i <= N_ALPHA; i++) {
        const alpha = i * d_alpha;
        const r = calc_radius(alpha);
        for (let j = 0; j < N_BETA; j++) {
            const beta = j * d_beta;
            positions.push(r * Math.cos(beta), r * Math.sin(beta), alpha - B);
        }
    }

    for (let i = 0; i < N_ALPHA; i++) {
        for (let j = 0; j < N_BETA; j++) {
            const j_next = (j + 1) % N_BETA;
            const v00 =  i      * N_BETA + j;
            const v01 =  i      * N_BETA + j_next;
            const v10 = (i + 1) * N_BETA + j;
            const v11 = (i + 1) * N_BETA + j_next;
            fill_idx.push(v00, v10, v01, v01, v10, v11);
            line_idx.push(v00, v01, v00, v10);
        }
    }

    const top_base = N_ALPHA * N_BETA;
    for (let j = 0; j < N_BETA; j++) {
        line_idx.push(top_base + j, top_base + ((j + 1) % N_BETA));
    }

    const pos_attr = new THREE.Float32BufferAttribute(positions, 3);

    const fill_geo = new THREE.BufferGeometry();
    fill_geo.setAttribute('position', pos_attr);
    fill_geo.setIndex(fill_idx);
    fill_geo.computeVertexNormals();

    const line_geo = new THREE.BufferGeometry();
    line_geo.setAttribute('position', pos_attr);
    line_geo.setIndex(line_idx);

    return { fill_geo, line_geo };
}

AFRAME.registerComponent('surface-cylinders', {
    init: function () {
        const { fill_geo, line_geo } = build_surface_geometries();

        const fill_mat = new THREE.MeshBasicMaterial({
            color: FILL_COLOR,
            side: THREE.DoubleSide,
            polygonOffset: true,
            polygonOffsetFactor: 1,
            polygonOffsetUnits: 1
        });
        const fill_mesh = new THREE.Mesh(fill_geo, fill_mat);

        const line_mat = new THREE.LineBasicMaterial({ color: WIRE_COLOR });
        const line_mesh = new THREE.LineSegments(line_geo, line_mat);

        const group = new THREE.Group();
        group.add(fill_mesh);
        group.add(line_mesh);

        // Source axis = +Z; AR.js marker normal = +Y. Flip via rot_x = -π/2,
        // then offset by half-B so z=-B (bottom rim) lands on the marker plane.
        group.rotation.x = -Math.PI / 2;
        group.position.y = B * VISUAL_SCALE;
        group.scale.setScalar(VISUAL_SCALE);

        this.el.setObject3D('mesh', group);
    }
});
