// ECLIPSE: RIFT RUNNER — Leandro Flores.
// Juego 2D con Canvas, flechas, disparos y audio HTML5.
const canvas=document.querySelector("#game"), ctx=canvas.getContext("2d");
const ancho=canvas.width, alto=canvas.height, vuelta=Math.PI*2;
const teclas={ArrowUp:false,ArrowDown:false,ArrowLeft:false,ArrowRight:false,Space:false};
const colores=["#aaffd9","#a5b7ff","#ffc1f3"];
let estado="inicio", tiempo=0, tiempoJuego=0, puntos=0, nucleos=0, vidas=3, sector=1;
let nave, balas=[], enemigos=[], cristales=[], particulas=[], textos=[], ondas=[];
let tiempoEnemigo=0, tiempoCristal=0, disparo=0, temblor=0, flash=0, invencible=0, avisoTiempo=0;
let ultimaPosicion=0, anterior=0;
const HUD={score:document.querySelector("#score"),sector:document.querySelector("#sector"),cores:document.querySelector("#cores"),life:document.querySelector("#life"),progress:document.querySelector("#progress")};
const overlay=document.querySelector("#overlay"), overlayTag=document.querySelector("#overlayTag"), overlayTitle=document.querySelector("#overlayTitle"), overlayText=document.querySelector("#overlayText"), accion=document.querySelector("#action"), mensaje=document.querySelector("#notice");
const music=document.querySelector("#music"), controlSonido=document.querySelector("#soundToggle"), controlVolumen=document.querySelector("#volume");
const efectos={}, ultimoSonido={};
const nombres=["shoot","collect","hit","destroy","level","win","lose"];
for(let nombre of nombres){efectos[nombre]=document.querySelector("#fx-"+nombre);ultimoSonido[nombre]=-10000;}
let sonido=true, autorizado=false;
function volumen(){
    const v=Number(controlVolumen.value);
    music.volume=sonido?v*.55:0;
    for(let nombre of nombres) efectos[nombre].volume=sonido?v*(nombre==="shoot"?.20:.52):0;
    document.querySelector("#volValue").textContent=Math.round(v*100)+"%";
}
volumen();
function reproducirAmbiente(){
    if(sonido&&autorizado&&estado==="jugando"&&music.paused) music.play().catch(()=>{});
}
function detenerAmbiente(){music.pause();}
function efecto(nombre){
    // Cada acontecimiento tiene su propio audio. Limitamos el disparo y descartamos repeticiones.
    if(!sonido||!autorizado||Number(controlVolumen.value)===0) return;
    const ahora=performance.now();
    const limite=nombre==="shoot"?175:nombre==="hit"?500:200;
    if(ahora-ultimoSonido[nombre]<limite) return;
    ultimoSonido[nombre]=ahora;
    if(nombre==="win"||nombre==="lose"||nombre==="level"){
        for(let n of nombres) if(n!==nombre) efectos[n].pause();
    }
    const audio=efectos[nombre];
    audio.currentTime=0;audio.play().catch(()=>{});
}
controlVolumen.oninput=volumen;
controlSonido.onclick=function(){
    sonido=!sonido;autorizado=true;volumen();
    this.setAttribute("aria-pressed",sonido);
    this.setAttribute("aria-label",sonido?"Desactivar sonido":"Activar sonido");
    document.querySelector("#soundText").textContent=sonido?"Sonido ON":"Sonido OFF";
    document.querySelector("#soundSymbol").textContent=sonido?"◉":"×";
    if(sonido) reproducirAmbiente();
    else{detenerAmbiente();for(let n of nombres) efectos[n].pause();}
};
const barras=[], corazones=[];
for(let i=0;i<12;i++){let b=document.createElement("i");HUD.progress.appendChild(b);barras.push(b);}
for(let i=0;i<3;i++){let b=document.createElement("i");HUD.life.appendChild(b);corazones.push(b);}
function hud(){
    HUD.score.textContent=String(puntos).padStart(4,"0");
    HUD.sector.textContent=String(sector).padStart(2,"0");
    HUD.cores.textContent=nucleos;
    for(let i=0;i<barras.length;i++) barras[i].classList.toggle("filled",i<nucleos);
    for(let i=0;i<corazones.length;i++) corazones[i].classList.toggle("empty",i>=vidas);
    HUD.life.setAttribute("aria-label",vidas+" vidas");
}
function nuevaPartida(){
    puntos=0;nucleos=0;vidas=3;sector=1;tiempoJuego=0;
    nave={x:ancho/2,y:alto-112,vx:0,vy:0,r:15,estela:[]};
    balas=[];enemigos=[];cristales=[];particulas=[];textos=[];ondas=[];
    tiempoEnemigo=.9;tiempoCristal=.25;disparo=0;temblor=0;flash=0;invencible=0;
    avisoTiempo=0;mensaje.textContent="";ultimaPosicion=0;
    for(let k in teclas) teclas[k]=false;
    hud();
}
nuevaPartida();
function mostrarOverlay(tag,titulo,texto,boton){
    overlayTag.textContent=tag;overlayTitle.innerHTML=titulo;overlayText.textContent=texto;
    accion.innerHTML=boton+' <span>▶</span>';overlay.hidden=false;
}
function iniciar(){
    autorizado=true;
    nuevaPartida();estado="jugando";overlay.hidden=true;
    document.querySelector("#pause").textContent="Ⅱ Pausar";
    music.currentTime=0;reproducirAmbiente();canvas.focus({preventScroll:true});
    aviso("SECTOR 01 · ENTRADA");
}
function pausa(){
    if(estado==="jugando"){
        estado="pausado";detenerAmbiente();mostrarOverlay("ÓRBITA DETENIDA","PAUSA<span>.</span>","Retoma el vuelo cuando estés listo.","REANUDAR");
        document.querySelector("#pause").textContent="▶ Reanudar";
        for(let k in teclas) teclas[k]=false;
    }else if(estado==="pausado"){
        estado="jugando";overlay.hidden=true;reproducirAmbiente();canvas.focus({preventScroll:true});document.querySelector("#pause").textContent="Ⅱ Pausar";
    }
}
accion.onclick=()=>{if(estado==="pausado") pausa();else iniciar();};
document.querySelector("#pause").onclick=pausa;
document.querySelector("#restart").onclick=iniciar;
function finalizar(victoria){
    estado=victoria?"victoria":"perdido";
    detenerAmbiente();efecto(victoria?"win":"lose");
    mensaje.textContent="";
    if(victoria) mostrarOverlay("MISIÓN CUMPLIDA","BRECHA<br>SELLADA<span>.</span>","Recuperaste los 12 núcleos. Puntuación final: "+puntos+" puntos.","VOLVER A JUGAR");
    else mostrarOverlay("SEÑAL PERDIDA","GAME<br>OVER<span>.</span>","Recuperaste "+nucleos+" de 12 núcleos. Puntuación: "+puntos+" puntos.","REINTENTAR");
}
function aviso(texto){mensaje.textContent=texto;avisoTiempo=2.2;}
// Flechas y espacio: al soltar una tecla se cancela el movimiento o el disparo.
function key(e,valor){
    if(e.code in teclas && (estado==="jugando"||!valor)){
        if(valor && e.target.tagName==="INPUT")return;
        e.preventDefault();teclas[e.code]=valor;
    }
}
document.addEventListener("keydown",e=>{
    if((e.code==="Escape"||e.code==="KeyP")&&!e.repeat&&(estado==="jugando"||estado==="pausado")){e.preventDefault();pausa();}
    else key(e,true);
});
document.addEventListener("keyup",e=>key(e,false));
window.addEventListener("blur",()=>{for(let k in teclas) teclas[k]=false;});
for(let boton of document.querySelectorAll("[data-key]")){
    function activar(e){e.preventDefault();if(estado==="jugando"){boton.setPointerCapture(e.pointerId);teclas[boton.dataset.key]=true;boton.classList.add("held");}}
    function desactivar(){teclas[boton.dataset.key]=false;boton.classList.remove("held");}
    boton.addEventListener("pointerdown",activar);boton.addEventListener("pointerup",desactivar);boton.addEventListener("pointercancel",desactivar);boton.addEventListener("lostpointercapture",desactivar);
}
// Utilidades sencillas para formas, distancias y colores.
function ovalo(x,y,rx,ry,color,giro=0){
    ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,giro,0,vuelta);ctx.fill();
}
function aro(x,y,r,color,grosor=1){
    ctx.lineWidth=grosor;ctx.strokeStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,vuelta);ctx.stroke();
}
function brillo(x,y,r,color){
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,"transparent");
    ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
}
function linea(x1,y1,x2,y2,color,grosor){
    ctx.strokeStyle=color;ctx.lineWidth=grosor;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
}
function dist(a,b){return Math.hypot(a.x-b.x,a.y-b.y);}
function limitar(n,min,max){return Math.max(min,Math.min(max,n));}
function explosion(x,y,color,cantidad=24,rapidez=115){
    for(let i=0;i<cantidad;i++){
        let ang=Math.random()*vuelta,v=rapidez*(.2+Math.random()*.8);
        particulas.push({x,y,vx:Math.cos(ang)*v,vy:Math.sin(ang)*v,vida:.35+Math.random()*.55,total:1,color,r:1+Math.random()*2.4});
    }
    if(particulas.length>400)particulas.splice(0,particulas.length-400);
}
function onda(x,y,color){ondas.push({x,y,color,r:8,vida:1});if(ondas.length>16)ondas.shift();}
function flotante(x,y,texto,color){textos.push({x,y,texto,color,vida:.9});}
function actualizarNave(dt){
    let dx=(teclas.ArrowRight?1:0)-(teclas.ArrowLeft?1:0);
    let dy=(teclas.ArrowDown?1:0)-(teclas.ArrowUp?1:0);
    const normal=(dx!==0&&dy!==0)?Math.SQRT1_2:1;
    let suavidad=Math.min(1,dt*13);
    nave.vx+=(dx*335*normal-nave.vx)*suavidad;
    nave.vy+=(dy*335*normal-nave.vy)*suavidad;
    nave.x=limitar(nave.x+nave.vx*dt,28,ancho-28);
    nave.y=limitar(nave.y+nave.vy*dt,83,alto-29);
    if(teclas.Space&&disparo<=0){
        balas.push({x:nave.x-8,y:nave.y-14,vy:-650},{x:nave.x+8,y:nave.y-14,vy:-650});
        disparo=.20;efecto("shoot");
        explosion(nave.x,nave.y-15,"#aaffdd",5,42);
    }
    disparo=Math.max(0,disparo-dt);
    nave.estela.push({x:nave.x,y:nave.y+15});
    if(nave.estela.length>18)nave.estela.shift();
}
function crearEnemigo(){
    const tipo=Math.random()<.30&&sector>1?"doble":"normal";
    let x=40+Math.random()*(ancho-80);
    enemigos.push({x,y:-40,baseX:x,v:76+sector*17+Math.random()*43,r:tipo==="doble"?24:19,vida:tipo==="doble"?2:1,tipo,fase:Math.random()*vuelta,edad:0});
}
function crearCristal(){
    // Alternamos entre apariciones próximas y aleatorias para mantener la partida accesible.
    let x=ultimaPosicion%2===0?limitar(nave.x+(Math.random()-.5)*320,60,ancho-60):60+Math.random()*(ancho-120);
    ultimaPosicion++;
    cristales.push({x,y:84,v:78+sector*8,r:13,fase:Math.random()*vuelta});
}
function recoger(c){
    nucleos++;puntos+=100;explosion(c.x,c.y,"#aaffd9",36,155);onda(c.x,c.y,"#aaffd9");
    flotante(c.x,c.y,"+100","#baffdd");efecto("collect");
    if(nucleos===12){hud();finalizar(true);return;}
    let siguiente=1+Math.floor(nucleos/4);
    if(siguiente!==sector){
        sector=siguiente;efecto("level");aviso("SECTOR 0"+sector+" · BRECHA INESTABLE");
        flash=.18;explosion(nave.x,nave.y,colores[sector-1],55,200);onda(nave.x,nave.y,colores[sector-1]);
    }
    hud();
}
function golpe(e){
    if(invencible>0)return;
    vidas--;invencible=1.55;flash=.48;temblor=13;
    explosion(nave.x,nave.y,"#ff608b",48,220);onda(nave.x,nave.y,"#ff608b");
    flotante(nave.x,nave.y,"-1 VIDA","#ff9fbc");efecto("hit");hud();
    if(vidas<=0)finalizar(false);
}
function actualizar(dt){
    tiempoJuego+=dt;actualizarNave(dt);
    tiempoEnemigo-=dt;tiempoCristal-=dt;invencible=Math.max(0,invencible-dt);
    if(tiempoEnemigo<=0){crearEnemigo();tiempoEnemigo=Math.max(.48,1.46-sector*.25)+Math.random()*.27;}
    if(tiempoCristal<=0){crearCristal();tiempoCristal=2.05+Math.random()*.45;}
    for(let i=balas.length-1;i>=0;i--){
        let b=balas[i];b.y+=b.vy*dt;
        if(b.y<-24){balas.splice(i,1);continue;}
        for(let j=enemigos.length-1;j>=0;j--){
            let e=enemigos[j];
            if(dist(b,e)<e.r+4){
                e.vida--;balas.splice(i,1);explosion(b.x,b.y,"#ff99d2",7,75);
                if(e.vida<=0){
                    enemigos.splice(j,1);puntos+=50;hud();explosion(e.x,e.y,"#ff729d",28,170);
                    flotante(e.x,e.y,"+50","#ffc0d5");efecto("destroy");temblor=Math.max(temblor,3);
                }
                break;
            }
        }
    }
    for(let i=enemigos.length-1;i>=0;i--){
        let e=enemigos[i];e.edad+=dt;e.y+=e.v*dt;
        e.x=limitar(e.baseX+Math.sin(e.edad*(1.15+sector*.2)+e.fase)*55,25,ancho-25);
        if(e.y>alto+45){enemigos.splice(i,1);continue;}
        if(invencible<=0&&dist(e,nave)<e.r+nave.r-5){
            enemigos.splice(i,1);explosion(e.x,e.y,"#ff608b",20,130);golpe(e);
            if(estado!=="jugando")return;
        }
    }
    for(let i=cristales.length-1;i>=0;i--){
        let c=cristales[i];c.y+=c.v*dt;
        if(c.y>alto+25){cristales.splice(i,1);continue;}
        if(dist(c,nave)<c.r+nave.r+7){
            cristales.splice(i,1);recoger(c);if(estado!=="jugando")return;
        }
    }
    for(let i=particulas.length-1;i>=0;i--){
        let p=particulas[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.vida-=dt;
        p.vx*=.985;p.vy*=.985;if(p.vida<=0)particulas.splice(i,1);
    }
    for(let i=ondas.length-1;i>=0;i--){let o=ondas[i];o.r+=dt*158;o.vida-=dt*1.5;if(o.vida<=0)ondas.splice(i,1);}
    for(let i=textos.length-1;i>=0;i--){let t=textos[i];t.y-=dt*30;t.vida-=dt;if(t.vida<=0)textos.splice(i,1);}
    temblor=Math.max(0,temblor-dt*30);flash=Math.max(0,flash-dt);
    avisoTiempo=Math.max(0,avisoTiempo-dt);if(avisoTiempo===0)mensaje.textContent="";
}
// Fondo estático preparado una vez; el movimiento de estrellas aporta profundidad.
const fondo=document.createElement("canvas");fondo.width=ancho;fondo.height=alto;
const bg=fondo.getContext("2d");
bg.fillStyle="#050711";bg.fillRect(0,0,ancho,alto);
function nube(x,y,r,color){
    let g=bg.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,"transparent");
    bg.fillStyle=g;bg.fillRect(x-r,y-r,r*2,r*2);
}
nube(550,256,470,"#3b286c7a");nube(850,130,350,"#1c4b6765");
nube(160,470,330,"#37265b65");nube(400,100,260,"#311b5450");
for(let i=0;i<2300;i++){
    let a=Math.random()*vuelta,r=70+Math.random()*390;
    let x=550+Math.cos(a)*r*1.25,y=255+Math.sin(a)*r*.38-Math.cos(a)*r*.11;
    bg.fillStyle=i%3===0?"rgba(101,235,252,.035)":"rgba(190,151,255,.038)";
    bg.beginPath();bg.arc(x,y,.5+Math.random()*3.5,0,vuelta);bg.fill();
}
const estrellas=[];
for(let i=0;i<285;i++)estrellas.push({x:Math.random()*ancho,y:Math.random()*alto,r:.4+Math.random()*1.25,v:12+Math.random()*48,fase:Math.random()*vuelta});
function paisaje(dt){
    ctx.drawImage(fondo,0,0);
    const x=ancho/2,y=alto*.41,r=70+Math.sin(tiempo*.8)*3;
    ctx.save();ctx.globalCompositeOperation="screen";
    brillo(x,y,r*4,sector===3?"rgba(241,98,143,.25)":sector===2?"rgba(91,152,255,.25)":"rgba(125,83,253,.22)");
    brillo(x+75,y-25,r*3,"rgba(55,180,223,.087)");
    ctx.translate(x,y);ctx.rotate(-.23);
    for(let i=0;i<9;i++){
        const rx=110+i*29,ry=30+i*8;
        ctx.strokeStyle=i%3===0?"#8a9bcd55":"#8174bd2c";ctx.lineWidth=i===3?1.4:.75;
        ctx.beginPath();ctx.ellipse(0,0,rx,ry,0,0,vuelta);ctx.stroke();
        let a=tiempo*.12+i*1.4;ovalo(Math.cos(a)*rx,Math.sin(a)*ry,1.3,1.3,"#a5d7ff");
    }
    ctx.rotate(.23);ctx.globalCompositeOperation="source-over";
    let g=ctx.createRadialGradient(0,0,r*.84,0,0,r*1.55);
    g.addColorStop(0,"#6353b600");g.addColorStop(.22,sector===3?"#ffe5c6":sector===2?"#d5f2ff":"#d1c8ff");g.addColorStop(.34,sector===3?"#ff82bb99":sector===2?"#78b0ff99":"#9a72ff99");g.addColorStop(.65,"#5738c54a");g.addColorStop(1,"transparent");
    ctx.fillStyle=g;ctx.fillRect(-r*2,-r*2,r*4,r*4);
    ovalo(0,0,r,r,"#050711");aro(0,0,r,"#b9b7ff",1.5);
    ctx.rotate(-.23);for(let i=0;i<5;i++){ctx.strokeStyle="#b3a8ff25";ctx.lineWidth=.9;ctx.beginPath();ctx.ellipse(0,0,124+i*17,32+i*5,0,0,Math.PI);ctx.stroke();}
    ctx.restore();
    ctx.globalCompositeOperation="screen";
    for(let s of estrellas){
        if(estado!=="pausado"){s.y+=dt*s.v*(estado==="jugando"?1.8:.35);if(s.y>alto){s.y=0;s.x=Math.random()*ancho;}}
        const a=.24+.27*Math.sin(tiempo*.8+s.fase)+s.r*.13;
        if(s.v>49&&estado==="jugando")linea(s.x,s.y,s.x,s.y-7,"rgba(157,191,255,"+Math.max(.05,a*.6)+")",s.r*.65);
        else ovalo(s.x,s.y,s.r,s.r,"rgba(181,210,255,"+Math.max(.06,a)+")");
    }
    ctx.globalCompositeOperation="source-over";
    // Sutil línea de navegación alrededor de los bordes.
    ctx.strokeStyle="#a1b7ff13";ctx.lineWidth=1;
    ctx.strokeRect(20,64,ancho-40,alto-90);
    for(let x=35;x<ancho;x+=60)linea(x,alto-26,x+15,alto-26,"#a1b7ff30",1);
}
function dibujarNave(){
    if(invencible>0&&Math.floor(invencible*10)%2===0)return;
    ctx.save();ctx.globalCompositeOperation="screen";
    for(let i=1;i<nave.estela.length;i++){
        let a=i/nave.estela.length, b=nave.estela[i];
        ctx.globalAlpha=a*.30;
        brillo(b.x,b.y,16*a+3,"#99ffcf60");
        linea(nave.estela[i-1].x,nave.estela[i-1].y,b.x,b.y,"#9bffd4",a*3);
    }
    ctx.globalAlpha=1;ctx.translate(nave.x,nave.y);ctx.rotate(nave.vx*.00055);
    brillo(0,0,44,"#aaffd92b");
    const llama=20+Math.sin(tiempo*28)*6+Math.abs(nave.vy)*.04;
    let g=ctx.createLinearGradient(0,10,0,10+llama);g.addColorStop(0,"#d8ffdf");g.addColorStop(.42,"#81f6bd");g.addColorStop(1,"#4cd9ff00");
    ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(-6,9);ctx.lineTo(0,11+llama);ctx.lineTo(6,9);ctx.fill();
    ctx.globalCompositeOperation="source-over";
    // Silueta original: alas finas, centro luminoso y paneles metálicos.
    ctx.shadowColor="#a4ffdb";ctx.shadowBlur=12;
    ctx.fillStyle="#d5fff0";ctx.beginPath();ctx.moveTo(0,-24);ctx.lineTo(18,15);ctx.lineTo(6,9);ctx.lineTo(0,16);ctx.lineTo(-6,9);ctx.lineTo(-18,15);ctx.closePath();ctx.fill();
    ctx.shadowBlur=0;
    ctx.fillStyle="#223a49";ctx.beginPath();ctx.moveTo(0,-15);ctx.lineTo(10,11);ctx.lineTo(0,6);ctx.lineTo(-10,11);ctx.closePath();ctx.fill();
    ovalo(0,-4,3.9,8,"#aaffdb");linea(-13,9,-7,6,"#6ddfa9",2);linea(13,9,7,6,"#6ddfa9",2);
    ctx.restore();
}
function dibujarCristal(c){
    ctx.save();ctx.translate(c.x,c.y);
    const pulso=1+.09*Math.sin(tiempo*7+c.fase);
    ctx.scale(pulso,pulso);ctx.globalCompositeOperation="screen";brillo(0,0,38,"#80ffca48");
    ctx.rotate(tiempo*.95+c.fase);aro(0,0,21,"#aaffd94d",1);
    ctx.globalCompositeOperation="source-over";ctx.shadowColor="#a4ffdb";ctx.shadowBlur=13;
    ctx.fillStyle="#baffde";ctx.beginPath();ctx.moveTo(0,-15);ctx.lineTo(10,0);ctx.lineTo(0,15);ctx.lineTo(-10,0);ctx.closePath();ctx.fill();
    ctx.shadowBlur=0;ctx.fillStyle="#377a6e";ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(5,0);ctx.lineTo(0,8);ctx.lineTo(-5,0);ctx.closePath();ctx.fill();
    ctx.restore();
}
function dibujarEnemigo(e){
    ctx.save();ctx.translate(e.x,e.y);ctx.rotate(Math.sin(e.edad*1.8+e.fase)*.36);
    ctx.globalCompositeOperation="screen";brillo(0,0,e.r*2.5,"#ff477b37");
    aro(0,0,e.r+5,"#ff719a48",1);ctx.globalCompositeOperation="source-over";
    ctx.shadowColor="#ff608b";ctx.shadowBlur=9;
    ctx.strokeStyle=e.tipo==="doble"?"#ffb66a":"#ff83a8";ctx.lineWidth=2.2;ctx.fillStyle="#281024";
    ctx.beginPath();ctx.moveTo(0,-e.r);ctx.lineTo(e.r*.88,-e.r*.4);ctx.lineTo(e.r*.55,e.r*.8);ctx.lineTo(0,e.r);ctx.lineTo(-e.r*.55,e.r*.8);ctx.lineTo(-e.r*.88,-e.r*.4);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.shadowBlur=0;
    for(let j of [-1,1]){
        linea(j*e.r*.8,-e.r*.3,j*e.r*1.12,e.r*.20,"#ff608b",2);
        linea(j*e.r*.46,e.r*.30,j*e.r*.78,e.r*.73,"#ff608b",1.5);
    }
    ovalo(0,0,7,7,e.tipo==="doble"?"#ffbb8b":"#ff628e");ovalo(0,0,3,3,"#fff4f8");
    ctx.restore();
}
function pintar(dt){
    ctx.save();
    if(temblor>0){ctx.translate((Math.random()-.5)*temblor,(Math.random()-.5)*temblor);}
    paisaje(dt);
    ctx.save();ctx.globalCompositeOperation="screen";
    for(let b of balas){
        brillo(b.x,b.y,13,"#9cffe566");linea(b.x,b.y,b.x,b.y+16,"#d5ffed",2.7);
    }
    ctx.restore();
    for(let c of cristales)dibujarCristal(c);
    for(let e of enemigos)dibujarEnemigo(e);
    dibujarNave();
    ctx.save();ctx.globalCompositeOperation="screen";
    for(let o of ondas){ctx.globalAlpha=o.vida*.80;aro(o.x,o.y,o.r,o.color,2);aro(o.x,o.y,o.r*.78,o.color+"75",1);}
    for(let p of particulas){ctx.globalAlpha=Math.min(1,p.vida*1.8);brillo(p.x,p.y,p.r*3.6,p.color+"55");ovalo(p.x,p.y,p.r,p.r,p.color);}
    ctx.globalAlpha=1;ctx.restore();
    ctx.textAlign="center";ctx.font="bold 19px Arial";
    for(let t of textos){ctx.globalAlpha=Math.min(1,t.vida*2);ctx.fillStyle=t.color;ctx.shadowColor=t.color;ctx.shadowBlur=8;ctx.fillText(t.texto,t.x,t.y-18);}
    ctx.shadowBlur=0;ctx.globalAlpha=1;ctx.restore();
    if(flash>0){
        ctx.fillStyle="rgba(255,100,142,"+Math.min(.28,flash*.5)+")";ctx.fillRect(0,0,ancho,alto);
    }
}
function animar(ahora){
    let dt=Math.min((ahora-anterior)/1000,.035);anterior=ahora;
    if(estado!=="pausado")tiempo+=dt;
    if(estado==="jugando")actualizar(dt);
    pintar(dt);requestAnimationFrame(animar);
}
requestAnimationFrame(animar);
