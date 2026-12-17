// Reads the public programmes list from FlowDeck and helps the two programme pages draw it.
// The list holds only what staff chose to show: text, photos, public dates, prices and counts of places.
const FEED = 'https://uhfcvyfvmxjykbvlefbp.supabase.co/functions/v1/programmes'
const BOOK = '/book'

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const zar = (n) => 'R ' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
// '2027-01-17' and '2027-01-23' become '17–23 Jan 2027'. Plain text maths, so no time zone can shift the day.
function dateRange(a, b) {
  const [ay, am, ad] = a.split('-').map(Number), [by, bm, bd] = b.split('-').map(Number)
  if (a === b) return `${ad} ${MONTHS[am - 1]} ${ay}`
  if (ay === by && am === bm) return `${ad}–${bd} ${MONTHS[am - 1]} ${ay}`
  if (ay === by) return `${ad} ${MONTHS[am - 1]} – ${bd} ${MONTHS[bm - 1]} ${ay}`
  return `${ad} ${MONTHS[am - 1]} ${ay} – ${bd} ${MONTHS[bm - 1]} ${by}`
}
// The same range in words, with no dash: '17 to 23 Jan 2027'.
function dateWords(a, b) {
  const [ay, am, ad] = a.split('-').map(Number), [by, bm, bd] = b.split('-').map(Number)
  if (a === b) return `${ad} ${MONTHS[am - 1]} ${ay}`
  if (ay === by && am === bm) return `${ad} to ${bd} ${MONTHS[am - 1]} ${ay}`
  if (ay === by) return `${ad} ${MONTHS[am - 1]} to ${bd} ${MONTHS[bm - 1]} ${ay}`
  return `${ad} ${MONTHS[am - 1]} ${ay} to ${bd} ${MONTHS[bm - 1]} ${by}`
}
const priceText = (p) => (p.price_from == null ? 'Price on request' : `${p.dates.length > 1 || p.per_day ? 'From ' : ''}${zar(p.price_from)}${p.per_day ? ' a day' : ''}`)
// Two prices when local pilots pay less: side by side, each with a small label under it. Otherwise the single price line.
const priceHtml = (p) => {
  if (p.price_local_from == null || p.price_from == null) return esc(priceText(p))
  // The full price first; the lower price for pilots with a local licence second.
  return `<span class="ptwo"><span><b>${esc(zar(p.price_from))}</b>${p.per_day ? ' <small>(a day)</small>' : ''}</span><span><b>${esc(zar(p.price_local_from))}</b> <small>(local discount)</small></span></span>`
}
const applyUrl = (p) => `${BOOK}/apply?for=${encodeURIComponent(p.name)}`
// A photo from the media library comes in three sizes: -s (480 px), -m (1100 px) and -l (2000 px wide).
const SIZED = /-(?:s|m|l)\.(webp|jpg)$/
const sized = (url, size) => (SIZED.test(url) ? url.replace(SIZED, `-${size}.$1`) : url)
const photo = (p, size = 'm') => (/^https:\/\/\S+$/.test(p.photo_url) ? sized(p.photo_url, size) : '/birdmen-day-trips-hero.jpg')
const goingText = (n) => (n > 0 ? `${n} pilot${n === 1 ? '' : 's'} going` : '')
// What the main button says: a full next date means the waitlist, no dates means "Interested".
const mainButton = (p) => (!p.dates.length ? 'Interested' : p.dates.every((d) => d.full) ? 'Join the waitlist' : 'Apply')

// Simple formatting for the long text: empty line = new paragraph, "- " lines = a list, **bold**, [words](https://link).
// Our own pages open in the same tab; other websites in a new one.
function inline(t) {
  return esc(t).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g, (_, words, url) => `<a href="${url}"${/^https:\/\/([a-z]+\.)?flyinflow\.com(\/|$)/.test(url) ? '' : ' target="_blank" rel="noopener"'}>${words}</a>`)
}
function rich(text) {
  return String(text ?? '').split(/\n\s*\n/).map((block) => {
    const lines = block.split('\n').filter((l) => l.trim())
    if (!lines.length) return ''
    if (lines.every((l) => /^[-*•]\s+/.test(l))) return `<ul>${lines.map((l) => `<li>${inline(l.replace(/^[-*•]\s+/, ''))}</li>`).join('')}</ul>`
    // Lines inside one paragraph are joined: pasted text often arrives wrapped mid-sentence.
    return `<p>${lines.map((l) => inline(l.trim())).join(' ')}</p>`
  }).join('')
}
const bullets = (text) => `<ul>${String(text ?? '').split('\n').map((l) => l.replace(/^[-*•]\s+/, '').trim()).filter(Boolean).map((l) => `<li>${inline(l)}</li>`).join('')}</ul>`

async function loadProgrammes() {
  const res = await fetch(FEED)
  if (!res.ok) throw new Error('The list did not load')
  return (await res.json()).programmes ?? []
}
// One block for each place on a date, filled for each confirmed pilot. Before the first pilot confirms, the words alone say enough.
function seatBlocks(d) {
  const cap = Number(d.capacity) || 0, n = Math.min(Number(d.going) || 0, cap)
  return n > 0 && cap <= 12 ? `<span class="seats${d.full ? ' full' : ''}" aria-hidden="true">${Array.from({ length: cap }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>` : ''
}
// The coming dates as short lines: the date, then how full it is. `link` adds Apply or Join the waitlist to each.
function dateLines(p, most, link) {
  const rest = p.dates.length - most
  return p.dates.length ? `<ul class="dl${link ? ' acts' : ''}">${p.dates.slice(0, most).map((d) => `<li class="${d.full ? 'full' : ''}"><span class="measure">${esc(dateWords(d.start_date, d.end_date))}</span><span class="dl-state">${seatBlocks(d)}<span class="places${d.full ? ' full' : ''}">${esc(d.places)}</span></span>${link && !d.full ? `<a href="${esc(applyUrl(p))}">Apply now</a>` : ''}</li>`).join('')}</ul>${rest > 0 ? `<p class="dl-more">${link ? '<a href="#dates">' : ''}${rest} more date${rest === 1 ? '' : 's'}${link ? '</a>' : ''}</p>` : ''}` : ''
}

// The hero photo moves at a quarter of the scroll speed. Off on phones and for people who ask for less motion.
(() => {
  const photo = document.querySelector('.hero .hero-photo'), ok = matchMedia('(min-width: 861px) and (prefers-reduced-motion: no-preference)')
  let waiting = false
  const move = () => { waiting = false; photo.style.transform = ok.matches && scrollY < innerHeight ? `translate3d(0, ${Math.round(scrollY * 0.25)}px, 0)` : '' }
  addEventListener('scroll', () => { if (!waiting) { waiting = true; requestAnimationFrame(move) } }, { passive: true })
  ok.addEventListener('change', move)
})()
