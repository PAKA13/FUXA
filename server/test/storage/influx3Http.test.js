'use strict';

const assert = require('node:assert/strict');
const http = require('node:http');
const { once } = require('node:events');
const storage = require('../../runtime/storage/influxdb');

describe('InfluxDB 3 historian', function () {
    it('writes timestamped points, queries a bounded time range and awaits writes on close', async function () {
        const requests = [];
        const stamp = Date.parse('2026-12-10T10:00:00.123Z');
        const server = http.createServer(async (req, res) => {
            const chunks = [];
            for await (const chunk of req) chunks.push(chunk);
            const body = Buffer.concat(chunks).toString();
            requests.push({ url: req.url, auth: req.headers.authorization, body });
            if (req.url.startsWith('/api/v3/write_lp')) {
                res.writeHead(204).end();
            } else {
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify([{ time: new Date(stamp).toISOString(), value: 232.39 }]));
            }
        });
        server.listen(0, '127.0.0.1');
        await once(server, 'listening');
        try {
            const errors = [];
            const db = storage.create({ daqstore: {
                type: 'influxDB3',
                url: 'http://127.0.0.1:' + server.address().port,
                database: 'scada',
                credentials: { token: 'test-token' }
            } }, { info() {}, error(message) { errors.push(message); } });
            const id = 'voltage"line';
            db.addDaqValues({ [id]: { id, name: id, timestamp: stamp, value: 232.39, daq: { enabled: true } } }, 'PAC3200');
            await db.close();
            assert.equal(requests.length, 1);
            assert.equal(requests[0].url, '/api/v3/write_lp?db=scada&precision=nanosecond');
            assert.match(requests[0].body, /value=232\.39 /);
            assert.ok(requests[0].body.endsWith(String(BigInt(stamp) * 1000000n)));
            assert.deepEqual(await db.getDaqValue(id, stamp - 10, stamp + 10), [{ dt: stamp, value: 232.39 }]);
            const query = JSON.parse(requests[1].body);
            assert.equal(requests[1].url, '/api/v3/query_sql');
            assert.equal(query.db, 'scada');
            assert.match(query.q, /FROM "voltage""line"/);
            assert.ok(query.q.includes(new Date(stamp - 10).toISOString()));
            assert.ok(query.q.includes(new Date(stamp + 10).toISOString()));
            assert.ok(requests.every(request => request.auth === 'Bearer test-token'));
            assert.deepEqual(errors, []);
        } finally {
            server.close();
            await once(server, 'close');
        }
    });
});
