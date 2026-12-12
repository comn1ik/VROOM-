
(function () {
  var INTERVAL = 12000;                       
  var STATUSES = ["Available", "Reserved", "Occupied", "Out of Service"];
  var timer = null;

  function isCharger(o) {
    return o && typeof o === "object" && !Array.isArray(o) && STATUSES.indexOf(o.status) !== -1;
  }

  function collect(node, depth) {
    if (!node || typeof node !== "object" || depth > 3) return [];
    var out = [];
    if (Array.isArray(node)) {
      node.forEach(function (n) {
        if (isCharger(n)) out.push(n); else out = out.concat(collect(n, depth + 1));
      });
    } else {
      Object.keys(node).forEach(function (k) { out = out.concat(collect(node[k], depth + 1)); });
    }
    return out;
  }

  function findChargers() {
    for (var i = 0; i < localStorage.length; i++) {
      var key = localStorage.key(i), data;
      try { data = JSON.parse(localStorage.getItem(key)); } catch (e) { continue; }
      var list = collect(data, 0);
      if (list.length) return { key: key, data: data, list: list };
    }
    return null;
  }

  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }


  var badge = document.createElement("div");
  badge.style.cssText = "position:fixed;left:12px;bottom:12px;z-index:900;padding:6px 12px;border-radius:999px;" +
    "background:#111f33;color:#bff5d5;font:600 12px Arial,sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.3)";
  badge.textContent = "● IoT sensors: live";
  var toast = document.createElement("div");
  toast.style.cssText = "position:fixed;left:50%;top:16px;transform:translateX(-50%);z-index:2000;padding:10px 18px;" +
    "border-radius:12px;background:#111f33;color:#fff;font:600 14px Arial,sans-serif;display:none;" +
    "box-shadow:0 4px 14px rgba(0,0,0,.35)";
  document.addEventListener("DOMContentLoaded", function () {
    document.body.appendChild(badge);
    document.body.appendChild(toast);
  });

  function say(text) {
    toast.textContent = text;
    toast.style.display = "block";
    setTimeout(function () { toast.style.display = "none"; }, 3000);
  }

  function chargerName(c) { return c.id || c.chargerId || c.name || "Charger"; }

  function userIsBusy() {
    var a = document.activeElement;
    return !!document.querySelector("dialog[open]") ||
           (a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName));
  }

  function tick() {
    var found = findChargers();
    if (!found) { badge.textContent = "● IoT sensors: waiting for charger data"; return; }
    badge.textContent = "● IoT sensors: live";

    var list = found.list;
    var down = list.filter(function (c) { return c.status === "Out of Service"; });
    var up = list.filter(function (c) { return c.status === "Available"; });
    var maxDown = Math.max(1, Math.floor(list.length / 4));   

    var c = down.length >= maxDown ? pick(down) : pick(up.concat(down));
    if (!c) return;

    var old = c.status;
    c.status = old === "Available" ? "Out of Service" : "Available";
    c.lastSensorUpdate = new Date().toISOString();
    localStorage.setItem(found.key, JSON.stringify(found.data));

    var detail = { charger: c, from: old, to: c.status };
    say("IoT sensor: " + chargerName(c) + " is now " + c.status);
    console.log("[IoT]", chargerName(c), old, "->", c.status);
    window.dispatchEvent(new CustomEvent("iot-update", { detail: detail }));

    if (typeof window.onIotUpdate === "function") {
      window.onIotUpdate(detail);
    } else if (window.IOT_AUTO_RELOAD !== false) {
      setTimeout(function () { if (!userIsBusy()) location.reload(); }, 2500);
    }
  }

  window.simulateSensor = tick;              
  timer = setInterval(tick, INTERVAL);
})();