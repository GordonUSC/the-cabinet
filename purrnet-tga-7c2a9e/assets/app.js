// Cat's Cradle dossier: progressive enhancement only. The page reads fully with JS off.
(function(){
  "use strict";
  var store = {
    get:function(k){try{return JSON.parse(localStorage.getItem(k)||"null")}catch(e){return null}},
    set:function(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
  };
  var KEY = "purrnet-tga-v1";
  var state = store.get(KEY) || {done:{}};

  // Sound: an <audio> element (media channel, not Web Audio) started only by a tap.
  var snd = document.getElementById("purr");
  function purr(){ if(!snd) return; try{ snd.currentTime = 0; var p = snd.play(); if(p && p.catch) p.catch(function(){}); }catch(e){} }
  var sb = document.getElementById("soundbtn");
  if(sb){ sb.hidden = false; sb.addEventListener("click", purr); }

  // Done checkboxes on the ranked thread.
  Array.prototype.forEach.call(document.querySelectorAll(".knot"), function(k){
    var id = k.getAttribute("data-id"); var cb = k.querySelector(".done input");
    if(!cb) return;
    cb.parentNode.hidden = false;
    if(state.done[id]){ cb.checked = true; k.classList.add("is-done"); }
    cb.addEventListener("change", function(){
      state.done[id] = cb.checked; k.classList.toggle("is-done", cb.checked);
      store.set(KEY, state); if(cb.checked) purr();
      updateCount();
    });
  });
  function updateCount(){
    var n = 0; for (var key in state.done) if(state.done[key]) n++;
    var el = document.getElementById("donecount"); if(el) el.textContent = n ? (n + " tied off") : "";
  }
  updateCount();

  // Lens: dim what does not serve the chosen goal. Ranking order never changes.
  var lens = document.getElementById("lens");
  if(lens){
    lens.hidden = false;
    lens.addEventListener("change", function(e){
      var v = e.target.value;
      Array.prototype.forEach.call(document.querySelectorAll(".knot"), function(k){
        var g = (k.getAttribute("data-goals")||"").split(" ");
        k.classList.toggle("dim", v !== "all" && g.indexOf(v) < 0);
      });
    });
  }

  // Nav: mark current section.
  var links = Array.prototype.slice.call(document.querySelectorAll(".threadnav a"));
  if("IntersectionObserver" in window){
    var io = new IntersectionObserver(function(ents){
      ents.forEach(function(en){
        if(en.isIntersecting){
          links.forEach(function(a){ a.setAttribute("aria-current", a.getAttribute("href") === "#" + en.target.id ? "true" : "false"); });
        }
      });
    }, {rootMargin:"-45% 0px -50% 0px"});
    Array.prototype.forEach.call(document.querySelectorAll("section[id]"), function(s){ io.observe(s); });
  }

  // Plan scenarios: the meter, the per-channel bars and the budget row follow the chosen scenario.
  var dataEl = document.getElementById("plan-data");
  if(!dataEl) return;
  var D = JSON.parse(dataEl.textContent);
  var IDX = {low:0, base:1, high:2};
  var scen = document.getElementById("scen");
  var calc = document.getElementById("calc"); if(calc) calc.hidden = false;
  var fmt = function(n){ return Math.round(n).toLocaleString("en-US"); };
  function render(){
    var c = scen && scen.querySelector("input:checked"); var key = c ? c.value : D.default;
    var s = D.scenarios[key], ix = IDX[key];
    var mb = document.getElementById("mbase"); if(mb) mb.style.width = Math.min(100, 100*s.endn/D.goal).toFixed(1) + "%";
    Array.prototype.forEach.call(document.querySelectorAll("[data-scen-field]"), function(el){ var f = el.getAttribute("data-scen-field"); if(s[f] !== undefined) el.textContent = s[f]; });
    Array.prototype.forEach.call(document.querySelectorAll("[data-scen-row]"), function(tr){ tr.classList.toggle("on", tr.getAttribute("data-scen-row") === key); });
    var box = document.getElementById("funnel"); if(!box) return;
    var max = 0; D.channels.forEach(function(ch){ if(ch.v[2] > max) max = ch.v[2]; });
    var gap = D.goal - D.now;
    box.innerHTML = D.channels.map(function(ch){
      return '<div class="frow"><span>'+ch.name+'</span><span class="b"><i style="width:'+(100*ch.v[ix]/max).toFixed(1)+'%"></i></span><span class="v">'+fmt(ch.v[ix])+'</span></div>';
    }).join("") + '<div class="frow"><span><b>Added</b></span><span class="b"><i style="width:'+Math.min(100,100*s.add/gap).toFixed(1)+'%;background:#1a1612"></i></span><span class="v">'+fmt(s.add)+'</span></div>' +
      '<p class="small">Bars on the last line show progress toward the +'+fmt(gap)+' needed. '+(s.endn >= D.goal ? 'This scenario clears 10,000.' : 'This scenario ends at '+fmt(s.endn)+', short of 10,000 by '+fmt(D.goal - s.endn)+'.')+'</p>';
  }
  if(scen) scen.addEventListener("change", function(){ render(); purr(); });
  render();
})();
