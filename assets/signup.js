// Kit signup: posts to the Kit form action with fetch (CORS allowed), shows the message on-page.
// If Kit asks for its security check ("quarantined"), Kit's own check is shown inline in the form.
(function(){
function done(f){f.classList.remove('guard','err');f.classList.add('done');var g=f.querySelector('.su2-guard');if(g)g.remove();}
var pending=null;
window.addEventListener('message',function(e){if(e.origin!=='https://app.kit.com'||!pending||!e.data)return;
var fr=pending.querySelector('.su2-guard iframe');
if(e.data.name==='ckjs:guard:size'&&fr&&e.data.height)fr.style.height=Math.min(e.data.height,620)+'px';
if(e.data.name==='ckjs:guard:confirmed'){var f=pending;pending=null;done(f);}});
document.addEventListener('submit',function(ev){var f=ev.target;if(!f.matches||!f.matches('form[data-kit]'))return;ev.preventDefault();
var b=f.querySelector('button');b.disabled=true;f.classList.remove('err');
fetch(f.action,{method:'POST',body:new FormData(f),headers:{Accept:'application/json'}}).then(function(r){return r.json().catch(function(){return{}}).then(function(j){
if(r.ok&&j.status==='quarantined'&&/^https:\/\/app\.kit\.com\//.test(j.url||'')){
var old=f.querySelector('.su2-guard');if(old)old.remove();
var g=document.createElement('div');g.className='su2-guard';
g.innerHTML='<p>One more step: please complete the quick security check below.</p>';
var fr=document.createElement('iframe');fr.src=j.url;fr.title='Security check';fr.loading='eager';
g.appendChild(fr);f.appendChild(g);f.classList.add('guard');pending=f;
}else if(r.ok&&(!j.status||j.status==='success')){done(f);}else throw 0})})
.catch(function(){f.classList.add('err');b.disabled=false})},true);
})();
