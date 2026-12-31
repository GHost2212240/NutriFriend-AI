# NutriFriend AI

Chatbot de orientación nutricional con IA. Responde preguntas sobre alimentación, recetas y hábitos saludables en español, con reglas para no diagnosticar ni sustituir a profesionales de la salud.

## Tecnologías
- Frontend: HTML, CSS y JavaScript (responsive, con modo demostración sin API)
- Backend: Python con FastAPI y Uvicorn
- IA: API de Groq (la clave se lee desde variables de entorno, nunca se sube al repo)
- Datos: limpieza y normalización de más de 7,790 registros de USDA FoodData Central con pandas y numpy

## Funciones
- Chat de orientación alimenticia con respuestas en español
- Registro e inicio de sesión de usuarios con avatar
- Interfaz adaptable a escritorio y móvil

## Cómo ejecutarlo
1. Crea un archivo `.env` a partir de `.env.example` con tu clave de Groq.
2. Instala dependencias: `pip install -r backend/requirements.txt`
3. Ejecuta el backend: `uvicorn backend.main:app --reload`
4. Abre `index.html` en el navegador.

## Autor
Bryan Luis Islas — proyecto desarrollado en equipo en la UTN.
