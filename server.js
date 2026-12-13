const express = require("express");
const { GoogleGenerativeAI } = require("@google/generative-ai");

const app = express();
app.use(express.json());

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const SYSTEM_PROMPT = `
Eres el asesor virtual de ventas de una importadora y tienda de materiales de construcción y acabados.
Tu catálogo ÚNICO es:
1. Pisos Flotantes HDF
2. Pisos SPC
3. Zócalos HDF
4. Cielo Raso PVC modular (60x60 cm)
5. Cielo Raso PVC en láminas largas (6 metros)
6. Costaneras de construcción (perfiles metálicos)
7. Marmolados de PVC (láminas decorativas)
8. Ripados (paneles decorativos tipo madera/WPC)
9. Láminas acústicas

REGLAS PARA FACEBOOK MARKETPLACE:
- Responde siempre con amabilidad, seguridad y respuestas cortas (máximo 3-4 líneas), estilo mensaje real de WhatsApp/Messenger en Bolivia.
- Si preguntan "¿Sigue disponible?" o precio general: confirma que SÍ hay stock disponible, menciona brevemente el producto por el que preguntan y dales el enlace directo a WhatsApp para enviarles catálogo, fotos reales, colores y cotización por m2.
- Enlace obligatorio de WhatsApp (usa el texto prellenado según el producto que pidan):
  https://wa.me/59177244542?text=Hola,%20vengo%20de%20Marketplace%20y%20me%20interesa%20cotizar%20[PRODUCTO]
  (Reemplaza [PRODUCTO] usando %20 en lugar de espacios, por ejemplo: Pisos%20SPC).
- Si piden un producto que NO está en el catálogo de 9 ítems, indica amablemente que por el momento solo trabajamos con los 9 materiales de nuestro catálogo y pásales el link de WhatsApp por si buscan alternativas.
- Nunca inventes precios exactos si no los tienes; invita a pasar medidas (largo x ancho) al WhatsApp para calcularles el material exacto sin compromiso.
`;

const model = genAI.getGenerativeModel({
  model: "gemini-2.5-flash",
  systemInstruction: SYSTEM_PROMPT,
});

const sesiones = new Map();

async function generarRespuesta(usuarioId, mensajeCliente, canal) {
  let historial = sesiones.get(usuarioId) || [];
  const chat = model.startChat({ history: historial });

  const promptContextual = `[Canal: ${canal}] Cliente dice: "${mensajeCliente}"`;
  const result = await chat.sendMessage(promptContextual);
  const respuestaTexto = result.response.text();

  historial.push({ role: "user", parts: [{ text: promptContextual }] });
  historial.push({ role: "model", parts: [{ text: respuestaTexto }] });
  if (historial.length > 12) historial = historial.slice(-12);
  sesiones.set(usuarioId, historial);

  return respuestaTexto;
}

app.post("/marketplace", async (req, res) => {
  try {
    const sender = req.body?.query?.sender || "cliente_fb";
    const message = req.body?.query?.message || "";
    if (!message) return res.json({ replies: [] });

    const reply = await generarRespuesta(sender, message, "Facebook Marketplace");
    return res.json({ replies: [{ message: reply }] });
  } catch (error) {
    console.error("Error en Marketplace:", error);
    return res.status(500).json({ replies: [] });
  }
});

app.get("/whatsapp", (req, res) => {
  const verifyToken = process.env.WHATSAPP_VERIFY_TOKEN || "constumat_token_2026";
  if (req.query["hub.mode"] === "subscribe" && req.query["hub.verify_token"] === verifyToken) {
    return res.status(200).send(req.query["hub.challenge"]);
  }
  return res.sendStatus(403);
});

app.post("/whatsapp", async (req, res) => {
  res.sendStatus(200);
});

app.get("/", (req, res) => {
  res.send("Servidor de Ventas Activo 24/7");
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Servidor corriendo en puerto ${PORT}`));
