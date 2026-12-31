// =====================================================
// LÓGICA DE REGISTRO E INICIO DE SESIÓN CON PYTHON
// =====================================================

document.addEventListener("DOMContentLoaded", () => {
    const formLogin = document.getElementById("form-login");
    const formRegistro = document.getElementById("form-registro");

    // 1. Manejo del Inicio de Sesión (Login)
    if (formLogin) {
        formLogin.addEventListener("submit", async (e) => {
            e.preventDefault();
            const email = document.getElementById("login-email").value.trim();
            const password = document.getElementById("login-password").value.trim();

            // IF: validación básica de campos vacíos
            if (!email || !password) {
                alert("Por favor completa todos los campos.");
                return;
            }

            try {
                const respuesta = await fetch('http://127.0.0.1:8000/api/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, password })
                });

                const data = await respuesta.json();

                // IF / ELSE: Evaluar si el servidor autorizó el acceso
                if (respuesta.ok) {
                    alert("¡Bienvenido de nuevo, " + data.usuario + "!");
                    localStorage.setItem("userName", data.usuario);
                    localStorage.setItem("userEmail", email);
                    localStorage.setItem("userAvatar", data.avatar);
                    window.location.href = "index.html"; // Redirige al chat
                } else {
                    alert("Error: " + (data.detail || "Credenciales incorrectas."));
                }
            } catch (error) {
                console.error("Error de conexión:", error);
                alert("No se pudo conectar con el servidor backend en Python.");
            }
        });
    }

    // 2. Manejo del Registro de Cuenta Nueva
    if (formRegistro) {
        formRegistro.addEventListener("submit", async (e) => {
            e.preventDefault();
            const nombre = document.getElementById("reg-nombre").value.trim();
            const email = document.getElementById("reg-email").value.trim();
            const password = document.getElementById("reg-password").value.trim();
            const avatarFinal = typeof avatarSeleccionado !== 'undefined' ? avatarSeleccionado : "assets/logosinfondo.jpg";

            // IF 1: Validar longitud de contraseña
            if (password.length < 6) {
                alert("La contraseña debe tener al menos 6 caracteres.");
                return;
            }

            // IF 2: Validar campos obligatorios
            if (!nombre || !email) {
                alert("Por favor completa todos los campos.");
                return;
            }

            try {
                const respuesta = await fetch('http://127.0.0.1:8000/api/registro', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        nombre: nombre,
                        email: email,
                        password: password,
                        avatar: avatarFinal
                    })
                });

                const data = await respuesta.json();

                // IF / ELSE: Evaluar respuesta del registro en Python
                if (respuesta.ok) {
                    alert("¡Cuenta creada con éxito! Redirigiendo...");
                    localStorage.setItem("userName", nombre);
                    localStorage.setItem("userEmail", email);
                    localStorage.setItem("userAvatar", avatarFinal);
                    window.location.href = "index.html"; // Redirige al chat
                } else {
                    alert("Error: " + (data.detail || "No se pudo completar el registro."));
                }
            } catch (error) {
                console.error("Error de conexión:", error);
                alert("No se pudo conectar con el servidor backend en Python.");
            }
        });
    }
});