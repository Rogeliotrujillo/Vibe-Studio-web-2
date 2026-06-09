import JSZip from 'jszip';

// Hardcoded Supabase Credentials matching server.ts
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN0bGZ3d3h6YXd3d2xtcGJ0dWV4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODAwMTI1NjMsImV4cCI6MjA5NTU4ODU2M30.6jJ0vnYp4XBhBgvXW5tgfe3fF3cKBxRd0tnpCLbT0qM";
const SUPABASE_URL = "https://stlfwwxzawwwlmpbtuex.supabase.co/rest/v1";

// Helper to check if backend server is available
let isBackendAvailable: boolean | null = null;

async function checkBackendAvailability(): Promise<boolean> {
  if (isBackendAvailable !== null) return isBackendAvailable;
  try {
    const res = await fetch('/api/admin/orders', { method: 'GET', signal: AbortSignal.timeout(1500) });
    isBackendAvailable = res.status === 200;
  } catch {
    isBackendAvailable = false;
  }
  return isBackendAvailable;
}

// Low-level direct Supabase requests
async function supabaseDirectRequest(endpoint: string, method: string = "GET", body: any = null) {
  const url = `${SUPABASE_URL}/${endpoint}`;
  const headers: any = {
    "apikey": SUPABASE_ANON_KEY,
    "Authorization": `Bearer ${SUPABASE_ANON_KEY}`,
    "Content-Type": "application/json",
  };

  if (method !== "GET" && method !== "DELETE") {
    headers["Prefer"] = "return=representation";
  }

  const options: any = {
    method,
    headers,
  };

  if (body) {
    options.body = JSON.stringify(body);
  }

  const response = await fetch(url, options);
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`[Supabase Service Error] ${response.status} - ${errorText}`);
  }

  const text = await response.text();
  return text ? JSON.parse(text) : { success: true };
}

// Generate the beautiful proforma invoice html client-side (matching the server.ts template)
export function generateInvoiceHTML(type: 'preview' | 'order', emailData: any, clientInvoice: any, ticketRef: string): string {
  const bizName = clientInvoice?.businessName || emailData.businessName || "Negocio";
  const userContact = clientInvoice?.contactChannel || emailData.fullName || emailData.contactChannel || "Contacto";
  const isPreview = type === "preview";
  const priceUSD = isPreview ? 0 : (clientInvoice?.price ?? 20);
  const statusTitle = isPreview ? "PREVIEW GRATUITA - SIN COMPROMISO" : "VERIFICABLE - CONTRA ENTREGA DE LA WEB";

  return `
    <div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #fff; padding: 40px; border: 1px solid #f0f0f0; border-radius: 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.05); color: #333;">
      <table style="width: 100%; border-collapse: collapse;">
        <tr>
          <td>
            <div style="font-size: 24px; font-weight: 900; color: #494bd6; letter-spacing: -1px;">Vibe Studio</div>
            <div style="font-size: 11px; color: #777; margin-top: 4px; font-family: monospace;">ALTA COSTURA DIGITAL</div>
          </td>
          <td style="text-align: right;">
            <div style="font-size: 11px; font-weight: bold; color: #494bd6; font-family: monospace; text-transform: uppercase;">${isPreview ? "VALE DE PREVIEW GRATUITA" : "FACTURA PROFORMA"}</div>
            <div style="font-size: 16px; font-weight: bold; color: #111; margin-top: 4px;">#${ticketRef}</div>
          </td>
        </tr>
      </table>

      <hr style="border: 0; border-top: 1px solid #eee; margin: 25px 0;" />

      <table style="width: 100%; border-collapse: collapse; font-size: 12px; margin-bottom: 30px;">
        <tr>
          <td style="width: 50%; vertical-align: top;">
            <div style="font-weight: bold; color: #888; font-size: 10px; text-transform: uppercase; margin-bottom: 6px; font-family: monospace;">PROVEEDOR:</div>
            <div style="font-weight: bold; color: #111;">Vibe Studio webs</div>
            <div style="color: #666;">vibe.studio.webs@gmail.com</div>
            <div style="color: #666;">Santiago, Chile / Envío Internacional</div>
          </td>
          <td style="width: 50%; vertical-align: top; text-align: right;">
            <div style="font-weight: bold; color: #888; font-size: 10px; text-transform: uppercase; margin-bottom: 6px; font-family: monospace;">EMITIDO PARA:</div>
            <div style="font-weight: bold; color: #111;">${bizName}</div>
            <div style="color: #666;">Contacto: ${userContact}</div>
            <div style="color: #666;">Fecha: ${new Date().toLocaleDateString("es-ES")}</div>
          </td>
        </tr>
      </table>

      <table style="width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 30px;">
        <thead>
          <tr style="border-bottom: 2px solid #eee;">
            <th style="text-align: left; padding: 10px 0; color: #666; font-size: 11px; font-family: monospace;">CONCEPTO</th>
            <th style="text-align: right; padding: 10px 0; color: #666; font-size: 11px; font-family: monospace;">CANTIDAD</th>
            <th style="text-align: right; padding: 10px 0; color: #666; font-size: 11px; font-family: monospace;">TOTAL</th>
          </tr>
        </thead>
        <tbody>
          <tr style="border-bottom: 1px solid #f9f9f9;">
            <td style="padding: 15px 0;">
              <div style="font-weight: bold; color: #111;">${isPreview ? "Diseño de Concepto / Preview Interactiva" : "Licencia Completa / Web Corporativa de Alta Moda"}</div>
              <div style="font-size: 11px; color: #777; margin-top: 4px;">${isPreview ? "Boceto de alta costura digital y maquetación preliminar interactiva sin compromiso" : "Estructura Premium autogestionable, hosting incluido y soporte técnico prioritario"}</div>
            </td>
            <td style="text-align: right; padding: 15px 0; color: #555;">1</td>
            <td style="text-align: right; padding: 15px 0; font-weight: bold; color: #111;">${isPreview ? "$0.00 USD (Gratis)" : `$${priceUSD} USD`}</td>
          </tr>
        </tbody>
      </table>

      ${isPreview ? `
      <div style="background: #fbfbfb; border: 1px solid #eee; border-radius: 8px; padding: 20px; text-align: right; font-size: 14px; margin-bottom: 30px;">
        <span style="color: #666; font-size: 11px; font-family: monospace;">VALOR DE DESARROLLO:</span>
        <span style="font-size: 20px; font-weight: 900; color: #10b981; margin-left: 10px;">GRATUITA ($0.0)</span>
        <div style="font-size: 10px; color: #10b981; font-weight: bold; font-family: monospace; margin-top: 6px; text-transform: uppercase;">✓ SIN COSTO Y SIN NINGÚN COMPROMISO</div>
      </div>

      <div style="font-size: 11px; line-height: 1.6; color: #777; background: #fafafa; border-radius: 8px; padding: 15px;">
        <strong style="color: #444;">Esa preview es totalmente gratuita:</strong><br />
        Este anticipo interactivo de diseño no tiene costo alguno ni requiere tarjetas de crédito o acuerdos de pago posterior. Maquetamos tu web basándonos en tu marca para que experimentes nuestro trabajo con total comodidad y sin presiones.
      </div>
      ` : `
      <div style="background: #fcfcff; border: 1px solid #eef0ff; border-radius: 8px; padding: 20px; text-align: right; font-size: 14px; margin-bottom: 30px;">
        <span style="color: #666; font-size: 12px; font-family: monospace;">TOTAL PRECIO TOTAL:</span>
        <span style="font-size: 22px; font-weight: 900; color: #494bd6; margin-left: 10px;">$${priceUSD} USD</span>
        <div style="font-size: 10px; color: #10b981; font-weight: bold; font-family: monospace; margin-top: 6px; text-transform: uppercase;">✓ ESTADO: ${statusTitle}</div>
      </div>

      <div style="font-size: 11px; line-height: 1.6; color: #777; background: #fafafa; border-radius: 8px; padding: 15px;">
        <strong style="color: #444;">Nota Legal & Acuerdos:</strong><br />
        Una vez que nuestro equipo termine de maquetar la totalidad del sitio (estimado en 2 - 5 días hábiles), te enviaremos el enlace para que compruebes su perfecto funcionamiento. Los arreglos de pago único y traspaso de credenciales se realizarán una vez estés 100% conforme.
      </div>
      `}

      <hr style="border: 0; border-top: 1px solid #eee; margin: 30px 0 15px 0;" />
      <div style="text-align: center; font-size: 10px; color: #aaa; font-family: monospace;">
        VIBE STUDIO &copy; 2026 &bull; ALTA COSTURA DIGITAL &bull; COD: ${ticketRef}
      </div>
    </div>
  `;
}

// Helper to parse base64 strings
function parseBase64Image(dataString: string) {
  const matches = dataString.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
  if (!matches || matches.length !== 3) {
    return null;
  }
  // Convert safely in the browser by passing binary representation to JSZip
  return {
    type: matches[1],
    data: matches[2], // raw base64 string
    extension: matches[1].split('/')[1] || 'png'
  };
}

export const APIService = {
  // Submit an order or a design preview request
  async submitOrder(type: 'preview' | 'order', emailData: any, clientInvoice: any) {
    try {
      const active = await checkBackendAvailability();
      if (active) {
        const response = await fetch('/api/send-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type, emailData, clientInvoice })
        });
        if (response.ok) {
          return await response.json();
        }
      }
    } catch (err) {
      console.warn("[APIService API Mode failed, falling back to direct client Supabase flow]:", err);
    }

    // Direct Browser to Supabase Client Flow (Perfect for Netlify)
    const ticketRef = clientInvoice?.invoiceNumber || emailData.id || `VIBE-ORD-${Math.floor(100000 + Math.random() * 900000)}`;
    const bizName = clientInvoice?.businessName || emailData.businessName || "Negocio";
    const userContact = clientInvoice?.contactChannel || emailData.fullName || emailData.contactChannel || "Contacto";
    const priceUSD = type === "preview" ? 0 : (clientInvoice?.price ?? 20);
    const invoiceHTML = generateInvoiceHTML(type, emailData, clientInvoice, ticketRef);

    const dbPayload = {
      id: ticketRef,
      type: type,
      email_data: emailData,
      client_invoice: {
        invoiceNumber: ticketRef,
        businessName: bizName,
        contactChannel: userContact,
        price: priceUSD,
        invoiceHTML: invoiceHTML
      },
      status: 'to_be_completed',
      deleted: false,
      deleted_at: null,
      created_at: new Date().toISOString()
    };

    // Save directly to raw Supabase endpoint
    await supabaseDirectRequest("orders", "POST", dbPayload);

    return {
      success: true,
      simulated: true, // notifies client this ran completely serverless!
      invoiceNumber: ticketRef,
      invoiceHTML: invoiceHTML
    };
  },

  // Admin login credential lookup
  async adminLogin(password: string): Promise<{ success: boolean; error?: string }> {
    try {
      const active = await checkBackendAvailability();
      if (active) {
        const response = await fetch('/api/admin/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ password })
        });
        if (response.ok) {
          return await response.json();
        }
        const data = await response.json();
        return { success: false, error: data.error || "Contraseña incorrecta" };
      }
    } catch {
      // ignore, run supabase fallback
    }

    // Direct Browser Supabase lookup
    const configs = await supabaseDirectRequest("vibe_config?key=eq.adminPassword", "GET");
    const storedPass = (configs && configs.length > 0) ? String(configs[0].value) : "1234";

    if (password === storedPass) {
      return { success: true };
    }
    return { success: false, error: "Contraseña incorrecta" };
  },

  // Fetch admin orders & configs
  async adminGetOrders(): Promise<{ orders: any[]; config: { trashRetentionDays: number } }> {
    try {
      const active = await checkBackendAvailability();
      if (active) {
        const response = await fetch('/api/admin/orders');
        if (response.ok) {
          return await response.json();
        }
      }
    } catch {
      // ignore
    }

    // Direct Browser Supabase query
    const dbOrders = await supabaseDirectRequest("orders", "GET");
    const configs = await supabaseDirectRequest("vibe_config", "GET");

    let trashRetentionDays = 30;
    if (configs && Array.isArray(configs)) {
      const found = configs.find(c => c.key === "trashRetentionDays");
      if (found) trashRetentionDays = Number(found.value);
    }

    // Process & Map Orders
    const nowMs = Date.now();
    const retentionMs = trashRetentionDays * 24 * 60 * 60 * 1000;
    const mappedOrders: any[] = [];

    if (dbOrders && Array.isArray(dbOrders)) {
      for (const dbOrder of dbOrders) {
        // Expiration Auto-purge client-side!
        if (dbOrder.deleted && dbOrder.deleted_at) {
          const elapsed = nowMs - Date.parse(dbOrder.deleted_at);
          if (elapsed >= retentionMs) {
            // Expired in trash. Delete permanently in background
            supabaseDirectRequest(`orders?id=eq.${dbOrder.id}`, "DELETE").catch(console.error);
            continue;
          }
        }

        mappedOrders.push({
          id: dbOrder.id,
          type: dbOrder.type,
          emailData: dbOrder.email_data,
          clientInvoice: dbOrder.client_invoice,
          status: dbOrder.status,
          deleted: dbOrder.deleted,
          deletedAt: dbOrder.deleted_at,
          createdAt: dbOrder.created_at || new Date().toISOString()
        });
      }
    }

    // Sort descending by date
    mappedOrders.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

    return {
      orders: mappedOrders,
      config: { trashRetentionDays }
    };
  },

  // Update order status/deleted values
  async adminUpdateOrder(id: string, updates: { status?: string; deleted?: boolean }) {
    try {
      const active = await checkBackendAvailability();
      if (active) {
        const response = await fetch(`/api/admin/orders/${id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updates)
        });
        if (response.ok) return await response.json();
      }
    } catch {
      // ignore
    }

    // Direct Browser Supabase request
    const patchPayload: any = {};
    if (updates.status !== undefined) patchPayload.status = updates.status;
    if (updates.deleted !== undefined) {
      patchPayload.deleted = updates.deleted;
      patchPayload.deleted_at = updates.deleted ? new Date().toISOString() : null;
    }

    return await supabaseDirectRequest(`orders?id=eq.${id}`, "PATCH", patchPayload);
  },

  // Restore order from trash
  async adminRestoreOrder(id: string) {
    try {
      const active = await checkBackendAvailability();
      if (active) {
        const response = await fetch(`/api/admin/orders/${id}/restore`, {
          method: 'POST'
        });
        if (response.ok) return await response.json();
      }
    } catch {
      // ignore
    }

    // Direct Browser Supabase patch
    return await supabaseDirectRequest(`orders?id=eq.${id}`, "PATCH", {
      deleted: false,
      deleted_at: null
    });
  },

  // Permanent irreversible purge
  async adminPermanentDelete(id: string) {
    try {
      const active = await checkBackendAvailability();
      if (active) {
        const response = await fetch(`/api/admin/orders/${id}/permanent`, {
          method: 'DELETE'
        });
        if (response.ok) return await response.json();
      }
    } catch {
      // ignore
    }

    // Direct Browser Supabase delete
    return await supabaseDirectRequest(`orders?id=eq.${id}`, "DELETE");
  },

  // Update trash configuration setting
  async adminUpdateConfig(trashRetentionDays: number) {
    try {
      const active = await checkBackendAvailability();
      if (active) {
        const response = await fetch('/api/admin/config', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ trashRetentionDays })
        });
        if (response.ok) return await response.json();
      }
    } catch {
      // ignore
    }

    // Direct Browser Supabase write
    const existing = await supabaseDirectRequest("vibe_config?key=eq.trashRetentionDays", "GET");
    if (existing && existing.length > 0) {
      return await supabaseDirectRequest("vibe_config?key=eq.trashRetentionDays", "PATCH", { value: String(trashRetentionDays) });
    } else {
      return await supabaseDirectRequest("vibe_config", "POST", { key: "trashRetentionDays", value: String(trashRetentionDays) });
    }
  },

  // Update passcode credential
  async adminChangePassword(currentPass: string, newPass: string) {
    try {
      const active = await checkBackendAvailability();
      if (active) {
        const response = await fetch('/api/admin/change-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ password: currentPass, newPassword: newPass })
        });
        if (!response.ok) {
          const detail = await response.json();
          throw new Error(detail.error || "Error al cambiar password");
        }
        return await response.json();
      }
    } catch (err: any) {
      if (err.message && err.message.includes("Contraseña")) {
        throw err;
      }
      // Continue to Supabase direct flow
    }

    // Direct Browser Supabase check & rewrite
    const configs = await supabaseDirectRequest("vibe_config?key=eq.adminPassword", "GET");
    const storedPass = (configs && configs.length > 0) ? String(configs[0].value) : "1234";

    if (currentPass !== storedPass) {
      throw new Error("Contraseña actual incorrecta");
    }

    if (configs && configs.length > 0) {
      return await supabaseDirectRequest("vibe_config?key=eq.adminPassword", "PATCH", { value: newPass.trim() });
    } else {
      return await supabaseDirectRequest("vibe_config", "POST", { key: "adminPassword", value: newPass.trim() });
    }
  },

  // Client-side ZIP Compilation (Zero dependency on Node FS)
  async downloadClientZIP(order: any) {
    const { type, emailData } = order;
    const zip = new JSZip();

    let infoDoc = `==================================================\n`;
    infoDoc += `           VIBE STUDIO SPECIAL REQUEST             \n`;
    infoDoc += `==================================================\n\n`;
    infoDoc += `TIPO: ${type === "preview" ? "SOLICITUD DE PREVIEW GRATUITA" : "ORDEN DE CONFIGURACIÓN WEB COMPLETA"}\n`;
    infoDoc += `ID REGISTRO: ${emailData.id || order.id || "N/A"}\n`;
    infoDoc += `FECHA DE SOLICITUD: ${new Date(order.createdAt).toLocaleString("es-ES")}\n\n`;

    if (type === "preview") {
      infoDoc += `--- DATOS DEL CONTACTO ---\n`;
      infoDoc += `Nombre completo: ${emailData.fullName}\n`;
      infoDoc += `Negocio/Rubro: ${emailData.businessName}\n`;
      infoDoc += `Instagram o TikTok: @${emailData.instagramOrTiktok?.replace("@", "")}\n\n`;
      infoDoc += `--- NECESIDADES Y LOGROS ESPERADOS ---\n`;
      infoDoc += `${emailData.goals || emailData.needs || ""}\n`;

      zip.file("detalles_solicitud_preview.txt", infoDoc);
    } else {
      infoDoc += `--- DATOS DEL NEGOCIO ---\n`;
      infoDoc += `Nombre de la marca: ${emailData.businessName}\n`;
      infoDoc += `Servicios/Productos: ${emailData.servicesSoldCount || "No especificado"}\n`;
      infoDoc += `Red Social Provista: ${emailData.socialLink || "Ninguna"}\n`;
      infoDoc += `Canal de Contacto Elegido: ${emailData.contactChannel}\n\n`;
      infoDoc += `--- CONFIGURACIÓN AVANZADA ---\n`;
      infoDoc += `Textos cargados listos: ${emailData.hasTexts === "yes" ? "Sí, provistos" : emailData.hasTexts === "need_help" ? "Ideas sueltas (Ocupa ayuda)" : "No, redactar todo"}\n`;
      infoDoc += `Secciones adicionales: ${emailData.specialSections?.join(", ") || "Ninguna"}\n`;
      infoDoc += `Comentarios adicionales:\n${emailData.additionalDetails || "Ninguno"}\n`;

      zip.file("detalles_configuracion_proyecto.txt", infoDoc);

      if (emailData.textDraft) {
        zip.file("textos/borrador_textos_principales.txt", emailData.textDraft);
      }
      if (emailData.aboutUsText) {
        zip.file("textos/seccion_sobre_nosotros.txt", emailData.aboutUsText);
      }
      if (emailData.hoursText) {
        zip.file("textos/seccion_horarios_atencion.txt", emailData.hoursText);
      }
      if (emailData.faqText) {
        zip.file("textos/seccion_preguntas_frecuentes.txt", emailData.faqText);
      }

      if (emailData.colorPaletteImage && emailData.colorPaletteFileName) {
        const parsed = parseBase64Image(emailData.colorPaletteImage);
        if (parsed) {
          zip.file(`paleta_colores/${emailData.colorPaletteFileName}`, parsed.data, { base64: true });
        }
      }

      if (emailData.uploadedReferences && emailData.uploadedReferences.length > 0) {
        emailData.uploadedReferences.forEach((ref: any, index: number) => {
          const parsed = parseBase64Image(ref.base64);
          const ext = parsed ? parsed.extension : "png";
          const filename = ref.name || `referencia_diseño_${index + 1}.${ext}`;
          if (parsed) {
            zip.file(`referencias_diseño/${filename}`, parsed.data, { base64: true });
          }
        });
      }

      if (emailData.galleryItems && emailData.galleryItems.length > 0) {
        emailData.galleryItems.forEach((item: any, index: number) => {
          if (item.base64) {
            const parsed = parseBase64Image(item.base64);
            const ext = parsed ? parsed.extension : "png";
            const filename = item.fileName || `galeria_item_${index + 1}.${ext}`;
            const descContent = item.desc ? `Descripción: ${item.desc}` : "Sin descripción";
            
            if (parsed) {
              zip.file(`galeria_imagenes/${filename}`, parsed.data, { base64: true });
            }
            zip.file(`galeria_imagenes/${filename}.txt`, descContent);
          }
        });
      }
    }

    const zipBlob = await zip.generateAsync({ type: "blob" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(zipBlob);
    link.download = `VIBE_ORDEN_${order.id}.zip`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
};
