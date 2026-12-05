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
    'fetch-requirements': [
        {t:'09:14:03', level:'INFO', msg:'Connecting to Confluence space ADP…'},
        {t:'09:14:04', level:'INFO', msg:"Fetching page 'Lane Keeping Assist – Requirements, standards and contracts v3.2'…"},
        {t:'09:14:07', level:'INFO', msg:'412 requirements, 38 test scenarios and 56 standard and contract clauses loaded.'},
        {t:'09:14:08', level:'INFO', msg:"Fetching attachment 'LKA-04_TestReport.pdf'… done."}
    ],
    'rag-retrieval': [
        {t:'09:14:10', level:'INFO', msg:'Index req-index-v3 queried (top_k=5, threshold 0.75).'},
        {t:'09:14:11', level:'INFO', msg:'Matched 3 test scenarios and 4 clauses (ISO 26262, UN R79, supplier agreement, GDPR).'}
    ],
    'llm-compliance-check': [
        {t:'09:14:12', level:'INFO', msg:'Model: company-approved LLM endpoint, temperature 0, structured output.'},
        {t:'09:14:19', level:'INFO', msg:'5 fulfilled, 1 unclear, 1 not fulfilled.'},
        {t:'09:14:19', level:'WARN', msg:'Verdict INFORMATION MISSING (confidence 0.62).'}
    ],
    'pm-approval': [
        {t:'09:14:20', level:'INFO', msg:'Waiting for Project Manager decision…'}
    ]
}

const processConfigs = {
    'jira-update-trigger': [
        {label:'Project', value:'ADP'},
        {label:'Events', value:'comment added / status changed'}
    ],
    'fetch-requirements': [
        {label:'Source', value:'Confluence'},
        {label:'Space', value:'ADP'},
        {label:'Page', value:'Lane Keeping Assist – Requirements, standards and contracts v3.2'}
    ],
    'rag-retrieval': [
        {label:'Index', value:'req-index-v3'},
        {label:'top_k', value:'5'},
        {label:'Threshold', value:'0.75'}
    ],
    'llm-compliance-check': [
        {label:'Model', value:'company-approved endpoint'},
        {label:'Temperature', value:'0'},
        {label:'Output schema', value:'{verdict, confidence, requirement_ids, reason}'}
    ],
    'pm-approval': [
        {label:'Approver', value:'Project Manager'},
        {label:'Auto-approve', value:'off'}
    ],
    'risk-problem-log': [
        {label:'Target', value:'Risk & Problem register (ASPICE MAN.5 / SUP.9)'}
    ],
    'compliance-report': [
        {label:'Checks', value:['Test scenarios', 'Standards & contracts', 'Open problems']}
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
