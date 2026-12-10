import {Extension} from '@tiptap/core';
import type {Node as ProseMirrorNode} from '@tiptap/pm/model';
import {Plugin, PluginKey} from '@tiptap/pm/state';
import {Decoration, DecorationSet} from '@tiptap/pm/view';
import {editorMatches, type TextMatch} from './search-highlights';

export type FindMeta={term?:string;index?:number;step?:number;caseSensitive?:boolean;wholeWord?:boolean};
export type FindState={term:string;matches:TextMatch[];index:number;caseSensitive:boolean;wholeWord:boolean};

export const findKey=new PluginKey<FindState>('document-find');

function escaped(text:string):string {
 return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Finds term in the document; defaults to the shared normalized, case-insensitive matcher. */
export function findInDocument(doc:ProseMirrorNode,term:string,caseSensitive=false,wholeWord=false):TextMatch[]{
 if(!term)return [];
 if(!caseSensitive&&!wholeWord)return editorMatches(doc,[term]);
 const body=escaped(term);
 const pattern=new RegExp(wholeWord?`(?<![\\p{L}\\p{N}_])(?:${body})(?![\\p{L}\\p{N}_])`:body,caseSensitive?'gu':'giu');
 const matches:TextMatch[]=[];
 doc.descendants((node,pos)=>{
  if(!node.isTextblock)return;
  const text=node.textBetween(0,node.content.size,'','\ufffc');
  let match:RegExpExecArray|null;
  pattern.lastIndex=0;
  while((match=pattern.exec(text))){
   matches.push({from:pos+1+match.index,to:pos+1+match.index+match[0].length});
   if(!match[0].length)pattern.lastIndex++;
  }
  return false;
 });
 return matches;
}

/** Replaces every current match from the end so earlier positions stay valid. */
export function replaceAllMatches(editor:{state:any;view:any;schema:any},replacement:string):number{
 const state=findKey.getState(editor.state);
 if(!state?.matches.length)return 0;
 const tr=editor.state.tr;
 for(const match of [...state.matches].reverse()){
  if(replacement)tr.replaceWith(match.from,match.to,editor.schema.text(replacement));
  else tr.delete(match.from,match.to);
 }
 editor.view.dispatch(tr);
 return state.matches.length;
}

// In-document find keeps its own decorations so it never shares the active
// match of the global search highlight plugin.
export const DocumentFind=Extension.create({
 name:'documentFind',
 addProseMirrorPlugins(){
  return [new Plugin<FindState>({
   key:findKey,
   state:{
    init:()=>({term:'',matches:[],index:0,caseSensitive:false,wholeWord:false}),
    apply(transaction,value){
     const meta=transaction.getMeta(findKey) as FindMeta|undefined;
     if(!meta&&!transaction.docChanged)return value;
     const term=meta?.term??value.term;
     const caseSensitive=meta?.caseSensitive??value.caseSensitive;
     const wholeWord=meta?.wholeWord??value.wholeWord;
     const recompute=transaction.docChanged||meta?.term!==undefined||meta?.caseSensitive!==undefined||meta?.wholeWord!==undefined;
     const matches=recompute?findInDocument(transaction.doc,term,caseSensitive,wholeWord):value.matches;
     let index=meta?.index??value.index;
     if(meta?.step!==undefined)index=matches.length?(index+meta.step+matches.length)%matches.length:0;
     else if(recompute)index=0;
     index=Math.min(Math.max(index,0),Math.max(0,matches.length-1));
     return {term,matches,index,caseSensitive,wholeWord};
    },
   },
   props:{
    decorations(state){
     const value=findKey.getState(state)!;
     return DecorationSet.create(state.doc,value.matches.map((match,index)=>Decoration.inline(match.from,match.to,{
      class:'find-hit'+(index===value.index?' active':''),
     })));
    },
   },
  })];
 },
});
