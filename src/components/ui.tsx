import Link from "next/link";
import { Fragment } from "react";
import type { ComponentProps, ReactNode } from "react";

// Small, dependency-free UI kit (adapted from the patient app's). No transitions/animations.

export const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700";

const buttonVariants = {
  primary: "bg-brand-700 text-white hover:bg-brand-800",
  secondary: "border border-slate-300 bg-white text-ink hover:bg-slate-50",
  danger: "bg-red-700 text-white hover:bg-red-800",
  "danger-outline": "border border-red-200 bg-white text-red-700 hover:bg-red-50",
  ghost: "text-brand-700 hover:bg-brand-50",
};

const buttonSizes = {
  sm: "px-3 py-1.5 text-sm",
  md: "px-4 py-2 text-sm",
  lg: "px-5 py-2.5 text-base",
};

export type ButtonVariant = keyof typeof buttonVariants;
type Size = keyof typeof buttonSizes;

function buttonClass(variant: ButtonVariant, size: Size, extra = "") {
  return `inline-flex items-center justify-center gap-2 rounded-lg font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${focusRing} ${buttonVariants[variant]} ${buttonSizes[size]} ${extra}`;
}

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  type = "button",
  ...props
}: ComponentProps<"button"> & { variant?: ButtonVariant; size?: Size }) {
  return <button type={type} className={buttonClass(variant, size, className)} {...props} />;
}

export function ButtonLink({
  variant = "primary",
  size = "md",
  className = "",
  ...props
}: ComponentProps<typeof Link> & { variant?: ButtonVariant; size?: Size }) {
  return <Link className={buttonClass(variant, size, className)} {...props} />;
}

export const linkClass = `font-medium text-brand-700 hover:underline ${focusRing}`;

const fieldBase = `block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-ink placeholder:text-slate-400 ${focusRing} disabled:bg-slate-50`;

export function Input(props: ComponentProps<"input">) {
  return <input {...props} className={`${fieldBase} ${props.className ?? ""}`} />;
}

export function Select(props: ComponentProps<"select">) {
  return <select {...props} className={`${fieldBase} ${props.className ?? ""}`} />;
}

export function Textarea(props: ComponentProps<"textarea">) {
  return <textarea {...props} className={`${fieldBase} ${props.className ?? ""}`} />;
}

export function Field({
  label,
  htmlFor,
  hint,
  required,
  className = "",
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: ReactNode;
  required?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`space-y-1 ${className}`}>
      <label htmlFor={htmlFor} className="block text-sm font-medium text-ink">
        {label}
        {required && <span className="text-red-600"> *</span>}
      </label>
      {children}
      {hint && <div className="text-xs text-slate-500">{hint}</div>}
    </div>
  );
}

export function Card({ className = "", children }: { className?: string; children: ReactNode }) {
  return <section className={`rounded-xl border border-slate-200 bg-white p-4 sm:p-5 ${className}`}>{children}</section>;
}

export function CardTitle({ children, actions }: { children: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-base font-semibold text-ink">{children}</h2>
      {actions}
    </div>
  );
}

const alertTones = {
  success: "border-emerald-200 bg-emerald-50 text-emerald-800",
  error: "border-red-200 bg-red-50 text-red-800",
  info: "border-brand-200 bg-brand-50 text-brand-900",
  warning: "border-amber-200 bg-amber-50 text-amber-900",
};

export function Alert({ tone = "info", className = "", children }: { tone?: keyof typeof alertTones; className?: string; children: ReactNode }) {
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`rounded-lg border px-4 py-3 text-sm ${alertTones[tone]} ${className}`}>
      {children}
    </div>
  );
}

const badgeTones = {
  neutral: "bg-slate-100 text-slate-700 ring-slate-200",
  brand: "bg-brand-50 text-brand-800 ring-brand-200",
  success: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  warning: "bg-amber-50 text-amber-800 ring-amber-200",
  danger: "bg-red-50 text-red-700 ring-red-200",
};

export type BadgeTone = keyof typeof badgeTones;

export function Badge({ tone = "neutral", children }: { tone?: BadgeTone; children: ReactNode }) {
  return (
    <span className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${badgeTones[tone]}`}>
      {children}
    </span>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
  back,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <div className="mb-5">
      {back && (
        <Link href={back.href} className={`mb-2 inline-block text-sm ${linkClass}`}>
          ← {back.label}
        </Link>
      )}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="break-words text-xl font-bold text-ink sm:text-2xl">{title}</h1>
          {subtitle && <div className="mt-1 text-sm text-slate-600">{subtitle}</div>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-6 py-10 text-center">
      <p className="font-semibold text-ink">{title}</p>
      {children && <div className="mt-2 text-sm text-slate-600">{children}</div>}
    </div>
  );
}

export function Loading({ label = "Loading…" }: { label?: string }) {
  return (
    <p role="status" className="py-10 text-center text-sm text-slate-500">
      {label}
    </p>
  );
}

export function PageLoading({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex min-h-[50vh] items-center justify-center px-4">
      <Loading label={label} />
    </div>
  );
}

/** A failed load, with a way to try again. */
export function ErrorState({ message, onRetry, className = "mb-4" }: { message: string; onRetry?: () => void; className?: string }) {
  return (
    <Alert tone="error" className={className}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span>{message}</span>
        {onRetry && (
          <Button size="sm" variant="secondary" onClick={onRetry}>
            Try again
          </Button>
        )}
      </div>
    </Alert>
  );
}

/** Label/value pairs. A `wide` item puts its value under the label, across the full width. */
export function DetailList({ items }: { items: { label: string; value: ReactNode; wide?: boolean }[] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-[minmax(8rem,auto)_1fr]">
      {items.map((item) => (
        <Fragment key={item.label}>
          <dt className={`text-slate-500 ${item.wide ? "sm:col-span-2" : ""}`}>{item.label}</dt>
          <dd className={`min-w-0 break-words text-ink max-sm:mb-1 ${item.wide ? "-mt-1.5 sm:col-span-2" : ""}`}>
            {item.value ?? <Muted>—</Muted>}
          </dd>
        </Fragment>
      ))}
    </dl>
  );
}

export function Muted({ children }: { children: ReactNode }) {
  return <span className="text-slate-400">{children}</span>;
}

// ---------------------------------------------------------------------------
// Tables. A real <table> from md up; below that each row becomes a card with the column names
// as labels, so nothing scrolls sideways on a phone.
// ---------------------------------------------------------------------------

export interface Column<T> {
  header: string;
  cell: (row: T) => ReactNode;
  className?: string;
  /** Show the column name next to the value on phones (default true; off for action buttons). */
  mobileLabel?: boolean;
}

const cellMobile = "max-md:flex max-md:gap-3 max-md:px-0 max-md:py-1";
const cellMobileLabel =
  "max-md:before:w-28 max-md:before:shrink-0 max-md:before:text-xs max-md:before:font-medium max-md:before:text-slate-500 max-md:before:content-[attr(data-label)]";

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  caption,
  expanded,
  busy = false,
}: {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string | number;
  caption: string;
  /** Extra content shown under a row (e.g. its details), or null. */
  expanded?: (row: T) => ReactNode | null;
  /** Rows are from the previous filter while the new ones load. */
  busy?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border border-slate-200 bg-white md:overflow-x-auto ${busy ? "opacity-60" : ""}`}
      aria-busy={busy || undefined}
    >
      <table className="w-full text-left text-sm max-md:block">
        <caption className="sr-only">{caption}</caption>
        <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500 max-md:hidden">
          <tr>
            {columns.map((c, i) => (
              <th key={i} scope="col" className={`whitespace-nowrap px-3 py-2.5 font-semibold ${c.className ?? ""}`}>
                {c.header || <span className="sr-only">Actions</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 max-md:block">
          {rows.map((row) => {
            const extra = expanded?.(row);
            return (
              <Fragment key={rowKey(row)}>
                <tr className="align-top hover:bg-slate-50/60 max-md:block max-md:px-4 max-md:py-3">
                  {columns.map((c, i) => (
                    <td
                      key={i}
                      data-label={c.header}
                      className={`px-3 py-2.5 ${cellMobile} ${c.header && c.mobileLabel !== false ? cellMobileLabel : ""} ${c.className ?? ""}`}
                    >
                      <div className="min-w-0 break-words max-md:flex-1">{c.cell(row)}</div>
                    </td>
                  ))}
                </tr>
                {extra && (
                  <tr className="max-md:block">
                    <td colSpan={columns.length} className="bg-slate-50 px-3 py-3 max-md:block max-md:px-4">
                      {extra}
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function Pagination({
  page,
  pageSize,
  total,
  onPage,
  noun = "results",
}: {
  page: number;
  pageSize: number;
  total: number;
  onPage: (page: number) => void;
  noun?: string;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  return (
    <nav aria-label="Pagination" className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600">
      <p>
        {total === 0 ? `No ${noun}` : `Showing ${from}–${to} of ${total} ${noun}`}
      </p>
      {pages > 1 && (
        <div className="flex items-center gap-2">
          <Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => onPage(page - 1)}>
            ← Previous
          </Button>
          <span className="whitespace-nowrap">
            Page {page} of {pages}
          </span>
          <Button size="sm" variant="secondary" disabled={page >= pages} onClick={() => onPage(page + 1)}>
            Next →
          </Button>
        </div>
      )}
    </nav>
  );
}

/** A row of mutually exclusive filter buttons (status tabs). */
export function FilterTabs<V extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: V; label: string; count?: number | null }[];
  value: V;
  onChange: (value: V) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(o.value)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium ${focusRing} ${
              active ? "border-brand-700 bg-brand-700 text-white" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {o.label}
            {o.count !== undefined && o.count !== null && (
              <span className={`rounded-full px-1.5 text-xs ${active ? "bg-white/20" : "bg-slate-100 text-slate-600"}`}>{o.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** One figure on the dashboard; a link when it has somewhere to go. */
export function Stat({ label, value, hint, href, tone = "plain" }: { label: string; value: ReactNode; hint?: ReactNode; href?: string; tone?: "plain" | "highlight" }) {
  const box =
    tone === "highlight"
      ? "border-amber-300 bg-amber-50"
      : "border-slate-200 bg-white";
  const body = (
    <>
      <p className="text-sm text-slate-600">{label}</p>
      <p className="mt-1 text-2xl font-bold text-ink">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </>
  );
  return href ? (
    <Link href={href} className={`block rounded-xl border p-4 hover:border-brand-600 ${focusRing} ${box}`}>
      {body}
    </Link>
  ) : (
    <div className={`rounded-xl border p-4 ${box}`}>{body}</div>
  );
}
