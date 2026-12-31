"use client";
import { useState } from "react";
import { Brand, Field } from "@/components/patterns";
import { Button } from "@/components/ui/button";
import { industries, projectTemplate, uid, type Industry } from "@/lib/model";
import { useRepository } from "@/lib/repository";

export default function Onboarding() {
  const repository = useRepository();
  const [step, setStep] = useState(1);
  const [profile, setProfile] = useState({
    name: "",
    email: "",
    organization: "",
  });
  return (
    <main
      id="main-content"
      className="content"
      style={{ maxWidth: 520, paddingTop: 70 }}
    >
      <Brand />
      {step === 1 ? (
        <form
          className="panel project-card section-gap"
          onSubmit={(event) => {
            event.preventDefault();
            const values = new FormData(event.currentTarget);
            setProfile({
              name: String(values.get("name")).trim(),
              email: String(values.get("email")).trim(),
              organization: String(values.get("organization")).trim(),
            });
            setStep(2);
          }}
        >
          <p className="muted">Profile · Step 1 of 2</p>
          <h1>Your operations workspace starts here.</h1>
          <Field label="Your name">
            <input autoComplete="name" name="name" required minLength={2} />
          </Field>
          <Field label="Work email">
            <input autoComplete="email" type="email" name="email" required />
          </Field>
          <Field label="Organization">
            <input
              autoComplete="organization"
              name="organization"
              required
              minLength={2}
            />
          </Field>
          <Button>Continue</Button>
          <p>This demonstration stores your profile in this browser.</p>
        </form>
      ) : (
        <form
          className="panel project-card section-gap"
          onSubmit={(event) => {
            event.preventDefault();
            const values = new FormData(event.currentTarget);
            const industry = values.get("industry") as Industry;
            repository.saveAccount(profile);
            repository.save("members", {
              id: "owner",
              ...profile,
              role: "Owner",
              status: "Active",
            });
            repository.save("projects", {
              id: uid(),
              name: String(values.get("project")).trim(),
              industry,
              description: "Your first process model",
              status: "Draft",
              color: "lavender",
              updated: new Date().toISOString(),
              ...projectTemplate(industry),
            });
            location.assign("/projects");
          }}
        >
          <p className="muted">Process template · Step 2 of 2</p>
          <h1>Start with your operation.</h1>
          <Field label="Project name">
            <input
              name="project"
              defaultValue="My first process"
              required
              minLength={2}
            />
          </Field>
          <Field label="Industry template">
            <select name="industry">
              {industries.map((industry) => (
                <option key={industry}>{industry}</option>
              ))}
            </select>
          </Field>
          <p>Each template uses the same configurable simulation engine.</p>
          <div className="form-actions">
            <Button variant="outline" type="button" onClick={() => setStep(1)}>
              Back
            </Button>
            <Button>Create workspace</Button>
          </div>
        </form>
      )}
    </main>
  );
}
