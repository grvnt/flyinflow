// Serves a programme page with its own name, line and photo in the <head>, so a shared link shows them.
// WhatsApp and other link previews do not run scripts, so programmes.js cannot do this for them.
// If the list of programmes cannot be read, the page goes out as it is and fills itself in as before.
const fs = require('node:fs')
const path = require('node:path')

const FEED = 'https://uhfcvyfvmxjykbvlefbp.supabase.co/functions/v1/programmes'
const SITE = 'https://flyinflow.com'
const esc = (s) => String(s).replace(/\s+/g, ' ').trim().replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

function head(html, p) {
  const title = esc(`${p.name} | Birdmen Paragliding`)
  const image = /^https:\/\/[^\s"'<>]+$/.test(p.photo_url || '') ? p.photo_url : `${SITE}/birdmen-day-trips-hero.jpg`
  const tags = [
    '<meta property="og:type" content="website" />',
    `<meta property="og:url" content="${SITE}/birdmen-programmes/${encodeURIComponent(p.slug)}" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:image" content="${esc(image)}" />`,
    '<meta name="twitter:card" content="summary_large_image" />',
  ]
  let out = html.replace(/<title>[^<]*<\/title>/, () => `<title>${title}</title>`)
  if (p.tagline) {
    out = out.replace(/<meta name="description" content="[^"]*" \/>/, () => `<meta name="description" content="${esc(p.tagline)}" />`)
    tags.push(`<meta property="og:description" content="${esc(p.tagline)}" />`)
  }
  return out.replace('</head>', () => `${tags.join('\n')}\n</head>`)
}

module.exports = async (req, res) => {
  const html = fs.readFileSync(path.join(process.cwd(), 'birdmen-programmes', 'programme.html'), 'utf8')
  const slug = new URL(req.url, SITE).searchParams.get('slug') || ''
  let page = html, cache = 'no-store' // the plain page is never kept, or one slow moment would stay in link previews
  try {
    const feed = await fetch(FEED, { signal: AbortSignal.timeout(6000) })
    if (feed.ok) {
      const p = ((await feed.json()).programmes || []).find((g) => g.slug === slug)
      if (p && p.name) { page = head(html, p); cache = 'public, max-age=0, s-maxage=300, stale-while-revalidate=86400' }
    }
  } catch { /* the page goes out as it is */ }
  res.statusCode = 200
  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  res.setHeader('Cache-Control', cache)
  res.end(page)
}
