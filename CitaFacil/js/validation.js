/**
 * validation.js
 * Responsabilidad: validar los datos que escribe la persona usuaria
 * y ofrecer utilidades de fecha. No toca el DOM ni el almacenamiento.
 */
const Validation = (() => {
  const PHONE_REGEX = /^\d{10}$/;
  // Letras (con acentos), espacios, apóstrofo, punto y guion. 2 a 60 caracteres.
  const NAME_REGEX = /^[\p{L}][\p{L}\s'.\-]{1,59}$/u;

  /** Devuelve un número con dos dígitos: 7 -> "07". */
  function pad(n) {
    return String(n).padStart(2, "0");
  }

  /** Convierte un objeto Date a "AAAA-MM-DD" usando la hora local. */
  function toISODate(date) {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  }

  /** Fecha de hoy en formato "AAAA-MM-DD". */
  function todayISO() {
    return toISODate(new Date());
  }

  /** Comprueba que el texto sea una fecha real con formato "AAAA-MM-DD". */
  function isValidISODate(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const [y, m, d] = value.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
  }

  /** Quita espacios, guiones, puntos y paréntesis del teléfono. */
  function normalizePhone(raw) {
    return String(raw ?? "").replace(/[\s\-().]/g, "");
  }

  // Cada validador devuelve un texto de error, o "" si el dato es correcto.
  function validateName(name) {
    const value = String(name ?? "").trim();
    if (!value) return "Escribe el nombre del cliente.";
    if (!NAME_REGEX.test(value)) return "El nombre solo puede llevar letras y debe tener al menos 2 caracteres.";
    return "";
  }

  function validatePhone(phone) {
    const value = normalizePhone(phone);
    if (!value) return "Escribe un número de teléfono.";
    if (!PHONE_REGEX.test(value)) return "El teléfono debe tener exactamente 10 dígitos.";
    return "";
  }

  function validateService(serviceId) {
    return serviceId ? "" : "Selecciona un servicio.";
  }

  function validateDate(date) {
    if (!date) return "Selecciona una fecha.";
    if (!isValidISODate(date)) return "La fecha no es válida.";
    if (date < todayISO()) return "No puedes agendar en una fecha anterior a hoy.";
    return "";
  }

  function validateTime(time) {
    if (!time) return "Selecciona un horario disponible.";
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return "El horario no es válido.";
    return "";
  }

  /**
   * Valida todo el formulario.
   * Devuelve { valid, errors, clean } donde `clean` son los datos ya limpios.
   */
  function validateAppointmentForm(data) {
    const errors = {
      name: validateName(data.name),
      phone: validatePhone(data.phone),
      serviceId: validateService(data.serviceId),
      date: validateDate(data.date),
      time: validateTime(data.time),
    };
    const valid = Object.values(errors).every((message) => message === "");
    const clean = {
      name: String(data.name ?? "").trim().replace(/\s+/g, " "),
      phone: normalizePhone(data.phone),
      serviceId: data.serviceId,
      date: data.date,
      time: data.time,
    };
    return { valid, errors, clean };
  }

  return { todayISO, toISODate, isValidISODate, normalizePhone, validateAppointmentForm };
})();
