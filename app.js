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

  setText("nav-app-name", cfg.appName || "Fearless Biology Academy");
  setText("footer-app-name", cfg.appName || "Fearless Biology Academy");
  setText("footer-tagline", cfg.tagline || "ভয়হীন জীববিজ্ঞান শিক্ষার নির্ভরযোগ্য ঠিকানা");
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
  renderReleaseNotes(cfg.releaseNotes);

  // GitHub Releases থেকে সর্বশেষ ভার্সন স্বয়ংক্রিয়ভাবে সিঙ্ক করা
  if (cfg.githubRepo && typeof fetch === "function") {
    fetch("https://api.github.com/repos/" + cfg.githubRepo + "/releases/latest", { cache: "no-store" })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (rel) {
        if (!rel || !rel.tag_name) return;
        const remoteVer = String(rel.tag_name).replace(/^v/i, "");
        const cmp = compareSemver(remoteVer, versionName);
        if (cmp < 0) return;

        const apkAsset = Array.isArray(rel.assets)
          ? rel.assets.find(function (a) { return a && a.name && a.name.toLowerCase().endsWith(".apk"); })
          : null;

        if (apkAsset && apkAsset.browser_download_url) {
          applyDownloadUrl(apkAsset.browser_download_url);
        }
        if (apkAsset && typeof apkAsset.size === "number" && apkAsset.size > 0) {
          const mb = (apkAsset.size / (1024 * 1024)).toFixed(1);
          setText("meta-size", toBengaliDigits(mb) + " MB");
        }
        if (cmp > 0) {
          const buildMatch = typeof rel.body === "string"
            ? rel.body.match(/(?:Build|কোড|versionCode)\s*[:=]?\s*(\d+)/i)
            : null;
          const remoteLabel = buildMatch
            ? "v" + remoteVer + " (কোড " + buildMatch[1] + ")"
            : "v" + remoteVer;
          setText("meta-version", remoteLabel);
          setText("btn-version", "v" + remoteVer);
          setText("preview-version-badge", "v" + remoteVer);
          setText("release-version-pill", "v" + remoteVer);

          if (typeof rel.body === "string" && rel.body.trim().length > 0) {
            const lines = rel.body
              .split(/\r?\n/)
              .map(function (l) { return l.replace(/^[•\-*]\s*/, "").trim(); })
              .filter(function (l) { return l.length > 0 && !/^🚀/.test(l); })
              .slice(0, 8);
            if (lines.length > 0) {
              renderReleaseNotes(lines);
            }
          }
        }
      })
      .catch(function () {
        // অফলাইন বা সীমাবদ্ধ নেটওয়ার্কে config.js এর তথ্যই দেখাবে
      });
  }

  // ভার্সন হিস্ট্রি রেন্ডার করা
  const historyList = document.getElementById("version-history-list");
  if (historyList && Array.isArray(cfg.versionHistory)) {
    historyList.innerHTML = "";
    cfg.versionHistory.forEach(function (item) {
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
            title: cfg.appName || "Fearless Biology Academy",
            text: "Fearless Biology Academy অফিশিয়াল অ্যান্ড্রয়েড অ্যাপ ডাউনলোড করুন:",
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
