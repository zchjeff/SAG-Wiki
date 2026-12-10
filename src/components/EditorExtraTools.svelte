<script lang="ts">
 import {onMount,onDestroy} from 'svelte';
 import {Button} from 'bits-ui';
 import type {Editor,ChainedCommands} from '@tiptap/core';
 import {t} from '../lib/i18n';
 import {editorIcon} from '../lib/editor-icons';
 import EditorLinkPopover from './EditorLinkPopover.svelte';
 import EditorMathTools from './EditorMathTools.svelte';

 export let editor:Editor;
 export let sourceMode=false;
 export let onToggleSource:()=>void=()=>{};

 let active:string[]=[];
 let linkOpen=false;

 function refresh(){
  active=['code','link','taskList'].filter(name=>editor.isActive(name));
 }

 function command(run:(chain:ChainedCommands)=>void){
  if(sourceMode)return;
  const chain=editor.chain().focus();
  run(chain);
  refresh();
 }

 function find(){
  window.dispatchEvent(new CustomEvent('sag-editor-find'));
 }

 onMount(()=>{
  editor.on('transaction',refresh);
  refresh();
 });
 onDestroy(()=>editor.off('transaction',refresh));
</script>

<span class="toolbar-divider" aria-hidden="true"></span>
<div class="native-format-group editor-extra-tools">
 {#if !sourceMode}
  <Button.Root type="button" title={$t("行内代码")} aria-label={$t("行内代码")} aria-pressed={active.includes('code')} onmousedown={(e:MouseEvent)=>e.preventDefault()} onclick={()=>command(chain=>chain.toggleCode().run())}>{@html editorIcon('inlineCode')}</Button.Root>
  <span class="editor-link-anchor">
   <Button.Root type="button" title={$t("链接")} aria-label={$t("链接")} aria-pressed={active.includes('link')} onmousedown={(e:MouseEvent)=>e.preventDefault()} onclick={()=>linkOpen=!linkOpen}>{@html editorIcon('link')}</Button.Root>
   <EditorLinkPopover {editor} open={linkOpen} onClose={()=>linkOpen=false}/>
  </span>
  <Button.Root type="button" title={$t("任务列表")} aria-label={$t("任务列表")} aria-pressed={active.includes('taskList')} onmousedown={(e:MouseEvent)=>e.preventDefault()} onclick={()=>command(chain=>chain.toggleTaskList().run())}>{@html editorIcon('taskList')}</Button.Root>
  <Button.Root type="button" title={$t("插入表格")} aria-label={$t("插入表格")} onmousedown={(e:MouseEvent)=>e.preventDefault()} onclick={()=>command(chain=>chain.insertTable({rows:3,cols:3,withHeaderRow:true}).run())}>{@html editorIcon('table')}</Button.Root>
  <Button.Root type="button" title={$t("插入分隔线")} aria-label={$t("插入分隔线")} onmousedown={(e:MouseEvent)=>e.preventDefault()} onclick={()=>command(chain=>chain.setHorizontalRule().run())}>{@html editorIcon('rule')}</Button.Root>
  <Button.Root type="button" title={$t("在文档中查找")} aria-label={$t("在文档中查找")} onmousedown={(e:MouseEvent)=>e.preventDefault()} onclick={find}>{@html editorIcon('find')}</Button.Root>
  <EditorMathTools {editor}/>
 {/if}
 <Button.Root type="button" class="editor-mode-toggle" title={$t(sourceMode?'可视化':'源码')} aria-label={$t("切换源码模式")} aria-pressed={sourceMode} onmousedown={(e:MouseEvent)=>e.preventDefault()} onclick={onToggleSource}>{@html editorIcon(sourceMode?'richText':'source')}<span>{$t(sourceMode?'可视化':'源码')}</span></Button.Root>
</div>

<style>
 .editor-extra-tools .editor-link-anchor{position:relative;display:inline-flex}
 .editor-extra-tools :global(.editor-mode-toggle){width:auto;gap:5px;padding:0 8px;font-size:var(--text-ui);white-space:nowrap}
 .editor-extra-tools :global(.editor-mode-toggle span){line-height:1}
</style>
