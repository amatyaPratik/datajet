# DataJet
<img width="100" height="100" alt="datajet-logo" src="https://github.com/user-attachments/assets/61cc87a7-4aba-4706-926f-4cb28757ca65" />

_**" A pipeline-building platform for enterprise service processes.
DataJet lets you build a workflow from reusable process steps, configure each step, run the whole pipeline and see which step succeeded or failed."**_

(I built it as a prototype during a company hackathon.)

---

**Live demos** (click ▶ to start the run):

- Pipeline with a failing step: https://amatyapratik.github.io/datajet/frontend/index.html?pipelineName=pipeline-1&pipelineId=2
- AI-assisted requirements check with one-click approval: https://amatyapratik.github.io/datajet/frontend/index.html?pipelineName=requirements-compliance-check&pipelineId=5

> **Note:** This is a UI prototype. The run, the logs and the QC report use simulated data. The real process execution (database jobs, Jira and email integrations) is not part of this repository.

The sample setup is an automotive manufacturer running data pipelines for its dealer groups, fleet and rental customers, and suppliers.

## What it does

- **Build a pipeline:** choose processes from the list (for example Data Load, Jira Task, Data Scrub, Email Notifier, RAG Retrieval, LLM Verification, PM Approval) and connect them into a workflow.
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

## Demo: AI-assisted requirements check

A project manager gets many task updates from testers, safety engineers and document owners, and has to check each one against a long requirements list. The `requirements-compliance-check` pipeline does the check and leaves a single decision. The pipeline page explains this in plain language below the graph (`frontend/js/pipeline-guides.json`); pointing at a stage highlights its boxes.

| Order | Step | Role in the workflow |
|---|---|---|
| 1 | Jira Update Trigger | A Jira ticket gets a comment or status change |
| 2 | Fetch Linked Reqs ∥ RAG Retrieval | In parallel: the requirements linked to the ticket (Jira links, Confluence pages, attached test report), and cross-cutting rules found by search (security, ISO 26262 sign-offs, GDPR, supplier contracts) |
| 3 | Relevance Filter | The LLM drops candidates that don't apply to this update |
| 4 | LLM Verification | A verdict and evidence per requirement, then the overall worst case |
| 5 | PM Approval | The run pauses; an approval panel shows the evidence and the AI recommendation |
| 6 | Jira Task ∥ Email Notifier ∥ Risk Problem Log | Post the decision to the ticket, notify the assignee and, on rejection, log a problem entry |
| 7 | Compliance Report | Audit record (requirement IDs and versions, verdicts, evidence, PM decision, approver and time, model and prompt version) plus an overview of open problems and the most often failed requirements |

Why both links and RAG: ticket links give the trusted candidates, but cross-cutting rules are never linked to every ticket, and a linked page can hold hundreds of requirements. RAG adds what the links miss, and the LLM filters and judges both. A strong RAG match for a requirement that is not linked to the ticket is flagged as a traceability gap.

Walkthrough:

1. Open the demo and click ▶. The steps turn green one by one.
2. At *PM Approval* the run stops (amber) and the approval panel opens.
3. Click **✓ Approve work**, or **↩ Reject with feedback**, edit the AI-drafted feedback and click **Send to Jira**.
4. The run finishes; the logs of *Jira Task*, *Email Notifier* and *Risk Problem Log* show what happened for your decision.
5. Click *Compliance Report*, then the eye icon, to see the report with the decision and the confirmation email.

### Optional: confirmation email

After the decision, the *Email Notifier* step can send the reviewer a test email with the decision and what was posted to Jira. It uses [EmailJS](https://www.emailjs.com) (free tier), so the static page needs no server. Without setup, the email is only shown as a preview on the Compliance Report.

1. Create an EmailJS account and add an email service (e.g. Gmail). Note the **Service ID**.
2. Create an email template:
   - **Subject:** `{{subject}}`
   - **Content** (HTML editor): `{{{message_html}}}` (three braces, so the HTML is not escaped)
   - **To email:** the reviewer's address, typed in the template. Do not use a variable here: the page is public, and a fixed recipient means it can only ever email that address.
   Note the **Template ID**.
3. Under *Account → Security*, restrict requests to your site's domain and set a rate limit.
4. Put the Service ID, Template ID and your **Public Key** into `frontend/js/email-config.js`.

5. Add `&notify=1` to the link you send the reviewer, e.g. `…/index.html?pipelineName=requirements-compliance-check&pipelineId=5&notify=1`.

Only links with `&notify=1` send a real email; they show "Email me a confirmation of this decision" in the approval panel. Without it, the email is only a preview, so visitors of the public demo never email the reviewer.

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
