const API = "/paradas";

// ============================================
// Mapa con Leaflet (centrado en Puebla)
// ============================================
const mapa = L.map("mapa").setView([19.0414, -98.2063], 13);

L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution:
    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
}).addTo(mapa);

let marcadorSeleccionado = null;
const capaParadas = L.layerGroup().addTo(mapa);

// ============================================
// Elementos y utilidades
// ============================================
const form = document.getElementById("form-parada");
const lista = document.getElementById("lista-paradas");
const mensaje = document.getElementById("mensaje");
const btnCancelar = document.getElementById("btn-cancelar");
const btnGuardar = document.getElementById("btn-guardar");
const titulo = document.getElementById("titulo-formulario");

// Evita inyectar HTML desde los datos guardados
const escapar = texto =>
  String(texto).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));

const textoRutas = rutas => (rutas.length > 0 ? rutas.join(", ") : "Sin rutas");

function mostrarMensaje(texto, tipo) {
  mensaje.textContent = texto;
  mensaje.className = tipo;
}

function limpiarFormulario() {
  form.reset();
  document.getElementById("parada-id").value = "";
  btnCancelar.classList.add("oculto");
  btnGuardar.textContent = "Guardar";
  titulo.textContent = "Registrar parada";
}

function popupParada(parada) {
  return `
    <strong>${escapar(parada.nombre)}</strong><br>
    ${escapar(parada.colonia)}<br>
    Rutas: ${escapar(textoRutas(parada.rutas))}
  `;
}

// Convierte la respuesta de error de la API en un texto legible
async function leerError(respuesta, porDefecto) {
  try {
    const error = await respuesta.json();
    return typeof error.detail === "string" ? error.detail : porDefecto;
  } catch {
    return porDefecto;
  }
}

// ============================================
// Listar paradas (tarjetas + marcadores)
// ============================================
async function cargarParadas() {
  try {
    const respuesta = await fetch(API);
    if (!respuesta.ok) {
      throw new Error("No se pudo obtener la lista de paradas");
    }
    const datos = await respuesta.json();

    lista.innerHTML = "";
    capaParadas.clearLayers();
    if (marcadorSeleccionado) {
      mapa.removeLayer(marcadorSeleccionado);
      marcadorSeleccionado = null;
    }

    if (!datos.paradas || datos.paradas.length === 0) {
      lista.innerHTML = "<p>No hay paradas registradas.</p>";
      return;
    }

    datos.paradas.forEach(parada => {
      const id = escapar(parada.id);

      const tarjeta = document.createElement("article");
      tarjeta.className = "parada";
      tarjeta.innerHTML = `
        <h3>${escapar(parada.nombre)}</h3>
        <p><strong>ID:</strong> ${id}</p>
        <p><strong>Colonia:</strong> ${escapar(parada.colonia)}</p>
        <p><strong>Municipio:</strong> ${escapar(parada.municipio)}</p>
        <p><strong>Coordenadas:</strong> ${parada.latitud}, ${parada.longitud}</p>
        <p><strong>Rutas:</strong> ${escapar(textoRutas(parada.rutas))}</p>
        <p><strong>Estado:</strong> ${parada.activa ? "Activa" : "Inactiva"}</p>
        <div class="acciones">
          <button class="btn-editar" data-id="${id}">Editar</button>
          <button class="btn-eliminar" data-id="${id}">Eliminar</button>
          <button class="btn-ubicar" data-id="${id}">Ver en mapa</button>
        </div>
      `;
      lista.appendChild(tarjeta);

      const marcador = L.marker([parada.latitud, parada.longitud]).addTo(capaParadas);
      marcador.bindPopup(popupParada(parada));
      marcador.bindTooltip(parada.nombre);
    });
  } catch (error) {
    mostrarMensaje(error.message, "error");
  }
}

// ============================================
// Crear / actualizar
// ============================================
form.addEventListener("submit", async evento => {
  evento.preventDefault();

  const id = document.getElementById("parada-id").value;
  const rutas = document.getElementById("rutas").value
    .split(",")
    .map(ruta => ruta.trim())
    .filter(ruta => ruta !== "");

  const datos = {
    nombre: document.getElementById("nombre").value.trim(),
    colonia: document.getElementById("colonia").value.trim(),
    municipio: "Puebla",
    latitud: parseFloat(document.getElementById("latitud").value),
    longitud: parseFloat(document.getElementById("longitud").value),
    rutas,
    activa: document.getElementById("activa").value === "true"
  };

  try {
    const respuesta = await fetch(id ? `${API}/${id}` : API, {
      method: id ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(datos)
    });

    if (!respuesta.ok) {
      throw new Error(await leerError(respuesta, "Revisa los datos del formulario"));
    }

    mostrarMensaje(
      id ? "Parada actualizada correctamente." : "Parada registrada correctamente.",
      "exito"
    );
    limpiarFormulario();
    cargarParadas();
  } catch (error) {
    mostrarMensaje(error.message, "error");
  }
});

// ============================================
// Editar, eliminar y ubicar en el mapa
// ============================================
async function cargarParadaParaEditar(id) {
  try {
    const respuesta = await fetch(`${API}/${id}`);
    if (!respuesta.ok) {
      throw new Error(await leerError(respuesta, "No se encontró la parada"));
    }
    const parada = await respuesta.json();

    document.getElementById("parada-id").value = parada.id;
    document.getElementById("nombre").value = parada.nombre;
    document.getElementById("colonia").value = parada.colonia;
    document.getElementById("latitud").value = parada.latitud;
    document.getElementById("longitud").value = parada.longitud;
    document.getElementById("rutas").value = parada.rutas.join(", ");
    document.getElementById("activa").value = String(parada.activa);

    btnCancelar.classList.remove("oculto");
    btnGuardar.textContent = "Actualizar";
    titulo.textContent = "Editar parada";
    form.scrollIntoView({ behavior: "smooth" });
  } catch (error) {
    mostrarMensaje(error.message, "error");
  }
}

async function eliminarParada(id) {
  if (!confirm("¿Deseas eliminar esta parada?")) return;

  try {
    const respuesta = await fetch(`${API}/${id}`, { method: "DELETE" });
    if (!respuesta.ok) {
      throw new Error(await leerError(respuesta, "No se pudo eliminar la parada."));
    }
    mostrarMensaje("Parada eliminada correctamente.", "exito");
    cargarParadas();
  } catch (error) {
    mostrarMensaje(error.message, "error");
  }
}

async function ubicarParadaEnMapa(id) {
  try {
    const respuesta = await fetch(`${API}/${id}`);
    if (!respuesta.ok) {
      throw new Error("No se encontró la parada");
    }
    const parada = await respuesta.json();

    if (marcadorSeleccionado) {
      mapa.removeLayer(marcadorSeleccionado);
    }

    marcadorSeleccionado = L.marker([parada.latitud, parada.longitud]).addTo(mapa);
    marcadorSeleccionado.bindPopup(popupParada(parada)).openPopup();

    mapa.setView([parada.latitud, parada.longitud], 16);
    document.querySelector(".panel-mapa").scrollIntoView({ behavior: "smooth" });
  } catch (error) {
    mostrarMensaje(error.message, "error");
  }
}

lista.addEventListener("click", evento => {
  const boton = evento.target;
  const id = boton.dataset.id;
  if (!id) return;

  if (boton.classList.contains("btn-editar")) cargarParadaParaEditar(id);
  if (boton.classList.contains("btn-eliminar")) eliminarParada(id);
  if (boton.classList.contains("btn-ubicar")) ubicarParadaEnMapa(id);
});

btnCancelar.addEventListener("click", limpiarFormulario);
document.getElementById("btn-recargar").addEventListener("click", cargarParadas);

cargarParadas();
