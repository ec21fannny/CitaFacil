/**
 * appointments.js
 * Responsabilidad: reglas de negocio de las citas (servicios, horarios,
 * traslapes, crear y cancelar). No toca el DOM ni localStorage:
 * recibe el arreglo de citas y devuelve resultados.
 */
const Appointments = (() => {
  // Horario de atención en minutos desde la medianoche.
  const OPENING_MINUTES = 9 * 60;   // 9:00
  const CLOSING_MINUTES = 18 * 60;  // 18:00
  const SLOT_STEP_MINUTES = 30;

  const SERVICES = [
    { id: "corte", name: "Corte", price: 100, duration: 30, description: "Corte clásico o moderno, con acabado a detalle." },
    { id: "barba", name: "Barba", price: 60, duration: 30, description: "Perfilado y arreglo de barba con toalla caliente." },
    { id: "corte-barba", name: "Corte + Barba", price: 150, duration: 60, description: "El servicio completo en una sola visita." },
    { id: "tinte", name: "Tinte", price: 250, duration: 90, description: "Aplicación de color con tiempo de reposo incluido." },
  ];

  function getService(serviceId) {
    return SERVICES.find((service) => service.id === serviceId) || null;
  }

  /** "09:30" -> 570 */
  function timeToMinutes(time) {
    const [hours, minutes] = time.split(":").map(Number);
    return hours * 60 + minutes;
  }

  /** 570 -> "09:30" */
  function minutesToTime(totalMinutes) {
    const hours = String(Math.floor(totalMinutes / 60)).padStart(2, "0");
    const minutes = String(totalMinutes % 60).padStart(2, "0");
    return `${hours}:${minutes}`;
  }

  /** 90 -> "1 h 30 min" */
  function formatDuration(minutes) {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    if (h && m) return `${h} h ${m} min`;
    if (h) return `${h} h`;
    return `${m} min`;
  }

  function formatPrice(amount) {
    return `$${amount}`;
  }

  /** "2026-12-05" -> "sábado, 5 de diciembre de 2026" */
  function formatDateLong(isoDate) {
    const [y, m, d] = isoDate.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString("es-MX", {
      weekday: "long", day: "numeric", month: "long", year: "numeric",
    });
  }

  /** Dos intervalos se traslapan si cada uno empieza antes de que el otro termine. */
  function rangesOverlap(startA, durationA, startB, durationB) {
    return startA < startB + durationB && startB < startA + durationA;
  }

  /** ¿El intervalo [start, start+duration) está libre ese día? */
  function isRangeFree(citas, date, startMinutes, duration) {
    return !citas.some(
      (cita) =>
        cita.date === date &&
        rangesOverlap(startMinutes, duration, timeToMinutes(cita.time), cita.duration)
    );
  }

  /**
   * Lista los horarios que caben antes del cierre para un servicio y fecha.
   * Cada elemento: { time: "09:30", available: true|false }.
   * Si la fecha es hoy, se omiten los horarios que ya pasaron.
   */
  function getSlots(citas, date, serviceId, now = new Date()) {
    const service = getService(serviceId);
    if (!service || !date) return [];

    const isToday = date === Validation.toISODate(now);
    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    const slots = [];

    for (let start = OPENING_MINUTES; start + service.duration <= CLOSING_MINUTES; start += SLOT_STEP_MINUTES) {
      if (isToday && start <= nowMinutes) continue;
      slots.push({
        time: minutesToTime(start),
        available: isRangeFree(citas, date, start, service.duration),
      });
    }
    return slots;
  }

  /** Ordena por fecha y hora (sin modificar el arreglo original). */
  function sortAppointments(citas) {
    return [...citas].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  }

  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  /**
   * Crea una cita si los datos son válidos y el horario sigue libre.
   * Devuelve { ok: true, cita, citas } o { ok: false, error }.
   */
  function create(citas, data, now = new Date()) {
    const service = getService(data.serviceId);
    if (!service) return { ok: false, error: "El servicio seleccionado no existe." };

    const startMinutes = timeToMinutes(data.time);
    if (startMinutes < OPENING_MINUTES || startMinutes + service.duration > CLOSING_MINUTES) {
      return { ok: false, error: "El servicio no termina antes del cierre (18:00)." };
    }
    if (data.date === Validation.toISODate(now) && startMinutes <= now.getHours() * 60 + now.getMinutes()) {
      return { ok: false, error: "Ese horario ya pasó. Elige uno posterior." };
    }
    if (!isRangeFree(citas, data.date, startMinutes, service.duration)) {
      return { ok: false, error: "Ese horario ya está ocupado o se cruza con otra cita." };
    }

    // Se guarda una copia del nombre, precio y duración del servicio:
    // así la cita no cambia si el catálogo se modifica después.
    const cita = {
      id: generateId(),
      name: data.name,
      phone: data.phone,
      serviceId: service.id,
      serviceName: service.name,
      price: service.price,
      duration: service.duration,
      date: data.date,
      time: data.time,
      createdAt: now.toISOString(),
    };
    return { ok: true, cita, citas: [...citas, cita] };
  }

  /** Quita una cita por id. Al no existir más, su horario queda libre. */
  function cancel(citas, id) {
    if (!citas.some((cita) => cita.id === id)) return { ok: false, error: "La cita ya no existe." };
    return { ok: true, citas: citas.filter((cita) => cita.id !== id) };
  }

  return {
    SERVICES, OPENING_MINUTES, CLOSING_MINUTES,
    getService, timeToMinutes, minutesToTime, formatDuration, formatPrice, formatDateLong,
    rangesOverlap, getSlots, sortAppointments, create, cancel,
  };
})();
