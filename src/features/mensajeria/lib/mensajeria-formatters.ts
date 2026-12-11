import type { MessageCampaign } from "../services/mensajeria-api"

export const campaignStatusLabels: Record<MessageCampaign["status"], string> = {
  pending: "Pendiente",
  processing: "En proceso",
  partial: "Parcial",
  complete: "Completada",
  needs_reconciliation: "Requiere revisión",
  provider_unconfigured: "Proveedor sin configurar",
}

export function formatMessageDate(value: string) {
  return new Intl.DateTimeFormat("es-CR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value))
}

export function formatMessageError(errorCode: string) {
  const messages: Record<string, string> = {
    credentials_rejected:
      "El proveedor rechazó las credenciales. Revisa la clave configurada.",
    credential_missing:
      "El secreto del proveedor no está disponible en el servidor.",
    delivery_outcome_unknown:
      "No se pudo confirmar si el proveedor aceptó este correo. Revisa su estado antes de volver a enviarlo.",
    mailgun_domain_invalid: "El dominio configurado para Mailgun no es válido.",
    mailgun_domain_not_active:
      "El dominio de Mailgun todavía no está activo para enviar correo.",
    mailgun_domain_required: "Configura el dominio de envío de Mailgun.",
    provider_network_error:
      "No se pudo confirmar la respuesta del proveedor. Revisa su estado antes de volver a enviar este correo.",
    provider_rate_limited:
      "El proveedor limitó temporalmente los envíos. Inténtalo más tarde.",
    provider_resource_not_found:
      "No se encontró el recurso configurado en el proveedor.",
    provider_unavailable: "El proveedor no está disponible en este momento.",
    smtp_connection_failed: "No se pudo conectar al servidor SMTP.",
    smtp_server_rejected: "El servidor SMTP rechazó el mensaje.",
    smtp_recipient_rejected: "El servidor SMTP rechazó al destinatario.",
    smtp_delivery_outcome_unknown:
      "No se pudo confirmar si el servidor SMTP aceptó el mensaje. Revisa antes de reintentarlo.",
  }

  if (messages[errorCode]) return messages[errorCode]
  if (errorCode === "provider_response_408") {
    return "El proveedor agotó el tiempo de espera y no confirmó si aceptó el correo. Revisa su estado antes de volver a enviarlo."
  }
  if (errorCode.startsWith("provider_response_")) {
    return "El proveedor rechazó este correo. Revisa la dirección y la configuración del remitente."
  }
  return "No se pudo enviar este correo. Revisa la configuración del proveedor."
}
