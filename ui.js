(()=>{
const make=(tag,cls,text="")=>Object.assign(document.createElement(tag),{className:cls,textContent:text});
const pick=(row,el)=>row.querySelectorAll(".on,button,input").forEach(x=>{x.classList.toggle("on",x===el);x.setAttribute("aria-pressed",x===el)});
const icons={ball:"🔴",star:"⭐",bell:"🔔",cane:"🍬",flake:"❄️",orange:"🍊",bow:"🎀",gift:"🎁",teddy:"🧸",snowman:"⛄",rocket:"🚀","":"🚫"};
function chips(id,label){
 const sel=$(id),row=make("div","chips");sel.hidden=true;
 [...sel.options].forEach(o=>{const b=make("button","",`${icons[o.value]||""} ${o.text}`.trim());b.type="button";
  b.onclick=()=>{sel.value=o.value;sel.dispatchEvent(new Event("change"));pick(row,b)};row.append(b)});
 sel.before(make("span","lab",label),row);pick(row,row.firstChild);
 // go back to the first chip after the form is reset
 new MutationObserver(()=>{if(sel.value===sel.options[0].value)pick(row,row.firstChild)}).observe($("msg"),{childList:true});
}
chips("theme","Choose a theme");chips("top","Choose a topper");
chips("kind","What will you add?");chips("toy","Put a toy inside");
const color=$("color"),row=make("div","dots");
["#ff5d73","#ffd166","#5ee0c1","#8fb8ff","#e59bff","#ffffff"].forEach((c,i)=>{const b=make("button");b.type="button";b.style.background=c;
 b.setAttribute("aria-label",["Red","Gold","Mint","Blue","Purple","White"][i]);
 b.onclick=()=>{color.value=c;pick(row,b)};row.append(b)});
color.before(make("span","lab","Pick a colour (rainbow circle for more)"),row);
color.setAttribute("aria-label","Any colour");color.oninput=()=>pick(row,color);row.append(color);
pick(row,row.firstChild);color.value="#ff5d73";
})();
