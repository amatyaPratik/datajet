# DataJet
<img width="100" height="100" alt="datajet-logo" src="https://github.com/user-attachments/assets/61cc87a7-4aba-4706-926f-4cb28757ca65" />

_**" A pipeline-building platform for enterprise service processes.
DataJet lets you build a workflow from reusable process steps, configure each step, run the whole pipeline and see which step succeeded or failed."**_

(I built it as a prototype during a company hackathon.)

---

**Live demo:** https://amatyapratik.github.io/datajet/frontend/index.html?pipelineName=pipeline-1&pipelineId=2

(Click ▶ to start the run)

> **Note:** This is a UI prototype. The run, the logs and the QC report use simulated data. The real process execution (database jobs, Jira and email integrations) is not part of this repository.

The sample setup is an automotive manufacturer running data pipelines for its dealer groups, fleet and rental customers, and suppliers.

## What it does

- **Build a pipeline:** choose processes from the list (Schema Data Transfer, Data Load, Custom Task, Jira Task, Data Scrub, Email Notifier, PPAP Review, Scrub QC) and connect them into a workflow.
- **Run steps in sequence or in parallel:** for example, Email Notifier and Data Scrub start at the same time once Jira Task has finished.
- **Configure each step:** click a node to set its properties, such as source and target schema, a custom script, a Jira ticket ID and phase, email recipients, or which QC checks to run.
- **See per-step logs:** each step has its own Logs tab.
- **Handle failures:** a failed step turns red and stops the pipeline. After the issue is fixed, *Rerun Process* resumes the pipeline from that step. When every step is green, the status changes to `COMPLETE`.
- **View step results:** the eye icon on a step opens its full view, e.g. the Scrub QC report with the status of each QC check.

## Demo walkthrough

1. Open the demo and click ▶.
2. The steps turn green one by one from left to right.
3. *Data Load* fails and turns red, and the pipeline status changes to `ERROR`.
4. Click *Data Load* and open **Logs** to see what went wrong.
5. Click **Rerun Process**. The pipeline continues until every step is green and the status is `COMPLETE`.
6. Click *Scrub QC*, then the eye icon, to open the QC report.

## Example use case: AI-assisted requirements check

The same pipeline model fits an AI review workflow, for example checking task updates against a large requirements list:

| Step | Role in the workflow |
|---|---|
| Trigger | A Jira ticket is updated |
| Load requirements | Load the relevant part of the requirements list |
| Custom Task → RAG + LLM check | Retrieve the matching requirements and return a verdict (fulfilled / not fulfilled / information missing) with the requirement IDs it is based on |
| Jira Task | Write the verdict back to the ticket |
| Email Notifier ∥ Risk/Problem entry | Notify the employee, and in parallel create a risk or problem entry if the update describes one |
| QC report | A dashboard of verdicts, open risks and problems |

A failed or uncertain check stops the pipeline, so a person can review it and then rerun the step.

## Tech stack

- Frontend: static HTML, CSS, JavaScript, D3.js for the pipeline graph. Pipelines you save are kept in the browser's `localStorage`.
- Backend (experimental, not wired to the UI yet): a small Node.js / Express server (`backend/server.js`) that appends pipeline definitions to `pipelines.json`

All clients, pipelines and IDs in the sample data are fictional.

## Run locally

The frontend is static, but it loads its data with `fetch()`, so it must be served over HTTP. Opening the HTML file directly (`file://`) does not work.

```bash
npm install
npm start          # serves the repo at http://localhost:8080 and opens the clients page
```

Pages:

- Clients: http://localhost:8080/frontend/pages/clients.html
- Pipeline editor: http://localhost:8080/frontend/index.html?pipelineName=pipeline-1&pipelineId=2

`npm run serve` does the same without opening a browser. Caching is disabled, so a page reload always picks up your edits.
