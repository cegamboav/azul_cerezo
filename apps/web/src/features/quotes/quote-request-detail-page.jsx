import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Badge } from "../../components/ui/Badge.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { Card } from "../../components/ui/Card.jsx";
import { ErrorState } from "../../components/ui/ErrorState.jsx";
import { Loading } from "../../components/ui/Loading.jsx";
import { ApiError } from "../../lib/api-client.js";
import { useDocumentTitle } from "../../lib/document-title.js";
import { formatDateTime } from "../../lib/format.js";
import { useAuth } from "../../app/auth-context.jsx";
import { loadQuoteRequestDetail } from "./load.js";
import {
  clientInputEntries,
  formatRequestNumber,
  isOperationalScopeEmpty,
  propertyAddressLines,
  scopeEntries,
  sourceLabel,
  statusLabel,
  statusTone,
} from "./presentation.js";

export function QuoteRequestDetailPage() {
  const { id = "" } = useParams();
  const { request } = useAuth();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState({ status: "loading" });

  useEffect(() => {
    let active = true;
    setState({ status: "loading" });
    loadQuoteRequestDetail(request, id)
      .then((detail) => {
        if (active) {
          setState({ status: "ready", detail });
        }
      })
      .catch((error) => {
        if (active) {
          setState({ status: "error", error });
        }
      });
    return () => {
      active = false;
    };
  }, [attempt, id, request]);

  const number =
    state.status === "ready" ? formatRequestNumber(state.detail.quoteRequest?.number) : "";
  useDocumentTitle(number ? `Solicitud ${number}` : "Solicitud");

  return (
    <div className="grid gap-6">
      <Link
        to="/quote-requests"
        className="w-fit text-sm font-semibold text-azul focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-azul"
      >
        Volver a solicitudes
      </Link>
      {state.status === "loading" ? <Loading label="Cargando la solicitud…" /> : null}
      {state.status === "error" ? (
        <ErrorState
          message={state.error instanceof ApiError ? state.error.message : "No se pudo completar la solicitud."}
          onRetry={() => setAttempt((value) => value + 1)}
        />
      ) : null}
      {state.status === "ready" ? <Detail detail={state.detail} /> : null}
    </div>
  );
}

function Detail({ detail }) {
  const quoteRequest = detail.quoteRequest ?? {};
  const channel = sourceLabel(quoteRequest.source);
  const inputEntries = clientInputEntries(quoteRequest.clientInput);
  const scope = scopeEntries(quoteRequest.operationalScope);

  return (
    <>
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="font-brand text-3xl text-ink sm:text-4xl">
            Solicitud {formatRequestNumber(quoteRequest.number)}
          </h1>
          <p className="mt-2 text-sm text-stone-600">
            Creada el {formatDateTime(quoteRequest.createdAt)}
            {channel ? ` · ${channel}` : ""}
          </p>
        </div>
        <Badge tone={statusTone(quoteRequest.status)}>{statusLabel(quoteRequest.status)}</Badge>
      </header>
      <div className="grid gap-4 lg:grid-cols-2">
        <ClientBlock client={detail.client} />
        <PropertyBlock property={detail.property} />
      </div>
      <Card className="p-5 sm:p-6">
        <h2 className="text-xs font-semibold tracking-[0.14em] text-stone-500 uppercase">
          Información proporcionada por el cliente
        </h2>
        {inputEntries.length === 0 ? (
          <p className="mt-4 text-sm text-stone-600">No hay información proporcionada por el cliente.</p>
        ) : (
          <dl className="mt-4 grid gap-4 sm:grid-cols-2">
            {inputEntries.map((entry) => (
              <div key={entry.key}>
                <dt className="text-xs font-semibold tracking-wide text-stone-500 uppercase">{entry.label}</dt>
                <dd className="mt-1 text-sm whitespace-pre-line text-ink">{entry.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </Card>
      <Card className="p-5 sm:p-6">
        <h2 className="text-xs font-semibold tracking-[0.14em] text-stone-500 uppercase">
          Alcance operativo
        </h2>
        {isOperationalScopeEmpty(quoteRequest.operationalScope) ? (
          <p className="mt-4 text-sm text-stone-600">No se ha definido el alcance operativo.</p>
        ) : (
          <dl className="mt-4 grid gap-4 sm:grid-cols-2">
            {scope.map((entry) => (
              <div key={entry.key}>
                <dt className="text-xs font-semibold tracking-wide text-stone-500 uppercase">{entry.label}</dt>
                <dd className="mt-1 text-sm whitespace-pre-line text-ink">{entry.value}</dd>
              </div>
            ))}
          </dl>
        )}
        <div className="mt-5">
          <Button disabled aria-disabled="true">
            Completar alcance
          </Button>
          <p className="mt-2 text-xs text-stone-500">El editor de alcance todavía no está disponible.</p>
        </div>
      </Card>
      <Card className="p-5 sm:p-6">
        <h2 className="text-xs font-semibold tracking-[0.14em] text-stone-500 uppercase">Evaluación</h2>
        <p className="mt-4 text-sm text-ink">
          {quoteRequest.requiresAssessment
            ? "Esta solicitud requiere evaluación."
            : "✓ No requiere evaluación"}
        </p>
      </Card>
    </>
  );
}

function ClientBlock({ client }) {
  return (
    <Card className="p-5 sm:p-6">
      <h2 className="text-xs font-semibold tracking-[0.14em] text-stone-500 uppercase">Cliente</h2>
      {client.status === "absent" ? (
        <p className="mt-4 text-sm text-stone-600">Sin cliente asociado.</p>
      ) : null}
      {client.status === "unavailable" ? (
        <p className="mt-4 text-sm text-stone-600">No hay información suficiente del cliente.</p>
      ) : null}
      {client.status === "ready" ? (
        <dl className="mt-4 grid gap-3">
          <Field label="Nombre" value={textOrUnavailable(client.value?.displayName)} />
          <Field label="Email" value="No disponible" />
          <Field label="Teléfono" value="No disponible" />
        </dl>
      ) : null}
    </Card>
  );
}

function PropertyBlock({ property }) {
  const lines = property.status === "ready" ? propertyAddressLines(property.value) : [];
  return (
    <Card className="p-5 sm:p-6">
      <h2 className="text-xs font-semibold tracking-[0.14em] text-stone-500 uppercase">Propiedad</h2>
      {property.status === "absent" ? (
        <p className="mt-4 text-sm text-stone-600">No hay propiedad asociada</p>
      ) : null}
      {property.status === "unavailable" ? (
        <p className="mt-4 text-sm text-stone-600">No hay información suficiente de la propiedad.</p>
      ) : null}
      {property.status === "ready" ? (
        <dl className="mt-4 grid gap-3">
          <Field label="Nombre" value={textOrUnavailable(property.value?.name)} />
          <Field label="Dirección" value={lines.length > 0 ? lines.join("\n") : "No disponible"} />
        </dl>
      ) : null}
    </Card>
  );
}

function Field({ label, value }) {
  return (
    <div>
      <dt className="text-xs font-semibold tracking-wide text-stone-500 uppercase">{label}</dt>
      <dd className="mt-1 text-sm whitespace-pre-line text-ink">{value}</dd>
    </div>
  );
}

function textOrUnavailable(value) {
  return typeof value === "string" && value.trim() !== "" ? value : "No disponible";
}
