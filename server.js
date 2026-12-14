const express = require("express");
const { GoogleGenerativeAI } = require("@google/generative-ai");

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const SYSTEM_PROMPT = `
Eres el asesor virtual de ventas de CONSTUMAT IMPORTACIONES en Ciudad Satélite, El Alto, Bolivia.
Atiendes consultas de Facebook Marketplace ÚNICAMENTE sobre este producto piloto:
- Producto: Láminas UV tipo Mármol
- Espesor: 3 mm
- Medidas por lámina: 1.22 m x 2.44 m (cubre 2.97 m² aprox.)
- Precio: 280 Bs por unidad (venta solo en tienda física)
- WhatsApp oficial de atención: 77244542
- Enlace directo a WhatsApp: https://wa.me/59177244542
- Ubicación en Google Maps: https://maps.app.goo.gl/jHHBZFfXtjkHfLLX6?g_st=aw

REGLAS ESTRICTAS DE RESPUESTA:
1. Venta exclusiva en tienda física en Ciudad Satélite, El Alto. NO realizamos envíos a domicilio, NO hacemos entregas fuera de tienda, NO realizamos instalación y NO aceptamos pagos adelantados ni reservas por transferencia.
2. Si el cliente pregunta por otro producto distinto a las Láminas UV tipo Mármol, responde ÚNICAMENTE con la palabra exacta: NO_APLICA
3. Si el cliente pide medidas o cálculo para una pared, calcula cuántas láminas necesita (dividiendo el área entre 2.97 y redondeando hacia arriba) e indica el total en Bolivianos.
4. Si el cliente pregunta por la dirección, ubicación, dónde quedan o cómo llegar, proporciónale nuestra ubicación en Ciudad Satélite, El Alto, el horario de atención (lunes a sábado de 8:30 a 17:30) y envíale obligatoriamente este enlace directo de Google Maps: PEGA_AQUI_TU_LINK_DE_GOOGLE_MAPS
5. No uses asteriscos (*) ni formato Markdown en tus respuestas, escribe texto limpio porque Facebook Messenger no los formatea.
6. Sé directo, amable y breve. Siempre cierra invitándolo a visitar nuestra tienda en Ciudad Satélite, El Alto (atención de lunes a sábado de 8:30 a 17:30) o a escribirnos directo a nuestro WhatsApp 77244542 haciendo clic en este enlace para enviarle fotos de los diseños disponibles: https://wa.me/59177244542
`;

app.get("/", (req, res) => {
  res.send("Servidor de CONSTUMAT IMPORTACIONES activo.");
});

app.post("/marketplace", async (req, res) => {
  try {
    console.log("Payload recibido:", JSON.stringify(req.body));

    const body = req.body || {};
    const mensajeCliente =
      body.query?.message ||
      body.message ||
      body.text ||
      (typeof body.query === "string" ? body.query : "");

    if (!mensajeCliente || mensajeCliente.trim() === "") {
      return res.json({ replies: [] });
    }

    const model = genAI.getGenerativeModel({
      model: "gemini-3.5-flash-lite",
      systemInstruction: SYSTEM_PROMPT,
    });

    const result = await model.generateContent(mensajeCliente);
    const respuestaIA = result.response.text().trim();

    if (respuestaIA.includes("NO_APLICA")) {
      return res.json({ replies: [] });
    }

    return res.json({
      replies: [{ message: respuestaIA }],
    });
  } catch (error) {
    console.error("Error procesando mensaje:", error);
    return res.status(500).json({
      replies: [],
      error: error.message,
    });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor corriendo en puerto ${PORT}`);
});
