<script lang="ts">
 import {onMount,onDestroy,tick} from 'svelte';
 import {Button} from 'bits-ui';
 import type {Editor} from '@tiptap/core';
 import {t} from '../lib/i18n';
 import {icon} from '../lib/icons';
 import {findKey,replaceAllMatches,type FindMeta} from '../lib/editor-find';

 export let editor:Editor;

 let bar:HTMLDivElement;
 let input:HTMLInputElement;
 let replaceInput:HTMLInputElement;
 let open=false;
 let value='';
 let count=0;
 let index=0;
 let caseSensitive=false;
 let wholeWord=false;
 let replaceOpen=false;
 let replacement='';
 let status='';
 let statusTimer:ReturnType<typeof setTimeout>|undefined;

 function pull(){
  const state=findKey.getState(editor.state);
  if(!state)return;
  count=state.matches.length;
  index=state.index;
 }

 function dispatch(meta:FindMeta){
  editor.view.dispatch(editor.state.tr.setMeta(findKey,meta));
  pull();
 }

 function reveal(){
  const hit=editor.view.dom.querySelector<HTMLElement>('.find-hit.active');
  hit?.scrollIntoView({block:'center'});
 }

 function search(text:string){
  value=text;
  dispatch({term:text,index:0,caseSensitive,wholeWord});
  void tick().then(reveal);
 }

 function reflags(){
  dispatch({term:value,index:0,caseSensitive,wholeWord});
  void tick().then(reveal);
 }

 function openFind(){
  if(open){
   input?.focus();
   input?.select();
   return;
  }
  open=true;
  void tick().then(()=>{
   input?.focus();
   input?.select();
   if(value)search(value);
  });
 }

 function close(){
  open=false;
  dispatch({term:''});
  editor.commands.focus();
 }

 function step(direction:number){
  if(!count)return;
  dispatch({step:direction});
  void tick().then(reveal);
 }

 function inputEvent(event:Event){
  search((event.currentTarget as HTMLInputElement).value);
 }

 function toggleReplace(){
  replaceOpen=!replaceOpen;
  if(replaceOpen)void tick().then(()=>replaceInput?.focus());
 }

 function replaceAll(){
  const total=replaceAllMatches(editor,replacement);
  if(statusTimer)clearTimeout(statusTimer);
  status=total?$t('已替换 {value0} 处',{value0:total}):$t('无匹配结果');
  statusTimer=setTimeout(()=>{status='';},2000);
  void tick().then(reveal);
 }

 function keydown(event:KeyboardEvent){
  if(event.key==='Enter'){event.preventDefault();step(event.shiftKey?-1:1);}
  else if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close();}
 }

 function shortcut(event:KeyboardEvent){
  if(!(event.key==='f'||event.key==='F')||!(event.metaKey||event.ctrlKey)||event.altKey||event.shiftKey)return;
  const target=event.target as Node|null;
  const inside=editor.isFocused||(open&&!!bar?.contains(target));
  if(!inside)return;
  event.preventDefault();
  event.stopPropagation();
  openFind();
 }

 onMount(()=>{
  window.addEventListener('keydown',shortcut,true);
  editor.on('transaction',pull);
  window.addEventListener('sag-editor-find',openFind);
 });
 onDestroy(()=>{
  window.removeEventListener('keydown',shortcut,true);
  editor.off('transaction',pull);
  window.removeEventListener('sag-editor-find',openFind);
  if(statusTimer)clearTimeout(statusTimer);
 });
</script>

{#if open}
<div bind:this={bar} class="editor-find-bar" role="search" aria-label={$t("在文档中查找")}>
 <div class="editor-find-row">
  <span class="editor-find-icon" aria-hidden="true">{@html icon('search')}</span>
  <input bind:this={input} value={value} oninput={inputEvent} onkeydown={keydown} placeholder={$t("查找内容")} aria-label={$t("查找内容")} spellcheck="false" autocomplete="off"/>
  <Button.Root type="button" class="editor-find-toggle case" title={$t("区分大小写")} aria-label={$t("区分大小写")} aria-pressed={caseSensitive} onmousedown={(e:MouseEvent)=>e.preventDefault()} onclick={()=>{caseSensitive=!caseSensitive;reflags();}}>Aa</Button.Root>
  <Button.Root type="button" class="editor-find-toggle word" title={$t("全字匹配")} aria-label={$t("全字匹配")} aria-pressed={wholeWord} onmousedown={(e:MouseEvent)=>e.preventDefault()} onclick={()=>{wholeWord=!wholeWord;reflags();}}>ab</Button.Root>
  <span class="editor-find-count" role="status" aria-live="polite">{value?(count?$t("{value0} / {value1} 处匹配",{value0:index+1,value1:count}):$t("未找到匹配项")):''}</span>
  <Button.Root type="button" class="editor-find-step previous" title={$t("上一处匹配")} aria-label={$t("上一处匹配")} disabled={!count} onmousedown={(e:MouseEvent)=>e.preventDefault()} onclick={()=>step(-1)}>{@html icon('chevron')}</Button.Root>
  <Button.Root type="button" class="editor-find-step next" title={$t("下一处匹配")} aria-label={$t("下一处匹配")} disabled={!count} onmousedown={(e:MouseEvent)=>e.preventDefault()} onclick={()=>step(1)}>{@html icon('chevron')}</Button.Root>
  <Button.Root type="button" class="editor-find-toggle replace" title={$t("替换")} aria-label={$t("替换")} aria-pressed={replaceOpen} onmousedown={(e:MouseEvent)=>e.preventDefault()} onclick={toggleReplace}>{$t("替换")}</Button.Root>
  <Button.Root type="button" class="editor-find-close" title={$t("关闭")} aria-label={$t("关闭")} onmousedown={(e:MouseEvent)=>e.preventDefault()} onclick={close}>{@html icon('close')}</Button.Root>
 </div>
 {#if replaceOpen}
 <div class="editor-find-row replace-row">
  <input bind:this={replaceInput} value={replacement} oninput={(e)=>replacement=(e.currentTarget as HTMLInputElement).value} onkeydown={(e)=>{if(e.key==='Enter'){e.preventDefault();replaceAll();}else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();}}} placeholder={$t("替换内容")} aria-label={$t("替换内容")} spellcheck="false" autocomplete="off"/>
  <Button.Root type="button" class="editor-find-toggle replace-all" title={$t("全部替换")} aria-label={$t("全部替换")} disabled={!count} onmousedown={(e:MouseEvent)=>e.preventDefault()} onclick={replaceAll}>{$t("全部替换")}</Button.Root>
  {#if status}<span class="editor-find-status" role="status" aria-live="polite">{status}</span>{/if}
 </div>
 {/if}
</div>
{/if}

<style>
 .editor-find-bar{display:flex;flex-direction:column;align-items:flex-end;gap:4px;padding:5px 32px;border-bottom:1px solid var(--color-rule);background:var(--color-paper);font-size:var(--text-ui)}
 .editor-find-row{display:flex;align-items:center;justify-content:flex-end;gap:6px;width:100%}
 .editor-find-icon{display:flex;color:var(--color-secondary)}
 .editor-find-icon :global(.icon){width:14px;height:14px}
 .editor-find-bar input{width:210px;height:28px;padding:0 8px;border:1px solid var(--color-rule);border-radius:6px;background:var(--color-paper);color:var(--color-ink);font:inherit;font-size:var(--text-ui)}
 .editor-find-bar input:focus-visible{outline:2px solid var(--color-focus);outline-offset:1px}
 .editor-find-count{min-width:78px;color:var(--color-secondary);font-variant-numeric:tabular-nums;white-space:nowrap}
 .editor-find-bar :global(.editor-find-step),.editor-find-bar :global(.editor-find-close){display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;padding:0;border:1px solid transparent;border-radius:6px;background:transparent;color:var(--color-secondary);cursor:pointer}
 .editor-find-bar :global(.editor-find-step:hover:not(:disabled)),.editor-find-bar :global(.editor-find-close:hover){background:var(--color-hover);color:var(--color-ink)}
 .editor-find-bar :global(.editor-find-step:disabled){opacity:.34;cursor:default}
 .editor-find-bar :global(.editor-find-step:focus-visible),.editor-find-bar :global(.editor-find-close:focus-visible),.editor-find-bar :global(.editor-find-toggle:focus-visible){outline:2px solid var(--color-focus);outline-offset:1px}
 .editor-find-bar :global(.editor-find-step .icon),.editor-find-bar :global(.editor-find-close .icon){width:15px;height:15px}
 .editor-find-bar :global(.previous .icon){transform:rotate(-90deg)}
 .editor-find-bar :global(.next .icon){transform:rotate(90deg)}
 .editor-find-bar :global(.editor-find-toggle){height:26px;padding:0 7px;border:1px solid var(--color-rule);border-radius:6px;background:var(--color-paper);color:var(--color-secondary);font:inherit;font-size:var(--text-caption);cursor:pointer}
 .editor-find-bar :global(.editor-find-toggle:hover:not(:disabled)){background:var(--color-hover);color:var(--color-ink)}
 .editor-find-bar :global(.editor-find-toggle[aria-pressed='true']){border-color:var(--color-focus);color:var(--color-ink)}
 .editor-find-bar :global(.editor-find-toggle:disabled){opacity:.34;cursor:default}
 .editor-find-bar :global(.editor-find-toggle.case),.editor-find-bar :global(.editor-find-toggle.word){width:28px;padding:0;justify-content:center}
 .replace-row input{flex:1;max-width:420px}
 .editor-find-status{color:var(--color-secondary);white-space:nowrap}
</style>
