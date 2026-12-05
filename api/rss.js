export default async function handler(req, res) {
    if (req.method !== 'GET') {
        return res.status(405).json({ error: 'Method Not Allowed' });
    }

    const rawUrl = req.query?.url || new URL(req.url, 'http://localhost').searchParams.get('url');
    if (!rawUrl) {
        return res.status(400).json({ error: 'Missing url parameter' });
    }

    let target;
    try {
        target = new URL(rawUrl);
        if (target.protocol !== 'http:' && target.protocol !== 'https:') {
            return res.status(400).json({ error: 'Invalid protocol' });
        }
    } catch {
        return res.status(400).json({ error: 'Invalid url parameter' });
    }

    try {
        const upstream = await fetch(target.toString(), {
            headers: {
                'User-Agent': 'Mozilla/5.0 (compatible; GFSNewsBot/1.0)',
                'Accept': 'application/rss+xml, application/atom+xml, application/xml, text/xml, */*'
            },
            signal: AbortSignal.timeout(6000)
        });

        if (!upstream.ok) {
            return res.status(upstream.status).json({ error: `Upstream returned ${upstream.status}` });
        }

        const xml = await upstream.text();
        res.setHeader('Content-Type', 'application/xml; charset=utf-8');
        res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=120');
        res.status(200).send(xml);
    } catch (error) {
        res.status(502).json({ error: error.message || 'Failed to fetch RSS feed' });
    }
}
