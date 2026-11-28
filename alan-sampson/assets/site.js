/* Alan Sampson books — shared site script (cart, drawer, nav, checkout) */
(function(){
  var BOOKS = {
    gc:  {t:"Gypsy Chase", ed:"Edition 2", page:"gypsy-chase.html", cover:"img/cover-gc.jpg",  pb:21.75, hc:33.41},
    sof: {t:"Schools of Fish", ed:"", page:"schools-of-fish.html", cover:"img/cover-sof.jpg", pb:25.98, hc:38.08},
    pc:  {t:"Pelsaert Crossing", ed:"", page:"pelsaert-crossing.html", cover:"img/cover-pc.jpg", pb:30.96, hc:45.76},
    nbb: {t:"No Boat Back", ed:"", page:"no-boat-back.html", cover:"img/cover-nbb.jpg", pb:25.65, hc:40.00}
  };
  var FMT = {pb:"Paperback", hc:"Hardcover"};
  var KEY = "as_cart_v1";
  window.AS = {BOOKS:BOOKS, FMT:FMT};

  function money(n){ return "A$" + n.toFixed(2); }
  AS.money = money;

  /* ---- cart store (per browser; works without storage too) ---- */
  var mem = [];
  function load(){ try{ var v = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(v) ? v.filter(function(i){return BOOKS[i.b] && FMT[i.f] && i.q>0;}) : []; }catch(e){ return mem; } }
  function save(c){ mem = c; try{ localStorage.setItem(KEY, JSON.stringify(c)); }catch(e){} render(); }
  AS.cart = load;
  AS.clear = function(){ save([]); };
  AS.count = function(){ return load().reduce(function(s,i){return s+i.q;},0); };
  AS.subtotal = function(c){ return (c||load()).reduce(function(s,i){return s + BOOKS[i.b][i.f]*i.q;},0); };
  AS.add = function(b,f,q){
    var c = load(), hit = c.filter(function(i){return i.b===b && i.f===f;})[0];
    if(hit){ hit.q = Math.min(20, hit.q + q); } else { c.push({b:b,f:f,q:q}); }
    save(c);
    toast(q + " × " + BOOKS[b].t + " (" + FMT[f] + ") added to your cart");
  };
  function setQty(b,f,q){
    var c = load().map(function(i){ if(i.b===b && i.f===f){ i.q = Math.max(0, Math.min(20,q)); } return i; }).filter(function(i){return i.q>0;});
    save(c);
  }

  /* ---- drawer ---- */
  function el(h){ var d=document.createElement("div"); d.innerHTML=h.trim(); return d.firstChild; }
  var drawer, scrim, lastFocus;
  function buildDrawer(){
    scrim = el('<div class="scrim"></div>');
    drawer = el('<aside class="drawer" role="dialog" aria-modal="true" aria-label="Your cart" aria-hidden="true">'+
      '<header><h3>Your cart</h3><button class="x" type="button" aria-label="Close cart">&times;</button></header>'+
      '<div class="items"></div>'+
      '<footer><div class="row"><span>Subtotal</span><span class="sub"></span></div>'+
      '<p class="small">Shipping is calculated at checkout from your delivery country. Prices in Australian dollars.</p>'+
      '<a class="btn ink block go" href="checkout.html">Checkout</a></footer></aside>');
    document.body.appendChild(scrim); document.body.appendChild(drawer);
    scrim.addEventListener("click", closeCart);
    drawer.querySelector(".x").addEventListener("click", closeCart);
    document.addEventListener("keydown", function(e){ if(e.key==="Escape" && document.body.classList.contains("cart-open")) closeCart(); });
    drawer.addEventListener("click", function(e){
      var t = e.target.closest("[data-act]"); if(!t) return;
      var b=t.dataset.b, f=t.dataset.f, cur=load().filter(function(i){return i.b===b&&i.f===f;})[0]; if(!cur) return;
      if(t.dataset.act==="inc") setQty(b,f,cur.q+1);
      if(t.dataset.act==="dec") setQty(b,f,cur.q-1);
      if(t.dataset.act==="rm") setQty(b,f,0);
    });
  }
  function openCart(){ if(tEl) tEl.classList.remove("show"); lastFocus=document.activeElement; document.body.classList.add("cart-open"); drawer.setAttribute("aria-hidden","false"); drawer.querySelector(".x").focus(); }
  function closeCart(){ document.body.classList.remove("cart-open"); drawer.setAttribute("aria-hidden","true"); if(lastFocus) lastFocus.focus(); }
  AS.openCart = openCart;

  function itemHTML(i, editable){
    var bk = BOOKS[i.b];
    return '<div class="item"><img src="'+bk.cover+'" alt=""><div><b>'+bk.t+'</b><small>'+FMT[i.f]+(editable?'':' · Qty '+i.q)+'</small>'+
      (editable?'<div class="q"><button type="button" data-act="dec" data-b="'+i.b+'" data-f="'+i.f+'" aria-label="One fewer">&minus;</button><span>'+i.q+'</span><button type="button" data-act="inc" data-b="'+i.b+'" data-f="'+i.f+'" aria-label="One more">+</button></div>':'')+
      '</div><div class="r">'+money(bk[i.f]*i.q)+(editable?'<button type="button" class="rm" data-act="rm" data-b="'+i.b+'" data-f="'+i.f+'">Remove</button>':'')+'</div></div>';
  }
  AS.itemHTML = itemHTML;

  function render(){
    var c = load(), n = c.reduce(function(s,i){return s+i.q;},0);
    document.querySelectorAll(".cartbtn .n").forEach(function(x){ x.textContent = n; });
    if(!drawer) return;
    drawer.querySelector(".items").innerHTML = c.length ? c.map(function(i){return itemHTML(i,true);}).join("") :
      '<div class="empty">Your cart is empty.<br><a class="textlink" href="index.html#books" style="display:inline-block;margin-top:18px">Browse the books</a></div>';
    drawer.querySelector(".sub").textContent = money(AS.subtotal(c));
    var go = drawer.querySelector(".go"); go.style.display = c.length ? "" : "none";
    if(window.ASCheckoutRender) window.ASCheckoutRender();
  }
  AS.render = render;

  /* ---- toast ---- */
  var tEl, tTimer;
  function toast(msg){
    if(!tEl){ tEl = el('<div class="toast" role="status" aria-live="polite"><span></span><button type="button">View cart</button></div>'); document.body.appendChild(tEl); tEl.querySelector("button").addEventListener("click", function(){ tEl.classList.remove("show"); openCart(); }); }
    tEl.querySelector("span").textContent = msg; tEl.classList.add("show");
    clearTimeout(tTimer); tTimer = setTimeout(function(){ tEl.classList.remove("show"); }, 3800);
  }
  AS.toast = toast;

  /* ---- nav ---- */
  function nav(){
    var n = document.querySelector(".nav"); if(!n) return;
    var solidAlways = n.classList.contains("solid");
    function onScroll(){ if(!solidAlways) n.classList.toggle("solid", window.scrollY > 40); }
    onScroll(); window.addEventListener("scroll", onScroll, {passive:true});
    var m = n.querySelector(".menu"); if(m) m.addEventListener("click", function(){ var o=n.classList.toggle("open"); m.setAttribute("aria-expanded", o); if(o) n.classList.add("solid"); else onScroll(); });
    n.querySelectorAll(".cartbtn").forEach(function(b){ b.addEventListener("click", openCart); });
  }

  /* ---- reveal on scroll ---- */
  function reveal(){
    var els = document.querySelectorAll(".rv");
    if(!("IntersectionObserver" in window)){ els.forEach(function(e){e.classList.add("in");}); return; }
    var io = new IntersectionObserver(function(es){ es.forEach(function(x){ if(x.isIntersecting){ x.target.classList.add("in"); io.unobserve(x.target);} }); },{rootMargin:"0px 0px -8% 0px"});
    els.forEach(function(e){ io.observe(e); });
  }

  /* ---- buy box on book pages ---- */
  function buybox(){
    document.querySelectorAll(".buybox").forEach(function(box){
      var b = box.dataset.book, q = 1, out = box.querySelector("output");
      box.querySelectorAll("[data-q]").forEach(function(x){ x.addEventListener("click", function(){ q = Math.max(1, Math.min(20, q + (+x.dataset.q))); out.textContent = q; }); });
      box.querySelector(".add").addEventListener("click", function(){
        var f = box.querySelector("input[name=fmt-"+b+"]:checked").value;
        AS.add(b, f, q);
      });
    });
    /* quick add buttons elsewhere */
    document.querySelectorAll("[data-add]").forEach(function(x){ x.addEventListener("click", function(){ var p=x.dataset.add.split(":"); AS.add(p[0], p[1]||"pb", 1); }); });
    /* faq tabs */
    document.querySelectorAll(".faqtabs").forEach(function(tabs){
      tabs.addEventListener("click", function(e){
        var t = e.target.closest("button"); if(!t) return;
        tabs.querySelectorAll("button").forEach(function(x){ x.setAttribute("aria-selected", x===t); });
        document.querySelectorAll("[data-faq]").forEach(function(g){ g.hidden = g.dataset.faq !== t.dataset.k; });
      });
    });
  }

  document.addEventListener("DOMContentLoaded", function(){
    buildDrawer(); nav(); render(); reveal(); buybox();
    if(location.hash === "#cart") openCart();
  });
  window.addEventListener("storage", function(e){ if(e.key===KEY) render(); });
})();
