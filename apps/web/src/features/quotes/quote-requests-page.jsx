import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Badge } from "../../components/ui/Badge.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { Card } from "../../components/ui/Card.jsx";
import { EmptyState } from "../../components/ui/EmptyState.jsx";
import { ErrorState } from "../../components/ui/ErrorState.jsx";
import { Input, Select } from "../../components/ui/Input.jsx";
import { Loading } from "../../components/ui/Loading.jsx";
import { Table } from "../../components/ui/Table.jsx";
import { ApiError } from "../../lib/api-client.js";
import { useDocumentTitle } from "../../lib/document-title.js";
import { formatDate } from "../../lib/format.js";
import { useAuth } from "../../app/auth-context.jsx";
import { loadQuoteRequestCatalog } from "./load.js";
import {
  QUOTE_REQUEST_STATUS_LABELS,
  filterQuoteRequests,
  formatRequestNumber,
  presentQuoteRequests,
  statusLabel,
  statusTone,
} from "./presentation.js";

export function QuoteRequestsPage() {
  const { request } = useAuth();
  const navigate = useNavigate();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState({ status: "loading" });
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("ALL");
  useDocumentTitle("Solicitudes de cotización");

  useEffect(() => {
    let active = true;
    setState({ status: "loading" });
    loadQuoteRequestCatalog(request)
      .then((catalog) => {
        if (active) {
          setState({ status: "ready", catalog });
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
  }, [attempt, request]);

  const rows = useMemo(() => {
    if (state.status !== "ready") {
      return [];
    }
    return presentQuoteRequests(
      state.catalog.requests,
      state.catalog.clients.status === "ready" ? state.catalog.clients.value : [],
      state.catalog.properties.status === "ready" ? state.catalog.properties.value : [],
    );
  }, [state]);
  const visible = filterQuoteRequests(rows, query, status);

  return (
    <div className="grid gap-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-brand text-3xl text-ink sm:text-4xl">Solicitudes de cotización</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-stone-600">
            Gestiona las solicitudes recibidas y prepara el siguiente paso comercial.
          </p>
        </div>
        <div className="grid gap-1">
          <Button disabled aria-disabled="true">
            + Nueva solicitud
          </Button>
          <p className="text-xs text-stone-500">El alta desde esta pantalla todavía no está disponible.</p>
        </div>
      </header>
      {state.status === "loading" ? <Loading label="Cargando solicitudes…" /> : null}
      {state.status === "error" ? (
        <ErrorState
          message={messageOf(state.error)}
          onRetry={() => setAttempt((value) => value + 1)}
        />
      ) : null}
      {state.status === "ready" && rows.length === 0 ? (
        <EmptyState
          title="No hay solicitudes todavía"
          description="Las solicitudes que lleguen al API aparecerán en este listado."
        />
      ) : null}
      {state.status === "ready" && rows.length > 0 ? (
        <>
          <form className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_16rem]" onSubmit={(event) => event.preventDefault()}>
            <Input
              id="quote-search"
              label="Buscar"
              type="search"
              value={query}
              placeholder="Número, cliente, propiedad o mensaje"
              onChange={(event) => setQuery(event.target.value)}
            />
            <Select
              id="quote-status"
              label="Estado"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              <option value="ALL">Todos</option>
              {Object.entries(QUOTE_REQUEST_STATUS_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </form>
          <p className="text-sm text-stone-600" aria-live="polite">
            {visible.length === 1 ? "1 solicitud" : `${visible.length} solicitudes`}
          </p>
          {visible.length === 0 ? (
            <EmptyState
              title="Ninguna solicitud coincide"
              description="Prueba con otro texto o con otro estado."
            />
          ) : (
            <Card className="overflow-hidden p-2 sm:p-0">
              <Table
                columns={columns}
                rows={visible}
                getRowKey={(row) => row.id}
                onRowActivate={(row) => navigate(`/quote-requests/${row.id}`)}
                rowLabel={(row) => `Abrir solicitud ${formatRequestNumber(row.number)}`}
              />
            </Card>
          )}
        </>
      ) : null}
    </div>
  );
}

function messageOf(error) {
  return error instanceof ApiError ? error.message : "No se pudo completar la solicitud.";
}

const columns = [
  {
    key: "number",
    header: "#",
    cell: (row) => <span className="font-semibold">{formatRequestNumber(row.number)}</span>,
  },
  { key: "client", header: "Cliente", cell: (row) => row.clientLabel },
  { key: "property", header: "Propiedad", cell: (row) => row.propertyLabel },
  {
    key: "status",
    header: "Estado",
    cell: (row) => <Badge tone={statusTone(row.status)}>{statusLabel(row.status)}</Badge>,
  },
  { key: "date", header: "Fecha", cell: (row) => formatDate(row.createdAt) },
];
