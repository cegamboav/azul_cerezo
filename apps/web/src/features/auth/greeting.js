export function greetingFor(date) {
  const hour = date.getHours();
  if (hour < 12) {
    return "Buenos días";
  }
  if (hour < 19) {
    return "Buenas tardes";
  }
  return "Buenas noches";
}

export function greetingLine(date, name) {
  const hello = greetingFor(date);
  if (typeof name !== "string" || name.trim() === "") {
    return hello;
  }
  return `${hello}, ${name.trim()}`;
}
