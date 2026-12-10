<script lang="ts">
 import {onMount,onDestroy} from 'svelte';
 import {Button} from 'bits-ui';
 import type {Editor} from '@tiptap/core';
 import {NodeSelection} from '@tiptap/pm/state';
 import {t} from '../lib/i18n';
 import {editorIcon} from '../lib/editor-icons';
 import EditorLinkPopover from './EditorLinkPopover.svelte';

 export let editor:Editor;
 export let enabled=true;

 let bar:HTMLDivElement;
 let visible=false;
 let below=false;
 let left=0;
 let top=0;
 let active:string[]=[];
 let linkOpen=false;
 let inTable=false;
 let collapsed=false;
 let align='';
 let headerRow=false;

 $:if(!enabled)visible=false;

 function refresh(){
  active=['bold','italic','strike','code','link'].filter(name=>editor.isActive(name));
  inTable=editor.isActive('table');
  collapsed=editor.state.selection.empty;
  align=String(editor.getAttributes('tableCell').align??editor.getAttributes('tableHeader').align??'');
  headerRow=editor.isActive('tableHeader');
  position();
 }

 function position(){
  if(!enabled||!editor.isEditable||(collapsed&&!inTable)){
   visible=false;
   return;
  }
  if(linkOpen)return;
  const selection=editor.state.selection;
  if(selection instanceof NodeSelection&&['image','inlineMath','blockMath'].includes(selection.node.type.name)){
   visible=false;
   return;
  }
  const {from,to}=selection;
  const start=editor.view.coordsAtPos(from);
  const end=collapsed?start:editor.view.coordsAtPos(to);
  const width=bar?.offsetWidth||320;
  const height=bar?.offsetHeight||36;
  const center=(start.left+end.right)/2;
  left=Math.min(Math.max(center,width/2+10),window.innerWidth-width/2-10);
  below=start.top<height+18;
  top=below?end.bottom+8:Math.min(start.top,end.top)-8;
  visible=true;
 }

 function command(name:'bold'|'italic'|'strike'|'code'|'link'){
  const chain=editor.chain().focus();
  switch(name){
   case'bold':chain.toggleBold().run();break;
   case'italic':chain.toggleItalic().run();break;
   case'strike':chain.toggleStrike().run();break;
   case'code':chain.toggleCode().run();break;
   case'link':linkOpen=true;return;
  }
  refresh();
 }

 function table(action:'rowAbove'|'rowBelow'|'columnLeft'|'columnRight'|'deleteRow'|'deleteColumn'|'deleteTable'|'alignLeft'|'alignCenter'|'alignRight'|'headerRow'){
  const chain=editor.chain().focus();
  switch(action){
   case'rowAbove':chain.addRowBefore().run();break;
   case'rowBelow':chain.addRowAfter().run();break;
   case'columnLeft':chain.addColumnBefore().run();break;
   case'columnRight':chain.addColumnAfter().run();break;
   case'deleteRow':chain.deleteRow().run();break;
   case'deleteColumn':chain.deleteColumn().run();break;
   case'deleteTable':chain.deleteTable().run();break;
   case'alignLeft':chain.setCellAttribute('align','left').run();break;
   case'alignCenter':chain.setCellAttribute('align','center').run();break;
   case'alignRight':chain.setCellAttribute('align','right').run();break;
   case'headerRow':chain.toggleHeaderRow().run();break;
  }
  refresh();
 }

 function blur(){
  if(!linkOpen)visible=false;
 }

 function pointer(event:PointerEvent){
  if(!linkOpen||bar?.contains(event.target as Node))return;
  linkOpen=false;
  visible=false;
 }

 onMount(()=>{
  editor.on('selectionUpdate',refresh);
  editor.on('transaction',refresh);
  editor.on('blur',blur);
  window.addEventListener('pointerdown',pointer,true);
  window.addEventListener('scroll',position,true);
  window.addEventListener('resize',position);
  refresh();
 });
 onDestroy(()=>{
  editor.off('selectionUpdate',refresh);
  editor.off('transaction',refresh);
  editor.off('blur',blur);
  window.removeEventListener('pointerdown',pointer,true);
  window.removeEventListener('scroll',position,true);
  window.removeEventListener('resize',position);
 });
</script>

{#if visible}
<div bind:this={bar} class="editor-bubble" class:below style={`left:${left}px;top:${top}px`} role="toolbar" aria-label={$t("文档格式")}>
 {#if !collapsed}
 <Button.Root type="button" class="bubble-button" title={$t("加粗")} aria-label={$t("加粗")} aria-pressed={active.includes('bold')} onmousedown={(e:MouseEvent)=>e.preventDefault()} onclick={()=>command('bold')}>{@html editorIcon('bold')}</Button.Root>
 <Button.Root type="button" class="bubble-button" title={$t("斜体")} aria-label={$t("斜体")} aria-pressed={active.includes('italic')} onmousedown={(e:MouseEvent)=>e.preventDefault()} onclick={()=>command('italic')}>{@html editorIcon('italic')}</Button.Root>
 <Button.Root type="button" class="bubble-button" title={$t("删除线")} aria-label={$t("删除线")} aria-pressed={active.includes('strike')} onmousedown={(e:MouseEvent)=>e.preventDefault()} onclick={()=>command('strike')}>{@html editorIcon('strike')}</Button.Root>
 <Button.Root type="button" class="bubble-button" title={$t("行内代码")} aria-label={$t("行内代码")} aria-pressed={active.includes('code')} onmousedown={(e:MouseEvent)=>e.preventDefault()} onclick={()=>command('code')}>{@html editorIcon('inlineCode')}</Button.Root>
 <span class="bubble-link-anchor">
  <Button.Root type="button" class="bubble-button" title={$t("链接")} aria-label={$t("链接")} aria-pressed={active.includes('link')} onmousedown={(e:MouseEvent)=>e.preventDefault()} onclick={()=>command('link')}>{@html editorIcon('link')}</Button.Root>
  <EditorLinkPopover {editor} open={linkOpen} align="center" placement={below?'below':'above'} onClose={()=>{linkOpen=false;refresh();}}/>
 </span>
 {/if}
 {#if inTable}
  <span class="bubble-divider" aria-hidden="true"></span>
  <span class="bubble-table" role="group" aria-label={$t("表格操作")}>
   <Button.Root type="button" class="bubble-text" title={$t("上方插入行")} aria-label={$t("上方插入行")} onmousedown={(e:MouseEvent)=>e.preventDefault()} onclick={()=>table('rowAbove')}>↑</Button.Root>
   <Button.Root type="button" class="bubble-text" title={$t("下方插入行")} aria-label={$t("下方插入行")} onmousedown={(e:MouseEvent)=>e.preventDefault()} onclick={()=>table('rowBelow')}>↓</Button.Root>
   <Button.Root type="button" class="bubble-text" title={$t("左侧插入列")} aria-label={$t("左侧插入列")} onmousedown={(e:MouseEvent)=>e.preventDefault()} onclick={()=>table('columnLeft')}>←</Button.Root>
   <Button.Root type="button" class="bubble-text" title={$t("右侧插入列")} aria-label={$t("右侧插入列")} onmousedown={(e:MouseEvent)=>e.preventDefault()} onclick={()=>table('columnRight')}>→</Button.Root>
   <Button.Root type="button" class="bubble-text" title={$t("删除行")} aria-label={$t("删除行")} onmousedown={(e:MouseEvent)=>e.preventDefault()} onclick={()=>table('deleteRow')}>{$t("删除行")}</Button.Root>
   <Button.Root type="button" class="bubble-text" title={$t("删除列")} aria-label={$t("删除列")} onmousedown={(e:MouseEvent)=>e.preventDefault()} onclick={()=>table('deleteColumn')}>{$t("删除列")}</Button.Root>
   <Button.Root type="button" class="bubble-text" title={$t("删除表格")} aria-label={$t("删除表格")} onmousedown={(e:MouseEvent)=>e.preventDefault()} onclick={()=>table('deleteTable')}>{$t("删除表格")}</Button.Root>
   <span class="bubble-divider" aria-hidden="true"></span>
   <Button.Root type="button" class="bubble-button" title={$t("左对齐")} aria-label={$t("左对齐")} aria-pressed={align==='left'} onmousedown={(e:MouseEvent)=>e.preventDefault()} onclick={()=>table('alignLeft')}>{@html editorIcon('alignLeft')}</Button.Root>
   <Button.Root type="button" class="bubble-button" title={$t("居中对齐")} aria-label={$t("居中对齐")} aria-pressed={align==='center'} onmousedown={(e:MouseEvent)=>e.preventDefault()} onclick={()=>table('alignCenter')}>{@html editorIcon('alignCenter')}</Button.Root>
   <Button.Root type="button" class="bubble-button" title={$t("右对齐")} aria-label={$t("右对齐")} aria-pressed={align==='right'} onmousedown={(e:MouseEvent)=>e.preventDefault()} onclick={()=>table('alignRight')}>{@html editorIcon('alignRight')}</Button.Root>
   <Button.Root type="button" class="bubble-button" title={$t("切换标题行")} aria-label={$t("切换标题行")} aria-pressed={headerRow} onmousedown={(e:MouseEvent)=>e.preventDefault()} onclick={()=>table('headerRow')}>{@html editorIcon('headerRow')}</Button.Root>
  </span>
 {/if}
</div>
{/if}

<style>
 .editor-bubble{position:fixed;z-index:70;display:flex;align-items:center;flex-wrap:wrap;justify-content:center;gap:2px;max-width:calc(100vw - 20px);padding:4px;border:1px solid var(--color-rule);border-radius:9px;background:var(--color-panel);box-shadow:0 8px 28px var(--color-shadow);transform:translate(-50%,-100%)}
 .editor-bubble.below{transform:translate(-50%,0)}
 .editor-bubble :global(.bubble-button){display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;padding:0;border:1px solid transparent;border-radius:6px;background:transparent;color:var(--color-secondary);cursor:pointer}
 .editor-bubble :global(.bubble-button:hover){background:var(--color-hover);color:var(--color-ink)}
 .editor-bubble :global(.bubble-button[aria-pressed='true']){border-color:var(--color-rule);background:var(--color-paper);color:var(--color-ink)}
 .editor-bubble :global(.bubble-button .icon){width:15px;height:15px}
 .editor-bubble :global(.bubble-button:focus-visible),.editor-bubble :global(.bubble-text:focus-visible){outline:2px solid var(--color-focus);outline-offset:1px}
 .bubble-link-anchor{position:relative;display:inline-flex}
 .bubble-divider{width:1px;height:18px;margin:0 3px;background:var(--color-rule)}
 .bubble-table{display:inline-flex;align-items:center;gap:2px}
 .editor-bubble :global(.bubble-text){display:inline-flex;align-items:center;justify-content:center;height:28px;padding:0 6px;border:1px solid transparent;border-radius:6px;background:transparent;color:var(--color-secondary);font:inherit;font-size:var(--text-caption);white-space:nowrap;cursor:pointer}
 .editor-bubble :global(.bubble-text:hover){background:var(--color-hover);color:var(--color-ink)}
</style>
