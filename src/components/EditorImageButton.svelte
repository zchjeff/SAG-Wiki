<script lang="ts">
 import{Button}from 'bits-ui';
 import{t} from '../lib/i18n';
 import{icon}from '../lib/icons';
 export let onFiles:(files:File[])=>void=()=>{};
 let input:HTMLInputElement|null=null;
 function picked(event:Event){
  const target=event.currentTarget as HTMLInputElement;
  const files=[...(target.files??[])];
  target.value='';
  if(files.length)onFiles(files);
 }
</script>
<span class="toolbar-divider" aria-hidden="true"></span>
<div class="native-format-group">
 <Button.Root type="button" title={$t("插入图片")} aria-label={$t("插入图片")} onmousedown={(e:MouseEvent)=>e.preventDefault()} onclick={()=>input?.click()}>{@html icon('image')}</Button.Root>
 <input bind:this={input} type="file" accept="image/png,image/jpeg,image/gif,image/webp,image/svg+xml" multiple hidden onchange={picked}/>
</div>
