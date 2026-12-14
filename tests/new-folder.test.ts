// @vitest-environment happy-dom
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {mount,tick,unmount} from 'svelte';
import App from '../src/App.svelte';

const {invoke}=vi.hoisted(()=>({invoke:vi.fn()}));
vi.mock('@tauri-apps/api/core',()=>({invoke}));
vi.mock('@tauri-apps/api/event',()=>({listen:vi.fn(async()=>()=>{})}));
vi.mock('@tauri-apps/api/window',()=>({getCurrentWindow:()=>({onCloseRequested:async()=>()=>{}})}));
vi.mock('@tauri-apps/plugin-dialog',()=>({open:vi.fn()}));

let app:ReturnType<typeof mount>|undefined;
let created=false;
beforeEach(()=>{
 localStorage.clear();localStorage.setItem('sag.onboarding.seen','1');
 created=false;
 invoke.mockImplementation(async(command,args)=>{
  if(command==='get_settings')return{theme:'light',start_page:'ask',editor_size:15,answer:{model:'test',models:['test']}};
  if(command==='list_roots')return[{path:'/notes',name:'Notes',status:'ready',count:1,error:null}];
  if(command==='list_files')return[{id:1,path:'/notes/intro.md',name:'intro.md',index_status:'complete'}];
  if(command==='get_index_status')return{paused:false,tasks:[]};
  if(command==='list_removed_directories')return[];
  if(command==='list_notes')return[];
  if(command==='list_entries'){
   const entries=[
    {path:'/notes/日报',name:'日报',directory:true,symlink:false},
    {path:'/notes/nested',name:'nested',directory:true,symlink:false},
    {path:'/notes/intro.md',name:'intro.md',directory:false,symlink:false},
   ];
   return args.path==='/notes'?entries.filter(entry=>created||entry.path!=='/notes/日报'):[];
  }
  if(command==='create_folder'){created=true;return '/notes/日报';}
  return[];
 });
});
afterEach(async()=>{if(app)await unmount(app);app=undefined;document.body.innerHTML='';vi.clearAllMocks();localStorage.clear()});

async function start(){app=mount(App,{target:document.body});await vi.waitFor(()=>expect(document.querySelector('.ask-content')).not.toBeNull())}
const menuItems=()=>[...document.querySelectorAll<HTMLElement>('#context-menu .menu-item')];
async function submitFolderName(name:string){
 const input=document.querySelector<HTMLInputElement>('[role="dialog"] input')!;
 input.value=name;input.dispatchEvent(new Event('input',{bubbles:true}));await tick();
 document.querySelector<HTMLFormElement>('[role="dialog"] form')!.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));
}

it('文件夹菜单可新建文件夹，成功后展开侧栏且停留在当前页面',async()=>{
 await start();
 document.querySelector<HTMLButtonElement>('.tree-row .tree-more')!.click();
 await vi.waitFor(()=>expect(menuItems().some(item=>item.textContent==='新建文件夹')).toBe(true));
 menuItems().find(item=>item.textContent==='新建文件夹')!.click();
 await vi.waitFor(()=>expect(document.querySelector('[role="dialog"]')?.textContent).toContain('新建文件夹'));
 await submitFolderName('日报');
 await vi.waitFor(()=>expect(invoke).toHaveBeenCalledWith('create_folder',{parent:'/notes',name:'日报'}));
 await vi.waitFor(()=>expect(document.querySelector('.tree-name[title="/notes/日报"]')).not.toBeNull());
 expect(document.querySelector('.tree-row [aria-label="展开Notes"]')).toBeNull();
 expect(document.querySelector('.editor')).toBeNull();
 expect(document.querySelector('#notice')?.textContent).toContain('文件夹已创建');
 expect(document.querySelector('[role="dialog"]')).toBeNull();
});

it('文件夹空白处菜单可新建文件夹，成功后仍停留在该文件夹',async()=>{
 await start();
 document.querySelector<HTMLButtonElement>('.workspace-switch [title="文件"]')!.click();
 await vi.waitFor(()=>expect(document.querySelector('.folder-browser')).not.toBeNull());
 document.querySelector<HTMLElement>('.tree-name[title="/notes"]')!.click();
 await vi.waitFor(()=>expect([...document.querySelectorAll('.simple-file-row')].some(row=>row.textContent?.includes('nested'))).toBe(true));
 document.querySelector<HTMLElement>('.folder-browser')!.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,clientX:500,clientY:450,cancelable:true}));
 await tick();
 expect(menuItems().map(item=>item.textContent?.trim())).toEqual(['新建文档','新建文件夹','添加文件','接收分享']);
 menuItems().find(item=>item.textContent==='新建文件夹')!.click();
 await vi.waitFor(()=>expect(document.querySelector('[role="dialog"]')?.textContent).toContain('新建文件夹'));
 await submitFolderName('日报');
 await vi.waitFor(()=>expect(invoke).toHaveBeenCalledWith('create_folder',{parent:'/notes',name:'日报'}));
 await vi.waitFor(()=>expect(document.querySelector('.simple-file-list [title="/notes/日报"]')).not.toBeNull());
 expect(document.querySelector('.folder-browser')).not.toBeNull();
 expect(document.querySelector('.editor')).toBeNull();
});

it('文件菜单不提供新建文件夹，文件夹条目提供',async()=>{
 await start();
 document.querySelector<HTMLButtonElement>('.workspace-switch [title="文件"]')!.click();
 await vi.waitFor(()=>expect(document.querySelector('.folder-browser')).not.toBeNull());
 document.querySelector<HTMLElement>('.tree-name[title="/notes"]')!.click();
 await vi.waitFor(()=>expect([...document.querySelectorAll('.simple-file-row')].some(row=>row.textContent?.includes('intro.md'))).toBe(true));
 document.querySelector<HTMLElement>('.simple-file-entry [title="/notes/nested"]')!.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,clientX:500,clientY:300,cancelable:true}));
 await tick();
 expect(menuItems().some(item=>item.textContent==='新建文件夹')).toBe(true);
 const fileRow=[...document.querySelectorAll<HTMLElement>('.simple-file-row')].find(row=>row.textContent?.includes('intro.md'))!;
 fileRow.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,clientX:500,clientY:300,cancelable:true}));
 await tick();
 expect(menuItems().some(item=>item.textContent==='新建文件夹')).toBe(false);
 expect(menuItems().some(item=>item.textContent==='从知识库移除')).toBe(true);
});

it('创建失败时保留弹窗并显示原因',async()=>{
 const fallback=invoke.getMockImplementation()!;
 invoke.mockImplementation(async(command,args)=>command==='create_folder'
  ? Promise.reject(new Error('文件夹已存在'))
  : fallback(command,args));
 await start();
 document.querySelector<HTMLButtonElement>('.tree-row .tree-more')!.click();
 await vi.waitFor(()=>expect(menuItems().some(item=>item.textContent==='新建文件夹')).toBe(true));
 menuItems().find(item=>item.textContent==='新建文件夹')!.click();
 await vi.waitFor(()=>expect(document.querySelector('[role="dialog"]')).not.toBeNull());
 await submitFolderName('日报');
 await vi.waitFor(()=>expect(document.querySelector('[role="dialog"] [role="alert"]')?.textContent).toContain('文件夹已存在'));
 expect(document.querySelector('[role="dialog"]')).not.toBeNull();
 expect(document.querySelector<HTMLButtonElement>('[role="dialog"] button[type="submit"]')!.disabled).toBe(false);
});

it('已不存在的展开文件夹不会阻止启动，并从侧栏状态中移除',async()=>{
 localStorage.setItem('sag.sidebar.expanded',JSON.stringify(['/notes/missing','/notes']));
 const fallback=invoke.getMockImplementation()!;
 invoke.mockImplementation(async(command,args)=>command==='list_entries'&&args.path==='/notes/missing'
  ? Promise.reject(new Error('路径不可用：/notes/missing'))
  : fallback(command,args));
 await start();
 expect(document.querySelector('.startup-error')).toBeNull();
 await vi.waitFor(()=>expect(JSON.parse(localStorage.getItem('sag.sidebar.expanded')!)).toEqual(['/notes']));
 await vi.waitFor(()=>expect(document.querySelector('.tree-name[title="/notes/nested"]')).not.toBeNull());
});
