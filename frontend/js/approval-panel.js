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
        <h6 class="mt-3 mb-1">${escapeHtml(table.title)}</h6>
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
        <div class="approval-verdict">
            <span class="small text-muted">AI verdict</span>
            <span class="verdict-badge ${badgeClass}">${escapeHtml(v.label)}</span>
            <span>Confidence <b>${v.confidence.toFixed(2)}</b></span>
            <span>Recommendation: <b>${escapeHtml(v.recommendation)}</b></span>
        </div>`
}

function updateHTML(approval){
    const u = approval.update
    const submitted = u.submitted === 'today' ? formatDate(new Date()) : u.submitted
    return `
        <div class="approval-update">
            <div class="small text-muted">Employee update</div>
            <blockquote class="mb-1">“${escapeHtml(u.text)}”</blockquote>
            <div class="small">Assignee: <b>${escapeHtml(u.assignee)}</b> · Submitted: ${escapeHtml(submitted)}</div>
        </div>
        <p class="small text-muted mt-2 mb-2"><i class="fa-solid fa-book"></i> ${escapeHtml(approval.source)}</p>`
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

/* ---------- panel on the pipeline page ---------- */

function openApprovalPanel(){
    const modal = document.getElementById('approval-modal')
    const content = document.getElementById('approval-content')
    if(!modal || !currentApproval) return

    const a = currentApproval
    content.innerHTML = `
        <div class="d-flex align-items-start">
            <h5 class="mb-0 pr-3">${escapeHtml(a.title)}</h5>
            <button type="button" class="btn bg-none text-danger ml-auto px-2 py-0 h4" title="Close (the run keeps waiting)" onclick="closeApprovalPanel()"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <hr class="mt-2">
        ${updateHTML(a)}
        ${verdictHTML(a)}
        ${approvalTablesHTML(a)}
        <!-- pinned to the bottom of the dialog so the decision is always one click away -->
        <div class="approval-decision-bar">
            <p class="approval-summary">${approvalSummaryText(a)}</p>
            <div class="approval-actions">
                <button type="button" class="btn btn-success" onclick="approveWork()">✓ Approve work</button>
                <button type="button" class="btn btn-outline-danger" onclick="showRejectFeedback()">↩ Reject with feedback</button>
            </div>
            <div id="approval-feedback" class="d-none mt-3">
                <label for="approval-feedback-text" class="small text-muted mb-1">Feedback to the assignee (AI draft, you can edit it)</label>
                <textarea id="approval-feedback-text" class="form-control" rows="4">${escapeHtml(a.feedbackDraft)}</textarea>
                <button type="button" class="btn btn-danger mt-2" onclick="sendFeedbackToJira()">Send to Jira</button>
            </div>
            <p class="small mt-2 mb-0"><i class="fa-solid fa-circle-info"></i> ${escapeHtml(a.footer)}</p>
            <p class="small text-muted mb-0">${escapeHtml(a.note)}</p>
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
    approvalDecision = {
        pipelineId: currentPipeline.pipelineId,
        ticket: currentApproval.ticket,
        decision: decision,
        feedback: feedback,
        decidedAt: new Date().toISOString()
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
    return logs[approvalDecision.decision][code].map(msg => ({t:decidedTime, level:'INFO', msg}))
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
