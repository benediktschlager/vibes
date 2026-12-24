if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js')
    .then(() => navigator.serviceWorker.ready)
    .then(() => {
      const status = document.createElement('small')
      status.style.cssText = 'display:block;text-align:center;padding:8px 0 20px;font:13px system-ui;opacity:.8'
      const update = () => {
        const lang = document.documentElement.lang
        status.textContent = '✓ ' + (lang.startsWith('en') ? 'Available offline' :
          lang.startsWith('fr') ? 'Disponible hors ligne' :
          lang === 'nds' ? 'Ok offline to bruken' : 'Offline verfügbar')
      }
      update()
      new MutationObserver(update).observe(document.documentElement, {attributeFilter:['lang']})
      document.body.append(status)
    })
    .catch(error => console.warn('Offline cache unavailable', error))
}
