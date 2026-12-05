// URL of the frontend/ folder, derived from this script's own location so the
// app works both on GitHub Pages (/datajet/frontend/) and a local server (/frontend/)
const frontendBase = new URL('../', document.currentScript.src).href

const jsonProcessesURL = frontendBase + 'js/processes.json';
const jsonClientsURL = frontendBase + 'js/clients.json';
const jsonPipelines = frontendBase + 'js/pipelines.json'
const jsonRunningPipelines = frontendBase + 'js/running-pipelines.json'

function clientPageURL(client){
    return frontendBase + 'pages/client.html?clientName=' + encodeURIComponent(client.clientName) + '&clientId=' + encodeURIComponent(client.clientId)
}

function pipelinePageURL(pipelineName, pipelineId, running=false){
    return frontendBase + 'index.html?pipelineName=' + encodeURIComponent(pipelineName) + '&pipelineId=' + encodeURIComponent(pipelineId) + (running ? '&running=true' : '')
}

const allClients = [] 

let isRunningPipeline = false
let totalProcesses

const btnSave = document.querySelector('#btn-save')

let x
let y
 
function setupXxsScaleBand(data, dataKey){
    //setup the x-axis position function / scale
    x = d3.scaleBand()  
    .domain(data.map(d=>d[dataKey]))
    .range([0,WIDTH])
    .paddingInner(1.)
    .paddingOuter(.2) 
}

// one column per execution order; at least MIN_COLUMNS so short pipelines keep their spacing
const MIN_COLUMNS = 7

function setupColumns(count){
    //setup the x-axis position function / scale
    x = d3.scaleBand()
    .domain(d3.range(1, count+1))
    .range([0,WIDTH-rw])   // leave room for the last node's width
    .paddingInner(1.)
    .paddingOuter(.2)
}
// Function to fetch and populate select options
function populateProcessSelect() { 
    const processSelectElement  = document.getElementById('process-select'); 

    if(!processSelectElement) return

    // Fetch the JSON data for processes
    fetch(jsonProcessesURL)
        .then(response => response.json())
        .then(data => {
            totalProcesses = data.length

            // Loop through the options array and create <option> elements
            data.forEach(optionText => {
                //debugger
                const option1 = document.createElement('option');
                option1.textContent = optionText.name;
                option1.value = optionText.code; 
                option1.setAttribute('name',optionText.name) 
                option1.setAttribute('pid',optionText.pid) 
                processSelectElement.appendChild(option1);
            }); 
        })
        .catch(error => {
            console.error('Error loading JSON:', error);
        }); 
    
        isRunningPipeline = new URLSearchParams(window.location.search).get('running') == 'true'

        const pipelineStatus = document.getElementsByClassName('pipeline-status')[0]

        if(isRunningPipeline){  
            pipelineStatus.textContent = 'Running'
            document.body.classList.remove('stopped') 
            document.body.classList.add('running') 
            const btnRun = document.getElementById('btn-run') 
            btnRun.classList.add('hide')
        }else{ 
            pipelineStatus.textContent = 'Create'
            new URLSearchParams(window.location.search).set('running',false)
            document.body.classList.add('stopped') 
            document.body.classList.remove('running')
            const btnStop = document.getElementById('btn-stop')  
            btnStop.classList.add('d-none')
        }
}


function openDialogTab(tabind){
    const processConfigModal = document.getElementById('process-config-modal')

    const dialogTabs = document.getElementsByClassName('dialog-tab')

    switch (tabind){
        case 1:
            dialogTabs[0].style.color='steelblue'
            dialogTabs[1].style.color='gray'
            break;
        case 2:
            dialogTabs[1].style.color='steelblue'
            dialogTabs[0].style.color='gray'
    }

    const className = processConfigModal.className
    
    processConfigModal.className = className.replace(className.substring(className.length-1),tabind)
}

function populateClientList(clientsList=[]){
    const clientsUlElement  = document.getElementById('clients-list');
    if(!clientsUlElement) return

    if(clientsList.length===0){
      fetch(jsonClientsURL)
        .then(response => response.json())
        .then(data => {
            data.forEach(optionText => {
                allClients.push({clientName:optionText.clientName, clientId:optionText.clientId})
                const li = document.createElement('li');
                const a = document.createElement('a'); 
                a.textContent = optionText.clientName;
                a.href = clientPageURL(optionText);
                li.appendChild(a)
                clientsUlElement.appendChild(li);
            });
        })  
    }else{
        while (clientsUlElement.firstChild) {
            clientsUlElement.removeChild(clientsUlElement.firstChild);
        }
        clientsList.forEach((client,ind)=>{
            const li = document.createElement('li');
            const a = document.createElement('a'); 
            a.textContent = client.clientName;
            a.href = clientPageURL(client);
            li.appendChild(a)
            clientsUlElement.appendChild(li);
        })
    }
}

function searchClient(event){
    const filteredClients = allClients.filter((client,index)=>{
        return client.clientName.toLowerCase().includes(event.target.value.toLowerCase())
    })
    populateClientList(filteredClients)
}

function popuplatePipelinesTable(){
    const tablePipelines = document.querySelector('#pipelines-table table tbody')
    if(!tablePipelines) return

    fetch(jsonPipelines)
    .then(response => response.json())
    .then(pipelines => {
        pipelines.forEach((p,ind)=>{
            const tr = document.createElement('tr');
            const td1 = document.createElement('td');
            td1.textContent = p.pipelineId
            tr.appendChild(td1);

            const td2 = document.createElement('td');
            const a = document.createElement('a'); 
            a.textContent = p.pipelineName;
            a.href = pipelinePageURL(p.pipelineName, p.pipelineId);

            td2.appendChild(a)
            tr.appendChild(td2);

            tr.innerHTML += `<td>
                            <button class="btn-run-pipeline">
                                <a href="${pipelinePageURL(p.pipelineName, p.pipelineId, true)}">
                                    <i class="fa-solid fa-play"></i>
                                </a>
                            </button>
                            </td>
                            `

            tablePipelines.appendChild(tr)
        }) 
    })
}

function yLinearBand(count){
    //setup the y-axis position function / scale
    //  y = d3.scaleLinear()
    // .domain([0,count])
    // .range([HEIGHT-rh/2, rh/2]);

    y= d3.scaleBand()
    .domain(d3.range(1, count+1))
    .range([rh+margin.TOP, HEIGHT-rh]) // Available vertical space
    .padding(0.5); // Adjust the padding as needed (0.1 for a small gap between bands)
}

function toggleMenuPanel(){
    const menuPanel = document.getElementById('menu-panel')
    if(menuPanel.classList.contains('hide')){
        menuPanel.classList.remove('hide')
        menuPanel.classList.addProcess('display')
    }
    else{
        menuPanel.classList.addProcess('hide')
        menuPanel.classList.remove('display')
    }
} 

function hideAllProcessDialogControls(){
    const processConfigModal = document.getElementById('process-config-modal')
    const allControls = processConfigModal.querySelectorAll('[class$="-tab-prop"]')
    for(let c of allControls){  // hide all controls first
        c.classList.add('d-none')
    }
}

function showProcessDialogControls(className){
    const processConfigModal = document.getElementById('process-config-modal')
    hideAllProcessDialogControls()
    for(const c of processConfigModal.getElementsByClassName(className)){
        c.classList.remove('d-none')
    }
}

// read-only, pre-filled fields from processConfigs (process-details.js)
function renderGeneratedConfig(fields){
    const container = document.getElementById('generated-config')
    container.innerHTML = fields.map((field, i) => {
        const id = 'generated-field-' + i
        if(Array.isArray(field.value))
            return `<div class="form-group row generated-tab-prop">
                        <span class="col-4">${escapeHtml(field.label)}</span>
                        <ul class="col-7 list-unstyled mb-0 text-left">
                            ${field.value.map(v => `<li><i class="fa-solid fa-square-check text-success"></i> ${escapeHtml(v)}</li>`).join('')}
                        </ul>
                    </div>`
        return `<div class="form-group row generated-tab-prop">
                    <label class="col-4" for="${id}">${escapeHtml(field.label)}</label>
                    <input type="text" id="${id}" class="form-control col-7" readonly value="${escapeHtml(field.value)}">
                </div>`
    }).join('')
}

function renderProcessLogs(code){
    const logsList = document.getElementById('process-logs-list')
    if(!logsList) return
    const lines = (typeof approvalLogsFor === 'function' && approvalLogsFor(code))
        || processLogs[code]
        || ['No logs yet.']
    logsList.innerHTML = ''
    lines.forEach(entry => {
        const li = document.createElement('li')
        li.textContent = formatLogLine(entry)
        logsList.appendChild(li)
    })

    // the rerun demo only applies to pipelines without an approval step
    const btnRerunProcess = document.getElementById('btn-rerun-process')
    if(btnRerunProcess) btnRerunProcess.classList.toggle('d-none', Boolean(currentPipeline.approvalAtOrder))
}

function openProcessModal(e){

    const processConfigModal = document.getElementById('process-config-modal')

    const node = e.target.closest('.process-node')
    const code = node ? node.getAttribute('process-code') : ''

    // the waiting approval node reopens the approval panel
    if(node && node.querySelector('rect').hasAttribute('stroke-dasharray') && typeof openApprovalPanel === 'function' && !approvalDecision){
        openApprovalPanel()
        return
    }

    switch(code){
        case 'data-load':
            showProcessDialogControls('dataload-tab-prop')
            break
        case 'data-scrub':
            showProcessDialogControls('datascrub-tab-prop')
            break
        case 'jira-task':
            showProcessDialogControls('jiratask-tab-prop')
            break
        case 'email-notifier':
            showProcessDialogControls('email-tab-prop')
            break
        case 'scrub-qc':
            showProcessDialogControls('scrubqc-tab-prop')
            break
        case 'custom-load':
            showProcessDialogControls('custom-task-tab-prop')
            break
        default:
            if(processConfigs[code]){
                renderGeneratedConfig(processConfigs[code])
                showProcessDialogControls('generated-tab-prop')
            }else{
                showProcessDialogControls('general-tab-prop')   // schema-data-transfer, ppap-review, ...
            }
    }

    const viewLink = document.getElementById('view-process-link')
    viewLink.href = code === 'compliance-report'
        ? './pages/compliance-report.html?pipelineId=' + encodeURIComponent(currentPipeline.pipelineId)
        : './pages/scrub-qc.html'

    renderProcessLogs(code)

    processConfigModal.showModal()
}

// editor card over the canvas; collapsed by default so the graph gets the full width
function toggleEditorPanel(open){
    const panel = document.getElementById('panel')
    const button = document.getElementById('btn-toggle-editor')
    if(!panel) return
    const show = typeof open === 'boolean' ? open : panel.hidden
    panel.hidden = !show
    button.setAttribute('aria-expanded', String(show))
    button.classList.toggle('active', show)
    if(show && typeof open !== 'boolean') document.getElementById('process-select').focus()   // opened by the button
}

function openBuilderHelp(){
    document.getElementById('builder-help').showModal()
}

function stopPipeline(){
    window.location.replace(`${window.location.href}`.replace('running=true','running=false'))
}

function runPipeline(){ 
    if(window.location.href.includes('&running='))
        window.location.replace(`${window.location.href}`.replace('running=false','running=true'))
    else
        window.location.replace(`${window.location.href}&running=true`)  //set running=true for freshly created pipeline
}

function rerunPipeline(){
    runPipeline()
}
 
function editPipeline(){
    
    const btnStop = document.getElementById('btn-stop')
    // const btnEdit = document.getElementById('btn-edit')

    btnStop.className = 'btn btn-lg btn-primary'
    // btnEdit.className = 'btn btn-lg btn-secondary' 
    
}

/**
 * Setup the D3 svg canvas
 */
const margin = {TOP:10, LEFT:10, RIGHT: 10, BOTTOM:10}
const WIDTH = 1000-margin.LEFT-margin.RIGHT
const HEIGHT = 500-margin.TOP-margin.BOTTOM

const rw = 96   // wide enough for labels like "Requirements" at 12px
const rh = 50

const svg = d3.select('#chart-area')
.append('svg')
// sized by its viewBox (set in layoutGraph) and CSS, so it scales with the screen
.attr('viewBox', `0 0 ${WIDTH + margin.LEFT + margin.RIGHT} ${HEIGHT + margin.TOP + margin.BOTTOM}`)
.attr('preserveAspectRatio', 'xMidYMin meet')

const g = svg.append('g')
.attr('transform',`translate(${margin.LEFT},${margin.TOP})`)

setupColumns(MIN_COLUMNS)

function clearSVG(){
        // Get a reference to the <svg> element
        const svgElement = document.querySelector('#chart-area svg');

        // Remove all child elements from the <svg> element
        while (svgElement.firstChild) {
            svgElement.removeChild(svgElement.firstChild);
        }
}

// Call the populateSelect function to populate the options
populateProcessSelect();
populateClientList();
popuplatePipelinesTable()
