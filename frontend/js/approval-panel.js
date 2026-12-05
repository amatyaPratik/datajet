/**
 * Approval panel: content comes from approvals.json, keyed by pipelineId.
 * Used by index.html (the panel) and pages/compliance-report.html (the report).
 */
const approvalsURL = new URL('approvals.json', document.currentScript.src).href

let approvalsPromise
let currentApproval = null      // approvals.json entry of the open pipeline, if it has one
let approvalDecision = null     // {pipelineId, ticket, decision: 'approved'|'rejected', feedback, decidedAt}

const approvalStatuses = {
    'fulfilled':     {icon:'✓', label:'fulfilled',     cls:'status-fulfilled'},
    'not-fulfilled': {icon:'✗', label:'not fulfilled', cls:'status-not-fulfilled'},
    'unclear':       {icon:'⚠', label:'unclear',       cls:'status-unclear'}
}

function loadApprovals(){
    if(!approvalsPromise){
        approvalsPromise = fetch(approvalsURL)
            .then(response => response.json())
            .catch(error => {
                console.error('Error loading approvals:', error)
                return {}
            })
    }
    return approvalsPromise
}

function getApproval(pipelineId){
    return loadApprovals().then(all => all[pipelineId] || null)
}

function escapeHtml(text){
    return String(text).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
}

function formatDate(date){
    return date.toLocaleDateString('en-GB', {day:'numeric', month:'short', year:'numeric'})
}

function countApprovalStatuses(approval){
    const counts = {'fulfilled':0, 'unclear':0, 'not-fulfilled':0}
    approval.tables.forEach(table => table.rows.forEach(row => counts[row.status]++))
    return counts
}

function approvalSummaryText(approval){
    const c = countApprovalStatuses(approval)
    return `${c['fulfilled']} fulfilled · ${c['unclear']} unclear · ${c['not-fulfilled']} not fulfilled`
}

function statusCellHTML(status){
    const s = approvalStatuses[status]
    return `<span class="${s.cls}">${s.icon} ${s.label}</span>`
}

// Tables with columns ID / text / Status / Evidence; ID and Evidence are optional
function approvalTablesHTML(approval){
    return approval.tables.map(table => `
        <h6 class="ap-section-title">${escapeHtml(table.title)}
            <span class="ap-count">${table.rows.filter(r => r.status === 'fulfilled').length} of ${table.rows.length} fulfilled</span>
        </h6>
        <div class="table-responsive">
        <table class="table table-sm approval-table mb-2">
            <thead><tr>${table.columns.map(col => `<th>${escapeHtml(col)}</th>`).join('')}</tr></thead>
            <tbody>
                ${table.rows.map(row => `
                <tr>
                    ${row.id !== undefined ? `<td class="text-nowrap">${escapeHtml(row.id)}</td>` : ''}
                    <td>${escapeHtml(row.text)}</td>
                    <td class="text-nowrap">${statusCellHTML(row.status)}</td>
                    ${row.evidence !== undefined ? `<td>${escapeHtml(row.evidence)}</td>` : ''}
                </tr>`).join('')}
            </tbody>
        </table>
        </div>`).join('')
}

function verdictHTML(approval){
    const v = approval.verdict
    const badgeClass = 'verdict-' + v.label.toLowerCase().replace(/[^a-z]+/g,'-')
    return `
        <section class="ap-verdict">
            <div>
                <div class="ap-label"><i class="fa-solid fa-wand-magic-sparkles"></i> AI verdict</div>
                <span class="verdict-badge ${badgeClass}">${escapeHtml(v.label)}</span>
            </div>
            <div>
                <div class="ap-label">Confidence</div>
                <div class="ap-confidence">
                    <span class="ap-meter" aria-hidden="true"><span style="width:${Math.round(v.confidence*100)}%"></span></span>
                    <b>${v.confidence.toFixed(2)}</b>
                </div>
            </div>
            <div>
                <div class="ap-label">Recommendation</div>
                <b>${escapeHtml(v.recommendation)}</b>
            </div>
        </section>`
}

function initials(name){
    return name.split(/[\s.]+/).filter(Boolean).map(w => w[0]).join('').slice(0,2).toUpperCase()
}

function updateHTML(approval){
    const u = approval.update
    const submitted = u.submitted === 'today' ? formatDate(new Date()) : u.submitted
    const [, name, team] = u.assignee.match(/^([^(]+?)\s*(?:\((.*)\))?$/) || [null, u.assignee, '']
    return `
        <section class="ap-update">
            <div class="ap-avatar" aria-hidden="true">${escapeHtml(initials(name))}</div>
            <div>
                <div class="ap-meta">
                    <b>${escapeHtml(name)}</b>${team ? ` <span class="text-muted">· ${escapeHtml(team)}</span>` : ''}
                    <span class="text-muted ap-date"><i class="fa-regular fa-calendar"></i> Submitted ${escapeHtml(submitted)}</span>
                </div>
                <p class="ap-quote">${escapeHtml(u.text)}</p>
            </div>
        </section>
        <p class="ap-source"><i class="fa-regular fa-file-lines"></i> ${escapeHtml(approval.source)}</p>`
}

function approvalSummaryHTML(approval){
    const c = countApprovalStatuses(approval)
    return `<span class="status-fulfilled">${c['fulfilled']} fulfilled</span> · <span class="status-unclear">${c['unclear']} unclear</span> · <span class="status-not-fulfilled">${c['not-fulfilled']} not fulfilled</span>`
}

/* ---------- decision storage (sessionStorage may be unavailable) ---------- */

function decisionStorageKey(pipelineId){
    return 'datajet-approval-decision-' + pipelineId
}

function saveApprovalDecision(decision){
    try{ sessionStorage.setItem(decisionStorageKey(decision.pipelineId), JSON.stringify(decision)) }
    catch(e){ console.warn('Could not store the decision:', e) }
}

function readApprovalDecision(pipelineId){
    try{
        const stored = sessionStorage.getItem(decisionStorageKey(pipelineId))
        return stored ? JSON.parse(stored) : null
    }catch(e){ return null }
}

function clearApprovalDecision(pipelineId){
    approvalDecision = null
    try{ sessionStorage.removeItem(decisionStorageKey(pipelineId)) }
    catch(e){}
}

function decisionLabel(decision){
    return decision.decision === 'approved' ? 'Approved' : 'Rejected with feedback'
}

/* ---------- confirmation email (EmailJS, configured in email-config.js) ---------- */

// Real emails go out only from links that carry &notify=1, so visitors of the public demo
// do not email the template's recipient. Everyone else sees the email as a preview.
function emailConfigured(){
    return typeof emailConfig !== 'undefined' && Boolean(emailConfig.serviceId && emailConfig.templateId && emailConfig.publicKey)
        && new URLSearchParams(window.location.search).get('notify') === '1'
}

// The email the reviewer gets after deciding. Inline styles, because email clients ignore stylesheets.
function confirmationEmail(approval, decision){
    const approved = decision.decision === 'approved'
    const decidedAt = new Date(decision.decidedAt)
    const when = `${formatDate(decidedAt)}, ${decidedAt.toTimeString().slice(0,5)}`
    const posted = approved ? approval.approvalComment : decision.feedback
    const nextSteps = [['Jira', 'jira-task'], ['Notification', 'email-notifier'], ['Risk & problem log', 'risk-problem-log']]
        .map(([label, code]) => `<b>${escapeHtml(label)}:</b> ${escapeHtml(approval.decisionLogs[decision.decision][code][0])}`)
    const muted = 'color:#6b778c;font-size:13px;'
    const html = `
<div style="font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;max-width:560px;color:#172b4d;font-size:15px;line-height:1.5;">
  <p style="background:#fff7d6;border:1px solid #f0a500;border-radius:4px;padding:8px 12px;font-size:13px;margin:0 0 16px;">${escapeHtml(approval.email.notice)}</p>
  <p style="${muted}margin:0;">Review · ${escapeHtml(approval.ticket)}</p>
  <h2 style="font-size:18px;margin:2px 0 12px;">${escapeHtml(approval.subject)}</h2>
  <p style="margin:0 0 16px;">Your decision: <b style="color:${approved ? '#1f845a' : '#c9372c'};">${approved ? '✓' : '↩'} ${escapeHtml(decisionLabel(decision))}</b><br><span style="${muted}">${escapeHtml(when)}</span></p>
  <p style="margin:0 0 4px;font-weight:600;">Posted to Jira ${escapeHtml(approval.ticket)}</p>
  <blockquote style="margin:0 0 16px;padding:4px 12px;border-left:3px solid #0c66e4;background:#f7f8f9;">${escapeHtml(posted)}</blockquote>
  <p style="margin:0 0 4px;font-weight:600;">What happened next</p>
  <ul style="margin:0 0 16px;padding-left:20px;">${nextSteps.map(s => `<li>${s}</li>`).join('')}</ul>
  <p style="${muted}margin:0 0 16px;">AI check: ${escapeHtml(approvalSummaryText(approval))}. AI recommendation: ${escapeHtml(approval.verdict.recommendation)}.</p>
  <p style="margin:0 0 16px;">You stay in control: nothing is accepted or sent back without your decision.</p>
  <p style="${muted}margin:0;border-top:1px solid #dcdfe4;padding-top:8px;">Sent by the DataJet demo pipeline · ${escapeHtml(approval.pipelineName)}</p>
</div>`
    return {subject: approved ? approval.email.subjectApproved : approval.email.subjectRejected, html}
}

// Called when the Email Notifier step finishes
function sendConfirmationEmail(){
    if(!approvalDecision || approvalDecision.email) return Promise.resolve()
    const done = status => {
        approvalDecision.email = {status}
        saveApprovalDecision(approvalDecision)
    }
    if(!emailConfigured()){ done('preview'); return Promise.resolve() }
    if(!approvalDecision.emailRequested){ done('skipped'); return Promise.resolve() }

    const email = confirmationEmail(currentApproval, approvalDecision)
    approvalDecision.email = {status:'sending'}
    return fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
            service_id: emailConfig.serviceId,
            template_id: emailConfig.templateId,
            user_id: emailConfig.publicKey,
            template_params: {subject: email.subject, message_html: email.html, ticket: currentApproval.ticket}
        })
    })
    .then(response => done(response.ok ? 'sent' : 'failed'))
    .catch(() => done('failed'))
}

const emailStatusText = {
    sent: 'Confirmation email sent to the reviewer (test email).',
    sending: 'Sending confirmation email to the reviewer…',
    failed: 'Confirmation email could not be sent.',
    skipped: 'Confirmation email not requested.',
    preview: 'Confirmation email prepared (sending not set up): preview on the Compliance Report.'
}

/* ---------- panel on the pipeline page ---------- */

function openApprovalPanel(){
    const modal = document.getElementById('approval-modal')
    const content = document.getElementById('approval-content')
    if(!modal || !currentApproval) return

    const a = currentApproval
    content.innerHTML = `
        <header class="ap-header">
            <div>
                <div class="ap-eyebrow"><i class="fa-solid fa-clipboard-check"></i> Review</div>
                <h5 class="ap-title" tabindex="-1" autofocus><span class="ap-ticket"><i class="fa-brands fa-jira"></i> ${escapeHtml(a.ticket)}</span> ${escapeHtml(a.subject)}</h5>
            </div>
            <button type="button" class="ap-close" title="Close (the run keeps waiting)" aria-label="Close" onclick="closeApprovalPanel()"><i class="fa-solid fa-xmark"></i></button>
        </header>
        <div class="ap-body">
            ${updateHTML(a)}
            ${verdictHTML(a)}
            ${approvalTablesHTML(a)}
        </div>
        <!-- pinned to the bottom of the dialog so the decision is always one click away -->
        <div class="approval-decision-bar">
            <p class="approval-summary">${approvalSummaryHTML(a)}</p>
            <div class="approval-actions">
                <button type="button" class="btn btn-success" onclick="approveWork()"><i class="fa-solid fa-check"></i> Approve work</button>
                <button type="button" class="btn btn-outline-danger" onclick="showRejectFeedback()"><i class="fa-solid fa-rotate-left"></i> Reject with feedback</button>
            </div>
            <div id="approval-feedback" class="d-none">
                <label for="approval-feedback-text"><i class="fa-solid fa-wand-magic-sparkles"></i> Feedback to the assignee, drafted by AI. You can edit it.</label>
                <textarea id="approval-feedback-text" class="form-control" rows="4">${escapeHtml(a.feedbackDraft)}</textarea>
                <button type="button" class="btn btn-danger" onclick="sendFeedbackToJira()"><i class="fa-brands fa-jira"></i> Send to Jira</button>
            </div>
            ${emailConfigured() ? `
            <label class="ap-email-option"><input type="checkbox" id="approval-send-email" checked> <i class="fa-regular fa-envelope"></i> Email me a confirmation of this decision</label>` : ''}
            <p class="ap-footnote"><i class="fa-solid fa-circle-info"></i> ${escapeHtml(a.footer)} <span>${escapeHtml(a.note)}</span></p>
        </div>`

    if(!modal.open) modal.showModal()
}

function closeApprovalPanel(){
    const modal = document.getElementById('approval-modal')
    if(modal && modal.open) modal.close()
}

function showRejectFeedback(){
    const feedback = document.getElementById('approval-feedback')
    feedback.classList.remove('d-none')
    const textarea = document.getElementById('approval-feedback-text')
    textarea.focus()
    textarea.scrollIntoView({block:'nearest'})
}

function approveWork(){
    decideApproval('approved', '')
}

function sendFeedbackToJira(){
    decideApproval('rejected', document.getElementById('approval-feedback-text').value.trim())
}

function decideApproval(decision, feedback){
    const emailOption = document.getElementById('approval-send-email')
    approvalDecision = {
        pipelineId: currentPipeline.pipelineId,
        ticket: currentApproval.ticket,
        decision: decision,
        feedback: feedback,
        decidedAt: new Date().toISOString(),
        emailRequested: emailOption ? emailOption.checked : false
    }
    saveApprovalDecision(approvalDecision)
    closeApprovalPanel()
    continueAfterApproval()
}

// Logs that depend on the approval, or null when the process has none
function approvalLogsFor(code){
    if(!currentApproval) return null

    const decidedTime = approvalDecision ? timeHHMMSS(new Date(approvalDecision.decidedAt)) : ''

    if(code === 'pm-approval'){
        const lines = [...processLogs['pm-approval']]
        if(approvalDecision){
            lines.push({t:decidedTime, level:'INFO', msg:`Decision: ${decisionLabel(approvalDecision)} by Project Manager.`})
            if(approvalDecision.feedback)
                lines.push({t:decidedTime, level:'INFO', msg:`Feedback: "${approvalDecision.feedback}"`})
        }
        return lines
    }

    const logs = currentApproval.decisionLogs
    if(!logs || !(code in logs.approved)) return null
    if(!approvalDecision)
        return ['Pending: waiting for the PM Approval decision.']
    const lines = logs[approvalDecision.decision][code].map(msg => ({t:decidedTime, level:'INFO', msg}))
    if(code === 'email-notifier' && approvalDecision.email)
        lines.push({t:decidedTime, level: approvalDecision.email.status === 'failed' ? 'WARN' : 'INFO', msg: emailStatusText[approvalDecision.email.status]})
    return lines
}

function showToast(message){
    const toast = document.createElement('div')
    toast.className = 'dj-toast'
    toast.setAttribute('role','status')
    toast.textContent = message
    document.body.appendChild(toast)
    setTimeout(()=> toast.classList.add('dj-toast-hide'), 4000)
    setTimeout(()=> toast.remove(), 4600)
}
