"use client";

import { useParams, useRouter } from "next/navigation";
import { useId, useState } from "react";
import { useAdminData } from "@/hooks/useAdminData";
import { adminHttp } from "@/lib/api/admin";
import { formatDateTime } from "@/lib/format";
import { adminSession, useStaff } from "@/store/admin";
import { toast } from "@/store/toast";
import type { Access, Role, StaffAccount } from "@/types/admin";
import { CheckField, controlClass, Form, TextField } from "../form";
import { ResourceList } from "../ResourceList";
import { ButtonLink, Card, PageHeading, Pill, TextLink, Waiting } from "../ui";

export function StaffListScreen() {
  return (
    <ResourceList<StaffAccount>
      title="Staff"
      noun="staff member"
      path="/admin/staff/"
      searchHint="Name or email"
      actions={<ButtonLink href="/admin/staff/new">Add a staff member</ButtonLink>}
      columns={[
        {
          header: "Name",
          cell: (row) => (
            <>
              <TextLink href={`/admin/staff/${row.id}`}>{row.fullName}</TextLink>
              <span className="block text-sm break-all text-a-muted">{row.email}</span>
            </>
          ),
        },
        {
          header: "Access",
          cell: (row) => {
            const modules = Object.keys(row.access).length;
            return row.isSuperuser ? <Pill label={["Superuser", "info"]} /> : modules ? `${modules} ${modules === 1 ? "area" : "areas"}` : "None";
          },
        },
        { header: "Last sign-in", cell: (row) => (row.lastLogin ? formatDateTime(row.lastLogin) : "Never") },
        { header: "Account", cell: (row) => <Pill label={row.isActive ? ["Active", "good"] : ["Blocked", "bad"]} /> },
      ]}
    />
  );
}

const levels = { none: "None", view: "View", manage: "Manage" };
const rank = (level?: string) => (level === "manage" ? 2 : level === "view" ? 1 : 0);

function AccessTable({ modules, fromRoles, extra, onChange }: { modules: { key: string; label: string }[]; fromRoles: Access; extra: Access; onChange: (access: Access) => void }) {
  const id = useId();
  return (
    <ul className="divide-y divide-a-line">
      {modules.map(({ key, label }) => {
        const role = fromRoles[key];
        return (
          <li key={key} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2.5">
            <div>
              <label htmlFor={`${id}-${key}`} className="font-medium">
                {label}
              </label>
              {role && <p className="text-sm text-a-muted">{levels[role]} from roles</p>}
            </div>
            <select
              id={`${id}-${key}`}
              value={extra[key] ?? "none"}
              onChange={(event) => {
                const next = { ...extra };
                if (event.target.value === "none") delete next[key];
                else next[key] = event.target.value as Access[string];
                onChange(next);
              }}
              className={`${controlClass} h-10 !w-40`}
            >
              <option value="none">{role ? "Nothing extra" : "No access"}</option>
              {(["view", "manage"] as const).map((level) => (
                <option key={level} value={level} disabled={rank(role) >= rank(level) && extra[key] !== level}>
                  {levels[level]}
                </option>
              ))}
            </select>
          </li>
        );
      })}
    </ul>
  );
}

function StaffForm({ account, onSave }: { account?: StaffAccount; onSave: (body: object) => Promise<void> }) {
  const me = useStaff();
  const roles = useAdminData<Role[]>("/admin/roles/");
  const modules = useAdminData<{ key: string; label: string }[]>("/admin/modules/");
  const [superuser, setSuperuser] = useState(account?.isSuperuser ?? false);
  const [chosen, setChosen] = useState(account?.roles ?? []);
  const [extra, setExtra] = useState<Access>(account?.extraAccess ?? {});
  const self = account?.id === me?.id;

  if (!roles.data || !modules.data) {
    return (
      <Waiting
        error={roles.error ?? modules.error}
        onRetry={() => {
          roles.reload();
          modules.reload();
        }}
        className="h-96"
      />
    );
  }

  const fromRoles: Access = {};
  for (const role of roles.data.filter(({ id }) => chosen.includes(id))) {
    for (const [key, level] of Object.entries(role.access)) if (rank(level) > rank(fromRoles[key])) fromRoles[key] = level;
  }

  return (
    <Form
      submitLabel={account ? "Save changes" : "Add staff member"}
      onSubmit={(data) => {
        const { password, ...fields } = Object.fromEntries(data);
        return onSave({
          ...fields,
          ...(password && { password }),
          // Only sent when it can be changed, so the API never has to refuse it.
          ...(self ? {} : { is_superuser: superuser }),
          roles: chosen,
          extra_access: extra,
        });
      }}
    >
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-2">
        <Card title="Account">
          <div className="space-y-5">
            <TextField name="full_name" label="Full name" defaultValue={account?.fullName} maxLength={150} autoComplete="off" required />
            <TextField name="email" label="Email address" type="email" defaultValue={account?.email} autoComplete="off" required />
            <TextField name="phone" label="Phone" type="tel" defaultValue={account?.phone} autoComplete="off" />
            {self ? (
              <p className="text-a-muted">
                This is your own account. <TextLink href="/admin/password">Change your password</TextLink>
              </p>
            ) : (
              <>
                <TextField
                  name="password"
                  label={account ? "New password" : "Password"}
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  hint={account ? "Leave empty to keep the current one." : "Give it to them privately. They can change it after signing in."}
                  required={!account}
                />
                <CheckField name="is_active" label="Can sign in" hint="Untick to block the account at once." defaultChecked={account?.isActive ?? true} />
              </>
            )}
          </div>
        </Card>
        <Card title="Access">
          <label className="flex min-h-9 w-fit items-center gap-3 font-semibold">
            <input type="checkbox" checked={superuser} disabled={self} onChange={(event) => setSuperuser(event.target.checked)} className="size-5 accent-brand-600" />
            Superuser
          </label>
          <p className="pl-8 text-sm text-a-muted">Can open and change everything, including staff accounts.</p>
          {!superuser && (
            <>
              <fieldset className="mt-5">
                <legend className="text-base font-bold">Roles</legend>
                {roles.data.length === 0 && <p className="text-a-muted">No roles yet.</p>}
                {roles.data.map(({ id, name }) => (
                  <label key={id} className="flex min-h-10 w-fit items-center gap-3">
                    <input
                      type="checkbox"
                      checked={chosen.includes(id)}
                      onChange={(event) => setChosen(event.target.checked ? [...chosen, id] : chosen.filter((item) => item !== id))}
                      className="size-5 accent-brand-600"
                    />
                    {name}
                  </label>
                ))}
              </fieldset>
              <h3 className="mt-5 text-base">Extra access for this person</h3>
              <AccessTable modules={modules.data} fromRoles={fromRoles} extra={extra} onChange={setExtra} />
            </>
          )}
        </Card>
      </div>
    </Form>
  );
}

const back = { href: "/admin/staff", label: "Staff" };

export function NewStaffScreen() {
  const router = useRouter();
  return (
    <>
      <PageHeading title="Add a staff member" back={back} />
      <StaffForm
        onSave={async (body) => {
          await adminHttp.post("/admin/staff/", body);
          toast.show("Staff member added");
          router.replace("/admin/staff");
        }}
      />
    </>
  );
}

export function StaffScreen() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const me = useStaff();
  const { data: account, error, reload } = useAdminData<StaffAccount>(`/admin/staff/${id}/`);
  if (!account) {
    return (
      <>
        <PageHeading title="Staff member" back={back} />
        <Waiting error={error} onRetry={reload} className="h-96" />
      </>
    );
  }
  return (
    <>
      <PageHeading title={account.fullName} back={back} note={!account.isActive && <Pill label={["Blocked", "bad"]} />} />
      <StaffForm
        account={account}
        onSave={async (body) => {
          await adminHttp.patch(`/admin/staff/${id}/`, body);
          if (account.id === me?.id) await adminSession.restore(); // the name in the sidebar
          toast.show("Staff member saved");
          router.replace("/admin/staff");
        }}
      />
    </>
  );
}
