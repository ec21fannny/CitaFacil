/**
 * app.js
 * Responsabilidad: conectar la interfaz (DOM) con las reglas de
 * validation.js, appointments.js y storage.js.
 * Todo el texto del usuario se muestra con textContent (nunca innerHTML).
 */
(() => {
  "use strict";

  // Estado en memoria: la lista de citas que se está mostrando.
  const state = { citas: [] };

  // Referencias al DOM (se llenan en init).
  const dom = {};

  /* ======================================================================
     Utilidades para crear elementos de forma segura
     ====================================================================== */

  /** Crea un elemento. options: { className, text, attrs } */
  function createElement(tag, options = {}, children = []) {
    const node = document.createElement(tag);
    if (options.className) node.className = options.className;
    if (options.text !== undefined) node.textContent = options.text;
    if (options.attrs) {
      Object.entries(options.attrs).forEach(([name, value]) => node.setAttribute(name, value));
    }
    children.forEach((child) => node.appendChild(child));
    return node;
  }

  /** Crea un ícono SVG sencillo (reloj). */
  function createClockIcon() {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("class", "icon");
    svg.setAttribute("aria-hidden", "true");
    const circle = document.createElementNS(ns, "circle");
    circle.setAttribute("cx", "12");
    circle.setAttribute("cy", "12");
    circle.setAttribute("r", "9");
    const hands = document.createElementNS(ns, "path");
    hands.setAttribute("d", "M12 7v5l3 2");
    svg.append(circle, hands);
    return svg;
  }

  /* ======================================================================
     Avisos (toasts)
     ====================================================================== */

  /** type: "success" | "error" | "info" */
  function showToast(type, message) {
    const closeButton = createElement("button", {
      className: "toast-close",
      text: "×",
      attrs: { type: "button", "aria-label": "Cerrar aviso" },
    });
    const toast = createElement("div", { className: `toast toast-${type}`, attrs: { role: type === "error" ? "alert" : "status" } }, [
      createElement("p", { className: "toast-text", text: message }),
      closeButton,
    ]);
    const remove = () => toast.remove();
    closeButton.addEventListener("click", remove);
    dom.toastRegion.appendChild(toast);
    setTimeout(remove, type === "error" ? 8000 : 5500);
  }

  /* ======================================================================
     Diálogo de confirmación (resumen de cita y cancelación)
     ====================================================================== */

  let dialogOnConfirm = null;

  /** config: { title, message, details: [[etiqueta, valor]], confirmText, cancelText, onConfirm } */
  function openDialog(config) {
    dom.dialogTitle.textContent = config.title;
    dom.dialogMessage.textContent = config.message || "";
    dom.dialogDetails.replaceChildren();
    config.details.forEach(([label, value]) => {
      dom.dialogDetails.append(
        createElement("dt", { text: label }),
        createElement("dd", { text: value })
      );
    });
    dom.dialogConfirm.textContent = config.confirmText;
    dom.dialogCancel.textContent = config.cancelText;
    dialogOnConfirm = config.onConfirm;
    dom.dialog.showModal();
  }

  /* ======================================================================
     Servicios
     ====================================================================== */

  function renderServices() {
    const cards = Appointments.SERVICES.map((service) => {
      const chooseButton = createElement("button", {
        className: "btn btn-primary btn-small",
        text: "Agendar este servicio",
        attrs: { type: "button", "aria-label": `Agendar ${service.name}` },
      });
      chooseButton.addEventListener("click", () => selectService(service.id));

      const duration = createElement("span", { className: "service-duration" }, [
        createClockIcon(),
        createElement("span", { text: Appointments.formatDuration(service.duration) }),
      ]);

      return createElement("article", { className: "card service-card" }, [
        createElement("h3", { text: service.name }),
        createElement("p", { text: service.description }),
        createElement("div", { className: "service-meta" }, [
          createElement("span", { className: "service-price", text: Appointments.formatPrice(service.price) }),
          duration,
        ]),
        chooseButton,
      ]);
    });
    dom.servicesGrid.replaceChildren(...cards);
  }

  function populateServiceSelect() {
    Appointments.SERVICES.forEach((service) => {
      const label = `${service.name} — ${Appointments.formatPrice(service.price)} · ${Appointments.formatDuration(service.duration)}`;
      dom.serviceSelect.appendChild(createElement("option", { text: label, attrs: { value: service.id } }));
    });
  }

  /** Preselecciona un servicio y lleva a la persona al formulario. */
  function selectService(serviceId) {
    dom.serviceSelect.value = serviceId;
    clearFieldError("serviceId");
    renderSlots();
    document.getElementById("agendar").scrollIntoView();
    dom.nameInput.focus({ preventScroll: true });
  }

  /* ======================================================================
     Formulario: errores por campo
     ====================================================================== */

  const FIELD_INPUTS = () => ({
    name: dom.nameInput,
    phone: dom.phoneInput,
    serviceId: dom.serviceSelect,
    date: dom.dateInput,
    time: null, // los horarios son botones de radio
  });

  function setFieldError(field, message) {
    document.getElementById(`error-${field}`).textContent = message;
    const input = FIELD_INPUTS()[field];
    if (input) {
      if (message) input.setAttribute("aria-invalid", "true");
      else input.removeAttribute("aria-invalid");
    }
  }

  function clearFieldError(field) {
    setFieldError(field, "");
  }

  function clearAllErrors() {
    Object.keys(FIELD_INPUTS()).forEach(clearFieldError);
  }

  function getSelectedTime() {
    const checked = dom.slotsContainer.querySelector('input[name="time"]:checked');
    return checked ? checked.value : "";
  }

  function readFormData() {
    return {
      name: dom.nameInput.value,
      phone: dom.phoneInput.value,
      serviceId: dom.serviceSelect.value,
      date: dom.dateInput.value,
      time: getSelectedTime(),
    };
  }

  /* ======================================================================
     Horarios disponibles
     ====================================================================== */

  function renderSlots() {
    const serviceId = dom.serviceSelect.value;
    const date = dom.dateInput.value;
    const previouslySelected = getSelectedTime();
    dom.slotsContainer.replaceChildren();

    if (!serviceId || !date) {
      dom.slotsContainer.appendChild(
        createElement("p", { className: "slots-hint", text: "Elige un servicio y una fecha para ver los horarios." })
      );
      return;
    }
    if (date < Validation.todayISO()) {
      dom.slotsContainer.appendChild(
        createElement("p", { className: "slots-hint", text: "Elige una fecha de hoy en adelante para ver los horarios." })
      );
      return;
    }

    const slots = Appointments.getSlots(state.citas, date, serviceId);
    const freeCount = slots.filter((slot) => slot.available).length;
    if (freeCount === 0) {
      dom.slotsContainer.appendChild(
        createElement("p", { className: "slots-hint", text: "No hay horarios disponibles para esta fecha y servicio. Prueba con otro día." })
      );
      return;
    }

    slots.forEach((slot) => {
      const input = createElement("input", {
        attrs: { type: "radio", name: "time", value: slot.time, "aria-label": `${slot.time}${slot.available ? "" : ", ocupado"}` },
      });
      input.disabled = !slot.available;
      if (slot.available && slot.time === previouslySelected) input.checked = true;
      input.addEventListener("change", () => clearFieldError("time"));
      dom.slotsContainer.appendChild(createElement("label", { className: "slot" }, [input, createElement("span", { text: slot.time })]));
    });
  }

  /* ======================================================================
     Registrar una cita
     ====================================================================== */

  /** Vuelve a leer localStorage por si otra pestaña cambió las citas. */
  function refreshFromStorage() {
    const result = CitaStorage.load();
    if (!result.error) state.citas = result.citas;
  }

  function handleSubmit(event) {
    event.preventDefault();
    refreshFromStorage();

    const result = Validation.validateAppointmentForm(readFormData());
    Object.entries(result.errors).forEach(([field, message]) => setFieldError(field, message));

    if (!result.valid) {
      showToast("error", "Datos incompletos o incorrectos. Revisa los campos marcados.");
      const firstInvalid = Object.keys(result.errors).find((field) => result.errors[field]);
      const target = FIELD_INPUTS()[firstInvalid];
      if (target) target.focus();
      return;
    }

    const service = Appointments.getService(result.clean.serviceId);
    openDialog({
      title: "Confirma tu cita",
      message: "Revisa el resumen. Si todo está bien, confirma para guardarla.",
      details: [
        ["Cliente", result.clean.name],
        ["Teléfono", result.clean.phone],
        ["Servicio", service.name],
        ["Precio", Appointments.formatPrice(service.price)],
        ["Fecha", Appointments.formatDateLong(result.clean.date)],
        ["Hora", `${result.clean.time} h`],
        ["Duración", Appointments.formatDuration(service.duration)],
      ],
      confirmText: "Confirmar cita",
      cancelText: "Corregir datos",
      onConfirm: () => confirmAppointment(result.clean),
    });
  }

  function confirmAppointment(cleanData) {
    refreshFromStorage();
    const result = Appointments.create(state.citas, cleanData);

    if (!result.ok) {
      setFieldError("time", result.error);
      showToast("error", result.error);
      renderSlots();
      return;
    }
    // Primero se guarda; solo si funciona se actualiza lo que ve la persona.
    if (!CitaStorage.save(result.citas)) {
      showToast("error", "No se pudo guardar la cita en este navegador. Revisa el espacio o los permisos de almacenamiento.");
      return;
    }
    state.citas = result.citas;
    resetForm();
    renderAppointments();
    showToast("success", `Cita registrada: ${result.cita.serviceName}, ${Appointments.formatDateLong(result.cita.date)} a las ${result.cita.time} h.`);
  }

  /** Limpia errores y vuelve a dibujar los horarios (tras vaciar el formulario). */
  function refreshAfterReset() {
    clearAllErrors();
    renderSlots();
  }

  /** Vacía el formulario por código. El evento "reset" llama a refreshAfterReset. */
  function resetForm() {
    dom.form.reset();
    refreshAfterReset();
  }

  /* ======================================================================
     Consultar y cancelar citas
     ====================================================================== */

  function createDataItem(label, value, extraClass) {
    return createElement("div", { className: extraClass || "" }, [
      createElement("dt", { text: label }),
      createElement("dd", { text: value }),
    ]);
  }

  function renderAppointments() {
    const citas = Appointments.sortAppointments(state.citas);

    dom.appointmentsCount.textContent = citas.length === 0
      ? "Todavía no hay citas guardadas."
      : `${citas.length} ${citas.length === 1 ? "cita registrada" : "citas registradas"}, ordenadas por fecha y hora.`;

    if (citas.length === 0) {
      const goButton = createElement("a", { className: "btn btn-primary", text: "Agendar una cita", attrs: { href: "#agendar" } });
      dom.appointmentsList.replaceChildren(
        createElement("div", { className: "empty-state" }, [
          createElement("p", { text: "No existen citas registradas." }),
          goButton,
        ])
      );
      return;
    }

    const cards = citas.map((cita) => {
      const cancelButton = createElement("button", {
        className: "btn btn-danger",
        text: "Cancelar cita",
        attrs: { type: "button", "aria-label": `Cancelar la cita de ${cita.name}` },
      });
      cancelButton.addEventListener("click", () => askToCancel(cita));

      return createElement("article", { className: "card appointment-card" }, [
        createElement("div", { className: "appointment-top" }, [
          createElement("h3", { text: cita.name }),
          createElement("span", { className: "badge", text: cita.serviceName }),
        ]),
        createElement("dl", { className: "appointment-data" }, [
          createDataItem("Fecha", Appointments.formatDateLong(cita.date), "wide"),
          createDataItem("Hora", `${cita.time} h`),
          createDataItem("Duración", Appointments.formatDuration(cita.duration)),
          createDataItem("Teléfono", cita.phone),
          createDataItem("Precio", Appointments.formatPrice(cita.price)),
        ]),
        cancelButton,
      ]);
    });
    dom.appointmentsList.replaceChildren(...cards);
  }

  function askToCancel(cita) {
    openDialog({
      title: "¿Cancelar esta cita?",
      message: "El horario quedará libre para otras personas. Esta acción no se puede deshacer.",
      details: [
        ["Cliente", cita.name],
        ["Servicio", cita.serviceName],
        ["Fecha", Appointments.formatDateLong(cita.date)],
        ["Hora", `${cita.time} h`],
      ],
      confirmText: "Sí, cancelar cita",
      cancelText: "Conservar cita",
      onConfirm: () => cancelAppointment(cita.id),
    });
  }

  function cancelAppointment(id) {
    refreshFromStorage();
    const result = Appointments.cancel(state.citas, id);
    if (!result.ok) {
      renderAppointments();
      showToast("error", result.error);
      return;
    }
    if (!CitaStorage.save(result.citas)) {
      showToast("error", "No se pudo guardar el cambio. La cita no fue cancelada.");
      return;
    }
    state.citas = result.citas;
    renderAppointments();
    renderSlots(); // el horario liberado vuelve a aparecer como disponible
    showToast("success", "Cita cancelada. El horario quedó disponible.");
  }

  /* ======================================================================
     Inicio
     ====================================================================== */

  function init() {
    dom.form = document.getElementById("appointment-form");
    dom.nameInput = document.getElementById("client-name");
    dom.phoneInput = document.getElementById("client-phone");
    dom.serviceSelect = document.getElementById("service-select");
    dom.dateInput = document.getElementById("appointment-date");
    dom.slotsContainer = document.getElementById("slots-container");
    dom.servicesGrid = document.getElementById("services-grid");
    dom.appointmentsList = document.getElementById("appointments-list");
    dom.appointmentsCount = document.getElementById("appointments-count");
    dom.toastRegion = document.getElementById("toast-region");
    dom.dialog = document.getElementById("confirm-dialog");
    dom.dialogTitle = document.getElementById("dialog-title");
    dom.dialogMessage = document.getElementById("dialog-message");
    dom.dialogDetails = document.getElementById("dialog-details");
    dom.dialogConfirm = document.getElementById("dialog-confirm");
    dom.dialogCancel = document.getElementById("dialog-cancel");

    // Interfaz
    renderServices();
    populateServiceSelect();
    dom.dateInput.min = Validation.todayISO();

    // Citas guardadas (se cargan una sola vez al abrir la página)
    const loaded = CitaStorage.load();
    state.citas = loaded.citas;
    if (loaded.error) showToast("error", loaded.error);
    else if (loaded.discarded > 0) showToast("info", `Se ignoraron ${loaded.discarded} registro(s) dañado(s) o repetido(s).`);

    renderSlots();
    renderAppointments();

    // Eventos
    dom.form.addEventListener("submit", handleSubmit);
    // Con el botón "Limpiar" el navegador vacía los campos después del evento.
    dom.form.addEventListener("reset", () => setTimeout(refreshAfterReset, 0));
    dom.serviceSelect.addEventListener("change", () => { clearFieldError("serviceId"); renderSlots(); });
    dom.dateInput.addEventListener("change", () => { clearFieldError("date"); renderSlots(); });
    dom.nameInput.addEventListener("input", () => clearFieldError("name"));
    dom.phoneInput.addEventListener("input", () => clearFieldError("phone"));

    dom.dialogCancel.addEventListener("click", () => dom.dialog.close());
    dom.dialogConfirm.addEventListener("click", () => {
      const action = dialogOnConfirm;
      dialogOnConfirm = null;
      dom.dialog.close();
      if (action) action();
    });
  }

  document.addEventListener("DOMContentLoaded", init);
})();
