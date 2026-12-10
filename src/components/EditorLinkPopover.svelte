<script lang="ts">
 import {tick} from 'svelte';
 import {Button} from 'bits-ui';
 import type {Editor} from '@tiptap/core';
 import {t} from '../lib/i18n';

 export let editor:Editor;
 export let open=false;
 export let align:'end'|'center'='end';
 export let placement:'below'|'above'='below';
 export let onClose:()=>void=()=>{};

 let input:HTMLInputElement;
 let value='';
 let original='';
 let wasOpen=false;
 let copied=false;
 let copyTimer:ReturnType<typeof setTimeout>|undefined;

 $:external=/^(https?:|mailto:)/i.test(original);

 $:if(open!==wasOpen){
  wasOpen=open;
  if(open){
   original=editor.getAttributes('link').href??'';
   value=original;
   copied=false;
   void tick().then(()=>{input?.focus();input?.select();});
  }
 }

 function openLink(){
  if(external)window.dispatchEvent(new CustomEvent('open-external-link',{detail:original}));
 }

 function copyLink(){
  if(!original)return;
  void navigator.clipboard.writeText(original).then(()=>{
   copied=true;
   clearTimeout(copyTimer);
   copyTimer=setTimeout(()=>copied=false,1600);
  }).catch(()=>{});
 }

 function apply(){
  const href=value.trim();
  const chain=editor.chain().focus().extendMarkRange('link');
  if(href)chain.setLink({href}).run();
  else chain.unsetLink().run();
  onClose();
 }

 function keydown(event:KeyboardEvent){
  if(event.key==='Enter'){event.preventDefault();apply();}
  else if(event.key==='Escape'){event.preventDefault();onClose();}
 }
</script>

{#if open}
<div class="editor-link-popover" class:center={align==='center'} class:above={placement==='above'} role="dialog" aria-label={$t("链接")}>
 <input bind:this={input} bind:value type="text" inputmode="url" spellcheck="false" placeholder={$t("链接地址")} aria-label={$t("链接地址")} onkeydown={keydown}/>
 {#if original}
  <div class="editor-link-quick">
   <Button.Root type="button" disabled={!external} title={external?$t("打开链接"):$t("无法打开此链接")} onclick={openLink}>{$t("打开链接")}</Button.Root>
   <Button.Root type="button" onclick={copyLink}>{copied?$t("已复制"):$t("复制链接")}</Button.Root>
  </div>
 {/if}
 <div class="editor-link-actions">
  <Button.Root type="button" class="editor-link-apply" onclick={apply}>{$t("应用")}</Button.Root>
  <Button.Root type="button" class="editor-link-cancel" onclick={onClose}>{$t("取消")}</Button.Root>
 </div>
 {#if original}<Button.Root type="button" class="editor-link-remove" onclick={()=>{editor.chain().focus().extendMarkRange('link').unsetLink().run();onClose();}}>{$t("移除链接")}</Button.Root>
 {:else if editor.state.selection.empty}<small>{$t("先选中文字再添加链接")}</small>{/if}
</div>
{/if}

<style>
 .editor-link-popover{position:absolute;z-index:80;top:calc(100% + 6px);right:0;display:flex;flex-direction:column;gap:6px;width:260px;padding:8px;border:1px solid var(--color-rule);border-radius:8px;background:var(--color-panel);box-shadow:0 8px 28px var(--color-shadow);text-align:left}
 .editor-link-popover.center{right:auto;left:50%;transform:translateX(-50%)}
 .editor-link-popover.above{bottom:calc(100% + 6px);top:auto}
 .editor-link-popover input{height:30px;width:100%;padding:0 8px;border:1px solid var(--color-rule);border-radius:6px;background:var(--color-paper);color:var(--color-ink);font:inherit;font-size:var(--text-ui)}
 .editor-link-popover input:focus-visible{outline:2px solid var(--color-focus);outline-offset:1px}
 .editor-link-actions{display:flex;justify-content:flex-end;gap:6px}
 .editor-link-quick{display:flex;gap:6px}
 .editor-link-actions :global(button),.editor-link-quick :global(button),:global(.editor-link-remove){height:26px;padding:0 9px;border:1px solid var(--color-rule);border-radius:6px;background:var(--color-paper);color:var(--color-ink);font:inherit;font-size:var(--text-ui);cursor:pointer}
 .editor-link-actions :global(.editor-link-apply){border-color:var(--color-accent);background:var(--color-accent);color:var(--color-paper)}
 .editor-link-actions :global(button:hover),.editor-link-quick :global(button:hover:not(:disabled)),:global(.editor-link-remove:hover){background:var(--color-hover)}
 .editor-link-quick :global(button:disabled){opacity:.5;cursor:default}
 .editor-link-actions :global(.editor-link-apply:hover){background:var(--color-accent);opacity:.9}
 :global(.editor-link-remove){align-self:flex-start}
 .editor-link-popover small{color:var(--color-secondary);font-size:var(--text-caption);line-height:1.45}
</style>
