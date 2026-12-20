import { useEffect } from 'react';

// Scoped web transitions keep native styles and application state independent.
export default function WebMotion(){
 useEffect(()=>{
  if(typeof document==='undefined')return;
  const style=document.createElement('style');
  style.textContent=`
   :root { --motion-ease: cubic-bezier(.22,1,.36,1); }
   #root div, #root span { transition:background-color 220ms ease, color 220ms ease, border-color 220ms ease; }
   #root [role="button"], #root [role="tab"] {
    transition: background-color 180ms ease, border-color 180ms ease,
     box-shadow 180ms ease, opacity 140ms ease, transform 180ms var(--motion-ease);
   }
   @media (hover:hover) {
    #root [role="button"]:not([aria-disabled="true"]):hover,
    #root [role="tab"]:not([aria-disabled="true"]):hover { filter:brightness(1.06); }
   }
   #root [role="button"]:not([aria-disabled="true"]):active,
   #root [role="tab"]:not([aria-disabled="true"]):active { transform:scale(.98); }
   #root input, #root textarea {
    transition: border-color 180ms ease, box-shadow 180ms ease, background-color 220ms ease;
   }
   #root input:focus, #root textarea:focus {
    border-color:var(--madadkor-violet);
    box-shadow:0 0 0 3px var(--madadkor-violetLight);
   }
   #root [role="button"]:focus-visible, #root [role="tab"]:focus-visible {
    outline:2px solid var(--madadkor-violet); outline-offset:3px;
   }
   @keyframes madadkor-enter { from {opacity:0;transform:translateY(9px)} to {opacity:1;transform:translateY(0)} }
   @keyframes madadkor-message { from {opacity:0;transform:translateY(5px)} to {opacity:1;transform:translateY(0)} }
   #workspace-page, #auth-panel { animation:madadkor-enter 300ms var(--motion-ease) both; }
   [id^="message-"], [id^="post-"], [id^="job-"], #offer-result, #destination-result, #app-notice {
    animation:madadkor-message 240ms var(--motion-ease) both;
   }
   #root #sidebar-expanded, #root #sidebar-collapsed {
    background-color:var(--madadkor-white);
    overflow:hidden; flex-shrink:0; transition:width 400ms var(--motion-ease), visibility 0s linear;
   }
   #root #sidebar-collapsed { pointer-events:none;visibility:hidden;transition-delay:0s,400ms; }
   #root #drawer-open, #root #drawer-closed {
    transition:transform 400ms var(--motion-ease), opacity 300ms ease, visibility 0s linear;
    transform:translateX(0);opacity:1;visibility:visible;
   }
   #root #drawer-closed {transition-delay:0s,0s,400ms;transform:translateX(-100%);opacity:0;visibility:hidden;pointer-events:none;}
   #root #drawer-shade-open, #root #drawer-shade-closed {transition:opacity 220ms ease,visibility 220ms;}
   #root #drawer-shade-closed {opacity:0;visibility:hidden;pointer-events:none;}
   #root #drawer-shade-open {opacity:1;visibility:visible;}


   #root #sidebar-content {
    flex:1 0 auto; width:100%; min-width:0; height:auto; min-height:100%;
    opacity:1;transform:translateX(0);
    transition:transform 400ms var(--motion-ease),opacity 300ms ease;
   }
   #root #sidebar-collapsed #sidebar-content {opacity:0;transform:translateX(-24px);}
   @starting-style {
    #root #sidebar-expanded {width:0 !important;}
    #root #sidebar-expanded #sidebar-content {opacity:0;transform:translateX(-24px);}
   }
   #root #sidebar-selection {
    transition:transform 340ms var(--motion-ease),opacity 160ms ease,background-color 220ms ease;
   }
   #root [id^="sidebar-dot-"] {
    transition:transform 260ms var(--motion-ease),opacity 180ms ease;
   }
   #root [id^="sidebar-item-"] {
    transition:transform 300ms var(--motion-ease),opacity 220ms ease,background-color 180ms ease;
    transform:translateX(0);opacity:1;
   }
   #sidebar-expanded [id^="sidebar-item-"], #drawer-open [id^="sidebar-item-"] {
    transition-delay:var(--item-delay,0ms),var(--item-delay,0ms),0ms;
   }
   #sidebar-item-jobs {--item-delay:25ms;}
   #sidebar-item-check {--item-delay:50ms;}
   #sidebar-item-ask {--item-delay:75ms;}
   #sidebar-item-community {--item-delay:100ms;}
   #sidebar-item-chats {--item-delay:125ms;}
   #sidebar-item-sos {--item-delay:150ms;}
   #sidebar-item-downloads {--item-delay:175ms;}
   #root #sidebar-collapsed [id^="sidebar-item-"],
   #root #drawer-closed [id^="sidebar-item-"] {
    transform:translateX(-14px);opacity:0;transition-delay:0ms;
   }
   @media (hover:hover) {
    #root #sidebar-expanded [id^="sidebar-item-"]:hover,
    #root #drawer-open [id^="sidebar-item-"]:hover {transform:translateX(3px);transition-delay:0ms;}
   }
   @media (prefers-reduced-motion:reduce) {
    #root *, #root *::before, #root *::after {
     animation:none !important; transition:none !important; scroll-behavior:auto !important;
    }
   }
  `;
  document.head.appendChild(style);
  return ()=>style.remove();
 },[]);
 return null;
}
