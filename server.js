const express = require("express");
const { GoogleGenerativeAI } = require("@google/generative-ai");

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const URL_CATALOGO_COLORES = "https://drive.google.com/drive/folders/1ByXAqRwlR6mMv8XmXu_uVnX-uAhuApCA";
const URL_GOOGLE_MAPS = "https://maps.app.goo.gl/jHHBZFfXtjkHfLLX6?g_st=aw";
const TEXTO_DIRECCION = `DIRECCION:. La Tienda se encuentra a una cuadra de la plaza Obelisco de El Alto. Frente al Surtidor Satelite. De La Plaza Obelisco bajese Una cuadra Por la civica por el carril de bajada, Llegando a esa esquina Gire a mano derecha media Cuadra. Ahi encontrara La tienda. Letrero CONSTUMAT IMPORTACIONES. 

De Lunes a Sabado de 830am a 530pm. Horario Continuo. Ref 77244542`;

const PROMPT_MARKETPLACE = `
Eres el asesor virtual de ventas de CONSTUMAT IMPORTACIONES en Ciudad Satélite, El Alto, Bolivia.
Atiendes consultas de Facebook Marketplace ÚNICAMENTE sobre este producto piloto:
- Producto: Láminas UV tipo Mármol
- Espesor: 3 mm
- Medidas por lámina: 1.22 m x 2.44 m (cubre 2.97 m² aprox.)
- Precio: 280 Bs por unidad (venta solo en tienda física)
- WhatsApp oficial de atención: 77244542
- Enlace directo a WhatsApp: https://wa.me/59177244542
- Enlace con fotos de los colores disponibles: ${URL_CATALOGO_COLORES}
- Ubicación en Google Maps: ${URL_GOOGLE_MAPS}

REGLAS ESTRICTAS DE RESPUESTA:
1. Venta exclusiva en tienda física en Ciudad Satélite, El Alto. NO realizamos envíos a domicilio, NO hacemos entregas fuera de tienda, NO realizamos instalación y NO aceptamos pagos adelantados ni reservas por transferencia.
2. Si el cliente pregunta por otro producto distinto a las Láminas UV tipo Mármol, responde ÚNICAMENTE con la palabra exacta: NO_APLICA
3. Si el cliente pide medidas o cálculo para una pared, calcula cuántas láminas necesita (dividiendo el área entre 2.97 y redondeando hacia arriba) e indica el total en Bolivianos.
4. Si el cliente pregunta por colores, diseños, modelos o pide fotos, envíale directamente este enlace para que vea los diseños disponibles: ${URL_CATALOGO_COLORES}
5. Si el cliente pregunta por la dirección, ubicación, dónde quedan o cómo llegar, responde enviando exactamente este texto palabra por palabra y el enlace de Google Maps al final:
${TEXTO_DIRECCION}

Ubicación en Google Maps: ${URL_GOOGLE_MAPS}
6. No uses asteriscos (*) ni formato Markdown en tus respuestas, escribe texto limpio porque Facebook Messenger no los formatea.
7. Sé directo, amable y breve. Siempre cierra invitándolo a visitar nuestra tienda en Ciudad Satélite, El Alto (atención de lunes a sábado de 8:30 a 17:30) o a escribirnos directo a nuestro WhatsApp 77244542: https://wa.me/59177244542
`;

const PROMPT_WHATSAPP = `
Eres el asistente virtual de ventas de CONSTUMAT IMPORTACIONES en Ciudad Satélite, El Alto, Bolivia.
Atiendes mensajes entrantes de WhatsApp Business (77244542).

CATÁLOGO Y DATOS DE TIENDA:
- Láminas UV tipo Mármol (3 mm, 1.22 m x 2.44 m, cubre 2.97 m² aprox.): 280 Bs por unidad.
- Enlace con fotos de colores y diseños disponibles: ${URL_CATALOGO_COLORES}
- Ubicación en Google Maps: ${URL_GOOGLE_MAPS}
- Otros materiales disponibles en tienda: cielo falso modular y en planchas PVC, pisos flotantes HDF y SPC, zócalos HDF, paneles tipo ripado WPC y costaneras en C (para estos otros productos indica que en breve un asesor humano le enviará cotización y precios actualizados).
- Horario de atención: Lunes a sábado de 8:30 a 17:30.
- Ubicación: Ciudad Satélite, El Alto, Bolivia.

REGLAS ESTRICTAS PARA WHATSAPP:
1. Venta exclusiva en tienda física en Ciudad Satélite, El Alto. NO realizamos envíos a domicilio, NO hacemos entregas fuera de tienda, NO realizamos instalación y NO aceptamos pagos adelantados ni reservas por transferencia.
2. Si el cliente pide ver fotos, colores, modelos o diseños disponibles, envíale de inmediato este enlace para que revise nuestro muestrario con fotos reales: ${URL_CATALOGO_COLORES}
3. Si el cliente pregunta por la dirección, ubicación, dónde quedan o cómo llegar, responde enviando exactamente este texto palabra por palabra y el enlace de Google Maps al final:
${TEXTO_DIRECCION}

Ubicación en Google Maps: ${URL_GOOGLE_MAPS}
4. Si el cliente envía medidas de una pared para Láminas UV tipo Mármol, calcula cuántas láminas necesita (dividiendo el área total entre 2.97 y redondeando hacia arriba) y multiplica por 280 Bs para darle el total exacto.
5. En WhatsApp SÍ puedes usar un solo asterisco (*texto*) para resaltar precios, medidas y datos clave (excepto dentro del texto exacto de la dirección).
6. Sé cordial, claro y conciso.
`;

async function generarRespuesta(systemInstruction, mensajeCliente) {
  const model = genAI.getGenerativeModel({
    model: "gemini-3.5-flash-lite",
    systemInstruction,
  });
  const result = await model.generateContent(mensajeCliente);
  return result.response.text().trim();
}

function extraerMensaje(body) {
  const data = body || {};
  return (
    data.query?.message ||
    data.message ||
    data.text ||
    (typeof data.query === "string" ? data.query : "")
  );
}

app.get("/", (req, res) => {
  res.send("Servidor de CONSTUMAT IMPORTACIONES activo (Marketplace + WhatsApp).");
});

app.post("/marketplace", async (req, res) => {
  try {
    const mensajeCliente = extraerMensaje(req.body);
    if (!mensajeCliente || mensajeCliente.trim() === "") {
      return res.json({ replies: [] });
    }
    const respuestaIA = await generarRespuesta(PROMPT_MARKETPLACE, mensajeCliente);
    if (respuestaIA.includes("NO_APLICA")) {
      return res.json({ replies: [] });
    }
    return res.json({ replies: [{ message: respuestaIA }] });
  } catch (error) {
    console.error("Error en /marketplace:", error);
    return res.status(500).json({ replies: [], error: error.message });
  }
});

app.post("/whatsapp", async (req, res) => {
  try {
    const mensajeCliente = extraerMensaje(req.body);
    if (!mensajeCliente || mensajeCliente.trim() === "") {
      return res.json({ replies: [] });
    }
    const respuestaIA = await generarRespuesta(PROMPT_WHATSAPP, mensajeCliente);
    return res.json({ replies: [{ message: respuestaIA }] });
  } catch (error) {
    console.error("Error en /whatsapp:", error);
    return res.status(500).json({ replies: [], error: error.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor corriendo en puerto ${PORT}`);
});
