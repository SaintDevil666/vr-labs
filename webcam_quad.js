'use strict';

function WebcamQuad(gl) {
    const verts = new Float32Array([
        -1, -1, 0, 1,
         1, -1, 1, 1,
        -1,  1, 0, 0,
         1,  1, 1, 0
    ]);

    this.buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);

    this.tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE,
                  new Uint8Array([32, 32, 32, 255]));

    this.video = null;

    this.attach_video = function(video_el) {
        this.video = video_el;
    };

    this.upload_frame = function() {
        if (!this.video || this.video.readyState < this.video.HAVE_CURRENT_DATA) return;
        gl.bindTexture(gl.TEXTURE_2D, this.tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.video);
    };

    this.draw = function(pos_attrib, uv_attrib) {
        gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
        gl.vertexAttribPointer(pos_attrib, 2, gl.FLOAT, false, 16, 0);
        gl.enableVertexAttribArray(pos_attrib);
        gl.vertexAttribPointer(uv_attrib, 2, gl.FLOAT, false, 16, 8);
        gl.enableVertexAttribArray(uv_attrib);
        gl.bindTexture(gl.TEXTURE_2D, this.tex);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
}
