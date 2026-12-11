const STORAGE_KEY = "azul.session";

export function createSessionStore(storage) {
  return {
    read() {
      const raw = storage.getItem(STORAGE_KEY);
      if (typeof raw !== "string" || raw === "") {
        return null;
      }
      try {
        const parsed = JSON.parse(raw);
        if (!isSession(parsed) || parsed.expiresAt <= Date.now()) {
          storage.removeItem(STORAGE_KEY);
          return null;
        }
        return parsed;
      } catch {
        storage.removeItem(STORAGE_KEY);
        return null;
      }
    },
    write(input) {
      if (
        typeof input.expiresIn !== "number" ||
        !Number.isFinite(input.expiresIn) ||
        input.expiresIn <= 0
      ) {
        throw new Error("La sesión recibida no es válida.");
      }
      const session = {
        token: input.token,
        purpose: input.purpose,
        email: typeof input.email === "string" ? input.email.trim() : "",
        expiresAt: Date.now() + input.expiresIn * 1000,
      };
      if (!isSession(session)) {
        throw new Error("La sesión recibida no es válida.");
      }
      storage.setItem(STORAGE_KEY, JSON.stringify(session));
      return session;
    },
    clear() {
      storage.removeItem(STORAGE_KEY);
    },
  };
}

function isSession(value) {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const record = value;
  return (
    typeof record.token === "string" &&
    record.token !== "" &&
    (record.purpose === "access" || record.purpose === "password_change") &&
    typeof record.email === "string" &&
    typeof record.expiresAt === "number" &&
    Number.isFinite(record.expiresAt)
  );
}

function browserStorage() {
  try {
    if (typeof localStorage !== "undefined" && localStorage) {
      return localStorage;
    }
  } catch {
    return memoryStorage();
  }
  return memoryStorage();
}

function memoryStorage() {
  const values = new Map();
  return {
    getItem(key) {
      return values.has(key) ? values.get(key) : null;
    },
    setItem(key, value) {
      values.set(key, String(value));
    },
    removeItem(key) {
      values.delete(key);
    },
  };
}

const browserStore = createSessionStore(browserStorage());

export function readStoredSession() {
  return browserStore.read();
}

export function writeStoredSession(input) {
  return browserStore.write(input);
}

export function clearStoredSession() {
  browserStore.clear();
}
