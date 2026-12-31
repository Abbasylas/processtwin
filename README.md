# ProcessTwin

Run commands from this inner Saas directory.

- npm install
- npm run dev
- npm run typecheck
- npm test
- npm run build
- npm start

The application opens at http://localhost:3000. Public pages are /welcome, /sign-in, /sign-up, /forgot-password, and /onboarding. The root URL opens the operations workspace.

The frontend includes project creation, filtering, duplication, deletion, editable process and automation graphs, resource capacity and costs, seeded event simulations in a Web Worker, playback, operational charts, searchable and sortable run history, scenario comparisons, CSV reports, team records, account settings, subscription previews, documentation, and light/dark themes.

Each industry template uses the same simulation engine. Assign resources to activities in the process inspector, then configure resource capacity and hourly cost in the Resources tab. Route weights control the relative probabilities of outgoing connections. Inventory resources support finite initial stock and per-unit costs, with consumption assigned to activities. Simulation cost accrues from busy resource time and inventory consumption. New runs retain graph and per-node snapshots for process playback.

Enabled simulation-completed automations run when a simulation finishes through the workspace run dialog. Workflows can run simulations, evaluate wait thresholds, create scenarios, compare resource capacity, generate reports, and create local notifications. Scheduled execution requires a backend.

Demonstration state persists in IndexedDB through a typed Zustand repository, with localStorage migration and fallback. Production authentication, shared organization access, email delivery, background scheduling, and billing require backend integration. The mock identity and local team roles provide demonstration interfaces only. Subscription selection previews a local plan.

The supplied specification ends mid-link in section 6. The implementation follows the requirements available in that attachment.

Verification includes a successful production build, TypeScript strict checking, twenty-one simulation, automation, graph-connection, demo, and comparison-report tests, and Playwright browser checks covering project creation and persistence, worker simulation, playback, scenario comparisons, team invitations, theme switching, and mobile navigation.

Open-source references include React Flow (https://github.com/xyflow/xyflow), shadcn/ui (https://github.com/shadcn-ui/ui), and Dagre (https://github.com/dagrejs/dagre). Their license notices remain in installed dependencies. React Flow canvas attribution is preserved.

The new decision demos cover a support staffing surge, a parcel-packing stockout, and a clinic administration bottleneck. Their seven prepared scenarios and reports use genuine engine results with seed 42 and a 480-minute horizon. Scenario cards select the specific resource being changed. Persistence version 2 removes the original seeded demos and their dependent records while retaining custom projects.

Every successful scenario comparison now saves an immutable comparison report automatically. The reference baseline is the saved project configuration with arrival interval 3 minutes, seed 42, and a 480-minute horizon. Reports include every scenario, changed inputs, absolute metric differences, cost per completion, remaining queues, CSV export, and browser print/PDF. Existing single-run reports continue to work.
