const { put, get } = require('@vercel/blob');
const PATH = 'opusmeds/yair-checklist.json';

async function read() {
  const r = await get(PATH, { access: 'private' });
  if (!r || r.statusCode !== 200) return {};
  const txt = await new Response(r.stream).text();
  try { return JSON.parse(txt); } catch (e) { return {}; }
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    let data = await read();
    if (req.method === 'POST') {
      const inc = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
      let n = 0;
      for (const [k, o] of Object.entries(inc)) {
        if (!/^([pkf][cr]\d{1,2}|more)$/.test(k) || !o || typeof o.t !== 'number') continue;
        const v = typeof o.v === 'boolean' ? o.v : String(o.v ?? '').slice(0, 2000);
        if (!data[k] || o.t > data[k].t) data[k] = { v, t: o.t };
        if (++n > 40) break;
      }
      await put(PATH, JSON.stringify(data), {
        access: 'private', addRandomSuffix: false, allowOverwrite: true,
        contentType: 'application/json',
      });
    } else if (req.method !== 'GET') {
      return res.status(405).json({ error: 'method' });
    }
    res.status(200).json({ data });
  } catch (e) {
    res.status(500).json({ error: 'store', msg: String(e && e.message || e).slice(0, 160) });
  }
};
