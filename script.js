// =====================================================
// CONFIGURACIÓN DE NUTRIFRIEND
// =====================================================

// URL del servidor backend en Python (FastAPI)
const BACKEND_URL =
    window.NUTRIFRIEND_BACKEND_URL || "http://127.0.0.1:8000/api/chat";

// Modo demostración deshabilitado por defecto al usar el backend
const DEMO_MODE = false;


// =====================================================
// ELEMENTOS DEL HTML
// =====================================================

const input = document.getElementById("messageInput");
const button = document.getElementById("sendButton");
const messagesList = document.getElementById("messagesList");
const chatMessages = document.getElementById("chatMessages");
const newChatBtn = document.getElementById("newChatButton");


// =====================================================
// VARIABLES DEL CHAT
// =====================================================

let historial = [];
let isSending = false;


// =====================================================
// CARGAR DATOS DEL USUARIO (Sesión de registro.html)
// =====================================================

document.addEventListener("DOMContentLoaded", () => {
    const nombreUsuario = localStorage.getItem("userName");
    const avatarUsuario = localStorage.getItem("userAvatar");

    if (nombreUsuario) {
        console.log("Sesión activa de:", nombreUsuario);
    }
});


// =====================================================
// AJUSTAR AUTOMÁTICAMENTE EL CAMPO DE TEXTO
// =====================================================

function resizeInput() {
    input.style.height = "auto";
    input.style.height = `${Math.min(input.scrollHeight, 120)}px`;
    input.style.overflowY = input.scrollHeight > 120 ? "auto" : "hidden";

    button.disabled = !input.value.trim() || isSending;
}


// =====================================================
// MOVER EL CHAT HACIA EL ÚLTIMO MENSAJE
// =====================================================

function scrollToBottom() {
    requestAnimationFrame(() => {
        chatMessages.scrollTop = chatMessages.scrollHeight;
    });
}


// =====================================================
// AGREGAR MENSAJES AL CHAT
// =====================================================

function agregarMensaje(nombre, texto, clase, esTemporal = false) {
    const isUser = clase === "user-message";

    // Contenedor principal del mensaje
    const row = document.createElement("article");
    row.className = `fila-mensaje ${isUser ? "user" : "bot"}`;

    // Caja del mensaje
    const message = document.createElement("div");
    message.className = `mensaje ${isUser ? "mensaje-usuario" : "mensaje-bot"}`;

    // Nombre de quien envía el mensaje
    const messageName = document.createElement("div");
    messageName.className = isUser ? "nombre-usuario" : "nombre-bot";
    
    // Si es el usuario, podemos poner su nombre real del localStorage si existe
    if (isUser) {
        const nombreReal = localStorage.getItem("userName") || nombre;
        messageName.textContent = nombreReal;
    } else {
        messageName.textContent = nombre;
    }

    // Contenedor de contenido
    const contentBox = document.createElement("div");
    contentBox.className = "contenido-respuesta";

    if (esTemporal) {
        contentBox.innerHTML = `
            <div class="indicador-escribiendo">
                <span></span>
                <span></span>
                <span></span>
            </div>
        `;
    } else {
        renderizarTexto(contentBox, texto, isUser);
    }

    message.append(messageName, contentBox);

    // Avatar
    const avatar = document.createElement("div");
    avatar.className = "avatar";
    avatar.setAttribute("aria-hidden", "true");

    const image = document.createElement("img");
    
    if (isUser) {
        // Cargar el avatar del usuario guardado en el registro o uno por defecto
        image.src = localStorage.getItem("userAvatar") || "assets/logosinfondo.jpg";
    } else {
        image.src = "assets/nutrifriend-logo.png";
    }

    image.alt = nombre;
    avatar.appendChild(image);

    // Ensamble de la fila según el tipo de usuario
    if (isUser) {
        row.append(message, avatar);
    } else {
        row.append(avatar, message);
    }

    messagesList.appendChild(row);
    scrollToBottom();

    return { row, message, contentBox };
}

// Función auxiliar para formatear texto (Markdown para el Bot, Texto Plano para el Usuario)
function renderizarTexto(contenedor, texto, esUsuario) {
    if (!esUsuario && typeof marked !== "undefined") {
        contenedor.innerHTML = marked.parse(texto);
    } else {
        const paragraph = document.createElement("p");
        paragraph.textContent = texto;
        contenedor.innerHTML = "";
        contenedor.appendChild(paragraph);
    }
}


// =====================================================
// RESPUESTAS DEL MODO DEMOSTRACIÓN
// =====================================================

function respuestaDemostracion(texto) {
    const mensaje = texto.toLowerCase();

    if (/alerg|intoler|celia/.test(mensaje)) {
        return "Claro. ¿Qué alimento debes evitar, qué edad tienes y existe alguna condición médica que también debamos considerar?";
    }

    if (/desayun/.test(mensaje)) {
        return "Una opción sencilla es combinar proteína, fibra y fruta:\n- Yogur natural con avena y fruta\n- Huevo con tortilla y verduras\n\n¿Tienes alguna alergia o ingrediente que prefieras evitar?";
    }

    if (/diabet|hipert|m[eé]dic|condici/.test(mensaje)) {
        return "Puedo darte orientación general, pero un plan para una condición médica debe validarlo un profesional. Cuéntame tu edad, alergias y las indicaciones que ya recibiste.";
    }

    if (/h[aá]bito|mejorar|empez/.test(mensaje)) {
        return "Puedes comenzar con un cambio pequeño:\n1. Agregar verduras a una comida\n2. Beber agua con regularidad\n3. Planear una colación saludable\n\n¿Cuál te resultaría más fácil?";
    }

    return "Puedo ayudarte con ideas de comidas, recetas y hábitos saludables. Cuéntame tu objetivo, edad, alergias y si existe alguna condición médica que debamos considerar.";
}


// =====================================================
// CONEXIÓN CON EL BACKEND FASTAPI (PYTHON)
// =====================================================

async function consultarBackend() {
    const response = await fetch(BACKEND_URL, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            messages: historial
        })
    });

    const data = await response.json();

    if (!response.ok) {
        console.error("Error recibido del backend de Python:", data);
        throw new Error(
            data.detail || "No fue posible conectar con el servidor de NutriFriend."
        );
    }

    return data.reply || "No recibí una respuesta.";
}


// =====================================================
// ENVIAR MENSAJE
// =====================================================

async function enviarMensaje() {
    if (isSending) return;

    const texto = input.value.trim();
    if (!texto) return;

    isSending = true;
    button.disabled = true;

    // 1. Mostrar mensaje del usuario
    agregarMensaje("Tú", texto, "user-message");

    // 2. Guardar en historial
    historial.push({
        role: "user",
        content: texto
    });

    // 3. Limpiar campo de texto
    input.value = "";
    resizeInput();

    // 4. Mostrar indicador "escribiendo..."
    const temporal = agregarMensaje("NutriFriend", "", "bot-message", true);

    try {
        let respuesta;

        if (DEMO_MODE) {
            await new Promise(resolve => setTimeout(resolve, 800));
            respuesta = respuestaDemostracion(texto);
        } else {
            respuesta = await consultarBackend();
        }

        // 5. Reemplazar indicador por la respuesta
        renderizarTexto(temporal.contentBox, respuesta, false);

        // 6. Guardar respuesta en el historial
        historial.push({
            role: "assistant",
            content: respuesta
        });

    } catch (error) {
        console.error("Error de NutriFriend:", error);
        renderizarTexto(
            temporal.contentBox,
            "No pude conectarme en este momento. Revisa que el servidor de Python esté ejecutándose e inténtalo de nuevo.",
            false
        );
    } finally {
        isSending = false;
        resizeInput();
        input.focus();
        scrollToBottom();
    }
}


// =====================================================
// REINICIAR CHAT
// =====================================================

function nuevoChat() {
    historial = [];
    messagesList.innerHTML = `
        <article class="fila-mensaje bot">
            <div class="avatar">
                <img src="assets/nutrifriend-logo.png" alt="NutriFriend">
            </div>
            <div class="mensaje mensaje-bot">
                <div class="nombre-bot">NutriFriend</div>
                <div class="contenido-respuesta">
                    <p>¡Hola! Soy tu asistente de nutrición NutriFriend. ¿En qué puedo ayudarte hoy?</p>
                </div>
            </div>
        </article>
    `;
    input.value = "";
    resizeInput();
    input.focus();
}


// =====================================================
// EVENTOS Y CONFIGURACIÓN INICIAL
// =====================================================

button.addEventListener("click", enviarMensaje);

input.addEventListener("input", resizeInput);

input.addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        enviarMensaje();
    }
});

if (newChatBtn) {
    newChatBtn.addEventListener("click", nuevoChat);
}

// Inicializar campo
resizeInput();