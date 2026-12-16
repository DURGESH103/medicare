/** A bordered card, used for orders, prescriptions and forms. */
export const card = "rounded-card bg-white p-4 ring-1 ring-line sm:p-5";
export const empty = "mt-3 flex items-center gap-3 rounded-card bg-surface p-5 text-ink-600 ring-1 ring-line";
const pill = "shrink-0 rounded-full px-3 py-1 text-sm font-semibold whitespace-nowrap";
export const pills = {
  active: `${pill} bg-brand-100 text-brand-700`,
  done: `${pill} bg-brand-600 text-white`,
  stopped: `${pill} bg-danger/8 text-danger`,
};
