// ==UserScript==
// @name         266d6f5dac
// @namespace    dusk.266d6f5dac
// @version      1.0.1
// @match        *://*/*
// @grant        GM_xmlhttpRequest
// @run-at       document-idle
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_registerMenuCommand
// @downloadURL  https://raw.githubusercontent.com/TTXSJie/Dusk/main/266d6f5dac.user.js
// @updateURL    https://raw.githubusercontent.com/TTXSJie/Dusk/main/266d6f5dac.user.js
// ==/UserScript==

(async()=>{'use strict';const S="uNEi3QaE3eFc8k7zXoQHsg==",I=200000,K='k',M={"iv": "bd0PRYCCzFZeMJ9Z", "ct": "A7N3pFAJfixC+DjhzfC32gK6vI5NgnyKcq4T3wWpq1DWhdnphwREq0r62mVqAt6SqYlGymHP3HE+23/etRDgiR5LgYo4c5pS/dlZpmxsu8/kfQcaR6h9"},C={"iv": "ntL3iiHmO5KNKM8n", "ct": "IdaEyOortyXcCFrOZkVwfNkGhluXesGFAJtNzz4nh9MgRenWMMS2UVKh15eh5JVJo9PMDU78Laq1lW2MqKBxgofoZEMwXJ2JWlvxXQOXEe7YLPTQOQmGvuvqcspW8ATx7GMRSUsIl82dX9W4FbPBCju7hHpqyBGpgQ2leOxvBRenD8lNucXTUpxylfRP9xg8HMpFl6qgAIwTsxPUBm2NQXNUPs6T1WXPZqUEBmu80vZbOmxtLQYxkHqH8f7MFg3VxBP4/hC+JVhMFplLys35dam+p6H5NSu7SN0yJEs+Cb2rphO11Sy9VZSPSye/qnWVnWkkXmkTbbhjtoOv1e1tylLmOvIwdEGuu9//GiebqWItT0YTm5AqE2MuyWP36rNziwRSPYYYmBlyqJHdbbegPLvLrVxOJ4nEnjebYw+dWHCmgxXHLF1sU1C3MkdSFjxtpHbJmFP2gQU9T4Zp0lks68UG5y1+tx6BjuhNQC/itVuUu+D7HSxMRxkyKHsY980simskWtcjC7NH5x//6op23sxDRAVl2z2L5Fh7lqelN/EqvhdH/iU8fo8NRbtfdx9muaFr8eL6G9hHUKiS9QHst2ukGychMLsAqcvq0bMYf+p914/Y5vYuBQXvgfWfi+pd6LYXvs1+BTNKVaib2PjeaAtboYlmlsaFarPkeA5Q9BsGwFxOX8EoFnPNTuiPLqFk/aYHYc9WZq+yCdMvWXVHi16ewB+6+E2Udv9xjRkMSixsMXVhLa+QT+dqyGlvOe95LT1IrZJ07IHZjChlAIkJIl1DzVL3cpY+JQHEVzNi6Zmmlap8FNDKFxIr1lQ8haVsIBUE4uWe1RXTKCXCMU5bbY4DjV7u+yehadui+ZYgRnywABQgXUBIRUWSa66Z2JRaSgUeWnGLAw7qJMZzutAIhq7U+5YU8t7bgR6JePcyl+DDQeituPuQ5OBK+A=="};const b=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),e=u=>btoa(String.fromCharCode(...new Uint8Array(u))),d=async(r,p)=>new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b(p.iv)},await crypto.subtle.importKey('raw',r,'AES-GCM',false,['decrypt']),b(p.ct))),dv=async w=>crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:b(S),iterations:I},await crypto.subtle.importKey('raw',new TextEncoder().encode(w),'PBKDF2',false,['deriveBits']),256);const ask=async()=>{for(let i=0;i<2;i++){const w=prompt((i?'密码不对,再输一次。\n':'')+'输入密码:');if(!w)return null;const r=await dv(w);try{const m=JSON.parse(await d(r,M));GM_setValue(K,e(r));return[r,m]}catch(x){}}alert('密码不对');return null};let r=GM_getValue(K,''),m=null;if(r){try{r=b(r);m=JSON.parse(await d(r,M))}catch(x){GM_deleteValue(K);r=null}}if(!m){GM_registerMenuCommand('解锁',async()=>{if(await ask())location.reload()});return}if(!m.re.some(x=>new RegExp(x).test(location.href)))return;const src=await d(r,C);new Function("GM_xmlhttpRequest,GM_getValue,GM_setValue,GM_deleteValue,unsafeWindow",src)(typeof GM_xmlhttpRequest!=='undefined'?GM_xmlhttpRequest:undefined,typeof GM_getValue!=='undefined'?GM_getValue:undefined,typeof GM_setValue!=='undefined'?GM_setValue:undefined,typeof GM_deleteValue!=='undefined'?GM_deleteValue:undefined,typeof unsafeWindow!=='undefined'?unsafeWindow:undefined);})();
