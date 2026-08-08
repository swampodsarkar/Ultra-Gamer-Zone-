/* Ultra Gamer Zone - DOS Games launcher
 * Uses the MODULARIZED DOSBox build (DosboxModule) to run games inside an
 * OS window. The emulator area is fully separated from the OS UI.
 */
(function () {
  "use strict";

  // Built-in demo games (no files needed - they show the launcher works).
  // Real games are added by dropping a .zip/.exe into the window.
  var GAMES = [
    { id: "doom", title: "DOOM", thumb: "👹", file: "DOOM/DOOM.EXE", note: "Drop DOOM folder at C:\\DOOM" },
    { id: "wolf", title: "Wolfenstein 3D", thumb: "🐺", file: "WOLF/WOLF3D.EXE", note: "Drop WOLF folder at C:\\WOLF" },
    { id: "pac",  title: "Pac-Man", thumb: "🟡", file: "PAC/PACMAN.EXE", note: "Drop PAC folder at C:\\PAC" },
    { id: "sim",  title: "SimCity", thumb: "🏙", file: "SIM/SIMCITY.EXE", note: "Drop SIM folder at C:\\SIM" },
    { id: "mono", title: "Monuments", thumb: "🗿", file: "MONO/MONO.EXE", note: "Drop MONO folder at C:\\MONO" },
    { id: "cmd",  title: "DOS Prompt", thumb: "💻", file: "", note: "Opens a bare DOS prompt" }
  ];

  var emuInstance = null;     // single shared DOSBox instance
  var emuReady = false;
  var pendingGame = null;

  function UG() { return window.UG || {}; }

  function ensureEmulator(canvas, onReady) {
    if (emuInstance && emuReady) { onReady(); return; }
    UG().showGameLoading(true);

    // Build a Module instance bound to this canvas.
    var Module = {
      canvas: canvas,
      print: function (t) { /* swallow */ },
      printErr: function (t) { console.warn(t); },
      onRuntimeInitialized: function () {
        emuReady = true;
        UG().showGameLoading(false);
        UG().notify("DOSBox", "Emulator ready");
        if (pendingGame) { var g = pendingGame; pendingGame = null; launchGame(g, canvas); }
        else if (onReady) onReady();
      },
      noInitialRun: true   // we call callMain ourselves
    };

    if (typeof DosboxModule === "undefined") {
      UG().notify("Error", "dosbox.js not loaded");
      UG().showGameLoading(false);
      return;
    }
    DosboxModule(Module).then(function (mod) {
      emuInstance = mod;
    }).catch(function (e) {
      UG().showGameLoading(false);
      UG().notify("Error", "Failed to start emulator");
    });
  }

  function launchGame(game, canvas) {
    if (!emuReady || !emuInstance) { pendingGame = game; return; }
    // restart emulator with the chosen game
    try {
      if (game.file) emuInstance.callMain(["-c", "@C:\\AUTOEXEC.BAT", "-c", "C:", "-c", "CD " + game.file.replace(/\\[^\\]+$/, ""), "-c", game.file]);
      else emuInstance.callMain(["-c", "@C:\\AUTOEXEC.BAT"]);
    } catch (e) {
      emuInstance.callMain(["-c", "@C:\\AUTOEXEC.BAT"]);
    }
  }

  function openGamesWindow() {
    var rec = UG().createWindow({ title: "Games", icon: "🎮", w: 560, h: 420, app: { id: "games" } });
    renderGameList(rec.body);
    return rec;
  }

  function renderGameList(body) {
    body.innerHTML = '<h3 style="margin-bottom:8px">DOS Games</h3>' +
      '<p style="color:#555;margin-bottom:10px">Click a game to launch it in a window. Drop a game folder onto the desktop first (mounts at C:\\).</p>' +
      '<div class="game-list" id="glist"></div>';
    var list = body.querySelector("#glist");
    GAMES.forEach(function (g) {
      var card = document.createElement("div");
      card.className = "game-card";
      card.innerHTML = '<div class="thumb">' + g.thumb + '</div><div class="gtitle">' + g.title + '</div>';
      card.title = g.note;
      card.onclick = function () { playGame(g); };
      list.appendChild(card);
    });
  }

  function playGame(game) {
    UG().beep(720, 50);
    // open an emulator window for this game
    var rec = UG().createWindow({
      title: game.title + " - DOSBox",
      icon: "🕹", w: 640, h: 520,
      app: { id: "emu-" + game.id, onClose: function () { /* keep shared instance */ } }
    });
    rec.body.style.padding = "0";
    rec.body.style.background = "#000";

    var wrap = document.createElement("div");
    wrap.className = "emu-wrap";
    var canvas = document.createElement("canvas");
    canvas.id = "emu-canvas-" + game.id;
    canvas.width = 640; canvas.height = 480;
    wrap.appendChild(canvas);

    var bar = document.createElement("div");
    bar.className = "emu-toolbar";
    bar.innerHTML = '<button data-a="full">⛶ Full</button><button data-a="exit">⏏ Exit</button>';
    wrap.appendChild(bar);
    rec.body.appendChild(wrap);

    bar.querySelector('[data-a="full"]').onclick = function () {
      if (!document.fullscreenElement) wrap.requestFullscreen && wrap.requestFullscreen();
      else document.exitFullscreen && document.exitFullscreen();
    };
    bar.querySelector('[data-a="exit"]').onclick = function () { UG().closeWindow(rec.el.id.replace(/w/, "w")); };

    // start emulator bound to this canvas
    ensureEmulator(canvas, function () { launchGame(game, canvas); });
  }

  // public
  window.UG = window.UG || {};
  window.UG.openGamesWindow = openGamesWindow;
  window.UG.GAMES = GAMES;
})();
