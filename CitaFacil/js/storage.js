/**
 * storage.js
 * Responsabilidad: leer y guardar las citas en localStorage.
 * IMPORTANTE: los datos quedan solo en este navegador y en este dispositivo.
 * localStorage NO es una base de datos en la nube.
 */
const CitaStorage = (() => {
  const STORAGE_KEY = "citafacil.citas";
  const BACKUP_KEY = "citafacil.citas.respaldo-corrupto";

  /** Revisa que un registro tenga la forma esperada antes de usarlo. */
  function isValidRecord(item) {
    return (
      item !== null &&
      typeof item === "object" &&
      typeof item.id === "string" && item.id !== "" &&
      typeof item.name === "string" &&
      typeof item.phone === "string" &&
      typeof item.serviceId === "string" &&
      typeof item.serviceName === "string" &&
      typeof item.price === "number" &&
      typeof item.duration === "number" && item.duration > 0 &&
      typeof item.date === "string" && Validation.isValidISODate(item.date) &&
      typeof item.time === "string" && /^\d{2}:\d{2}$/.test(item.time)
    );
  }

  /**
   * Lee las citas guardadas.
   * Devuelve { citas, error, discarded }:
   *  - citas: arreglo de citas válidas (vacío si no hay o si hubo error)
   *  - error: texto con el problema, o null
   *  - discarded: cuántos registros inválidos o duplicados se ignoraron
   */
  function load() {
    let raw = null;
    try {
      raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw === null) return { citas: [], error: null, discarded: 0 };

      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) throw new Error("El formato guardado no es una lista.");

      // Se descartan registros inválidos y ids repetidos para no duplicar citas.
      const seenIds = new Set();
      const citas = [];
      parsed.forEach((item) => {
        if (isValidRecord(item) && !seenIds.has(item.id)) {
          seenIds.add(item.id);
          citas.push(item);
        }
      });
      return { citas, error: null, discarded: parsed.length - citas.length };
    } catch (err) {
      // Si los datos están dañados se conserva una copia antes de empezar de cero.
      try {
        if (raw !== null) window.localStorage.setItem(BACKUP_KEY, raw);
      } catch (_) { /* si tampoco se puede respaldar, se continúa */ }
      return {
        citas: [],
        error: "No se pudo leer la información guardada. Se inició una lista vacía.",
        discarded: 0,
      };
    }
  }

  /** Guarda el arreglo completo de citas. Devuelve true si funcionó. */
  function save(citas) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(citas));
      return true;
    } catch (err) {
      // Puede ocurrir por almacenamiento lleno o navegación privada restringida.
      return false;
    }
  }

  return { load, save, STORAGE_KEY };
})();
