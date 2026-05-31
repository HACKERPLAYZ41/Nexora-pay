const express = require('express');
const http = require('http');
const https = require('https');
const fs = require('fs');
const { Server } = require('socket.io');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const path = require('path');
const color = require('ansi-colors');
const session = require('express-session');
const passport = require('passport');
const DiscordStrategy = require('passport-discord').Strategy;

module.exports.register = async ({ client }) => {
    const app = express();
    const server = http.createServer(app);
    const io = new Server(server, { cors: { origin: '*' } });

    const config = client.config;
    const dash = config.Dashboard || {};
    const port = dash.Port || 25566;
    const guildId = config.GuildID || process.env.GUILD_ID;

    const roleConfig = dash.Roles || {};
    const ROLES = {
        OWNER: roleConfig.Owner || process.env.ROLE_OWNER_ID,
        ADMIN: roleConfig.Admin || process.env.ROLE_ADMIN_ID,
        MEMBER: roleConfig.Member || process.env.ROLE_MEMBER_ID
    };

    app.use(cors());
    app.use(express.json());
    app.use(express.urlencoded({ extended: true }));
    app.use(session({
        secret: dash.JWT_Secret || 'blockcode-secret-2025',
        resave: false,
        saveUninitialized: false,
        cookie: {
            secure: false,
            maxAge: 30 * 24 * 60 * 60 * 1000
        }
    }));
    app.use(passport.initialize());
    app.use(passport.session());
    app.use('/api/', rateLimit({ windowMs: 15 * 60 * 1000, max: 100 }));

    if (dash.ClientID && dash.ClientSecret) {
        passport.use(new DiscordStrategy({
            clientID: dash.ClientID,
            clientSecret: dash.ClientSecret,
            callbackURL: dash.CallbackURL || `http://localhost:${port}/api/auth/callback`,
            scope: ['identify', 'guilds']
        }, async (accessToken, refreshToken, profile, done) => {
            let dashboardRole = 'user';
            try {
                const guild = await client.guilds.fetch(guildId);
                const member = await guild.members.fetch(profile.id).catch(() => null);

                if (member) {
                    if (member.id === config.OwnerID || member.roles.cache.has(ROLES.OWNER)) dashboardRole = 'owner';
                    else if (member.roles.cache.has(ROLES.ADMIN)) dashboardRole = 'admin';
                    else if (member.roles.cache.has(ROLES.MEMBER)) dashboardRole = 'member';
                }
            } catch (err) {
                console.error('[DASHBOARD AUTH] Role check failed:', err.message);
            }
            profile.dashboardRole = dashboardRole;
            return done(null, profile);
        }));
    }

    passport.serializeUser((user, done) => done(null, user));
    passport.deserializeUser((user, done) => done(null, user));

    app.get('/api/auth/discord', passport.authenticate('discord'));
    app.get('/api/auth/callback', passport.authenticate('discord', {
        failureRedirect: '/?error=auth'
    }), (req, res) => res.redirect('/dashboard'));

    app.get('/api/auth/logout', (req, res) => {
        req.logout(() => res.redirect('/'));
    });

    app.get('/api/auth/user', (req, res) => {
        if (req.user) return res.json({ loggedIn: true, user: req.user });
        res.json({ loggedIn: false });
    });

    const { Wallet, Transaction, User } = require('../../models');
    const WHITELIST_FILE = path.join(__dirname, '../../whitelist.json');
    const ACCESS_FILE = path.join(__dirname, '../../server_access.json');

    function readWhitelist() {
        try { return JSON.parse(fs.readFileSync(WHITELIST_FILE, 'utf8')); }
        catch { return { users: [] }; }
    }
    function writeWhitelist(data) {
        fs.writeFileSync(WHITELIST_FILE, JSON.stringify(data, null, 2));
    }

    function readAccess() {
        try { return JSON.parse(fs.readFileSync(ACCESS_FILE, 'utf8')); }
        catch { return { guilds: [] }; }
    }
    function writeAccess(data) {
        fs.writeFileSync(ACCESS_FILE, JSON.stringify(data, null, 2));
    }

    app.use('/api/wallets', require('./api/wallets'));
    app.use('/api/transactions', require('./api/transactions'));
    app.use('/api/users', require('./api/users'));

    // ── Whitelist API ──
    app.get('/api/whitelist', (req, res) => {
        if (!req.user || !['owner', 'admin'].includes(req.user.dashboardRole)) return res.status(403).json({ error: 'Unauthorized' });
        res.json(readWhitelist());
    });

    app.post('/api/whitelist', (req, res) => {
        if (!req.user || !['owner', 'admin'].includes(req.user.dashboardRole)) return res.status(403).json({ error: 'Unauthorized' });
        const { userId } = req.body;
        if (!userId) return res.status(400).json({ error: 'User ID required' });
        const data = readWhitelist();
        if (!data.users.find(u => u.userId === userId)) {
            data.users.push({ userId, addedBy: req.user.username, addedAt: new Date().toISOString() });
            writeWhitelist(data);
        }
        res.json({ success: true });
    });

    app.delete('/api/whitelist/:id', (req, res) => {
        if (!req.user || !['owner', 'admin'].includes(req.user.dashboardRole)) return res.status(403).json({ error: 'Unauthorized' });
        const data = readWhitelist();
        data.users = data.users.filter(u => u.userId !== req.params.id);
        writeWhitelist(data);
        res.json({ success: true });
    });

    // ── Server Access API ──
    app.get('/api/authorized-guilds', async (req, res) => {
        if (!req.user || !['owner', 'admin'].includes(req.user.dashboardRole)) return res.status(403).json({ error: 'Unauthorized' });
        const data = readAccess();
        const guilds = await Promise.all((data.guilds || []).map(async g => {
            const guild = client.guilds.cache.get(g.guildId) || await client.guilds.fetch(g.guildId).catch(() => null);
            return {
                ...g,
                name: guild?.name || 'Unknown Server',
                icon: guild?.iconURL() || 'https://cdn.discordapp.com/embed/avatars/0.png'
            };
        }));
        res.json({ guilds });
    });

    app.get('/api/guild-details/:id', async (req, res) => {
        if (!req.user || !['owner', 'admin'].includes(req.user.dashboardRole)) return res.status(403).json({ error: 'Unauthorized' });
        try {
            const guild = client.guilds.cache.get(req.params.id) || await client.guilds.fetch(req.params.id).catch(() => null);
            if (!guild) return res.status(404).json({ error: 'Guild not found by Bot' });
            res.json({
                id: guild.id,
                name: guild.name,
                icon: guild.iconURL() || 'https://cdn.discordapp.com/embed/avatars/0.png',
                memberCount: guild.memberCount
            });
        } catch (e) {
            res.status(500).json({ error: e.message });
        }
    });

    app.post('/api/authorized-guilds', (req, res) => {
        if (!req.user || !['owner', 'admin'].includes(req.user.dashboardRole)) return res.status(403).json({ error: 'Unauthorized' });
        const { guildId, roles } = req.body;
        if (!guildId) return res.status(400).json({ error: 'Guild ID required' });
        const data = readAccess();
        const existing = data.guilds.find(g => g.guildId === guildId);
        if (existing) {
            existing.roles = roles || [];
        } else {
            data.guilds.push({ guildId, roles: roles || [], addedBy: req.user.username, addedAt: new Date().toISOString() });
        }
        writeAccess(data);
        res.json({ success: true });
    });

    app.delete('/api/authorized-guilds/:id', (req, res) => {
        if (!req.user || !['owner', 'admin'].includes(req.user.dashboardRole)) return res.status(403).json({ error: 'Unauthorized' });
        const data = readAccess();
        data.guilds = data.guilds.filter(g => g.guildId !== req.params.id);
        writeAccess(data);
        res.json({ success: true });
    });

    io.on('connection', (socket) => {
        console.log(color.cyan('[DASHBOARD] New WebSocket connection'));
    });
    client.on('log', (data) => io.emit('log', data));
    client.on('payment_update', (data) => io.emit('payment_update', data));

    function page(title, body) {
        return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8"/>
    <meta name="viewport" content="width=device-width,initial-scale=1"/>
    <title>${title} | BlockCode Bot Dashboard</title>
    <link rel="preconnect" href="https://fonts.googleapis.com"/>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;900&display=swap" rel="stylesheet"/>
    <style>
      *{margin:0;padding:0;box-sizing:border-box}
      body{font-family:'Inter',sans-serif;background:#0a0a14;color:#e2e8f0;min-height:100vh}
      .navbar{background:rgba(10,10,20,.95);border-bottom:1px solid rgba(255,255,255,.08);padding:1rem 2rem;display:flex;align-items:center;justify-content:space-between;position:sticky;top:0;z-index:100;backdrop-filter:blur(12px)}
      .logo{font-size:1.2rem;font-weight:900;background:linear-gradient(135deg,#818cf8,#a78bfa);-webkit-background-clip:text;-webkit-text-fill-color:transparent}
      .nav-links{display:flex;gap:1.5rem;align-items:center}
      .nav-links a{color:#94a3b8;text-decoration:none;font-weight:600;transition:color .2s}
      .nav-links a:hover{color:#fff}
      .btn{display:inline-flex;align-items:center;gap:.5rem;padding:.6rem 1.4rem;border-radius:10px;font-weight:700;font-size:.9rem;text-decoration:none;transition:all .2s;border:none;cursor:pointer}
      .btn-primary{background:linear-gradient(135deg,#6366f1,#8b5cf6);color:#fff}
      .btn-primary:hover{opacity:.85;transform:translateY(-1px)}
      .btn-danger{background:#ef4444;color:#fff}
      .container{max-width:1200px;margin:0 auto;padding:2rem}
      .hero{text-align:center;padding:5rem 2rem 3rem}
      .hero h1{font-size:4rem;font-weight:900;line-height:1.1;margin-bottom:1.5rem}
      .hero h1 span{background:linear-gradient(135deg,#818cf8,#a78bfa,#ec4899);-webkit-background-clip:text;-webkit-text-fill-color:transparent}
      .hero p{color:#64748b;font-size:1.2rem;margin-bottom:2.5rem;max-width:540px;margin-left:auto;margin-right:auto}
      .card{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);border-radius:16px;padding:1.5rem;margin-bottom:1rem}
      .card-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:1.2rem;margin-bottom:2rem}
      .stat-card{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);border-radius:16px;padding:1.8rem;text-align:center}
      .stat-num{font-size:2.5rem;font-weight:900;background:linear-gradient(135deg,#818cf8,#a78bfa);-webkit-background-clip:text;-webkit-text-fill-color:transparent}
      .stat-label{color:#64748b;font-size:.9rem;margin-top:.3rem}
      .badge{display:inline-block;padding:.25rem .6rem;border-radius:6px;font-size:.75rem;font-weight:700}
      .badge-green{background:rgba(34,197,94,.1);color:#22c55e}
      .badge-yellow{background:rgba(234,179,8,.1);color:#eab308}
      .badge-red{background:rgba(239,68,68,.1);color:#ef4444}
      table{width:100%;border-collapse:collapse}
      th{text-align:left;padding:.75rem 1rem;color:#64748b;font-size:.82rem;text-transform:uppercase;letter-spacing:.05em;border-bottom:1px solid rgba(255,255,255,.06)}
      td{padding:.85rem 1rem;border-bottom:1px solid rgba(255,255,255,.04);font-size:.9rem}
      tr:hover td{background:rgba(255,255,255,.02)}
      h2{font-size:1.4rem;font-weight:700;margin-bottom:1rem}
      .section{margin-bottom:2.5rem}
      .pills{display:flex;gap:.5rem;flex-wrap:wrap;margin-bottom:1.5rem}
      .pill{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);border-radius:999px;padding:.4rem 1rem;font-size:.85rem;cursor:pointer}
      .pill.active{background:rgba(99,102,241,.2);border-color:#6366f1;color:#818cf8}
      .input-group{display:flex;flex-direction:column;gap:.5rem;margin-bottom:1rem}
      .input-group label{font-size:.8rem;color:#64748b;font-weight:600}
      input,select,textarea{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);padding:.6rem 1rem;border-radius:10px;color:#fff;font-family:inherit;font-size:0.9rem}
      input:focus{outline:none;border-color:#6366f1;background:rgba(255,255,255,.08)}
      .guild-item{display:flex;align-items:center;padding:1rem;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.06);border-radius:12px;margin-bottom:.8rem;transition:all 0.2s}
      .guild-item:hover{border-color:rgba(255,255,255,.15);background:rgba(255,255,255,.05)}
      .guild-icon{width:48px;height:48px;border-radius:12px;background:#334155;margin-right:1rem}
      .guild-info{flex:1}
      .guild-name{font-weight:700;font-size:1rem;margin-bottom:.1rem}
      .guild-meta{font-size:.75rem;color:#64748b}
      @media(max-width:768px){.hero h1{font-size:2.5rem}.card-grid{grid-template-columns:1fr}}
    </style>
</head>
<body>
<nav class="navbar">
    <span class="logo">⚡ BlockCode</span>
    <div class="nav-links">
        <a href="/">Home</a>
        <a href="/dashboard">Dashboard</a>
        <a href="/api/auth/logout" class="btn btn-danger">Logout</a>
    </div>
</nav>
${body}
<script src="/socket.io/socket.io.js"></script>
<script>const socket=window.io?io():null;</script>
</body></html>`;
    }

    app.get('/', (req, res) => {
        if (req.user) return res.redirect('/dashboard');
        res.send(page('Welcome', `
        <div class="hero">
            <h1>The Ultimate<br/><span>Payment Dashboard</span></h1>
            <p>Manage UPI & Litecoin transactions, track wallets, and monitor real-time payments — all in one place.</p>
            <a href="/api/auth/discord" class="btn btn-primary" style="font-size:1.1rem;padding:.8rem 2rem">
                🚀 Login with Discord
            </a>
        </div>
        <div class="container">
            <div class="card-grid">
                <div class="stat-card"><div class="stat-num">⚡</div><div class="stat-label">Instant LTC Verification</div></div>
                <div class="stat-card"><div class="stat-num">🛡️</div><div class="stat-label">No Private Keys Required</div></div>
                <div class="stat-card"><div class="stat-num">📊</div><div class="stat-label">Real-Time Blockchain Tracking</div></div>
            </div>
        </div>`));
    });

    app.get('/dashboard', async (req, res) => {
        if (!req.user) return res.redirect('/');
        try {
            const [wallets, txs, users] = await Promise.all([
                Wallet.count(),
                Transaction.count(),
                User.count()
            ]);
            const recentTxs = await Transaction.findAll({
                order: [['createdAt', 'DESC']],
                limit: 10
            });

            const rows = recentTxs.map(tx => {
                const badge = tx.status === 'confirmed' ? 'badge-green' : tx.status === 'pending' ? 'badge-yellow' : 'badge-red';
                const explorer = tx.type === 'ltc' && tx.hash
                    ? `<a href="https://blockchair.com/litecoin/transaction/${tx.hash}" target="_blank" style="color:#818cf8">View ↗</a>`
                    : '—';
                return `<tr>
                    <td><code style="color:#a78bfa">${(tx.transactionId || '').substr(0, 20)}</code></td>
                    <td><span class="badge badge-${tx.type === 'ltc' ? 'green' : 'yellow'}">${(tx.type || '').toUpperCase()}</span></td>
                    <td>${tx.amount || 0} ${(tx.currency || '').toUpperCase()}</td>
                    <td><span class="badge ${badge}">${(tx.status || 'unknown').toUpperCase()}</span></td>
                    <td>${new Date(tx.createdAt).toLocaleString()}</td>
                    <td>${explorer}</td>
                </tr>`;
            }).join('');

            const whitelistData = readWhitelist();
            const whitelistHtml = whitelistData.users.map(w => `
                <div class="pill" style="display:flex;align-items:center;gap:0.5rem;margin-bottom:0.5rem">
                    <code>${w.userId}</code>
                    <span style="color:#64748b;font-size:0.7rem">By ${w.addedBy || 'System'}</span>
                    <button onclick="removeWhitelisted('${w.userId}')" style="background:none;border:none;color:#ef4444;cursor:pointer;font-weight:900">×</button>
                </div>
            `).join('') || '<p style="color:#64748b">No whitelisted users yet.</p>';

            const isAdmin = ['owner', 'admin'].includes(req.user.dashboardRole);
            const isOwner = req.user.dashboardRole === 'owner';

            const ac = config.Access_Control || {};
            const publicMode = ac.Public_Mode ? '<span class="badge badge-green">ENABLED</span>' : '<span class="badge badge-red">DISABLED</span>';
            const serverConfigs = ac.Server_Config || {};
            const guilds = client.guilds.cache.map(g => {
                const configExist = serverConfigs[g.id] ? '✅ Configured' : '❌ No Config';
                const rolesData = serverConfigs[g.id]?.Authorized_Roles?.join(', ') || 'None';
                return `<tr>
                    <td>${g.name}</td>
                    <td><code>${g.id}</code></td>
                    <td>${configExist}</td>
                    <td><small>${rolesData}</small></td>
                </tr>`;
            }).join('');

            const adminSection = isAdmin ? `
            <div class="section" style="margin-top:2rem">
                <div class="card" style="border-left:4px solid #8b5cf6">
                    <h2>🛡️ Security & Access</h2>
                    <p style="color:#64748b;margin-bottom:1rem">Control who can use your bot and which servers are authorized for premium features.</p>
                </div>
            </div>
            <div class="card-grid">
                <div class="card" style="grid-column: span 1">
                    <h2>🔐 Member Whitelist</h2>
                    <p style="color:#64748b;margin-bottom:1.5rem;font-size:0.85rem">Authorized individuals who get full access everywhere.</p>
                    <div style="display:flex;gap:.5rem;margin-bottom:1.5rem">
                        <input type="text" id="whitelistId" placeholder="Discord User ID" style="flex:1"/>
                        <button onclick="addWhitelisted()" class="btn btn-primary">Add</button>
                    </div>
                    <div class="pills" style="max-height:250px;overflow-y:auto;display:block">
                        ${whitelistHtml}
                    </div>
                </div>
                <div class="card" style="grid-column: span 1">
                    <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:1rem">
                        <div>
                            <h2>🌐 Managed Servers</h2>
                            <p style="color:#64748b;font-size:0.85rem">Authorized servers for premium command use.</p>
                        </div>
                        <button onclick="showAddServer()" class="btn btn-primary" style="padding:.4rem 1rem;font-size:.8rem">+ Add New</button>
                    </div>
                    
                    <div id="guildList" style="max-height:300px;overflow-y:auto">
                        <p style="text-align:center;padding:2rem;color:#64748b">Loading servers...</p>
                    </div>

                    <!-- Add Server Modal-like Section -->
                    <div id="addServerForm" style="display:none;margin-top:2rem;padding:1.5rem;background:rgba(99,102,241,.05);border-radius:12px;border:1px dashed #6366f1">
                        <h3 style="font-size:1rem;margin-bottom:1rem">Authorize New Server</h3>
                        <div class="input-group">
                            <label>Server ID</label>
                            <input type="text" id="newGuildId" placeholder="Paste Guild ID" oninput="debounceFetchDetails(this.value)"/>
                        </div>
                        <div id="guildPreview" style="display:none;margin-bottom:1rem"></div>
                        <div class="input-group">
                            <label>Authorized Role IDs (Comma separated)</label>
                            <input type="text" id="newGuildRoles" placeholder="123456789, 987654321"/>
                        </div>
                        <div style="display:flex;gap:.5rem;margin-top:1rem">
                            <button onclick="saveNewServer()" class="btn btn-primary" style="flex:1">Authorize Server</button>
                            <button onclick="hideAddServer()" class="btn" style="background:rgba(255,255,255,.05)">Cancel</button>
                        </div>
                    </div>
                </div>
            </div>` : '';

            res.send(page('Dashboard', `
            <div class="container">
                <h2 style="margin-top:2rem">👋 Welcome, <span style="color:#818cf8">${req.user.username}</span> <span class="badge ${isOwner ? 'badge-red' : isAdmin ? 'badge-green' : 'badge-yellow'}" style="margin-left:.5rem">${req.user.dashboardRole.toUpperCase()}</span></h2>
                
                <div class="card-grid" style="margin-top:1.5rem">
                    <div class="stat-card"><div class="stat-num">${wallets}</div><div class="stat-label">Tracked Wallets</div></div>
                    <div class="stat-card"><div class="stat-num">${txs}</div><div class="stat-label">Total Transactions</div></div>
                    <div class="stat-card"><div class="stat-num">${users}</div><div class="stat-label">Registered Users</div></div>
                </div>

                ${adminSection}

                <div class="section">
                    <div class="card">
                        <h2>📋 Recent Transactions</h2>
                        <div style="overflow-x:auto">
                        <table>
                            <thead><tr>
                                <th>ID</th><th>Type</th><th>Amount</th><th>Status</th><th>Date</th><th>Explorer</th>
                            </tr></thead>
                            <tbody>${rows || '<tr><td colspan="6" style="text-align:center;color:#64748b;padding:2rem">No transactions yet</td></tr>'}</tbody>
                        </table>
                        </div>
                    </div>
                </div>
                <div class="card" style="border-color:rgba(99,102,241,.3)">
                    <h2>⚡ Real-Time Feed</h2>
                    <div id="feed" style="color:#64748b;font-size:.9rem;max-height:200px;overflow-y:auto">Waiting for new payments...</div>
                </div>
            </div>
            <script>
                if(window.socket){
                    socket.on('payment_update', function (d) {
                        var feed = document.getElementById('feed');
                        var div = document.createElement('div');
                        div.style.cssText = 'padding:.5rem;border-radius:8px;margin:.25rem 0;background:rgba(34,197,94,.08);border:1px solid rgba(34,197,94,.2)';
                        div.innerHTML = '✅ <strong>' + d.transactionId + '</strong> — ' + d.status + ' (' + d.amount + ' ' + d.currency + ')';
                        feed.prepend(div);

                        var table = document.querySelector('tbody');
                        if (table && d.type) {
                            var row = table.insertRow(0);
                            row.style.background = 'rgba(34,197,94,.05)';
                            var explorer = d.type === 'ltc' && d.hash ? '<a href="https://blockchair.com/litecoin/transaction/'+d.hash+'" target="_blank" style="color:#818cf8">View ↗</a>' : '—';
                            row.innerHTML = '<td><code style="color:#a78bfa">'+(d.transactionId || "").substr(0,20)+'</code></td>' +
                                            '<td><span class="badge badge-'+(d.type === "ltc" ? "green" : "yellow")+'">'+d.type.toUpperCase()+'</span></td>' +
                                            '<td>'+d.amount+' '+d.currency.toUpperCase()+'</td>' +
                                            '<td><span class="badge badge-green">'+d.status.toUpperCase()+'</span></td>' +
                                            '<td>'+new Date().toLocaleString()+'</td>' +
                                            '<td>'+explorer+'</td>';
                            if (table.rows.length > 11) table.deleteRow(11);
                        }
                    });
                }

                async function addWhitelisted() {
                    const userId = document.getElementById('whitelistId').value;
                    if(!userId) return alert('Enter a User ID');
                    const res = await fetch('/api/whitelist', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ userId })
                    });
                    if(res.ok) window.location.reload();
                    else alert('Failed to add');
                }

                async function removeWhitelisted(id) {
                    if(!confirm('Remove user?')) return;
                    const res = await fetch('/api/whitelist/' + id, { method: 'DELETE' });
                    if(res.ok) window.location.reload();
                    else alert('Failed to remove');
                }

                // Server Access logic
                let fetchTimer;
                function showAddServer() { document.getElementById('addServerForm').style.display = 'block'; }
                function hideAddServer() { document.getElementById('addServerForm').style.display = 'none'; }

                function debounceFetchDetails(id) {
                    clearTimeout(fetchTimer);
                    if(id.length < 17) return;
                    fetchTimer = setTimeout(async () => {
                        const preview = document.getElementById('guildPreview');
                        try {
                            const res = await fetch('/api/guild-details/' + id);
                            if(res.ok) {
                                const g = await res.json();
                                preview.innerHTML = '<div class="guild-item" style="margin-top:0.5rem;border-style:solid;background:rgba(34,197,94,.05)">' + 
                                        '<img src="' + g.icon + '" class="guild-icon"/>' + 
                                        '<div class="guild-info">' + 
                                            '<div class="guild-name">' + g.name + '</div>' + 
                                            '<div class="guild-meta">' + g.memberCount + ' members Found</div>' + 
                                        '</div>' + 
                                    '</div>';
                                preview.style.display = 'block';
                            } else {
                                preview.innerHTML = '<p style="color:#ef4444;font-size:0.8rem">⚠️ Bot is not in this server or ID is invalid</p>';
                                preview.style.display = 'block';
                            }
                        } catch(e) { preview.style.display = 'none'; }
                    }, 500);
                }

                async function saveNewServer() {
                    const guildId = document.getElementById('newGuildId').value;
                    const roleText = document.getElementById('newGuildRoles').value;
                    if(!guildId) return;
                    const roles = roleText.split(',').map(s => s.trim()).filter(s => s);
                    
                    const res = await fetch('/api/authorized-guilds', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ guildId, roles })
                    });
                    if(res.ok) {
                        hideAddServer();
                        loadGuilds();
                        document.getElementById('newGuildId').value = '';
                        document.getElementById('newGuildRoles').value = '';
                        document.getElementById('guildPreview').style.display = 'none';
                    } else alert('Error saving');
                }

                async function loadGuilds() {
                    const container = document.getElementById('guildList');
                    try {
                        const res = await fetch('/api/authorized-guilds');
                        const data = await res.json();
                        if(!data.guilds || data.guilds.length === 0) {
                            container.innerHTML = '<p style="text-align:center;padding:2rem;color:#64748b">No servers authorized via dashboard.</p>';
                            return;
                        }
                        container.innerHTML = data.guilds.map(g => 
                            '<div class="guild-item">' + 
                                '<img src="' + g.icon + '" class="guild-icon"/>' + 
                                '<div class="guild-info">' + 
                                    '<div class="guild-name">' + g.name + '</div>' + 
                                    '<div class="guild-meta">ID: ' + g.guildId + ' | Roles: ' + (g.roles.length || 0) + '</div>' + 
                                '</div>' + 
                                '<button onclick="deleteGuild(\\'' + g.guildId + '\\')" style="background:none;border:none;color:#ef4444;cursor:pointer">Remove</button>' + 
                            '</div>'
                        ).join('');
                    } catch(e) { container.innerHTML = 'Error loading list'; }
                }

                async function deleteGuild(id) {
                    if(!confirm('De-authorize this server?')) return;
                    const res = await fetch('/api/authorized-guilds/' + id, { method: 'DELETE' });
                    if(res.ok) loadGuilds();
                }

                if(document.getElementById('guildList')) loadGuilds();
            </script>
            `));
        } catch (err) {
            console.error('[DASHBOARD] Error loading dashboard:', err.message);
            res.status(500).send(page('Error', '<div class="container" style="padding:4rem;text-align:center"><h2>⚠️ Error loading data</h2><p style="color:#64748b;margin-top:1rem">' + err.message + '</p></div>'));
        }
    });

    let serverInstance = server;
    let protocol = 'http';
    const sslPath = path.join(__dirname, '../../');
    const hasSSL = fs.existsSync(path.join(sslPath, 'fullchain.pem')) && fs.existsSync(path.join(sslPath, 'privkey.pem'));

    if (hasSSL) {
        const options = {
            cert: fs.readFileSync(path.join(sslPath, 'fullchain.pem')),
            key: fs.readFileSync(path.join(sslPath, 'privkey.pem'))
        };
        serverInstance = https.createServer(options, app);
        protocol = 'https';
        io.attach(serverInstance);
        console.log(color.white(`[SSL] Certificates detected. Enabling HTTPS...`));
    }

    serverInstance.listen(port, () => {
        const displayUrl = dash.CallbackURL
            ? dash.CallbackURL.replace('/api/auth/callback', '')
            : `${protocol}://localhost:${port}`;
        console.log(color.green(`[DASHBOARD] Running on port ${port} → ${displayUrl}`));
        console.log(color.blue('[INFO] Dashboard Powered by BlockCode Development'));
    });

    client.dashboard = { app, server: serverInstance, io };
};
