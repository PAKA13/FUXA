'use strict';

function createClient({ url, database, credentials }) {
    const endpoint = new URL(url);
    if (!['http:', 'https:'].includes(endpoint.protocol) || endpoint.username || endpoint.password || endpoint.search || endpoint.hash) {
        throw new Error('InfluxDB 3 requires an HTTP(S) server URL');
    }
    if (!database?.trim() || !credentials?.token?.trim()) {
        throw new Error('InfluxDB 3 requires a database and token');
    }

    async function request(path, contentType, body, params) {
        const target = new URL(endpoint.href);
        target.pathname = endpoint.pathname.replace(/\/$/, '') + path;
        if (params) target.search = params.toString();
        const response = await fetch(target, {
            method: 'POST',
            headers: { Authorization: 'Bearer ' + credentials.token, 'Content-Type': contentType },
            body,
            redirect: 'error',
            signal: AbortSignal.timeout(15000)
        });
        if (!response.ok) throw new Error('InfluxDB 3 returned HTTP ' + response.status);
        return response;
    }

    return {
        async write(points) {
            const body = points.map(point => point.toLineProtocol()).filter(Boolean).join('\n');
            if (body) {
                await request('/api/v3/write_lp', 'text/plain', body,
                    new URLSearchParams({ db: database, precision: 'nanosecond' }));
            }
        },
        async query(tagId, from, to) {
            const table = '"' + String(tagId).replace(/"/g, '""') + '"';
            const start = new Date(from).toISOString();
            const end = new Date(to).toISOString();
            const q = `SELECT * FROM ${table} WHERE time >= '${start}' AND time <= '${end}' ORDER BY time`;
            const response = await request('/api/v3/query_sql', 'application/json',
                JSON.stringify({ db: database, q, format: 'json' }));
            return (await response.json()).map(row => ({ dt: new Date(row.time).getTime(), value: row.value ?? row.text_value }));
        }
    };
}

module.exports = { createClient };
