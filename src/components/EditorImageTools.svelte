<script lang="ts">
 import {onMount,onDestroy} from 'svelte';
 import {Button} from 'bits-ui';
 import type {Editor} from '@tiptap/core';
 import {NodeSelection} from '@tiptap/pm/state';
 import type {Node as ProseMirrorNode} from '@tiptap/pm/model';
 import {t} from '../lib/i18n';
 import {dirname} from '../lib/domain';
 import {canInsertImages} from '../lib/editor-images';
 import {saveImageFile} from '../lib/editor-media';

 export let editor:Editor;
 export let path='';
 export let saved=true;
 export let enabled=true;
 export let onNotice:(message:string)=>void=()=>{};

 let panel:HTMLDivElement;
 let fileInput:HTMLInputElement;
 let visible=false;
 let below=false;
 let left=0;
 let top=0;
 let alt='';
 let pos=0;
 let node:ProseMirrorNode|null=null;
 let busy=false;
 let copied=false;
 let copyTimer:ReturnType<typeof setTimeout>|undefined;
 let canReplace=false;

 $:canReplace=enabled&&saved&&canInsertImages(saved,path);
 $:if(!enabled)visible=false;

 function refresh(){
  if(!enabled||!editor.isEditable){
   visible=false;
   return;
  }
  const selection=editor.state.selection;
  if(!(selection instanceof NodeSelection)||selection.node.type.name!=='image'){
   visible=false;
   return;
  }
  node=selection.node;
  pos=selection.from;
  alt=String(node.attrs.alt??'');
  const dom=editor.view.nodeDOM(pos);
  if(!(dom instanceof HTMLElement)){
   visible=false;
   return;
  }
  const rect=dom.getBoundingClientRect();
  if(!rect.width&&!rect.height){
   visible=false;
   return;
  }
  const width=panel?.offsetWidth||330;
  const height=panel?.offsetHeight||78;
  left=Math.min(Math.max(rect.left+rect.width/2-width/2,8),Math.max(8,window.innerWidth-width-8));
  below=rect.top<height+16;
  top=below?rect.bottom+8:Math.max(8,rect.top-height-8);
  visible=true;
 }

 function focusEditor(){
  visible=false;
  if(editor.isEditable)editor.commands.focus();
 }

 function applyAlt(){
  const value=alt.trim();
  if(!value||!node)return;
  const chain=editor.chain().focus();
  if(editor.state.selection instanceof NodeSelection)chain.updateAttributes('image',{alt:value}).run();
  else if(editor.state.doc.nodeAt(pos)?.type.name==='image')chain.command(({tr})=>{tr.setNodeMarkup(pos,undefined,{...editor.state.doc.nodeAt(pos)!.attrs,alt:value});return true}).run();
  refresh();
 }

 function remove(){
  editor.chain().focus().deleteSelection().run();
  visible=false;
 }

 function replace(event:Event){
  const input=event.target as HTMLInputElement;
  const file=input.files?.[0];
  input.value='';
  if(!file)return;
  if(!canReplace){
   onNotice($t('请先保存文档，再替换图片'));
   return;
  }
  void (async()=>{
   busy=true;
   try{
    const src=await saveImageFile(file,dirname(path),onNotice);
    if(!src)return;
    const current=editor.state.doc.nodeAt(pos);
    if(current?.type.name!=='image')return;
    editor.chain().focus().command(({tr})=>{
     tr.setNodeMarkup(pos,undefined,{...current.attrs,src,alt:String(current.attrs.alt||src.split('/').pop())});
     return true;
    }).run();
   }finally{
    busy=false;
    refresh();
   }
  })();
 }

 function copy(){
  const src=String(node?.attrs.src??'');
  if(!src)return;
  void navigator.clipboard.writeText(src).then(()=>{
   copied=true;
   clearTimeout(copyTimer);
   copyTimer=setTimeout(()=>copied=false,1600);
  }).catch(error=>onNotice($t(String(error))));
 }

 function keydown(event:KeyboardEvent){
  if(event.key==='Enter'&&event.target===fileInput)return;
  if(event.key==='Enter'){
   event.preventDefault();
   applyAlt();
   focusEditor();
  }else if(event.key==='Escape'){
   event.preventDefault();
   focusEditor();
  }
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
  clearTimeout(copyTimer);
 });
</script>

{#if visible}
<div bind:this={panel} class="editor-image-tools" class:below style={`left:${left}px;top:${top}px`} role="dialog" tabindex="-1" aria-label={$t("图片选项")} onkeydown={keydown}>
 <input class="editor-image-alt" bind:value={alt} onchange={applyAlt} placeholder={$t("图片描述")} aria-label={$t("图片描述")} spellcheck="false" title={$t("图片描述")}/>
 <div class="editor-image-actions">
  <Button.Root type="button" disabled={!canReplace||busy} title={canReplace?$t("替换图片"):$t("请先保存文档，再替换图片")} onclick={()=>fileInput.click()}>{busy?$t("正在替换图片…"):$t("替换图片")}</Button.Root>
  <Button.Root type="button" onclick={remove}>{$t("删除图片")}</Button.Root>
  <Button.Root type="button" onclick={copy}>{copied?$t("已复制"):$t("复制图片地址")}</Button.Root>
 </div>
 <input bind:this={fileInput} type="file" accept="image/*" hidden onchange={replace}/>
</div>
{/if}

<style>
 .editor-image-tools{position:fixed;z-index:78;display:flex;flex-direction:column;gap:6px;width:min(340px,calc(100vw - 16px));padding:7px;border:1px solid var(--color-rule);border-radius:8px;background:var(--color-panel);box-shadow:0 8px 28px var(--color-shadow)}
 .editor-image-alt{height:30px;width:100%;padding:0 8px;border:1px solid var(--color-rule);border-radius:6px;background:var(--color-paper);color:var(--color-ink);font:inherit;font-size:var(--text-ui)}
 .editor-image-alt:focus-visible{outline:2px solid var(--color-focus);outline-offset:1px}
 .editor-image-actions{display:flex;gap:6px}
 .editor-image-actions :global(button){height:26px;padding:0 8px;border:1px solid var(--color-rule);border-radius:6px;background:var(--color-paper);color:var(--color-ink);font:inherit;font-size:var(--text-ui);white-space:nowrap;cursor:pointer}
 .editor-image-actions :global(button:hover:not(:disabled)){background:var(--color-hover)}
 .editor-image-actions :global(button:disabled){opacity:.5;cursor:default}
 .editor-image-actions :global(button:focus-visible){outline:2px solid var(--color-focus);outline-offset:1px}
</style>
