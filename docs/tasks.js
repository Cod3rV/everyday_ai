'use strict';

// The learner changes a draft in Inbox rescue and a schedule in Clear the clutter.
// Only the selected controls are saved. All example replies are written locally.
const mailOpenings = {
  warm: 'Thanks for inviting me to lead Friday’s workshop, Jo!',
  formal: 'Thank you for inviting me to lead Friday’s workshop, Jo.'
};
const mailParts = ['Thanks for reaching out, Jo!', 'Let me check my calendar and get back to you.'];
const planItems = [
  {key:'desk',   label:'Clear the desk',  min: 5},
  {key:'coffee', label:'Make coffee',     min: 5},
  {key:'agenda', label:'Send the agenda', min:10},
  {key:'photos', label:'Sort photos',     min:20}
];
const planWindow = 30, planReserve = 10, planBudget = planWindow - planReserve;
const planToday = planItems.filter(item => item.key !== 'photos');

function tasksAct(t,id,action,value) {
  const m = t.memo ??= {};
  if (id === 'email') {
    if (action === 'spot') m.spot = value;
    if (action === 'mail' && value === 'decline') m.decline = !m.decline;
    if (action === 'mail' && value === 'follow') m.follow = !(m.follow ?? true);
    if (action === 'tone' && (value === 'warm' || value === 'formal')) m.tone = value;
    return;
  }
  if (action === 'task' && planItems.some(item => item.key === value)) {
    const chosen = new Set(Array.isArray(m.chosen) ? m.chosen : []);
    if (chosen.has(value)) chosen.delete(value);
    else chosen.add(value);
    m.chosen = [...chosen];
  }
  if (action === 'first' && planToday.some(item => item.key === value)) m.first = value;
  if (action === 'adjust') m.prep = Math.max(0,Math.min(planWindow,prepEstimate(m) + (value === 'less' ? -5 : 5)));
}

function prepEstimate(m) {
  return Number.isInteger(m.prep) && m.prep >= 0 && m.prep <= planWindow ? m.prep : 15;
}

function planRows(first) {
  const sorted = [...planToday].sort((a,b) => Number(b.key === first) - Number(a.key === first));
  let end = 0;
  return sorted.map(item => {
    const start = end;
    end += item.min;
    return {...item, time:start + '–' + end + ' min'};
  });
}

function planPrompt(first,highlight=false) {
  const rows=planRows(first);
  const tasks=rows.map(r=>r.label+' ('+r.min+' min)');
  const priority=tasks[0]+' first.';
  return 'Plan the 30 minutes before my call. '+(highlight?'<span class="ink-change">'+priority+'</span>':priority)+' Then '+tasks[1].toLowerCase()+' and '+tasks[2].toLowerCase()+'. Reserve the last 10 minutes for prep. Defer sorting photos (20 min). Show time blocks and deferred tasks.';
}

function tasksResult(t,id) {
  const m = t.memo || {};
  if (id === 'email') {
    const formal = m.tone === 'formal';
    return {
      prompt:'Decline Jo’s invitation to lead Friday’s workshop because I’m already booked. Don’t suggest another date or promise a follow-up. Write two ' + (formal ? 'formal' : 'warm') + ' sentences and thank Jo first.',
      reply:formal ? mailOpenings.formal + ' I have a prior commitment that day, so I must decline.' : mailOpenings.warm + ' I’m already booked that day, so I can’t lead it.',
      headline:'A clear, kind no.'
    };
  }
  const lines = planRows('agenda').map(row => row.time + ' · ' + row.label);
  return {
    prompt:planPrompt('agenda'),
    reply:[...lines,'20–30 min · Prepare for the call','','For later · Sort photos (20 min)'].join('\n'),
    headline:'Ten minutes to prepare.'
  };
}

function tasksScene(t,id) {
  const m = t.memo || {};
  if (id === 'email') return mailScene(t,m);
  if (t.step === 0) return budgetScene(m);
  if (t.step === 1) return priorityScene(m);
  return auditScene(m);
}

function mailDraft(content) {
  return `<div class="sheetlet mail-paper">
    <div class="caption mail-header"><span>Sample AI draft</span><span>To Jo</span></div>
    <div class="mail-content" aria-live="polite">${content}</div></div>`;
}

function mailSwitch(key,label,on) {
  return `<button type="button" data-lab="mail" data-value="${key}" class="pick mail-switch" aria-pressed="${on}">
    <span>${label}</span><span class="mail-state" aria-hidden="true">${on?'On':'Off'}<i></i></span>
  </button>`;
}

function mailScene(t,m) {
  if (t.step === 0) {
    const ready = m.spot === 'promise';
    const lines = ['thanks','promise'].map((key,i) =>
      `<button type="button" class="mail-line" data-lab="spot" data-value="${key}" aria-pressed="${m.spot===key}">${mailParts[i]}</button>`
    );
    return {
      title:'Which words promise a follow-up?',
      context:'Jo asked you to lead Friday’s workshop. You’re already booked and can’t commit to another date.',
      html:mailDraft(lines.join(' ')),
      feedback:ready ? '“Get back to you” gives Jo a reason to expect another message.' : m.spot ? 'A thank-you is just an acknowledgment. Which sentence commits you to doing something later?' : '',
      retry:!!m.spot && !ready, ready, next:'Edit the draft'
    };
  }
  if (t.step === 1) {
    const decline = !!m.decline, follow = m.follow ?? true;
    const ready = decline && !follow;
    const line = decline
      ? 'I can’t lead Friday’s workshop' + (follow ? ', but I’ll get back to you about next week.' : ' because I’m already booked.')
      : follow ? mailParts[1] : 'Friday is looking busy for me.';
    const changed = decline || !follow;
    return {
      title:'Decline without promising another reply',
      html:mailDraft(`${mailParts[0]} <span class="${changed?'ink-change':'mail-original'}">${line}</span>`) +
        `<div class="mail-instructions" role="group" aria-label="Instructions for the AI">
          <div class="caption">Instructions for the AI</div>
          ${mailSwitch('decline','Decline the invitation',decline)}
          ${mailSwitch('follow','Promise a follow-up',follow)}
        </div>`,
      feedback:ready ? 'Jo gets a clear answer without a new commitment.' :
        decline ? 'You declined Friday, but Jo still expects a message about next week.' :
        !follow ? 'The promise is gone. Jo still needs a yes or no.' : '',
      retry:changed && !ready, ready, next:'Choose the tone'
    };
  }
  const ready = m.tone === 'warm' || m.tone === 'formal';
  const result = tasksResult(t,'email');
  const tone = m.tone === 'formal' ? 'formal' : 'warm';
  const instruction = ready ? result.prompt.replace('two '+tone+' sentences','two <span class="ink-change">'+tone+'</span> sentences') : 'Decline Jo’s invitation to lead Friday’s workshop because I’m already booked. Don’t suggest another date or promise a follow-up. Write two sentences and thank Jo first.';
  return {
    title:'Which tone sounds more like you?',
    html:`<div class="sheetlet"><div class="caption">Your prompt</div>${instruction}</div>
      <div class="picks" role="group" aria-label="Tone">
        <button type="button" class="pick" data-lab="tone" data-value="warm" aria-pressed="${m.tone==='warm'}">Warm</button>
        <button type="button" class="pick" data-lab="tone" data-value="formal" aria-pressed="${m.tone==='formal'}">Formal</button>
      </div>` + mailDraft(ready ? result.reply : mailParts[0] + ' I can’t lead Friday’s workshop because I’m already booked.'),
    feedback:ready ? (tone==='warm' ? 'A personal thank-you softens the refusal.' : 'A formal thank-you keeps the reply professional.')+' Your decision stays the same.' : '',
    ready
  };
}

function budgetScene(m) {
  const chosen = planItems.filter(item => Array.isArray(m.chosen) && m.chosen.includes(item.key));
  const used = chosen.reduce((sum,item) => sum+item.min,0), left = planBudget-used;
  const ready = chosen.length === 3 && left === 0, over = left < 0;
  const bars = Array.from({length:planWindow/5},(_,i) => {
    const state = i*5 < planBudget ? (i*5 < used ? 'busy' : 'open') : (i*5 < used ? 'spill' : 'held');
    return `<i class="plan-${state}"></i>`;
  }).join('');
  const choices = planItems.map(item => {
    const on = chosen.includes(item);
    return `<button type="button" class="pick plan-choice" data-lab="task" data-value="${item.key}" aria-pressed="${on}">
      <span class="plan-check" aria-hidden="true">${on?'✓':''}</span>
      <span>${item.label}</span><span class="plan-min">${item.min} min</span>
    </button>`;
  }).join('');
  let feedback = '';
  if (ready) feedback = 'The three tasks fit in 20 minutes. Sorting photos can wait until after the call.';
  else if (over) feedback = 'You’re '+(-left)+' minutes over the task budget. Which single task takes the longest?';
  else if (left===0) feedback = 'Sorting photos alone uses all 20 minutes. Try the shorter tasks together.';
  return {
    title:'Fit three tasks before your call',
    context:'You want AI to plan the next 30 minutes. Save the last 10 for call prep.',
    html:`<div class="sheetlet plan-clock">
        <div class="plan-totals" role="status" aria-atomic="true"><b>${used} of ${planBudget} min used</b><span class="${over?'plan-excess':''}">${over?(-left)+' min over':left+' min left'}</span></div>
        <div class="plan-track" aria-hidden="true">${bars}</div>
        <div class="plan-legend" aria-hidden="true"><span>Tasks · 20 min</span><span>Prep · 10 min</span></div>
      </div>
      <div class="plan-choices" role="group" aria-label="Tasks to include">${choices}</div>`,
    feedback, retry:over || (left===0 && !ready), ready, next:'Set the priority'
  };
}

function priorityScene(m) {
  const rows = planRows(m.first);
  const ready = m.first === 'agenda';
  const list = rows.map(item => {
    const selected = item.key === m.first;
    return `<button type="button" data-lab="first" data-value="${item.key}" class="pick plan-row" aria-pressed="${selected}">
      <span class="plan-time">${item.time}</span><span class="plan-name">${item.label}</span>
      <span class="plan-pin">${selected?'Pinned first':'Pin first'}</span>
    </button>`;
  }).join('');
  return {
    title:'What should the AI schedule first?',
    context:'Your team needs the agenda to prepare. The first AI draft put the shortest tasks first.',
    html:`<div class="stacked-picks plan-order" role="group" aria-label="Pin a task to the start of the schedule">${list}</div>`+
      (m.first ? `<div class="sheetlet"><div class="caption">Your prompt</div>${planPrompt(m.first,true)}</div>` : ''),
    feedback:ready ? 'Naming the priority makes it clear that your team comes first.' :
      m.first ? 'Your teammates would still be waiting. Which task lets them get started?' : '',
    ready, retry:!!m.first && !ready, next:'Check the math'
  };
}

function auditScene(m) {
  const estimate = prepEstimate(m), touched = m.prep != null;
  const rows = planRows('agenda');
  const ready = estimate === planReserve;
  const total = planBudget + estimate;
  const hint = total > planWindow ? 'That would put you '+(total-planWindow)+' minutes into the call.' : 'That leaves '+(planWindow-total)+' minutes unaccounted for.';
  const html = rows.map(item => `<div class="plan-row"><span class="plan-time">${item.time}</span><span class="plan-name">${item.label}</span><span class="plan-min">${item.min} min</span></div>`).join('');
  return {
    title:'How much prep time actually fits?',
    context:'You asked for 10 minutes of prep in a 30-minute plan. Check the AI’s total and fix the draft.',
    html:`<div class="sheetlet plan-audit"><div class="caption">${touched?'Your edit':'Sample AI plan'} · ${total} of ${planWindow} min</div>${html}
      <div class="plan-correct" role="group" aria-label="Adjust prep time">
        <b>Prep time</b><div class="plan-stepper">
          <button type="button" data-lab="adjust" data-value="less" aria-label="Remove 5 minutes" ${estimate===0?'disabled':''}>−</button>
          <span role="status" aria-atomic="true">${estimate} min</span>
          <button type="button" data-lab="adjust" data-value="more" aria-label="Add 5 minutes" ${estimate===planWindow?'disabled':''}>+</button>
        </div>
      </div></div>`,
    feedback:ready ? 'The draft ran 5 minutes over. Your edit leaves 20 minutes for tasks and 10 for prep. Even a specific request needs a math check.' : touched ? hint : '',
    retry:touched && !ready, ready
  };
}
