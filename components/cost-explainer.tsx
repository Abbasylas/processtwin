/** The rules behind every cost figure; lib/simulation.ts applies them. */
export function CostRules() {
  return (
    <>
      <p>
        <strong>Total cost = staff + equipment + stock + other costs.</strong>
      </p>
      <ul>
        <li>
          <strong>Staff:</strong> number of people × hours in the shift × hourly
          pay. You pay for the whole shift, busy or not, unless you set them to
          “only while in use”. Employer costs are added on top as a percentage.
        </li>
        <li>
          <strong>Equipment:</strong> hours in use × hourly cost. If you set it
          to be paid for the whole shift, it is number × hours in the shift × hourly cost.
        </li>
        <li>
          <strong>Stock:</strong> units used × price of one.
        </li>
        <li>
          <strong>Other costs:</strong> the amount you give for a normal shift. A
          longer or shorter run takes its share.
        </li>
      </ul>
      <p>
        <strong>Example:</strong> 2 people at $30 an hour for 8 hours cost 2 × 8
        × $30 = $480. With 20% employer costs that is $576.
      </p>
      <p>
        <strong>From the total:</strong> cost for each finished = total ÷
        finished. Left after costs = finished × what each earns − total − what
        you lose on those left waiting. A monthly difference = the difference per
        shift × your working days a month.
      </p>
    </>
  );
}

export function CostExplainer() {
  return (
    <details className="cost-explainer">
      <summary>How is cost calculated?</summary>
      <CostRules />
    </details>
  );
}
