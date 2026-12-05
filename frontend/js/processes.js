let selectedProcesses 
let parallelCounter
let tempProcessesModel = []
const db_key_pipelines = 'local_pipeline-'
let chooseToRerunProcess = false
let unsavedChanges = false

const currentPipeline = {
    pipelineName: '',
    pipelineId: '',
    executions:[]
}

function getProcessInfoFromProcessName(pName){
    const options = document.querySelectorAll('#process-select option')

    for(opt of options){
        if(opt.getAttribute('value')==-1) continue;

        if(opt.getAttribute('name')==pName)
            return {'code': opt.getAttribute('value'), 'pid': opt.getAttribute('pid')}
    }
    return 
}

// const takenExecutionOrders = new Set()
function isCurrentOrderAlreadyInPipeline(currentOrder){
    let yes = false
    currentPipeline.executions.forEach(p=>{
        if(p.order===currentOrder) yes = true
    })
    return yes
}

function queueProcess(pName, pOrder, parallels = 0, code){
    addNode(pName, pOrder, parallels, code)
} 

function multiProcessesSelectCheck(){

    selectedProcesses = Array.from(document.getElementById("process-select").selectedOptions)
            .map(opt=>{ return { 
                                    code: opt.value, 
                                    name: opt.getAttribute('name'), 
                                    pid: +opt.getAttribute('pid') 
                                }
                        }
                )
                
    const addBtn = document.getElementById('btn-add')
    const runParallel = document.getElementById('run-in-parallel')

    if(selectedProcesses.length>1 && !selectedProcesses.includes('-1')){
        runParallel.removeAttribute('disabled')    
        if(runParallel.checked)
            addBtn.removeAttribute('disabled')
        else
            addBtn.setAttribute('disabled',true)
    }

    else if(selectedProcesses.length===1 && selectedProcesses[0].code!=='-1'){
        runParallel.checked=false
        runParallel.setAttribute('disabled',true)
        addBtn.removeAttribute('disabled')
    }
    else{
        runParallel.setAttribute('disabled',true)
        addBtn.setAttribute('disabled',true)
    }
}

function addNode(pName, pOrder, parallels, code){
    // Create a group (g) element to make both the rectangle and text clickable.
    // Its position is set by layoutGraph()
    let group = svg.append("g")
    .attr('id',(pName.replace(' ','-').toLowerCase()+'-'+pOrder))
    .attr('class', parallels===0 ? 'process-node' : 'process-node process-node-parallel-'+pOrder)
    .attr('process-order',pOrder)
    .attr('process-slot',parallels)
    .attr('process-code',code || (getProcessInfoFromProcessName(pName) || {}).code)
    .style("cursor", "pointer")

    group.append("rect")
        .attr("width", rw) 
        .attr("height", rh) 
        .attr("fill", "gainsboro") 
        .attr("stroke", "black")
        .attr('rx',8)
        .attr('ry',8) 
        .attr("stroke-width", 2); 

    // Create a foreignObject to hold the text with wrapping
    const foreignObject = group.append("foreignObject")
    .attr("width", rw) // Set the same width n height as the rect
    .attr("height", rh)

    // Create a nested div element for the text
    foreignObject.append("xhtml:div")
    .style("width", rw + "px") // Set the width to match the rect
    .style("height", rh + "px") // Set the height to match the rect
    .style("overflow-wrap", "break-word") // Enable word wrapping
    .style("line-height","1.05")
    .style("font-size","12px")
    .style("text-align","center")
    .style("padding","0 3px")
    .style("display","flex")
    .style("justify-content","center")
    .style("align-items","center")
    .style("font-weight","light")
    .text(pName);

    // Add a click event listener to the group
    group.on("click", function(e) {
        openProcessModal(e)
    });
}

/**
 * Position all nodes and redraw the arrows between consecutive execution orders.
 * Wide screens: left to right on a 1000x500 canvas.
 * Narrow screens (phones): top to bottom, so the labels keep their size.
 */
const VERTICAL_BREAKPOINT = 800   // px width of the chart area
const V_WIDTH = 360, V_ROW = rh + 42, V_GAP = 14

function isVerticalLayout(){
    const chartArea = document.getElementById('chart-area')
    return chartArea && chartArea.clientWidth > 0 && chartArea.clientWidth < VERTICAL_BREAKPOINT
}

function layoutGraph(){
    const svgNode = svg.node()
    if(!svgNode) return

    const nodes = [...svgNode.querySelectorAll('.process-node')]
    const byOrder = new Map()
    nodes.forEach(n => {
        const order = +n.getAttribute('process-order')
        if(!byOrder.has(order)) byOrder.set(order, [])
        byOrder.get(order).push(n)
    })
    // top to bottom (or left to right) by slot, as before
    byOrder.forEach(list => list.sort((a,b) => a.getAttribute('process-slot') - b.getAttribute('process-slot')))
    const maxOrder = Math.max(0, ...byOrder.keys())

    const vertical = isVerticalLayout()
    const pos = new Map()   // node -> top-left {x, y}

    if(vertical){
        byOrder.forEach((list, order) => {
            const total = list.length*rw + (list.length-1)*V_GAP
            list.forEach((n, i) => pos.set(n, {x: (V_WIDTH-total)/2 + i*(rw+V_GAP), y: margin.TOP + (order-1)*V_ROW}))
        })
        const height = Math.max(rh, margin.TOP + (maxOrder-1)*V_ROW + rh + margin.BOTTOM)
        svg.attr('viewBox', `0 0 ${V_WIDTH} ${height}`).attr('class', 'graph-vertical')
    }else{
        setupColumns(Math.max(MIN_COLUMNS, maxOrder))
        byOrder.forEach((list, order) => {
            if(list.length===1){
                pos.set(list[0], {x: x(order), y: HEIGHT/2 - rh/2})
            }else{
                yLinearBand(list.length)
                list.forEach((n, i) => pos.set(n, {x: x(order), y: y(i+1)}))
            }
        })
        svg.attr('viewBox', `0 0 ${WIDTH + margin.LEFT + margin.RIGHT} ${HEIGHT + margin.TOP + margin.BOTTOM}`).attr('class', 'graph-horizontal')
    }

    pos.forEach((p, n) => n.setAttribute('transform', `translate(${p.x},${p.y})`))

    // arrows: every node of an order connects to every node of the next order
    svg.selectAll('line.process-edge').remove()
    if(svg.select('#arrow').empty()){
        svg.append("defs").append("marker")
         .attr("id", "arrow")
         .attr("markerWidth", 10)
         .attr("markerHeight", 10)
         .attr("refX", 9)
         .attr("refY", 3)
         .attr("orient", "auto")
         .append("path")
         .attr("d", "M0,0 L0,6 L9,3 z")
         .attr("fill", "black");
    }
    for(let order = 2; order <= maxOrder; order++){
        for(const from of byOrder.get(order-1) || []){
            for(const to of byOrder.get(order) || []){
                const a = pos.get(from), b = pos.get(to)
                const [x1, y1, x2, y2] = vertical
                    ? [a.x + rw/2, a.y + rh, b.x + rw/2, b.y]
                    : [a.x + rw, a.y + rh/2, b.x, b.y + rh/2]
                svg.insert("line", ".process-node")   // keep lines under the nodes
                    .attr("class", "process-edge")
                    .attr("x1", x1).attr("y1", y1)
                    .attr("x2", x2).attr("y2", y2)
                    .attr("stroke", "black")
                    .attr("stroke-width", 2)
                    .attr("marker-end", "url(#arrow)")
            }
        }
    }
}

let layoutTimer
window.addEventListener('resize', () => {
    clearTimeout(layoutTimer)
    layoutTimer = setTimeout(layoutGraph, 150)
})

function getMaxProcessOrder(){
    let maxProcessOrder = 0
    const allProcesses = document.querySelectorAll(`[process-order]`)
    allProcesses.forEach(p=>{
        if(maxProcessOrder < +p.getAttribute('process-order'))
            maxProcessOrder = +p.getAttribute('process-order')
    })
    return maxProcessOrder
}

function areAllProcessesInCurrentOrderDone(order){
    const allProcessesInCurrentOrder = document.querySelectorAll(`[process-order='${order}']`);
    let yes = true
    allProcessesInCurrentOrder.forEach(p=>{
        if(p.querySelector('rect').getAttribute('style') !== 'stroke: limegreen;')
            yes = false
    })
return yes
}

function runSequentially(ind=1){
    const pipelineStatus = document.getElementsByClassName('pipeline-status')[0]
    const btnStop = document.getElementById('btn-stop')

    if(ind===1 && currentPipeline.approvalAtOrder)
        clearApprovalDecision(currentPipeline.pipelineId)  // a new run asks for a new decision

    if(getMaxProcessOrder() < ind){
        console.log('all done')
        const pipelineStatus = document.getElementsByClassName('pipeline-status')[0]
        pipelineStatus.textContent = 'COMPLETE'
        const btnStop = document.getElementById('btn-stop')
        btnStop.classList.add('d-none')
        const btnRerun = document.getElementById('btn-rerun')
        btnRerun.classList.remove('d-none')
        if(approvalDecision && currentApproval)
            showToast(currentApproval.toast)
        return
    }

    const allProcesses = document.querySelectorAll(`[process-order]`); //get all alloted orders that can have multiple processes running in them parallelly
    const processesInCurrentSlot = []
    allProcesses.forEach(p=>{
        if(p.getAttribute('process-order')==(ind))
            processesInCurrentSlot.push(p)
    })

        // approval step: pause here until the Project Manager decides in the approval panel
        if(isWaitingForApproval(ind)){
            for(const p of processesInCurrentSlot){
                p.querySelector('rect').style.setProperty('stroke', approvalWaitingColor, 'important')
                p.querySelector('rect').setAttribute('stroke-dasharray', '6 3')
            }
            pipelineStatus.textContent = 'WAITING FOR APPROVAL'
            openApprovalPanel()
            return
        }

        for(const p of processesInCurrentSlot){
            p.querySelector('rect').style.setProperty('stroke', 'orange', 'important')
        } 
 
        for(const p of processesInCurrentSlot){
            setTimeout(()=>{
                if(currentPipeline.pipelineId===2 && ind===2 && !chooseToRerunProcess){
                    p.querySelector('rect').style.stroke = 'red' 
                    pipelineStatus.textContent = 'ERROR' 
                    btnStop.classList.add('d-none')
                }
                else{
                    p.querySelector('rect').style.stroke = 'limegreen'
                    if(p.getAttribute('process-code') === 'email-notifier' && approvalDecision)
                        sendConfirmationEmail()
                    if(areAllProcessesInCurrentOrderDone(ind)){
                        runSequentially(ind+1)
                    }
                }
            },(2000+Math.random()*3000)) 
        }    
}

const approvalWaitingColor = '#f0a500'  // amber

function isWaitingForApproval(order){
    return currentPipeline.approvalAtOrder === order && !approvalDecision
        && new URLSearchParams(window.location.search).get('running') === 'true'
}

// called by the approval panel once the Project Manager has decided
function continueAfterApproval(){
    const order = currentPipeline.approvalAtOrder
    for(const p of document.querySelectorAll(`[process-order='${order}']`)){
        p.querySelector('rect').removeAttribute('stroke-dasharray')
        p.querySelector('rect').style.stroke = 'limegreen'
    }
    document.getElementsByClassName('pipeline-status')[0].textContent = 'RUNNING'
    runSequentially(order+1)
}

function rerunProcess(){
    const pipelineStatus = document.getElementsByClassName('pipeline-status')[0]
    const btnStop = document.getElementById('btn-stop')  
    pipelineStatus.textContent = 'RUNNING'
    btnStop.classList.remove('d-none')

    const processConfigModal = document.getElementById('process-config-modal')
    processConfigModal.close()  //close/hide the dialog popup upon rerun
    chooseToRerunProcess = true
    runSequentially(2)
}
  
function save(){
    localStorage.setItem(db_key_pipelines+currentPipeline.pipelineName+'-'+currentPipeline.pipelineId,JSON.stringify(currentPipeline))
    unsavedChanges = false
    btnSave.setAttribute("disabled", "disabled");
}


function fetchConfigOfCurrentPipeline(){
    const url = window.location.search
    parallelCounter = 0
    
    const pipeName = document.getElementById('pipeline-name') 

    currentPipeline.pipelineId = +new URLSearchParams(url).get('pipelineId')
    currentPipeline.pipelineName = new URLSearchParams(url).get('pipelineName');

    pipeName.textContent = currentPipeline.pipelineName

    const isRunning = new URLSearchParams(url).get('running')=='true'

    // pipelines defined in pipelines.json load from there, pipelines created in the UI from localStorage
    Promise.all([
        fetch(jsonPipelines).then(response=>response.json()),
        getApproval(currentPipeline.pipelineId)
    ])
    .then(([pipelines, approval]) => {
        clearSVG()

        const fromJson = pipelines.find(d=> d.pipelineId == currentPipeline.pipelineId)
        if(fromJson){
            currentPipeline.executions = fromJson.executions || []
            currentPipeline.approvalAtOrder = fromJson.approvalAtOrder
        }else{
            const saved = localStorage.getItem(db_key_pipelines+currentPipeline.pipelineName+'-'+currentPipeline.pipelineId)
            currentPipeline.executions = saved ? JSON.parse(saved).executions : []
        }
        currentApproval = currentPipeline.approvalAtOrder ? approval : null

        currentPipeline.executions.forEach(exec=>{
            selectedProcesses =  exec
            addProcess()
        })
        layoutGraph()
        renderPipelineGuide(currentPipeline.pipelineId)
        if(currentPipeline.executions.length === 0 && !isRunning)
            toggleEditorPanel(true)   // nothing to show yet: start with the editor open

        const demoHint = document.getElementById('demo-hint')
        if(demoHint && currentApproval && currentApproval.hint && !isRunning){
            demoHint.textContent = currentApproval.hint
            demoHint.classList.remove('d-none')
        }

        if(isRunning)
            runSequentially()
    })}

function getLastProcessOrder(){
    const currentProcesses = document.getElementsByClassName('process-node')

    let maxProcessOrder = 0

    for(const p of currentProcesses){
        if(p.getAttribute('process-order')>maxProcessOrder)
            maxProcessOrder = Number(p.getAttribute('process-order'))
    }

    return maxProcessOrder
}

function addProcess(isManualAdd=false) {
    let executionOrder = getLastProcessOrder()+1
    
        if(selectedProcesses.order){
            executionOrder = selectedProcesses.order
        }else{  //if no order / is new node addition, add the order property based on already present process-node count
            selectedProcesses = {order: executionOrder, process: [...selectedProcesses]}
            currentPipeline.executions.push(selectedProcesses)
        } 
    //debugger;
    if(selectedProcesses.process && selectedProcesses.process.length>1){ 
        parallelCounter = selectedProcesses.process.length  //global parallel process iterator
        const processCount = parallelCounter
        yLinearBand(processCount)
         selectedProcesses.process.forEach((p,i) => {
            queueProcess(p.name, executionOrder, parallelCounter--, p.code)
            if(isManualAdd){
                btnSave.removeAttribute("disabled");
            }
        });     
    }
    else{ 
        queueProcess(selectedProcesses.process[0].name, executionOrder, 0, selectedProcesses.process[0].code)
        if(isManualAdd){
            btnSave.removeAttribute("disabled");
        }
    }
    if(isManualAdd)
        layoutGraph()
}
 