/**
 * Per-process logs and read-only config, keyed by process code.
 * All values are fictional sample data.
 */

// Log lines shown for the original processes (previously hardcoded in index.html)
const legacyLogs = [
    '03/22 08:51:01 INFO   :.main: *************** Oracle Agent started ***************',
    '03/22 08:51:01 INFO   :..settcpimage: Associate with Oracle: JDBC',
    '03/22 08:51:02 INFO   :..reg_process: registering process w',
    '03/22 08:51:06 TRACE  :...read_physical_netif: Schema list entries returned = 7',
    '03/22 08:51:06 INFO   :...read_physical_space: checking available disk space',
    '03/22 08:51:56 ERROR   :...DATA LOAD FAILED !!!'
]

// Strings are shown as they are; {t, level, msg} entries get today's date in front
const processLogs = {
    'schema-data-transfer': legacyLogs,
    'data-load': legacyLogs,
    'custom-load': legacyLogs,
    'jira-task': legacyLogs,
    'data-scrub': legacyLogs,
    'email-notifier': legacyLogs,
    'ppap-review': legacyLogs,
    'scrub-qc': legacyLogs,

    'jira-update-trigger': [
        {t:'09:14:02', level:'INFO', msg:"Webhook received: ADP-1423 comment by J. Hoffmann: 'Test drive scenario LKA-04 completed, report uploaded to Confluence.'"}
    ],
    'fetch-linked-requirements': [
        {t:'09:14:03', level:'INFO', msg:'Reading issue links and Confluence links of ADP-1423…'},
        {t:'09:14:05', level:'INFO', msg:"ADP-1423 → 2 linked Confluence pages ('Lane Keeping Assist – Requirements v3.2', 'LKA test catalogue'), 14 requirements"},
        {t:'09:14:06', level:'INFO', msg:"Fetching attachment 'LKA-04_TestReport.pdf'… done."}
    ],
    'rag-retrieval': [
        {t:'09:14:03', level:'INFO', msg:'Searching cross-cutting rules (security, safety, privacy, supplier contracts) in index rules-index-v3 (top_k=5, threshold 0.75)…'},
        {t:'09:14:05', level:'INFO', msg:'3 cross-cutting rules matched (ISO 26262 sign-off, GDPR video, supplier firmware)'},
        {t:'09:14:05', level:'INFO', msg:'No strong match outside the ticket links for product requirements: no traceability gap.'}
    ],
    'relevance-filter': [
        {t:'09:14:07', level:'INFO', msg:'Merging candidates: 14 from links + 3 from search, duplicates removed.'},
        {t:'09:14:09', level:'INFO', msg:'17 candidates → 7 apply (3 test scenarios, 4 standard and contract clauses)'}
    ],
    'llm-verification': [
        {t:'09:14:10', level:'INFO', msg:'Model: company-approved LLM endpoint, prompt verify-v1.4, temperature 0, structured output.'},
        {t:'09:14:17', level:'INFO', msg:'Verdict and evidence per requirement: 5 fulfilled, 1 unclear, 1 not fulfilled.'},
        {t:'09:14:17', level:'WARN', msg:'Overall (worst case): INFORMATION MISSING (confidence 0.62).'}
    ],
    'pm-approval': [
        {t:'09:14:18', level:'INFO', msg:'Waiting for Project Manager decision…'}
    ]
}

const processConfigs = {
    'jira-update-trigger': [
        {label:'Project', value:'ADP'},
        {label:'Events', value:'comment added / status changed'}
    ],
    'fetch-linked-requirements': [
        {label:'Source', value:'Jira issue links + linked Confluence pages'},
        {label:'Space', value:'ADP'},
        {label:'Attachments', value:'test reports of the ticket'}
    ],
    'rag-retrieval': [
        {label:'Index', value:'rules-index-v3'},
        {label:'Searches', value:['Security standards', 'ISO 26262 sign-offs', 'GDPR', 'Supplier contracts']},
        {label:'top_k', value:'5'},
        {label:'Threshold', value:'0.75'},
        {label:'Unlinked strong match', value:'flag as traceability gap'}
    ],
    'relevance-filter': [
        {label:'Input', value:'linked requirements + RAG matches'},
        {label:'Model', value:'company-approved endpoint'},
        {label:'Keeps', value:'requirements that apply to this update'}
    ],
    'llm-verification': [
        {label:'Model', value:'company-approved endpoint'},
        {label:'Prompt version', value:'verify-v1.4'},
        {label:'Temperature', value:'0'},
        {label:'Output schema', value:'{requirement_id, version, verdict, evidence} per requirement + overall worst case'}
    ],
    'pm-approval': [
        {label:'Approver', value:'Project Manager'},
        {label:'Auto-approve', value:'off'}
    ],
    'risk-problem-log': [
        {label:'Target', value:'Risk & Problem register (ASPICE MAN.5 / SUP.9)'}
    ],
    'compliance-report': [
        {label:'Records', value:['Requirements checked (ID and version)', 'Verdicts and evidence', 'PM decision, approver and time', 'Model and prompt version']},
        {label:'Overview', value:['Open problems', 'Most often failed requirements']},
        {label:'Purpose', value:'Audit evidence (ASPICE)'}
    ]
}

function todayMMDD(){
    const d = new Date()
    return String(d.getMonth()+1).padStart(2,'0') + '/' + String(d.getDate()).padStart(2,'0')
}

function timeHHMMSS(date){
    return date.toTimeString().slice(0,8)
}

function formatLogLine(entry){
    if(typeof entry === 'string') return entry
    return `${todayMMDD()} ${entry.t} ${entry.level.padEnd(6)}: ${entry.msg}`
}
