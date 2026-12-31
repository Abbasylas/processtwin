"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { roleNames, type Role } from "@/lib/permissions";
import { Dialog, Field, PageTitle } from "./patterns";
import { Button } from "./ui/button";

type Person = {
  id: string;
  userId: string;
  name: string;
  email: string;
  role: Role;
};
type Invitation = { id: string; email: string; role: Role };

export function TeamBoard({
  organizationId,
  people,
  invitations,
  canManage,
}: {
  organizationId: string;
  people: Person[];
  invitations: Invitation[];
  canManage: boolean;
}) {
  const router = useRouter();
  const [inviting, setInviting] = useState(false);
  const [removing, setRemoving] = useState<Person>();
  const [busy, setBusy] = useState(false);
  async function perform(
    work: () => Promise<{ error: { message?: string } | null }>,
    success: string,
    done?: () => void,
  ) {
    setBusy(true);
    try {
      const { error } = await work();
      if (error)
        toast.error(error.message ?? "That did not work. Please try again.");
      else {
        toast.success(success);
        done?.();
        router.refresh();
      }
    } catch {
      toast.error("Could not reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  const invite = (email: string, role: Role) =>
    perform(
      () =>
        authClient.organization.inviteMember({ organizationId, email, role }),
      "Invitation sent to " + email + ".",
      () => setInviting(false),
    );
  return (
    <>
      <PageTitle
        title="Team"
        description="Editors can change and run projects. Viewers can only look."
      >
        {canManage && (
          <Button onClick={() => setInviting(true)}>Invite someone</Button>
        )}
      </PageTitle>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {people.map((person) => (
              <tr key={person.id}>
                <td>
                  <strong>{person.name}</strong>
                </td>
                <td>{person.email}</td>
                <td>
                  {canManage && person.role !== "owner" ? (
                    <select
                      className="input"
                      aria-label={"Role for " + person.name}
                      value={person.role}
                      disabled={busy}
                      onChange={(event) =>
                        void perform(
                          () =>
                            authClient.organization.updateMemberRole({
                              organizationId,
                              memberId: person.id,
                              role: event.target.value as Role,
                            }),
                          "Role updated.",
                        )
                      }
                    >
                      <option value="editor">Editor</option>
                      <option value="viewer">Viewer</option>
                    </select>
                  ) : (
                    roleNames[person.role]
                  )}
                </td>
                <td>
                  {canManage && person.role !== "owner" && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setRemoving(person)}
                    >
                      Remove
                    </Button>
                  )}
                </td>
              </tr>
            ))}
            {invitations.map((item) => (
              <tr key={item.id}>
                <td className="muted">Invited</td>
                <td>{item.email}</td>
                <td>{roleNames[item.role]}</td>
                <td>
                  <div className="inline-actions">
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={busy}
                      onClick={() => void invite(item.email, item.role)}
                    >
                      Send again
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={busy}
                      onClick={() =>
                        void perform(
                          () =>
                            authClient.organization.cancelInvitation({
                              invitationId: item.id,
                            }),
                          "Invitation cancelled.",
                        )
                      }
                    >
                      Cancel
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {inviting && (
        <Dialog title="Invite someone" close={() => setInviting(false)}>
          <form
            className="form"
            onSubmit={(event) => {
              event.preventDefault();
              const values = new FormData(event.currentTarget);
              void invite(
                String(values.get("email")),
                values.get("role") as Role,
              );
            }}
          >
            <Field label="Email">
              <input type="email" name="email" required />
            </Field>
            <Field label="Role">
              <select name="role">
                <option value="editor">Editor</option>
                <option value="viewer">Viewer</option>
              </select>
            </Field>
            <Button disabled={busy}>
              {busy ? "Sending…" : "Send invitation"}
            </Button>
          </form>
        </Dialog>
      )}
      {removing && (
        <Dialog
          title={"Remove " + removing.name + "?"}
          description="They lose access to this workspace right away. Their work stays."
          close={() => setRemoving(undefined)}
        >
          <div className="form-actions">
            <Button variant="outline" onClick={() => setRemoving(undefined)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={busy}
              onClick={() =>
                void perform(
                  () =>
                    authClient.organization.removeMember({
                      organizationId,
                      memberIdOrEmail: removing.id,
                    }),
                  removing.name + " was removed.",
                  () => setRemoving(undefined),
                )
              }
            >
              Remove
            </Button>
          </div>
        </Dialog>
      )}
    </>
  );
}
