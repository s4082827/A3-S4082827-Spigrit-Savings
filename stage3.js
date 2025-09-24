let bursts = [];
let pigClickCount = 0;
let currentPigImage = 0;
let pigImages = [];
let pigX, pigY, pigSize;
let gameEnded = false;
let countingStarted = false;
let currentCount = 0;
let targetCount = 0; // This should be set to the coin count from stage 2
let bgmMuted = false;

// Ray background variables
let numRays = 20;
let angleOffset = 0;
let maxR;
let rayAlpha = 0;   // for fade-in
let fadeSpeed = 3; // how fast it fades in (alpha per frame)
let bgColor, rayColor;
let bgm, hitSound, glassbreakSound, tadaSound, yaySound, countSound, oinkSound;

// Congratulations messages
const congratulationMessages = [
  "Congratulations! You have slayed it!",
  "Strong daily deposits lead to a wealthy emotional life!",
  "Once you are strong enough, you're ready to care for others and face any challenges!",
  "Wish you will always be as happy as a pig in mud everyday!<br>Oot Eet!",
];

function preload() {
  // Load all pig images
  pigImages.push(loadImage('images/pig.gif'));
  pigImages.push(loadImage('images/brokenpig.gif'));
  
  // Load background music and sound effects
  bgm = loadSound('images/bgm.mp3');
  hitSound = loadSound('images/hit.wav');
  glassbreakSound = loadSound('images/glassbreak.mp3');
  tadaSound = loadSound('images/tada.wav');
  yaySound = loadSound('images/yay.mp3');
  countSound = loadSound('images/count.wav');
  oinkSound = loadSound('images/oink.wav');
  
  // Get the coin count from localStorage (from stage 2)
  let storedValue = localStorage.getItem('coinCount');
  let storedValue2 = localStorage.getItem('stage2Score');
  console.log('Raw stored coinCount:', storedValue);
  console.log('Raw stored stage2Score:', storedValue2);
  
  // Try both keys and use whichever has a valid value
  targetCount = parseInt(storedValue) || parseInt(storedValue2) || 10; // Default to 10 for testing
  console.log('Final target count:', targetCount);
}

function setup() {
  let canvas = createCanvas(windowWidth, windowHeight);
  canvas.style('z-index', '10');
  canvas.style('position', 'relative');
  
  angleMode(DEGREES);
  noStroke();
  maxR = dist(0, 0, width, height);
  
  // Start background music
  if (bgm) {
    bgm.loop();
    bgm.setVolume(0.3);
  }
  
  // Set colors for ray background
  bgColor = color(218, 185, 254);
  rayColor = color(253, 253, 81);
  
  // Set pig position and size
  pigX = width / 2;
  pigY = height / 2;
  if (max(width) > 1024) {
    pigSize = 600;
  }
  if (max(width) <= 1024) {
    pigSize = 500;
  }
  if (max(width) <= 768) {
    pigSize = 300;
  }
}

function draw() {
  // Choose background based on game state
  if (gameEnded && currentPigImage === 1) {
    // Draw animated ray background when broken pig appears
    drawRayBackground();
  } else {
    // Normal lavender background
    background(218, 185, 254, 255);
  }
  
  // Draw pig image
  push();
  imageMode(CENTER);
  translate(pigX, pigY);
  
  // Add wobble effect if clicked recently and game hasn't ended
  if (!gameEnded && pigClickCount > 0 && millis() - lastClickTime < 500) {
    let wobbleAmount = sin(millis() * 0.02) * 5;
    rotate(radians(wobbleAmount));
  }
  
  // Maintain aspect ratio
  let img = pigImages[currentPigImage];
  if (img) {
    let aspect = img.width / img.height;
    let w, h;

    let currentPigSize = pigSize;
    if (currentPigImage === 1) { // broken pig
      currentPigSize = pigSize * 1.1;
    }
    
    if (aspect >= 1) {
      // Width is larger or equal - fit to width
      w = currentPigSize;
      h = currentPigSize / aspect;
    } else {
      // Height is larger - fit to height
      h = currentPigSize;
      w = currentPigSize * aspect;
    }
    
    image(img, 0, 0, w, h);
  }
  pop();
  
  // Update and draw bursts - they will appear on top
  for (let i = bursts.length - 1; i >= 0; i--) {
    bursts[i].update();
    bursts[i].show();
    
    if (bursts[i].isFinished()) {
      bursts.splice(i, 1);
    }
  }
}

let lastClickTime = 0;

function mousePressed() {
  // Don't allow any interactions if game has ended
  if (gameEnded) {
    return;
  }
  
  // Check if click is on pig - adjust hit area for aspect ratio
  let img = pigImages[currentPigImage];
  if (img) {
    let aspect = img.width / img.height;
    let w, h;
    
    if (aspect >= 1) {
      w = pigSize;
      h = pigSize / aspect;
    } else {
      h = pigSize;
      w = pigSize * aspect;
    }
    
    // Check if mouse is within the actual image bounds
    let mouseDistX = abs(mouseX - pigX);
    let mouseDistY = abs(mouseY - pigY);
    
    if (mouseDistX < w / 2 && mouseDistY < h / 2) {
      // Clicked on pig - create burst at mouse position, not pig center
      pigClickCount++;
      lastClickTime = millis();
      
      // Play hit sound
      if (hitSound) {
        hitSound.play();
      }
      
      // Create burst at the actual click position
      bursts.push(new Burst(mouseX, mouseY));
      
      // Change image after 10 clicks
      if (pigClickCount >= 10) {
        pigClickCount = 0;
        currentPigImage = (currentPigImage + 1) % pigImages.length;
        
        
        if (currentPigImage === 1) {
        
          if (glassbreakSound) {
            glassbreakSound.play();
          }
          if (tadaSound) {
            tadaSound.setVolume(0.4);
            tadaSound.play();
          }
          
          gameEnded = true;
          rayAlpha = 0; // Reset ray alpha for fade-in effect
          startCounting();
        }
      }
    } else {
      // Clicked elsewhere - create burst at mouse position
      if (hitSound) {
        hitSound.play();
      }
      bursts.push(new Burst(mouseX, mouseY));
    }
  }
}

function startCounting() {
  // Hide instruction text and show counter
  document.getElementById('instruction-text').style.display = 'none';
  document.getElementById('counter').style.display = 'block';
  
  countingStarted = true;
  currentCount = 0;
  
  // Start the counting animation
  let countInterval = setInterval(() => {
    currentCount += Math.ceil(targetCount / 60); // Count up in ~60 steps
    
    if (currentCount >= targetCount) {
      currentCount = targetCount;
      document.getElementById('counter').textContent = "Final Score: " + currentCount;
      clearInterval(countInterval);
      
      // Play yay sound when counter finishes
      if (yaySound) {
        yaySound.setVolume(0.5);
        yaySound.play();
      }
      
      // Show congratulations after a short delay
      setTimeout(() => {
        document.getElementById('congratulations').style.display = 'block';
        startRandomizingCongratulations();
      }, 375); // 500 * 0.75
    } else {
      document.getElementById('counter').textContent = currentCount;
      
      // Play count sound for each increment
      if (countSound) {
        countSound.setVolume(0.5);
        countSound.play();
      }
    }
  }, 37); // 50 * 0.75
}

function startRandomizingCongratulations() {
  let currentMessageIndex = 0;
  // Set initial message (first in array)
  document.getElementById('congratulations').innerHTML = congratulationMessages[currentMessageIndex];
  // Play oink sound for initial message
  if (oinkSound) {
    oinkSound.setVolume(0.7);
    oinkSound.play();
  }
  // Set up interval to change message every 3 seconds in order
  setInterval(() => {
    currentMessageIndex = (currentMessageIndex + 1) % congratulationMessages.length;
    document.getElementById('congratulations').innerHTML = congratulationMessages[currentMessageIndex];
    // Play oink sound when message changes
    if (oinkSound) {
      oinkSound.setVolume(0.7);
      oinkSound.play();
    }
  }, 3000);
}

function drawRayBackground() {
  background(bgColor);
  
  push();
  translate(width/2, height/2);

  // fade in until fully visible
  if (rayAlpha < 255) {
    rayAlpha += fadeSpeed;
  }

  let step = 360 / numRays;
  angleOffset += 0.5; // rotation

  for (let i = 0; i < numRays; i++) {
    if (i % 2 == 0) {
      fill(red(rayColor), green(rayColor), blue(rayColor), rayAlpha);
      beginShape();
      vertex(0, 0);
      
      // Convert to radians for cos/sin calculations
      let angle1 = radians(i * step + angleOffset);
      let angle2 = radians((i+1) * step + angleOffset);
      
      vertex(cos(angle1) * maxR, sin(angle1) * maxR);
      vertex(cos(angle2) * maxR, sin(angle2) * maxR);
      endShape(CLOSE);
    }
  }
  pop();
}

// Burst class
class Burst {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.startTime = millis();
    this.duration = 750; // 1000 * 0.75
    this.size = random(40, 120);
    this.points = int(random(6, 12));
    
    // Store the base color as RGB array instead of p5.js color object
    let colors = [
       [242, 27, 45],    // A3Pigu-1
       [107, 152, 242],  // A3Pigu-2
       [253, 253, 81],   // A3Pigu-4
       [255, 122, 77],   // A3Pigu-5
       [0, 0, 0],        // A3Pigu-6
       [255, 255, 255],  // A3Pigu-7
    ];
    this.baseColor = random(colors); // Store as array [r, g, b]
    this.alpha = 255; // Separate alpha value
    
    // Create uneven spike lengths that stay constant
    this.spikeVariations = [];
    for (let i = 0; i < this.points; i++) {
      this.spikeVariations.push(random(0.6, 1.2));
    }
    
    // Add growth animation
    this.maxSize = this.size;
    this.currentSize = 0;
    this.growthDuration = 150; // 200 * 0.75
  }

  update() {
    let elapsed = millis() - this.startTime;
    
    // Growth phase
    if (elapsed < this.growthDuration) {
      this.currentSize = map(elapsed, 0, this.growthDuration, 0, this.maxSize);
    } else {
      this.currentSize = this.maxSize;
    }
    
    // Update alpha for fade out - stays full opacity longer, then fades quickly
    let fadeStartTime = this.duration - 400; // Start fading 400ms before end
    if (elapsed < fadeStartTime) {
      this.alpha = 255; // Full opacity for most of the duration
    } else {
      this.alpha = map(elapsed, fadeStartTime, this.duration, 255, 0); // Quick fade
    }
  }

  isFinished() {
    return millis() - this.startTime > this.duration;
  }

  show() {
    // Create color with current alpha each time we draw
    fill(this.baseColor[0], this.baseColor[1], this.baseColor[2], this.alpha);
    
    push(); // Save current angle mode
    angleMode(RADIANS); // Use radians for the burst calculations
    
    beginShape();
    
    // Create spiky star shape with uneven spikes
    let innerRadius = this.currentSize * 0.4;
    
    for (let i = 0; i < this.points * 2; i++) {
      let angle = map(i, 0, this.points * 2, 0, TWO_PI);
      let r;
      
      if (i % 2 == 0) {
        // Outer points (spikes) with variation
        let spikeIndex = floor(i / 2);
        r = this.currentSize * this.spikeVariations[spikeIndex];
      } else {
        // Inner points (valleys) stay consistent
        r = innerRadius;
      }
      
      let px = this.x + cos(angle) * r;
      let py = this.y + sin(angle) * r;
      vertex(px, py);
    }
    endShape(CLOSE);
    
    pop(); // Restore previous angle mode
  }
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
  maxR = dist(0, 0, width, height);
  
  //Update pig position on resize
  pigX = width / 2;
  pigY = height / 2;
}