import {AlignCenter, AlignLeft, AlignRight, Bold, Code, Eye, FileCode2, Italic, Keyboard, Link2, ListChecks, Minus, Rows3, Search, Sigma, Strikethrough, Table2, type LucideIconData} from '@lucide/icons';
import {buildLucideSvg} from '@lucide/icons/build';

const glyphs:Record<string,LucideIconData>={
 bold:Bold,italic:Italic,strike:Strikethrough,
 inlineCode:Code,link:Link2,table:Table2,taskList:ListChecks,rule:Minus,find:Search,richText:Eye,source:FileCode2,math:Sigma,alignLeft:AlignLeft,alignCenter:AlignCenter,alignRight:AlignRight,headerRow:Rows3,keyboard:Keyboard,
};

export const editorIcon=(name:string)=>buildLucideSvg(glyphs[name],{
 className:'icon',hasA11yProp:false,attributes:{focusable:'false'},
});
