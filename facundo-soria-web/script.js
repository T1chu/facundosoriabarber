(function(){
  "use strict";

  var ADMIN_USER = "F.soria";
  var ADMIN_PASS = "Rojopasion123";
  var STORAGE_KEY = "fs_turnos";
  var SESSION_KEY = "fs_admin_session";
  var PRECIO_KEY = "fs_precio_corte";
  var PRECIO_DEFAULT = 15000;

  // ---------- Helpers de modal ----------
  function openModal(id){ document.getElementById(id).classList.add("active"); }
  function closeModal(id){ document.getElementById(id).classList.remove("active"); }

  document.querySelectorAll("[data-close]").forEach(function(btn){
    btn.addEventListener("click", function(){ closeModal(btn.getAttribute("data-close")); });
  });
  document.querySelectorAll(".modal-overlay").forEach(function(overlay){
    overlay.addEventListener("click", function(e){
      if(e.target === overlay) closeModal(overlay.id);
    });
  });
  document.addEventListener("keydown", function(e){
    if(e.key === "Escape"){
      closeModal("loginModal");
      closeModal("adminModal");
    }
  });

  // ---------- Generar horas 7:00 - 22:00 cada 15 min ----------
  var horaSelect = document.getElementById("turnoHora");
  (function fillHoras(){
    var opts = [];
    for(var h = 7; h <= 22; h++){
      for(var m = 0; m < 60; m += 15){
        if(h === 22 && m > 0) break; // tope 22:00
        var hh = String(h).padStart(2,"0");
        var mm = String(m).padStart(2,"0");
        opts.push(hh + ":" + mm);
      }
    }
    horaSelect.innerHTML = opts.map(function(o){ return '<option value="'+o+'">'+o+'</option>'; }).join("");
  })();

  // ---------- Precio del corte ----------
  function getPrecio(){
    var stored = localStorage.getItem(PRECIO_KEY);
    var n = parseInt(stored, 10);
    return isNaN(n) ? PRECIO_DEFAULT : n;
  }
  function savePrecio(n){
    localStorage.setItem(PRECIO_KEY, String(n));
  }
  function formatPrecio(n){
    return "$" + n.toLocaleString("es-AR");
  }
  function renderPrecioPublico(){
    var el = document.getElementById("precioCorte");
    if(el) el.textContent = formatPrecio(getPrecio());
  }
  function renderPrecioAdmin(){
    var display = document.getElementById("precioActualDisplay");
    var input = document.getElementById("precioInput");
    var precio = getPrecio();
    if(display) display.textContent = formatPrecio(precio);
    if(input) input.value = precio;
  }

  var precioForm = document.getElementById("precioForm");
  if(precioForm){
    precioForm.addEventListener("submit", function(e){
      e.preventDefault();
      var input = document.getElementById("precioInput");
      var nuevo = parseInt(input.value, 10);
      if(isNaN(nuevo) || nuevo < 0) return;
      savePrecio(nuevo);
      renderPrecioAdmin();
      renderPrecioPublico();
    });
  }

  renderPrecioPublico();

  // ---------- Login ----------
  var openAdminBtn = document.getElementById("openAdminBtn");
  var loginForm = document.getElementById("loginForm");
  var loginError = document.getElementById("loginError");

  openAdminBtn.addEventListener("click", function(){
    if(sessionStorage.getItem(SESSION_KEY) === "1"){
      exitEditMode();
      renderTurnos();
      renderPrecioAdmin();
      openModal("adminModal");
    } else {
      loginError.classList.remove("show");
      loginForm.reset();
      openModal("loginModal");
    }
  });

  loginForm.addEventListener("submit", function(e){
    e.preventDefault();
    var user = document.getElementById("loginUser").value.trim();
    var pass = document.getElementById("loginPass").value;
    if(user === ADMIN_USER && pass === ADMIN_PASS){
      sessionStorage.setItem(SESSION_KEY, "1");
      loginError.classList.remove("show");
      closeModal("loginModal");
      exitEditMode();
      renderTurnos();
      renderPrecioAdmin();
      openModal("adminModal");
    } else {
      loginError.classList.add("show");
    }
  });

  document.getElementById("logoutBtn").addEventListener("click", function(){
    sessionStorage.removeItem(SESSION_KEY);
    exitEditMode();
    closeModal("adminModal");
  });

  // ---------- Turnos: storage ----------
  function getTurnos(){
    try{
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch(e){ return []; }
  }
  function saveTurnos(turnos){
    localStorage.setItem(STORAGE_KEY, JSON.stringify(turnos));
  }

  function formatDia(iso){
    if(!iso) return "";
    var parts = iso.split("-");
    return parts[2] + "/" + parts[1] + "/" + parts[0];
  }

  var BARBERO_CLASS = {
    "Facundo": "b-facundo",
    "Juani": "b-juani",
    "El Machine": "b-machine"
  };

  function renderTurnos(){
    var turnos = getTurnos();
    turnos.sort(function(a,b){
      if(a.dia !== b.dia) return a.dia < b.dia ? -1 : 1;
      return a.hora < b.hora ? -1 : (a.hora > b.hora ? 1 : 0);
    });
    var body = document.getElementById("turnosBody");
    var empty = document.getElementById("emptyState");
    if(turnos.length === 0){
      body.innerHTML = "";
      empty.style.display = "block";
      return;
    }
    empty.style.display = "none";
    body.innerHTML = turnos.map(function(t){
      var cls = BARBERO_CLASS[t.barbero] || "b-facundo";
      return "<tr>" +
        "<td>" + escapeHtml(t.nombre) + "</td>" +
        "<td>" + formatDia(t.dia) + "</td>" +
        "<td>" + t.hora + "</td>" +
        "<td><span class='badge " + cls + "'>" + escapeHtml(t.barbero) + "</span></td>" +
        "<td>" +
          "<button class='btn-edit' data-id='" + t.id + "'>Modificar</button>" +
          "<button class='btn-del' data-id='" + t.id + "'>Eliminar</button>" +
        "</td>" +
        "</tr>";
    }).join("");

    body.querySelectorAll(".btn-del").forEach(function(btn){
      btn.addEventListener("click", function(){
        var id = btn.getAttribute("data-id");
        if(editingId !== null && String(editingId) === id) exitEditMode();
        var updated = getTurnos().filter(function(t){ return String(t.id) !== id; });
        saveTurnos(updated);
        renderTurnos();
      });
    });

    body.querySelectorAll(".btn-edit").forEach(function(btn){
      btn.addEventListener("click", function(){
        var id = btn.getAttribute("data-id");
        var turno = getTurnos().find(function(t){ return String(t.id) === id; });
        if(turno) enterEditMode(turno);
      });
    });
  }

  function escapeHtml(str){
    var div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  // ---------- Modo edición ----------
  var editingId = null;
  var turnoForm = document.getElementById("turnoForm");
  var turnoSubmitBtn = document.getElementById("turnoSubmitBtn");
  var editBanner = document.getElementById("editBanner");
  var editingNombreLabel = document.getElementById("editingNombreLabel");
  var cancelEditBtn = document.getElementById("cancelEditBtn");

  function enterEditMode(turno){
    editingId = turno.id;
    document.getElementById("turnoNombre").value = turno.nombre;
    document.getElementById("turnoDia").value = turno.dia;
    document.getElementById("turnoHora").value = turno.hora;
    document.getElementById("turnoBarbero").value = turno.barbero;
    turnoSubmitBtn.textContent = "Guardar Cambios";
    editingNombreLabel.textContent = turno.nombre;
    editBanner.classList.add("show");
    turnoForm.scrollIntoView({behavior:"smooth", block:"center"});
  }

  function exitEditMode(){
    editingId = null;
    turnoForm.reset();
    turnoSubmitBtn.textContent = "+ Agregar Turno";
    editBanner.classList.remove("show");
  }

  cancelEditBtn.addEventListener("click", exitEditMode);

  turnoForm.addEventListener("submit", function(e){
    e.preventDefault();
    var nombre = document.getElementById("turnoNombre").value.trim();
    var dia = document.getElementById("turnoDia").value;
    var hora = document.getElementById("turnoHora").value;
    var barbero = document.getElementById("turnoBarbero").value;
    if(!nombre || !dia || !hora || !barbero) return;

    var turnos = getTurnos();

    if(editingId !== null){
      turnos = turnos.map(function(t){
        if(t.id === editingId){
          return { id: t.id, nombre: nombre, dia: dia, hora: hora, barbero: barbero };
        }
        return t;
      });
      saveTurnos(turnos);
      exitEditMode();
    } else {
      turnos.push({
        id: Date.now(),
        nombre: nombre,
        dia: dia,
        hora: hora,
        barbero: barbero
      });
      saveTurnos(turnos);
      this.reset();
    }
    renderTurnos();
  });

})();
