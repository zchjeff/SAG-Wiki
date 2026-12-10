import {common,createLowlight} from 'lowlight';

// Common languages cover every entry in the editor's language picker.
export const lowlight=createLowlight(common);

const aliases:Record<string,string>={
 'js':'javascript','jsx':'javascript','ts':'typescript','tsx':'typescript',
 'html':'xml','xhtml':'xml','c++':'cpp','cs':'csharp','sh':'bash','shell':'bash',
 'yml':'yaml','py':'python','rb':'ruby','text':'plaintext','txt':'plaintext',
};

export function normalizedLanguage(language:string|null|undefined):string{
 const raw=(language??'').trim().toLowerCase();
 if(!raw)return'';
 const name=aliases[raw]??raw;
 return lowlight.registered(name)?name:'';
}

type HastNode={type:string;value?:string;tagName?:string;properties?:{className?:string[]|string};children?:HastNode[]};

function escapeHtml(value:string):string{
 return value.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

function hastToHtml(node:HastNode):string{
 if(node.type==='text')return escapeHtml(node.value??'');
 if(node.type!=='element')return'';
 const name=/^[a-z][a-z0-9-]*$/i.test(node.tagName??'')?node.tagName!:'span';
 const value=node.properties?.className;
 const className=Array.isArray(value)?value.join(' '):typeof value==='string'?value:'';
 const attribute=className?` class="${escapeHtml(className)}"`:'';
 return`<${name}${attribute}>${(node.children??[]).map(hastToHtml).join('')}</${name}>`;
}

// Returns highlighted HTML for a known language, or '' when it cannot be highlighted.
export function highlightHtml(code:string,language:string|null|undefined):string{
 const name=normalizedLanguage(language);
 if(!name)return'';
 try{
  const result=lowlight.highlight(name,code) as unknown as HastNode;
  return(result.type==='root'?(result.children??[]):[result]).map(hastToHtml).join('');
 }catch{
  return'';
 }
}
