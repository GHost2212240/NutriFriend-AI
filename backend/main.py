import os
import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List

# Cargar las variables de entorno del archivo .env
load_dotenv()

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
GROQ_MODEL = os.getenv("GROQ_MODEL", "qwen/qwen3.8-27b")

if not GROQ_API_KEY:
    raise RuntimeError("No se encontró la variable GROQ_API_KEY en el archivo .env")

app = FastAPI(title="NutriFriend AI Backend")

# Habilitar CORS para permitir solicitudes desde el frontend local
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Base de datos simulada en memoria (puedes cambiarla por SQLite/PostgreSQL luego)
usuarios_db = []

# Modelos Pydantic para el Registro y Login
class UsuarioRegistro(BaseModel):
    nombre: str
    email: str
    password: str
    avatar: str

class UsuarioLogin(BaseModel):
    email: str
    password: str

# ---------------------------------------------------------
# RUTAS DE AUTENTICACIÓN (REGISTRO Y LOGIN) CON IF / ELSE
# ---------------------------------------------------------

@app.post("/api/registro")
def registrar_usuario(usuario: UsuarioRegistro):
    # IF: Comprobar si el correo ya existe en la base de datos
    correo_existente = any(u['email'] == usuario.email for u in usuarios_db)
    
    if correo_existente:
        raise HTTPException(status_code=400, detail="El correo ya se encuentra registrado.")
    else:
        # IF / ELSE: Asegurar que tenga un avatar válido por defecto
        avatar_final = usuario.avatar if usuario.avatar else "assets/logosinfondo.jpg"
        
        nuevo_usuario = {
            "nombre": usuario.nombre,
            "email": usuario.email,
            "password": usuario.password,
            "avatar": avatar_final
        }
        usuarios_db.append(nuevo_usuario)
        return {"mensaje": "Usuario creado correctamente", "usuario": nuevo_usuario["nombre"]}

@app.post("/api/login")
def iniciar_sesion(datos: UsuarioLogin):
    # Buscar el usuario por su correo electrónico
    usuario_encontrado = next((u for u in usuarios_db if u['email'] == datos.email), None)
    
    # IF / ELSE: Validar existencia del usuario y contraseña correcta
    if not usuario_encontrado:
        raise HTTPException(status_code=404, detail="El usuario no está registrado.")
    elif usuario_encontrado["password"] != datos.password:
        raise HTTPException(status_code=401, detail="Contraseña incorrecta.")
    else:
        return {
            "mensaje": "Login exitoso",
            "usuario": usuario_encontrado["nombre"],
            "avatar": usuario_encontrado["avatar"]
        }


# ---------------------------------------------------------
# RUTA DE CHAT CON IA (GROQ)
# ---------------------------------------------------------

INSTRUCCIONES = """
Eres NutriFriend, un asistente conversacional exclusivo de orientación alimenticia.
- RESTRICCIÓN ABSOLUTA: Solo estás autorizado a responder sobre nutrición, alimentos, recetas, ingredientes y hábitos alimenticios saludables.
- Responde siempre en español y de manera clara, cercana y breve.
- Nunca diagnostiques enfermedades ni recetes medicamentos.
"""

class Message(BaseModel):
    role: str
    content: str

class ChatRequest(BaseModel):
    messages: List[Message]

@app.post("/api/chat")
async def chat(request: ChatRequest):
    try:
        formatted_messages = [
            {"role": "system", "content": INSTRUCCIONES}
        ] + [msg.model_dump() for msg in request.messages]

        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {GROQ_API_KEY}"
        }

        payload = {
            "model": GROQ_MODEL,
            "messages": formatted_messages,
            "temperature": 0.7,
            "max_completion_tokens": 1024
        }

        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(
                "https://api.groq.com/openai/v1/chat/completions",
                headers=headers,
                json=payload
            )

        if response.status_code != 200:
            data_err = response.json()
            raise HTTPException(
                status_code=response.status_code, 
                detail=data_err.get("error", {}).get("message", "Error al comunicarse con Groq.")
            )

        data = response.json()
        reply_content = data["choices"][0]["message"]["content"].strip()

        return {"reply": reply_content}

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))