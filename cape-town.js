// Fills the Cape Town page from FlowDeck: prices and deposits from the programmes, the rest from Settings (Flying sites, Places to stay).
(() => {
  const $ = (id) => document.getElementById(id), https = (u) => (/^https:\/\/\S+$/.test(u || '') ? u : '')
  const bar = $('bar'), hero = document.querySelector('.hero .go')
  const showBar = () => bar.classList.toggle('show', hero.getBoundingClientRect().bottom < 0)
  addEventListener('scroll', showBar, { passive: true }); showBar()

  const price = (label, n) => `<div><dt>${label}</dt><dd class="measure">${esc(zar(n))}</dd></div>`
  function card(p, line, more) {
    const local = p.price_local_from != null ? price('With a local SAHPA licence', p.price_local_from) : ''
    return `<article class="pc prog">
      <div class="pc-photo"><img src="${esc(photo(p))}" alt="" loading="lazy" /></div>
      <div class="pc-body"><h3>${esc(p.name)}</h3><p class="pc-line">${line}</p>
        ${p.price_from == null ? '<p>Price on request</p>' : `<dl class="money">${price(p.per_day ? 'Per pilot, a day' : 'Per pilot', p.price_from)}${local}${more}</dl>`}
        <div class="acts"><a class="btn" href="${esc(applyUrl(p))}">Apply</a><a class="link" href="/birdmen-programmes/${encodeURIComponent(p.slug)}">More info</a></div>
      </div></article>`
  }

  // The photos, 12 at a time. A site's button, or the site on the map, shows that site's photos only.
  function gallery(sites, photos) {
    const STEP = 12, box = $('shots'), more = $('moreShots'), big = $('big'), name = Object.fromEntries(sites.map((s) => [s.id, s.name]))
    let site = '', most = STEP, at = 0
    const list = () => photos.filter((p) => !site || p.site === site)
    const draw = () => {
      const now = list()
      box.innerHTML = now.slice(0, most).map((p, i) => `<button class="shot" type="button" data-i="${i}" aria-label="Open the photo: ${esc(p.alt)}"><img src="${esc(sized(p.url, 's'))}" srcset="${esc(sized(p.url, 's'))} 480w, ${esc(sized(p.url, 'm'))} 1100w" sizes="(max-width: 860px) 50vw, 25vw" alt="" loading="lazy" /><span>${esc(name[p.site] || '')}</span></button>`).join('') || `<p class="msg">${site ? `Photos of ${esc(name[site] || 'this site')} are coming.` : 'Photos are coming.'}</p>`
      more.hidden = now.length <= most
      for (const b of document.querySelectorAll('#siteFilters [data-site]')) { const on = b.dataset.site === site; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.hidden = !!b.dataset.site && !on && !photos.some((p) => p.site === b.dataset.site) }
    }
    const pick = (id) => { site = id; most = STEP; draw() }
    const open = (i) => { const now = list(), p = now[(at = (i + now.length) % now.length)]; $('bigImg').src = sized(p.url, 'l'); $('bigImg').alt = p.alt; $('bigText').textContent = name[p.site] || ''; if (!big.open) big.showModal() }
    document.addEventListener('click', (e) => {
      const el = e.target.closest('[data-site], .shot, [data-step]'); if (!el) return
      if (el.matches('.shot')) open(Number(el.dataset.i)); else if (el.dataset.step) open(at + Number(el.dataset.step)); else pick(el.dataset.site)
    })
    big.addEventListener('click', (e) => { if (e.target === big) big.close() })
    big.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') open(at + 1); if (e.key === 'ArrowLeft') open(at - 1) })
    more.addEventListener('click', () => { most += STEP; draw() })
    draw()
  }

  fetch(`${FEED}?page=cape-town`).then((r) => { if (!r.ok) throw new Error('not loaded'); return r.json() }).then(({ programmes = [], page }) => {
    const find = (slug) => programmes.find((p) => p.slug === slug), day = find('day-guiding'), tour = find('cape-paragliding-tour') || find('cape-local-tour')
    if (day) {
      const far = String(day.included || '').split('\n').find((l) => /R\s?\d+ per km/i.test(l))
      const rate = far && /R\s?(\d+) per km/i.exec(far)
      if (rate) $('beyond').textContent = `After that, the group shares R ${rate[1]} for each extra km.`
    }
    const group = tour && tour.group ? (tour.group_min && tour.group_min < tour.group ? `${tour.group_min} to ${tour.group} pilots` : `Up to ${tour.group} pilots`) : ''
    const cards = [
      day && card(day, 'One day at a time. Book one day or several.', ''),
      tour && card(tour, `A multi-day package: ${tour.days > 1 ? `${tour.days} guiding days` : 'a set of guiding days'} with the same group.`, tour.deposit ? price('Deposit', tour.deposit) : ''),
    ].filter(Boolean)
    // The lowest pilot level is set per programme in FlowDeck. Day Guiding leads; the tour is used when it has none.
    const level = [day, tour].map((p) => p && Number(p.min_ippi)).find((n) => n >= 3 && n <= 5)
    // "No minimum" is a choice too, so the row goes instead of staying "To be confirmed".
    if (level) $('minLevel').textContent = `IPPI ${level} or higher`; else $('minLevel').closest('dl').hidden = true
    // The details of the package sit in "What is included?", not on the card.
    if (tour) {
      $('tourMore').textContent = [group && `The group is ${group.replace(/^Up to/, 'up to')}.`, tour.deposit ? 'The deposit holds your dates, and you pay the balance before the start.' : '',
        day && day.price_from != null ? `Extra days cost the day rate, ${zar(day.price_from)}.` : 'Extra days cost the day rate.'].filter(Boolean).join(' ')
      $('tourMore').hidden = false
    }
    // Our other programmes, as a short list. Each one opens the programmes page.
    const others = programmes.filter((p) => p !== day && p !== tour && p.slug && p.name)
    if (others.length) {
      $('ways').innerHTML = others.map((p) => `<li><a href="/birdmen-programmes"><img src="${esc(photo(p, 's'))}" alt="" loading="lazy" /><span><b>${esc(p.name)}</b>${p.tagline ? `<small>${esc(p.tagline)}</small>` : ''}</span></a></li>`).join('')
      $('moreWays').hidden = false
    }
    $('cards').innerHTML = cards.join('') || '<p class="msg">Prices are not online at the moment. Please send us a message.</p>'
    if (!page) { gallery([], []); return }
    if (https(page.photo)) $('heroPhoto').style.backgroundImage = `url('${sized(page.photo, innerWidth > 800 ? 'l' : 'm')}')`
    gallery(page.sites || [], (page.photos || []).filter((p) => https(p.url)))
    // Places to stay come from FlowDeck, Settings, Places to stay. With none, the answer is only the line about Table View.
    const stays = (page.stays || []).filter((x) => x && x.name)
    if (stays.length) {
      $('stays').innerHTML = stays.map((x) => `<li>${https(x.url) ? `<a class="link" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.name)}<span class="sr-only"> (opens in a new tab)</span></a>` : `<b>${esc(x.name)}</b>`}${x.area ? `<span>, ${esc(x.area)}</span>` : ''}${x.note ? `<small>${esc(x.note)}</small>` : ''}</li>`).join('')
      $('stays').hidden = false
    }
  }).catch(() => { $('cards').innerHTML = '<p class="msg">The prices did not load. Please reload the page, or <a href="/birdmen-programmes">see all programmes</a>.</p>'; $('shots').innerHTML = '<p class="msg">The photos did not load.</p>' })
})()
