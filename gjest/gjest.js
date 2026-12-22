/* live.paste.no · gjestesiden for Komplett Studio (2026-12-22)
 *
 * Gjelder bare lenkene studioet lager (?push=ksXXXXXXXXXX&webcam). Alle andre
 * sider i forken ser ut som før. VDO.Ninja gjør fortsatt alt arbeidet: denne
 * fila legger på overskriften, to enkle valg (kamera og mikrofon) og norsk
 * tekst, og speiler valgene inn i feltene VDO.Ninja leser.
 *
 * Har lenken &view=…, sendes lyden fra studio tilbake hit. Da trenger ikke
 * gjesten Discord, og teksten under knappen sier det.
 */
(function () {
	"use strict";
	var p = new URLSearchParams(window.location.search);
	if (!/^ks[0-9a-f]{10}$/.test(p.get("push") || "") || !p.has("webcam")) return;
	var harRetur = !!p.get("view");
	var rot = document.documentElement;
	rot.classList.add("ks-gjest");
	document.title = "Komplett Studio";
	if (typeof session !== "undefined" && session) {
		if (!p.has("ln") && !p.has("language")) {
			// Bare tekstene gjesten ser · en fil i translations/ må ha alle nøklene i VDO.Ninja
			session.language = "../gjest/nb";
			new MutationObserver(function () {
				if (rot.lang !== "nb") rot.lang = "nb";
			}).observe(rot, { attributes: true, attributeFilter: ["lang"] });
		}
		// Studio sender bare lyd · uten dette tar en tom flis halve siden
		if (harRetur) session.style = 1;
	}

	var LOGO = '<svg viewBox="0 0 40.6 46.9" aria-hidden="true"><path fill="#f7b912" d="M30.4 17.6 40.6 11.7 20.4 0 0 11.7V35.1L20.4 46.9 40.6 35.1Z"/><path fill="#cc8a08" d="M0 11.7 20.4 23.4 0 35.1ZM30.4 17.6 40.6 35.1 20.4 46.9 10.2 29.3Z"/></svg>';

	// Lenken ber om nøyaktig 1920x1080. Et kamera som bare gir 720p (mange bærbare), ble da avvist, og gjesten kom ikke inn.
	// Nå prøves kameraet én gang til med det nærmeste det kan.
	var md = navigator.mediaDevices;
	if (md && md.getUserMedia) {
		var hent = md.getUserMedia.bind(md);
		md.getUserMedia = function (krav) {
			return hent(krav).catch(function (e) {
				var v = krav && krav.video;
				if (!e || e.name !== "OverconstrainedError" || !v || typeof v !== "object") throw e;
				var mykt = Object.assign({}, v), endret = false;
				["width", "height", "frameRate"].forEach(function (n) {
					if (v[n] && typeof v[n] === "object" && v[n].exact !== undefined) { mykt[n] = { ideal: v[n].exact }; endret = true; }
				});
				if (!endret) throw e;
				return hent(Object.assign({}, krav, { video: mykt }));
			});
		};
	}

	// Feilene gjesten kan møte, på norsk og med det gjesten kan gjøre
	var FEIL = [
		[/permission|denied|allow/i, "Nettleseren har ikke tilgang til kameraet og mikrofonen.\n\nTrykk på ikonet til venstre for adressen, si ja til begge, og last siden inn på nytt."],
		[/in use|already|closing existing tabs/i, "Kameraet er i bruk et annet sted.\n\nLukk andre programmer og faner som bruker det, og last siden inn på nytt."],
		[/camera failed|resolution and frameRate|Unknown error|timed? ?out/i, "Får ikke tak i kameraet.\n\nVelg et annet kamera i lista, eller last siden inn på nytt."],
	];
	var varsle = window.warnUser;
	if (typeof varsle === "function") {
		window.warnUser = function (tekst) {
			var arg = Array.prototype.slice.call(arguments);
			var treff = FEIL.filter(function (f) { return f[0].test(String(tekst)); })[0];
			if (treff) arg[0] = treff[1];
			return varsle.apply(this, arg);
		};
	}

	function lag(tagg, klasse, tekst) {
		var e = document.createElement(tagg);
		if (klasse) e.className = klasse;
		if (tekst) e.textContent = tekst;
		return e;
	}
	function finn(id) {
		return document.getElementById(id);
	}

	function felt(navn) {
		var ytre = lag("label", "ks-felt");
		ytre.appendChild(lag("small", "", navn));
		var valg = lag("select");
		valg.setAttribute("aria-label", navn);
		ytre.appendChild(valg);
		return { ytre: ytre, valg: valg };
	}

	// Navnene fra nettleseren har ofte med ID-en til enheten · «Brio (046d:085e)»
	function enhet(tekst) {
		return (tekst || "").replace(/\s*\([0-9a-f]{4}:[0-9a-f]{4}\)\s*$/i, "").trim();
	}

	function fyll(valg, liste) {
		var ny = JSON.stringify(liste);
		if (valg.dataset.liste === ny) return;
		valg.dataset.liste = ny;
		valg.textContent = "";
		liste.forEach(function (x) {
			var o = lag("option", "", x.navn);
			o.value = x.verdi;
			o.selected = x.valgt;
			valg.appendChild(o);
		});
		valg.parentNode.hidden = !liste.length;
	}

	function bygg() {
		var kort = finn("container-3");
		var indre = finn("add_camera_inner");
		var video = finn("previewWebcam");
		var knapp = finn("gowebcam");
		if (!kort || !indre || !video || !knapp) return;

		var topp = lag("div", "ks-topp");
		topp.innerHTML = LOGO;
		topp.appendChild(lag("span", "", "Komplett Studio"));
		kort.insertBefore(topp, kort.firstChild);
		kort.insertBefore(lag("h1", "ks-tittel", "Klar til å bli med?"), topp.nextSibling);
		kort.removeAttribute("title");

		var ramme = lag("div", "ks-bilde");
		video.parentNode.insertBefore(ramme, video);
		ramme.appendChild(video);
		var tekst = lag("div", "ks-bildetekst");
		tekst.appendChild(lag("b", "", "Slik ser du ut"));
		var under = lag("span");
		tekst.appendChild(under);
		ramme.appendChild(tekst);
		var staaende = window.matchMedia("(orientation: portrait) and (max-width: 700px)");
		function visUnder() {
			under.textContent = staaende.matches ? "Hold mobilen på tvers" : "Studio ser deg først når du trykker Bli med";
		}
		visUnder();
		if (staaende.addEventListener) staaende.addEventListener("change", visUnder);
		else if (staaende.addListener) staaende.addListener(visUnder);

		var kam = felt("Kamera");
		var mikk = felt("Mikrofon");
		var valgene = lag("div", "ks-valg");
		valgene.appendChild(kam.ytre);
		valgene.appendChild(mikk.ytre);
		var niva = lag("i", "ks-niva");
		mikk.ytre.appendChild(niva);
		kam.ytre.hidden = mikk.ytre.hidden = true;
		knapp.parentNode.parentNode.insertBefore(valgene, knapp.parentNode);
		// VDO.Ninja åpner kortet på klikk og Enter · feltene våre skal ikke utløse det
		["click", "keydown", "keyup"].forEach(function (h) {
			valgene.addEventListener(h, function (e) { e.stopPropagation(); });
		});
		knapp.parentNode.insertAdjacentElement("afterend", lag("p", "ks-hjelp", harRetur
			? "Du hører studio her på siden. Bruk ørepropper, og gå ut av samtalen på Discord."
			: "Bli med i samtalen på Discord også, ellers hører ikke seerne deg."));

		var vdoKam = finn("videoSourceSelect");
		var vdoMikk = finn("audioSource");
		function speil() {
			vdoKam = finn("videoSourceSelect") || vdoKam;
			fyll(kam.valg, Array.prototype.filter.call(vdoKam.options, function (o) { return o.value !== "ZZZ"; }).map(function (o) {
				return { navn: enhet(o.text), verdi: o.value, valgt: o.selected };
			}));
			fyll(mikk.valg, Array.prototype.filter.call(vdoMikk.querySelectorAll("li>input"), function (i) { return i.value !== "ZZZ" && i.id !== "multiselect1"; }).map(function (i) {
				var l = i.parentNode.querySelector("label");
				return { navn: enhet(l ? l.textContent : ""), verdi: i.value, valgt: i.checked };
			}).filter(function (x) { return x.navn; }));
		}
		new MutationObserver(speil).observe(vdoKam, { childList: true });
		new MutationObserver(speil).observe(vdoMikk, { childList: true });
		vdoKam.addEventListener("change", function () { kam.valg.value = vdoKam.value; });
		kam.valg.addEventListener("change", function () {
			vdoKam.value = kam.valg.value;
			vdoKam.dispatchEvent(new Event("change", { bubbles: true }));
		});
		mikk.valg.addEventListener("change", function () {
			var alle = Array.prototype.slice.call(vdoMikk.querySelectorAll("li>input"));
			var ny = alle.filter(function (i) { return i.value === mikk.valg.value; })[0];
			if (!ny) return;
			alle.forEach(function (i) { i.checked = i === ny; });
			ny.dispatchEvent(new Event("change", { bubbles: true }));
		});

		// Måleren VDO.Ninja allerede har for mikken · bredden på den blir nivået i feltet vårt
		var maaler = finn("meter1");
		if (maaler) {
			new MutationObserver(function () {
				var b = parseFloat(maaler.style.width) || 0;
				niva.style.transform = "scaleX(" + Math.min(1, b / 100) + ")";
			}).observe(maaler, { attributes: true, attributeFilter: ["style"] });
		}

		// Teksten på knappen · VDO.Ninja skriver START, «Waiting…» og feil i den
		var skriver = false;
		function knappetekst() {
			if (skriver) return;
			var t = knapp.textContent.trim();
			var ny = knapp.disabled || knapp.dataset.ready === "false" ? (/problem/i.test(t) ? "Får ikke tak i kameraet" : "Henter kameraet") : "Bli med";
			if (t === ny) return;
			skriver = true;
			knapp.textContent = ny;
			skriver = false;
		}
		new MutationObserver(knappetekst).observe(knapp, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ["disabled", "data-ready"] });
		knappetekst();
		knapp.removeAttribute("title");

		knapp.addEventListener("click", function () {
			if (knapp.dataset.ready !== "false") inne();
		});
		speil();
	}

	// Etter Bli med: en linje øverst. VDO.Ninja holder skjermen på (wakeLock i lib.js).
	function inne() {
		if (rot.classList.contains("ks-inne")) return;
		rot.classList.add("ks-inne");
		var linje = lag("div", "ks-linje");
		linje.innerHTML = LOGO;
		var t = lag("div");
		t.appendChild(lag("b", "", "Du er med"));
		t.appendChild(lag("span", "", "La siden stå åpen, ellers mister studio bildet."));
		linje.appendChild(t);
		document.body.appendChild(linje);
	}

	if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bygg, { once: true });
	else bygg();
})();
