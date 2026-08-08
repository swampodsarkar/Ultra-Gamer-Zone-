/* Ultra Gamer Zone - DOS Games launcher
 * Uses the MODULARIZED DOSBox build (DosboxModule) to run games inside an
 * OS window. The emulator area is fully separated from the OS UI.
 * Supports dropping/selecting a .exe or a .zip game folder.
 */
(function () {
  "use strict";

  var GAMES = [
    { id: "doom", title: "DOOM", thumb: "👹", file: "DOOM/DOOM.EXE" },
    { id: "wolf", title: "Wolfenstein 3D", thumb: "🐺", file: "WOLF/WOLF3D.EXE" },
    { id: "pac",  title: "Pac-Man", thumb: "🟡", file: "PAC/PACMAN.EXE" },
    { id: "sim",  title: "SimCity", thumb: "🏙", file: "SIM/SIMCITY.EXE" },
    { id: "cmd",  title: "DOS Prompt", thumb: "💻", file: "" }
  ];

  var emuInstance = null;
  var emuReady = false;
  var pendingLaunch = null;

  function UG() { return window.UG || {}; }

  // ---------- ZIP extractor (store + deflate-raw via DecompressionStream) ----------
  function readZipEntries(buf) {
    // returns array of {name, offset, comp, size, unc}
    var dv = new DataView(buf);
    var entries = [];
    var i = 0;
    while (true) {
      if (dv.getUint32(i, true) !== 0x04034b50) break; // local file header sig
      var comp = dv.getUint16(i + 10, true);
      var size = dv.getUint32(i + 18, true);
      var unc = dv.getUint32(i + 22, true);
      var nlen = dv.getUint16(i + 26, true);
      var elen = dv.getUint16(i + 28, true);
      var name = new TextDecoder().decode(new Uint8Array(buf, i + 30, nlen));
      var offset = i + 30 + nlen + elen;
      entries.push({ name: name, offset: offset, comp: comp, size: size, unc: unc });
      i = offset + size;
      if (i >= buf.byteLength - 4) break;
    }
    return entries;
  }
  async function inflateRaw(data) {
    if (typeof DecompressionStream === "undefined") {
      // fallback: assume stored
      return data;
    }
    var ds = new DecompressionStream("deflate-raw");
    var writer = ds.writable.getWriter();
    writer.write(data); writer.close();
    var ab = await new Response(ds.readable).arrayBuffer();
    return new Uint8Array(ab);
  }
  async function unzipToFS(buf, root) {
    var entries = readZipEntries(buf);
    for (var e of entries) {
      var path = (root + "/" + e.name).split("//").join("/").replace(/\\/g, "/");
      if (path.endsWith("/")) { try { UG().FS.mkdir(path); } catch (err) {} continue; }
      var chunk = buf.slice(e.offset, e.offset + e.size);
      var out;
      if (e.comp === 0) out = new Uint8Array(chunk);
      else if (e.comp === 8) out = await inflateRaw(new Uint8Array(chunk));
      else { UG().notify("ZIP", "Unsupported compression: " + e.name); continue; }
      var dir = path.substring(0, path.lastIndexOf("/"));
      try { UG().FS.mkdir(dir); } catch (err) {}
      UG().FS.writeFile(path, out);
    }
  }

  // ---------- EMULATOR ----------
  function ensureEmulator(canvas, cb) {
    if (emuInstance && emuReady) { cb(); return; }
    UG().showGameLoading(true);
    var Module = {
      canvas: canvas,
      print: function () {},
      printErr: function (t) { console.warn(t); },
      noInitialRun: true,
      onRuntimeInitialized: function () {
        emuReady = true;
        UG().showGameLoading(false);
        UG().notify("DOSBox", "Emulator ready");
        if (pendingLaunch) { var p = pendingLaunch; pendingLaunch = null; execute(p); }
        else if (cb) cb();
      }
    };
    if (typeof DosboxModule === "undefined") { UG().notify("Error", "dosbox.js not loaded"); UG().showGameLoading(false); return; }
    DosboxModule(Module).then(function (mod) { emuInstance = mod; window.UG.FS = mod.FS; }).catch(function () {
      UG().showGameLoading(false); UG().notify("Error", "Failed to start emulator");
    });
  }

  function execute(spec) {
    // spec: {type:'cmd'} or {type:'exe', path:'C:\\GAME.EXE'} or {type:'dir', dir:'C:\\GAME'}
    if (!emuReady || !emuInstance) { pendingLaunch = spec; return; }
    try {
      if (spec.type === "cmd") emuInstance.callMain(["-c", "@C:\\AUTOEXEC.BAT"]);
      else if (spec.type === "exe") emuInstance.callMain(["-c", "@C:\\AUTOEXEC.BAT", "-c", spec.path]);
      else if (spec.type === "dir") emuInstance.callMain(["-c", "@C:\\AUTOEXEC.BAT", "-c", "C:", "-c", "CD " + spec.dir, "-c", spec.run || "DIR"]);
    } catch (e) { emuInstance.callMain(["-c", "@C:\\AUTOEXEC.BAT"]); }
  }

  // ---------- FILE LOADING ----------
  function makeEmuWindow() {
    var rec = UG().createWindow({
      title: "DOSBox - Game", icon: "🕹", w: 640, h: 520, app: { id: "emu-dropped" }
    });
    rec.body.style.padding = "0"; rec.body.style.background = "#000";
    var wrap = document.createElement("div"); wrap.className = "emu-wrap";
    var canvas = document.createElement("canvas"); canvas.width = 640; canvas.height = 480; wrap.appendChild(canvas);
    var bar = document.createElement("div"); bar.className = "emu-toolbar";
    bar.innerHTML = '<button data-a="full">⛶ Full</button><button data-a="exit">⏏ Exit</button>';
    wrap.appendChild(bar);
    wrap.ondragover = function (e) { e.preventDefault(); };
    wrap.ondrop = function (e) { e.preventDefault(); loadFiles(e.dataTransfer.files, canvas); };
    rec.body.appendChild(wrap);
    bar.querySelector('[data-a="full"]').onclick = function () { if (!document.fullscreenElement) wrap.requestFullscreen && wrap.requestFullscreen(); else document.exitFullscreen && document.exitFullscreen(); };
    bar.querySelector('[data-a="exit"]').onclick = function () { UG().closeWindow(rec.el.id); };
    return canvas;
  }

  async function writeAllFiles(fileList, fs) {
    for (var i = 0; i < fileList.length; i++) {
      var f = fileList[i];
      var lower = f.name.toLowerCase();
      // For a folder picker, keep the relative path so subfolders are preserved.
      var rel = f.webkitRelativePath || f.name;
      var dest = "C:\\" + rel.replace(/\//g, "\\");
      if (lower.endsWith(".zip")) {
        UG().notify("Loading", "Unzipping " + f.name);
        var ab = await f.arrayBuffer();
        await unzipToFS(ab, "C:\\");
      } else {
        var data = new Uint8Array(await f.arrayBuffer());
        var dir = dest.substring(0, dest.lastIndexOf("\\"));
        if (dir) { try { fs.mkdir(dir); } catch (e) {} }
        try { fs.writeFile(dest, data); UG().notify("Loading", "Added " + rel); }
        catch (e) { UG().notify("Error", "Cannot write " + rel); }
      }
    }
  }

  async function loadFiles(fileList, canvas) {
    if (!fileList || fileList.length === 0) { UG().notify("Drop", "No file selected"); return; }
    if (!canvas) canvas = makeEmuWindow();

    // Make sure the emulator is initialised before touching its FS.
    await new Promise(function (resolve) {
      if (emuInstance && emuReady) return resolve();
      UG().showGameLoading(true);
      ensureEmulator(canvas, resolve);
      // safety timeout
      var tries = 0;
      var iv = setInterval(function () { if (emuReady) { clearInterval(iv); resolve(); } else if (++tries > 100) { clearInterval(iv); resolve(); } }, 100);
    });

    if (!emuReady || !UG().FS) { UG().notify("Error", "Emulator not ready"); UG().showGameLoading(false); return; }

    var fs = UG().FS;
    try { fs.mkdir("C:\\UG"); } catch (e) {}
    await writeAllFiles(fileList, fs);
    UG().showGameLoading(false);

    var exe = findFirstExe("C:\\");
    if (exe) { UG().notify("Game", "Running " + exe); execute({ type: "exe", path: exe }); }
    else execute({ type: "cmd" });
  }

  function findFirstExe(dir) {
    var fs = UG().FS;
    function walk(d) {
      var list;
      try { list = fs.readdir(d); } catch (e) { return null; }
      for (var x of list) {
        if (x === "." || x === "..") continue;
        var full = (d + "/" + x).replace(/\//g, "\\").replace(/\\\\/g, "\\");
        var st;
        try { st = fs.stat(full); } catch (e) { continue; }
        if (fs.isFile(st.mode)) {
          if (x.toLowerCase().endsWith(".exe")) return full;
        } else if (fs.isDir(st.mode)) {
          var r = walk(full); if (r) return r;
        }
      }
      return null;
    }
    return walk(dir);
  }

  // ---------- UI ----------
  function openGamesWindow() {
    var rec = UG().createWindow({ title: "Games", icon: "🎮", w: 560, h: 440, app: { id: "games" } });
    renderGameList(rec.body);
    return rec;
  }

  function renderGameList(body) {
    body.innerHTML =
      '<h3 style="margin-bottom:8px">DOS Games</h3>' +
      '<div style="margin-bottom:10px">' +
      '<button id="load-folder" style="padding:6px 12px;cursor:pointer">📁 Load Game Folder</button> ' +
      '<button id="load-zip" style="padding:6px 12px;cursor:pointer">📦 Load .exe / .zip</button>' +
      '<input id="folder-input" type="file" webkitdirectory directory multiple style="display:none">' +
      '<input id="file-input" type="file" accept=".exe,.bat,.com,.zip" multiple style="display:none">' +
      '</div>' +
      '<p style="color:#555;margin-bottom:10px">Drop a game .exe or .zip onto this window, or use the buttons above. The game mounts at C:\\ and auto-runs.</p>' +
      '<div class="game-list" id="glist"></div>';
    body.querySelector("#load-folder").onclick = function () { body.querySelector("#folder-input").click(); };
    body.querySelector("#load-zip").onclick = function () { body.querySelector("#file-input").click(); };
    body.querySelector("#folder-input").onchange = function (e) { loadFiles(e.target.files, null); };
    body.querySelector("#file-input").onchange = function (e) { loadFiles(e.target.files, null); };
    body.ondragover = function (e) { e.preventDefault(); };
    body.ondrop = function (e) {
      e.preventDefault();
      var canvas = body.querySelector("canvas");
      loadFiles(e.dataTransfer.files, canvas);
    };
    var list = body.querySelector("#glist");
    GAMES.forEach(function (g) {
      var card = document.createElement("div");
      card.className = "game-card";
      card.innerHTML = '<div class="thumb">' + g.thumb + '</div><div class="gtitle">' + g.title + '</div>';
      card.onclick = function () { playGame(g); };
      list.appendChild(card);
    });
  }

  function playGame(game) {
    UG().beep(720, 50);
    var rec = UG().createWindow({
      title: game.title + " - DOSBox", icon: "🕹", w: 640, h: 520,
      app: { id: "emu-" + game.id }
    });
    rec.body.style.padding = "0";
    rec.body.style.background = "#000";

    var wrap = document.createElement("div");
    wrap.className = "emu-wrap";
    var canvas = document.createElement("canvas");
    canvas.width = 640; canvas.height = 480;
    wrap.appendChild(canvas);
    var bar = document.createElement("div");
    bar.className = "emu-toolbar";
    bar.innerHTML = '<button data-a="full">⛶ Full</button><button data-a="exit">⏏ Exit</button>';
    wrap.appendChild(bar);
    // drop zone on the emulator window too
    wrap.ondragover = function (e) { e.preventDefault(); };
    wrap.ondrop = function (e) { e.preventDefault(); loadFiles(e.dataTransfer.files, canvas); };
    rec.body.appendChild(wrap);

    bar.querySelector('[data-a="full"]').onclick = function () {
      if (!document.fullscreenElement) wrap.requestFullscreen && wrap.requestFullscreen();
      else document.exitFullscreen && document.exitFullscreen();
    };
    bar.querySelector('[data-a="exit"]').onclick = function () {
      // close window
      var id = rec.el.id; UG().closeWindow(id);
    };

    ensureEmulator(canvas, function () {
      // if a real game file was chosen, run it; otherwise run the demo/placeholder path
      UG().notify("Game", "Starting " + game.title);
      execute(game.file ? { type: "dir", dir: "C\\" + game.file.replace(/\\[^\\]+$/, "").replace(/\\/g, "\\"), run: game.file.split("\\").pop() } : { type: "cmd" });
    });
  }

  window.UG = window.UG || {};
  window.UG.openGamesWindow = openGamesWindow;
  window.UG.GAMES = GAMES;
  window.UG.loadGameFiles = loadFiles;
})();
