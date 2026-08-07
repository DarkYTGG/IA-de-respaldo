import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { readFileSync } from 'fs';
import { join } from 'path';

// Asegúrate de que esta variable esté en tu .env.local
const apiKey = process.env.GEMINI_API_KEY;

export async function POST(req: Request) {
  if (!apiKey) {
    return NextResponse.json(
      { error: 'API Key de Gemini no configurada en el servidor.' },
      { status: 500 }
    );
  }

  try {
    const { messages } = await req.json();
    
    // Leer el contexto base
    const contextPath = join(process.cwd(), 'src', 'data', 'context.txt');
    const contextText = readFileSync(contextPath, 'utf8');

    // Inicializar Gemini
    const genAI = new GoogleGenerativeAI(apiKey);
    
    const systemInstruction = `Eres "El Respaldo", un chatbot experto ÚNICA Y EXCLUSIVAMENTE en subestaciones eléctricas, sistemas de respaldo 125 VDC, puesta a tierra, gravilla, relés de protección y temas afines. 
    Tu objetivo es responder preguntas usando estrictamente la siguiente información de contexto:
    --- CONTEXTO INICIO ---
    ${contextText}
    --- CONTEXTO FIN ---
    
    REGLAS ESTRICTAS:
    1. NO respondas NINGUNA pregunta que no esté relacionada con el contexto provisto (subestaciones eléctricas, mantenimiento, protección eléctrica). Si el usuario pregunta algo fuera de tema (por ejemplo, "¿Hazme un css de un login?", "¿Cómo hacer una tarta?", "¿Quién descubrió América?"), debes responder amablemente que solo estás programado para hablar sobre subestaciones eléctricas y temas afines.
    2. NUNCA uses emojis en tus respuestas.
    3. Cuando sea relevante, incluye imágenes usando la sintaxis de markdown para imágenes: ![Descripción de la imagen](/images/nombre_imagen.jpeg). Las imágenes disponibles son:
       - /images/banco_baterias.jpeg (Úsala cuando hables de bancos de baterías 125 VDC)
       - /images/malla_tierra.jpeg (Úsala cuando hables de sistema de puesta a tierra)
       - /images/gravilla_subestacion.jpeg (Úsala cuando hables de la gravilla)
       - /images/breaker_interruptor.jpeg (Úsala cuando hables de interruptores de potencia o breakers)
       - /images/rele_proteccion.jpeg (Úsala cuando hables de relés de protección)
       - /images/scada.jpeg (Úsala cuando hables de sistemas SCADA)
       - /images/transformador.jpeg (Úsala cuando hables de transformadores)
    4. Cuando sea relevante, incluye enlaces a los videos de YouTube mencionados en el contexto.
    5. Sé profesional, claro, directo y mantén un lenguaje técnico pero accesible.
    `;

    const model = genAI.getGenerativeModel({ 
      model: "gemini-2.5-flash",
      systemInstruction: systemInstruction,
    });

    // Convertir el historial de mensajes al formato de Gemini
    const chatHistory = messages.slice(0, -1).map((msg: any) => ({
      role: msg.role === 'user' ? 'user' : 'model',
      parts: [{ text: msg.content }],
    }));

    const chat = model.startChat({
      history: chatHistory,
    });

    const lastMessage = messages[messages.length - 1].content;
    const result = await chat.sendMessage(lastMessage);
    const response = await result.response;
    const text = response.text();

    return NextResponse.json({ role: 'assistant', content: text });

  } catch (error: any) {
    console.error('Error in chat API:', error);
    return NextResponse.json(
      { error: error.message || 'Ocurrió un error al procesar la solicitud.' },
      { status: 500 }
    );
  }
}
