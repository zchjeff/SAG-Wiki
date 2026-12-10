import {Extension} from '@tiptap/core';
import {Plugin, PluginKey} from '@tiptap/pm/state';
import {Decoration, DecorationSet} from '@tiptap/pm/view';
import {editorMatches, type TextMatch} from './search-highlights';

export type FindMeta={term?:string;index?:number;step?:number};
export type FindState={term:string;matches:TextMatch[];index:number};

export const findKey=new PluginKey<FindState>('document-find');

// In-document find keeps its own decorations so it never shares the active
// match of the global search highlight plugin.
export const DocumentFind=Extension.create({
 name:'documentFind',
 addProseMirrorPlugins(){
  return [new Plugin<FindState>({
   key:findKey,
   state:{
    init:()=>({term:'',matches:[],index:0}),
    apply(transaction,value){
     const meta=transaction.getMeta(findKey) as FindMeta|undefined;
     if(!meta&&!transaction.docChanged)return value;
     const term=meta?.term??value.term;
     const matches=meta?.term!==undefined||transaction.docChanged?editorMatches(transaction.doc,[term]):value.matches;
     let index=meta?.index??value.index;
     if(meta?.step!==undefined)index=matches.length?(index+meta.step+matches.length)%matches.length:0;
     else if(meta?.term!==undefined)index=0;
     index=Math.min(Math.max(index,0),Math.max(0,matches.length-1));
     return {term,matches,index};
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
