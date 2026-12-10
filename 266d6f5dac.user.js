// ==UserScript==
// @name         266d6f5dac
// @namespace    dusk.266d6f5dac
// @version      1.0.2
// @match        *://*/*
// @grant        GM_xmlhttpRequest
// @connect      example.org
// @run-at       document-idle
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_registerMenuCommand
// @downloadURL  https://raw.githubusercontent.com/TTXSJie/Dusk/main/266d6f5dac.user.js
// @updateURL    https://raw.githubusercontent.com/TTXSJie/Dusk/main/266d6f5dac.user.js
// ==/UserScript==

(async()=>{'use strict';const S="uNEi3QaE3eFc8k7zXoQHsg==",I=200000,K='k',M={"iv": "2ctw1tRtWz2OS/0o", "ct": "6OC8RYnAuNwdz3trgP+Mvkx5GjZzMI6WmzLARbHNTIa0JNz7C8VWMlCWyNdrEmck+ZvWzF9MrQnuZGejmnd9IUIOmAoFFcH/mVmSOx13f3THO33aetU9"},C={"iv": "FghhrZKnksjQDjhl", "ct": "nVc2H4uAGnGIIYXvHkEg6w6cMGZcbMKregA+b8K5qVrez3Ukd06/MMTzmLihBZzCJPqSb0BEDoVqGOrgoKveKrUnnJHfklxaAiHkcVGQefa+rO6OQRfChaUcb9Ur7s9JByeapxXmXUudP4XZX0Gniee76hA0eGGTO30fhS1Zcjhk7D9/bS1jeaP4nAk50PQ2V99udmD8fLBu9zjamIiPBzmueVqV9E0YBigdkpOYfgsRVCkRWBaNTOuvAFnoL64U01GsAkgOTIqbE0NvxbN3xAN4Z3lpzcpbu10iqZ3q/ptMt+3LIL5YbokhotWnXSdFB1JyLBCswESZ8b04GzHuJLEYWWVf0fGU8VCG2CJozyzb9nqexX0nmxu2qDS0kx56nmk84a1n3nGIbQuu8lTBWajYNHFUFH4XlseXhp8ab1NmmTYeRI7iHnohh5aQamkWFqsjzKN/3P7zB57qT14LyHDnQcO9XE2gpuC/0GvPVdUMvSxaXKg3s1NEJypRk3ccGME93agcTwXs1Cl2DzIw9/4NldTNwzz5yLf03Jgklj7DvrNvyne3dmR4hrMVMSJJ1us3YSWNwXmkoo7DFKZDx8DvAs9x16+rAERHKtc0v8B/EFnJBOtPiob1TPPKqxKnZKGEbyTA1odyquA9g/2GIklvM3m2EvP3WKzRebMbmEqWlQtCntVxp84+NCUw6evb73dLveVxayfmAcwwACAveke8tgxPGdKo8CAaWQpn2RbjlKj3kH+yLFRdWbG8UHIF30ydSQxv88iApztWqtreGFQw+jkgvfijQtf97wtBfEsR1vL3iXYgaK0N7dIzxGDvwbEMwZQTwql3wm+yVCZISaApX7Ymf8ypaBysRhM5+fOqWCe4oQJojgy+uC9Wa/rr4w/12jpS8xWOTy8QvlzGfvxfXhE/76iS1brwYiDza4YhcAoGEmvqufF31bvC79MDpdeSGJTIjIB3OxEE2Nt4W6KSU4fvCesuOQFeFbz4"};const b=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),e=u=>btoa(String.fromCharCode(...new Uint8Array(u))),d=async(r,p)=>new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b(p.iv)},await crypto.subtle.importKey('raw',r,'AES-GCM',false,['decrypt']),b(p.ct))),dv=async w=>crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:b(S),iterations:I},await crypto.subtle.importKey('raw',new TextEncoder().encode(w),'PBKDF2',false,['deriveBits']),256);const ask=async()=>{for(let i=0;i<2;i++){const w=prompt((i?'密码不对,再输一次。\n':'')+'输入密码:');if(!w)return null;const r=await dv(w);try{const m=JSON.parse(await d(r,M));GM_setValue(K,e(r));return[r,m]}catch(x){}}alert('密码不对');return null};let r=GM_getValue(K,''),m=null;if(r){try{r=b(r);m=JSON.parse(await d(r,M))}catch(x){GM_deleteValue(K);r=null}}if(!m){GM_registerMenuCommand('解锁',async()=>{if(await ask())location.reload()});return}if(!m.re.some(x=>new RegExp(x).test(location.href)))return;const src=await d(r,C);new Function("GM_xmlhttpRequest,GM_getValue,GM_setValue,GM_deleteValue,unsafeWindow",src)(typeof GM_xmlhttpRequest!=='undefined'?GM_xmlhttpRequest:undefined,typeof GM_getValue!=='undefined'?GM_getValue:undefined,typeof GM_setValue!=='undefined'?GM_setValue:undefined,typeof GM_deleteValue!=='undefined'?GM_deleteValue:undefined,typeof unsafeWindow!=='undefined'?unsafeWindow:undefined);})();
