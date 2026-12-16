// On a device that remembers a pilot's own page, the menu link says "My page" and goes straight there.
// The booking pages (/book/...) keep the address under "fd-me". Only a path on this site is ever used.
(() => {
  let page = ''
  try { page = localStorage.getItem('fd-me') || '' } catch { return }
  if (!/^\/book\/me\/[A-Za-z0-9_-]+$/.test(page)) return
  for (const a of document.querySelectorAll('nav a[href="/book/welcome"], .bar a[href="/book/welcome"]')) { a.textContent = 'My page'; a.href = page }
})()
