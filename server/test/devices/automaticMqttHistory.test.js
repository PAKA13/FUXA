'use strict';

const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { withChangeHistory, tagDaqToSave } = require('../../runtime/devices/device-utils');

describe('automatic tag history', function () {
    it('archives the initial reading and changes without editing project tag settings', function () {
        const original = { tags: { internal: { daq: { enabled: false, restored: true } } } };
        const { internal } = withChangeHistory(original).tags;
        assert.equal(original.tags.internal.daq.enabled, false);
        assert.equal(internal.daq.restored, true);
        internal.value = 0;
        assert.equal(tagDaqToSave(internal, 100), true);
        assert.equal(tagDaqToSave(internal, 200), false);
        internal.value = 10;
        assert.equal(tagDaqToSave(internal, 100), true);
        assert.equal(internal.timestamp, 101);
        internal.value = null;
        assert.equal(tagDaqToSave(internal, 300), false);
    });

    it('saves each MQTT change even when several arrive before the next poll', async function () {
        const mqtt = require('mqtt');
        const originalConnect = mqtt.connect;
        const client = new EventEmitter();
        client.connected = true;
        client.subscribe = (_topics, callback) => callback(null);
        client.end = (_force, callback) => callback?.();
        mqtt.connect = () => client;
        let device;
        try {
            device = require('../../runtime/devices/mqtt').create(withChangeHistory({
                id: 'dev',
                name: 'PAC3200',
                property: { address: 'mqtt://localhost' },
                tags: {
                    voltage: { id: 'voltage', address: 'pac', type: 'json', memaddress: 'value', options: { subs: true } }
                }
            }), { info() {}, error() {}, warn() {} }, new EventEmitter(), {});
            const rows = [];
            device.addDaq = tags => rows.push(...Object.values(tags).map(({ value, timestamp }) => [value, timestamp]));
            const connecting = device.connect();
            client.emit('connect');
            await connecting;
            for (const payload of ['{"value":10}', '{"value":10}', '{"value":20}', '{"value":10}', '{}', 'bad JSON']) {
                client.emit('message', 'pac', Buffer.from(payload));
            }
            await device.polling();
            await device.disconnect();
            device = null;
            assert.deepEqual(rows.map(row => row[0]), [10, 20, 10]);
            assert.ok(rows[0][1] < rows[1][1] && rows[1][1] < rows[2][1]);
        } finally {
            try { await device?.disconnect(); } finally { mqtt.connect = originalConnect; }
        }
    });
});
