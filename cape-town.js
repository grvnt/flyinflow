// Fills the Cape Town page from FlowDeck: prices and deposits from the programmes, the rest from Settings, Flying sites.
(() => {
  const $ = (id) => document.getElementById(id), https = (u) => (/^https:\/\/\S+$/.test(u || '') ? u : '')
  const bar = $('bar'), hero = document.querySelector('.hero .go')
  const showBar = () => bar.classList.toggle('show', hero.getBoundingClientRect().bottom < 0)
  addEventListener('scroll', showBar, { passive: true }); showBar()

  const price = (label, n) => `<div><dt>${label}</dt><dd class="measure">${esc(zar(n))}</dd></div>`
  function card(p, line, points, more) {
    const local = p.price_local_from != null ? price('With a local SAHPA licence', p.price_local_from) : ''
    return `<article class="pc prog">
      <div class="pc-photo"><img src="${esc(photo(p))}" alt="" loading="lazy" /></div>
      <div class="pc-body"><h3>${esc(p.name)}</h3><p class="pc-line">${line}</p>
        ${p.price_from == null ? '<p>Price on request</p>' : `<dl class="money">${price(p.per_day ? 'Per pilot, a day' : 'Per pilot', p.price_from)}${local}${more}</dl>`}
        <ul>${points.filter(Boolean).map((t) => `<li>${t}</li>`).join('')}</ul>
        <div class="acts"><a class="btn" href="${esc(applyUrl(p))}">Apply</a><a class="link" href="/birdmen-programmes/${encodeURIComponent(p.slug)}">More info</a></div>
      </div></article>`
  }

  fetch(`${FEED}?page=cape-town`).then((r) => { if (!r.ok) throw new Error('not loaded'); return r.json() }).then(({ programmes = [], page }) => {
    const find = (slug) => programmes.find((p) => p.slug === slug), day = find('day-guiding'), tour = find('cape-local-tour')
    if (day) {
      const far = String(day.included || '').split('\n').find((l) => /R\s?\d+ per km/i.test(l))
      const rate = far && /R\s?(\d+) per km/i.exec(far)
      if (rate) $('beyond').textContent = `After that, the group shares R ${rate[1]} for each extra km.`
    }
    const group = tour && tour.group ? (tour.group_min && tour.group_min < tour.group ? `${tour.group_min} to ${tour.group} pilots` : `Up to ${tour.group} pilots`) : ''
    const cards = [
      day && card(day, 'One day at a time. Book one day or several.', ['Guide and driver', 'Up to 300 km of driving', day.group ? `Up to ${day.group} pilots` : ''], ''),
      tour && card(tour, `${tour.days > 1 ? `${tour.days} guiding days` : 'A set of guiding days'} with the same group.`, [
        group, tour.deposit ? 'The deposit holds your dates. You pay the balance before the tour.' : '',
        day && day.price_from != null ? `Extra days at the day rate, ${esc(zar(day.price_from))}` : 'Extra days at the day rate',
        'Transport included if you stay near Table View', 'Airport pickup and accommodation on request'], tour.deposit ? price('Deposit', tour.deposit) : ''),
    ].filter(Boolean)
    $('cards').innerHTML = cards.join('') || '<p class="msg">Prices are not online at the moment. Please send us a message.</p>'
    if (!page) return
    if (https(page.photo)) $('heroPhoto').style.backgroundImage = `url('${sized(page.photo, innerWidth > 800 ? 'l' : 'm')}')`
    for (const s of page.sites || []) {
      const el = $(s.id); if (!el) continue
      el.querySelector('h3').textContent = s.name; if (s.text) el.querySelector('.pc-line').textContent = s.text
      for (const k of ['wind', 'style', 'level']) if (s[k]) el.querySelector(`[data-f=${k}]`).textContent = s[k]
      if (https(s.photo)) el.querySelector('.pc-photo').innerHTML = `<img src="${esc(sized(s.photo, 'm'))}" alt="${esc(s.alt)}" loading="lazy" />`
    }
    if (page.min_level) $('minLevel').textContent = page.min_level
    if (page.other_activity) $('activity').textContent = page.other_activity
    if (page.stay) $('stay').textContent = page.stay
  }).catch(() => { $('cards').innerHTML = '<p class="msg">The prices did not load. Please reload the page, or <a href="/birdmen-programmes">see all programmes</a>.</p>' })
})()
