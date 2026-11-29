"use client";

import { useActionState, useEffect, useId, useRef, type ComponentProps } from "react";
import { AnimatePresence, motion } from "motion/react";
import { sendContact, type ContactState } from "@/app/actions/contact";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";

const initial: ContactState = { status: "idle" };

export function ContactForm() {
  const [state, action, pending] = useActionState(sendContact, initial);
  const f = state.fields ?? {};
  const err = state.errors ?? {};
  const formRef = useRef<HTMLFormElement>(null);

  // Tras un envío con errores, lleva el foco al primer campo inválido
  useEffect(() => {
    if (state.status === "error") formRef.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [state]);

  if (state.status === "success") {
    return (
      <motion.div
        role="status"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl border border-line p-10"
      >
        <p className="font-display text-4xl">Gracias.</p>
        <p className="mt-3 text-bone-2">{state.message}</p>
      </motion.div>
    );
  }

  return (
    <form ref={formRef} action={action} noValidate className="grid gap-x-6 gap-y-7 sm:grid-cols-2" aria-describedby="form-status">
      <Field label="Nombre" name="name" autoComplete="name" required defaultValue={f.name} error={err.name?.[0]} />
      <Field label="Email" name="email" type="email" autoComplete="email" spellCheck={false} required defaultValue={f.email} error={err.email?.[0]} />
      <Field label="Teléfono" name="phone" type="tel" autoComplete="tel" inputMode="tel" defaultValue={f.phone} error={err.phone?.[0]} />
      <div className="grid grid-cols-2 gap-6">
        <Field label="Fecha" name="date" type="date" defaultValue={f.date} />
        <Field label="Personas" name="guests" type="number" min={1} max={20} inputMode="numeric" defaultValue={f.guests} />
      </div>
      <Field
        label="Mensaje"
        name="message"
        as="textarea"
        required
        defaultValue={f.message}
        error={err.message?.[0]}
        className="sm:col-span-2"
      />

      {/* Honeypot antispam: invisible para personas, tentador para bots */}
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Web <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="sm:col-span-2">
        <label className="flex cursor-pointer items-start gap-3 text-sm text-bone-2">
          <input
            type="checkbox"
            name="consent"
            defaultChecked={f.consent === "on"}
            aria-invalid={!!err.consent || undefined}
            aria-describedby={err.consent ? "consent-error" : undefined}
            className="size-6 shrink-0 accent-accent"
          />
          <span>
            Acepto que se usen mis datos para responder a esta solicitud, según la{" "}
            <a href="/privacidad" className="underline underline-offset-4 hover:text-bone">
              política de privacidad
            </a>
            .
          </span>
        </label>
        {err.consent && (
          <p id="consent-error" className="mt-2 text-sm text-accent-2">
            {err.consent[0]}
          </p>
        )}
      </div>

      <div className="flex flex-col items-start gap-4 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
        <p id="form-status" aria-live="polite" className={cn("text-sm", state.status === "error" ? "text-accent-2" : "text-muted")}>
          {state.status === "error" ? state.message : "Respondemos en menos de 24 h."}
        </p>
        <Button type="submit" disabled={pending} aria-busy={pending}>
          {pending ? "Enviando…" : "Enviar solicitud"}
        </Button>
      </div>
    </form>
  );
}

type FieldProps = {
  label: string;
  name: string;
  error?: string;
  as?: "input" | "textarea";
  className?: string;
} & ComponentProps<"input"> &
  ComponentProps<"textarea">;

function Field({ label, name, error, as = "input", className, required, ...rest }: FieldProps) {
  const id = useId();
  const errId = `${id}-error`;
  const shared = {
    id,
    name,
    required,
    "aria-invalid": !!error || undefined,
    "aria-describedby": error ? errId : undefined,
    className: cn(
      "peer w-full border-0 border-b bg-transparent px-0 pb-3 pt-2 text-lg text-bone outline-none transition-colors placeholder:text-transparent focus:border-bone focus-visible:outline-none",
      error ? "border-accent-2" : "border-line",
      as === "textarea" && "min-h-32 resize-y",
    ),
  };

  return (
    <div className={cn("relative", className)}>
      <label htmlFor={id} className="mb-1 block text-xs font-medium uppercase tracking-[0.18em] text-muted">
        {label}
        {required && <span aria-hidden className="text-accent"> *</span>}
      </label>
      {as === "textarea" ? (
        <textarea {...(rest as ComponentProps<"textarea">)} {...shared} />
      ) : (
        <input {...(rest as ComponentProps<"input">)} {...shared} />
      )}
      <span aria-hidden className="pointer-events-none absolute bottom-0 left-0 h-px w-full origin-left scale-x-0 bg-accent transition-transform duration-500 ease-out-expo peer-focus:scale-x-100" />
      <AnimatePresence>
        {error && (
          <motion.p id={errId} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-2 text-sm text-accent-2">
            {error}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
