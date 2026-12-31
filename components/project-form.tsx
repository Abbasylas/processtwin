"use client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { industries, projectTemplate, uid, type Project } from "@/lib/model";
import { Button } from "./ui/button";
import { Field } from "./patterns";

const schema = z.object({
  name: z.string().trim().min(2, "Use at least two characters.").max(80),
  industry: z.enum(industries),
  description: z.string().trim().max(500),
});
type Values = z.infer<typeof schema>;

export function ProjectForm({
  submit,
}: {
  submit: (project: Project) => void;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", industry: "Warehousing", description: "" },
  });
  return (
    <form
      className="form"
      onSubmit={handleSubmit((values) =>
        submit({
          ...values,
          id: uid(),
          color: "lavender",
          status: "Draft",
          updated: new Date().toISOString(),
          ...projectTemplate(values.industry),
        }),
      )}
    >
      <Field label="Project name">
        <input autoFocus {...register("name")} aria-invalid={!!errors.name} />
        {errors.name && (
          <span className="form-error">{errors.name.message}</span>
        )}
      </Field>
      <Field label="Industry template">
        <select {...register("industry")}>
          {industries.map((industry) => (
            <option key={industry}>{industry}</option>
          ))}
        </select>
      </Field>
      <Field label="Description">
        <textarea {...register("description")} />
        {errors.description && (
          <span className="form-error">{errors.description.message}</span>
        )}
      </Field>
      <Button type="submit">Create project</Button>
    </form>
  );
}
