var pageHeight;
var bg = initCanvas(function (w, h, c) {
    rawWidth = w; rawHeight = h;
    width = w; height = h;
    sx = w / 1920; sy = h / 1080;
    mScale = Math.min(sx, sy);
    bands = [
        new AuroraBand(height * 0.15, height * 0.35, ["rgba(18, 239, 225, 0.4)", "rgba(229, 23, 191, 0.49)", "rgba(100, 240, 61, 0.75)"], 0.004, 0, 0.70),
        new AuroraBand(height * 0.35, height * 0.45, ["rgba(0, 220, 120, 0.35)", "rgba(50, 200, 100, 0.3)", "rgba(150, 50, 255, 0.2)"], 0.003, 3.2, 0.83),
        new AuroraBand(height * 0.55, height * 0.3 , ["rgba(100, 255, 200, 0.3)", "rgba(200, 100, 255, 0.25)", "rgba(0, 255, 80, 0.2)"], 0.002, 5.1, 0.97),
    ];
    syncPageHeight(c);
    cons = buildCons();
});
var bgCtx = bg.ctx;
var width = rawWidth, height = rawHeight;
var sx = bg.sx(), sy = bg.sy(), mScale = bg.mScale();
bg.canvas.style.position = "absolute";
bg.canvas.style.top = "0";
bg.canvas.style.left = "0";

// Canvas must cover the whole document, which only settles once images load.
function syncPageHeight(c) {
    var ph = documentHeight();
    if (!pageHeight || ph > pageHeight) {
        stars = pageHeight
            ? extendBgStars(stars, 200, width, pageHeight, ph, { yBias: 1.2, parallax: true, twinkle: false })
            : createBgStars(200, width, ph, { yBias: 1.2, parallax: true, twinkle: false });
    }
    pageHeight = ph;
    maxMountainScroll = 0; // re-anchor the mountains to the new page height
    c.height = pageHeight;
    c.style.height = pageHeight + "px";
}
watchPageHeight(function() { syncPageHeight(bg.canvas); });

function AuroraBand(yBase, h, colours, speed, phase, bandParallax) {
	this.yBase = yBase;
	this.h = h;
	this.colours = colours;
	this.speed = speed;
	this.phase = phase;
	this.bandParallax = bandParallax || 0.97;
}
AuroraBand.prototype.render = function(t, sy) {
	var adjY = this.yBase + sy * (1 - this.bandParallax);
	if (adjY !== this._lastAdjY || !this._grad) {
		this._grad = bgCtx.createLinearGradient(0, adjY - 30, 0, adjY + this.h + 30);
		for (var i = 0; i < this.colours.length; i++)
			this._grad.addColorStop(i / (this.colours.length - 1), this.colours[i]);
		this._lastAdjY = adjY;
	}
	var tOff = t * this.speed;
	bgCtx.save();
	bgCtx.globalAlpha = 0.2;
	bgCtx.fillStyle = this._grad;
	bgCtx.beginPath();
	bgCtx.moveTo(0, adjY);
	for (var x = 0; x <= width; x += 16)
		bgCtx.lineTo(x, adjY + Math.sin(x * 0.008 + tOff + this.phase) * 25
			+ Math.sin(x * 0.015 + tOff * 0.7 + this.phase * 1.3) * 15
			+ Math.sin(x * 0.003 + tOff * 1.3 + this.phase * 0.7) * 20);
	bgCtx.lineTo(width, adjY + this.h);
	bgCtx.lineTo(0, adjY + this.h);
	bgCtx.closePath();
	bgCtx.fill();
	bgCtx.restore();
};

function buildCons() {
    return buildConstellations([
        { name: "CASSIOPEIA", label: "Cassiopeia", cx: width * 0.08, cy: height * 0.25, sc: 13 * sx, plx: 0.05, onlyMain: true },
        { name: "ORION", label: "Orion", cx: width * 0.92, cy: height * 0.2, sc: 8 * sx, plx: 0.1, onlyMain: true },
        { name: "LYRA", label: "Lyra", cx: width * 0.06, cy: height * 0.5, sc: 8 * sx, plx: 0.08, onlyMain: true },
        { name: "CYGNUS", label: "Cygnus", cx: width * 0.82, cy: height * 0.7, sc: 8 * sx, plx: 0.085, onlyMain: true },
        { name: "SCORPIUS", label: "Scorpius", cx: width * 0.12, cy: height * 0.82, sc: 6 * sx, plx: 0.07, onlyMain: true },
        { name: "ANDROMEDA", label: "Andromeda", cx: width * 0.75, cy: height * 0.3, sc: 5 * sx, plx: 0.05, onlyMain: true },
    ]);
}

var _dcKey = "", _dcVal = null;
function getDateColour() {
    var key = getDateKey();
    if (key === _dcKey) return _dcVal;
    _dcKey = key;
    for (var consKey in consDataByName) {
        var c = consDataByName[consKey];
        if (c.date === key) {
            var bri = null, briMag = Infinity;
            for (var j = 0; j < c.stars.length; j++) {
                if (c.stars[j].mag < briMag) { briMag = c.stars[j].mag; bri = c.stars[j]; }
            }
            if (bri) {
                var hex = spectralToHex(bri.spec || "G2V");
                _dcVal = [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
                return _dcVal;
            }
        }
    }
    _dcVal = null;
    return null;
}


var mountainLayers = [
    { colour: "#08081a", drift: 0.0, amp: 20, freq: 0.012, heightMul: 0.55 },
    { colour: "#050510", drift: 0.15, amp: 40, freq: 0.025, heightMul: 0.40 },
    { colour: "#030308", drift: 0.25, amp: 60, freq: 0.04, heightMul: 0.25 },
];

var maxMountainScroll = 0;

function drawMountains(sy) {
    if (!maxMountainScroll) maxMountainScroll = Math.max(0, pageHeight - height);
    var fromBottom = Math.max(0, maxMountainScroll - sy);
    for (var m = 0; m < mountainLayers.length; m++) {
        var layer = mountainLayers[m];
        var bottomY = pageHeight - fromBottom * layer.drift;
        var topY = bottomY - height * layer.heightMul;
        var topY = bottomY - height * layer.heightMul;
        var topY = bottomY - height * layer.heightMul;
        bgCtx.fillStyle = layer.colour;
        bgCtx.beginPath();
        bgCtx.moveTo(0, bottomY);
        for (var x = 0; x <= width; x += 20) {
            var h = Math.sin(x * layer.freq + sy * layer.drift * 0.001) * layer.amp
                + Math.sin(x * layer.freq * 2.5 + sy * layer.drift * 0.002) * layer.amp * 0.4
                + Math.sin(x * layer.freq * 0.5 + sy * layer.drift * 0.0005) * layer.amp * 0.6;
            bgCtx.lineTo(x, topY - h);
        }
        bgCtx.lineTo(width, bottomY + 200);
        bgCtx.lineTo(0, bottomY + 200);
        bgCtx.closePath();
        bgCtx.fill();
    }
}

var time = 0;

function animate() {
    time++;
    var sy = window.getScrollY ? window.getScrollY() : 0;

    bgCtx.fillStyle = "#08081a";
    bgCtx.fillRect(0, sy - 50, width, height + 100);

    var skyGrad = bgCtx.createLinearGradient(0, sy, 0, sy + height);
    skyGrad.addColorStop(0, "#08081a");
    skyGrad.addColorStop(0.4, "#0a0a24");
    skyGrad.addColorStop(0.7, "#0d0d1e");
    skyGrad.addColorStop(1, "#0a0a14");
    bgCtx.fillStyle = skyGrad;
    bgCtx.fillRect(0, sy - 50, width, height + 100);

var dc = getDateColour();
     if (dc) {
         var pulse = Math.sin(time * 0.02) * 0.5 + 0.5;
         for (var b of bands) {
             var adjY = b.yBase + sy * (1 - b.bandParallax);
             var colours = b.colours.slice();
             colours.push("rgba(" + dc[0] + ", " + dc[1] + ", " + dc[2] + ", " + pulse * 0.08 + ")");
             var grad = bgCtx.createLinearGradient(0, adjY - 30, 0, adjY + b.h + 30);
             for (var i = 0; i < colours.length; i++)
                 grad.addColorStop(i / (colours.length - 1), colours[i]);
 			bgCtx.save();
 			bgCtx.globalAlpha = 0.3;
 			bgCtx.fillStyle = grad;
 			bgCtx.beginPath();
 			bgCtx.moveTo(0, adjY);
 			var tO = time * b.speed;
 			for (var x = 0; x <= width; x += 16)
 				bgCtx.lineTo(x, adjY + Math.sin(x * 0.008 + tO + b.phase) * 25
 					+ Math.sin(x * 0.015 + tO * 0.7 + b.phase * 1.3) * 15
 					+ Math.sin(x * 0.003 + tO * 1.3 + b.phase * 0.7) * 20);
 			bgCtx.lineTo(width, adjY + b.h);
 			bgCtx.lineTo(0, adjY + b.h);
 			bgCtx.closePath();
 			bgCtx.fill();
 			bgCtx.restore();
        }
    } else {
        for (var b of bands) { b.render(time, sy); }
    }

    renderBgStars(bgCtx, stars, time, undefined, sy, height);

    for (var ec of cons) {
        renderConstellationStars(bgCtx, ec.pts, ec.mainIndices, time, sy, ec.parallax);
        renderConstellationLines(bgCtx, ec.pts, ec.connections, "rgba(255, 255, 255, 0.15)", sy, ec.parallax);
    }

    // Labels below lowest main star of each constellation
    bgCtx.font = "11px sans-serif";
    bgCtx.textAlign = "center";
    bgCtx.fillStyle = "rgba(255, 255, 255, 0.2)";
    for (var ec of cons) {
        if (!ec.pts || ec.pts.length === 0 || !ec.label) continue;
        var lx = 0, lowestY = -Infinity, n = 0;
        var idxs = ec.mainIndices || [];
        if (idxs.length === 0) idxs = [0];
        for (var j = 0; j < Math.min(4, idxs.length); j++) {
            var p = ec.pts[idxs[j]];
            if (p) { lx += p.x; n++; if (p.y > lowestY) lowestY = p.y; }
        }
        if (n > 0) {
            bgCtx.fillText(ec.label, lx / n, lowestY + 16 + sy * (1 - ec.parallax));
        }
    }

drawMountains(sy);

	// While lenis drives scrolling, redraw from its loop instead, so the
	// canvas uses the same scroll position as this frame's paint.
	if (!window.lenis) requestAnimFrame(animate);
}

window.__bgTick = animate;
animate();
