// Tiempo que dura una historia: 24 horas en milisegundos
// PARA PROBAR cámbialo a 10 segundos: var DURACION_HISTORIA = 10 * 1000;
var DURACION_HISTORIA = 24 * 60 * 60 * 1000;

// Tiempo que se muestra cada historia en el visor (3 segundos)
var TIEMPO_VISTA = 3000;

// Tamaño máximo de las imágenes
var ANCHO_MAXIMO = 1080;
var ALTO_MAXIMO = 1920;

var historias = [];
var indiceActual = 0;
var temporizador;
var inicioToque = 0;

// Elementos de la página
var inputImagen = document.getElementById("inputImagen");
var listaHistorias = document.getElementById("listaHistorias");
var mensaje = document.getElementById("mensaje");
var visor = document.getElementById("visor");
var contenido = document.getElementById("contenido");
var barras = document.getElementById("barras");
var imagenVisor = document.getElementById("imagenVisor");

// Eventos
inputImagen.addEventListener("change", procesarImagen);
document.getElementById("btnCerrar").addEventListener("click", cerrarVisor);
document.getElementById("btnSiguiente").addEventListener("click", siguienteHistoria);
document.getElementById("btnAnterior").addEventListener("click", anteriorHistoria);

// Deslizar con el dedo (swipe)
contenido.addEventListener("touchstart", function (evento) {
    inicioToque = evento.touches[0].clientX;
});

contenido.addEventListener("touchend", function (evento) {
    var diferencia = evento.changedTouches[0].clientX - inicioToque;
    if (diferencia < -50) {
        siguienteHistoria();
    }
    if (diferencia > 50) {
        anteriorHistoria();
    }
});

// Al abrir la página
cargarHistorias();
if (borrarVencidas()) {
    guardarHistorias();
}
dibujarLista();

// Revisa cada segundo si alguna historia ya venció
setInterval(function () {
    if (borrarVencidas()) {
        guardarHistorias();
        cerrarVisor();
        dibujarLista();
    }
}, 1000);

// ---------- localStorage ----------

function cargarHistorias() {
    try {
        historias = JSON.parse(localStorage.getItem("historias")) || [];
    } catch (error) {
        historias = [];
    }
}

function guardarHistorias() {
    try {
        localStorage.setItem("historias", JSON.stringify(historias));
        return true;
    } catch (error) {
        return false;
    }
}

// Quita las historias que ya pasaron el tiempo. Devuelve true si borró alguna
function borrarVencidas() {
    var ahora = Date.now();
    var vigentes = [];
    for (var i = 0; i < historias.length; i++) {
        if (ahora - historias[i].fecha < DURACION_HISTORIA) {
            vigentes.push(historias[i]);
        }
    }
    var hayBorradas = vigentes.length != historias.length;
    historias = vigentes;
    return hayBorradas;
}

// ---------- Subir imagen ----------

function procesarImagen(evento) {
    var archivo = evento.target.files[0];
    mensaje.textContent = "";

    if (!archivo) {
        return;
    }
    if (archivo.type.indexOf("image/") != 0) {
        mensaje.textContent = "Solo puedes subir imágenes.";
        return;
    }

    var lector = new FileReader();
    lector.onload = function () {
        var imagen = new Image();
        imagen.onload = function () {
            reducirYGuardar(imagen);
        };
        imagen.src = lector.result;
    };
    lector.readAsDataURL(archivo);

    // Permite elegir la misma imagen otra vez
    evento.target.value = "";
}

// Reduce la imagen a máximo 1080x1920 y la convierte a base64
function reducirYGuardar(imagen) {
    var escala = Math.min(1, ANCHO_MAXIMO / imagen.width, ALTO_MAXIMO / imagen.height);
    var ancho = Math.round(imagen.width * escala);
    var alto = Math.round(imagen.height * escala);

    var lienzo = document.createElement("canvas");
    lienzo.width = ancho;
    lienzo.height = alto;
    lienzo.getContext("2d").drawImage(imagen, 0, 0, ancho, alto);

    var base64 = lienzo.toDataURL("image/jpeg", 0.8);

    historias.push({
        id: Date.now(),
        imagen: base64,
        fecha: Date.now()
    });

    // Si localStorage se llena, se quita la historia y se avisa
    if (!guardarHistorias()) {
        historias.pop();
        mensaje.textContent = "No hay espacio para más historias. Espera a que venzan las anteriores.";
        return;
    }

    dibujarLista();
}

// ---------- Lista de historias ----------

function dibujarLista() {
    listaHistorias.innerHTML = "";

    for (var i = 0; i < historias.length; i++) {
        var boton = document.createElement("button");
        boton.className = "historia";
        boton.setAttribute("data-indice", i);

        var miniatura = document.createElement("img");
        miniatura.src = historias[i].imagen;
        miniatura.alt = "Historia " + (i + 1);

        boton.appendChild(miniatura);
        boton.addEventListener("click", function (evento) {
            var indice = Number(evento.currentTarget.getAttribute("data-indice"));
            abrirVisor(indice);
        });
        listaHistorias.appendChild(boton);
    }
}

// ---------- Visor ----------

function abrirVisor(indice) {
    visor.classList.remove("oculto");
    mostrarHistoria(indice);
}

function cerrarVisor() {
    clearTimeout(temporizador);
    visor.classList.add("oculto");
}

function mostrarHistoria(indice) {
    clearTimeout(temporizador);
    indiceActual = indice;
    imagenVisor.src = historias[indice].imagen;

    // Una barra de progreso por cada historia
    barras.innerHTML = "";
    for (var i = 0; i < historias.length; i++) {
        var segmento = document.createElement("div");
        segmento.className = "segmento";
        if (i < indice) {
            segmento.className = "segmento llena";
        }
        if (i == indice) {
            segmento.className = "segmento activa";
        }
        var relleno = document.createElement("div");
        relleno.className = "relleno";
        segmento.appendChild(relleno);
        barras.appendChild(segmento);
    }

    // Después de 3 segundos pasa a la siguiente
    temporizador = setTimeout(siguienteHistoria, TIEMPO_VISTA);
}

function siguienteHistoria() {
    if (indiceActual < historias.length - 1) {
        mostrarHistoria(indiceActual + 1);
    } else {
        cerrarVisor();
    }
}

function anteriorHistoria() {
    if (indiceActual > 0) {
        mostrarHistoria(indiceActual - 1);
    } else {
        mostrarHistoria(0);
    }
}