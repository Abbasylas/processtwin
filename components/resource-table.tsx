"use client";
import { useState } from "react";
import { uid, type Resource } from "@/lib/model";
import { ConfirmDialog, Empty, NumberInput } from "./patterns";
import { Button } from "./ui/button";

export function ResourceTable({
  resources,
  readOnly,
  change,
}: {
  resources: Resource[];
  readOnly: boolean;
  change: (resources: Resource[]) => void;
}) {
  const update = (id: string, values: Partial<Resource>) =>
    change(
      resources.map((item) => (item.id === id ? { ...item, ...values } : item)),
    );
  const [removing, setRemoving] = useState<Resource>();
  return (
    <fieldset disabled={readOnly}>
      <legend className="sr-only">Resources</legend>
      {resources.length ? (
        <div className="table-scroll resource-table">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Type</th>
                <th>How many</th>
                <th>Cost</th>
                <th>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {resources.map((item) => {
                const stock = item.kind === "Inventory";
                return (
                  <tr key={item.id}>
                    <td>
                      <input
                        className="input"
                        aria-label="Resource name"
                        maxLength={120}
                        value={item.name}
                        onChange={(event) =>
                          update(item.id, { name: event.target.value })
                        }
                      />
                    </td>
                    <td>
                      <select
                        className="input"
                        aria-label={"Type of " + item.name}
                        value={item.kind}
                        onChange={(event) => {
                          const kind = event.target.value as Resource["kind"];
                          update(item.id, {
                            kind,
                            capacity: Math.max(
                              kind === "Inventory" ? 0 : 1,
                              item.capacity,
                            ),
                          });
                        }}
                      >
                        <option>People</option>
                        <option>Equipment</option>
                        <option value="Inventory">Stock</option>
                      </select>
                    </td>
                    <td>
                      <NumberInput
                        className="input number"
                        min={stock ? 0 : 1}
                        max={1_000_000}
                        step={1}
                        aria-label={"How many " + item.name}
                        value={item.capacity}
                        onValue={(capacity) => update(item.id, { capacity })}
                      />
                    </td>
                    <td>
                      <span className="cost">
                        $
                        <NumberInput
                          className="input number"
                          step="any"
                          aria-label={
                            (stock ? "Cost per unit of " : "Hourly cost of ") +
                            item.name
                          }
                          value={stock ? (item.unitCost ?? 0) : item.hourlyCost}
                          onValue={(cost) =>
                            update(
                              item.id,
                              stock ? { unitCost: cost } : { hourlyCost: cost },
                            )
                          }
                        />
                        {stock ? "each" : "an hour"}
                      </span>
                    </td>
                    <td>
                      {!readOnly && (
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={"Remove " + item.name}
                          onClick={() => setRemoving(item)}
                        >
                          Remove
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty
          title="No resources yet"
          text="Add the people, equipment or stock this process depends on."
        />
      )}
      {!readOnly && (
        <Button
          variant="outline"
          className="section-gap"
          onClick={() =>
            change([
              ...resources,
              {
                id: uid(),
                name: "New resource",
                kind: "People",
                capacity: 1,
                hourlyCost: 20,
              },
            ])
          }
        >
          Add a resource
        </Button>
      )}
      {removing && (
        <ConfirmDialog
          title={"Remove “" + removing.name + "”?"}
          description="Steps that use it will no longer be limited by it."
          confirmLabel="Remove resource"
          confirm={() => {
            change(resources.filter((other) => other.id !== removing.id));
            setRemoving(undefined);
          }}
          close={() => setRemoving(undefined)}
        />
      )}
    </fieldset>
  );
}
