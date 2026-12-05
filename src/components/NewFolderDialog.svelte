<script lang="ts">
 import {Button} from 'bits-ui';
 import {api} from '../lib/api';
 import {t} from '../lib/i18n';
 import Input from './ui/Input.svelte';
 import Modal from './ui/Modal.svelte';

 export let parent:string;
 export let onClose:()=>void;
 export let onCreated:(path:string)=>void;

 let name='',error='',saving=false;

 function close(){if(!saving)onClose();}
 async function create(){
  if(saving||!name.trim())return;
  saving=true;error='';
  try{
   const path=await api<string>('create_folder',{parent,name:name.trim()});
   onClose();
   onCreated(path);
  }catch(e){
   error=e instanceof Error?e.message:String(e);
  }finally{saving=false;}
 }
</script>

<Modal label={$t('新建文件夹')} onClose={close}>
 <form onsubmit={event=>{event.preventDefault();void create()}}>
  <div class="dialog-head"><h2>{$t('新建文件夹')}</h2></div>
  <div class="dialog-body">
   <label class="field-label">{$t('文件夹名称')}<Input bind:value={name} required data-autofocus disabled={saving}/></label>
   {#if error}<p class="form-error" role="alert">{$t(error)}</p>{/if}
  </div>
  <div class="dialog-footer">
   <Button.Root type="button" disabled={saving} onclick={close}>{$t('取消')}</Button.Root>
   <Button.Root type="submit" class="primary" disabled={saving||!name.trim()}>{$t('创建')}</Button.Root>
  </div>
 </form>
</Modal>