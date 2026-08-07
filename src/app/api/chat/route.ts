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
    3. REGLA ESTRICTA DE RECURSOS: Cuando hables de los siguientes temas, DEBES incluir SOLO LA IMAGEN Y EL VIDEO que corresponden EXACTAMENTE al tema principal de tu respuesta. NUNCA mezcles una imagen de un tema con el video de otro. NUNCA incluyas más de un bloque de imagen/video por respuesta.
       - Banco de Baterías 125 VDC (Respaldo): 
         Imagen: ![Baterías](/images/125%20VDC1.jpg)
         Video: [Ver Video](https://www.youtube.com/watch?v=KMIANG5MRtg)
       - Puesta a tierra: 
         Imagen: ![Puesta a tierra](/images/Aterramiento1.jpg)
         Video: [Ver Video](https://www.youtube.com/watch?v=9ncNurtDFpQ)
       - Relés de protección:
         Imagen: ![Relé](/images/rele_proteccion.jpeg)
         Video: [Ver Video](https://www.youtube.com/watch?v=qe1a6BdK2Og)
       - Sistemas SCADA:
         Imagen: ![SCADA](/images/SCADA1.jpg)
         Video: [Ver Video](https://www.youtube.com/watch?v=tNM4Zxm41xA)
       - Interruptores de potencia (Breakers):
         Imagen: ![Breaker](/images/Breaker1.jpg)
         Video: [Ver Video](https://www.youtube.com/watch?v=SAiuVhf5wxM)
       - Transformadores:
         Imagen: ![Transformador](/images/transformador.jpeg)
         Video: [Ver Video](https://www.youtube.com/watch?v=-Aag8MvDoOo)
       - Gravilla en subestaciones:
         Imagen: ![Gravilla](/images/Gravilla1.jpg)
         Video: [Ver Video](https://www.youtube.com/watch?v=iYJn8Y-kML4)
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

    // Eliminar el mensaje inicial del asistente si es el primero (Gemini requiere que empiece con user)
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
