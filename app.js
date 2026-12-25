(function () {
  const cfg = window.FBA_SITE_CONFIG || {};

  function setText(id, value) {
    const el = document.getElementById(id);
    if (el && value !== undefined && value !== null) {
      el.textContent = value;
    }
  }

  function showToast(message) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(window.__fbaToastTimer);
    window.__fbaToastTimer = setTimeout(function () {
      toast.hidden = true;
    }, 3600);
  }

  function toBengaliDigits(input) {
    const map = { "0": "০", "1": "১", "2": "২", "3": "৩", "4": "৪", "5": "৫", "6": "৬", "7": "৭", "8": "৮", "9": "৯" };
    return String(input).replace(/[0-9]/g, function (d) { return map[d] || d; });
  }

  function compareSemver(a, b) {
    const pa = String(a || "").replace(/^v/i, "").split(".").map(function (n) { return parseInt(n, 10) || 0; });
    const pb = String(b || "").replace(/^v/i, "").split(".").map(function (n) { return parseInt(n, 10) || 0; });
    const len = Math.max(pa.length, pb.length);
    for (let i = 0; i < len; i++) {
      const diff = (pa[i] || 0) - (pb[i] || 0);
      if (diff !== 0) return diff;
    }
    return 0;
  }

  function applyDownloadUrl(url) {
    const downloadBtn = document.getElementById("download-btn");
    if (!downloadBtn || !url) return;
    downloadBtn.setAttribute("href", url);
    if (url.startsWith("http://") || url.startsWith("https://")) {
      downloadBtn.removeAttribute("download");
      downloadBtn.setAttribute("target", "_blank");
      downloadBtn.setAttribute("rel", "noopener noreferrer");
    }
  }

  // মূল তথ্য সেট করা
  const versionName = cfg.versionName || "1.0";
  const versionCode = cfg.versionCode || 1;
  const versionLabel = "v" + versionName + " (কোড " + versionCode + ")";

  setText("nav-app-name", cfg.appName || "Fearless Science Academy");
  setText("footer-app-name", cfg.appName || "Fearless Science Academy");
  setText("footer-tagline", cfg.tagline || "ভয়হীন বিজ্ঞান ও গণিত শিক্ষার নির্ভরযোগ্য ঠিকানা");
  setText("hero-badge", cfg.badgeText || "অফিশিয়াল অ্যান্ড্রয়েড অ্যাপ");
  setText("meta-version", versionLabel);
  setText("meta-size", cfg.apkSize || "২৪.৫ MB");
  setText("meta-date", cfg.releaseDate || "ডিসেম্বর ২০২৬");
  setText("meta-android", cfg.minAndroid || "Android 7.0+");
  setText("btn-version", "v" + versionName);
  setText("preview-version-badge", "v" + versionName);
  setText("release-version-pill", "v" + versionName);
  setText("current-year", String(new Date().getFullYear()));

  // ডাউনলোড বাটন লিংক সেট করা
  const downloadBtn = document.getElementById("download-btn");
  if (downloadBtn && cfg.apkDownloadUrl) {
    applyDownloadUrl(cfg.apkDownloadUrl);
    downloadBtn.addEventListener("click", function () {
      showToast("ডাউনলোড শুরু হচ্ছে... ডাউনলোড শেষে ফাইলটি ওপেন করে ইনস্টল করুন।");
    });
  }

  // রিলিজ নোট তালিকা রেন্ডার করা
  function renderReleaseNotes(notes) {
    const releaseList = document.getElementById("release-notes-list");
    if (releaseList && Array.isArray(notes) && notes.length > 0) {
      releaseList.innerHTML = "";
      notes.forEach(function (note) {
        const li = document.createElement("li");
        li.textContent = note;
        releaseList.appendChild(li);
      });
    }
  }
  function renderVersionHistory(history) {
    const historyList = document.getElementById("version-history-list");
    if (!historyList || !Array.isArray(history)) return;
    historyList.innerHTML = "";
    history.forEach(function (item) {
      const box = document.createElement("div");
      box.className = "history-item";

      const top = document.createElement("div");
      top.className = "history-item-top";

      const ver = document.createElement("strong");
      ver.textContent = item.version || "";
      const dt = document.createElement("span");
      dt.textContent = item.date || "";
      top.appendChild(ver);
      top.appendChild(dt);

      const summary = document.createElement("p");
      summary.textContent = item.summary || "";

      box.appendChild(top);
      box.appendChild(summary);
      historyList.appendChild(box);
    });
  }

  // রিলিজ নোট ও হিস্ট্রি প্রাথমিকভাবে config.js থেকে রেন্ডার করা
  renderReleaseNotes(cfg.releaseNotes);
  renderVersionHistory(cfg.versionHistory);

  function fetchJsonNoStore(url) {
    return fetch(url, { cache: "no-store" })
      .then(function (res) { return res.ok ? res.json() : null; })
      .catch(function () { return null; });
  }

  function applySyncedRelease(manifest, latestApkRelease) {
    let activeVer = versionName;
    let activeCode = versionCode;
    let activeNotes = Array.isArray(cfg.releaseNotes) ? cfg.releaseNotes : null;
    let activeHistory = Array.isArray(cfg.versionHistory) ? cfg.versionHistory.slice() : [];
    let activeUrl = cfg.apkDownloadUrl;
    let activeSizeText = null;

    if (manifest && manifest.versionName) {
      const cmpManifest = compareSemver(manifest.versionName, activeVer);
      if (cmpManifest > 0 || (cmpManifest === 0 && (manifest.versionCode || 0) >= activeCode)) {
        activeVer = String(manifest.versionName);
        if (manifest.versionCode) activeCode = Number(manifest.versionCode);
        if (Array.isArray(manifest.releaseNotes) && manifest.releaseNotes.length > 0) {
          activeNotes = manifest.releaseNotes;
        }
        if (Array.isArray(manifest.versionHistory) && manifest.versionHistory.length > 0) {
          activeHistory = manifest.versionHistory.slice();
        }
        if (manifest.apkSize) activeSizeText = manifest.apkSize;
        if (manifest.releaseDate) setText("meta-date", manifest.releaseDate);
      }
    }

    if (latestApkRelease && latestApkRelease.release && latestApkRelease.asset) {
      const rel = latestApkRelease.release;
      const asset = latestApkRelease.asset;
      const relVer = String(rel.tag_name || "").replace(/^v/i, "");
      const cmpRelVsLocal = compareSemver(relVer, activeVer);

      if (cmpRelVsLocal >= 0) {
        if (asset.browser_download_url) {
          activeUrl = asset.browser_download_url;
        }
        if (typeof asset.size === "number" && asset.size > 0) {
          activeSizeText = toBengaliDigits((asset.size / (1024 * 1024)).toFixed(1)) + " MB";
        }
      }

      if (cmpRelVsLocal > 0) {
        activeVer = relVer;
        const buildMatch = typeof rel.body === "string"
          ? rel.body.match(/(?:Build|কোড|versionCode)\s*[:=]?\s*(\d+)/i)
          : null;
        activeCode = buildMatch ? Number(buildMatch[1]) : null;

        if (typeof rel.body === "string" && rel.body.trim().length > 0) {
          const parsedNotes = rel.body
            .split(/\r?\n/)
            .map(function (l) { return l.replace(/^[•\-*]\s*/, "").trim(); })
            .filter(function (l) {
              return l.length > 0 && !/^🚀/.test(l) && !/^(?:Build|কোড|versionCode)\s*[:=]/i.test(l);
            })
            .slice(0, 8);
          if (parsedNotes.length > 0) {
            activeNotes = parsedNotes;
          }
        }
      }
    }

    const finalLabel = activeCode ? "v" + activeVer + " (কোড " + toBengaliDigits(activeCode) + ")" : "v" + activeVer;
    setText("meta-version", finalLabel);
    setText("btn-version", "v" + activeVer);
    setText("preview-version-badge", "v" + activeVer);
    setText("release-version-pill", "v" + activeVer);
    if (activeSizeText) setText("meta-size", activeSizeText);
    if (activeUrl) applyDownloadUrl(activeUrl);
    if (activeNotes && activeNotes.length > 0) renderReleaseNotes(activeNotes);
    if (activeHistory.length > 0) renderVersionHistory(activeHistory);
  }

  // version.json ও GitHub Releases থেকে সর্বশেষ ভার্সন স্বয়ংক্রিয়ভাবে সিঙ্ক করা
  if (typeof fetch === "function") {
    const repo = cfg.githubRepo || "fairlessbiologyacademy/fearless-biology-apk";
    const localManifestPromise = fetchJsonNoStore("./version.json");
    const rawManifestPromise = fetchJsonNoStore(
      "https://raw.githubusercontent.com/" + repo + "/main/website/version.json?ts=" + Date.now()
    );
    const releasesPromise = fetchJsonNoStore(
      "https://api.github.com/repos/" + repo + "/releases?per_page=10"
    );

    Promise.all([localManifestPromise, rawManifestPromise, releasesPromise])
      .then(function (results) {
        const localManifest = results[0];
        const rawManifest = results[1];
        const releases = Array.isArray(results[2]) ? results[2] : [];

        // সবচেয়ে নতুন ম্যানিফেস্ট বেছে নেওয়া (raw GitHub অথবা লোকাল)
        let bestManifest = localManifest;
        if (rawManifest && rawManifest.versionName) {
          if (
            !bestManifest ||
            !bestManifest.versionName ||
            compareSemver(rawManifest.versionName, bestManifest.versionName) > 0 ||
            (compareSemver(rawManifest.versionName, bestManifest.versionName) === 0 &&
              (rawManifest.versionCode || 0) >= (bestManifest.versionCode || 0))
          ) {
            bestManifest = rawManifest;
          }
        }

        // এমন সর্বশেষ GitHub Release খোঁজা যেখানে .apk ফাইল রয়েছে
        let bestApkRelease = null;
        releases.forEach(function (rel) {
          if (!rel || rel.draft || !rel.tag_name) return;
          const apkAsset = Array.isArray(rel.assets)
            ? rel.assets.find(function (a) { return a && a.name && a.name.toLowerCase().endsWith(".apk"); })
            : null;
          if (!apkAsset || !apkAsset.browser_download_url) return;
          const relVer = String(rel.tag_name).replace(/^v/i, "");
          if (
            !bestApkRelease ||
            compareSemver(relVer, String(bestApkRelease.release.tag_name).replace(/^v/i, "")) > 0
          ) {
            bestApkRelease = { release: rel, asset: apkAsset };
          }
        });

        applySyncedRelease(bestManifest, bestApkRelease);
      })
      .catch(function () {
        // অফলাইন বা সীমাবদ্ধ নেটওয়ার্কে config.js এর তথ্যই দেখাবে
      });
  }

  // যোগাযোগ লিংক রেন্ডার করা
  const contactBox = document.getElementById("contact-links");
  if (contactBox && cfg.contact) {
    const items = [];
    if (cfg.contact.youtubeUrl) {
      items.push({ label: "YouTube চ্যানেল", href: cfg.contact.youtubeUrl });
    }
    if (cfg.contact.facebookUrl) {
      items.push({ label: "Facebook পেজ", href: cfg.contact.facebookUrl });
    }
    if (cfg.contact.whatsapp) {
      const wa = cfg.contact.whatsapp.startsWith("http")
        ? cfg.contact.whatsapp
        : "https://wa.me/" + cfg.contact.whatsapp.replace(/[^0-9]/g, "");
      items.push({ label: "WhatsApp", href: wa });
    }
    if (cfg.contact.email) {
      items.push({ label: "ইমেইল", href: "mailto:" + cfg.contact.email });
    }

    items.forEach(function (linkItem) {
      const a = document.createElement("a");
      a.className = "footer-link";
      a.href = linkItem.href;
      if (linkItem.href.startsWith("http")) {
        a.target = "_blank";
        a.rel = "noopener noreferrer";
      }
      a.textContent = linkItem.label;
      contactBox.appendChild(a);
    });
  }

  // শেয়ার বাটন
  const shareBtn = document.getElementById("share-btn");
  if (shareBtn) {
    shareBtn.addEventListener("click", async function () {
      const url = window.location.href;
      if (navigator.share) {
        try {
          await navigator.share({
            title: cfg.appName || "Fearless Science Academy",
            text: "Fearless Science Academy অফিশিয়াল অ্যান্ড্রয়েড অ্যাপ ডাউনলোড করুন:",
            url: url
          });
          return;
        } catch (err) {
          // ইউজার বাতিল করলে ক্লিপবোর্ড ফলব্যাক চলবে
        }
      }

      if (navigator.clipboard && navigator.clipboard.writeText) {
        try {
          await navigator.clipboard.writeText(url);
          showToast("ওয়েবসাইটের লিংক কপি করা হয়েছে!");
          return;
        } catch (err) {
          // ব্রাউজার অনুমতি না দিলে নিচের মেসেজ দেখাবে
        }
      }
      showToast("লিংকটি শেয়ার করতে ব্রাউজারের অ্যাড্রেস বার থেকে কপি করুন।");
    });
  }
})();
