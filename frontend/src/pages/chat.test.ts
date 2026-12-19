import {it,expect} from 'vitest';
import {refreshHistory} from './TeamChat';

const page=(ids:string[],hasOlder=true)=>({hasOlder,messages:ids.map(id=>({
  id,authorId:'user',authorName:'Ada',content:id,createdAt:'2026-01-01T00:00:00Z'
}))});

it('keeps loaded history in server order without duplicating overlapping pages',()=>{
  const current=page(['a','b','c'],false);
  const refreshed=refreshHistory(current,page(['b','c','d']));
  expect(refreshed).toEqual(page(['a','b','c','d'],false));
  expect(refreshHistory(refreshed,page(['b','c','d']))).toEqual(refreshed);
});
it('restarts at the latest page if a polling gap exceeds one page',()=>{
  expect(refreshHistory(page(['a']),page(['c','d']))).toEqual(page(['c','d']));
  expect(refreshHistory(undefined,page([],false))).toEqual(page([],false));
});
