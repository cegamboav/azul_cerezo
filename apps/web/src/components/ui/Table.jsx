export function Table({ columns, rows, getRowKey, onRowActivate, rowLabel }) {
  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-line text-xs tracking-wide text-stone-500 uppercase">
              {columns.map((column) => (
                <th key={column.key} scope="col" className="px-4 py-3 font-semibold">
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={getRowKey(row)}
                tabIndex={onRowActivate ? 0 : undefined}
                className={
                  onRowActivate
                    ? "cursor-pointer border-b border-line/80 last:border-b-0 hover:bg-paper focus-visible:bg-paper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-azul"
                    : "border-b border-line/80 last:border-b-0"
                }
                onClick={onRowActivate ? () => onRowActivate(row) : undefined}
                onKeyDown={
                  onRowActivate
                    ? (event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          onRowActivate(row);
                        }
                      }
                    : undefined
                }
                aria-label={rowLabel ? rowLabel(row) : undefined}
              >
                {columns.map((column) => (
                  <td key={column.key} className="px-4 py-3 align-middle text-ink">
                    {column.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="grid gap-3 md:hidden">
        {rows.map((row) => (
          <li key={getRowKey(row)}>
            <button
              type="button"
              className="w-full rounded-xl border border-line bg-white p-4 text-left shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-azul"
              onClick={onRowActivate ? () => onRowActivate(row) : undefined}
              aria-label={rowLabel ? rowLabel(row) : undefined}
            >
              <dl className="grid gap-2">
                {columns.map((column) => (
                  <div key={column.key} className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3">
                    <dt className="text-xs font-semibold tracking-wide text-stone-500 uppercase">
                      {column.header}
                    </dt>
                    <dd className="text-sm text-ink">{column.cell(row)}</dd>
                  </div>
                ))}
              </dl>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
