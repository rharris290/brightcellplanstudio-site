(function(){
  function play(el){
    var id=el.getAttribute('data-ytid');
    if(!id) return;
    var title=el.getAttribute('data-title')||'Excel lesson';
    var ifr=document.createElement('iframe');
    ifr.src='https://www.youtube-nocookie.com/embed/'+encodeURIComponent(id)+'?autoplay=1&rel=0';
    ifr.allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    ifr.setAttribute('allowfullscreen','');
    ifr.title=title;
    ifr.setAttribute('referrerpolicy','strict-origin-when-cross-origin');
    el.innerHTML='';
    el.appendChild(ifr);
    ifr.focus();
  }
  document.querySelectorAll('.lesson-player').forEach(function(el){
    var btn=el.querySelector('.lesson-play');
    if(!btn) return;
    btn.addEventListener('click', function(){ play(el); });
  });
})();
