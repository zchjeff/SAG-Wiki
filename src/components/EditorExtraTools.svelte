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
 let helpOpen=false;
 let helpAnchor:HTMLSpanElement;

 function dismiss(event:PointerEvent){
  if(helpOpen&&!helpAnchor?.contains(event.target as Node))helpOpen=false;
 }
 function dismissKey(event:KeyboardEvent){
  if(helpOpen&&event.key==='Escape')helpOpen=false;
  if(sourceMode||!editor.isEditable||!(event.metaKey||event.ctrlKey)||event.altKey)return;
  if(event.key.toLowerCase()!=='x'||!event.shiftKey)return;
  const target=event.target as HTMLElement|null;
  if(!(editor.isFocused||target?.closest?.('.ProseMirror')))return;
  event.preventDefault();
  editor.chain().focus().toggleStrike().run();
 }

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
  window.addEventListener('pointerdown',dismiss,true);
  window.addEventListener('keydown',dismissKey);
 });
 onDestroy(()=>{
  editor.off('transaction',refresh);
  window.removeEventListener('pointerdown',dismiss,true);
  window.removeEventListener('keydown',dismissKey);
 });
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
  <span class="editor-help-anchor" bind:this={helpAnchor}>
   <Button.Root type="button" title={$t("键盘快捷键")} aria-label={$t("键盘快捷键")} aria-pressed={helpOpen} onmousedown={(e:MouseEvent)=>e.preventDefault()} onclick={()=>helpOpen=!helpOpen}>{@html editorIcon('keyboard')}</Button.Root>
   {#if helpOpen}
   <div class="editor-shortcuts" role="dialog" aria-label={$t("键盘快捷键")}>
    <strong>{$t("键盘快捷键")}</strong>
    <dl>
     <div><dt>{$t("加粗")}</dt><dd>⌘ B</dd></div>
     <div><dt>{$t("斜体")}</dt><dd>⌘ I</dd></div>
     <div><dt>{$t("删除线")}</dt><dd>⌘ ⇧ X</dd></div>
     <div><dt>{$t("行内代码")}</dt><dd>⌘ E</dd></div>
     <div><dt>{$t("在文档中查找")}</dt><dd>⌘ F</dd></div>
     <div><dt>{$t("保存")}</dt><dd>⌘ S</dd></div>
    </dl>
   </div>
   {/if}
  </span>
 {/if}
 <Button.Root type="button" class="editor-mode-toggle" title={$t(sourceMode?'可视化':'源码')} aria-label={$t("切换源码模式")} aria-pressed={sourceMode} onmousedown={(e:MouseEvent)=>e.preventDefault()} onclick={onToggleSource}>{@html editorIcon(sourceMode?'richText':'source')}<span>{$t(sourceMode?'可视化':'源码')}</span></Button.Root>
</div>

<style>
 .editor-extra-tools .editor-link-anchor,.editor-extra-tools .editor-help-anchor{position:relative;display:inline-flex}
 .editor-shortcuts{position:absolute;top:calc(100% + 6px);right:0;z-index:80;width:220px;padding:10px 12px;border:1px solid var(--color-rule);border-radius:9px;background:var(--color-panel);box-shadow:0 8px 28px var(--color-shadow);color:var(--color-ink);font-size:var(--text-ui)}
 .editor-shortcuts strong{display:block;margin-bottom:8px;font-weight:600}
 .editor-shortcuts dl{display:grid;gap:6px;margin:0}
 .editor-shortcuts dl div{display:flex;align-items:center;justify-content:space-between;gap:12px}
 .editor-shortcuts dt{margin:0;color:var(--color-secondary)}
 .editor-shortcuts dd{margin:0;font-variant-numeric:tabular-nums;white-space:nowrap}
 .editor-extra-tools :global(.editor-mode-toggle){width:auto;gap:5px;padding:0 8px;font-size:var(--text-ui);white-space:nowrap}
 .editor-extra-tools :global(.editor-mode-toggle span){line-height:1}
</style>
