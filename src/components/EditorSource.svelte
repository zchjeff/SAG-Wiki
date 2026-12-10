<script lang="ts">
 import {onMount} from 'svelte';
 import {t} from '../lib/i18n';

 export let value='';
 export let editable=true;
 export let onInput:(text:string)=>void=()=>{};

 let area:HTMLTextAreaElement;

 function resize(){
  if(!area)return;
  area.style.height='auto';
  area.style.height=`${area.scrollHeight}px`;
 }

 function input(event:Event){
  const text=(event.currentTarget as HTMLTextAreaElement).value;
  onInput(text);
  resize();
 }

 onMount(()=>{
  resize();
  if(editable)area.focus();
  window.addEventListener('resize',resize);
  return()=>window.removeEventListener('resize',resize);
 });
</script>

<textarea bind:this={area} class="editor-source" {value} readonly={!editable} oninput={input} aria-label={$t("源码")}
 spellcheck="false" autocapitalize="off" autocomplete="off" wrap="soft"></textarea>

<style>
 .editor-source{display:block;box-sizing:border-box;width:100%;max-width:800px;min-height:calc(100vh - 260px);margin:0 auto;padding:0 0 64px;border:0;outline:none;resize:none;overflow:hidden;background:transparent;color:var(--color-ink);font-family:var(--font-mono,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:var(--editor-font-size,15px);line-height:1.7;tab-size:2;white-space:pre-wrap;overflow-wrap:anywhere;caret-color:var(--color-ink)}
 .editor-source:focus-visible{outline:none}
</style>
