import { NavLink } from "react-router-dom";
import { NAV_SECTIONS } from "./navigation.js";

export function BrandMark({ compact = false }) {
  return (
    <div className={`flex items-center gap-3 ${compact ? "" : "px-2"}`}>
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-azul text-sm font-semibold tracking-wide text-white">
        AC
      </span>
      <span>
        <span className="block font-brand text-lg leading-none text-white">AZUL CEREZO</span>
        <span className="mt-1 block text-xs text-stone-300">Precision House Studio</span>
        {compact ? null : (
          <span className="mt-1 block text-[11px] tracking-wide text-stone-400 uppercase">
            Professional Cleaning Services
          </span>
        )}
      </span>
    </div>
  );
}

export function SideNav({ onNavigate }) {
  return (
    <nav aria-label="Secciones" className="grid gap-6">
      {NAV_SECTIONS.map((section) => (
        <div key={section.id}>
          <p className="px-3 text-[11px] font-semibold tracking-[0.16em] text-stone-400 uppercase">
            {section.label}
          </p>
          <ul className="mt-2 grid gap-1">
            {section.items.map((item) => (
              <li key={item.id}>
                {item.to ? (
                  <NavLink
                    to={item.to}
                    end={item.to === "/dashboard"}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      `block rounded-lg px-3 py-2 text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                        isActive
                          ? "bg-white/10 text-white shadow-[inset_3px_0_0_#8f3d4b]"
                          : "text-stone-300 hover:bg-white/5 hover:text-white"
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                ) : (
                  <button
                    type="button"
                    aria-disabled="true"
                    onClick={(event) => event.preventDefault()}
                    className="block w-full cursor-not-allowed rounded-lg px-3 py-2 text-left text-sm font-medium text-stone-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    aria-label={`${item.label}, próximamente`}
                  >
                    {item.label}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}
