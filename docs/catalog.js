'use strict';
const topics=['All','How AI works','Reality checks','Everyday AI'];
const refs={
  llm:['Google · How language models work','https://developers.google.com/machine-learning/crash-course/llm'],
  temp:['Hugging Face · Temperature','https://huggingface.co/docs/transformers/internal/generation_utils#transformers.TemperatureLogitsWarper'],
  accuracy:['OpenAI · Why language models hallucinate','https://openai.com/index/why-language-models-hallucinate/'],
  map:['Google · Embeddings','https://developers.google.com/machine-learning/crash-course/embeddings'],
  tools:['OpenAI · Function calling','https://developers.openai.com/api/docs/guides/function-calling'],
  memory:['OpenAI · Memory in ChatGPT','https://help.openai.com/en/articles/8590148-memory-in-chatgpt'],
  train:['Google · Fine-tuning and prompting','https://developers.google.com/machine-learning/crash-course/llm/tuning'],
  search:['Anthropic · Web search announcement','https://claude.com/resources/articles/web-search'],
  past:['OpenAI · April 2025 memory update','https://openai.com/index/memory-and-new-controls-for-chatgpt/'],
  file:['Google · File uploads in Gemini Advanced','https://blog.google/products-and-platforms/products/gemini/google-gemini-update-may-2024/']
};
const missions=[
 {id:'predict',title:'The prediction game',topic:1,time:3,teaser:'Teach a tiny model new examples and watch the odds change.',
  takeaway:'You made gold more likely, but the model could still pick blue or pink. Many language models also choose among possible next pieces of text, called tokens.',
  variable:'Here, each ending is one whole word. Real tokens can be parts of words or punctuation, too. Modern language models learn patterns by adjusting internal numbers called weights. Each new token becomes part of the next prediction.',
  sources:['llm','temp']},
 {id:'context',title:'Context is everything',topic:1,time:2,teaser:'Can a canoe change how AI reads the word “bank”?',
  takeaway:'The sentence stayed the same. The canoe made a riverbank more likely. Changing the context, or information available for a reply, can change the answer without retraining the model.',
  variable:'Apps can include different amounts of history, summarize old messages or retrieve relevant bits. Even a visible clue can be overlooked.',
  sources:['llm','memory'],probe:'past'},
 {id:'proof',title:'Spot the hallucination',topic:2,time:2,teaser:'Catch a mistake before a team email goes out.',
  takeaway:'A hallucination is a plausible-sounding error or invention. A detail missing from your source is unverified, even if it happens to be true elsewhere.',
  variable:'Access to better sources can help. Check whether each claim follows from the cited passage, even when an answer comes with links.',
  sources:['accuracy'],probe:'file',
  template:'Using only [source text], check [claim]. Label it supported, contradicted or unknown. Quote the exact evidence and leave gaps open.'},
 {id:'map',title:'A map of meaning',topic:1,time:3,teaser:'See how a $5 limit changes what an app recommends for tonight.',
  takeaway:'Two numbers placed each activity on the map. An embedding works much like this. It represents an item with a list of numbers so a system can find similar items. Your price limit was a separate rule.',
  variable:'We chose two coordinates by hand. Real embeddings are often learned vectors with hundreds or thousands of numbers. The model, distance measure and data all shape the results.',
  sources:['map']},
 {id:'tools',title:'Did AI really do it?',topic:2,time:2,teaser:'Check whether your pottery class is booked and paid for.',
  takeaway:'The app sent the request, but the first reply only put you on a waiting list. An AI tool can run successfully while your goal is still unfinished. Check the service’s final record.',
  variable:'The same model can have different tools, permissions and approval steps in different apps. Check the actual service before relying on an important action.',
  sources:['tools'],probe:'search'},
 {id:'memory',title:'How did it remember?',topic:2,time:2,teaser:'Trace a favorite color through two chats and a training experiment.',
  takeaway:'The app could supply “teal” from a message or a saved preference. Only fine-tuning changed the model’s weights in this experiment. Seeing the word in a reply alone can’t tell you how it got there.',
  variable:'Memory controls, retention and use for training vary across services. Check the current settings and policies for your account.',
  sources:['memory','train'],probe:'past'},
 ...daily.map((m,i)=>({...m,topic:3,time:3,sources:['train'],variable:[
  'Another model might swap ingredients or misjudge cooking time. Compare its output with what you have and use your judgment at the stove.',
  'A different assistant may infer a different tone. Read the draft once for promises, names and dates before you send it.',
  'The schedule can change between runs. Add up the minutes and check that the priorities still match yours.'
 ][i]}))
].sort((a,b)=>a.topic-b.topic);
const byID=id=>missions.find(m=>m.id===id);
const tones={predict:'#c1a4ff',context:'#5cdecf',proof:'#ffb474',map:'#88c5ff',tools:'#ff9ac1',memory:'#6fe3ce',dinner:'#ffb279',email:'#d4aaff',plan:'#93c5ff'};
const paths={
 sound:'<path d="M11 5 6 9H3v6h3l5 4zM15 9a4 4 0 0 1 0 6M18 5a9 9 0 0 1 0 14"/>',
 mute:'<path d="M11 5 6 9H3v6h3l5 4zM16 10l5 5m0-5-5 5"/>',
 play:'<path d="M6 4.6v14.8c0 1 1 1.5 1.9 1l12-7.4c.8-.5.8-1.5 0-2l-12-7.4c-.9-.5-1.9 0-1.9 1Z" fill="currentColor" stroke="none"/>',
 mark:'<path d="M5 5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-7-4.6L5 21z"/>',
 done:'<path d="m5 12 4.4 4.4L19 6.8"/>',
 time:'<circle cx="12" cy="12" r="9"/><path d="M12 6.8V12l3.6 1.8"/>',
 close:'<path d="m6 6 12 12M18 6 6 18"/>',
 plus:'<path d="M5 12h14M12 5v14"/>',minus:'<path d="M5 12h14"/>',
 dice:'<g transform="rotate(13 12 12)"><rect x="3.4" y="3.4" width="17.2" height="17.2" rx="4.4"/><path d="M8 8h.1M8 16h.1M16 8h.1M12 12h.1M16 16h.1" stroke-width="2.8"/></g>',
 spark:'<path fill="currentColor" stroke="none" d="M10 1Q10 12 0 13q10 1 10 11 1-10 11-11Q11 12 10 1ZM19 0q0 4-4.5 5Q19 5 19 10q.5-5 5-5-4.5-1-5-5Z"/>',
 star:'<path fill="currentColor" stroke="none" d="M12 0Q13 11 24 12 13 13 12 24 11 13 0 12 11 11 12 0"/>',
 planet:'<ellipse cx="12" cy="12" rx="11" ry="4.5" transform="rotate(-38 12 12)"/><circle cx="12" cy="12" r="7"/>',
 lens:'<circle cx="10.5" cy="10.5" r="6.8"/><path d="m16 16 5 5M7.6 10.4l2 2 3.5-3.5"/>',
 case:'<rect x="3" y="7" width="18" height="14" rx="3"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12q9 4 18 0M12 12v3"/>',
 copy:'<rect x="8" y="8" width="13" height="13" rx="3"/><path d="M15 8V6a3 3 0 0 0-3-3H6a3 3 0 0 0-3 3v6a3 3 0 0 0 3 3h2"/>',
 bin:'<path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/>',
 book:'<path d="M12 6Q8 3 2 5v14q5-2 10 1 5-3 10-1V5q-6-2-10 1v14"/>',
 check:'<circle cx="12" cy="12" r="9.5"/><path d="m8 12 2.5 2.5L16 9"/>',
 target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
 lab:'<path d="M8 3h8M10 3v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3M8 14h8"/>',
 file:'<path d="M6 3h8l5 5v13H5V3zM14 3v6h5M9 13h6M9 17h4"/>',
 search:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
 past:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8m0-5v5h5m4-1v5l3 2"/>'
};
const ico=(k,n=20)=>`<svg class="ic i-${k}" width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[k]}</svg>`;
