export const NAV_SECTIONS = [
  {
    id: "inicio",
    label: "Inicio",
    items: [{ id: "dashboard", label: "Dashboard", to: "/dashboard" }],
  },
  {
    id: "comercial",
    label: "Comercial",
    items: [
      { id: "clients", label: "Clientes" },
      { id: "leads", label: "Leads" },
      { id: "requests", label: "Solicitudes", to: "/quote-requests" },
      { id: "quotes", label: "Cotizaciones" },
    ],
  },
  {
    id: "operacion",
    label: "Operación",
    items: [
      { id: "properties", label: "Propiedades" },
      { id: "services", label: "Servicios" },
      { id: "schedule", label: "Agenda" },
      { id: "workers", label: "Trabajadores" },
    ],
  },
  {
    id: "sistema",
    label: "Sistema",
    items: [{ id: "settings", label: "Configuración" }],
  },
];
