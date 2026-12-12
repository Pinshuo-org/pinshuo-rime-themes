// Marks the page as script-capable and applies a saved light/dark choice before first paint. No tracking, no network.
;(function () {
  var root = document.documentElement
  root.classList.add("js")
  try {
    var mode = localStorage.getItem("pinshuo-mode")
    if (mode === "light" || mode === "dark") root.setAttribute("data-mode", mode)
  } catch (error) {
    /* storage can be blocked; the system setting still applies */
  }
})()
