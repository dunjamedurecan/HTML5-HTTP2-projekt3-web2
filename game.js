//KONSTANTE
//Broj redaka i stupaca cigli (zadan u zadatku 5x10=50 cigli)

const BRICK_ROWS=5;
const BRICK_COLS=10;

//Dimenzije cigli, razmak između cigli i udaljenost prvog reda od vrha (px)
const BRICK_W=30;
const BRICK_H=12;
const BRICK_H_GAP=30;
const BRICK_V_GAP=15;
const BRICK_TOP=60;

const STORAGE_KEY='highscore';

const BRICK_COLORS=[
    'rgb(153,51,0)',//prvi red smeđe
    'rgb(255,0,0)',//drugi red crveno
    'rgb(255,153,204)',//treći red ružičasto
    'rgb(0,255,0)',//četvrti red zeleno
    'rgb(255,255,153)'//peti red žuto
];

const BALL_START_SPEED=3; //početna brzina lopte
const BALL_MAX_SPEED=9; //maksimalna brzina
const CORNER_SPEED_FACTOR=1.1; //fajtor za ubrzavanje kad pogodi rub cigle
const CORNER_TOL=1.5; //tolerancija za detekciju pogotka

const PADDLE_SPEED=7;// brzina palica
const MAX_BOUNCE_ANGLE=55*Math.PI/180;//maksimalni kut pod kojim se odbije

const BALL_SIZE=10; //veličina lopte
const PADDLE_W=35; //širina palice
const PADDLE_H=10; //visina palice
const PADDLE_BOTTOM_M=30; //udaljenost palice od dna (nije zadano u zadatku)

//CANVAS I STANJE IGRE

const canvas=document.getElementById('gameCanvas'); //dohvat područja za canvasApi
const ctx=canvas.getContext('2d'); //kontekst iscrtavanja - svaki canvas element ima svoj vlastiti
const W=canvas.width; //širina
const H=canvas.height; //visina

let gameState='start'; //početno stanje igre - start (još su play i )
let score=0; //rezultat
let highscore=0; //highscore
let bricks=[]; //cigle
let bricksleft=0; //koliko je ostalo
let lastTime=0; //potrebno za računanje dt-a - koraci animacije

const paddle={x:0,y:H-PADDLE_BOTTOM_M,w:PADDLE_W,h:PADDLE_H}; //palica

const ball={x:0,y:0,size:BALL_SIZE,vx:0,vy:0}; //lopta

const keys={left:false,right:false}; //tipke

//učitavanje najboljeg rezultata iz localStoreage APi
function loadHighScore(){
    try{
        const v=parseInt(localStorage.getItem(STORAGE_KEY),10);
        highscore=isNaN(v) ? 0:v; //ako nije broj -->0 
    }catch(e){
        highscore=0; //--> ne pronađe 0
    }
}

//spremanje highscore u localStoreage API
function saveHighScore(){
    try{
        localStorage.setItem(STORAGE_KEY,String(highscore));
    }catch(e){
        // Ignoriraj greške
    }
}
//crtanje cigli
function createBricks(){
    bricks=[];
    const totalW=BRICK_COLS*BRICK_W+(BRICK_COLS-1)*BRICK_H_GAP; //ukupna širina: širina cigle*broj cigli u 1 redu (10) + rzamaci između (znači 10-1 =9 razmaka jer ima c_c br razmaka= nstupaca-1)
    const left=(W-totalW)/2; //margina - centriranje cigli 
    for(let r=0;r<BRICK_ROWS;r++){
        for(let c=0;c<BRICK_COLS;c++){
            bricks.push({
                x:left+c*(BRICK_W+BRICK_H_GAP), //x koordinata: lijeva margina + br stupca*(širina+razmak)
                y:BRICK_TOP+r*(BRICK_H+BRICK_V_GAP), //y koordinata: početak cigli + br reda* (visina + razmak)
                w:BRICK_W, //širina
                h:BRICK_H, //visina
                color:BRICK_COLORS[r], //boja ovisi o redu
                alive:true //nepogođena
            });
        }
    }
    bricksleft=bricks.length; //preostalo cigli onolko kolko ih ima - 50
}

function resetPaddleAndBall(){ //vrati palicu i loptu na početak
    paddle.x=(W-paddle.w)/2; //x koordinata - centriraj: ukupna širina canvasa- širina palice /2
    ball.x=paddle.x+paddle.w/2 - ball.size/2; //x koordinata loptice: sredina palice
    ball.y=paddle.y-ball.size; //y koordinata od palice se nikad ne mijenja(samo lijevo desno), a y od lopte je na palici
    ball.vx=0; //poč brzina=0 - loptica miruje
    ball.vy=0;
}

function resetGame(){ //početak igre
    score=0; //rezultat na nulu
    createBricks(); //crtanje cigli
    resetPaddleAndBall(); //postavljanje loptice i palice
}

function launchBall(){ //lansiranje loptice
    const component=BALL_START_SPEED/Math.SQRT2; //komponenta brzine pod 45 stupnjeva
    ball.vx=(Math.random()<0.5?-1:1)*component; //random (lijevo ili desno)
    ball.vy=-component; //kretanje prema gore
}

function overlapSq(a,b){
    return a.x<b.x+b.w && a.x+a.w>b.x && a.y<b.y+b.h && a.y+a.h>b.y; //provjera jel se preklapaju 2 pravokutnika - treba za detekciju sudara
}

function update(dt){ //ažuriranje animacije u svakom dt promjeni vremena
    if(keys.left)paddle.x-=PADDLE_SPEED*dt; //ako radi lijeva tipka pomiči u - smjeru (lijevo) palicu
    if(keys.right)paddle.x+=PADDLE_SPEED*dt; //ista logika samo desno

    paddle.x=Math.max(0,Math.min(W-paddle.w,paddle.x)); //drži palicu unutar granica, osigurava da ne izađe iz područja igrice

    ball.x +=ball.vx*dt; //pomiči lopticu u x smjeru po vx
    ball.y+=ball.vy*dt; // u y smjeru

    if(ball.x<0){
        ball.x=0;
        ball.vx=Math.abs(ball.vx); //ako dođe do kraja lijevo --> stavi da je tamo (ne može izaći van) i promijeni smjer
    }
    if(ball.x+ball.size>W){
        ball.x=W-ball.size;
        ball.vx=-Math.abs(ball.vx); //ako dođe do desnog ruba
    }
    if(ball.y<0){
        ball.y=0;
        ball.vy=Math.abs(ball.vy); //ako dođe do vrha
    }

    if(ball.y>H){
        endGame('over'); //ako izađe iz canvasa kraj igre
        return;
    }

    const ballBox={x:ball.x,y:ball.y,w:ball.size,h:ball.size};
    if(ball.vy>0 && overlapSq(ballBox,paddle)){ //ako se loptica kreće - udarac s palicom
        let hit=((ball.x+ball.size/2)-(paddle.x+paddle.w/2))/(paddle.w/2); //mjesto udarca - određuje kut odbijanja
        hit=Math.max(-1,Math.min(1,hit)); //-1 je lijevi rub palice, a 1 desni rub
        const speed=Math.hypot(ball.vx,ball.vy); //uk brzina 
        const angle=hit*MAX_BOUNCE_ANGLE; //izračun kuta, mj udarca*max kut odbijanja
        ball.vx=speed*Math.sin(angle); // brzina*sin(kuta)
        ball.vy=-speed*Math.cos(angle); //brzina *cos(kuta) --> uk brzina jednaka
        ball.y=paddle.y-ball.size; //u trenutku idarca loptica je na palici
    }
    for(const b of bricks){ //provjerjava cigle
        if(!b.alive || !overlapSq(ballBox,b))continue; //ako je živa i ako lopta ne prealzi preko nje preskoči
        const overlapX=Math.min(ball.x+ball.size,b.x+b.w)-Math.max(ball.x,b.x); //pozicija lopte u odnosu na ciglu
        const overlapY=Math.min(ball.y+ball.size,b.y+b.h)-Math.max(ball.y,b.y);

        if(Math.abs(overlapX-overlapY)<=CORNER_TOL){ //ako lupi u kut --> povećava brzinu (zadano u tekstu zadatka)
            ball.vx=-ball.vx; //promjena smjera - lupi okrene se
            ball.vy=-ball.vy;
            const speed=Math.hypot(ball.vx,ball.vy); // uk brzina
            const factor=Math.min(CORNER_SPEED_FACTOR,BALL_MAX_SPEED/speed); //faktor ubrzavanja loptice
            ball.vx*=factor; //poveća brzinu
            ball.vy*=factor;
        }else if(overlapX<overlapY){
            ball.vx=-ball.vx;//lupila sastrane --> mijenja lijevo u desno ili obrnuto
        }else{
            ball.vy=-ball.vy; //lupila gore ili dolje --> mijenja y smjer
        }
        b.alive=false;
        bricksleft--;
        score++;

        if(score>highscore){
            highscore=score; //ako šređe hs --> odmah mu ga ispisuje
            saveHighScore();
        }
        if(bricksleft===0)endGame('won'); //skrši sve -_> pobjeda
        break;
    }
}

function endGame(newState){ //kraj igrice
    gameState=newState;
    if(score>highscore)highscore=score;
    saveHighScore(); //spremanje hs
}

function drawWith3DEffect(x,y,w,h,color){ //cigle, palica i lopta - sjenčanje ruba 3d efekt
    //ideja prividno lupanje svijetla --> gornji rub ima "svjetli odsjaj"; ddonji rub taman  - u sjeni
    //da se stavilo baš sjena (shadowBlur) -> crna pozadina, logično je da je sjena crna pa se ne bi vidjelo kao da je 3d
    const b=2;
    ctx.fillStyle=color; //oboji zadanom bojom
    ctx.fillRect(x,y,w,h); //crta obojen pravokutnik/kvadrat

    ctx.fillStyle='lightgrey'; //gornji svijetli rub (gore i lijevo)
    ctx.beginPath();
    ctx.moveTo(x,y); //počinje na vrhu cigle
    ctx.lineTo(x+w,y); //nacrtaj liniju po cijeloj širini 
    ctx.lineTo(x+w-b,y+b); //ukoso linija prema unutra - dobije se dojam da je uzdignut
    ctx.lineTo(x+b,y+b); //unutarnji gornji lijevi kut - isto ukoso
    ctx.lineTo(x+b,y+h-b); //premadolje uz lijevi rub
    ctx.lineTo(x,y+h); //donji lijevi vanjski rub
    ctx.closePath(); //zatvori
    ctx.fill(); //ispuna

    ctx.fillStyle='rgba(0,0,0,0.45)' //dolje i desno tamno - pada sjena
    ctx.beginPath();
    ctx.moveTo(x+w,y+h); //desni dolje kut
    ctx.lineTo(x,y+h); //linija do lijevo dolje vanjski 
    ctx.lineTo(x+b,y+h-b); //ukoso prema unutra lijevo dolje
    ctx.lineTo(x+w-b,y+h-b); //unutarnja linija
    ctx.lineTo(x+w-b,y+b); //unutarnja linija uz donji rub
    ctx.lineTo(x+w,y);//vanjska linija
    ctx.closePath();
    ctx.fill();

}

function drawText(text,x,y,font,color,align,baseline){
    ctx.font=font;
    ctx.fillStyle=color;
    ctx.textAlign=align;
    ctx.textBaseline=baseline;
    ctx.fillText(text,x,y); //crta text
}
function draw(){
    
    ctx.rect(0,0,W,H); //pozadina
    ctx.fillStyle='black';
    ctx.fill();


    for(const b of bricks){ //cigle
        if(b.alive){
            drawWith3DEffect(b.x,b.y,b.w,b.h,b.color);
        }
    }
    //paloca i lopta
    drawWith3DEffect(paddle.x,paddle.y,paddle.w,paddle.h,'lightgrey');
    drawWith3DEffect(ball.x,ball.y,ball.size,ball.size,'lightgrey');

    //pozicije od score i hs zadane u tekstu zadatka
    drawText('Score: '+score,20,20,'bold 16px Helvetica, Verdana, sans-serif','white','left','top');
    drawText('Best: '+highscore, W-100,20,'bold 16px Helvetica, Verdana, sans-serif','white','right','top');

    if(gameState==='start'){
        drawText('BREAKOUT',W/2,H/2,'bold 36px Helvetica, Verdana, sans-serif','white','center','middle');
        drawText('Press SPACE to begin',W/2,H/2 + 18 + 10,'italic bold 18px Helvetica, Verdana, sans-serif','white','center','top');
    } //+18 +10 --> vertikalna udaljenost 10 al je 18px font --> na kraju 10 px razmak

    if(gameState==='over'){
        drawText('GAME OVER',W/2,H/2,'bold 40px Helvetica, Verdana, sans-serif','yellow','center','middle');
    }
    if(gameState==='won'){
        drawText('YOU WIN!',W/2,H/2,'bold 40px Helvetica, Verdana, sans-serif','yellow','center','middle');
    }

}

function loop(timestamp){
    const dt=Math.min((timestamp-lastTime)/(1000/60),2)||1;
    lastTime=timestamp;
    if(gameState==='playing')update(dt);
    draw();
    requestAnimationFrame(loop);
}

document.addEventListener('keydown',function(e){
    if(e.code==='ArrowLeft'){
        keys.left=true;
        e.preventDefault();
    }
    if(e.code==='ArrowRight'){
        keys.right=true;
        e.preventDefault();
    }
    if(e.code==='Space'){
        e.preventDefault();
        if(gameState==='start'){
            gameState='playing';
            launchBall();
        }else if(gameState==='over'|| gameState==='won'){
            resetGame();
            gameState='playing';
            launchBall();
        }
    }
});

document.addEventListener('keyup',function(e){
    if(e.code==='ArrowLeft')keys.left=false;
    if(e.code==='ArrowRight')keys.right=false;
})

loadHighScore();
resetGame();
requestAnimationFrame(loop);
