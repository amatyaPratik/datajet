/**
 * Plain-language guide under the pipeline graph, from pipeline-guides.json (keyed by pipelineId).
 * Hovering or focusing a stage or tool highlights its boxes in the graph.
 */
const pipelineGuidesURL = new URL('pipeline-guides.json', document.currentScript.src).href

function stepLabel(code){
    const node = document.querySelector(`.process-node[process-code="${code}"] foreignObject div`)
    return node ? node.textContent : code
}

function stepChipsHTML(steps){
    if(steps === 'all') return '<span class="guide-chip">every box</span>'
    return steps.map(code => `<span class="guide-chip">${escapeHtml(stepLabel(code))}</span>`).join('')
}

function highlightSteps(steps, on){
    document.querySelectorAll('.process-node').forEach(n => {
        const match = steps === 'all' || steps.includes(n.getAttribute('process-code'))
        n.classList.toggle('guide-highlight', on && match)
    })
}

function renderPipelineGuide(pipelineId){
    const section = document.getElementById('pipeline-guide')
    if(!section) return

    fetch(pipelineGuidesURL)
        .then(response => response.json())
        .then(guides => {
            const guide = guides[pipelineId]
            if(!guide) return

            const highlightables = []   // [element html id, steps]
            const stage = (s, i) => {
                highlightables.push(['guide-stage-'+i, s.steps])
                return `
                <li class="guide-stage" id="guide-stage-${i}" tabindex="0">
                    <div class="guide-stage-head"><span class="guide-stage-icon"><i class="${s.icon}"></i></span> <span class="guide-stage-no">${i+1}</span> ${escapeHtml(s.name)}</div>
                    <p>${escapeHtml(s.text)}</p>
                    <div>${stepChipsHTML(s.steps)}</div>
                </li>`
            }
            // tools float on a wavy "data line"; each one bobs slightly out of step with its neighbours
            const tool = (t, i) => {
                highlightables.push(['guide-tool-'+i, t.steps])
                return `
                <li class="guide-tool" id="guide-tool-${i}" tabindex="0" style="--tool-color:${escapeHtml(t.color || '#0c66e4')}; --float-delay:${(-i * 0.7).toFixed(1)}s">
                    <span class="guide-tool-orb"><i class="${t.icon}"></i></span>
                    <b>${escapeHtml(t.tool)}</b>
                    <small>${escapeHtml(t.role)}</small>
                </li>`
            }
            const wave = `
                <svg class="guide-tools-wave" viewBox="0 0 1200 40" preserveAspectRatio="none" aria-hidden="true">
                    <path class="wave-base" d="M0 20 C 100 0, 200 0, 300 20 S 500 40, 600 20 S 800 0, 900 20 S 1100 40, 1200 20"/>
                    <path class="wave-flow" d="M0 20 C 100 0, 200 0, 300 20 S 500 40, 600 20 S 800 0, 900 20 S 1100 40, 1200 20"/>
                </svg>`
            const list = items => `<ul class="guide-icon-list">${items.map(p => `<li><i class="${p.icon}"></i><span>${escapeHtml(p.text)}</span></li>`).join('')}</ul>`

            section.innerHTML = `
                <h4>${escapeHtml(guide.title)}</h4>
                <p class="guide-summary">${escapeHtml(guide.summary)}</p>

                <h6>The problem today</h6>
                <div class="guide-problems">
                    ${guide.problems.map(p => `
                    <div class="guide-problem"><i class="${p.icon}"></i><div><b>${escapeHtml(p.title)}</b> ${escapeHtml(p.text)}</div></div>`).join('')}
                </div>

                <h6>How it works <span class="small text-muted font-weight-normal">(point at a stage to see its boxes in the graph)</span></h6>
                <ol class="guide-stages">${guide.stages.map(stage).join('')}</ol>

                <div class="guide-more-cards">
                    <details class="guide-more">
                        <summary><i class="fa-solid fa-user-shield"></i> People stay in control</summary>
                        ${list(guide.control)}
                    </details>
                    <details class="guide-more">
                        <summary><i class="fa-solid fa-chart-line"></i> What it brings</summary>
                        ${list(guide.benefits)}
                    </details>
                </div>

                <h6>How it could fit tools we already use</h6>
                <p class="mb-1">${escapeHtml(guide.toolsIntro)} <span class="small text-muted">(point at a tool to see its boxes)</span></p>
                <div class="guide-tools-bar">
                    ${wave}
                    <ul class="guide-tools">${guide.tools.map(tool).join('')}</ul>
                </div>

                <h6><i class="fa-solid fa-flag-checkered"></i> Possible next step</h6>
                <p>${escapeHtml(guide.nextStep)}</p>
                <p class="small text-muted mb-0">${escapeHtml(guide.note)}</p>`

            highlightables.forEach(([id, steps]) => {
                const el = document.getElementById(id)
                const on = () => highlightSteps(steps, true)
                const off = () => highlightSteps(steps, false)
                el.addEventListener('mouseenter', on)
                el.addEventListener('mouseleave', off)
                el.addEventListener('focus', on)
                el.addEventListener('blur', off)
            })

            section.classList.remove('d-none')
            const guideLink = document.getElementById('guide-link')
            if(guideLink) guideLink.classList.remove('d-none')
        })
        .catch(error => console.error('Error loading pipeline guide:', error))
}
