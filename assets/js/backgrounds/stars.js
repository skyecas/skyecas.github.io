var pageHeight;
var bg = initCanvas(function(w, h, c) {
	width = w; height = h;
	syncPageHeight(c);
});
var bgCtx = bg.ctx;
bg.canvas.style.position = "absolute";

// Canvas must cover the whole document, which only settles once images load.
function syncPageHeight(c) {
	var ph = documentHeight();
	if (!pageHeight || ph > pageHeight) {
		stars = pageHeight
			? extendBgStars(stars, 600, width, pageHeight, ph, { parallax: true })
			: createBgStars(600, width, ph, { parallax: true });
	}
	pageHeight = ph;
	c.height = pageHeight;
	c.style.height = pageHeight + "px";
}
watchPageHeight(function() { syncPageHeight(bg.canvas); });

bgCtx.fillStyle = "#110E19";
bgCtx.fillRect(0, 0, width, pageHeight);

// === Constellations ===
var cassCoords = projectConstellation(consDataByName.CASSIOPEIA,
	width * 0.15, height * 0.25,
	13 * (width / 1920),
    undefined, undefined, false
);

var orionCoords = projectConstellation(consDataByName.ORION,
	width * 0.85, height * 0.75,
    7 * (width / 1920),
    undefined, undefined, true
);

var lyraCoords = projectConstellation(consDataByName.LYRA,
    width * 0.2, height * 0.83,
    10 * (width / 1920),
    undefined, undefined, false
);

// === Background stars via shared.js ===
function ShootingStar(special) {
	if (special === undefined) special = false;
	this.special = special;
	this.reset(-200);
}

function Satellite() {
	this.y = Math.random() * height;
	this.x = Math.random() * width;
	this.speed = (Math.random() * .29) + .01;
	this.size = (Math.random() * 2) + 0.1;
	this.colour = "white";
	this.waitTime = new Date().getTime();
	this.active = true;
}

ShootingStar.prototype.update = function() {
	if (this.active) {
		this.x -= this.speed;
		this.y += this.speed;
		if (this.x < -this.len || this.y > height + this.len || this.y < -this.len) {
			this.speed = 0;
			if (this.special) {
				if (isSpecialDate) { this.reset(); }
			} else { this.reset(); }
		} else {
			bgCtx.fillStyle = this.colour;
			bgCtx.strokeStyle = this.colour;
			bgCtx.lineWidth = this.size;
			bgCtx.beginPath();
			bgCtx.moveTo(this.x, this.y);
			bgCtx.lineTo(this.x + this.len, this.y - this.len);
			bgCtx.stroke();
		}
	} else {
		if (this.waitTime < new Date().getTime()) {
			this.active = true;
		}
	}
}

Satellite.prototype.update = function() {
	if (this.active) {
		this.x -= this.speed;
		if (this.x < 0 || this.y > height || this.y < 0) {
			this.reset();
		} else {
			bgCtx.fillStyle = this.colour;
			bgCtx.fillRect(this.x, this.y, this.size, this.size);
		}
	} else {
		if (this.waitTime < new Date().getTime()) {
			this.active = true;
		}
	}
}

ShootingStar.prototype.reset = function(x) {
	if (x === undefined) x = "0";
	var pos = Math.random() * (width + height);
	this.y = Math.max(0, pos - width);
	(x=="0") ? this.x = Math.min(width, pos) : this.x=x;
	this.len = (Math.random() * 80) + 10;
	this.size = (Math.random() * 1) + 0.1;
	this.speed = (Math.random() * 10) + 5;
	this.colour = spectralToHex(randomSpectralType());
	this.waitTime = new Date().getTime() + (Math.random() * 20000);
	this.active = false;
}

Satellite.prototype.reset = function() {
	this.y = Math.random() * height;
	this.x = width;
	this.speed = (Math.random() * .19) + .01;
	this.size = (Math.random() * 2) + 0.1;
	this.colour = "white";
	this.waitTime = new Date().getTime() + (Math.random() * 20000);
	this.active = false;
}

var isSpecialDate = false;
var movers = [];

for (var i = 10; i > 0; i--) { movers.push(new Satellite()); }
for (var i = 1; i > 0; i--) { movers.push(new ShootingStar()); }
for (var i = 20; i > 0; i--) { movers.push(new ShootingStar(true)); }

var bgTime = 0;
var cassTime = 0;

function animate() {
	var todayStr = getDateKey();
	isSpecialDate = false;
	for (var key in consDataByName) {
		if (consDataByName[key].date === todayStr) {
			isSpecialDate = true;
			break;
		}
	}

	var sy = window.getScrollY ? window.getScrollY() : 0;

	// Clear only the visible strip: everything outside it is off-screen, and
	// the strip passes over it before it can become visible.
	bgCtx.fillStyle = "#110E19";
	bgCtx.fillRect(0, sy - 50, width, height + 100);

	cassTime++;
	renderBgStars(bgCtx, stars, bgTime, undefined, sy, height);
	renderConstellationLines(bgCtx, cassCoords, consDataByName.CASSIOPEIA.connections, "rgba(255, 255, 255, 0.15)", sy, 0.3);
	renderConstellationStars(bgCtx, cassCoords, consDataByName.CASSIOPEIA.mainIndices, cassTime, sy, 0.3);
	renderConstellationLines(bgCtx, orionCoords, consDataByName.ORION.connections, "rgba(255, 255, 255, 0.12)", sy, 0.4);
    renderConstellationStars(bgCtx, orionCoords, consDataByName.ORION.mainIndices, cassTime, sy, 0.4);
    renderConstellationLines(bgCtx, lyraCoords, consDataByName.LYRA.connections, "rgba(255, 255, 255, 0.12)", sy, 0.2);
    renderConstellationStars(bgCtx, lyraCoords, consDataByName.LYRA.mainIndices, cassTime, sy, 0.2);

	bgCtx.font = "10px sans-serif";
	bgCtx.textAlign = "center";
	bgCtx.fillStyle = "rgba(255, 255, 255, 0.18)";

	bgTime++;
	for (let m of movers) { m.update(); }

	// While lenis drives scrolling, redraw from its loop instead, so the
	// canvas uses the same scroll position as this frame's paint.
	if (!window.lenis) requestAnimFrame(animate);
}

window.__bgTick = animate;
animate();
