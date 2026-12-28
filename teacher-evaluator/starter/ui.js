/* Public blank visual scaffold. No completed game, fixtures, or answer trace. */
(function(){
 "use strict";
 const api=window.ClearSpring, canvas=document.querySelector("#board"), g=canvas.getContext("2d");
 const state=api.createGame();
 function drawPlaceholder(){
  g.clearRect(0,0,canvas.width,canvas.height);g.fillStyle="#40565c";g.font="22px system-ui";
  g.textAlign="center";g.fillText("STARTER — implement the real Canvas state view",440,37);
  for(let x=0;x<5;x++){const k=40+x*163;g.strokeStyle="#91a8a8";g.strokeRect(k,82,146,112);g.fillStyle="#40565c";g.fillText("x"+x,k+73,145);}
  g.font="18px system-ui";g.fillText("The input grid is visible; the game logic is not implemented.",440,245);
 }
 drawPlaceholder();
 document.querySelector(".buttons").addEventListener("click",e=>{
  const button=e.target.closest("button[data-act]");if(!button)return;
  const action={type:button.dataset.act,slot:document.querySelector("#slot").value,color:document.querySelector("#color").value};
  const result=api.dispatch(state,action);
  document.querySelector("#notice").textContent=result.reason+" — implement the brief";
 });
})();

