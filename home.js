// BGM setup
let bgm;
let bgmMuted = false;

// Load and start background music
function initBGM() {
  if (!bgm) {
    bgm = new Audio('images/bgm.mp3');
    bgm.loop = true;
    bgm.volume = 0.3;
    bgm.play().catch(e => {
      console.log('BGM autoplay prevented, will start on user interaction');
    });
  }
}

// Start BGM on first user interaction
document.addEventListener('click', function() {
  initBGM();
}, { once: true });

// Also try to start on page load
window.addEventListener('load', function() {
  initBGM();
});

// M key to mute/unmute BGM
document.addEventListener('keydown', function(event) {
  if (event.key === 'M' || event.key === 'm') {
    if (bgm) {
      if (bgmMuted) {
        bgm.volume = 0.3;
        bgmMuted = false;
        // Try to resume playback if not playing
        if (bgm.paused) {
          bgm.play().catch(e => {
            console.log('BGM play() failed on unmute:', e);
          });
        }
        console.log('BGM unmuted');
      } else {
        bgm.volume = 0;
        bgmMuted = true;
        console.log('BGM muted');
      }
    }
  }
});

// Info overlay functionality
document.getElementById('info-button').addEventListener('click', function(e) {
    e.preventDefault(); // Prevent jump to top for <a href="#">
    document.getElementById('info-overlay').classList.remove('hidden');
});
document.getElementById('info-button').addEventListener('touchend', function(e) {
    e.preventDefault();
    document.getElementById('info-overlay').classList.remove('hidden');
});
document.getElementById('start-button').addEventListener('touchend', function(e) {
    // For anchor navigation on touch devices
    window.location.href = 'stage1.html';
});

document.getElementById('close-button').addEventListener('click', function() {
    document.getElementById('info-overlay').classList.add('hidden');
});
document.getElementById('close-button').addEventListener('touchend', function(e) {
    e.preventDefault();
    document.getElementById('info-overlay').classList.add('hidden');
});

// Close overlay when clicking outside the panel
document.getElementById('info-overlay').addEventListener('click', function(e) {
    if (e.target === this) {
        this.classList.add('hidden');
    }
});
let behindBalls = [];
let frontBalls = [];
let bigBall;

let coin1, coin2;
let heartImg, boltImg, logoImg, pigImg;
let ctaSnd; // Add cta.wav sound

let floatOffset = 0; // for logo float animation

function preload() {
  coin1 = loadSound("images/coinjingle1.wav");
  coin2 = loadSound("images/coinjingle2.wav");

  heartImg = loadImage("images/heart.gif");
  boltImg = loadImage("images/bolt.gif");
  logoImg = loadImage("images/logo.gif");
  pigImg = loadImage("images/pig.gif"); // 👈 pig
  ctaSnd = loadSound("images/cta.wav"); // 👈 CTA sound
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  bigBall = new BigBall(width / 2, height / 2);
  
}

function draw() {
  background('#FDFD51');

  // Balls behind
  for (let i = behindBalls.length - 1; i >= 0; i--) {
    behindBalls[i].run();
    if (behindBalls[i].y + behindBalls[i].d / 2 < 0) behindBalls.splice(i, 1);
  }

  // Big floating pig
  bigBall.show();

  // Logo floating in center
  showLogo();

  // Balls in front
  for (let i = frontBalls.length - 1; i >= 0; i--) {
    frontBalls[i].run();
    if (frontBalls[i].y + frontBalls[i].d / 2 < 0) frontBalls.splice(i, 1);
  }

  // Spawn balls
  //if (frameCount % 25 === 0) {
   // if (random() < 0.5) {
    //  behindBalls.push(new SmallBall(random(width), random(height)));
   // } else {
   //   frontBalls.push(new SmallBall(random(width), random(height)));
   // }
  //}
}

// Small balls (gif hearts/bolts)
class SmallBall {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.d = 0;
    this.maxD = width * random(0.04, 0.08);
    this.growthSteps = 23; // 30 * 0.75 = 22.5, rounded up
    this.t = 0;
    this.vy = -0.8 - random(1);
    this.img = random([heartImg, boltImg]);
  }

  update() {
    if (this.t < this.growthSteps) {
      let n = this.t / this.growthSteps;
      this.d = lerp(0, this.maxD, easeInOutQuint(n));
      this.t++;
    } else {
      this.y += this.vy;
    }
  }

  show() {
    if (this.d > 0) {
      imageMode(CENTER);
      image(this.img, this.x, this.y, this.d, this.d);
    }
  }

  run() {
    this.update();
    this.show();
  }
}

// Big floating draggable pig
class BigBall {
  constructor(x, y) {
    this.x = x;
    this.y = y;

    this.dragging = false;
    this.offsetX = 0;
    this.offsetY = 0;
    this.startX = x;
    this.startY = y;
    this.soundPlayed = false;

    this.tx = random(1000);
    this.ty = random(2000);

    this.spawnedBallsThisDrag = false; // Track if balls spawned for this drag
  }

  getSize() {
    if (windowWidth <= 768) {
      // full width on small screen
      let w = windowWidth;
      let h = (pigImg.height / pigImg.width) * w;
      return { w, h };
    } else {
      // ~40% of viewport width on larger screens
      let w = windowWidth * 0.4;
      let h = (pigImg.height / pigImg.width) * w;
      return { w, h };
    }
  }

  over() {
    let size = this.getSize();
    return dist(mouseX, mouseY, this.x, this.y) < size.w / 2;
  }

  pressed() {
    if (this.over() && !this.dragging) {
      this.dragging = true;
      this.offsetX = this.x - mouseX;
      this.offsetY = this.y - mouseY;
      this.startX = this.x;
      this.startY = this.y;
      this.soundPlayed = false;
      if (!this.spawnedBallsThisDrag) {
        for (let i = 0; i < 5; i++) {
          if (random() < 0.5) {
            behindBalls.push(new SmallBall(random(width), random(height)));
          } else {
            frontBalls.push(new SmallBall(random(width), random(height)));
          }
        }
        this.spawnedBallsThisDrag = true;
      }
    }
  }

  released() {
    this.dragging = false;
    this.spawnedBallsThisDrag = false; // Reset for next drag
  }

  update() {
    if (this.dragging) {
      this.x = mouseX + this.offsetX;
      this.y = mouseY + this.offsetY;

      let dx = this.x - this.startX;
      let dy = this.y - this.startY;

      if (!this.soundPlayed) {
        if (abs(dx) > 50 || abs(dy) > 50) {
          if (abs(dx) > abs(dy)) {
            if (dx > 0) {
              if (coin2) coin2.play(); // right
            } else {
              if (coin1) coin1.play(); // left
            }
          } else {
            if (dy > 0) {
              if (coin2) coin2.play(); // down
            } else {
              if (coin1) coin1.play(); // up
            }
          }
          this.soundPlayed = true;
        }
      }
    } else {
      // Floating with Perlin noise when not dragging
      this.x += map(noise(this.tx), 0, 1, -0.6, 0.6);
      this.y += map(noise(this.ty), 0, 1, -0.6, 0.6);

      this.tx += 0.01;
      this.ty += 0.01;

      let size = this.getSize();
      // Keep inside viewport
      this.x = constrain(this.x, size.w / 2, width - size.w / 2);
      this.y = constrain(this.y, size.h / 2, height - size.h / 2);
    }
  }

  show() {
    this.update();
    let size = this.getSize();
    imageMode(CENTER);
    image(pigImg, this.x, this.y, size.w, size.h); // responsive
  }
}
function showLogo() {
  imageMode(CENTER);
  let floatY = sin(frameCount * 0.02) * 10; // up/down motion
  let w, h;

  if (windowWidth <= 768) {
    // Mobile: take full width, stay higher
    w = windowWidth;
    h = (logoImg.height / logoImg.width) * w;
    image(logoImg, width / 2, height * 0.15 + floatY, w, h);
  } else {
    // Desktop: ~50% of width
    w = windowWidth * 0.5;
    h = (logoImg.height / logoImg.width) * w;
    image(logoImg, width / 2, height * 0.2 + floatY, w, h);
  }
}

// Easing function
function easeInOutQuint(x) {
  return x < 0.5
    ? 16 * x * x * x * x * x
    : 1 - Math.pow(-2 * x + 2, 5) / 2;
}

// Mouse events
function mousePressed() {
  bigBall.pressed();
}

function mouseReleased() {
  bigBall.released();
}

// Touch events for mobile drag support
function touchStarted() {
  bigBall.pressed();
  // Prevent default to avoid scrolling
  return false;
}

function touchEnded() {
  bigBall.released();
  return false;
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

// Play cta.wav when any .cta button is clicked
window.addEventListener('DOMContentLoaded', function() {
  document.querySelectorAll('.cta').forEach(function(btn) {
    btn.addEventListener('click', function() {
      if (typeof ctaSnd !== 'undefined' && ctaSnd && ctaSnd.play) {
        ctaSnd.play();
      }
    });
  });
});
