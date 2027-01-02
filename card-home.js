// 명함 아이콘으로 연 앱: 나갔다가 다시 켜면 늘 명함 첫 화면(/card)으로 돌아간다. 일반 브라우저에서는 아무 일도 하지 않는다.
(function(){
  var standalone=(window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true;
  if(!standalone)return;
  var ss;try{ss=window.sessionStorage;ss.getItem('x')}catch(e){return}
  var isCard=/^\/card(\.html)?\/?$/.test(location.pathname);
  if(isCard)ss.setItem('cardApp','1');
  if(ss.getItem('cardApp')!=='1')return;
  var nav=false,leftByLink=0,hiddenAt=0;
  function typing(){return [].some.call(document.querySelectorAll('input[type=text],input[type=tel],input[type=email],input:not([type]),textarea'),function(e){return e.value&&e.value!==e.defaultValue})}
  function home(){if(isCard){window.scrollTo(0,0)}else if(!typing()){location.replace('/card')}}
  // 휴대폰이 뒤에서 앱을 비웠다가 되살린 경우
  var old=+ss.getItem('cardHiddenAt')||0;ss.removeItem('cardHiddenAt');
  if(old&&Date.now()-old>60000){home();}
  // 전화, 문자, 바깥 누리집 링크를 눌러 잠깐 나간 것은 보던 자리로 돌아온다 (10분 안)
  document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href]');if(a&&(a.origin!==location.origin||a.target==='_blank'||/^(tel|sms|mailto):/.test(a.href)))leftByLink=Date.now()},true);
  window.addEventListener('pagehide',function(){nav=true});
  window.addEventListener('pageshow',function(){setTimeout(function(){nav=false},500)});
  document.addEventListener('visibilitychange',function(){
    if(document.visibilityState==='hidden'){hiddenAt=Date.now();ss.setItem('cardHiddenAt',hiddenAt);return}
    ss.removeItem('cardHiddenAt');
    if(nav||!hiddenAt)return;
    var away=Date.now()-hiddenAt,byLink=leftByLink&&hiddenAt-leftByLink<3000;
    hiddenAt=0;leftByLink=0;
    if(away<1000||(byLink&&away<600000))return;
    home();
  });
})();
