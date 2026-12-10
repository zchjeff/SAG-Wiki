<script lang="ts">
 import {onMount,onDestroy,tick} from 'svelte';
 import {Button} from 'bits-ui';
 import type {Editor} from '@tiptap/core';
 import {NodeSelection} from '@tiptap/pm/state';
 import {t} from '../lib/i18n';
 import {renderMathHtml} from '../lib/math';
 import {editorIcon} from '../lib/editor-icons';

 export let editor:Editor;

 let insertOpen=false;
 let tex='';
 let area:HTMLTextAreaElement;
 let wasOpen=false;

 let editVisible=false;
 let editPos=0;
 let editTex='';
 let editArea:HTMLTextAreaElement;
 let panel:HTMLDivElement;
 let left=0;
 let top=0;
 let focusedFor=-1;

 $:preview=tex.trim()?renderMathHtml(tex.trim(),false):'';
 $:editPreview=editTex.trim()?renderMathHtml(editTex.trim(),false):'';

 $:if(insertOpen!==wasOpen){
  wasOpen=insertOpen;
  if(insertOpen){
   const {from,to}=editor.state.selection;
   const selected=from===to?'':editor.state.doc.textBetween(from,to,' ');
   tex=selected.length<=200?!selected.includes('\n')?selected:selected.trim():'';
   void tick().then(()=>area?.focus());
  }
 }

 function insert(display:boolean){
  const value=tex.trim();
  if(!value)return;
  editor.chain().focus().insertContent(display?{type:'blockMath',attrs:{tex:value}}:{type:'inlineMath',attrs:{tex:value}}).run();
  insertOpen=false;
  tex='';
 }

 function refresh(){
  if(!editor.isEditable){
   editVisible=false;
   focusedFor=-1;
   return;
  }
  const selection=editor.state.selection;
  if(!(selection instanceof NodeSelection)||!['inlineMath','blockMath'].includes(selection.node.type.name)){
   editVisible=false;
   focusedFor=-1;
   return;
  }
  editPos=selection.from;
  editTex=String(selection.node.attrs.tex??'');
  const dom=editor.view.nodeDOM(editPos);
  if(!(dom instanceof HTMLElement)){
   editVisible=false;
   focusedFor=-1;
   return;
  }
  const rect=dom.getBoundingClientRect();
  if(!rect.width&&!rect.height){
   editVisible=false;
   focusedFor=-1;
   return;
  }
  const width=panel?.offsetWidth||320;
  const height=panel?.offsetHeight||168;
  left=Math.min(Math.max(rect.left+rect.width/2-width/2,8),Math.max(8,window.innerWidth-width-8));
  top=rect.top<height+16?rect.bottom+8:Math.max(8,rect.top-height-8);
  editVisible=true;
  if(focusedFor!==editPos){
   focusedFor=editPos;
   void tick().then(()=>editArea?.focus());
  }
 }

 function update(){
  const value=editTex.trim();
  const current=editor.state.doc.nodeAt(editPos);
  if(!value||!current||!['inlineMath','blockMath'].includes(current.type.name))return;
  editor.chain().command(({tr})=>{
   tr.setNodeMarkup(editPos,undefined,{tex:value});
   return true;
  }).run();
 }

 function remove(){
  editor.chain().focus().deleteSelection().run();
  editVisible=false;
 }

 function closeEdit(){
  editVisible=false;
  if(editor.isEditable)editor.commands.focus();
 }

 function insertKeydown(event:KeyboardEvent){
  if(event.key==='Escape'){event.preventDefault();insertOpen=false;}
  else if(event.key==='Enter'&&(event.metaKey||event.ctrlKey)){event.preventDefault();insert(false);}
 }

 function editKeydown(event:KeyboardEvent){
  if(event.key==='Escape'){event.preventDefault();closeEdit();}
  else if(event.key==='Enter'&&(event.metaKey||event.ctrlKey)){event.preventDefault();update();}
 }

 onMount(()=>{
  editor.on('selectionUpdate',refresh);
  editor.on('transaction',refresh);
  window.addEventListener('scroll',refresh,true);
  window.addEventListener('resize',refresh);
  refresh();
 });
 onDestroy(()=>{
  editor.off('selectionUpdate',refresh);
  editor.off('transaction',refresh);
  window.removeEventListener('scroll',refresh,true);
  window.removeEventListener('resize',refresh);
 });
</script>

<span class="editor-math-anchor">
 <Button.Root type="button" title={$t("数学公式")} aria-label={$t("数学公式")} aria-expanded={insertOpen} onmousedown={(e:MouseEvent)=>e.preventDefault()} onclick={()=>insertOpen=!insertOpen}>{@html editorIcon('math')}</Button.Root>
 {#if insertOpen}
 <div class="editor-math-popover" role="dialog" tabindex="-1" aria-label={$t("数学公式")} onkeydown={insertKeydown}>
  <textarea bind:this={area} bind:value={tex} rows={3} spellcheck="false" placeholder={$t("输入 TeX 公式")} aria-label={$t("公式内容")}></textarea>
  <div class="editor-math-preview" class:empty={!preview} aria-label={$t("公式预览")}>
   {#if preview}{@html preview}{:else}<small>{$t("输入 TeX 公式")}</small>{/if}
  </div>
  <div class="editor-math-actions">
   <Button.Root type="button" disabled={!preview} onclick={()=>insert(false)}>{$t("行内公式")}</Button.Root>
   <Button.Root type="button" disabled={!preview} onclick={()=>insert(true)}>{$t("块级公式")}</Button.Root>
  </div>
 </div>
 {/if}
</span>

{#if editVisible}
<div bind:this={panel} class="editor-math-edit" style={`left:${left}px;top:${top}px`} role="dialog" tabindex="-1" aria-label={$t("公式选项")} onkeydown={editKeydown}>
 <textarea bind:this={editArea} bind:value={editTex} rows={2} spellcheck="false" aria-label={$t("公式内容")}></textarea>
 <div class="editor-math-preview" class:empty={!editPreview} aria-label={$t("公式预览")}>
  {#if editPreview}{@html editPreview}{:else}<small>{$t("输入 TeX 公式")}</small>{/if}
 </div>
 <div class="editor-math-actions">
  <Button.Root type="button" disabled={!editPreview} onclick={update}>{$t("更新公式")}</Button.Root>
  <Button.Root type="button" onclick={remove}>{$t("删除公式")}</Button.Root>
 </div>
</div>
{/if}

<style>
 .editor-math-anchor{position:relative;display:inline-flex}
 .editor-math-popover,.editor-math-edit{position:absolute;z-index:80;display:flex;flex-direction:column;gap:6px;width:320px;padding:8px;border:1px solid var(--color-rule);border-radius:8px;background:var(--color-panel);box-shadow:0 8px 28px var(--color-shadow);text-align:left}
 .editor-math-popover{top:calc(100% + 6px);right:0}
 .editor-math-edit{position:fixed;z-index:78}
 textarea{width:100%;min-height:58px;padding:6px 8px;border:1px solid var(--color-rule);border-radius:6px;background:var(--color-paper);color:var(--color-ink);font-family:var(--font-mono);font-size:var(--text-ui);line-height:1.5;resize:vertical}
 textarea:focus-visible{outline:2px solid var(--color-focus);outline-offset:1px}
 .editor-math-preview{max-height:110px;overflow:auto;padding:6px 8px;border:1px solid var(--color-rule);border-radius:6px;background:var(--color-paper);color:var(--color-ink);font-size:var(--text-ui)}
 .editor-math-preview.empty{color:var(--color-secondary)}
 .editor-math-preview :global(.math-inline){font-size:1em}
 .editor-math-actions{display:flex;justify-content:flex-end;gap:6px}
 .editor-math-actions :global(button){height:26px;padding:0 9px;border:1px solid var(--color-rule);border-radius:6px;background:var(--color-paper);color:var(--color-ink);font:inherit;font-size:var(--text-ui);cursor:pointer}
 .editor-math-actions :global(button:hover:not(:disabled)){background:var(--color-hover)}
 .editor-math-actions :global(button:disabled){opacity:.5;cursor:default}
</style>
