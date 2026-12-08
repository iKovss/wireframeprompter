// Тема лендинга: по умолчанию — системная (prefers-color-scheme),
// кнопка переключает явно и запоминает выбор в localStorage.
;(function () {
  var KEY = 'wfp-landing-theme'
  var root = document.documentElement
  var stored = null
  try { stored = localStorage.getItem(KEY) } catch (e) {}
  if (stored === 'light' || stored === 'dark') root.dataset.theme = stored

  window.toggleLandingTheme = function () {
    var dark = window.matchMedia('(prefers-color-scheme: dark)').matches
    var current = root.dataset.theme || (dark ? 'dark' : 'light')
    var next = current === 'dark' ? 'light' : 'dark'
    root.dataset.theme = next
    try { localStorage.setItem(KEY, next) } catch (e) {}
  }
})()
