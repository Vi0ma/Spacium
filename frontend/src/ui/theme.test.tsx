import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { saveTheme, themePreference, themeStorageKey, ThemeProvider, ThemeToggle } from './theme';

const bootstrap = readFileSync(new URL('../../index.html', import.meta.url), 'utf8').match(/<script>([\s\S]+?)<\/script>/)?.[1];
if (!bootstrap) throw new Error('Expected a synchronous theme bootstrap');

function initialTheme(saved: string | null, dark?: boolean, storageBlocked = false) {
  const dataset: Record<string,string> = {};
  const meta = {content:''};
  runInNewContext(bootstrap!, {
    document: {documentElement:{dataset},querySelector:()=>meta},
    localStorage: {getItem:()=>{
      if (storageBlocked) throw new Error('Storage unavailable');
      return saved;
    }},
    window: dark === undefined ? {} : {matchMedia:()=>({matches:dark})},
  });
  return {theme:dataset.theme,color:meta.content};
}

afterEach(()=>vi.unstubAllGlobals());

describe('Spatial OS theme bootstrap',()=>{
  it('prefers a saved Light choice over a dark operating system',()=>{
    expect(initialTheme('light',true)).toEqual({theme:'light',color:'#f6f5f2'});
  });
  it('restores Dark before React starts on refresh',()=>{
    expect(initialTheme('dark',false)).toEqual({theme:'dark',color:'#10131c'});
  });
  it('uses system preferences for absent, inaccessible, or invalid storage',()=>{
    expect(initialTheme(null,true).theme).toBe('dark');
    expect(initialTheme('invalid',false).theme).toBe('light');
    expect(initialTheme(null,true,true).theme).toBe('dark');
  });
  it('defaults to Light without a system preference',()=>{
    expect(initialTheme(null).theme).toBe('light');
  });
});

describe('theme preferences and control',()=>{
  it('stores only an explicit theme choice and reads it back',()=>{
    const data=new Map<string,string>();
    const storage={getItem:(key:string)=>data.get(key)??null,setItem:(key:string,value:string)=>void data.set(key,value)};
    expect(themePreference(storage)).toBeNull();
    saveTheme(storage,'dark');
    expect(data.get(themeStorageKey)).toBe('dark');
    expect(themePreference(storage)).toBe('dark');
  });
  it('does not fail when storage access is blocked',()=>{
    const blocked=()=>{throw new Error('Storage blocked');};
    expect(themePreference({getItem:blocked})).toBeNull();
    expect(()=>saveTheme({setItem:blocked},'light')).not.toThrow();
  });
  it.each([
    ['light','Switch to dark mode'],
    ['dark','Switch to light mode'],
  ])('gives the %s control an accessible action label', (theme,label)=>{
    vi.stubGlobal('document',{documentElement:{dataset:{theme}}});
    const markup=renderToStaticMarkup(<ThemeProvider><ThemeToggle compact/></ThemeProvider>);
    expect(markup).toContain('type="button"');
    expect(markup).toContain('aria-label="'+label+'"');
    expect(markup).toContain('title="'+label+'"');
  });
});
