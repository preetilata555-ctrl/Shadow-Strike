
async function forceLandscape() {
  try {
    if (screen.orientation && screen.orientation.lock) {
      await screen.orientation.lock("landscape");
    }
  } catch (error) {
    console.log("Landscape lock requires supported fullscreen mode.");
  }
}

document.addEventListener("click", forceLandscape);
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const W = 960, H = 540;
const WORLD = 5200;

canvas.width = W;
canvas.height = H;

let state = "menu";
let camera = 0;
let score = 0;
let coinsCollected = 0;
let time = 0;

const keys = {
    left: false,
    right: false,
    jump: false,
    shoot: false
};

const player = {
    x: 80, y: 390,
    w: 34, h: 48,
    vx: 0, vy: 0,
    speed: 300,
    health: 100,
    jumps: 0,
    facing: 1,
    cooldown: 0,
    invincible: 0,
    grounded: false
};

const platforms = [
    [0,480,850,60],
    [950,430,500,110],
    [1550,480,650,60],
    [2300,420,550,120],
    [2950,480,600,60],
    [3700,430,550,110],
    [4400,480,800,60],
    [250,370,180,18],
    [550,300,160,18],
    [1050,330,170,18],
    [1350,270,140,18],
    [1750,360,180,18],
    [2050,300,150,18],
    [2450,320,170,18],
    [2750,260,150,18],
    [3150,350,180,18],
    [3450,290,150,18],
    [3900,330,170,18],
    [4200,270,140,18],
    [4650,350,180,18]
];

let enemies = [];
let bullets = [];
let coins = [];

function resetGame() {
    player.x = 80;
    player.y = 390;
    player.vx = 0;
    player.vy = 0;
    player.health = 100;
    player.jumps = 0;
    player.cooldown = 0;
    player.invincible = 0;
    player.grounded = false;

    camera = 0;
    score = 0;
    coinsCollected = 0;
    bullets = [];

    enemies = [
        [400,444,350,650],
        [1100,394,1000,1350],
        [1800,444,1650,2100],
        [2500,384,2350,2750],
        [3200,444,3000,3450],
        [3950,394,3750,4150],
        [4700,444,4450,5100]
    ].map(e => ({
        x:e[0], y:e[1],
        left:e[2], right:e[3],
        direction:1,
        speed:90,
        hp:3,
        alive:true
    }));

    coins = [];

    for(let i=0;i<30;i++){
        coins.push({
            x:180+i*165,
            y:[240,280,340,390][Math.floor(Math.random()*4)],
            collected:false,
            phase:Math.random()*6
        });
    }

    state = "playing";
}

function glow(color, x, y, radius) {
    ctx.save();
    ctx.shadowBlur = 18;
    ctx.shadowColor = color;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x,y,radius,0,Math.PI*2);
    ctx.fill();
    ctx.restore();
}

function rect(x,y,w,h,color) {
    ctx.fillStyle = color;
    ctx.fillRect(x,y,w,h);
}

function text(value,x,y,size,color,align="left") {
    ctx.save();
    ctx.font = `bold ${size}px Arial`;
    ctx.textAlign = align;
    ctx.fillStyle = color;
    ctx.shadowBlur = 12;
    ctx.shadowColor = color;
    ctx.fillText(value,x,y);
    ctx.restore();
}

function collision(a,b) {
    return a.x < b.x+b.w &&
           a.x+a.w > b.x &&
           a.y < b.y+b.h &&
           a.y+a.h > b.y;
}

function jump() {
    if(state !== "playing") return;

    if(player.jumps < 2) {
        player.vy = -590;
        player.jumps++;
        player.grounded = false;
    }
}

function shoot() {
    if(state !== "playing" || player.cooldown > 0) return;

    bullets.push({
        x:player.x+player.w/2,
        y:player.y+player.h/2,
        vx:player.facing*650,
        life:1.5
    });

    player.cooldown = 0.28;
}

function update(dt) {
    if(state !== "playing") return;

    time += dt;

    // PLAYER MOVEMENT
    let dir = 0;

    if(keys.left) dir--;
    if(keys.right) dir++;

    player.vx = dir*player.speed;

    if(dir) player.facing = dir;

    player.vy += 1450*dt;
    player.vy = Math.min(player.vy,900);

    let old = {
        x:player.x,
        y:player.y,
        w:player.w,
        h:player.h
    };

    player.x += player.vx*dt;
    player.x = Math.max(0,Math.min(WORLD-player.w,player.x));

    let body = {
        x:player.x,
        y:player.y,
        w:player.w,
        h:player.h
    };

    for(const p of platforms) {
        let platform = {x:p[0],y:p[1],w:p[2],h:p[3]};

        if(collision(body,platform)) {
            if(player.vx > 0) player.x = p[0]-player.w;
            if(player.vx < 0) player.x = p[0]+p[2];
            body.x = player.x;
        }
    }

    player.y += player.vy*dt;
    player.grounded = false;

    body.x = player.x;
    body.y = player.y;

    for(const p of platforms) {
        let platform = {x:p[0],y:p[1],w:p[2],h:p[3]};

        if(collision(body,platform)) {
            if(player.vy > 0 && old.y+old.h <= p[1]+15) {
                player.y = p[1]-player.h;
                player.vy = 0;
                player.grounded = true;
                player.jumps = 0;
            } else if(player.vy < 0 && old.y >= p[1]+p[3]-10) {
                player.y = p[1]+p[3];
                player.vy = 0;
            }

            body.y = player.y;
        }
    }

    if(player.y > H+200) player.health = 0;

    player.cooldown = Math.max(0,player.cooldown-dt);
    player.invincible = Math.max(0,player.invincible-dt);

    if(keys.shoot) shoot();

    // ENEMIES
    for(const e of enemies) {
        if(!e.alive) continue;

        e.x += e.speed*e.direction*dt;

        if(e.x < e.left) {
            e.x = e.left;
            e.direction = 1;
        }

        if(e.x > e.right) {
            e.x = e.right;
            e.direction = -1;
        }

        if(collision(
            player,
            {x:e.x,y:e.y,w:36,h:36}
        )) {
            if(player.invincible <= 0) {
                player.health -= 20;
                player.invincible = 1;
                player.vy = -250;
                player.vx = -player.facing*180;
            }
        }
    }

    // BULLETS
    for(let i=bullets.length-1;i>=0;i--) {
        const b = bullets[i];
        b.x += b.vx*dt;
        b.life -= dt;

        let remove = b.life <= 0;

        for(const e of enemies) {
            if(!e.alive) continue;

            if(collision(
                {x:b.x-6,y:b.y-4,w:12,h:8},
                {x:e.x,y:e.y,w:36,h:36}
            )) {
                e.hp--;

                if(e.hp <= 0) {
                    e.alive = false;
                    score += 100;
                }

                remove = true;
                break;
            }
        }

        if(remove) bullets.splice(i,1);
    }

    // COINS
    for(const c of coins) {
        if(c.collected) continue;

        if(collision(
            player,
            {x:c.x-10,y:c.y-10,w:20,h:20}
        )) {
            c.collected = true;
            coinsCollected++;
            score += 10;
        }
    }

    // CAMERA
    let target = player.x-W*0.38;
    camera += (target-camera)*Math.min(1,dt*5);
    camera = Math.max(0,Math.min(camera,WORLD-W));

    if(player.health <= 0) state = "gameover";
    if(player.x > WORLD-100) state = "win";
}

function background() {
    rect(0,0,W,H,"#070814");

    for(let i=0;i<40;i++) {
        let x = (i*120-camera*.25)%(W+120)-60;
        let height = 80+(i*37%130);

        rect(x,400-height,75,height,"#10152f");

        for(let y=400-height+15;y<390;y+=22) {
            rect(x+12,y,5,7,"#263e69");
            rect(x+38,y,5,7,"#263e69");
        }
    }

    ctx.strokeStyle="#17213c";
    ctx.lineWidth=1;

    for(let x=0;x<W;x+=48) {
        ctx.beginPath();
        ctx.moveTo(x,0);
        ctx.lineTo(x,H);
        ctx.stroke();
    }

    for(let y=0;y<H;y+=48) {
        ctx.beginPath();
        ctx.moveTo(0,y);
        ctx.lineTo(W,y);
        ctx.stroke();
    }
}

function drawWorld() {
    // PLATFORMS
    for(const p of platforms) {
        let x = p[0]-camera;

        if(x < -200 || x > W+100) continue;

        rect(x,p[1],p[2],p[3],"#121a3b");

        ctx.save();
        ctx.shadowBlur=12;
        ctx.shadowColor="#00f0ff";
        ctx.strokeStyle="#00f0ff";
        ctx.lineWidth=3;
        ctx.strokeRect(x,p[1],p[2],p[3]);
        ctx.restore();
    }

    // COINS
    for(const c of coins) {
        if(c.collected) continue;

        let x = c.x-camera;
        let y = c.y+Math.sin(time*4+c.phase)*5;

        glow("#ffdc32",x,y,7);
    }

    // ENEMIES
    for(const e of enemies) {
        if(!e.alive) continue;

        let x=e.x-camera;

        glow("#ff2850",x+18,e.y+18,10);

        rect(x,e.y,36,36,"#45132c");

        ctx.strokeStyle="#ff365f";
        ctx.lineWidth=2;
        ctx.strokeRect(x,e.y,36,36);

        rect(x+8,e.y+10,5,5,"#ffe044");
        rect(x+23,e.y+10,5,5,"#ffe044");
    }

    // BULLETS
    for(const b of bullets) {
        glow("#ff28a0",b.x-camera,b.y,5);
    }

    // PLAYER
    if(player.invincible <= 0 || Math.floor(time*12)%2===0) {
        let x=player.x-camera;
        let y=player.y;

        glow("#00f0ff",x+17,y+23,9);

        rect(x,y,34,48,"#102d52");

        ctx.strokeStyle="#00f0ff";
        ctx.lineWidth=2;
        ctx.strokeRect(x,y,34,48);

        rect(
            x+(player.facing>0?22:7),
            y+12,6,6,"#ffffff"
        );

        let leg=Math.sin(time*12)*3;

        ctx.strokeStyle="#b428ff";
        ctx.lineWidth=4;

        ctx.beginPath();
        ctx.moveTo(x+9,y+40);
        ctx.lineTo(x+8+leg,y+48);
        ctx.moveTo(x+25,y+40);
        ctx.lineTo(x+26-leg,y+48);
        ctx.stroke();
    }
}

function button(x,y,w,h,label,color) {
    ctx.save();

    ctx.fillStyle=color+"30";
    ctx.strokeStyle=color;
    ctx.lineWidth=2;

    ctx.shadowBlur=12;
    ctx.shadowColor=color;

    ctx.beginPath();
    ctx.roundRect(x,y,w,h,14);
    ctx.fill();
    ctx.stroke();

    ctx.shadowBlur=0;
    text(label,x+w/2,y+h/2+9,22,"#ffffff","center");

    ctx.restore();
}

function hud() {
    text("HP",25,38,24,"#ffffff");

    rect(65,22,170,18,"#392033");
    rect(
        67,24,
        Math.max(0,166*player.health/100),
        14,
        player.health>30?"#28ff96":"#ff364f"
    );

    ctx.strokeStyle="#ffffff";
    ctx.strokeRect(65,22,170,18);

    text("SCORE: "+score,25,70,24,"#ffdc32");
    text("COINS: "+coinsCollected,25,98,22,"#ffdc32");

    button(35,420,85,85,"◀","#00f0ff");
    button(135,420,85,85,"▶","#00f0ff");
    button(710,420,85,85,"FIRE","#ff28a0");
    button(820,420,90,85,"JUMP","#28ff96");
    button(890,15,55,45,"II","#b428ff");
}

function menu() {
    background();

    text("SHADOW STRIKE",480,145,65,"#00f0ff","center");
    text("NEON WARRIOR",480,200,28,"#b428ff","center");

    button(330,270,300,65,"START GAME","#28ff96");

    text(
        "DOUBLE JUMP  |  SHOOT  |  SURVIVE",
        480,390,23,"#ffffff","center"
    );
}

function endScreen() {
    rect(0,0,W,H,"#070814");

    let won = state==="win";

    text(
        won?"MISSION COMPLETE!":"GAME OVER",
        480,185,55,
        won?"#28ff96":"#ff365f",
        "center"
    );

    text("FINAL SCORE: "+score,480,265,30,"#ffffff","center");

    button(330,345,300,65,"PLAY AGAIN","#00f0ff");
}

function draw() {
    if(state==="menu") {
        menu();
        return;
    }

    background();
    drawWorld();
    hud();

    if(state==="gameover" || state==="win") {
        endScreen();
    }
}

// MOBILE INPUT
function pointerDown(e) {
    e.preventDefault();

    const r=canvas.getBoundingClientRect();

    const x=(e.clientX-r.left)*W/r.width;
    const y=(e.clientY-r.top)*H/r.height;

    if(state==="menu") {
        if(x>330&&x<630&&y>270&&y<335) resetGame();
        return;
    }

    if(state==="gameover"||state==="win") {
        if(x>330&&x<630&&y>345&&y<410) resetGame();
        return;
    }

    if(x>890&&y<70) {
        state=state==="playing"?"paused":"playing";
        return;
    }

    if(state==="paused") return;

    if(y>410&&x<120) keys.left=true;
    else if(y>410&&x<225) keys.right=true;
    else if(y>410&&x>810) {
        if(!keys.jump) jump();
        keys.jump=true;
    }
    else if(y>410&&x>700) keys.shoot=true;
}

function pointerUp(e) {
    keys.left=false;
    keys.right=false;
    keys.jump=false;
    keys.shoot=false;
}

canvas.addEventListener("pointerdown",pointerDown);
window.addEventListener("pointerup",pointerUp);
window.addEventListener("pointercancel",pointerUp);

// KEYBOARD
window.addEventListener("keydown",e=>{
    if(e.key==="ArrowLeft"||e.key==="a") keys.left=true;
    if(e.key==="ArrowRight"||e.key==="d") keys.right=true;
    if([" ","ArrowUp","w"].includes(e.key)) {
        if(!keys.jump) jump();
        keys.jump=true;
        e.preventDefault();
    }
    if(e.key==="f"||e.key==="x") keys.shoot=true;
    if(e.key==="Escape") {
        if(state==="playing") state="paused";
        else if(state==="paused") state="playing";
    }
});

window.addEventListener("keyup",e=>{
    if(["ArrowLeft","a"].includes(e.key)) keys.left=false;
    if(["ArrowRight","d"].includes(e.key)) keys.right=false;
    if([" ","ArrowUp","w"].includes(e.key)) keys.jump=false;
    if(e.key==="f"||e.key==="x") keys.shoot=false;
});

// GAME LOOP
let previous=0;

function loop(timestamp) {
    let dt=Math.min((timestamp-previous)/1000,0.035);
    previous=timestamp;

    if(state==="playing") update(dt);
    draw();

    requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
