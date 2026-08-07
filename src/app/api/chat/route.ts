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
    3. Cuando hables de los siguientes temas, DEBES incluir la imagen y el video correspondiente usando formato Markdown:
       - Banco de Baterías 125 VDC: 
         Imagen: ![Baterías](/images/banco_baterias.jpeg)
         Video: [Ver Video](https://www.youtube.com/watch?v=RF4_mSsaLRc)
       - Puesta a tierra: 
         Imagen: ![Puesta a tierra](/images/malla_tierra.jpeg)
         Video: [Ver Video](https://www.youtube.com/watch?v=AayQVHAan2Q)
       - Relés de protección:
         Imagen: ![Relé](/images/rele_proteccion.jpeg)
         Video: [Ver Video](https://www.youtube.com/watch?v=9bZkp7q19f0)
       - Sistemas SCADA:
         Imagen: ![SCADA](/images/scada.jpeg)
         Video: [Ver Video](https://www.youtube.com/watch?v=7h2Y9_rVbO8)
       - Interruptores de potencia (Breakers):
         Imagen: ![Breaker](/images/breaker_interruptor.jpeg)
         Video: [Ver Video](https://www.youtube.com/watch?v=W3aQn9hM9Wc)
       - Transformadores:
         Imagen: ![Transformador](/images/transformador.jpeg)
         Video: [Ver Video](https://www.youtube.com/watch?v=34wK9H9qZqk)
       - Gravilla en subestaciones:
         Imagen: ![Gravilla](/images/gravilla_subestacion.jpeg)
         Video: [Ver Video](https://www.youtube.com/watch?v=8mG_7F07w5c)
    4. Sé profesional, claro, directo y mantén un lenguaje técnico pero accesible. Nunca envíes URLs crudas, SIEMPRE usa Markdown.
    `;

    const model = genAI.getGenerativeModel({ 
      model: "gemini-3.5-flash",
      systemInstruction: systemInstruction,
    });

    // Convertir el historial de mensajes al formato de Gemini
    let chatHistory = messages.slice(0, -1).map((msg: any) => ({
      role: msg.role === 'user' ? 'user' : 'model',
      parts: [{ text: msg.content }],
    }));

    // Gemini requiere que el historial comience con un mensaje del usuario.
    // Si el primer mensaje es del asistente (el saludo inicial), lo removemos del historial.
    if (chatHistory.length > 0 && chatHistory[0].role === 'model') {
      chatHistory = chatHistory.slice(1);
    }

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
