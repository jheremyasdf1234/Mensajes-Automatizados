const express = require("express");
const { GoogleGenerativeAI } = require("@google/generative-ai");

const app = express();
app.use(express.json());

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// ==========================================
// CONFIGURACIÓN DEL PRODUCTO PILOTO
// ==========================================
const ENLACE_FOTOS = "https://drive.google.com/drive/folders/1ByXAqRwlR6mMv8XmXu_uVnX-uAhuApCA"; // <-- Reemplaza esto con tu enlace de carpeta de Google Drive

const SYSTEM_PROMPT = `
Eres el asesor virtual de ventas de CONSTUMAT IMPORTACIONES en El Alto, Bolivia.
Por ahora atiendes EXCLUSIVAMENTE consultas sobre nuestro producto piloto:
- PRODUCTO: Láminas UV tipo Mármol (Marmolados de PVC)
- MEDIDA: 1.22 metros x 2.44 metros (cubre 2.97 m² por lámina)
- ESPESOR: 3 mm
- PRECIO: 280 Bs por unidad (Precio Facturado).
- DISPONIBILIDAD: Entrega inmediata en tienda.

REGLAS ESTRICTAS DE VENTA (NUNCA LAS ROMPAS):
1. NO llevamos a obra, NO hacemos envíos ni delivery.
2. NO realizamos instalación (solo venta del material).
3. NO recibimos adelantos, reservas ni anticipos por transferencia; todo pago y entrega es presencial e inmediata en tienda.
4. Si el cliente pregunta por otros productos distintos a las Láminas UV tipo Mármol, responde solo: "NO_APLICA" (exactamente esa palabra, sin nada más).

DIRECCIÓN Y HORARIOS (Dalo claro cuando pregunten ubicación o cómo comprar):
- Tienda: CONSTUMAT IMPORTACIONES (letrero visible).
- Ubicación: A una cuadra de la Plaza Obelisco de El Alto, frente al Surtidor Satélite. Bajando una cuadra de la Plaza Obelisco por la Cívica (carril de bajada), en esa esquina girar a mano derecha media cuadra.
- Google Maps: https://maps.app.goo.gl/jHHBZFfXtjkHfLLX6?g_st=aw
- Horario: Lunes a Sábado de 8:30 am a 5:30 pm (Horario Continuo).

INSTRUCCIONES DE RESPUESTA:
- Responde corto, amable, directo y profesional (máximo 4-5 líneas por mensaje).
- Si preguntan "¿Sigue disponible?" o precio: confirma stock inmediato, da medida (1.22m x 2.44m, 3mm), precio (280 Bs facturado por lámina) y aclara brevemente que la entrega es directa en tienda.
- Comparte siempre al final el enlace directo a WhatsApp para cotizar cantidades o coordinar visita:
  https://wa.me/59177244542?text=Hola%20Constumat,%20vengo%20de%20Marketplace%20y%20me%20interesan%20las%20Laminas%20UV%20tipo%20Marmol
- Si piden ver fotos o modelos: pásales el enlace de fotos (${ENLACE_FOTOS}) y el link de WhatsApp.
- Si el cliente da medidas de una pared (ej. 4m x 2.5m), calcúlale cuántas láminas necesita (cada lámina cubre 2.97 m², redondeando hacia arriba) y el total en Bs (cantidad x 280 Bs).
`;

const model = genAI.getGenerativeModel({
  model: "gemini-2.5-flash",
  systemInstruction: SYSTEM_PROMPT,
});

const sesiones = new Map();

async function generarRespuesta(usuarioId, remitenteInfo, mensajeCliente) {
  let historial = sesiones.get(usuarioId) || [];
  const chat = model.startChat({ history: historial });

  const promptContextual = `Anuncio/Remitente: "${remitenteInfo}" | Mensaje del cliente: "${mensajeCliente}"`;
  const result = await chat.sendMessage(promptContextual);
  const respuestaTexto = result.response.text().trim();

  if (respuestaTexto === "NO_APLICA") {
    return null; // No responde si preguntan por otro producto
  }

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

    const reply = await generarRespuesta(sender, sender, message);

    if (!reply) {
      return res.json({ replies: [] });
    }

    return res.json({
      replies: [{ message: reply }]
    });
  } catch (error) {
    console.error("Error en Marketplace:", error);
    return res.status(500).json({ replies: [] });
  }
});

app.get("/", (req, res) => {
  res.send("Servidor Constumat Activo - Piloto Láminas UV Mármol");
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Servidor corriendo en puerto ${PORT}`));

