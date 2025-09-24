let pig;
let angle = 0;
let cannonLength = 150;
let bullets = [];
let pigImg;
let squares = []; 
let stripes = [];

// Phase/timing
let phase = 0; 
let timer1 = 20; 
let timer2 = 30; 
let startTime = 0;
let gameStarted = false;
let bonusResult = null;

// counter carried from Stage 1
let counterValue = 0;
let bgmMuted = false;


// Phase 2 specific
let phase2Interval = null; // for scheduling random activations
let phase2ActiveSquares = []; // currently active squares in phase2
let leftPressed = false;
let rightPressed = false;

// Dialogue system
let dialogueInterval = null;
let currentDialogue = "";
const phase1Dialogues = [
  "Sharing is caring!",
  "Give and Receive",
  "Aim carefully...",
  "The more you put in, the more you get back!"
];
const phase2Dialogues = [
  "Beware of the energy-suckers!",
  "Bad ending is coming!",
  "Toxic alerts!"
];


// UI elements
const startScreen = () => document.getElementById('startScreen');
const hud = () => document.getElementById('hud');
const counterEl = () => document.getElementById('counter');
const timerEl = () => document.getElementById('timer');
const transitionOverlay = () => document.getElementById('transitionOverlay');
const transitionText = () => document.getElementById('transitionText');
const endScreen = () => document.getElementById('endScreen');
const finalScoreEl = () => document.getElementById('finalScore');
const toStage3Btn = () => document.getElementById('toStage3');

let pigSize; // for pig image size in stage 2
let heartCoinImg, boltCoinImg;
let bgm, bgm2;
let wolfImg;
let palsGif; // Add palsGif
let loseSound;
let countSound;
let yaySound;
let ctaSound;
let oinkSound;
let growlSound;
let oinkPalSound; // Add oinkPalSound

function preload() {
  pigImg = loadImage('images/pig.gif');
  heartCoinImg = loadImage('images/heartcoin.gif');
  boltCoinImg = loadImage('images/boltcoin.gif');
  bgm = loadSound('images/bgm.mp3');
  bgm2 = loadSound('images/bgm2.wav');
  wolfImg = loadImage('images/wolf.gif');
  palsGif = loadImage('images/pals.gif'); // Load palsGif
  loseSound = loadSound('images/lose.wav');
  countSound = loadSound('images/count.wav');
  yaySound = loadSound('images/yay.mp3');
  ctaSound = loadSound('images/cta.wav');
  oinkSound = loadSound('images/oink.wav');
  growlSound = loadSound('images/growl.mp3');
  oinkPalSound = loadSound('images/oinkpal.wav');
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  
  imageMode(CENTER);

  // Start background music
  if (bgm) {
    bgm.loop();
    bgm.setVolume(0.3);
  }

  pig = createVector(width / 2, height / 2);

  // Get safe positions for wolf images
  let safePos = getSafeSquarePositions();

  // Phase 1 squares (colors different from phase2)
  squares = [
    makeSquare(safePos.topLeft.x, safePos.topLeft.y, color(200, 80, 120)),            // top-left (phase1 color set)
    makeSquare(safePos.topRight.x, safePos.topRight.y, color(80, 200, 140)),   // top-right
    makeSquare(safePos.bottomLeft.x, safePos.bottomLeft.y, color(220, 180, 60)),  // bottom-left
    makeSquare(safePos.bottomRight.x, safePos.bottomRight.y, color(60, 160, 220)) // bottom-right
  ];

  // load previous score from stage1 (if any)
  let prev = localStorage.getItem('stage1Score');
  if (prev === null || isNaN(parseInt(prev)) || parseInt(prev) <= 0) {
    counterValue = 10; // default to 10 so you don't lose immediately
  } else {
    counterValue = parseInt(prev);
  }
  counterEl().textContent = "Coins Left: " + counterValue;

  // load pig size from stage 1, or default to 100
  let prevPigSize = localStorage.getItem('stage1PigSize');
  pigSize = prevPigSize ? parseFloat(prevPigSize) : 100;
    // Ensure pig size is not too small (minimum 50)
  // Start button hook
  document.getElementById('startButton').addEventListener('click', () => {
    if (ctaSound && ctaSound.isLoaded()) {
      ctaSound.setVolume(0.6);
      ctaSound.play();
    }
    startScreen().style.display = 'none';
    hud().style.display = 'flex';
    startPhase1();
  });

  // Next Stage button from end screen
  toStage3Btn().addEventListener('click', () => {
    if (ctaSound && ctaSound.isLoaded()) {
      ctaSound.setVolume(0.6);
      ctaSound.play();
    }
    window.location.href = 'stage3.html';
  });

  // Add CTA sound to all buttons with class="cta"
  document.querySelectorAll('.cta').forEach(button => {
    button.addEventListener('click', () => {
      if (ctaSound && ctaSound.isLoaded()) {
        ctaSound.setVolume(0.6);
        ctaSound.play();
      }
    });
  });

  // Key handler for transition overlay advancement
  window.addEventListener('keydown', (e) => {
    if ((phase === 1.5 || phase === 1.4) && e.code === 'Space') {
      // advance transition messages or bonus panel
      advanceTransition();
      e.preventDefault();
    }
  });

  // Click/touch handler for transition overlay advancement (touchscreen support)
  window.addEventListener('click', (e) => {
    if (phase === 1.5 || phase === 1.4) {
      // advance transition messages or bonus panel
      advanceTransition();
      e.preventDefault();
    }
  });

  // Touch handler for transition overlay advancement (additional touchscreen support)
  window.addEventListener('touchend', (e) => {
    if (phase === 1.5 || phase === 1.4) {
      // advance transition messages or bonus panel
      advanceTransition();
      e.preventDefault();
    }
  });
  document.getElementById('leftArrow').addEventListener('mousedown', () => leftPressed = true);
  document.getElementById('leftArrow').addEventListener('mouseup', () => leftPressed = false);
  document.getElementById('leftArrow').addEventListener('touchstart', (e) => { e.preventDefault(); leftPressed = true; });
  document.getElementById('leftArrow').addEventListener('touchend', (e) => { e.preventDefault(); leftPressed = false; });

  document.getElementById('rightArrow').addEventListener('mousedown', () => rightPressed = true);
  document.getElementById('rightArrow').addEventListener('mouseup', () => rightPressed = false);
  document.getElementById('rightArrow').addEventListener('touchstart', (e) => { e.preventDefault(); rightPressed = true; });
  document.getElementById('rightArrow').addEventListener('touchend', (e) => { e.preventDefault(); rightPressed = false; });

}

// small factory for a square object
function makeSquare(x, y, c) {
  return {
    pos: createVector(x, y),
    vel: createVector(0, 0),
    w: 100,
    h: 100,
    c: c,
    active: true,
    coinsReceived: 0,
    hasStripes: false, // Track if stripes have been created for this square
    jiggleScale: 1,    // For pals jiggle effect
    jiggleTimer: 0     // For pals jiggle effect
  };
}

// Function to get wolf image size based on screen width
function getWolfSize() {
  return window.innerWidth <= 768 ? 250 : 350;
}

// Function to calculate square positions so wolf images touch viewport edges (no margin)
function getSafeSquarePositions() {
  let wolfSize = getWolfSize();
  let halfWolf = wolfSize / 2;
  
  return {
    topLeft: { x: halfWolf - 50, y: halfWolf - 50 },
    topRight: { x: width - halfWolf - 50, y: halfWolf - 50 },
    bottomLeft: { x: halfWolf - 50, y: height - halfWolf - 50 },
    bottomRight: { x: width - halfWolf - 50, y: height - halfWolf - 50 }
  };
}

/* -------------------------
   PHASE 1
   -------------------------*/
function startPhase1() {
  phase = 1;
  startTime = millis();
  gameStarted = true;
  
  // Clear any existing stripes - no stripes in phase 1
  stripes = [];
  
  // Start dialogue system for phase 1
  startDialogue(phase1Dialogues);
  
  loop();
}

function runPhase1() {
  // No stripe update/draw in phase 1

  // draw squares
  for (let i = 0; i < squares.length; i++) {
    let sq = squares[i];
    push();
    translate(sq.pos.x + sq.w/2, sq.pos.y + sq.h/2);
    // Jiggle effect for pals
    if (sq.jiggleTimer > 0) {
      sq.jiggleScale = 1.01;
      sq.jiggleTimer--;
    } else {
      sq.jiggleScale = 1;
    }
    let wolfSize = getWolfSize() * sq.jiggleScale;
    applyWolfTransform(i);
    if (palsGif && phase === 1) {
      imageMode(CENTER);
      image(palsGif, 0, 0, wolfSize, wolfSize);
    } else if (wolfImg) {
      imageMode(CENTER);
      image(wolfImg, 0, 0, wolfSize, wolfSize);
    } else {
      fill(sq.c);
      stroke(0);
      strokeWeight(3);
      rectMode(CENTER);
      rect(0, 0, sq.w, sq.h, 10);
    }
    pop();
  }

  // magnetic logic: pig rotates toward the square that produces the smallest angle difference
  let targetAngle = angle;
  let minDiff = PI;
  for (let sq of squares) {
    if (!sq.active) continue;
    let a = atan2(sq.pos.y - pig.y, sq.pos.x - pig.x);
    let d = atan2(sin(a - angle), cos(a - angle));
    if (abs(d) < abs(minDiff)) {
      minDiff = d; targetAngle = a;
    }
  }
  let diff = targetAngle - angle;
  diff = atan2(sin(diff), cos(diff));
  angle += diff * 0.02;

  // player rotation control
  if (keyIsDown(LEFT_ARROW) || leftPressed) angle -= 0.05; // phase1
  if (keyIsDown(RIGHT_ARROW) || rightPressed) angle += 0.05;


  // draw pig
  push();
  translate(pig.x, pig.y);
  rotate(angle);
  if (pigImg) {
    // Maintain aspect ratio
    let aspect = pigImg.width / pigImg.height;
    let w, h;
    if (aspect >= 1) {
      w = pigSize;
      h = pigSize / aspect;
    } else {
      h = pigSize;
      w = pigSize * aspect;
    }
    image(pigImg, 0, 0, w, h);
  } else { fill(230, 60, 40); stroke(150, 20, 20); strokeWeight(3); ellipse(0, 0, 120); }
  // Dynamically update cannonLength based on pigSize (min 40, max 80)
  cannonLength = map(pigSize, 40, 200, 40, 150, true);
  let tip = createVector(cannonLength, 0).rotate(angle).add(pig);
  // shoot bullets when aligned
  if (abs(minDiff) < 0.2 && frameCount % 11 === 0 && counterValue > 0) {
    let dir = p5.Vector.fromAngle(angle).mult(7.5);
    bullets.push(new Bullet(tip.x, tip.y, dir));
    if (countSound.isLoaded()) {
      countSound.rate(0.8);
      countSound.play();
    }
    // decrement counter immediately when bullet is shot
    counterValue = max(0, counterValue - 1);
    counterEl().textContent = "Coins Left: " + counterValue;
    // shrink pig by 1% every time a yellow ball is shot
    pigSize *= 0.99;
    // save pig size for next stage
    localStorage.setItem('stage1PigSize', pigSize);
  }
  pop();

  // update bullets & absorption into phase1 squares: just remove bullets, no counter change
  for (let i = bullets.length - 1; i >= 0; i--) {
    bullets[i].update(); bullets[i].show();
    for (let j = 0; j < squares.length; j++) {
      let sq = squares[j];
      if (
        bullets[i].pos.x > sq.pos.x &&
        bullets[i].pos.x < sq.pos.x + sq.w &&
        bullets[i].pos.y > sq.pos.y &&
        bullets[i].pos.y < sq.pos.y + sq.h
      ) {
        // Only count coins in phase 1
        if (phase === 1) {
          sq.coinsReceived = (sq.coinsReceived || 0) + 1;
          // Play oink pal sound when a pal receives a coin
          if (oinkPalSound && oinkPalSound.isLoaded()) {
            oinkPalSound.rate(random(0.95, 1.05));
            oinkPalSound.setVolume(0.7);
            oinkPalSound.play();
          }
          // Trigger jiggle effect
          sq.jiggleTimer = 4; // 4 frames of jiggle
        }
        bullets.splice(i, 1);
        break;
      }
    }
  }

  // Phase1 timer + display
  let elapsed = (millis() - startTime) / 1000;
  let remaining = max(0, timer1 - int(elapsed));
  timerEl().textContent = "Time Left: " + remaining;
  counterEl().textContent = "Coins Left: " + counterValue;
  if (counterValue <= 0) {
    showLoseScreen();
    return;
  }
  if (remaining <= 0) {
    // End phase1 -> animate squares moving out and start transition overlay
    triggerPhase1End();
  }
}

/* -------------------------
   TRANSITION (phase 1 -> phase2)
   - animate squares moving out
   - show low-opacity overlay with sequential texts advanced on Space
   -------------------------*/
let transitionStage = 0;
const transitionMessages = [
  "Easy game!",
  "But life is always hard, isn't it?",
  "Now get ready for the real challenge!",
  "STAY AWAY FROM ALL THE WOLVES' PULLS!"
];

function triggerPhase1End() {
  // Stop dialogue when phase 1 ends
  stopDialogue();
  
  // Check if all squares received at least 5 coins
  let allSquaresMet = squares.every(sq => (sq.coinsReceived !== undefined && sq.coinsReceived >= 5));

  let bonusValue = 0;
  if (allSquaresMet) {
    bonusResult = true;
    // Random bonus between 10 and 50
    bonusValue = Math.floor(Math.random() * 41) + 10;
  } else {
    bonusResult = false;
  }

  // Show bonus result panel first
  phase = 1.4;
  transitionOverlay().style.display = 'flex';
  // Set the text content of the transitionText element in the HTML
  if (bonusResult) {
    transitionText().textContent = `Congrats! All piggy pals got 5 coins. +${bonusValue} bonus!`;
    // Play yay sound for winning bonus
    if (yaySound && yaySound.isLoaded()) {
      yaySound.setVolume(0.8);
      yaySound.play();
    }
  } else {
    transitionText().textContent = "Lucky next time! Not all piggy pals received 5 coins.";
  }

  // Store bonusValue for use in advanceTransition
  triggerPhase1End.bonusValue = bonusValue;

  // Update counter display if changed (but only add bonus when leaving bonus panel)
  counterEl().textContent = "Coins Left: " + counterValue;

  // Wait for Space to proceed into transition messages
  transitionStage = -1; // special pre-transition stage
}


function finishPhase1End() {
  // Move squares out: set velocity away from center
  for (let sq of squares) {
    let dir = p5.Vector.sub(sq.pos.copy().add(createVector(sq.w / 2, sq.h / 2)), createVector(width / 2, height / 2));
    dir.normalize().mult(6);
    sq.vel = dir;
    sq.active = false;
  }
  phase = 1.5;
  transitionStage = 0;
  transitionText().textContent = transitionMessages[transitionStage];
  // Play CTA sound when first transition message appears
  if (ctaSound && ctaSound.isLoaded()) {
    ctaSound.setVolume(0.6);
    ctaSound.play();
  }
  transitionOverlay().style.display = 'flex';
  // continue loop so draw() will animate squares moving offscreen
}

function runTransition() {
  // animate squares moving out of the screen
  for (let sq of squares) {
    sq.pos.add(sq.vel);
  }
  // draw pig and bullets lightly so overlay feels like low-opacity screen (we will show overlay element on top)
 background(255, 122, 77);
  for (let i = 0; i < squares.length; i++) {
    let sq = squares[i];
    push();
    translate(sq.pos.x + sq.w/2, sq.pos.y + sq.h/2);
    let wolfSize = getWolfSize();
    applyWolfTransform(i);
    if (palsGif && (phase === 1.4 || phase === 1.5)) {
      imageMode(CENTER);
      tint(255, 150); // Make it slightly transparent for transition effect
      image(palsGif, 0, 0, wolfSize, wolfSize);
      noTint();
    } else if (wolfImg) {
      imageMode(CENTER);
      tint(255, 150);
      image(wolfImg, 0, 0, wolfSize, wolfSize);
      noTint();
    } else {
      // Fallback to colored rectangle if wolf image fails to load
      fill(sq.c);
      noStroke();
      rectMode(CENTER);
      rect(0, 0, sq.w, sq.h, 10);
    }
    pop();
  }
  // draw pig static
  push();
  translate(pig.x, pig.y);
  rotate(angle);
  if (pigImg) {
    // Maintain aspect ratio
    let aspect = pigImg.width / pigImg.height;
    let w, h;
    if (aspect >= 1) {
      w = pigSize;
      h = pigSize / aspect;
    } else {
      h = pigSize;
      w = pigSize * aspect;
    }
    image(pigImg, 0, 0, w, h);
  } else { fill(230); ellipse(0, 0, 120); }
  pop();

  // show bullets too
  for (let i = 0; i < bullets.length; i++) bullets[i].show();

  // The transitionText is now in the HTML and styled via CSS.
}

function advanceTransition() {
  if (phase === 1.4) {
    // Only add bonus coins now, just before leaving bonus panel
    if (bonusResult) {
      counterValue += triggerPhase1End.bonusValue || 0;
      counterEl().textContent = "Coins Left: " + counterValue;
    }
    finishPhase1End();
    return;
  }

  transitionStage++;
  if (transitionStage < transitionMessages.length) {
    transitionText().textContent = transitionMessages[transitionStage];
    // Play CTA sound when transition message appears
    if (ctaSound && ctaSound.isLoaded()) {
      ctaSound.setVolume(0.6);
      ctaSound.play();
    }
  } else {
    // close overlay and start phase2
    transitionOverlay().style.display = 'none';
    startPhase2();
  }
}

function showLoseScreen() {
  // Stop phase 2 BGM if we're ending from phase 2
  if (phase === 2 && bgm2 && bgm2.isPlaying()) {
    bgm2.stop();
  }
  // Stop growl sound if playing
  if (growlSound && growlSound.isPlaying()) {
    growlSound.stop();
  }
  // Play lose sound when player loses
  if (loseSound) {
    loseSound.setVolume(0.3);
    loseSound.play();
  }
  
  // Stop dialogue when game ends
  stopDialogue();
  
  hud().style.display = 'none';
  transitionOverlay().style.display = 'none';
  endScreen().style.display = 'none';
  document.getElementById('loseScreen').style.display = 'flex';
  gameStarted = false;
  noLoop();
  // Clear stage1Score and stage1PigSize so stage 1 always starts fresh
  localStorage.removeItem('stage1Score');
  localStorage.removeItem('stage1PigSize');
}

























/* -------------------------
   PHASE 2
   -------------------------*/
function startPhase2() {
  // Clear stripes from phase 1
  stripes = [];
  
  // Stop original BGM and start phase 2 BGM
  if (bgm && bgm.isPlaying()) {
    bgm.stop();
  }
  if (bgm2 && !bgmMuted) {
    bgm2.loop();
    bgm2.setVolume(1.2);
  }
  
  // Get safe positions for wolf images
  let safePos = getSafeSquarePositions();
  
  // define squares with corner + target
  squares = [
    { corner: 'A', pos: createVector(-150, -150), target: createVector(safePos.topLeft.x, safePos.topLeft.y), c: color(180, 110, 240), active: false, w: 100, h: 100 },
    { corner: 'B', pos: createVector(width + 150, -150), target: createVector(safePos.topRight.x, safePos.topRight.y), c: color(255, 120, 60), active: false, w: 100, h: 100 },
    { corner: 'C', pos: createVector(-150, height + 150), target: createVector(safePos.bottomLeft.x, safePos.bottomLeft.y), c: color(120, 240, 190), active: false, w: 100, h: 100 },
    { corner: 'D', pos: createVector(width + 150, height + 150), target: createVector(safePos.bottomRight.x, safePos.bottomRight.y), c: color(70, 150, 255), active: false, w: 100, h: 100 }
  ];

  phase = 2;
  startTime = millis();

  // Start dialogue system for phase 2
  startDialogue(phase2Dialogues);

  // every 2s run cycle
  phase2Interval = setInterval(() => {
    activateRandomSquares();
  }, 1500); // 2000 * 0.75 = 1500

  // trigger immediately first time
  activateRandomSquares();
}

function activateRandomSquares() {
  // First, start shrinking stripes for currently active squares
  for (let sq of squares) {
    if (sq.active && sq.hasStripes) {
      let centerX = sq.pos.x + sq.w / 2;
      let centerY = sq.pos.y + sq.h / 2;
      
      // Find stripes at this position and mark them for shrinking
      for (let stripe of stripes) {
        if (abs(stripe.x - centerX) < 5 && abs(stripe.y - centerY) < 5) {
          stripe.startShrinking();
        }
      }
    }
  }

  // Wait for stripes to finish shrinking before swiping squares out
  setTimeout(() => {
    // deactivate all (swipe out)
    for (let sq of squares) {
      if (sq.active) {
        sq.active = false;
        sq.hasStripes = false; // Reset stripes flag when deactivating
        
        // set velocity outward based on corner
        if (sq.corner === 'A') sq.vel = createVector(-8, -8);
        if (sq.corner === 'B') sq.vel = createVector(8, -8);
        if (sq.corner === 'C') sq.vel = createVector(-8, 8);
        if (sq.corner === 'D') sq.vel = createVector(8, 8);
      }
    }

    // choose 2–4 new squares
    let n = floor(random(2, 5));
    let shuffled = shuffle([0, 1, 2, 3]);
    let chosen = shuffled.slice(0, n);

    for (let i of chosen) {
      let sq = squares[i];
      sq.active = true;
      sq.hasStripes = false; // Reset stripes flag for new activation
      // reset offscreen before coming in
      if (sq.corner === 'A') sq.pos.set(-150, -150);
      if (sq.corner === 'B') sq.pos.set(width + 150, -150);
      if (sq.corner === 'C') sq.pos.set(-150, height + 150);
      if (sq.corner === 'D') sq.pos.set(width + 150, height + 150);

      // velocity towards target
      let dir = p5.Vector.sub(sq.target.copy(), sq.pos.copy());
      dir.normalize().mult(50);
      sq.vel = dir;

      // Play growl sound with random pitch when a wolf swipes in, only if game is running and phase is 2
      if (growlSound && growlSound.isLoaded() && gameStarted && phase === 2) {
        growlSound.rate(random(0.85, 1.15));
        growlSound.setVolume(0.7);
        growlSound.play();
      }
    }
  }, 375); // Wait 500ms for stripes to shrink
}


function runPhase2() {
  background(242, 27, 45); // red for phase 2

  // Update and draw stripes first (behind squares)
  for (let i = stripes.length - 1; i >= 0; i--) {
    stripes[i].update();
    if (stripes[i].isDead()) {
      stripes.splice(i, 1);
    } else {
      stripes[i].show();
    }
  }

  for (let i = 0; i < squares.length; i++) {
    let sq = squares[i];
    sq.pos.add(sq.vel || createVector(0, 0));

    // clamp if active and close to target
    if (sq.active && sq.pos.dist(sq.target) < 20) {
      sq.pos = sq.target.copy();
      sq.vel.set(0, 0);
      
      // Create stripes when square reaches its target position (only once per square per activation)
      if (!sq.hasStripes) {
        let centerX = sq.pos.x + sq.w / 2;
        let centerY = sq.pos.y + sq.h / 2;
        let color1 = color(red(sq.c) + 50, green(sq.c) + 50, blue(sq.c) + 50, 150);
        let color2 = color(red(sq.c) - 50, green(sq.c) - 50, blue(sq.c) - 50, 150);
        stripes.push(new RadialWavyStripes(centerX, centerY, color1, color2));
        sq.hasStripes = true;
      }
    }

    // if inactive and moved fully offscreen, stop
    if (!sq.active) {
      if (sq.pos.x < -200 || sq.pos.x > width + 200 || sq.pos.y < -200 || sq.pos.y > height + 200) {
        sq.vel.set(0, 0);
      }
    }

    push();
    translate(sq.pos.x + sq.w/2, sq.pos.y + sq.h/2);
    if (wolfImg) {
      imageMode(CENTER);
      let wolfSize = getWolfSize();
      applyWolfTransform(i);
      image(wolfImg, 0, 0, wolfSize, wolfSize);
    } else {
      // Fallback to colored rectangle if wolf image fails to load
      fill(sq.c);
      stroke(0);
      strokeWeight(3);
      rectMode(CENTER);
      rect(0, 0, sq.w, sq.h, 10);
    }
    pop();
  }

  // magnetic logic: only consider squares that are currently active and at their target (swiped in)
  let targetAngle = angle;
  let minDiff = PI;
  for (let sq of squares) {
    if (sq.active && sq.pos.equals(sq.target)) { // only if swiped in and active
      let a = atan2(sq.pos.y - pig.y, sq.pos.x - pig.x);
      let d = atan2(sin(a - angle), cos(a - angle));
      if (abs(d) < abs(minDiff)) {
        minDiff = d; targetAngle = a;
      }
    }
  }
  let diff = targetAngle - angle;
  diff = atan2(sin(diff), cos(diff));
  angle += diff * 0.2;

  // player control
  if (keyIsDown(LEFT_ARROW) || leftPressed) angle -= 0.2;  // phase2
  if (keyIsDown(RIGHT_ARROW) || rightPressed) angle += 0.2;

  // draw pig
  push();
  translate(pig.x, pig.y);
  rotate(angle);
  if (pigImg) {
    // Maintain aspect ratio
    let aspect = pigImg.width / pigImg.height;
    let w, h;
    if (aspect >= 1) {
      w = pigSize;
      h = pigSize / aspect;
    } else {
      h = pigSize;
      w = pigSize * aspect;
    }
    image(pigImg, 0, 0, w, h);
  } else { fill(230, 60, 40); ellipse(0, 0, 120); }
  // Dynamically update cannonLength based on pigSize (min 40, max 80)
  cannonLength = map(pigSize, 40, 200, 30, 150, true);
  let tip = createVector(cannonLength, 0).rotate(angle).add(pig);
  // decrease counter as soon as a yellow ball is shot out (not when absorbed)
  if (abs(minDiff) < 0.2 && frameCount % 9 === 0) { // 12 * 0.75 = 9
    let speedMultiplier = 7.5; // bullet speed
    let dir = p5.Vector.fromAngle(angle).mult(speedMultiplier);
    bullets.push(new Bullet(tip.x, tip.y, dir));
    if (countSound.isLoaded()) {
      countSound.rate(0.8);
      countSound.play();
    }
    counterValue = max(0, counterValue - 1);
    counterEl().textContent = "Coins left: " + counterValue;
    // shrink pig by 1% every time a yellow ball is shot
    pigSize *= 0.99;
    // save pig size for next stage (if needed)
    localStorage.setItem('stage1PigSize', pigSize);
  }
  pop();

  // update bullets & absorption: just remove bullets when they hit squares, no counter change
  for (let i = bullets.length - 1; i >= 0; i--) {
    bullets[i].update(); bullets[i].show();
    for (let j = 0; j < squares.length; j++) {
      let sq = squares[j];
      if (
        sq.active && sq.pos.equals(sq.target) &&
        bullets[i].pos.x > sq.pos.x &&
        bullets[i].pos.x < sq.pos.x + sq.w &&
        bullets[i].pos.y > sq.pos.y &&
        bullets[i].pos.y < sq.pos.y + sq.h
      ) {
        bullets.splice(i, 1);
        break;
      }
    }
  }

  // Timer and end condition for phase2
  let elapsed = (millis() - startTime) / 1000;
  let remaining = max(0, timer2 - int(elapsed));
  timerEl().textContent = "Time Left: " + remaining;
  counterEl().textContent = "Coins Left: " + counterValue;
  if (counterValue <= 0) {
    showLoseScreen();
    return;
  }
  if (remaining <= 0) {
    endStage2();
  }
}

function endStage2() {
  // stop periodic activation
  if (phase2Interval) { clearInterval(phase2Interval); phase2Interval = null; }
  // Stop phase 2 BGM
  if (bgm2 && bgm2.isPlaying()) {
    bgm2.stop();
  }
  // Stop growl sound if playing
  if (growlSound && growlSound.isPlaying()) {
    growlSound.stop();
  }
  
  // Stop dialogue when stage 2 ends
  stopDialogue();
  
  noLoop();
  gameStarted = false;
  phase = 3;
  hud().style.display = 'none';
  
  // Save the current counter value BEFORE any transitions
  console.log('Saving coinCount:', counterValue);
  localStorage.setItem('coinCount', counterValue);
  localStorage.setItem('stage2Score', counterValue);
  
  // If player still has coins, they win: fade out to black and go to stage3.html after 3s
  if (counterValue > 0) {
    // Create or show a fullscreen black overlay for fade
    let fadeDiv = document.getElementById('fadeOutOverlay');
    if (!fadeDiv) {
      fadeDiv = document.createElement('div');
      fadeDiv.id = 'fadeOutOverlay';
      fadeDiv.style.position = 'fixed';
      fadeDiv.style.top = '0';
      fadeDiv.style.left = '0';
      fadeDiv.style.width = '100vw';
      fadeDiv.style.height = '100vh';
      fadeDiv.style.background = 'black';
      fadeDiv.style.opacity = '0';
      fadeDiv.style.zIndex = '2000';
      fadeDiv.style.transition = 'opacity 2.5s ease';
      document.body.appendChild(fadeDiv);
    }
    fadeDiv.style.display = 'block';
    // Trigger fade
    setTimeout(() => { fadeDiv.style.opacity = '1'; }, 8); // 10 * 0.75 = 7.5
    setTimeout(() => {
      window.location.href = 'stage3.html';
    }, 2250); // 3000 * 0.75 = 2250
  } else {
    // If counterValue is 0, player loses (handled by showLoseScreen elsewhere)
    // But for safety, hide overlays
    transitionOverlay().style.display = 'none';
    endScreen().style.display = 'none';
  }
}

/* -------------------------
   Bullet class
--------------------------*/
class Bullet {
  constructor(x, y, vel) {
    this.pos = createVector(x, y);
    this.vel = vel.copy();
    this.r = 15;
    this.type = random(["heart", "bolt"]);
  }
  update() {
    this.pos.add(this.vel);
  }
  show() {
    imageMode(CENTER);
    if (this.type === "heart" && heartCoinImg) {
      image(heartCoinImg, this.pos.x, this.pos.y, this.r * 4, this.r * 4);
    } else if (this.type === "bolt" && boltCoinImg) {
      image(boltCoinImg, this.pos.x, this.pos.y, this.r * 4, this.r * 4);
    } else {
      fill(255, 200, 50);
      stroke(200, 150, 0);
      strokeWeight(3);
      ellipse(this.pos.x, this.pos.y, this.r * 4);
    }
  }
}

// Add the RadialWavyStripes class
class RadialWavyStripes {
  constructor(x, y, color1, color2) {
    this.x = x;
    this.y = y;
    this.currentRadius = 0;
    this.speed = 31.25;
    this.numRays = 12;
    this.waveFreq = 0.03;
    this.waveAmp = 8;
    this.time = 0;
    this.maxRadius = dist(0, 0, width, height);
    this.shrinking = false;
    this.shrinkSpeed = 62.5; // Faster shrinking speed
    // Use only the specified color
    this.color1 = color(255, 122, 77);
    this.color2 = color(255, 122, 77);
  }

  startShrinking() {
    this.shrinking = true;
  }

  update() {
    this.time += 0.08;
    
    if (this.shrinking) {
      // Shrink back to origin
      this.currentRadius -= this.shrinkSpeed;
      if (this.currentRadius <= 0) {
        this.currentRadius = 0;
      }
    } else {
      // Expand normally
      if (this.currentRadius < this.maxRadius) {
        this.currentRadius += this.speed;
      }
    }
  }

  isDead() {
    // Die when shrunk completely back to origin
    return this.shrinking && this.currentRadius <= 0;
  }

  show() {
    if (this.currentRadius <= 0) return; // Don't draw if no radius
    
    push();
    translate(this.x, this.y);
    strokeWeight(30);
    
    // Use the specified color for all rays
    stroke(210, 27, 45);
    
    for (let i = 0; i < this.numRays; i++) {
      let angle = (TWO_PI / this.numRays) * i;
      
      beginShape();
      noFill();
      
      for (let r = 5; r < this.currentRadius; r += 4) {
        let waveOffset = sin(r * this.waveFreq + this.time + i * 0.4) * this.waveAmp;
        let currentAngle = angle + waveOffset * 0.01;
        
        let x = cos(currentAngle) * r;
        let y = sin(currentAngle) * r;
        
        vertex(x, y);
      }
      endShape();
    }
    pop();
  }
}

/* -------------------------
   DIALOGUE SYSTEM
--------------------------*/
function startDialogue(dialogues) {
  // Clear any existing dialogue interval
  if (dialogueInterval) {
    clearInterval(dialogueInterval);
  }
  
  // Show dialogue container
  document.getElementById('dialogue').style.display = 'block';
  
  // Set initial dialogue
  currentDialogue = random(dialogues);
  document.getElementById('dialogue-text').textContent = currentDialogue;
  // Play oink sound for initial dialogue
  if (oinkSound && oinkSound.isLoaded()) {
    oinkSound.setVolume(0.7);
    oinkSound.play();
  }
  
  // Set up interval to change dialogue every 2 seconds
  dialogueInterval = setInterval(() => {
    currentDialogue = random(dialogues);
    document.getElementById('dialogue-text').textContent = currentDialogue;
    // Play oink sound when dialogue changes
    if (oinkSound && oinkSound.isLoaded()) {
      oinkSound.setVolume(0.7);
      oinkSound.play();
    }
  }, 1500);
}

function stopDialogue() {
  if (dialogueInterval) {
    clearInterval(dialogueInterval);
    dialogueInterval = null;
  }
  currentDialogue = "";
  // Hide dialogue container
  document.getElementById('dialogue').style.display = 'none';
}

function drawDialogue() {
  // This function is no longer needed since we're using HTML
  // Keep it empty to avoid breaking existing calls
}

/* -------------------------
   p5 draw loop: dispatch by phase
--------------------------*/
function draw() {
  // Always draw the game state, even when overlays are up, just like Stage 1 and loseScreen
  if (phase === 0) {
    // Draw phase 1 background and static pig/squares for preview
    background(255, 122, 77);
    for (let i = 0; i < squares.length; i++) {
      let sq = squares[i];
      push();
      translate(sq.pos.x + sq.w/2, sq.pos.y + sq.h/2);
      let wolfSize = getWolfSize();
      applyWolfTransform(i);
      if (palsGif) {
        imageMode(CENTER);
        image(palsGif, 0, 0, wolfSize, wolfSize);
      } else if (wolfImg) {
        imageMode(CENTER);
        image(wolfImg, 0, 0, wolfSize, wolfSize);
      } else {
        // Fallback to colored rectangle if wolf image fails to load
        fill(sq.c);
        stroke(0);
        strokeWeight(3);
        rectMode(CENTER);
        rect(0, 0, sq.w, sq.h, 10);
      }
      pop();
    }
    push();
    translate(pig.x, pig.y);
    rotate(angle);
    if (pigImg) {
      let aspect = pigImg.width / pigImg.height;
      let w, h;
      if (aspect >= 1) {
        w = pigSize;
        h = pigSize / aspect;
      } else {
        h = pigSize;
        w = pigSize * aspect;
      }
      image(pigImg, 0, 0, w, h);
    } else {
      fill(230, 60, 40);
      stroke(150, 20, 20);
      strokeWeight(3);
      ellipse(0, 0, 120);
    }
    pop();
    // Optionally, draw faded HUD or other elements if desired
    return;
  }
  // Show bonus message overlay if in bonus phase
  if (phase === 1.4) {
    transitionOverlay().style.display = 'flex';
    return;
  }
  if (gameStarted) {
    if (phase === 1) {
      background(255, 122, 77);
      runPhase1();
    } else if (phase === 1.5) {
      runTransition();
    } else if (phase === 2) {
      runPhase2();
    }
  } else {
    // Always draw the last game state for overlays, if needed
  }
}
/* -------------------------
   KEY CONTROLS
--------------------------*/
function keyPressed() {
  if (keyCode === LEFT_ARROW || keyCode === RIGHT_ARROW) {
    if (ctaSound && ctaSound.isLoaded()) {
      ctaSound.setVolume(0.6);
      ctaSound.play();
    }
  }
  // Press M to mute/unmute BGM
  if (key === 'M' || key === 'm') {
    if (bgmMuted) {
      // Unmute
      if (phase === 2 && bgm2) {
        bgm2.setVolume(1.2);
      } else if (bgm) {
        bgm.setVolume(0.3);
      }
      bgmMuted = false;
      console.log('BGM unmuted');
    } else {
      // Mute
      if (phase === 2 && bgm2) {
        bgm2.setVolume(1.2);
      } else if (bgm) {
        bgm.setVolume(0);
      }
      bgmMuted = true;
      console.log('BGM muted');
    }
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  // reposition things sensibly (only applied to targets; for simplicity we won't reposition active animations)
  if (phase !== 2) {
    // update phase1 square targets using safe positions
    if (squares && squares.length >= 4) {
      let safePos = getSafeSquarePositions();
      squares[0].pos.set(safePos.topLeft.x, safePos.topLeft.y);
      squares[1].pos.set(safePos.topRight.x, safePos.topRight.y);
      squares[2].pos.set(safePos.bottomLeft.x, safePos.bottomLeft.y);
      squares[3].pos.set(safePos.bottomRight.x, safePos.bottomRight.y);
    }
  } else {
    // update phase2 square targets using safe positions
    if (squares && squares.length >= 4) {
      let safePos = getSafeSquarePositions();
      squares[0].target.set(safePos.topLeft.x, safePos.topLeft.y);
      squares[1].target.set(safePos.topRight.x, safePos.topRight.y);
      squares[2].target.set(safePos.bottomLeft.x, safePos.bottomLeft.y);
      squares[3].target.set(safePos.bottomRight.x, safePos.bottomRight.y);
    }
  }
}

// Helper: get transformation for wolf image by index
function applyWolfTransform(i) {
  if (i === 0) { 
    scale(-1, 1); // flip horizontally
    rotate(-PI/2); // rotate 90deg (PI/2)
  } else if (i === 1) {
    rotate(-PI/2); // rotate 180deg
  } else if (i === 2) {
    scale(-1, 1); // flip horizontally
  }
  // D: no transform
}
