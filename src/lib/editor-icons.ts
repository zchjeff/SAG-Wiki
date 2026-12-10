import {Bold, Code, Eye, FileCode2, Italic, Link2, ListChecks, Minus, Search, Sigma, Strikethrough, Table2, type LucideIconData} from '@lucide/icons';
import {buildLucideSvg} from '@lucide/icons/build';

const glyphs:Record<string,LucideIconData>={
 bold:Bold,italic:Italic,strike:Strikethrough,
 inlineCode:Code,link:Link2,table:Table2,taskList:ListChecks,rule:Minus,find:Search,richText:Eye,source:FileCode2,math:Sigma,
};

export const editorIcon=(name:string)=>buildLucideSvg(glyphs[name],{
 className:'icon',hasA11yProp:false,attributes:{focusable:'false'},
});
