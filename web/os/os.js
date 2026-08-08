/* Ultra Gamer Zone - Web OS core
 * Boot -> Lock -> Desktop -> Start Menu / Apps / DOS Games
 * Manages windows, taskbar, start menu, context menu, notifications.
 */
(function () {
  "use strict";

  var zCounter = 100;
  var winId = 0;
  var openWindows = {}; // id -> {el, taskBtn, app}

  function $(id) { return document.getElementById(id); }
  function el(tag, cls) { var e = document.createElement(tag); if (cls) e.className = cls; return e; }
  function notify(title, msg) {
    var n = el("div", "notif");
    n.innerHTML = "<b>" + title + "</b><br>" + (msg || "");
    $("notifications").appendChild(n);
    setTimeout(function () { n.style.opacity = "0"; n.style.transition = "opacity .4s"; setTimeout(function(){ n.remove(); }, 400); }, 3500);
  }
  function beep(freq, dur) {
    try {
      var ctx = new (window.AudioContext || window.webkitAudioContext)();
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = freq || 440; o.type = "square";
      g.gain.value = 0.04; o.connect(g); g.connect(ctx.destination);
      o.start(); setTimeout(function () { o.stop(); ctx.close(); }, dur || 60);
    } catch (e) {}
  }

  // ---------------- WINDOW MANAGER ----------------
  function createWindow(opts) {
    opts = opts || {};
    var id = "w" + (++winId);
    var w = el("div", "window");
    w.style.left = (opts.x != null ? opts.x : 80 + (winId % 6) * 28) + "px";
    w.style.top = (opts.y != null ? opts.y : 60 + (winId % 6) * 24) + "px";
    w.style.width = (opts.w || 420) + "px";
    w.style.height = (opts.h || 320) + "px";

    var tb = el("div", "title-bar");
    tb.innerHTML = '<span class="tb-ico">' + (opts.icon || "📁") + '</span>' +
      '<span class="tb-title">' + opts.title + '</span>' +
      '<button class="tb-btn min">_</button>' +
      '<button class="tb-btn max">▢</button>' +
      '<button class="tb-btn close">✕</button>';
    var body = el("div", "window-body");
    w.appendChild(tb); w.appendChild(body);
    $("windows").appendChild(w);

    var taskBtn = el("button", "task-btn");
    taskBtn.textContent = opts.title;
    taskBtn.onclick = function () { toggleMinimize(id); };
    $("task-buttons").appendChild(taskBtn);

    var rec = { el: w, body: body, taskBtn: taskBtn, app: opts.app || null, minimized: false, maximized: false };
    openWindows[id] = rec;

    // focus
    function focus() {
      for (var k in openWindows) openWindows[k].el.classList.remove("active");
      w.classList.add("active");
      zCounter++; w.style.zIndex = zCounter;
      for (var k2 in openWindows) openWindows[k2].taskBtn.classList.remove("active");
      taskBtn.classList.add("active");
    }
    w.onmousedown = focus; focus();

    // buttons
    tb.querySelector(".close").onclick = function (e) { e.stopPropagation(); closeWindow(id); };
    tb.querySelector(".min").onclick = function (e) { e.stopPropagation(); minimize(id); };
    tb.querySelector(".max").onclick = function (e) { e.stopPropagation(); toggleMax(id); };

    // drag
    makeDraggable(w, tb, rec);
    // resize
    makeResizable(w, rec);

    return rec;
  }
  function closeWindow(id) {
    var rec = openWindows[id]; if (!rec) return;
    if (rec.app && rec.app.onClose) rec.app.onClose();
    rec.el.remove(); rec.taskBtn.remove(); delete openWindows[id];
    if (window.UG && window.UG.onWindowClosed) window.UG.onWindowClosed(id);
  }
  function minimize(id) { var r = openWindows[id]; if (!r) return; r.el.classList.add("hidden"); r.minimized = true; r.taskBtn.classList.remove("active"); }
  function toggleMinimize(id) { var r = openWindows[id]; if (!r) return; if (r.minimized) { r.el.classList.remove("hidden"); r.minimized = false; r.el.onmousedown(); } else minimize(id); }
  function toggleMax(id) {
    var r = openWindows[id]; if (!r) return;
    if (!r.maximized) {
      r._prev = { left: r.el.style.left, top: r.el.style.top, width: r.el.style.width, height: r.el.style.height };
      r.el.style.left = "0"; r.el.style.top = "0"; r.el.style.width = "100%"; r.el.style.height = "calc(100% - 38px)";
      r.maximized = true;
    } else { var p = r._prev; r.el.style.left = p.left; r.el.style.top = p.top; r.el.style.width = p.width; r.el.style.height = p.height; r.maximized = false; }
  }
  function makeDraggable(win, handle, rec) {
    var sx, sy, ox, oy, drag = false;
    handle.onmousedown = function (e) {
      if (rec.maximized) return;
      drag = true; sx = e.clientX; sy = e.clientY;
      ox = parseInt(win.style.left); oy = parseInt(win.style.top);
      e.preventDefault();
    };
    document.onmousemove = function (e) {
      if (!drag) return;
      win.style.left = (ox + e.clientX - sx) + "px";
      win.style.top = Math.max(0, oy + e.clientY - sy) + "px";
    };
    document.onmouseup = function () { drag = false; };
  }
  function makeResizable(win, rec) {
    var handle = el("div"); handle.style.cssText = "position:absolute;right:0;bottom:0;width:16px;height:16px;cursor:nwse-resize;";
    win.appendChild(handle);
    var sx, sy, sw, sh, rz = false;
    handle.onmousedown = function (e) { rz = true; sx = e.clientX; sy = e.clientY; sw = win.offsetWidth; sh = win.offsetHeight; e.stopPropagation(); e.preventDefault(); };
    document.onmousemove = function (e) { if (!rz) return; win.style.width = Math.max(260, sw + e.clientX - sx) + "px"; win.style.height = Math.max(180, sh + e.clientY - sy) + "px"; };
    document.onmouseup = function () { rz = false; };
  }

  // ---------------- DESKTOP ICONS ----------------
  var DESKTOP_ICONS = [
    { id: "mycomputer", label: "My Computer", icon: "💻", app: "mycomputer" },
    { id: "games", label: "Games", icon: "🎮", app: "games" },
    { id: "settings", label: "Settings", icon: "⚙", app: "settings" },
    { id: "files", label: "File Explorer", icon: "📂", app: "files" }
  ];
  function renderIcons() {
    var c = $("icons"); c.innerHTML = "";
    DESKTOP_ICONS.forEach(function (ic, i) {
      var d = el("div", "desktop-icon");
      d.style.left = (24 + (i % 2) * 96) + "px";
      d.style.top = (24 + Math.floor(i / 2) * 100) + "px";
      d.innerHTML = '<div class="ico">' + ic.icon + '</div><div class="label">' + ic.label + '</div>';
      d.ondblclick = function () { openApp(ic.app); };
      d.onclick = function (e) {
        e.stopPropagation();
        document.querySelectorAll(".desktop-icon.selected").forEach(function (x) { x.classList.remove("selected"); });
        d.classList.add("selected"); beep(880, 30);
      };
      d.onmouseenter = function () { d.draggable = true; };
      c.appendChild(d);
    });
    $("desktop").onclick = function () { document.querySelectorAll(".desktop-icon.selected").forEach(function (x) { x.classList.remove("selected"); }); };
  }

  // ---------------- CONTEXT MENU ----------------
  function showContextMenu(x, y) {
    var m = $("context-menu"); m.innerHTML = "";
    var items = [
      { t: "Refresh", a: function () { renderIcons(); notify("Desktop", "Refreshed"); } },
      { t: "Change wallpaper", a: function () { cycleWallpaper(); } },
      { t: "Open Settings", a: function () { openApp("settings"); } }
    ];
    items.forEach(function (it) {
      var d = el("div"); d.textContent = it.t;
      d.onclick = function () { m.classList.add("hidden"); it.a(); };
      m.appendChild(d);
    });
    m.style.left = x + "px"; m.style.top = y + "px"; m.classList.remove("hidden");
  }
  var WALLPAPERS = [
    "linear-gradient(135deg,#1e3c72,#2a5298,#6dd5ed)",
    "linear-gradient(135deg,#42275a,#734b6d)",
    "linear-gradient(135deg,#093028,#237a57)",
    "linear-gradient(135deg,#ff512f,#dd2476)"
  ];
  var wpIdx = 0;
  function cycleWallpaper() { wpIdx = (wpIdx + 1) % WALLPAPERS.length; $("wallpaper").style.background = WALLPAPERS[wpIdx]; notify("Wallpaper", "Changed"); }

  // ---------------- START MENU ----------------
  var APPS = [
    { id: "mycomputer", label: "My Computer", ico: "💻" },
    { id: "games", label: "Games", ico: "🎮" },
    { id: "files", label: "File Explorer", ico: "📂" },
    { id: "settings", label: "Settings", ico: "⚙" }
  ];
  function renderStartMenu(filter) {
    var list = $("start-list"); list.innerHTML = "";
    APPS.forEach(function (a) {
      if (filter && a.label.toLowerCase().indexOf(filter.toLowerCase()) < 0) return;
      var it = el("div", "start-item");
      it.innerHTML = '<span class="si-ico">' + a.ico + '</span><span>' + a.label + '</span>';
      it.onclick = function () { hideStart(); openApp(a.id); };
      list.appendChild(it);
    });
  }
  function showStart() { $("start-menu").classList.remove("hidden"); $("start-btn").classList.add("active"); renderStartMenu(); }
  function hideStart() { $("start-menu").classList.add("hidden"); $("start-btn").classList.remove("active"); }

  // ---------------- APPS ----------------
  function openApp(app) {
    beep(660, 40);
    if (app === "games") return openGames();
    if (app === "mycomputer") return openMyComputer();
    if (app === "files") return openFiles();
    if (app === "settings") return openSettings();
    notify("App", app + " not found");
  }

  function openMyComputer() {
    var rec = createWindow({ title: "My Computer", icon: "💻", w: 460, h: 300, app: { id: "mycomputer" } });
    rec.body.innerHTML = '<h3>My Computer</h3><div style="display:flex;gap:18px;margin-top:14px">' +
      '<div style="text-align:center"><div style="font-size:40px">💾</div>Local Disk (C:)</div>' +
      '<div style="text-align:center"><div style="font-size:40px">📀</div>CD Drive (D:)</div>' +
      '<div style="text-align:center"><div style="font-size:40px">🎮</div>Games</div></div>' +
      '<p style="margin-top:14px;color:#555">Ultra Gamer Zone virtual machine. All DOS games run in the Games folder.</p>';
  }

  function openFiles() {
    var rec = createWindow({ title: "File Explorer", icon: "📂", w: 460, h: 300, app: { id: "files" } });
    rec.body.innerHTML = '<h3>File Explorer - C:\\</h3><ul style="margin:10px 0 0 18px;line-height:1.8">' +
      '<li>📁 GAMES</li><li>📁 DOSBOX</li><li>📄 AUTOEXEC.BAT</li><li>📄 CONFIG.SYS</li></ul>' +
      '<p style="margin-top:12px;color:#555">Drop your DOS game files here to mount them at C:\\.</p>';
  }

  function openSettings() {
    var rec = createWindow({ title: "Settings", icon: "⚙", w: 420, h: 320, app: { id: "settings" } });
    rec.body.innerHTML =
      '<div class="set-row"><span>🔊 Volume</span><input type="range" id="set-vol" min="0" max="100" value="70"></div>' +
      '<div class="set-row"><span>🔆 Brightness</span><input type="range" id="set-br" min="40" max="100" value="100"></div>' +
      '<div class="set-row"><span>🖼 Wallpaper</span><button id="set-wp">Change</button></div>' +
      '<div class="set-row"><span>🔒 Lock screen</span><button id="set-lock">Lock</button></div>' +
      '<div class="set-row"><span>⏻ Shutdown</span><button id="set-off">Shut down</button></div>';
    rec.body.querySelector("#set-vol").oninput = function (e) { window.UG_SOUND_VOL = e.target.value / 100; };
    rec.body.querySelector("#set-br").oninput = function (e) { $("desktop").style.filter = "brightness(" + (e.target.value / 100) + ")"; };
    rec.body.querySelector("#set-wp").onclick = cycleWallpaper;
    rec.body.querySelector("#set-lock").onclick = function () { hideStart(); lockScreen(); };
    rec.body.querySelector("#set-off").onclick = function () { hideStart(); shutdown(); };
  }

  function openGames() {
    if (window.UG && window.UG.openGamesWindow) return window.UG.openGamesWindow();
    notify("Games", "Game launcher unavailable");
  }

  // ---------------- POWER ----------------
  function shutdown() {
    $("shutdown-screen").classList.remove("hidden");
    beep(220, 200);
    setTimeout(function () { window.location.reload(); }, 3500);
  }
  function restart() {
    notify("System", "Restarting...");
    setTimeout(function () { window.location.reload(); }, 800);
  }
  function lockScreen() {
    var d = new Date();
    $("lock-clock").textContent = String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
    $("lock-date").textContent = d.toDateString();
    $("lock-screen").classList.remove("hidden");
    $("desktop").classList.add("hidden");
    $("taskbar").classList.add("hidden");
    hideStart();
  }
  function unlock() {
    $("lock-screen").classList.add("hidden");
    $("desktop").classList.remove("hidden");
    $("taskbar").classList.remove("hidden");
    beep(880, 40);
  }

  // ---------------- CLOCK ----------------
  function tickClock() {
    var d = new Date();
    var t = String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
    $("clock").textContent = t;
  }
  setInterval(tickClock, 1000); tickClock();

  // ---------------- DESKTOP DROP (load games directly) ----------------
  function isGameFile(name) {
    var l = (name || "").toLowerCase();
    return l.endsWith(".exe") || l.endsWith(".zip") || l.endsWith(".bat") || l.endsWith(".com");
  }
  function setupDesktopDrop() {
    var desk = $("desktop");
    var gamesIcon = null;
    document.querySelectorAll(".desktop-icon").forEach(function (d) {
      if (d.querySelector(".label") && d.querySelector(".label").textContent === "Games") gamesIcon = d;
    });

    // Highlight Games icon while dragging a game file over it.
    if (gamesIcon) {
      gamesIcon.ondragover = function (e) { e.preventDefault(); gamesIcon.classList.add("selected"); };
      gamesIcon.ondragleave = function () { gamesIcon.classList.remove("selected"); };
      gamesIcon.ondrop = function (e) {
        e.preventDefault(); e.stopPropagation();
        gamesIcon.classList.remove("selected");
        handleDroppedFiles(e.dataTransfer.files);
      };
    }

    // Global desktop drop: any .exe/.zip dropped anywhere opens the game.
    desk.ondragover = function (e) { e.preventDefault(); };
    desk.ondrop = function (e) {
      // only handle if not dropped on a specific icon (icons stopPropagation)
      if (e.defaultPrevented) return;
      e.preventDefault();
      handleDroppedFiles(e.dataTransfer.files);
    };
  }
  function handleDroppedFiles(fileList) {
    if (!fileList || fileList.length === 0) return;
    var hasGame = false;
    for (var i = 0; i < fileList.length; i++) if (isGameFile(fileList[i].name)) hasGame = true;
    if (!hasGame && fileList.length === 1) { notify("Drop", "Please drop a .exe or .zip game file"); return; }
    beep(720, 50);
    notify("Loading", "Starting game from dropped file...");
    // open Games window first so the emulator can bind to a canvas
    openApp("games");
    // load after a tick so the Games window exists
    setTimeout(function () {
      if (window.UG && window.UG.loadGameFiles) window.UG.loadGameFiles(fileList, null);
      else notify("Error", "Game loader not ready");
    }, 400);
  }

  // ---------------- BOOT SEQUENCE ----------------
  function boot() {
    var fill = document.querySelector(".boot-bar-fill");
    var pct = 0;
    var iv = setInterval(function () {
      pct += Math.random() * 18 + 6; if (pct > 100) pct = 100;
      fill.style.width = pct + "%";
      if (pct >= 100) {
        clearInterval(iv);
        setTimeout(function () {
          $("boot-screen").classList.add("hidden");
          lockScreen();
        }, 500);
      }
    }, 280);
  }

  // ---------------- WIRING ----------------
  function init() {
    renderIcons();
    $("start-btn").onclick = function (e) { e.stopPropagation(); $("start-menu").classList.contains("hidden") ? showStart() : hideStart(); };
    $("start-search").oninput = function (e) { renderStartMenu(e.target.value); };
    document.querySelectorAll("#start-footer button").forEach(function (b) {
      b.onclick = function () {
        var a = b.getAttribute("data-action"); hideStart();
        if (a === "settings") openApp("settings");
        else if (a === "shutdown") shutdown();
        else if (a === "restart") restart();
      };
    });
    $("desktop").oncontextmenu = function (e) { e.preventDefault(); showContextMenu(e.clientX, e.clientY); };
    document.onclick = function () { $("context-menu").classList.add("hidden"); hideStart(); };
    $("unlock-btn").onclick = unlock;
    setupDesktopDrop();
    window.UG = window.UG || {};
    window.UG.openApp = openApp;
    window.UG.notify = notify;
    window.UG.beep = beep;
    window.UG.createWindow = createWindow;
    window.UG.closeWindow = closeWindow;
    window.UG.showGameLoading = function (v) { $("game-loading").classList.toggle("hidden", !v); };
    boot();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
