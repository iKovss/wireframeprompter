// Слайдер сравнения тем (слева светлая, справа тёмная) + переключение слайдов.
// Сепаратор по центру: перетаскивание меняет clip-path верхнего слоя.
;(function () {
  document.querySelectorAll('[data-compare]').forEach(function (root) {
    var top = root.querySelector('.compare-top')
    var handle = root.querySelector('.compare-handle')
    var percent = 50

    function set(value) {
      percent = Math.max(0, Math.min(100, value))
      top.style.clipPath = 'inset(0 ' + (100 - percent) + '% 0 0)'
      handle.style.left = percent + '%'
      handle.setAttribute('aria-valuenow', String(Math.round(percent)))
    }

    function fromEvent(event) {
      var rect = root.getBoundingClientRect()
      set(((event.clientX - rect.left) / rect.width) * 100)
    }

    root.addEventListener('pointerdown', function (event) {
      event.preventDefault()
      root.setPointerCapture(event.pointerId)
      fromEvent(event)
      var move = function (e) { fromEvent(e) }
      var up = function () {
        root.removeEventListener('pointermove', move)
        root.removeEventListener('pointerup', up)
      }
      root.addEventListener('pointermove', move)
      root.addEventListener('pointerup', up)
    })

    handle.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowLeft') { event.preventDefault(); set(percent - 5) }
      else if (event.key === 'ArrowRight') { event.preventDefault(); set(percent + 5) }
      else if (event.key === 'Home') { event.preventDefault(); set(0) }
      else if (event.key === 'End') { event.preventDefault(); set(100) }
    })

    set(50)
  })

  var tabs = document.querySelectorAll('[data-slide]')
  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      tabs.forEach(function (other) {
        var active = other === tab
        other.classList.toggle('active', active)
        other.setAttribute('aria-selected', active ? 'true' : 'false')
      })
      document.querySelectorAll('.compare-slide').forEach(function (slide) {
        slide.hidden = slide.getAttribute('data-slide-id') !== tab.getAttribute('data-slide')
      })
    })
  })
})()
