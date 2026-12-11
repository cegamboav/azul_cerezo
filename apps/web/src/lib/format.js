const dateFormat = new Intl.DateTimeFormat("es", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

const dateTimeFormat = new Intl.DateTimeFormat("es", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

export function formatDate(value) {
  const date = toDate(value);
  if (!date) {
    return "—";
  }
  return dateFormat.format(date);
}

export function formatDateTime(value) {
  const date = toDate(value);
  if (!date) {
    return "—";
  }
  return dateTimeFormat.format(date);
}

function toDate(value) {
  if (typeof value !== "string" && typeof value !== "number") {
    return null;
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return date;
}
