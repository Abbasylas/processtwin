"use client";
import { useState } from "react";
import { z } from "zod";
import { uid, type Member } from "@/lib/model";
import { useRepository } from "@/lib/repository";
import { Button } from "./ui/button";
import { Dialog, Field, PageTitle } from "./patterns";

const invitation = z.object({
  name: z.string().trim().min(2),
  email: z.email(),
  role: z.enum(["Editor", "Viewer"]),
});

export function Team({ notify }: { notify: (text: string) => void }) {
  const repository = useRepository();
  const [invite, setInvite] = useState(false);
  const [error, setError] = useState("");
  return (
    <>
      <PageTitle
        title="Team"
        description="Manage collaborators and their workspace roles."
      >
        <Button onClick={() => setInvite(true)}>Invite member</Button>
      </PageTitle>
      <section className="panel">
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Member</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {repository.members.map((member) => (
                <tr key={member.id}>
                  <td>
                    <strong>{member.name}</strong>
                  </td>
                  <td>{member.email}</td>
                  <td>
                    {member.role === "Owner" ? (
                      "Owner"
                    ) : (
                      <select
                        className="input"
                        aria-label={"Role for " + member.name}
                        value={member.role}
                        onChange={(event) =>
                          repository.save("members", {
                            ...member,
                            role: event.target.value as Member["role"],
                          })
                        }
                      >
                        <option>Editor</option>
                        <option>Viewer</option>
                      </select>
                    )}
                  </td>
                  <td>{member.status}</td>
                  <td>
                    {member.role !== "Owner" && (
                      <Button
                        variant="ghost"
                        onClick={() => repository.remove("members", member.id)}
                      >
                        Remove
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <p className="muted section-gap">
        Invitations and roles are saved in this browser. Shared access and
        invitation emails become available when the backend is connected.
      </p>
      {invite && (
        <Dialog title="Invite a collaborator" close={() => setInvite(false)}>
          <form
            className="form"
            onSubmit={(event) => {
              event.preventDefault();
              const values = new FormData(event.currentTarget);
              const parsed = invitation.safeParse(Object.fromEntries(values));
              if (!parsed.success) {
                setError("Enter a name and valid email address.");
                return;
              }
              if (
                repository.members.some(
                  (member) =>
                    member.email.toLowerCase() ===
                    parsed.data.email.toLowerCase(),
                )
              ) {
                setError("This email is already in your team.");
                return;
              }
              repository.save("members", {
                ...parsed.data,
                id: uid(),
                status: "Invited locally",
              });
              setInvite(false);
              setError("");
              notify("Invitation saved in the demo workspace.");
            }}
          >
            <Field label="Full name">
              <input name="name" required minLength={2} />
            </Field>
            <Field label="Email">
              <input type="email" name="email" required />
            </Field>
            <Field label="Role">
              <select name="role">
                <option>Editor</option>
                <option>Viewer</option>
              </select>
            </Field>
            {error && (
              <p role="alert" className="form-error">
                {error}
              </p>
            )}
            <Button>Save invitation</Button>
          </form>
        </Dialog>
      )}
    </>
  );
}
