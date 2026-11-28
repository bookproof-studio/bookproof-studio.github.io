/* Store admin (demo). Reads/writes the same store data as the shop (assets/site.js). */
(function(){
  var AS = window.AS, B = AS.BOOKS, FMT = AS.FMT, money = AS.money;
  var view = document.getElementById("view");
  var STATUSES = ["new","packed","dispatched","delivered","cancelled"];
  var SL = {new:"New", packed:"Packed", dispatched:"Dispatched", delivered:"Delivered", cancelled:"Cancelled"};
  var CARRIERS = {
    auspost:{t:"Australia Post", url:"https://auspost.com.au/mypost/track/details/{n}"},
    dhl:{t:"DHL Express", url:"https://www.dhl.com/global-en/home/tracking/tracking-express.html?submit=1&tracking-id={n}"},
    other:{t:"Other carrier", url:""}
  };
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]; }); }
  function pill(s){ return '<span class="pill s-'+s+'">'+SL[s]+'</span>'; }
  function d(iso, withTime){ var x = new Date(iso); return x.toLocaleDateString("en-AU",{day:"numeric",month:"short",year:"numeric"}) + (withTime ? ", " + x.toLocaleTimeString("en-AU",{hour:"numeric",minute:"2-digit"}) : ""); }
  function ago(iso){ var m = (Date.now() - new Date(iso)) / 60000; if(m < 60) return Math.max(1, Math.round(m)) + " min ago"; if(m < 1440) return Math.round(m/60) + " h ago"; return Math.round(m/1440) + " d ago"; }
  function count(o){ return o.items.reduce(function(s,i){return s+i.q;},0); }
  function find(no){ return AS.orders().filter(function(o){return o.no===no;})[0]; }
  function update(no, fn){ var all = AS.orders(); all.forEach(function(o){ if(o.no===no) fn(o); }); AS.saveOrders(all); }
  function toast(m){ var t = document.getElementById("toast"); t.textContent = m; t.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(function(){ t.classList.remove("show"); }, 2800); }
  function cname(c){ try{ return new Intl.DisplayNames(["en"],{type:"region"}).of(c); }catch(e){ return c; } }

  /* ---- sample orders so the demo isn't empty ---- */
  function seed(){
    try{ if(localStorage.getItem("as_seeded_v2")) return; }catch(e){ return; }
    var now = Date.now(), H = 3600e3;
    function mk(no, hoursAgo, status, c, addr, items, shipId, shipT, eta, shipCost, extra){
      var sub = items.reduce(function(s,i){return s + B[i.b][i.f]*i.q;},0), at = new Date(now - hoursAgo*H).toISOString();
      var o = {no:no, date:at, status:status, sample:true, customer:c, address:addr, items:items.map(function(i){ return {b:i.b,f:i.f,q:i.q,price:B[i.b][i.f]}; }),
        subtotal:sub, ship:{id:shipId,t:shipT,eta:eta,cost:shipCost}, total:sub+shipCost, payment:{status:"paid", method:"Visa •••• 4242", test:true},
        history:[{at:at, s:"Order placed and paid"}]};
      if(extra) extra(o);
      return o;
    }
    var o = [
      mk("AS-1006-KDQ", 3, "new", {email:"jenny.moore@example.com",fn:"Jenny",ln:"Moore",phone:""}, {a1:"14 Esplanade",a2:"",city:"Cairns",state:"QLD",pc:"4870",country:"AU",countryName:"Australia"},
         [{b:"nbb",f:"pb",q:1},{b:"pc",f:"pb",q:1}], "au-std","Australia Post Parcel Post","2–6 business days",16.40),
      mk("AS-1005-TRW", 9, "new", {email:"d.harris@example.co.uk",fn:"David",ln:"Harris",phone:""}, {a1:"22 Mill Lane",a2:"",city:"Bristol",state:"",pc:"BS1 4QA",country:"GB",countryName:"United Kingdom"},
         [{b:"gc",f:"hc",q:1}], "eu-std","International Standard (tracked)","6–12 business days",35.55),
      mk("AS-1004-PLM", 30, "packed", {email:"sarah.k@example.com",fn:"Sarah",ln:"Kaur",phone:""}, {a1:"8/120 Beach Rd",a2:"",city:"Margaret River",state:"WA",pc:"6285",country:"AU",countryName:"Australia"},
         [{b:"sof",f:"pb",q:1},{b:"gc",f:"pb",q:1}], "au-exp","Australia Post Express Post","1–3 business days",20.40,
         function(o){ o.history.push({at:new Date(now-26*H).toISOString(), s:"Marked as packed"}); }),
      mk("AS-1003-BZN", 76, "dispatched", {email:"mike.t@example.com",fn:"Mike",ln:"Turner",phone:""}, {a1:"410 Oak Street",a2:"Apt 3",city:"Portland",state:"OR",pc:"97204",country:"US",countryName:"United States"},
         [{b:"pc",f:"hc",q:1},{b:"nbb",f:"hc",q:1}], "na-std","International Standard (tracked)","6–12 business days",43.60,
         function(o){ o.tracking={carrier:"auspost", no:"LX123456789AU"}; o.history.push({at:new Date(now-70*H).toISOString(), s:"Marked as packed"},{at:new Date(now-50*H).toISOString(), s:"Dispatched with Australia Post · LX123456789AU"},{at:new Date(now-50*H).toISOString(), s:"Shipping email sent to customer"}); }),
      mk("AS-1002-HQF", 150, "delivered", {email:"anne.w@example.co.nz",fn:"Anne",ln:"Walker",phone:""}, {a1:"5 Harbour View",a2:"",city:"Nelson",state:"",pc:"7010",country:"NZ",countryName:"New Zealand"},
         [{b:"sof",f:"hc",q:1}], "nz-std","International Standard (tracked)","6–10 business days",21.60,
         function(o){ o.tracking={carrier:"auspost", no:"LX987654321AU"}; o.history.push({at:new Date(now-140*H).toISOString(), s:"Dispatched with Australia Post · LX987654321AU"},{at:new Date(now-20*H).toISOString(), s:"Marked as delivered"}); }),
      mk("AS-1001-VGA", 220, "delivered", {email:"ben.r@example.com",fn:"Ben",ln:"Ross",phone:""}, {a1:"2 Surf Parade",a2:"",city:"Noosa Heads",state:"QLD",pc:"4567",country:"AU",countryName:"Australia"},
         [{b:"gc",f:"pb",q:2}], "au-std","Australia Post Parcel Post","2–6 business days",16.40,
         function(o){ o.tracking={carrier:"auspost", no:"33XYZ0012345"}; o.history.push({at:new Date(now-200*H).toISOString(), s:"Dispatched with Australia Post · 33XYZ0012345"},{at:new Date(now-150*H).toISOString(), s:"Marked as delivered"}); })
    ];
    AS.saveOrders(AS.orders().filter(function(x){return !x.sample;}).concat(o));
    try{ localStorage.setItem("as_seeded_v2","1"); }catch(e){}
  }

  /* ---- router ---- */
  function route(){
    var h = (location.hash || "#overview").slice(1), parts = h.split("/");
    document.querySelectorAll(".menu a").forEach(function(a){ a.classList.toggle("on", a.dataset.r === (parts[0]==="order" ? "orders" : parts[0])); });
    var n = AS.orders().filter(function(o){return o.status==="new";}).length;
    document.getElementById("navNew").textContent = n || "";
    ({overview:overview, orders:orders, order:function(){ order(decodeURIComponent(parts[1]||"")); }, products:products, customers:customers, shipping:shipping}[parts[0]] || overview)();
    view.focus({preventScroll:true}); window.scrollTo(0,0);
  }
  window.addEventListener("hashchange", route);

  /* ---- overview ---- */
  function overview(){
    var all = AS.orders(), live = all.filter(function(o){return o.status!=="cancelled";});
    var rev = live.reduce(function(s,o){return s+o.total;},0), books = live.reduce(function(s,o){return s+count(o);},0);
    var todo = all.filter(function(o){return o.status==="new"||o.status==="packed";});
    var sold = {}; Object.keys(B).forEach(function(k){ sold[k]=0; }); live.forEach(function(o){ o.items.forEach(function(i){ sold[i.b]+=i.q; }); });
    var max = Math.max.apply(null, Object.values(sold).concat([1]));
    var cat = AS.catalog(), low = [];
    Object.keys(B).forEach(function(b){ ["pb","hc"].forEach(function(f){ var x = cat[b][f]; if(x.active && x.stock <= 5) low.push({b:b,f:f,s:x.stock}); }); });
    view.innerHTML = '<div class="ph"><div><h1>Good day, Alan</h1><p>Here is what is happening in your shop.</p></div><div class="btns"><a class="btn" href="index.html" target="_blank" rel="noopener">View shop</a><a class="btn dark" href="#orders">All orders</a></div></div>'+
      '<div class="kpis">'+
        '<div class="card kpi hl"><small>To pack &amp; post</small><b>'+todo.length+'</b><span>'+all.filter(function(o){return o.status==="new";}).length+' new, '+all.filter(function(o){return o.status==="packed";}).length+' packed</span></div>'+
        '<div class="card kpi"><small>Sales</small><b>'+money(rev)+'</b><span>All orders, incl. shipping</span></div>'+
        '<div class="card kpi"><small>Orders</small><b>'+live.length+'</b><span>'+all.filter(function(o){return o.status==="dispatched";}).length+' on the way</span></div>'+
        '<div class="card kpi"><small>Books sold</small><b>'+books+'</b><span>Across all four titles</span></div>'+
      '</div>'+
      '<div class="g2"><div class="card"><h2>Needs your attention <a href="#orders">See all orders →</a></h2><div class="list">'+
        (todo.length ? todo.map(function(o){ return '<a class="li" href="#order/'+encodeURIComponent(o.no)+'"><div class="grow"><b>'+esc(o.customer.fn+" "+o.customer.ln)+'</b> <span class="mono" style="color:var(--muted)">'+o.no+'</span><small>'+count(o)+' book'+(count(o)>1?'s':'')+' · '+esc(o.address.countryName)+' · '+esc(o.ship.t)+' · '+ago(o.date)+'</small></div>'+pill(o.status)+'</a>'; }).join("") : '<div class="empty">All caught up. Nothing to post.</div>')+
      '</div></div>'+
      '<div style="display:grid;gap:16px;align-content:start"><div class="card"><h2>Sales by book</h2>'+Object.keys(B).map(function(k){ return '<div class="bar"><span>'+B[k].t+'</span><i style="width:'+Math.max(4,sold[k]/max*100)+'%"></i><span>'+sold[k]+'</span></div>'; }).join("")+'</div>'+
      '<div class="card"><h2>Stock alerts <a href="#products">Manage stock →</a></h2>'+(low.length ? '<div class="list">'+low.map(function(x){ return '<div class="li"><div class="grow"><b>'+B[x.b].t+'</b><small>'+FMT[x.f]+'</small></div><span class="pill '+(x.s?'s-dispatched':'s-cancelled')+'">'+(x.s?x.s+' left':'Sold out')+'</span></div>'; }).join("")+'</div>' : '<p style="color:var(--muted)">All books are well stocked.</p>')+'</div></div></div>';
  }

  /* ---- orders list ---- */
  var filt = "all", q = "";
  function orders(){
    var all = AS.orders();
    var counts = {all:all.length}; STATUSES.forEach(function(s){ counts[s] = all.filter(function(o){return o.status===s;}).length; });
    view.innerHTML = '<div class="ph"><div><h1>Orders</h1><p>Every order from the shop, newest first.</p></div><div class="btns"><button class="btn" type="button" id="csv">Export CSV</button></div></div>'+
      '<div class="tools"><div class="tabs" role="tablist">'+["all"].concat(STATUSES).map(function(s){ return '<button type="button" data-f="'+s+'" class="'+(filt===s?'on':'')+'">'+(s==="all"?"All":SL[s])+'<span>'+counts[s]+'</span></button>'; }).join("")+'</div>'+
      '<input class="search" id="q" type="search" placeholder="Search by name, email, order no. or country" value="'+esc(q)+'"></div>'+
      '<div class="tbl"><table><thead><tr><th>Order</th><th>Date</th><th>Customer</th><th class="hide-m">Ship to</th><th class="hide-m">Items</th><th>Total</th><th>Status</th></tr></thead><tbody id="rows"></tbody></table></div>';
    function rows(){
      var list = all.filter(function(o){ return (filt==="all"||o.status===filt) && (!q || (o.no+" "+o.customer.fn+" "+o.customer.ln+" "+o.customer.email+" "+o.address.countryName+" "+o.address.city).toLowerCase().indexOf(q.toLowerCase())>-1); });
      document.getElementById("rows").innerHTML = list.length ? list.map(function(o){
        return '<tr class="click" data-no="'+esc(o.no)+'"><td class="mono"><b>'+o.no+'</b>'+(o.sample?' <span class="tag">sample</span>':' <span class="tag">test</span>')+'</td><td>'+d(o.date)+'</td><td>'+esc(o.customer.fn+" "+o.customer.ln)+'</td><td class="hide-m">'+esc(o.address.city)+', '+esc(o.address.countryName)+'</td><td class="hide-m">'+count(o)+'</td><td class="mono">'+money(o.total)+'</td><td>'+pill(o.status)+'</td></tr>'; }).join("")
        : '<tr><td colspan="7"><div class="empty">No orders match.</div></td></tr>';
    }
    rows();
    view.querySelectorAll("[data-f]").forEach(function(b){ b.addEventListener("click", function(){ filt = b.dataset.f; orders(); }); });
    document.getElementById("q").addEventListener("input", function(e){ q = e.target.value; rows(); });
    document.getElementById("rows").addEventListener("click", function(e){ var tr = e.target.closest("tr[data-no]"); if(tr) location.hash = "#order/" + encodeURIComponent(tr.dataset.no); });
    document.getElementById("csv").addEventListener("click", csv);
  }
  function csv(){
    var head = ["Order","Date","Status","First name","Last name","Email","Address","City","State","Postcode","Country","Items","Shipping method","Shipping (AUD)","Total (AUD)","Tracking"];
    var lines = [head].concat(AS.orders().map(function(o){
      return [o.no, o.date, SL[o.status], o.customer.fn, o.customer.ln, o.customer.email, [o.address.a1,o.address.a2].filter(Boolean).join(", "), o.address.city, o.address.state, o.address.pc, o.address.countryName,
        o.items.map(function(i){return i.q+" x "+B[i.b].t+" ("+FMT[i.f]+")";}).join("; "), o.ship.t, o.ship.cost.toFixed(2), o.total.toFixed(2), o.tracking ? o.tracking.no : ""];
    })).map(function(r){ return r.map(function(c){ c = String(c==null?"":c); return /[",\n]/.test(c) ? '"'+c.replace(/"/g,'""')+'"' : c; }).join(","); }).join("\n");
    var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([lines],{type:"text/csv"})); a.download = "alan-sampson-orders.csv"; document.body.appendChild(a); a.click(); a.remove();
    toast("Orders exported");
  }

  /* ---- order detail ---- */
  function order(no){
    var o = find(no);
    if(!o){ view.innerHTML = '<a class="back" href="#orders">← Orders</a><div class="empty">Order not found.</div>'; return; }
    var steps = ["new","packed","dispatched","delivered"], idx = steps.indexOf(o.status);
    var flow = o.status==="cancelled" ? '<div class="flow">'+pill("cancelled")+'</div>' : '<div class="flow">'+steps.map(function(s,i){ return (i?'<span class="ln"></span>':'')+'<span class="st '+(i<idx?'done':(i===idx?'cur':''))+'"><i>'+(i<idx?'✓':i+1)+'</i>'+SL[s]+'</span>'; }).join("")+'</div>';
    var next = {new:'<button class="btn dark" type="button" data-a="pack">Mark as packed</button>',
                packed:'<button class="btn gold" type="button" data-a="dispatch">Dispatch &amp; send tracking</button>',
                dispatched:'<button class="btn dark" type="button" data-a="deliver">Mark as delivered</button>'}[o.status] || "";
    var tr = o.tracking ? CARRIERS[o.tracking.carrier] : null;
    var a = o.address;
    view.innerHTML = '<a class="back" href="#orders">← Orders</a>'+
      '<div class="ph"><div><h1 class="mono">'+o.no+'</h1><p>'+d(o.date,true)+' · '+(o.sample?'Sample order':'Test order from the shop')+'</p></div>'+
      '<div class="btns">'+next+'<button class="btn" type="button" data-a="slip">Print packing slip</button>'+(o.status!=="cancelled"&&o.status!=="delivered"?'<button class="btn danger" type="button" data-a="cancel">Cancel &amp; refund</button>':'')+'</div></div>'+flow+
      '<div class="od"><div style="display:grid;gap:16px">'+
        '<div class="card"><h2>Books to pack <span>'+count(o)+' item'+(count(o)>1?'s':'')+'</span></h2>'+
          o.items.map(function(i){ return '<div class="it"><img src="'+B[i.b].cover+'" alt=""><div><b>'+B[i.b].t+'</b><small>'+FMT[i.f]+'</small></div><span class="mono">× '+i.q+'</span><span class="mono">'+money(i.price*i.q)+'</span></div>'; }).join("")+
          '<div class="sum"><div><span>Subtotal</span><span class="mono">'+money(o.subtotal)+'</span></div><div><span>'+esc(o.ship.t)+'</span><span class="mono">'+(o.ship.cost?money(o.ship.cost):"Free")+'</span></div><div class="t"><span>Total</span><span class="mono">'+money(o.total)+' AUD</span></div>'+
          '<div><span>Payment</span><span>'+(o.payment.status==="refunded"?'Refunded':'Paid')+' · '+esc(o.payment.method)+(o.payment.test?' (test)':'')+'</span></div></div></div>'+
        '<div class="card"><h2>Activity</h2><ul class="hist">'+o.history.slice().reverse().map(function(h){ return '<li>'+esc(h.s)+'<small>'+d(h.at,true)+'</small></li>'; }).join("")+'</ul>'+
          '<div class="note-in noprint"><input id="note" placeholder="Add a private note (e.g. signed copy requested)"><button class="btn" type="button" data-a="note">Add note</button></div></div>'+
      '</div><div style="display:grid;gap:16px;align-content:start">'+
        '<div class="card"><h2>Customer</h2><dl class="kv"><dt>Name</dt><dd>'+esc(o.customer.fn+" "+o.customer.ln)+'</dd><dt>Email</dt><dd><a href="mailto:'+esc(o.customer.email)+'">'+esc(o.customer.email)+'</a></dd>'+(o.customer.phone?'<dt>Phone</dt><dd>'+esc(o.customer.phone)+'</dd>':'')+'</dl></div>'+
        '<div class="card"><h2>Ship to <button class="btn" type="button" data-a="copy" style="padding:5px 10px;font-size:12px">Copy</button></h2><div class="addr" id="addr">'+esc(o.customer.fn+" "+o.customer.ln)+'<br>'+esc(a.a1)+(a.a2?'<br>'+esc(a.a2):'')+'<br>'+esc([a.city,a.state,a.pc].filter(Boolean).join(" "))+'<br>'+esc(a.countryName).toUpperCase()+'</div>'+
          '<dl class="kv"><dt>Method</dt><dd>'+esc(o.ship.t)+'</dd><dt>Delivery</dt><dd>'+esc(o.ship.eta)+'</dd></dl>'+
          (o.tracking ? '<div class="track"><b>'+tr.t+'</b><span class="mono">'+esc(o.tracking.no)+'</span>'+(tr.url?'<a href="'+tr.url.replace("{n}",encodeURIComponent(o.tracking.no))+'" target="_blank" rel="noopener" style="margin-left:auto">Track ↗</a>':'')+'</div>' : '')+'</div>'+
      '</div></div>';
    view.querySelectorAll("[data-a]").forEach(function(b){ b.addEventListener("click", function(){ act(o.no, b.dataset.a); }); });
  }
  function log(no, s){ update(no, function(o){ o.history.push({at:new Date().toISOString(), s:s}); }); }
  function act(no, a){
    var o = find(no);
    if(a==="pack"){ update(no,function(x){x.status="packed";}); log(no,"Marked as packed"); toast("Order marked as packed"); route(); }
    if(a==="deliver"){ update(no,function(x){x.status="delivered";}); log(no,"Marked as delivered"); toast("Order marked as delivered"); route(); }
    if(a==="dispatch") dispatchDlg(o);
    if(a==="cancel") cancelDlg(o);
    if(a==="slip") slip(o);
    if(a==="copy"){ var t = document.getElementById("addr").innerText; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function(){ toast("Address copied"); }, function(){ toast("Select the address to copy it"); }); }
    if(a==="note"){ var v = document.getElementById("note").value.trim(); if(!v) return; log(no, "Note: " + v); route(); }
  }

  /* ---- modal helpers ---- */
  var modal = document.getElementById("modal"), mbody = document.getElementById("mbody"), lastF;
  function openM(html){ lastF = document.activeElement; mbody.innerHTML = html; modal.hidden = false; var f = mbody.querySelector("input,select,button"); if(f) f.focus(); }
  function closeM(){ modal.hidden = true; if(lastF) lastF.focus(); }
  modal.querySelector(".mx").addEventListener("click", closeM);
  modal.addEventListener("click", function(e){ if(e.target===modal) closeM(); });
  document.addEventListener("keydown", function(e){ if(e.key==="Escape" && !modal.hidden) closeM(); });

  function shipEmail(o, carrier, num){
    var c = CARRIERS[carrier], link = c.url && num ? c.url.replace("{n}", encodeURIComponent(num)) : "";
    return '<div class="email"><div class="eh"><b>To:</b> '+esc(o.customer.email)+'<br><b>Subject:</b> Your books are on the way (order '+o.no+')</div><div class="eb">'+
      '<p>Hi '+esc(o.customer.fn)+',</p><p>Good news: your order has been packed and posted today.</p>'+
      '<p>'+o.items.map(function(i){return i.q+' × <i>'+B[i.b].t+'</i> ('+FMT[i.f]+')';}).join('<br>')+'</p>'+
      '<p>Carrier: '+c.t+(num?'<br>Tracking number: <b>'+esc(num)+'</b>':'')+'<br>Estimated delivery: '+esc(o.ship.eta)+'</p>'+
      (link?'<p><a class="tb" href="'+link+'" target="_blank" rel="noopener">Track your parcel</a></p>':'')+
      '<p>Thank you for ordering direct. I hope you enjoy the read.<br>Alan</p></div></div>';
  }
  function dispatchDlg(o){
    openM('<h3>Dispatch order '+o.no+'</h3><div class="f"><label for="car">Carrier</label><select id="car">'+Object.keys(CARRIERS).map(function(k){return '<option value="'+k+'">'+CARRIERS[k].t+'</option>';}).join("")+'</select></div>'+
      '<div class="f"><label for="tno">Tracking number</label><input id="tno" placeholder="e.g. LX123456789AU" autocomplete="off"></div>'+
      '<label style="display:flex;gap:8px;align-items:center;font-size:13px"><input type="checkbox" id="mail" checked> Email the customer their tracking details</label>'+
      '<p class="hint" style="margin-top:14px">Email preview</p><div id="prev">'+shipEmail(o,"auspost","")+'</div>'+
      '<div class="btns" style="justify-content:flex-end"><button class="btn" type="button" id="cx">Cancel</button><button class="btn gold" type="button" id="ok">Mark as dispatched</button></div>');
    function pv(){ document.getElementById("prev").innerHTML = shipEmail(o, document.getElementById("car").value, document.getElementById("tno").value.trim()); }
    document.getElementById("car").addEventListener("change", pv); document.getElementById("tno").addEventListener("input", pv);
    document.getElementById("cx").addEventListener("click", closeM);
    document.getElementById("ok").addEventListener("click", function(){
      var car = document.getElementById("car").value, n = document.getElementById("tno").value.trim(), mail = document.getElementById("mail").checked;
      if(car !== "other" && !n){ var i = document.getElementById("tno"); i.style.borderColor = "#a24a3d"; i.focus(); return; }
      update(o.no, function(x){ x.status = "dispatched"; x.tracking = {carrier:car, no:n}; });
      log(o.no, "Dispatched with " + CARRIERS[car].t + (n ? " · " + n : ""));
      if(mail) log(o.no, "Shipping email sent to " + o.customer.email + " (demo: not actually sent)");
      closeM(); toast("Dispatched" + (mail ? " and customer emailed" : "")); route();
    });
  }
  function cancelDlg(o){
    openM('<h3>Cancel order '+o.no+'?</h3><p style="color:var(--muted);line-height:1.6">The customer is refunded '+money(o.total)+' in full and the books go back into stock. In the live shop the refund is made through Stripe and an email goes to the customer.</p>'+
      '<div class="btns" style="justify-content:flex-end;margin-top:20px"><button class="btn" type="button" id="cx">Keep order</button><button class="btn dark" type="button" id="ok">Cancel &amp; refund</button></div>');
    document.getElementById("cx").addEventListener("click", closeM);
    document.getElementById("ok").addEventListener("click", function(){
      update(o.no, function(x){ x.status = "cancelled"; x.payment.status = "refunded"; });
      if(!o.sample){ var c = AS.catalog(); o.items.forEach(function(i){ c[i.b][i.f].stock += i.q; }); AS.saveCatalog(c); }
      log(o.no, "Cancelled and refunded " + money(o.total) + " (test)"); closeM(); toast("Order cancelled and refunded"); route();
    });
  }
  function slip(o){
    var a = o.address, w = window.open("", "_blank");
    if(!w){ toast("Allow pop-ups to print the packing slip"); return; }
    w.document.write('<!DOCTYPE html><html><head><meta charset="utf-8"><title>Packing slip '+o.no+'</title><style>body{font-family:Georgia,serif;margin:40px;color:#111}h1{font-weight:400;font-size:28px;margin:0 0 4px}small{color:#666;font-family:Arial,sans-serif;font-size:12px}table{width:100%;border-collapse:collapse;margin:24px 0}td,th{border-bottom:1px solid #ddd;padding:10px 6px;text-align:left;font-size:15px}th{font-family:Arial;font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:#666}.lab{border:2px dashed #999;padding:22px 26px;width:360px;margin-top:40px;font-size:18px;line-height:1.5}.lab b{display:block;font-family:Arial;font-size:11px;letter-spacing:.12em;color:#666;margin-bottom:6px}@media print{button{display:none}}</style></head><body>'+
      '<button onclick="window.print()" style="float:right;padding:8px 14px">Print</button><h1>Alan Sampson</h1><small>Packing slip · Order '+o.no+' · '+d(o.date)+'</small>'+
      '<table><tr><th>Book</th><th>Format</th><th>Qty</th></tr>'+o.items.map(function(i){return '<tr><td>'+B[i.b].t+'</td><td>'+FMT[i.f]+'</td><td>'+i.q+'</td></tr>';}).join("")+'</table>'+
      '<p>Thank you for ordering direct, '+esc(o.customer.fn)+'. I hope you enjoy the read. Alan</p>'+
      '<div class="lab"><b>SHIP TO · '+esc(o.ship.t.toUpperCase())+'</b>'+esc(o.customer.fn+" "+o.customer.ln)+'<br>'+esc(a.a1)+(a.a2?'<br>'+esc(a.a2):'')+'<br>'+esc([a.city,a.state,a.pc].filter(Boolean).join(" "))+'<br><b style="font-size:16px;color:#111;margin:4px 0 0">'+esc(a.countryName.toUpperCase())+'</b></div></body></html>');
    w.document.close();
    log(o.no, "Packing slip printed");
  }

  /* ---- products ---- */
  function products(){
    var c = AS.catalog();
    view.innerHTML = '<div class="ph"><div><h1>Books &amp; stock</h1><p>Change a price or stock level and the shop updates straight away.</p></div><div class="btns"><button class="btn dark" type="button" id="save">Save changes</button></div></div>'+
      '<div class="card">'+Object.keys(B).map(function(b){
        return '<div class="prow"><img src="'+B[b].cover+'" alt=""><div><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><b style="font-size:16px;font-weight:500">'+B[b].t+'</b><a href="'+B[b].page+'" target="_blank" rel="noopener" style="font-size:12.5px;color:var(--muted)">View in shop ↗</a></div>'+
          '<div class="fmtgrid">'+["pb","hc"].map(function(f){ var x = c[b][f], cls = x.stock<=0?"out":(x.stock<=5?"low":"");
            return '<div class="fmtcard"><div class="t"><span>'+FMT[f]+'</span><label class="sw" title="Show in shop"><input type="checkbox" data-k="'+b+':'+f+':active"'+(x.active?' checked':'')+' aria-label="'+B[b].t+' '+FMT[f]+' on sale"><span></span></label></div>'+
              '<label for="p-'+b+f+'">Price A$</label><label for="s-'+b+f+'">In stock</label><span></span>'+
              '<input class="num" id="p-'+b+f+'" type="number" step="0.01" min="0" value="'+x.price.toFixed(2)+'" data-k="'+b+':'+f+':price">'+
              '<input class="num '+cls+'" id="s-'+b+f+'" type="number" step="1" min="0" value="'+x.stock+'" data-k="'+b+':'+f+':stock"><span class="hint">'+(x.stock<=0?'Sold out':(x.stock<=5?'Running low':''))+'</span></div>'; }).join("")+'</div></div></div>';
      }).join("")+'</div><p class="hint" style="margin-top:12px">Stock goes down automatically with every order, and comes back if an order is cancelled. Books with 5 or fewer copies show "Only a few left" in the shop.</p>';
    document.getElementById("save").addEventListener("click", function(){
      var c = AS.catalog();
      view.querySelectorAll("[data-k]").forEach(function(i){ var p = i.dataset.k.split(":"); if(p[2]==="active") c[p[0]][p[1]].active = i.checked; else { var v = parseFloat(i.value); if(!isNaN(v) && v >= 0) c[p[0]][p[1]][p[2]] = p[2]==="stock" ? Math.round(v) : Math.round(v*100)/100; } });
      AS.saveCatalog(c); toast("Saved. The shop now shows the new prices and stock"); products();
    });
  }

  /* ---- customers ---- */
  function customers(){
    var m = {};
    AS.orders().forEach(function(o){ var k = o.customer.email.toLowerCase(); m[k] = m[k] || {n:o.customer.fn+" "+o.customer.ln, e:o.customer.email, c:o.address.countryName, o:0, s:0, last:o.date};
      m[k].o++; if(o.status!=="cancelled") m[k].s += o.total; if(o.date > m[k].last) m[k].last = o.date; });
    var list = Object.values(m).sort(function(a,b){ return b.last.localeCompare(a.last); });
    view.innerHTML = '<div class="ph"><div><h1>Customers</h1><p>Everyone who has ordered direct, built from your orders.</p></div></div>'+
      '<div class="tbl"><table><thead><tr><th>Name</th><th>Email</th><th class="hide-m">Country</th><th>Orders</th><th>Spent</th><th class="hide-m">Last order</th></tr></thead><tbody>'+
      (list.length ? list.map(function(c){ return '<tr><td>'+esc(c.n)+'</td><td><a href="mailto:'+esc(c.e)+'">'+esc(c.e)+'</a></td><td class="hide-m">'+esc(c.c)+'</td><td>'+c.o+'</td><td class="mono">'+money(c.s)+'</td><td class="hide-m">'+d(c.last)+'</td></tr>'; }).join("") : '<tr><td colspan="6"><div class="empty">No customers yet.</div></td></tr>')+
      '</tbody></table></div>';
  }

  /* ---- shipping ---- */
  function shipping(){
    var S = AS.ship(), Z = AS.ZONES;
    view.innerHTML = '<div class="ph"><div><h1>Shipping</h1><p>Set what readers pay for postage. Checkout uses these rates straight away.</p></div><div class="btns"><button class="btn" type="button" id="def">Restore defaults</button><button class="btn dark" type="button" id="save">Save rates</button></div></div>'+
      Object.keys(Z).map(function(z){ return '<div class="card zone"><h2>'+Z[z]+'</h2>'+S[z].map(function(r,i){
        return '<div class="rate" data-z="'+z+'" data-i="'+i+'"><div class="f"><label>Method name</label><input data-f="t" value="'+esc(r.t)+'"></div><div class="f"><label>Delivery time</label><input data-f="eta" value="'+esc(r.eta)+'"></div>'+
          '<div class="f"><label>First book A$</label><input data-f="base" type="number" step="0.05" min="0" value="'+r.base.toFixed(2)+'"></div><div class="f"><label>Each extra A$</label><input data-f="extra" type="number" step="0.05" min="0" value="'+r.extra.toFixed(2)+'"></div>'+
          '<div class="f"><label>Free over A$</label><input data-f="freeOver" type="number" step="1" min="0" placeholder="Never" value="'+(r.freeOver||"")+'"></div></div>'; }).join("")+'</div>'; }).join("")+
      '<p class="hint">Starting rates are Australia Post retail prices from 1 July 2026, set for one paperback, with each extra book stepping up to the next satchel or weight band. A hardcover weighs more, so a single hardcover overseas can cost Alan a band more. Example: with "first book A$12.05" and "each extra A$4.35", an order of three books pays A$20.75 postage.</p>';
    document.getElementById("save").addEventListener("click", function(){
      var S = AS.ship();
      view.querySelectorAll(".rate").forEach(function(r){ var x = S[r.dataset.z][+r.dataset.i];
        r.querySelectorAll("[data-f]").forEach(function(i){ var f = i.dataset.f; if(f==="t"||f==="eta") x[f] = i.value.trim() || x[f]; else if(f==="freeOver"){ var v = parseFloat(i.value); if(v>0) x.freeOver = v; else delete x.freeOver; } else { var v2 = parseFloat(i.value); if(!isNaN(v2) && v2>=0) x[f] = Math.round(v2*100)/100; } }); });
      AS.saveShip(S); toast("Shipping rates saved"); shipping();
    });
    document.getElementById("def").addEventListener("click", function(){ AS.saveShip(JSON.parse(JSON.stringify(AS.DEF_SHIP))); toast("Default rates restored"); shipping(); });
  }

  document.getElementById("resetDemo").addEventListener("click", function(){
    if(!window.confirm("Reset the demo? This clears test orders, prices, stock and shipping changes in this browser.")) return;
    ["as_orders_v1","as_catalog_v1","as_ship_v1","as_ship_v2","as_seeded_v1","as_seeded_v2","as_cart_v1"].forEach(function(k){ try{ localStorage.removeItem(k); }catch(e){} });
    location.hash = "#overview"; location.reload();
  });

  seed();
  route();
})();
