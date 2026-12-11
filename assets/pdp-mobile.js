/* Sticky Buy Now bar for phone product pages. Shows only after the main Buy Now button has scrolled above the screen. */
(function () {
  var bar = document.getElementById('stk');
  var main = document.querySelector('.pinfo a.buynow');
  if (!bar || !main || !('IntersectionObserver' in window)) return;
  new IntersectionObserver(function (entries) {
    var e = entries[0];
    bar.classList.toggle('on', !e.isIntersecting && e.boundingClientRect.top < 0);
  }).observe(main);
})();
