<script lang="ts">
 import {onMount,onDestroy} from 'svelte';
 import type {Editor} from '@tiptap/core';
 import {t} from '../lib/i18n';

 export let editor:Editor;
 export let enabled=true;

 const languages=[
  ['', '纯文本'],
  ['javascript', 'JavaScript'],
  ['typescript', 'TypeScript'],
  ['html', 'HTML'],
  ['css', 'CSS'],
  ['json', 'JSON'],
  ['bash', 'Bash'],
  ['python', 'Python'],
  ['rust', 'Rust'],
  ['go', 'Go'],
  ['java', 'Java'],
  ['sql', 'SQL'],
  ['yaml', 'YAML'],
  ['markdown', 'Markdown'],
  ['c', 'C'],
  ['cpp', 'C++'],
  ['csharp', 'C#'],
  ['php', 'PHP'],
  ['ruby', 'Ruby'],
  ['swift', 'Swift'],
  ['kotlin', 'Kotlin']
 ] as const;

 let box:HTMLDivElement;
 let visible=false;
 let language='';
 let left=0;
 let top=0;
 let below=false;

 function refresh(){
  if(!enabled||!editor.isEditable||!editor.isActive('codeBlock')){
   visible=false;
   return;
  }
  language=String(editor.getAttributes('codeBlock').language??'');
  position();
 }

 function position(){
  if(!editor.isEditable)return;
  let start;
  try{start=editor.view.coordsAtPos(editor.state.selection.from);}
  catch{visible=false;return;}
  const width=box?.offsetWidth||220;
  const height=box?.offsetHeight||40;
  left=Math.min(Math.max(start.left,width/2+10),window.innerWidth-width/2-10);
  below=start.top<height+18;
  top=below?start.bottom+8:start.top-8;
  visible=true;
 }

 function apply(value:string){
  language=value;
  editor.chain().focus().updateAttributes('codeBlock',{language:value||null}).run();
 }

 onMount(()=>{
  editor.on('selectionUpdate',refresh);
  editor.on('transaction',refresh);
  window.addEventListener('scroll',position,true);
  window.addEventListener('resize',position);
  refresh();
 });
 onDestroy(()=>{
  editor.off('selectionUpdate',refresh);
  editor.off('transaction',refresh);
  window.removeEventListener('scroll',position,true);
  window.removeEventListener('resize',position);
 });
</script>

{#if visible}
<div bind:this={box} class="editor-code-tools" class:below style={`left:${left}px;top:${top}px`} role="group" aria-label={$t("代码语言")}>
 <span class="editor-code-label">{$t("代码语言")}</span>
 <select value={language} onchange={(e)=>apply((e.currentTarget as HTMLSelectElement).value)} aria-label={$t("代码语言")}>
  {#each languages as [value, label]}
   <option {value}>{label==='纯文本'?$t('纯文本'):label}</option>
  {/each}
 </select>
</div>
{/if}

<style>
 .editor-code-tools{position:fixed;z-index:70;display:flex;align-items:center;gap:8px;padding:5px 8px;border:1px solid var(--color-rule);border-radius:8px;background:var(--color-panel);box-shadow:0 8px 28px var(--color-shadow);transform:translate(-50%,-100%)}
 .editor-code-tools.below{transform:translate(-50%,0)}
 .editor-code-label{color:var(--color-secondary);font-size:var(--text-caption);white-space:nowrap}
 .editor-code-tools select{height:26px;padding:0 6px;border:1px solid var(--color-rule);border-radius:6px;background:var(--color-paper);color:var(--color-ink);font:inherit;font-size:var(--text-ui)}
 .editor-code-tools select:focus-visible{outline:2px solid var(--color-focus);outline-offset:1px}
</style>
