'use strict';
const paths={
 steps:'M4 5h4v4H4zM10 11h4v4h-4zM16 17h4v4h-4zM12 5h7v7m0-7-5 5',
 flow:'M8 5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Zm13 14a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0ZM8 5h9a3.5 3.5 0 0 1 0 7H7a3.5 3.5 0 0 0 0 7h9',
 pause:'M8 5v14m8-14v14',
 split:'M9 4H4v16h5zM20 4h-5v16h5z',
 orbitGame:'M6 6h12q3 0 4 11c.3 3-2 4-4 2l-3-3H9l-3 3c-2 2-4.3 1-4-2Q3 6 6 6Zm-.5 5h5m-2.5-2.5v5m7-1.5h.1m2.5-2.5h.1',
 layers:'m2 7 10-5 10 5-10 5L2 7Zm0 5 10 5 10-5M2 17l10 5 10-5',
 bookmark:'M6 3h12v18l-6-4-6 4V3Z',
 chart:'M4 3v18h17m-13-4v-5m5 5V5m5 12V9',
 puzzle:'M9 4H4v6c6-3 6 6 0 4v6h6c-3-6 6-6 4 0h6v-6c6 2 6-7 0-4V4h-6C16-1 7-1 9 4Z',
 book:'M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1v14',
 cap:'m2 9 10-5 10 5-10 5L2 9Zm4 2v5c3 3 9 3 12 0v-5m4-2v7',
 terminal:'M5 4h14q3 0 3 3v10q0 3-3 3H5q-3 0-3-3V7q0-3 3-3ZM6 9l3 3-3 3m6 0h5',
 guide:'M6 3h13v18H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3ZM3 18a3 3 0 0 1 3-3h13M8 7h6M8 10h4',
 trophy:'M6 3h12v5c0 5-3 8-6 8S6 13 6 8V3Zm0 2H2c0 5 1 7 6 8m10-8h4c0 5-1 7-6 8m-4 3v4m-5 1h10',
 lock:'M6.5 10H17a2.5 2.5 0 0 1 2.5 2.5v6A2.5 2.5 0 0 1 17 21H7a2.5 2.5 0 0 1-2.5-2.5v-6A2.5 2.5 0 0 1 7 10Zm1-.5V7a4.5 4.5 0 0 1 9 0v2.5M12 15v1.5',
 unlock:'M6.5 10H17a2.5 2.5 0 0 1 2.5 2.5v6A2.5 2.5 0 0 1 17 21H7a2.5 2.5 0 0 1-2.5-2.5v-6A2.5 2.5 0 0 1 7 10Zm1 0V7a4.5 4.5 0 0 1 9 0M12 15v1.5',
 panel:'M5 3.5h14q3 0 3 3v11q0 3-3 3H5q-3 0-3-3v-11q0-3 3-3Zm5 .5v16',
 right:'m9 6 6 6-6 6',left:'m15 6-6 6 6 6',down:'m6 9 6 6 6-6',
 arrow:'M4 12h16m-7-7 7 7-7 7',back:'M20 12H4m7-7-7 7 7 7',up:'M12 20V4m-7 7 7-7 7 7',
 check:'m4.5 12 4.5 4.5L19.5 6',close:'M6 6l12 12M6 18 18 6',plus:'M5 12h14M12 5v14',minus:'M5 12h14',
 gear:'M10 2h4l.7 2.4 2.1 1.2 2.4-.5 2 3.5-1.6 1.9v2.9l1.6 2-2 3.5-2.4-.5-2.1 1.2L14 22h-4l-.7-2.4-2.1-1.2-2.4.5-2-3.5 1.6-2v-2.9l-1.6-1.9 2-3.5 2.4.5 2.1-1.2L10 2ZM15.3 12a3.3 3.3 0 1 1-6.6 0 3.3 3.3 0 1 1 6.6 0',
 bolt:'M13.8 2 4.6 13.5h6.1L9.5 22l10-12h-6.8z',
 flame:'M12 22c5 0 8-3 8-8 0-3-1-5-3-7 0 2-1 3-2 3 1-4-1-7-5-9 1 6-6 7-6 13 0 5 3 8 8 8Z',
 play:'M6.5 4.5Q6.5 3 8 4l12 7q1.5 1 0 2L8 20q-1.5 1-1.5-.5Z',
 star:'m12 2 3 6.5 7 .9-5.2 5 1.4 7.1L12 18l-6.2 3.5 1.4-7.1L2 9.4l7-.9Z',
 flag:'M5 22V4c6-5 8 3 15-1v11c-7 4-9-4-15 1',
 target:'M21 12a9 9 0 1 1-9-9m4 9a4 4 0 1 1-4-4m0 4 6-6m-2 2V5l4-4v3h3l-4 4Z',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM9.1 9a3 3 0 1 1 4.5 2.6C12.6 12 12 12.7 12 14m0 3h.01',
 eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 bulb:'M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9H9Zm0 3h6m-5 2h4',
 table:'M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2ZM3 9h18M3 14.5h18M10 9v11',
 db:'M20.5 6c0 2-4 3.6-8.5 3.6S3.5 8 3.5 6s4-3.6 8.5-3.6S20.5 4 20.5 6Zm-17 0v12c0 2 4 3.6 8.5 3.6s8.5-1.6 8.5-3.6V6m-17 6c0 2 4 3.6 8.5 3.6s8.5-1.6 8.5-3.6',
 reset:'M3 11a9 9 0 1 1 2 7M3 5v6h6',
 code:'m7 6-5 6 5 6m10-12 5 6-5 6m-3-15-4 18',
 search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 6v6l4 2',
 alert:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 6v7m0 4h.01',
 rocket:'M10 15C13 15 21 10 21 3c-7 0-12 8-12 11Zm-1-3-5-.2L7 7l5-.2m0 8 .2 5 4.8-3 .2-5M8 17l-3 3m0-4-2 2m6 1-2 2M17 8h.1',
 edit:'M14 5l5 5M4 20l5-1L21 7 17 3 5 15Z',
 list:'M4 6h1m4 0h11M4 12h1m4 0h11M4 18h1m4 0h11',
 medal:'M19 15a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM8 9 3 2h6l4 6m-1-2 3-4h6l-5 7m-6 6 1.5 1.5L14 14'
};
function icon(name,size=18,cls=''){
  return `<svg aria-hidden="true" class="i ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${['play','bolt','flame'].includes(name)?'currentColor':'none'}" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/>${name==='flame'?'<path fill="#ffe5ae" stroke="none" d="M12 21c-4-1-4-5 0-8 0 2 4 3 2 7z"/>':''}</svg>`;
}
const logo=`<svg width="41" height="41" viewBox="0 0 48 48" fill="none" aria-hidden="true">
<defs><linearGradient id="lg" x1="0" x2="0.5" y2="1"><stop stop-color="#cdbeff"/><stop offset="1" stop-color="#885bfd"/></linearGradient></defs>
<ellipse cx="23" cy="24" rx="22.2" ry="7.5" transform="rotate(-29 23 24)" stroke="#ae96ff" stroke-width="2.1"/>
<path d="M11 15v18a12 5.2 0 0 0 24 0V15" fill="#12131d"/>
<g fill="url(#lg)"><ellipse cx="23" cy="14" rx="12" ry="5.4"/><path d="M11 18.5c5 4.6 19 4.6 24 0v5c0 7.7-24 7.7-24 0zM11 28c5 4.6 19 4.6 24 0v5c0 7.7-24 7.7-24 0z"/></g>
<path d="M5 36q11 2 31-14" stroke="#dacfff" stroke-width="2.1" stroke-linecap="round"/><path fill="#dbcfff" d="m38 3 1.5 4.5L44 9l-4.5 1.5L38 15l-1.5-4.5L32 9l4.5-1.5z"/></svg>`;
