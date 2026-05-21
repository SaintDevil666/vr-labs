'use strict';

const SONG_PATH = './song.mp3';
const LOWSHELF_FREQ = 320;
const LOWSHELF_GAIN = 12;

function AudioEngine() {
    this.ctx = null;
    this.audio_el = null;
    this.src_node = null;
    this.filter_node = null;
    this.panner = null;
    this.filter_enabled = false;
    this.is_ready = false;
    this.error = '';

    const self = this;

    function init_graph() {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        self.ctx = new Ctx();

        self.audio_el = new Audio();
        self.audio_el.src = SONG_PATH;
        self.audio_el.loop = true;
        self.audio_el.addEventListener('error', function() {
            self.error = 'cannot load ' + SONG_PATH + ' (place a file there and serve via http)';
        });

        self.src_node = self.ctx.createMediaElementSource(self.audio_el);

        self.filter_node = self.ctx.createBiquadFilter();
        self.filter_node.type = 'lowshelf';
        self.filter_node.frequency.value = LOWSHELF_FREQ;
        self.filter_node.gain.value = LOWSHELF_GAIN;

        self.panner = self.ctx.createPanner();
        self.panner.panningModel = 'HRTF';
        self.panner.distanceModel = 'inverse';
        self.panner.refDistance = 1.0;
        self.panner.maxDistance = 20.0;
        self.panner.rolloffFactor = 1.0;

        if (self.filter_enabled) {
            self.src_node.connect(self.filter_node);
            self.filter_node.connect(self.panner);
        } else {
            self.src_node.connect(self.panner);
        }
        self.panner.connect(self.ctx.destination);

        const L = self.ctx.listener;
        if (L.positionX) {
            L.positionX.value = 0;
            L.positionY.value = 0;
            L.positionZ.value = 0;
            L.forwardX.value = 0;
            L.forwardY.value = 0;
            L.forwardZ.value = -1;
            L.upX.value = 0;
            L.upY.value = 1;
            L.upZ.value = 0;
        } else {
            L.setPosition(0, 0, 0);
            L.setOrientation(0, 0, -1, 0, 1, 0);
        }

        self.is_ready = true;
    }

    this.ensure_context = function() {
        if (!this.ctx) init_graph();
        if (this.ctx.state === 'suspended') this.ctx.resume();
    };

    this.play = function() {
        this.ensure_context();
        const p = this.audio_el.play();
        if (p && p.catch) {
            p.catch(function(e) { self.error = 'play failed: ' + e.message; });
        }
    };

    this.pause = function() {
        if (this.audio_el) this.audio_el.pause();
    };

    this.toggle = function() {
        if (!this.audio_el || this.audio_el.paused) this.play();
        else this.pause();
    };

    this.is_playing = function() {
        return !!(this.audio_el && !this.audio_el.paused);
    };

    this.set_filter_enabled = function(on) {
        if (!this.is_ready) {
            this.filter_enabled = on;
            return;
        }
        if (on === this.filter_enabled) return;

        this.src_node.disconnect();
        this.filter_node.disconnect();

        if (on) {
            this.src_node.connect(this.filter_node);
            this.filter_node.connect(this.panner);
        } else {
            this.src_node.connect(this.panner);
        }
        this.filter_enabled = on;
    };

    this.set_position = function(x, y, z) {
        if (!this.panner) return;
        if (this.panner.positionX) {
            this.panner.positionX.value = x;
            this.panner.positionY.value = y;
            this.panner.positionZ.value = z;
        } else {
            this.panner.setPosition(x, y, z);
        }
    };
}
