import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { localOnly } from "../lib/mode";

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
    isActive
      ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
      : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
  }`;

export function Header() {
  const { user, logout } = useAuth();

  return (
    <header className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-3">
        <Link to="/" className="mr-auto font-bold text-zinc-900 dark:text-zinc-100">
          Application tracker
        </Link>
        <NavLink to="/" end className={linkClass}>
          Applications
        </NavLink>
        <NavLink to="/flow" className={linkClass}>
          Flow
        </NavLink>
        {localOnly ? (
          <span className="rounded-full bg-zinc-100 px-2 py-1 text-xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
            Local mode
          </span>
        ) : (
          <button
            type="button"
            onClick={logout}
            className="rounded-lg px-3 py-1.5 text-sm font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
          >
            Sign out
          </button>
        )}
        {user?.email && (
          <span className="w-full truncate text-xs text-zinc-400 sm:w-auto sm:max-w-52">
            {user.email}
          </span>
        )}
      </div>
    </header>
  );
}
