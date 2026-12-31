"use client";
import { money } from "@/lib/format";
import type { Resource, Settings } from "@/lib/model";
import { currencies, goals, paidFor } from "@/lib/settings";
import { CostExplainer } from "./cost-explainer";
import { Field, NumberInput } from "./patterns";

const currencyNames = new Intl.DisplayNames("en", { type: "currency" });

export function CostSettings({
  settings,
  resources,
  readOnly,
  change,
}: {
  settings: Settings;
  resources: Resource[];
  readOnly: boolean;
  change: (settings: Settings) => void;
}) {
  const set = (values: Partial<Settings>) => change({ ...settings, ...values });
  const hours = settings.minutes / 60;
  const wages =
    resources
      .filter((item) => item.kind === "People" && paidFor(item) === "shift")
      .reduce((sum, item) => sum + item.capacity * item.hourlyCost, 0) *
    hours *
    (1 + settings.payrollExtra / 100);
  const machines =
    resources
      .filter((item) => item.kind === "Equipment" && paidFor(item) === "shift")
      .reduce((sum, item) => sum + item.capacity * item.hourlyCost, 0) * hours;
  const sure = wages + machines + settings.fixedCost;
  const cash = (value: number) => money(value, settings.currency);
  return (
    <>
      <p className="cost-summary">
        A shift costs at least <strong>{cash(sure)}</strong> before any work is
        done: {cash(wages)} for staff
        {machines > 0 && <>, {cash(machines)} for equipment</>} and{" "}
        {cash(settings.fixedCost)} in other costs. Stock and anything paid only
        while in use comes on top.
      </p>
      <CostExplainer />
      <fieldset disabled={readOnly} className="settings-group">
        <legend>Costs</legend>
        <Field label="Currency" hint="Changes the label only. Amounts are not converted.">
          <select
            value={settings.currency}
            onChange={(event) => set({ currency: event.target.value })}
          >
            {currencies.map((code) => (
              <option key={code} value={code}>
                {code}, {currencyNames.of(code)}
              </option>
            ))}
          </select>
        </Field>
        <Field
          label="Employer costs on top of wages, in %"
          hint="Tax, insurance, pension and paid leave. Leave at 0 if your hourly rates include them."
        >
          <NumberInput
            max={500}
            step="any"
            value={settings.payrollExtra}
            onValue={(payrollExtra) => set({ payrollExtra })}
          />
        </Field>
        <Field
          label="Other costs per shift"
          hint="Rent, software, energy and anything else you pay either way."
        >
          <NumberInput
            max={1_000_000_000}
            step="any"
            value={settings.fixedCost}
            onValue={(fixedCost) => set({ fixedCost })}
          />
        </Field>
      </fieldset>
      <fieldset disabled={readOnly} className="settings-group">
        <legend>A normal day</legend>
        <Field label="Length of a shift, in hours">
          <NumberInput
            min={0.05}
            max={168}
            step="any"
            value={Number(hours.toFixed(2))}
            onValue={(value) => set({ minutes: Math.round(value * 60) })}
          />
        </Field>
        <Field
          label="Minutes between arrivals, on average"
          hint={
            "About " +
            Math.round(settings.minutes / settings.interval) +
            " " +
            settings.itemName +
            " a shift."
          }
        >
          <NumberInput
            min={0.25}
            max={10080}
            step="any"
            value={settings.interval}
            onValue={(interval) => set({ interval })}
          />
        </Field>
        <Field label="Working days a month">
          <NumberInput
            min={1}
            max={31}
            step={1}
            value={settings.workdays}
            onValue={(workdays) => set({ workdays })}
          />
        </Field>
      </fieldset>
      <fieldset disabled={readOnly} className="settings-group">
        <legend>What the work is worth</legend>
        <Field label="What you handle" hint="In the plural: orders, patients, tickets.">
          <input
            value={settings.itemName}
            maxLength={40}
            autoComplete="off"
            onChange={(event) => set({ itemName: event.target.value })}
          />
        </Field>
        <Field
          label="Earned for each one finished (optional)"
          hint="Your margin before the costs above. Reports then show what is left after costs."
        >
          <NumberInput
            max={1_000_000_000}
            step="any"
            value={settings.valuePerItem}
            onValue={(valuePerItem) => set({ valuePerItem })}
            onClear={() => set({ valuePerItem: undefined })}
          />
        </Field>
        <Field
          label="Lost for each one left waiting (optional)"
          hint="Refunds, overtime or lost customers."
        >
          <NumberInput
            max={1_000_000_000}
            step="any"
            value={settings.lossPerWaiting}
            onValue={(lossPerWaiting) => set({ lossPerWaiting })}
            onClear={() => set({ lossPerWaiting: undefined })}
          />
        </Field>
      </fieldset>
      <fieldset disabled={readOnly} className="settings-group">
        <legend>How reports should advise you</legend>
        <Field
          label="What matters most"
          hint={
            settings.goal === "profit" && settings.valuePerItem === undefined
              ? "Fill in what each finished one earns to use this goal."
              : undefined
          }
        >
          <select
            value={settings.goal}
            onChange={(event) =>
              set({ goal: event.target.value as Settings["goal"] })
            }
          >
            {Object.entries(goals).map(([goal, label]) => (
              <option key={goal} value={goal}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        <Field
          label="Longest acceptable wait, in minutes (optional)"
          hint="Plans over this limit are not recommended if another one meets it."
        >
          <NumberInput
            max={10080}
            step="any"
            value={settings.waitLimit}
            onValue={(waitLimit) => set({ waitLimit })}
            onClear={() => set({ waitLimit: undefined })}
          />
        </Field>
      </fieldset>
    </>
  );
}
