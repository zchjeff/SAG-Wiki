<script lang="ts">
 import {afterDocumentPaint,type DocumentTrace} from '../lib/document-performance';
 import DocumentFold from './DocumentFold.svelte';
 import {t} from '../lib/i18n';
 import Select from "./ui/Select.svelte";
 import DocumentOutline from './DocumentOutline.svelte';
 import{Button}from 'bits-ui';
 import './editor.css';
 import './editor-extras.css';
 import{icon}from '../lib/icons';
 import{MermaidCodeBlock}from '../lib/mermaid';
 import{lowlight}from '../lib/code-highlight';
 import{mathExtensions}from '../lib/math';
 import{imageFilesFrom,insertImageFiles,canInsertImages}from '../lib/editor-images';
 import{tableRowsFromText,tableHtmlFromRows}from '../lib/editor-table';
 import EditorImageButton from './EditorImageButton.svelte';
 import EditorSource from './EditorSource.svelte';
 import EditorExtraTools from './EditorExtraTools.svelte';
 import EditorFindBar from './EditorFindBar.svelte';
 import EditorBubble from './EditorBubble.svelte';
 import EditorImageTools from './EditorImageTools.svelte';
 import EditorCodeTools from './EditorCodeTools.svelte';
 import{DocumentFind,findKey}from '../lib/editor-find';
 import{dirname}from '../lib/domain';
 import{BoundedTableKit,BoundedTaskList,TaskItem}from '../lib/markdown-extensions';
 import{onMount,onDestroy,tick}from 'svelte';import{Editor,Extension}from '@tiptap/core';import{Plugin,PluginKey}from '@tiptap/pm/state';import{Decoration,DecorationSet}from '@tiptap/pm/view';import{editorMatches}from '../lib/search-highlights';import type{TextMatch}from '../lib/search-highlights';import MatchNavigation from './MatchNavigation.svelte';import StarterKit from '@tiptap/starter-kit';import{Markdown}from '@tiptap/markdown';import Placeholder from '@tiptap/extension-placeholder';import{LocalImage,splitFrontmatter,protectHtml,restoreHtml,hydrateImages}from '../lib/markdown';
 export let performanceTrace:DocumentTrace|undefined=undefined;
 export let editable=true;
 let disposed=false;
 export let searchTerms:string[]=[];export let body='';export let path='';export let initialMatch=0;export let onChange:(body:string)=>void=()=>{};
 export let saved=true;export let onNotice:(message:string)=>void=()=>{};
 let folded=false;
 let sourceMode=false,sourceText='';let savedSelection:{from:number;to:number}|null=null;
 let host:HTMLDivElement;let editor:Editor;let style='paragraph';let active:string[]=[];let canUndo=false,canRedo=false;
 const modelReady=performanceTrace?.stage('model');const initial=splitFrontmatter(body);let prefix=initial.prefix;modelReady?.();
 $:formatGroups=[
  [{name:'bold',label:$t("加粗")},{name:'italic',label:$t("斜体")},{name:'strike',label:$t("删除线")}],
  [{name:'bulletList',label:$t("无序列表")},{name:'orderedList',label:$t("有序列表")},{name:'blockquote',label:$t("引用")},{name:'codeBlock',label:$t("代码块")}]
 ];
 let matchCount=0,matchIndex=0;
 const matchKey=new PluginKey<{matches:TextMatch[];index:number}>('search-highlights');
 const highlights=Extension.create({name:'searchHighlights',addProseMirrorPlugins(){return [new Plugin({key:matchKey,
  state:{init:(_,state)=>({matches:editorMatches(state.doc,searchTerms),index:0}),apply(tr,value){const matches=tr.docChanged?editorMatches(tr.doc,searchTerms):value.matches;return {matches,index:tr.getMeta(matchKey)??Math.min(value.index,Math.max(0,matches.length-1))}}},
  props:{decorations(state){const {matches,index}=matchKey.getState(state)!;return DecorationSet.create(state.doc,matches.map((match,i)=>Decoration.inline(match.from,match.to,{class:'search-hit'+(i===index?' active':''),'data-search-match':String(i)})))}}
 })]}});
 function selectMatch(next:number){if(!matchCount)return;const index=(next+matchCount)%matchCount;editor.view.dispatch(editor.state.tr.setMeta(matchKey,index));const match=host.querySelector<HTMLElement>(`[data-search-match="${index}"]`)!;const diagram=match.closest('.mermaid-code-block');if(diagram&&diagram.querySelector('pre')!.hidden){
  if(!editable){diagram.scrollIntoView({block:'center'});return;}
  diagram.querySelector<HTMLButtonElement>('button')!.click();
 }match.scrollIntoView({block:'center'});}
 function update(){style=[1,2,3,4,5,6].find(level=>editor.isActive('heading',{level}))?.toString()||'paragraph';active=['bold','italic','strike','bulletList','orderedList','blockquote','codeBlock'].filter(name=>editor.isActive(name));canUndo=editor.can().undo();canRedo=editor.can().redo();}
 function format(name:string){const c=editor.chain().focus();switch(name){case'bold':c.toggleBold().run();break;case'italic':c.toggleItalic().run();break;case'strike':c.toggleStrike().run();break;case'bulletList':c.toggleBulletList().run();break;case'orderedList':c.toggleOrderedList().run();break;case'blockquote':c.toggleBlockquote().run();break;case'codeBlock':c.toggleCodeBlock().run();break;case'undo':c.undo().run();break;case'redo':c.redo().run();break;}update();}
 function attributes(allowEditing:boolean,label:string):Record<string,string>{
  return allowEditing?{role:'textbox','aria-label':label,'aria-multiline':'true'}:{role:'region','aria-label':label};
 }
 function loadImages(currentPath:string){void hydrateImages(host,currentPath,()=>!disposed&&path===currentPath);}
 async function insertImages(files:File[],position?:number){
  if(!editable||!files.length)return false;
  if(!canInsertImages(saved,path)){onNotice($t('请先保存文档，再插入图片'));return true;}
  const at=position??editor.state.selection.from;
  try{return await insertImageFiles(editor,dirname(path),files,{position:at,notify:onNotice});}
  catch(error){onNotice($t(String(error)));return true;}
 }
 function sourceChanged(text:string){sourceText=text;onChange(text);}
 function toggleSource(){
  if(!editor)return;
  if(!sourceMode){
   savedSelection={from:editor.state.selection.from,to:editor.state.selection.to};
   sourceText=prefix+restoreHtml(editor.getMarkdown());
   editor.view.dispatch(editor.state.tr.setMeta(findKey,{term:''}));
   sourceMode=true;
   return;
  }
  const next=splitFrontmatter(sourceText);prefix=next.prefix;
  editor.commands.setContent(protectHtml(next.body),{contentType:'markdown',emitUpdate:false});
  sourceMode=false;
  void tick().then(()=>{loadImages(path);update();if(editable){const size=editor.state.doc.content.size;const at=Math.min(savedSelection?.from??1,Math.max(0,size-1));const to=Math.min(savedSelection?.to??at,Math.max(at,size-1));editor.commands.setTextSelection({from:at,to});editor.commands.focus();}});
  onChange(prefix+restoreHtml(editor.getMarkdown()));
 }
 onMount(()=>{const initialized=performanceTrace?.stage('editor-init');editor=new Editor({element:host,editable,extensions:[highlights,DocumentFind,StarterKit.configure({codeBlock:false,link:{openOnClick:false}}),MermaidCodeBlock.configure({lowlight,defaultLanguage:'plaintext'}),Markdown,...BoundedTableKit,LocalImage,...mathExtensions,BoundedTaskList,TaskItem.configure({nested:true}),Placeholder.configure({placeholder:()=>$t("开始写作，也可以直接粘贴 Markdown…")})],content:protectHtml(initial.body),contentType:'markdown',editorProps:{attributes:attributes(editable,$t("文档正文")),handlePaste:(_view,event)=>{if(!editable)return false;const files=imageFilesFrom(event.clipboardData);if(files.length){event.preventDefault();void insertImages(files);return true}const text=event.clipboardData?.getData('text/plain');if(!text||event.clipboardData?.getData('text/html'))return false;event.preventDefault();const rows=tableRowsFromText(text);if(rows)editor.chain().focus().insertContent(tableHtmlFromRows(rows)).run();else editor.chain().focus().insertContent(text,{contentType:'markdown'}).run();return true},handleDrop:(view,event)=>{if(!editable)return false;const files=imageFilesFrom(event.dataTransfer);if(!files.length)return false;event.preventDefault();void insertImages(files,view.posAtCoords({left:event.clientX,top:event.clientY})?.pos);return true;}},onUpdate:()=>{if(!editable)return;onChange(prefix+restoreHtml(editor.getMarkdown()));update();loadImages(path)},onSelectionUpdate:update,onTransaction:({editor:current})=>{const value=matchKey.getState(current.state)!;matchCount=value.matches.length;matchIndex=value.index;}});
 // Complete editor normalization (including its trailing paragraph) without treating it as a user edit.
 editor.view.dispatch(editor.state.tr.setMeta('preventUpdate',true).setMeta('addToHistory',false));
 update();const value=matchKey.getState(editor.state)!;matchCount=value.matches.length;matchIndex=value.index;selectMatch(Math.min(initialMatch,Math.max(0,matchCount-1)));initialized?.();});
 $:if(editor){editor.setOptions({editable,editorProps:{...editor.options.editorProps,attributes:attributes(editable,$t('文档正文'))}});editor.view.dispatch(editor.state.tr.setMeta('editor-options',true));}
 let lastEditable=editable;
 $:if(editor&&editable!==lastEditable){lastEditable=editable;if(!editable&&sourceMode)toggleSource();}
 $:if(editor)loadImages(path);
 $:if(editor&&performanceTrace?.enabled)void afterDocumentPaint(performanceTrace,()=>!disposed&&host.isConnected);
 onDestroy(()=>{disposed=true;performanceTrace?.cancel();editor?.destroy();});
</script>
{#if editable}<div style:display={folded?'none':undefined} class="editor-toolbar native-editor-toolbar" class:source-mode={sourceMode} role="group" aria-label={$t("文档格式")}>
 <div class="format-controls">
  <div class="paragraph-control"><Select label={$t("段落样式")} bind:value={style} onValueChange={()=>{if(style==='paragraph')editor.chain().focus().setParagraph().run();else editor.chain().focus().toggleHeading({level:Number(style)as 1|2|3|4|5|6}).run();}} items={[{value:'paragraph',label:$t("正文")},{value:'1',label:$t("标题 1")},{value:'2',label:$t("标题 2")},{value:'3',label:$t("标题 3")},{value:'4',label:$t("标题 4")},{value:'5',label:$t("标题 5")},{value:'6',label:$t("标题 6")}]}/></div>
  {#each formatGroups as group}
   <span class="toolbar-divider" aria-hidden="true"></span>
   <div class="native-format-group">
    {#each group as {name,label}}
     <Button.Root type="button" title={label} aria-label={label} aria-pressed={active.includes(name)} onmousedown={(e:MouseEvent)=>e.preventDefault()} onclick={()=>format(name)}>{@html icon(name)}</Button.Root>
    {/each}
   </div>
  {/each}
  <span class="toolbar-divider" aria-hidden="true"></span>
  <div class="native-format-group history-controls">
   <Button.Root type="button" title={$t("撤销")} aria-label={$t("撤销")} disabled={!canUndo} onmousedown={(e:MouseEvent)=>e.preventDefault()} onclick={()=>format('undo')}>{@html icon('undo')}</Button.Root>
   <Button.Root type="button" title={$t("重做")} aria-label={$t("重做")} disabled={!canRedo} onmousedown={(e:MouseEvent)=>e.preventDefault()} onclick={()=>format('redo')}>{@html icon('redo')}</Button.Root>
  </div>
  {#if editor}<EditorExtraTools {editor} {sourceMode} onToggleSource={toggleSource}/>{/if}
  <EditorImageButton onFiles={files=>void insertImages(files)}/>
 </div>
</div>{/if}
<div hidden={folded}><MatchNavigation count={matchCount} index={matchIndex} onMove={step=>selectMatch(matchIndex+step)}/></div>
{#if editor&&!sourceMode}<EditorFindBar {editor}/>{/if}
<DocumentOutline><div bind:this={host} id="rich-editor" hidden={folded||sourceMode} style:display={folded||sourceMode?'none':undefined}></div>{#if sourceMode}<EditorSource value={sourceText} {editable} onInput={sourceChanged}/>{/if}{#if editor}<DocumentFold editor={editor.view.dom} {path} bind:active={folded}/>{/if}</DocumentOutline>
{#if editor}<EditorBubble {editor} enabled={editable&&!sourceMode}/>{/if}
{#if editor}<EditorImageTools {editor} {path} {saved} enabled={editable&&!sourceMode} {onNotice}/>{/if}
{#if editor}<EditorCodeTools {editor} enabled={editable&&!sourceMode}/>{/if}
