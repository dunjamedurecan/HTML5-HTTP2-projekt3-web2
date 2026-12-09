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

const BALL_START_SPEED=3;
const BALL_MAX_SPEED=9;
const CORNER_SPEED_FACTOR=1.1;
const CORNER_TOL=1.5;

const PADDLE_SPEED=7;
const MAX_BOUNCE_ANGLE=55*Math.PI/180

const BALL_SIZE=10;
const PADDLE_W=35;
const PADDLE_H=10;
const PADDLE_BOTTOM_M=30;

//CANVAS I STANJE IGRE

const canvas=document.getElementById('gameCanvas');
const ctx=canvas.getContext('2d');
const W=canvas.width;
const H=canvas.height;

let gameState='start';
let score=0;
let highscore=0;
let bricks=[];
let bricksleft=0;
let lastTime=0;

const paddle={x:0,y:H-PADDLE_BOTTOM_M,w:PADDLE_W,h:PADDLE_H};

const ball={x:0,y:0,size:BALL_SIZE,vx:0,vy:0};

const keys={left:false,right:false};


function loadHighScore(){
    try{
        const v=parseInt(localStorage.getItem(STORAGE_KEY),10);
        highscore=isNaN(v) ? 0:v;
    }catch(e){
        highscore=0;
    }
}

function saveHighScore(){
    try{
        localStorage.setItem(STORAGE_KEY,String(highscore));
    }catch(e){

    }
}

function createBricks(){
    bricks=[];
    const totalW=BRICK_COLS*BRICK_W+(BRICK_COLS-1)*BRICK_H_GAP;
    const left=(W-totalW)/2;
    for(let r=0;r<BRICK_ROWS;r++){
        for(let c=0;c<BRICK_COLS;c++){
            bricks.push({
                x:left+c*(BRICK_W+BRICK_H_GAP),
                y:BRICK_TOP+r*(BRICK_H+BRICK_V_GAP),
                w:BRICK_W,
                h:BRICK_H,
                color:BRICK_COLORS[r],
                alive:true
            });
        }
    }
    bricksleft=bricks.length;
}

function resetPaddleAndBall(){
    paddle.x=(W-paddle.w)/2;
    ball.x=paddle.x+paddle.w/2 - ball.size/2;
    ball.y=paddle.y-ball.size;
    ball.vx=0;
    ball.vy=0;
}

function resetGame(){
    score=0;
    createBricks();
    resetPaddleAndBall();
}

function launchBall(){
    const component=BALL_START_SPEED/Math.SQRT2;
    ball.vx=(Math.random()<0.5?-1:1)*component;
    ball.vy=-component;
}

function overlapSq(a,b){
    return a.x<b.x+b.w && a.x+a.w>b.x && a.y<b.y+b.h && a.y+a.h>b.y;
}

function update(dt){
    if(keys.left)paddle.x-=PADDLE_SPEED*dt;
    if(keys.right)paddle.x+=PADDLE_SPEED*dt;

    paddle.x=Math.max(0,Math.min(W-paddle.w,paddle.x));

    ball.x +=ball.vx*dt;
    ball.y+=ball.vy*dt;

    if(ball.x<0){
        ball.x=0;
        ball.vx=Math.abs(ball.vx);
    }
    if(ball.x+ball.size>W){
        ball.x=W-ball.size;
        ball.vx=-Math.abs(ball.vx);
    }
    if(ball.y<0){
        ball.y=0;
        ball.vy=Math.abs(ball.vy);
    }

    if(ball.y>H){
        endGame('over');
        return;
    }

    const ballBox={x:ball.x,y:ball.y,w:ball.size,h:ball.size};
    if(ball.vy>0 && overlapSq(ballBox,paddle)){
        let hit=((ball.x+ball.size/2)-(paddle.x+paddle.w/2))/(paddle.w/2);
        hit=Math.max(-1,Math.min(1,hit));
        const speed=Math.hypot(ball.vx,ball.vy);
        const angle=hit*MAX_BOUNCE_ANGLE;
        ball.vx=speed*Math.sin(angle);
        ball.vy=-speed*Math.cos(angle);
        ball.y=paddle.y-ball.size;
    }
    for(const b of bricks){
        if(!b.alive || !overlapSq(ballBox,b))continue;
        const overlapX=Math.min(ball.x+ball.size,b.x+b.w)-Math.max(ball.x,b.x);
        const overlapY=Math.min(ball.y+ball.size,b.y+b.h)-Math.max(ball.y,b.y);

        if(Math.abs(overlapX-overlapY)<=CORNER_TOL){
            ball.vx=-ball.vx;
            ball.vy=-ball.vy;
            const speed=Math.hypot(ball.vx,ball.vy);
            const factor=Math.min(CORNER_SPEED_FACTOR,BALL_MAX_SPEED/speed);
            ball.vx*=factor;
            ball.vy*=factor;
        }else if(overlapX<overlapY){
            ball.vx=-ball.vx;
        }else{
            ball.vy=-ball.vy;
        }
        b.alive=false;
        bricksleft--;
        score++;

        if(score>highscore){
            highscore=score;
            saveHighScore();
        }
        if(bricksleft===0)endGame('won');
        break;
    }
}

function endGame(newState){
    gameState=newState;
    if(score>highscore)highscore=score;
    saveHighScore();
}

function drawWith3DEffect(x,y,w,h,color){
    const b=2;
    ctx.fillStyle=color;
    ctx.fillRect(x,y,w,h);

    ctx.fillStyle='rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.moveTo(x,y);
    ctx.lineTo(x+w,y);
    ctx.lineTo(x+w-b,y+b);
    ctx.lineTo(x+b,y+b);
    ctx.lineTo(x+b,y+h-b);
    ctx.lineTo(x,y+h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle='rgba(0,0,0,0.45)'
    ctx.beginPath();
    ctx.moveTo(x+w,y+h);
    ctx.lineTo(x,y+h);
    ctx.lineTo(x+b,y+h-b);
    ctx.lineTo(x+w-b,y+h-b);
    ctx.lineTo(x+w-b,y+b);
    ctx.lineTo(x+w,y);
    ctx.closePath();
    ctx.fill();

}

function drawText(text,x,y,font,color,align,baseline){
    ctx.font=font;
    ctx.fillStyle=color;
    ctx.textAlign=align;
    ctx.textBaseline=baseline;
    ctx.fillText(text,x,y);
}
function draw(){
    
    ctx.rect(0,0,W,H);
    ctx.fillStyle='black';
    ctx.fill();


    for(const b of bricks){
        if(b.alive){
            drawWith3DEffect(b.x,b.y,b.w,b.h,b.color);
        }
    }
    drawWith3DEffect(paddle.x,paddle.y,paddle.w,paddle.h,'lightgrey');
    drawWith3DEffect(ball.x,ball.y,ball.size,ball.size,'lightgrey');

    drawText('Score: '+score,20,20,'bold 16px Helvetica, Verdana, sans-serif','white','left','top');
    drawText('Best: '+highscore, W-20,20,'bold 16px Helvetica, Verdana, sans-serif','white','right','top');

    if(gameState==='start'){
        drawText('BREAKOUT',W/2,H/2,'bold 36px Helvetica, Verdana, sans-serif','white','center','middle');
        drawText('Press SPACE to begin',W/2,H/2 + 18 + 10,'italic bold 18px Helvetica, Verdana, sans-serif','white','center','top');
    }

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
