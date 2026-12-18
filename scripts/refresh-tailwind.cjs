// Only the global Tailwind entry needs a fresh PostCSS pass on every build.
module.exports = function refreshTailwind(source) {
  this.cacheable(false)
  return source
}
