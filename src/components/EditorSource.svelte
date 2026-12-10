<script lang="ts">
 import {onMount,tick} from 'svelte';
 import {Button} from 'bits-ui';
 import {t} from '../lib/i18n';
 import {icon} from '../lib/icons';

 export let value='';
 export let editable=true;
 export let onInput:(text:string)=>void=()=>{};

 let area:HTMLTextAreaElement;
 let queryInput:HTMLInputElement;
 let findOpen=false;
 let query='';
 let matches:{from:number;to:number}[]=[];
 let index=0;

 function resize(){
  if(!area)return;
  area.style.height='auto';
  area.style.height=`${area.scrollHeight}px`;
 }

 function input(event:Event){
  const text=(event.currentTarget as HTMLTextAreaElement).value;
  onInput(text);
  resize();
  if(findOpen)scan();
 }

 function scan(){
  const text=area?.value??value;
  const needle=query.toLocaleLowerCase();
  const haystack=text.toLocaleLowerCase();
  matches=[];
  if(needle){
   let at=haystack.indexOf(needle);
   while(at>=0){
    matches.push({from:at,to:at+needle.length});
    at=haystack.indexOf(needle,at+needle.length);
   }
  }
  index=Math.min(index,Math.max(0,matches.length-1));
  if(matches.length)selectMatch();
 }

 function selectMatch(){
  const match=matches[index];
  if(!match||!area)return;
  area.focus();
  area.setSelectionRange(match.from,match.to);
 }

 function step(direction:number){
  if(!matches.length)return;
  index=(index+direction+matches.length)%matches.length;
  selectMatch();
 }

 function openFind(){
  findOpen=true;
  void tick().then(()=>{queryInput?.focus();queryInput?.select();scan();});
 }

 function close(){
  findOpen=false;
  query='';
  matches=[];
  if(editable)area?.focus();
 }

 function keydown(event:KeyboardEvent){
  if(!(event.key==='f'||event.key==='F')||!(event.metaKey||event.ctrlKey)||event.altKey||event.shiftKey)return;
  if(document.activeElement!==area&&!findOpen)return;
  event.preventDefault();
  event.stopPropagation();
  openFind();
 }

 function queryKeydown(event:KeyboardEvent){
  if(event.key==='Enter'){event.preventDefault();step(event.shiftKey?-1:1);}
  else if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close();}
 }

 onMount(()=>{
  resize();
  if(editable)area.focus();
  window.addEventListener('resize',resize);
  window.addEventListener('keydown',keydown,true);
  return()=>{window.removeEventListener('resize',resize);window.removeEventListener('keydown',keydown,true);};
 });
</script>

{#if findOpen}
<div class="editor-source-find" role="search" aria-label={$t("在文档中查找")}>
 <span class="editor-source-find-icon" aria-hidden="true">{@html icon('search')}</span>
 <input bind:this={queryInput} value={query} oninput={(e)=>{query=(e.currentTarget as HTMLInputElement).value;index=0;scan();}} onkeydown={queryKeydown} placeholder={$t("查找内容")} aria-label={$t("查找内容")} spellcheck="false" autocomplete="off"/>
 <span class="editor-source-count" role="status" aria-live="polite">{query?(matches.length?$t("{value0} / {value1} 处匹配",{value0:index+1,value1:matches.length}):$t("未找到匹配项")):''}</span>
 <Button.Root type="button" class="source-find-step previous" title={$t("上一处匹配")} aria-label={$t("上一处匹配")} disabled={!matches.length} onmousedown={(e:MouseEvent)=>e.preventDefault()} onclick={()=>step(-1)}>{@html icon('chevron')}</Button.Root>
 <Button.Root type="button" class="source-find-step next" title={$t("下一处匹配")} aria-label={$t("下一处匹配")} disabled={!matches.length} onmousedown={(e:MouseEvent)=>e.preventDefault()} onclick={()=>step(1)}>{@html icon('chevron')}</Button.Root>
 <Button.Root type="button" class="source-find-close" title={$t("关闭")} aria-label={$t("关闭")} onmousedown={(e:MouseEvent)=>e.preventDefault()} onclick={close}>{@html icon('close')}</Button.Root>
</div>
{/if}

<textarea bind:this={area} class="editor-source" {value} readonly={!editable} oninput={input} aria-label={$t("源码")}
 spellcheck="false" autocapitalize="off" autocomplete="off" wrap="soft"></textarea>

<style>
 .editor-source-find{display:flex;align-items:center;justify-content:flex-end;gap:6px;width:100%;max-width:800px;margin:0 auto 6px;font-size:var(--text-ui)}
 .editor-source-find-icon{display:flex;color:var(--color-secondary)}
 .editor-source-find-icon :global(.icon){width:14px;height:14px}
 .editor-source-find input{width:210px;height:28px;padding:0 8px;border:1px solid var(--color-rule);border-radius:6px;background:var(--color-paper);color:var(--color-ink);font:inherit;font-size:var(--text-ui)}
 .editor-source-find input:focus-visible{outline:2px solid var(--color-focus);outline-offset:1px}
 .editor-source-count{min-width:78px;color:var(--color-secondary);font-variant-numeric:tabular-nums;white-space:nowrap}
 .editor-source-find :global(.source-find-step),.editor-source-find :global(.source-find-close){display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;padding:0;border:1px solid transparent;border-radius:6px;background:transparent;color:var(--color-secondary);cursor:pointer}
 .editor-source-find :global(.source-find-step:hover:not(:disabled)),.editor-source-find :global(.source-find-close:hover){background:var(--color-hover);color:var(--color-ink)}
 .editor-source-find :global(.source-find-step:disabled){opacity:.34;cursor:default}
 .editor-source-find :global(.source-find-step .icon),.editor-source-find :global(.source-find-close .icon){width:15px;height:15px}
 .editor-source-find :global(.previous .icon){transform:rotate(-90deg)}
 .editor-source-find :global(.next .icon){transform:rotate(90deg)}
 .editor-source{display:block;box-sizing:border-box;width:100%;max-width:800px;min-height:calc(100vh - 260px);margin:0 auto;padding:0 0 64px;border:0;outline:none;resize:none;overflow:hidden;background:transparent;color:var(--color-ink);font-family:var(--font-mono,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:var(--editor-font-size,15px);line-height:1.7;tab-size:2;white-space:pre-wrap;overflow-wrap:anywhere;caret-color:var(--color-ink)}
 .editor-source:focus-visible{outline:none}
</style>
