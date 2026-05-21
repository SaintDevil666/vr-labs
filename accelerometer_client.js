'use strict';

const sensor_path = '/sensor/connect?type=android.sensor.accelerometer';
const tilt_smoothing = 0.18;

function AccelerometerClient() {
    this.socket = null;
    this.latest_vector = null;
    this.smoothed_pitch = null;
    this.smoothed_roll = null;
    this.connection_error = '';
    this.is_streaming = false;

    this.connect = function(phone_ip, port) {
        this.disconnect();
        this.connection_error = '';

        const url = 'ws://' + phone_ip + ':' + port + sensor_path;
        let ws;
        try {
            ws = new WebSocket(url);
        } catch (e) {
            this.connection_error = 'bad sensor url (' + e.message + ')';
            return;
        }
        const self = this;

        ws.addEventListener('open', function() {
            self.is_streaming = true;
        });

        ws.addEventListener('message', function(ev) {
            try {
                const msg = JSON.parse(ev.data);
                if (msg && Array.isArray(msg.values) && msg.values.length >= 3) {
                    self.latest_vector = [msg.values[0], msg.values[1], msg.values[2]];
                    self.update_tilt();
                }
            } catch (e) {
                self.connection_error = 'bad payload: ' + e.message;
            }
        });

        ws.addEventListener('error', function() {
            self.connection_error = 'cannot reach ' + url;
            self.is_streaming = false;
        });

        ws.addEventListener('close', function() {
            self.is_streaming = false;
        });

        this.socket = ws;
    };

    this.disconnect = function() {
        if (this.socket) {
            this.socket.close();
            this.socket = null;
        }
        this.is_streaming = false;
        this.latest_vector = null;
        this.smoothed_pitch = null;
        this.smoothed_roll = null;
    };

    // Android axes: x=right, y=top, z=out-of-screen.
    this.update_tilt = function() {
        const ax = this.latest_vector[0];
        const ay = this.latest_vector[1];
        const az = this.latest_vector[2];

        const raw_pitch = Math.atan2(ay, Math.sqrt(ax * ax + az * az));
        const raw_roll  = Math.atan2(-ax, az);

        if (this.smoothed_pitch === null) {
            this.smoothed_pitch = raw_pitch;
            this.smoothed_roll = raw_roll;
            return;
        }

        this.smoothed_pitch += tilt_smoothing * (raw_pitch - this.smoothed_pitch);

        let droll = raw_roll - this.smoothed_roll;
        while (droll >  Math.PI) droll -= 2 * Math.PI;
        while (droll < -Math.PI) droll += 2 * Math.PI;
        this.smoothed_roll += tilt_smoothing * droll;
        while (this.smoothed_roll >  Math.PI) this.smoothed_roll -= 2 * Math.PI;
        while (this.smoothed_roll < -Math.PI) this.smoothed_roll += 2 * Math.PI;
    };

    this.get_tilt_matrix = function() {
        if (this.smoothed_pitch === null) {
            return null;
        }
        const ry = m4.yRotation(this.smoothed_roll);
        const rx = m4.xRotation(this.smoothed_pitch);
        return m4.multiply(ry, rx);
    };

    this.get_pitch_degrees = function() {
        if (this.smoothed_pitch === null) return null;
        return this.smoothed_pitch * 180 / Math.PI;
    };

    this.get_roll_degrees = function() {
        if (this.smoothed_roll === null) return null;
        return this.smoothed_roll * 180 / Math.PI;
    };
}
