/* Checkout (test mode). No data leaves the browser. */
(function(){
  var AS = window.AS, $ = function(id){ return document.getElementById(id); };
  var money = AS.money;
  var names = null;
  try { names = new Intl.DisplayNames(["en"], {type:"region"}); } catch(e) {}
  function cname(c){ try { return names ? names.of(c) : c; } catch(e){ return c; } }

  /* ---- shipping rules (A$) ---- */
  var STATE = {AU:"State",US:"State",CA:"Province",GB:"County",IE:"County",IN:"State",MX:"State",BR:"State",MY:"State",NG:"State",ZA:"Province",PH:"Province",AR:"Province",CN:"Province",IT:"Province",ES:"Province",JP:"Prefecture"};
  var POST = {US:"ZIP code",CA:"Postal code",GB:"Postcode",IE:"Eircode",IN:"PIN code",AU:"Postcode",NZ:"Postcode"};
  var NOPOST = ["HK","AE","QA","FJ","SA"];

  var state = {step:1, ship:null, addr:null};
  function rates(){ var R = AS.ship(), c = $("country").value; return (R[c] && R[c].length ? R[c] : R.XX); }
  function shipCost(r){
    var cart = AS.cart(), n = cart.reduce(function(s,i){return s+i.q;},0), sub = AS.subtotal(cart);
    if(!n) return 0;
    if(r.freeOver && sub >= r.freeOver) return 0;
    return r.base + r.extra * (n - 1);
  }

  /* ---- render summary ---- */
  window.ASCheckoutRender = function(){
    var cart = AS.cart();
    if(!cart.length && !$("coDone").innerHTML){
      $("coMain").innerHTML = '<div class="done" style="padding:60px 0"><h1>Your cart is empty</h1><p class="lede" style="margin:0 auto 30px">Choose a book to get started.</p><a class="btn ink" href="index.html#books">Browse the books</a></div>';
      return;
    }
    if(!$("sumItems")) return;
    $("sumItems").innerHTML = cart.map(function(i){ return AS.itemHTML(i, false); }).join("");
    var sub = AS.subtotal(cart);
    $("sSub").textContent = money(sub);
    var r = state.ship && rates().filter(function(x){return x.id===state.ship;})[0];
    if(state.step >= 2 && r){ var sc = shipCost(r); $("sShip").textContent = sc ? money(sc) : "Free"; $("sTot").textContent = money(sub + sc); }
    else { $("sShip").textContent = "Calculated next"; $("sTot").textContent = money(sub); }
    var pb = $("payBtn"); if(pb && !pb.disabled) pb.textContent = "Pay " + (r ? money(sub + shipCost(r)) : money(sub)) + " (test)";
  };

  /* ---- step 1 ---- */
  function fillCountries(){
    var list = (window.AS_COUNTRIES || ["AU"]).map(function(c){ return {c:c, n:cname(c)}; });
    var top = list.slice(0, 5), rest = list.slice(5).sort(function(a,b){ return a.n.localeCompare(b.n); });
    $("country").innerHTML = top.concat([{c:"", n:"──────────"}]).concat(rest).map(function(x){
      return x.c ? '<option value="'+x.c+'">'+x.n+'</option>' : '<option disabled>'+x.n+'</option>'; }).join("");
    $("country").value = "AU";
    labels();
  }
  function labels(){
    var c = $("country").value;
    $("stateL").textContent = (STATE[c] || "State / Region") + (STATE[c] ? "" : " (optional)");
    $("pcL").textContent = (POST[c] || "Postcode") + (NOPOST.indexOf(c) > -1 ? " (optional)" : "");
    $("pc").required = NOPOST.indexOf(c) === -1;
  }
  function validate1(){
    var ok = true;
    ["email","fn","ln","a1","city","pc"].forEach(function(id){
      var i = $(id), f = i.closest(".f"), bad = i.required && !i.value.trim();
      if(id === "email" && !bad) bad = !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(i.value.trim());
      f.classList.toggle("err", bad); if(bad && ok){ i.focus(); ok = false; }
    });
    return ok;
  }

  /* ---- step 2 ---- */
  function renderOpts(){
    var rs = rates();
    if(!state.ship || !rs.some(function(r){return r.id===state.ship;})) state.ship = rs[0].id;
    var a = state.addr;
    $("shipTo").textContent = "Shipping to " + [a.city, a.state, cname(a.country)].filter(Boolean).join(", ");
    $("opts").innerHTML = rs.map(function(r){
      var c = shipCost(r);
      return '<label class="opt"><input type="radio" name="ship" value="'+r.id+'"'+(r.id===state.ship?" checked":"")+'><span><b>'+r.t+'</b><small>'+r.eta+(r.freeOver?' · free on orders over '+money(r.freeOver):'')+'</small></span><span class="p">'+(c?money(c):"Free")+'</span></label>';
    }).join("");
    $("opts").querySelectorAll("input").forEach(function(i){ i.addEventListener("change", function(){ state.ship = i.value; window.ASCheckoutRender(); }); });
  }

  /* ---- steps ---- */
  function go(n){
    state.step = n;
    ["s1","s2","s3"].forEach(function(id, i){ $(id).hidden = (i+1) !== n; });
    document.querySelectorAll(".steps [data-s]").forEach(function(s){ var k=+s.dataset.s; s.classList.toggle("on", k===n); s.classList.toggle("done", k<n); });
    if(n === 2) renderOpts();
    window.ASCheckoutRender();
    window.scrollTo({top:0, behavior:"smooth"});
    var h = $("s"+n).querySelector("h3"); if(h){ h.setAttribute("tabindex","-1"); h.focus({preventScroll:true}); }
  }

  /* ---- step 3: card (test mode only) ---- */
  var TEST_OK = {"4242424242424242":"Visa","5555555555554444":"Mastercard","378282246310005":"Amex"};
  var TEST_DECLINE = {"4000000000000002":true};
  function digits(v){ return v.replace(/\D/g,""); }
  function brand(n){ if(/^4/.test(n)) return "Visa"; if(/^(5[1-5]|2[2-7])/.test(n)) return "Mastercard"; if(/^3[47]/.test(n)) return "Amex"; return ""; }
  function fmtCard(v){ var d = digits(v).slice(0,19); return /^3[47]/.test(d) ? d.replace(/^(\d{0,4})(\d{0,6})(\d{0,5}).*/, function(m,a,b,c){return [a,b,c].filter(Boolean).join(" ");}) : d.replace(/(\d{4})(?=\d)/g,"$1 "); }
  function err(m){ var e = $("payErr"); e.textContent = m; e.classList.toggle("show", !!m); }

  function pay(e){
    e.preventDefault(); err("");
    var n = digits($("cn").value), ex = digits($("ce").value), cv = digits($("cc").value);
    if(n.length < 13){ err("Please enter the card number."); $("cn").focus(); return; }
    var mm = +ex.slice(0,2), yy = +ex.slice(2,4), now = new Date(), cy = now.getFullYear() % 100, cm = now.getMonth() + 1;
    if(ex.length !== 4 || mm < 1 || mm > 12 || yy < cy || (yy === cy && mm < cm)){ err("Please enter a valid expiry date in the future (MM / YY)."); $("ce").focus(); return; }
    if(cv.length < 3){ err("Please enter the 3 or 4 digit security code."); $("cc").focus(); return; }
    var short = AS.cart().filter(function(i){ return i.q > AS.avail(i.b,i.f); })[0];
    if(short){ err("Sorry, " + AS.BOOKS[short.b].t + " (" + AS.FMT[short.f] + ") only has " + AS.avail(short.b,short.f) + " left. Please update your cart."); return; }
    if(!TEST_OK[n] && !TEST_DECLINE[n]){ err("This preview is in test mode, so real cards can't be used. Please use the test card 4242 4242 4242 4242."); $("cn").focus(); return; }
    var btn = $("payBtn"); btn.disabled = true; btn.innerHTML = '<span class="spinner"></span> Processing…';
    setTimeout(function(){
      btn.disabled = false; window.ASCheckoutRender();
      if(TEST_DECLINE[n]){ err("Your card was declined. Please try a different card. (This is the test decline card.)"); return; }
      success(TEST_OK[n]);
    }, 1400);
  }

  function success(cardBrand){
    var cart = AS.cart(), sub = AS.subtotal(cart), r = rates().filter(function(x){return x.id===state.ship;})[0], sc = shipCost(r), a = state.addr;
    var no = "AS-" + (1000 + AS.orders().length + 1) + "-" + Math.random().toString(36).slice(2,5).toUpperCase();
    var last4 = digits($("cn").value).slice(-4);
    AS.addOrder({no:no, date:new Date().toISOString(), status:"new", test:true,
      customer:{email:a.email, fn:a.fn, ln:a.ln, phone:$("ph").value.trim()},
      address:{a1:a.a1, a2:a.a2, city:a.city, state:a.state, pc:a.pc, country:a.country, countryName:cname(a.country)},
      items:cart.map(function(i){ return {b:i.b, f:i.f, q:i.q, price:AS.BOOKS[i.b][i.f]}; }),
      subtotal:sub, ship:{id:r.id, t:r.t, eta:r.eta, cost:sc}, total:sub+sc,
      payment:{status:"paid", method:cardBrand + " •••• " + last4, test:true},
      history:[{at:new Date().toISOString(), s:"Order placed and paid"}]});
    $("coMain").hidden = true;
    var d = $("coDone");
    d.innerHTML = '<div class="done">'+
      '<div class="tick"><svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M4 12.5l5 5L20 6.5"/></svg></div>'+
      '<div class="label" style="color:var(--gold2)">Test order complete</div>'+
      '<h1>Thank you, '+esc(a.fn)+'!</h1>'+
      '<p class="lede" style="margin:0 auto">Your order is confirmed. Alan will pack and post your books to:</p>'+
      '<p style="margin-top:12px">'+[a.a1,a.a2,a.city,a.state,a.pc,cname(a.country)].filter(Boolean).map(esc).join(", ")+'</p>'+
      '<div class="ordno">Order '+no+'</div>'+
      '<div class="panel" style="text-align:left">'+cart.map(function(i){return AS.itemHTML(i,false);}).join("")+
        '<div style="margin-top:16px"><div class="row"><span>Subtotal</span><span>'+money(sub)+'</span></div>'+
        '<div class="row"><span>'+esc(r.t)+'</span><span>'+(sc?money(sc):"Free")+'</span></div>'+
        '<div class="row total"><span>Total paid</span><span>'+money(sub+sc)+' AUD</span></div>'+
        '<p class="small" style="margin:8px 0 0">'+cardBrand+' ending '+last4+' · test payment, no money was taken.</p></div></div>'+
      '<p class="small">In live mode, a receipt would be emailed to '+esc(a.email)+'.</p>'+
      '<a class="btn ink" href="index.html">Back to the books</a></div>';
    d.hidden = false;
    AS.clear();
    window.scrollTo({top:0});
  }
  function esc(s){ return String(s||"").replace(/[&<>"]/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]; }); }

  /* ---- wire up ---- */
  document.addEventListener("DOMContentLoaded", init);
  if(document.readyState !== "loading") init();
  var inited = false;
  function init(){
    if(inited) return; inited = true;
    if(!AS.cart().length){ window.ASCheckoutRender(); return; }
    fillCountries();
    $("country").addEventListener("change", function(){ labels(); state.ship = null; });
    $("s1").addEventListener("submit", function(e){
      e.preventDefault(); if(!validate1()) return;
      state.addr = {email:$("email").value.trim(), fn:$("fn").value.trim(), ln:$("ln").value.trim(), country:$("country").value,
        a1:$("a1").value.trim(), a2:$("a2").value.trim(), city:$("city").value.trim(), state:$("state").value.trim(), pc:$("pc").value.trim()};
      go(2);
    });
    document.querySelectorAll("[data-go]").forEach(function(b){ b.addEventListener("click", function(){ go(+b.dataset.go); }); });
    ["email","fn","ln","a1","city","pc"].forEach(function(id){ $(id).addEventListener("input", function(){ $(id).closest(".f").classList.remove("err"); }); });
    $("cn").addEventListener("input", function(){ var v = fmtCard($("cn").value); $("cn").value = v; $("brand").textContent = brand(digits(v)); });
    $("ce").addEventListener("input", function(){ var d = digits($("ce").value).slice(0,4); $("ce").value = d.length > 2 ? d.slice(0,2) + " / " + d.slice(2) : d; });
    $("cc").addEventListener("input", function(){ $("cc").value = digits($("cc").value).slice(0,4); });
    document.querySelectorAll("[data-fill]").forEach(function(c){ c.title = "Click to fill"; c.addEventListener("click", function(){ $("cn").value = c.dataset.fill; $("brand").textContent = brand(digits(c.dataset.fill)); if(!$("ce").value) $("ce").value = "12 / 30"; if(!$("cc").value) $("cc").value = "123"; err(""); }); });
    document.querySelectorAll("[data-fillexp]").forEach(function(c){ c.addEventListener("click", function(){ $("ce").value = c.dataset.fillexp; }); });
    $("s3").addEventListener("submit", pay);
    window.ASCheckoutRender();
  }
})();
