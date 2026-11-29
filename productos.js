// ==========================================
// DMAR - PRODUCTOS
// ==========================================
//
// GOOGLE SHEETS:
//  - Columna "imagen": una o varias fotos separadas por coma (o |)
//        bolso1.jpg, bolso1b.jpg, bolso1c.jpg
//  - Columna "colores" (nueva): colores separados por coma (o |)
//        Negro, Beige, Rojo
//    Si "colores" está vacía, el producto se vende sin elegir color.
// ==========================================

// Google Sheets de DMAR
const SHEET_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vTUxP6_JHi5hOzH0BL5vXZkReWi1OKRRUiNEQ52AvQ_Mt7NqqsBSgbok1C-u520vgIooOv8NaXfGETL/pub?gid=0&single=true&output=csv";

// Carpeta de imágenes de DMAR
const BASE_IMG = "https://kaleth77.github.io/dmar/img/";


// ==========================================
// PARSEAR CSV
// ==========================================

function parsearCSV(texto) {

  const filas = texto.trim().split("\n");

  const encabezados = filas[0]
    .split(",")
    .map(e => e.trim());

  return filas.slice(1).map(fila => {

    const valores = [];
    let actual = "";
    let dentroComillas = false;

    for (let c of fila) {

      if (c === '"') {

        dentroComillas = !dentroComillas;

      } else if (c === "," && !dentroComillas) {

        valores.push(actual.trim());
        actual = "";

      } else {

        actual += c;

      }

    }

    valores.push(actual.trim());

    const obj = {};

    encabezados.forEach((enc, i) => {
      obj[enc] = valores[i] || "";
    });

    return obj;

  });
}


// ==========================================
// UTILIDADES
// ==========================================

// Separa "a|b|c" (o "a;b;c") en una lista limpia
function separarLista(texto) {
  return (texto || "")
    .split(/[|;,]/)
    .map(s => s.trim())
    .filter(Boolean);
}

// Escapa texto para usarlo dentro de atributos HTML
function escaparAttr(texto) {
  return String(texto)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;");
}


// ==========================================
// GALERÍA DE FOTOS (flechas, puntos y deslizar)
// ==========================================

function galMover(btn, dir) {

  const pista = btn.parentElement.querySelector(".galeria-pista");
  const total = pista.children.length;

  let i = Math.round(pista.scrollLeft / pista.clientWidth) + dir;

  if (i < 0) i = total - 1;
  if (i >= total) i = 0;

  pista.scrollTo({ left: i * pista.clientWidth, behavior: "smooth" });

}

// Actualiza los puntitos cuando se desliza la galería
document.addEventListener("scroll", function (e) {

  const pista = e.target;

  if (!pista.classList || !pista.classList.contains("galeria-pista")) return;

  const i = Math.round(pista.scrollLeft / pista.clientWidth);

  pista.parentElement.querySelectorAll(".gal-punto").forEach((p, n) => {
    p.classList.toggle("activo", n === i);
  });

}, true);


// ==========================================
// SELECTOR DE COLOR
// ==========================================

function elegirColor(el) {

  const cont = el.parentElement;

  cont.querySelectorAll(".color-op").forEach(o => o.classList.remove("activo"));

  el.classList.add("activo");
  cont.classList.remove("falta");

}

// Devuelve el color elegido, "" si el producto no tiene colores,
// o null si tiene colores y el cliente no ha elegido ninguno
function obtenerColor(el) {

  const card = el.closest(".card");
  const opciones = card ? card.querySelector(".colores-opciones") : null;

  if (!opciones) return "";

  const activo = opciones.querySelector(".color-op.activo");

  if (!activo) {
    opciones.classList.add("falta");
    alert("Elige un color antes de continuar");
    return null;
  }

  return activo.dataset.color;

}

function agregarDesdeCard(el, nombre, precio, imagen) {

  const color = obtenerColor(el);

  if (color === null) return false;

  agregarAlCarrito(nombre, precio, imagen, color);

  return true;

}

function comprarYaDesdeCard(el, nombre, precio, imagen) {

  if (agregarDesdeCard(el, nombre, precio, imagen)) {
    comprarWhatsApp();
  }

}


// ==========================================
// CREAR TARJETA DEL PRODUCTO
// ==========================================

function crearCard(producto) {

  // Fotos y colores (separados por |)
  const listaImagenes = separarLista(producto.imagen);
  const listaColores = separarLista(producto.colores || producto.color);

  // La primera foto es la que va al carrito y al WhatsApp
  const imgUrl = BASE_IMG + listaImagenes[0];

  const precioNum = parseInt(producto.precio) || 0;


  // ========================================
  // NO DISPONIBLE
  // ========================================

  const noDisponible =
    producto.noDisponible &&
    producto.noDisponible.trim() !== "";


  // ========================================
  // PRECIO DE REBAJA
  // ========================================

  const tieneRebaja =
    producto.precioRebaja &&
    producto.precioRebaja.trim() !== "" &&
    !isNaN(parseInt(producto.precioRebaja)) &&
    parseInt(producto.precioRebaja) > 0 &&
    parseInt(producto.precioRebaja) < precioNum;


  const precioRebajaNum =
    tieneRebaja
      ? parseInt(producto.precioRebaja)
      : null;


  const precioCobrar =
    tieneRebaja
      ? precioRebajaNum
      : precioNum;


  // ========================================
  // FORMATO DE PRECIOS
  // ========================================

  const precioFormato =
    "$" + precioNum.toLocaleString("es-CO");


  const precioRebajaFormato =
    tieneRebaja
      ? "$" + precioRebajaNum.toLocaleString("es-CO")
      : "";


  // ========================================
  // DESCRIPCIÓN
  // ========================================

  const descripcion =
    (producto.descripcion || "").trim();


  const descId =
    "desc_" +
    (producto.nombre + producto.imagen)
      .replace(/[^a-zA-Z0-9]/g, "");


  // ========================================
  // BLOQUE DE PRECIO
  // ========================================

  const bloquePrecio = tieneRebaja

    ? `
      <div class="precio-rebaja-wrap">

        <span class="precio-original-tachado">
          ${precioFormato}
        </span>

        <span class="precio-valor precio-oferta">
          ${precioRebajaFormato}
        </span>

      </div>
    `

    : `
      <div class="precio-valor">
        ${precioFormato}
      </div>
    `;


  // ========================================
  // BADGES
  // ========================================

  const badgeOferta =
    tieneRebaja
      ? `<span class="badge-oferta">OFERTA</span>`
      : "";


  const badgeNoDisponible =
    noDisponible
      ? `<span class="badge-no-disponible">NO DISPONIBLE</span>`
      : "";


  // ========================================
  // GALERÍA DE FOTOS
  // ========================================

  const imagenesHTML = listaImagenes
    .map(f => `
        <img
          src="${BASE_IMG + f}"
          onclick="abrirImagen(this)"
          alt="${escaparAttr(producto.nombre)}"
        >`)
    .join("");

  const controlesGaleria = listaImagenes.length > 1

    ? `
      <button type="button" class="gal-btn gal-prev" onclick="galMover(this, -1)" aria-label="Foto anterior">&#8249;</button>
      <button type="button" class="gal-btn gal-next" onclick="galMover(this, 1)" aria-label="Foto siguiente">&#8250;</button>

      <div class="gal-puntos">
        ${listaImagenes.map((_, i) => `<span class="gal-punto${i === 0 ? " activo" : ""}"></span>`).join("")}
      </div>
    `

    : "";

  const bloqueGaleria = `
    <div class="galeria">

      <div class="galeria-pista">
        ${imagenesHTML}
      </div>

      ${controlesGaleria}

    </div>
  `;


  // ========================================
  // SELECTOR DE COLOR
  // ========================================

  const bloqueColores = (!noDisponible && listaColores.length)

    ? `
      <div class="colores-wrap">

        <span class="colores-label">Elige tu color:</span>

        <div class="colores-opciones">
          ${listaColores.map(c => `<span class="color-op" data-color="${escaparAttr(c)}" onclick="elegirColor(this)">${escaparAttr(c)}</span>`).join("")}
        </div>

      </div>
    `

    : "";


  // ========================================
  // BLOQUE DESCRIPCIÓN
  // ========================================

  const bloqueDescripcion = descripcion

    ? (
        descripcion.length > 60

        ? `
          <input
            type="checkbox"
            id="${descId}"
            class="desc-toggle-check"
          >

          <div class="descripcion-wrap">

            <p class="descripcion-producto">
              ${descripcion}
            </p>

            <label
              for="${descId}"
              class="desc-ver-mas"
            >
              Ver más
            </label>

            <label
              for="${descId}"
              class="desc-ver-menos"
            >
              Ver menos
            </label>

          </div>
        `

        : `
          <p class="descripcion-producto descripcion-corta">
            ${descripcion}
          </p>
        `
      )

    : "";


  // ========================================
  // DATOS PARA WHATSAPP
  // ========================================

  const precioTextoWA =
    tieneRebaja
      ? precioRebajaFormato
      : precioFormato;


  const nombreEscapado =
    producto.nombre
      .replace(/'/g, "\\'");


  // ========================================
  // BOTONES
  // ========================================

  const bloqueAcciones = noDisponible

    ? `
      <div class="acciones-card">

        <span class="texto-no-disponible">
          No disponible
        </span>

      </div>
    `

    : `
      <div class="acciones-card">


        <!-- AGREGAR AL CARRITO -->

        <a
          href="#"
          class="precio"
          onclick="
            agregarDesdeCard(
              this,
              '${nombreEscapado}',
              ${precioCobrar},
              '${imgUrl}'
            );
            return false;
          "
        >
          🛒 Agregar al carrito
        </a>


        <!-- PREGUNTAR -->

        <a
          href="#"
          class="btn-consultar"
          onclick="
            consultar(
              '${nombreEscapado}',
              '${precioTextoWA}',
              '${imgUrl}'
            );
            return false;
          "
        >
          💬 Preguntar por producto
        </a>


        <!-- COMPRAR YA -->

        <a
          href="#"
          class="btn-comprar"
          onclick="
            comprarYaDesdeCard(
              this,
              '${nombreEscapado}',
              ${precioCobrar},
              '${imgUrl}'
            );
            return false;
          "
        >
          🛍️ Comprar ya
        </a>


      </div>
    `;


  // ========================================
  // CARD COMPLETA
  // ========================================

  return `

    <div class="card${noDisponible ? " card-no-disponible" : ""}">

      ${badgeOferta}

      ${badgeNoDisponible}


      ${bloqueGaleria}


      <h3>
        ${producto.nombre}
      </h3>


      ${bloqueDescripcion}


      ${bloquePrecio}


      ${bloqueColores}


      ${bloqueAcciones}

    </div>

  `;
}


// ==========================================
// CARGAR PRODUCTOS
// ==========================================

function cargarProductos(categoria) {

  const contenedor =
    document.getElementById("productos");


  if (!contenedor) {

    console.error(
      "No existe el elemento #productos."
    );

    return;

  }


  contenedor.innerHTML =
    "<p style='color:#d4af37; padding:20px;'>Cargando productos...</p>";


  fetch(SHEET_URL)

    .then(res => {

      if (!res.ok) {
        throw new Error(
          "No se pudo conectar con Google Sheets"
        );
      }

      return res.text();

    })


    .then(csv => {

      console.log(
        "Google Sheets DMAR cargado correctamente."
      );


      const todos =
        parsearCSV(csv);


      console.log(
        "Productos encontrados:",
        todos.length
      );


      // ======================================
      // FILTRAR POR CATEGORÍA
      // ======================================

      const filtrados =
        todos.filter(p =>

          p.categoria &&
          p.categoria.trim().toLowerCase() ===
          categoria.toLowerCase()

          &&

          p.nombre &&
          p.imagen

        );


      // ======================================
      // NO HAY PRODUCTOS
      // ======================================

      if (filtrados.length === 0) {

        contenedor.innerHTML =
          "<p style='color:#d4af37; padding:20px;'>No hay productos en esta categoría aún.</p>";

        return;

      }


      // ======================================
      // MOSTRAR PRODUCTOS
      // ======================================

      contenedor.innerHTML =
        filtrados
          .map(crearCard)
          .join("");

    })


    .catch(err => {

      console.error(
        "Error cargando productos DMAR:",
        err
      );


      contenedor.innerHTML =
        "<p style='color:red; padding:20px;'>Error cargando productos. Revisa la conexión con Google Sheets.</p>";

    });

}
