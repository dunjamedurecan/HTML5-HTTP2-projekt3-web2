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

const BRICK_COLORS=[
    'rgb(153,51,0)',//prvi red smeđe
    'rgb(255,0,0)',//drugi red crveno
    'rgb(255,153,204)',//treći red ružičasto
    'rgb(0,255,0)',//četvrti red zeleno
    'rgb(255,255,153)'//peti red žuto
];

//CANVAS I STANJE IGRE

const canvas=document.getElementById('gameCanvas');
const ctx=canvas.getContext('2d');
const W=canvas.width;
const H=canvas.height;

