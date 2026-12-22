import { PromptManager } from '../promptManager.js?v=20261222-prompt-groups';

function init() {
  const source = document.getElementById('customPrompt');
  const toggle = document.querySelector('.prompt-include-toggle');
  if (!source || !toggle || document.getElementById('promptRichEditor')) return;
  const editor = document.createElement('div');
  editor.id = 'promptRichEditor';
  editor.contentEditable = 'true';
  editor.setAttribute('role', 'textbox');
  editor.setAttribute('aria-label', 'Tilpasset prompt – tekst med formatering');
  editor.setAttribute('aria-multiline', 'true');
  editor.spellcheck = true;
  source.after(editor);
  source.style.setProperty('display', 'none', 'important');
  const toolbar = document.createElement('span');
  toolbar.className = 'nj-prompt-format';
  toolbar.setAttribute('role', 'group');
  toolbar.setAttribute('aria-label', 'Formater markert prompttekst');
  toggle.before(toolbar);
  const slot = () => document.getElementById('promptSlot')?.value || '1';
  const value = () => window.__getVisibleCustomPromptValue?.() ?? source.value;
  let syncing = false;
  function render() {
    if (syncing) return;
    const text = value();
    const format = PromptManager.validateFormatting(PromptManager.getPromptFormatting(slot()), text);
    const cuts = [...new Set([0, text.length, ...format.ranges.flatMap(r => [r.start, r.end])])].sort((a,b)=>a-b);
    const fragment = document.createDocumentFragment();
    for (let i=0; i<cuts.length-1; i++) {
      const start=cuts[i], end=cuts[i+1];
      const active=format.ranges.filter(r=>r.start<=start && r.end>=end);
      let node=document.createTextNode(text.slice(start,end));
      if(active.some(r=>r.underline)){const u=document.createElement('u');u.append(node);node=u;}
      if(active.some(r=>r.bold)){const b=document.createElement('b');b.append(node);node=b;}
      fragment.append(node);
    }
    editor.replaceChildren(fragment);
  }
  function save() {
    let text=''; const ranges=[];
    function visit(node, bold=false, underline=false) {
      if(node.nodeType===3){const start=text.length;text+=node.textContent;if(text.length>start&&(bold||underline))ranges.push({start,end:text.length,bold,underline});return;}
      if(node.nodeType!==1)return;
      if(node.tagName==='BR'){text+='\n';return;}
      const style=node.style;
      bold ||= ['B','STRONG'].includes(node.tagName) || ['bold','700'].includes(style.fontWeight);
      underline ||= node.tagName==='U' || style.textDecoration.includes('underline');
      if(['DIV','P'].includes(node.tagName) && node!==editor && text && !text.endsWith('\n'))text+='\n';
      for(const child of node.childNodes)visit(child,bold,underline);
    }
    visit(editor);
    syncing=true;
    source.value=text;
    source.dispatchEvent(new Event('input',{bubbles:true}));
    PromptManager.setPromptFormatting(slot(),{text,ranges});
    syncing=false;
    updateButtons();
  }
  function updateButtons() {
    for(const button of toolbar.children)button.setAttribute('aria-pressed',String(document.queryCommandState(button.dataset.command)));
  }
  function apply(command) {
    const selection=window.getSelection();
    if(!selection?.rangeCount || !editor.contains(selection.anchorNode) || !editor.contains(selection.focusNode)){
      editor.focus();return;
    }
    editor.focus();
    document.execCommand(command,false);
    save();
  }
  for(const [command,label,glyph] of [['bold','Fet skrift','B'],['underline','Understreking','_']]){
    const button=document.createElement('button');button.type='button';button.textContent=glyph;
    button.dataset.command=command;button.title=label+' – marker teksten først';button.setAttribute('aria-label',label);button.setAttribute('aria-pressed','false');
    button.addEventListener('mousedown',e=>e.preventDefault());
    button.addEventListener('click',()=>apply(command));toolbar.append(button);
  }
  editor.addEventListener('input',save);
  editor.addEventListener('beforeinput',e=>{
    if(['insertParagraph','insertLineBreak'].includes(e.inputType)){e.preventDefault();document.execCommand('insertText',false,'\n');}
  });
  editor.addEventListener('paste',e=>{e.preventDefault();document.execCommand('insertText',false,e.clipboardData.getData('text/plain'));});
  editor.addEventListener('drop',e=>e.preventDefault());
  editor.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&['b','u'].includes(e.key.toLowerCase())){e.preventDefault();apply(e.key.toLowerCase()==='b'?'bold':'underline');}});
  document.addEventListener('selectionchange',()=>{if(editor.contains(window.getSelection()?.anchorNode))updateButtons();});
  source.addEventListener('input',render);
  document.getElementById('clearPromptButton')?.addEventListener('click',()=>queueMicrotask(render));
  window.addEventListener('mini-hub:prompt-ui-refresh',render);
  render();
}
if(document.readyState==='complete')init();else window.addEventListener('load',init,{once:true});

