let balls = [];
let collected = 0;
let totalBalls = 100;
let timer = 20; // seconds
let startTime;
let gameStarted = false;
let boxSize = 200; // starting size of pig image (was 100, now x2)
let pigImg;
let heartCoinImg, boltCoinImg;
let coinSound, ctaSound, bgm, levelupSound, oinkSound;
let ballsAdded = 0; // how many balls have been added so far
let addBallsInterval = null;
let rings = [];
let ringActive = false;   // whether rings should animate
let ringStartFrame = 0;   // when ring animation started
let maxRadius;
let shakeFrames = 0;

let dialogueLines = [
  "Keep going! You are getting strongerrr!",
  "That's my bro!",
  "Bits by bits...coins by coins!",
  "Oink oink",
  "GO! GO! GO!",
];
let dialogueIndex = 0;
let lastDialogueSize = 100;
let dialogueShown = false;
let bgmMuted = false;

function preload() {
  pigImg = loadImage('images/pig.gif');
  heartCoinImg = loadImage('images/heartcoin.gif');
  boltCoinImg = loadImage('images/boltcoin.gif');
  
  // Load sound files
  coinSound = loadSound('images/coin.wav');
  ctaSound = loadSound('images/cta.wav');
  bgm = loadSound('images/bgm.mp3');
  levelupSound = loadSound('images/levelup.mp3');
  oinkSound = loadSound('images/oink.wav');
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  noStroke();
  maxRadius = dist(0, 0, width, height);
  
  // Start background music
  if (bgm) {
    bgm.loop();
    bgm.setVolume(0.3); // Set volume to 30%
  }
  
  // Initially add 10 balls
  addBalls(10);
  // Hook up start button
  document.getElementById("startButton").addEventListener("click", () => {
    // Play CTA sound
    if (ctaSound) {
      ctaSound.play();
    }
    document.getElementById("startScreen").style.display = "none";
    document.getElementById("hud").style.display = "flex";
    startGame();
  });
  
  // Add CTA sound to all CTA buttons
  setupCTASounds();
}

function setupCTASounds() {
  // Add click sound to all elements with class "cta"
  document.querySelectorAll('.cta').forEach(button => {
    button.addEventListener('click', () => {
      if (ctaSound) {
        ctaSound.setVolume(0.5);
        ctaSound.play();
        
      }
    });
  });
}

function addBalls(n) {
  let toAdd = Math.min(n, totalBalls - ballsAdded);
  for (let i = 0; i < toAdd; i++) {
    // Randomly assign type: 'heart' or 'bolt'
    let type = random(["heart", "bolt"]);
    balls.push({
      x: random(width),
      y: random(height),
      r: 8,
      vx: random(-5, 5),
      vy: random(-5, 5),
      collected: false,
      type: type
    });
    ballsAdded++;
  }
}

function showDialogue() {
  document.getElementById('dialogue').style.display = 'block';
  document.getElementById('skip').style.display = 'block';
  document.getElementById('dialogue-text').textContent = dialogueLines[dialogueIndex];
  // Play oink sound when dialogue is shown
  if (oinkSound && oinkSound.isLoaded()) {
    oinkSound.setVolume(0.7);
    oinkSound.play();
  }
}

function nextDialogue() {
  dialogueIndex = (dialogueIndex + 1) % dialogueLines.length;
  document.getElementById('dialogue-text').textContent = dialogueLines[dialogueIndex];
  // Play oink sound when dialogue changes
  if (oinkSound && oinkSound.isLoaded()) {
    oinkSound.setVolume(0.7);
    oinkSound.play();
  }
}

function startGame() {
  // Set pig size based on screen width
  if (window.innerWidth <= 767) {
    boxSize = 100;
  } else {
    boxSize = 200; // reset size to x2 bigger
  }
  collected = 0;
  window.collected = collected;
  window.boxSize = boxSize;
  document.getElementById("counter").textContent = "Collected: " + collected;
  startTime = millis();
  gameStarted = true;
  // Save the initial pig size to localStorage for stage 2
  localStorage.setItem("stage1PigSize", boxSize);
  // Show dialogue and skip
  showDialogue();
  lastDialogueSize = 100;
  dialogueIndex = 0;
  // Start interval to add 10 balls every 1.5 seconds (was 2s)
  if (addBallsInterval) clearInterval(addBallsInterval);
  addBallsInterval = setInterval(() => {
    if (ballsAdded < totalBalls) {
      addBalls(10);
    } else {
      clearInterval(addBallsInterval);
    }
  }, 1500); // 2000 * 0.75 = 1500
}

function draw() {
  background(107, 152, 242);
  // pig image in center (grows as balls are collected)
  if (ringActive) {
    drawRings();
  }
  if (pigImg) {
    imageMode(CENTER);
    // Maintain aspect ratio
    let aspect = pigImg.width / pigImg.height;
    let w, h;
    if (aspect >= 1) {
      w = boxSize;
      h = boxSize / aspect;
    } else {
      h = boxSize;
      w = boxSize * aspect;
    }
    push();

    translate(width / 2, height / 2);
    // mobile
    if (window.innerWidth <= 768) {
      translate(0, 0);
    }

    // desktop offset
    if (window.innerWidth > 767) {
      translate(0, 0);
    }


    let angleShake = 0;
    if (shakeFrames > 0) {
      angleShake = sin(shakeFrames * 0.7) * 0.1; // frequency * amplitude
      shakeFrames--;
    }
    rotate(angleShake);

    // draw pig centered
    imageMode(CENTER);
    image(pigImg, 0, 0, w, h);

    pop();

  } else {
    fill(0, 200, 0);
    rectMode(CENTER);
    rect(width / 2, height / 2, boxSize, boxSize);
  }
  // Only update balls and HUD if gameStarted
  if (gameStarted) {
    // update and draw balls
    for (let b of balls) {
      if (!b.collected) {
        b.x += b.vx;
        b.y += b.vy;
        // bounce
        if (b.x < b.r || b.x > width - b.r) b.vx *= -1;
        if (b.y < b.r || b.y > height - b.r) b.vy *= -1;
        // magnet pull
        let d = dist(mouseX, mouseY, b.x, b.y);
        if (d < 120) {
          b.x += (mouseX - b.x) * 0.5;
          b.y += (mouseY - b.y) * 0.5;
        }
        // check collection
        if (d < b.r + 10) {
          b.collected = true;
          collected++;
        
          if (coinSound) {
            let pitches = [0.8, 1, 1.2];
            let volumes = [0.6, 0.8, 1];

            let randomPitch = random(pitches);
            let randomVolume = random(volumes);

            coinSound.rate(randomPitch);
            coinSound.setVolume(randomVolume);
            coinSound.play();
          }
          let prevSize = boxSize;
          boxSize *= 1.01; // grow by 1%
          window.collected = collected;
          window.boxSize = boxSize;
          document.getElementById("counter").textContent = "Collected: " + collected;
          // Save the pig size after each collection
          localStorage.setItem("stage1PigSize", boxSize);

          if (collected % 10 === 0) {
            startRings();
            shakeFrames = 20;
          }

          // Dialogue logic: every 5% growth
          if (boxSize - lastDialogueSize >= lastDialogueSize * 0.05) {
            nextDialogue();
            lastDialogueSize = boxSize;
          }
        } else {
          // Draw heart or bolt coin at 3x size
          imageMode(CENTER);
          if (b.type === "heart" && heartCoinImg) {
            image(heartCoinImg, b.x, b.y, b.r * 6, b.r * 6);
          } else if (b.type === "bolt" && boltCoinImg) {
            image(boltCoinImg, b.x, b.y, b.r * 6, b.r * 6);
          } else {
            fill(255, 255, 0);
            noStroke();
            ellipse(b.x, b.y, b.r * 6);
          }
        }
      }
    }
    // update timer
    let elapsed = (millis() - startTime) / 1000;
    let remaining = max(0, timer - int(elapsed));
    document.getElementById("timer").textContent = "Time Left: " + remaining;
    // game over
    if (remaining <= 0) {
      startRings();
      gameStarted = false;
      document.getElementById("hud").style.display = "none";
      document.getElementById("endScreen").style.display = "flex";
      document.getElementById("finalScore").innerHTML = "You have collected " + collected + " coins!!!";
      // save collected score for Stage 2
      localStorage.setItem("stage1Score", collected);
      // Hide dialogue and skip
      document.getElementById('dialogue').style.display = 'none';
      document.getElementById('skip').style.display = 'none';
      // Stop adding balls
      if (addBallsInterval) clearInterval(addBallsInterval);
    }
  } else {
    // If not gameStarted, show balls in their initial positions (optional, comment out if not desired)
    for (let b of balls) {
      if (!b.collected) {
        // Draw heart or bolt coin faded at 3x size
        imageMode(CENTER);
        if (b.type === "heart" && heartCoinImg) {
          tint(255, 80);
          image(heartCoinImg, b.x, b.y, b.r * 6, b.r * 6);
          noTint();
        } else if (b.type === "bolt" && boltCoinImg) {
          tint(255, 80);
          image(boltCoinImg, b.x, b.y, b.r * 6, b.r * 6);
          noTint();
        } else {
          fill(255, 255, 0, 80);
          noStroke();
          ellipse(b.x, b.y, b.r * 6);
        }
      }
    }
  }
}
// --- draw ring animation ---
// --- start ring animation ---
function startRings() {
  // Play levelup sound when burst is triggered (always play, ignore mute state)
  if (levelupSound) {
    levelupSound.play();
  }
  
  // Use a shuffled palette so each ring in a burst is unique
  let palette = [
    color(218, 185, 254),   // lavender
    color(107, 152, 242),   // blue
    color(253, 253, 81),    // yellow
    color(255, 122, 77),    // orange
    color(242, 27, 45)      // red
  ];
  let shuffled = shuffle(palette);
  rings = [];
  for (let i = 0; i < 4; i++) {
    rings.push({
      offset: i * 150, // 200 * 0.75 = 150
      c: shuffled[i],
      spikes: int(random(20, 30)),
      jagged: random(0.8, 0.9)
    });
  }
  rings[rings.length - 1].c = color(107, 152, 242); // keep last ring blue if desired
  ringActive = true;
  ringStartFrame = frameCount;
}
// --- draw ring animation ---
function drawRings() {
  push();  // save transform

  translate(width / 2, height / 2);

  let t = (frameCount - ringStartFrame) * 25; // 20 * 1.25 = 25 (faster)
  let allDone = true;

  for (let ring of rings) {
    let r = (t - ring.offset);
    if (r < 0) {
      allDone = false;
      continue;
    }
    if (r > maxRadius) continue;

    allDone = false;
    fill(ring.c);
    drawSpikyRing(0, 0, r, ring.spikes, ring.jagged);
  }

  pop();  // restore transform

  // stop animation when all rings finished
  if (allDone) ringActive = false;
}


// --- draw spiky ring ---
function drawSpikyRing(x, y, radius, spikes, jagged) {
  beginShape();
  for (let i = 0; i < spikes; i++) {
    let angle = TWO_PI * i / spikes;
    let rOuter = radius;
    let rInner = radius * jagged;
    vertex(x + cos(angle) * rOuter, y + sin(angle) * rOuter);
    let midAngle = angle + (TWO_PI / spikes) / 2;
    vertex(x + cos(midAngle) * rInner, y + sin(midAngle) * rInner);
  }
  endShape(CLOSE);
}
function keyPressed() {
  // Press M to mute/unmute BGM
  if (key === 'M' || key === 'm') {
    if (bgm) {
      if (bgmMuted) {
        bgm.setVolume(0.3);
        bgmMuted = false;
        console.log('BGM unmuted');
      } else {
        bgm.setVolume(0);
        bgmMuted = true;
        console.log('BGM muted');
      }
    }
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}
