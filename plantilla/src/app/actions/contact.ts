"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { site } from "@/config/site";

const schema = z.object({
  name: z.string().trim().min(2, "Escribe tu nombre").max(80),
  email: z.email("Revisa el email").max(120),
  phone: z
    .string()
    .trim()
    .max(20)
    .regex(/^[+\d\s()-]*$/, "Teléfono no válido")
    .optional()
    .or(z.literal("")),
  date: z.string().max(20).optional().or(z.literal("")),
  guests: z.string().max(3).optional().or(z.literal("")),
  message: z.string().trim().min(10, "Cuéntanos un poco más (mín. 10 caracteres)").max(2000),
  consent: z.literal("on", { error: "Necesitamos tu consentimiento para responderte" }),
});

export type ContactState = {
  status: "idle" | "success" | "error";
  message?: string;
  errors?: Partial<Record<keyof z.infer<typeof schema>, string[]>>;
  fields?: Record<string, string>;
};

// Limitador sencillo en memoria (por instancia). Para tráfico alto usa Upstash/Redis.
const hits = new Map<string, { count: number; ts: number }>();
function rateLimited(key: string, max = 5, windowMs = 10 * 60_000) {
  const now = Date.now();
  const h = hits.get(key);
  if (!h || now - h.ts > windowMs) {
    hits.set(key, { count: 1, ts: now });
    return false;
  }
  h.count++;
  return h.count > max;
}

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export async function sendContact(_prev: ContactState, formData: FormData): Promise<ContactState> {
  const raw = Object.fromEntries(
    ["name", "email", "phone", "date", "guests", "message", "consent", "website"].map((k) => [k, String(formData.get(k) ?? "")]),
  );

  // Honeypot: los bots rellenan el campo oculto "website". Fingimos éxito.
  if (raw.website) return { status: "success", message: "¡Gracias! Te responderemos pronto." };

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (rateLimited(ip)) {
    return { status: "error", message: "Demasiados envíos seguidos. Inténtalo en unos minutos.", fields: raw };
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return {
      status: "error",
      message: "Revisa los campos marcados.",
      errors: z.flattenError(parsed.error).fieldErrors,
      fields: raw,
    };
  }

  const d = parsed.data;
  const lines = [
    `Nombre: ${d.name}`,
    `Email: ${d.email}`,
    d.phone ? `Teléfono: ${d.phone}` : null,
    d.date ? `Fecha: ${d.date}` : null,
    d.guests ? `Personas: ${d.guests}` : null,
    "",
    d.message,
  ].filter((l) => l !== null);

  try {
    await deliver({ subject: `Nueva solicitud web — ${d.name}`, text: lines.join("\n"), replyTo: d.email, data: d });
    return { status: "success", message: "¡Recibido! Te confirmaremos por email en menos de 24 h." };
  } catch (err) {
    console.error("[contacto] error al enviar:", err);
    return {
      status: "error",
      message: `No hemos podido enviar tu mensaje. Llámanos al ${site.contact.phone}.`,
      fields: raw,
    };
  }
}

async function deliver(msg: { subject: string; text: string; replyTo: string; data: unknown }) {
  const { RESEND_API_KEY, CONTACT_TO_EMAIL, CONTACT_FROM_EMAIL, FORM_WEBHOOK_URL } = process.env;

  if (RESEND_API_KEY && CONTACT_TO_EMAIL) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: CONTACT_FROM_EMAIL ?? "Web <onboarding@resend.dev>",
        to: CONTACT_TO_EMAIL.split(","),
        reply_to: msg.replyTo,
        subject: msg.subject,
        text: msg.text,
        html: `<pre style="font:14px/1.5 system-ui">${escape(msg.text)}</pre>`,
      }),
    });
    if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
    return;
  }

  if (FORM_WEBHOOK_URL) {
    const res = await fetch(FORM_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subject: msg.subject, ...(msg.data as object), source: site.url }),
    });
    if (!res.ok) throw new Error(`Webhook ${res.status}`);
    return;
  }

  if (process.env.NODE_ENV !== "production") {
    console.info("[contacto] (modo desarrollo, sin proveedor configurado)\n" + msg.text);
    return;
  }
  throw new Error("Formulario sin proveedor: configura RESEND_API_KEY o FORM_WEBHOOK_URL");
}
