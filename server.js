const http = require('http');
const fs = require('fs');
const path = require('path');
const db = require('./db').promise();
const send = (res, status, data) => {
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(data));
};
const readBody = req => new Promise((resolve, reject) => {
    let data = '';
    req.on('data', chunk => data += chunk);
    req.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch (err) { reject(err); }
    });
});
async function migrate() {
    const [[count]] = await db.query('SELECT COUNT(*) AS total FROM tokens');
    if (count.total === 0 && fs.existsSync('tokens.json')) {
        const tokens = JSON.parse(fs.readFileSync('tokens.json', 'utf8'));
        for (const t of tokens) {
            await db.execute(
                'INSERT INTO tokens (name, department, token, status) VALUES (?, ?, ?, ?)',
                [t.name, t.department, t.token, t.status]
            );
        }
        if (fs.existsSync('currentToken.json')) {
            const current = JSON.parse(fs.readFileSync('currentToken.json', 'utf8'));
            await db.execute(
                'UPDATE current_token SET token = ? WHERE id = 1',
                [current.currentToken]
            );
        }
    }
}
const server = http.createServer(async (req, res) => {
    try {
        const url = new URL(req.url, 'http://localhost:3000');
        // LOGIN BACKEND
        if (req.method === 'POST' && url.pathname === '/login') {
        const s = await readBody(req);

        const emailPattern = /^s[0-9]{2}_[a-zA-Z]+_[a-zA-Z]+@mgmcen\.ac\.in$/;
        const passwordPattern = /^(?=.*[A-Za-z])(?=.*[0-9])(?=.*[@#$%^&*!]).{10,}$/;

        if (!emailPattern.test(s.email) || !passwordPattern.test(s.password)) {
        return send(res, 401, { message: 'Invalid email or password format' });
    }

    return send(res, 200, { message: 'Login successful!' });
}
        // GENERATE TOKEN
        if (req.method === 'POST' && url.pathname === '/generate-token') {
            const s = await readBody(req);
            const [[r]] = await db.query(
                'SELECT MAX(CAST(SUBSTRING(token,2) AS UNSIGNED)) AS n FROM tokens'
            );
            const token = 'T' + String((r.n || 0) + 1).padStart(3, '0');
            await db.execute(
                "INSERT INTO tokens (name, department, token, status) VALUES (?, ?, ?, 'Waiting')",
                [s.name, s.department, token]
            );
            return send(res, 200, {
                message: 'Token generated successfully!',
                name: s.name, department: s.department, token
            });
        }
        // CALL NEXT TOKEN
        if (req.method === 'POST' && url.pathname === '/call-next-token') {
            const [[c]] = await db.query(
                'SELECT token FROM current_token WHERE id = 1'
            );
            let rows;
            if (c.token) {
                const [[old]] = await db.execute(
                    'SELECT id FROM tokens WHERE token = ?', [c.token]
                );
                [rows] = await db.execute(
                    "SELECT * FROM tokens WHERE status='Waiting' AND id > ? ORDER BY id LIMIT 1",
                    [old ? old.id : 0]
                );
            } else {
                [rows] = await db.query(
                    "SELECT * FROM tokens WHERE status='Waiting' ORDER BY id LIMIT 1"
                );
            }
            if (!rows.length) return send(res, 404, { message: 'No more tokens' });
            await db.execute(
                'UPDATE current_token SET token=? WHERE id=1',
                [rows[0].token]
            );
            return send(res, 200, {
                message: 'Next token called successfully!',
                currentToken: rows[0].token
            });
        }
        // ALL TOKENS
        if (req.method === 'GET' && url.pathname === '/all-tokens') {
            const [tokens] = await db.query('SELECT * FROM tokens ORDER BY id');
            return send(res, 200, tokens);
        }
        // COMPLETE TOKEN
        if (req.method === 'POST' && url.pathname === '/complete-token') {
            const [[c]] = await db.query(
                'SELECT token FROM current_token WHERE id=1'
            );
            if (!c.token) return send(res, 400, { message: 'No active token.' });
            const [[old]] = await db.execute(
                "SELECT id FROM tokens WHERE token=? AND status='Waiting'",
                [c.token]
            );
            if (!old) return send(res, 400, { message: 'No active waiting token.' });
            await db.execute(
                "UPDATE tokens SET status='Completed' WHERE token=?",
                [c.token]
            );
            const [[next]] = await db.execute(
                "SELECT token FROM tokens WHERE status='Waiting' AND id > ? ORDER BY id LIMIT 1",
                [old.id]
            );
            await db.execute(
                'UPDATE current_token SET token=? WHERE id=1',
                [next ? next.token : null]
            );
            return send(res, 200, {
                message: 'Token completed successfully!',
                currentToken: next ? next.token : 'No more tokens'
            });
        }
        // CHECK TOKEN STATUS
        if (req.method === 'GET' && url.pathname === '/check-status') {
            const [[t]] = await db.execute(
                'SELECT * FROM tokens WHERE token=?',
                [url.searchParams.get('token')]
            );
            if (!t) return send(res, 404, { message: 'Token not found' });
            const [[c]] = await db.query(
                'SELECT token FROM current_token WHERE id=1'
            );
            let peopleAhead = 0;
            if (c.token && t.status === 'Waiting') {
                const [[active]] = await db.execute(
                    'SELECT id FROM tokens WHERE token=?', [c.token]
                );
                if (active) {
                    const [[count]] = await db.execute(
                        "SELECT COUNT(*) AS total FROM tokens WHERE status='Waiting' AND id > ? AND id < ?",
                        [active.id, t.id]
                    );
                    peopleAhead = count.total;
                }
            }
            return send(res, 200, {
                name: t.name,
                department: t.department,
                token: t.token,
                status: t.status,
                currentToken: c.token || 'No active token',
                peopleAhead
            });
        }
        // OPEN HTML, CSS AND JS FILES
        const file = url.pathname === '/' ? 'home.html' :
            path.basename(decodeURIComponent(url.pathname));
        const types = {
            '.html': 'text/html',
            '.css': 'text/css',
            '.js': 'text/javascript'
        };
        fs.readFile(path.join(__dirname, file), (err, data) => {
            if (err) {
                res.writeHead(404);
                return res.end('File Not Found');
            }
            res.writeHead(200, {
                'Content-Type': types[path.extname(file)] || 'text/plain'
            });
            res.end(data);
        });
    } catch (err) {
        console.log(err);
        if (!res.headersSent) send(res, 500, { message: err.message });
    }
});
async function start() {
    try {
        await migrate();
        server.listen(3000, () =>
            console.log('Smart Queue Server running on port 3000')
        );
    } catch (err) {
        console.log('MySQL Error:', err.message);
    }
}
start();