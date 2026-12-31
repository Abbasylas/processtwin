# ProcessTwin frontend specification review

The supplied specification ends mid-link in section 6. This review covers every requirement present in the supplied attachment.

| Area | Frontend coverage |
| --- | --- |
| Public website | Marketing page, feature descriptions, onboarding and sign-in entry points |
| Authentication and onboarding | Demo sign-in, sign-up, password-reset interface, two-step profile and industry-template onboarding |
| Organization workspace | Dashboard metrics, activity, date filtering, navigation, workspace search and keyboard shortcut |
| Project management | Create, search, filter, edit metadata, duplicate, activate, and delete with dependent-record cleanup |
| Process editor | React Flow nodes and edges, editable properties, routing weights, resource and inventory assignment, Dagre layout |
| Industry support | Eight configurable templates using one generic process engine |
| Resource management | People, equipment, finite inventory, capacities, hourly and unit costs, deletion with assignment cleanup |
| Simulation configuration | Project, duration, arrival interval, reproducible random seed |
| Simulation engine | Worker-based event processing, resource contention, queues, weighted routing, stock consumption, operating costs and bottleneck observations |
| Playback | Timeline controls, per-node process state, throughput and queue charts, stock remaining |
| Automation | Independent execution engine, visual editing, trigger selection, conditions, branching, scenarios, simulations, capacity tests, reports, local notifications |
| Automation management | Enable, pause, delete, manual execution, simulation-completed dispatch, execution history and validation failures |
| Scenarios | Create, rename, adjust assumptions, delete, compare with the same seed and horizon |
| Analytics | Project filtering, aggregate outcomes, throughput chart, bottleneck and cost-per-completion table |
| Reports | Generate from saved runs and automatically from scenario comparisons, immutable input/result snapshots, baseline differences, CSV export, browser print/PDF |
| Team and account | Local invitations, editable roles, member removal, account edits synchronized to the owner record |
| Subscription | Local plan preview and usage display |
| Documentation | Process, inventory, routing, simulation, scenario, automation, analytics and backend-boundary guidance |
| Responsive themes | Light/dark themes, mobile navigation, scrollable tables and mobile analytics/report layouts |
| Persistence | Typed Zustand repository, IndexedDB histories, migration from existing localStorage, fallback and storage-failure feedback |
| Architecture | App Router pages, strict TypeScript, server page entry points and client-only interactive editors |
| Free components | Free React Flow, generated shadcn components, preserved canvas attribution and shadcn license notice |

Verification includes a successful production build, strict type checking, twenty-one regression tests, and browser checks for inventory configuration, custom seeds, persisted runs, process playback, analytics, report creation, and mobile analytics/report layouts. The review also found and fixed nodes disappearing after a resource/process tab switch.

Existing saved runs remain readable. Detailed process playback is available for new runs that include node and graph snapshots.

Model assumptions are documented in the UI and README. Resources use configurable concurrent capacity, inventory uses finite stock per experiment, processing time varies around its configured mean, and outgoing routing weights define relative probabilities. PDF export uses the browser print dialog.

Production identity, authorization enforcement, cross-user sharing, email delivery, billing, background workers and scheduled execution require the future backend described by the specification. Their frontend interfaces identify the demo behavior. This phase adds no backend services or database migrations.
