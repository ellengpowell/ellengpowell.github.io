/*
 * Publications list, loaded live from ORCID.
 *
 * The page already contains a copy of the list (so it shows even if ORCID is
 * down or JavaScript is off). When the page loads, this script fetches the
 * current list from ORCID and replaces that copy. To change what appears here,
 * edit your ORCID record (https://orcid.org) rather than this file.
 */
(function () {
  "use strict";

  var ORCID = "0000-0002-1066-0681";
  var API = "https://pub.orcid.org/v3.0/" + ORCID;
  var SELF = /^ellen\s+(g\.?\s+)?powell$/i; // how my own name appears in author lists
  var MAX_COAUTHORS_SHOWN = 6;

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  // Escape, then turn simple TeX like $q=4$ into italics.
  function fmtTitle(t) {
    return esc(t).replace(/\$([^$]+)\$/g, "<i>$1</i>");
  }

  function parseIds(list) {
    var out = { doi: null, arxiv: null };
    (list || []).forEach(function (pair) {
      var type = String(pair[0] || "").toLowerCase();
      var val = String(pair[1] || "").trim();
      if (!val) return;
      var m;
      if (type === "doi") {
        var v = val.replace(/^https?:\/\/(dx\.)?doi\.org\//i, "").replace(/^doi:\s*/i, "");
        if ((m = v.match(/^10\.48550\/arxiv\.(.+)$/i))) { out.arxiv = out.arxiv || m[1]; }
        else { out.doi = out.doi || v; }
      } else if (type === "arxiv") {
        out.arxiv = out.arxiv || val.replace(/^arxiv:\s*/i, "");
      } else if (type === "uri" && (m = val.match(/arxiv\.org\/abs\/([^\s?#]+)/i))) {
        out.arxiv = out.arxiv || m[1];
      }
    });
    return out;
  }

  // Raw entry: {ids: [[type, value], ...], title, year, type, journal, authors: [...], url}
  function normalize(raw) {
    var ids = parseIds(raw.ids);
    var seen = {};
    var coauthors = [];
    (raw.authors || []).forEach(function (a) {
      var name = String(a || "").replace(/\s+/g, " ").trim();
      if (!name || SELF.test(name) || seen[name.toLowerCase()]) return;
      seen[name.toLowerCase()] = true;
      coauthors.push(name);
    });

    var links = [];
    if (ids.doi) {
      links.push({
        label: raw.type === "book" ? "publisher" : raw.type === "journal-article" ? "journal" : "DOI",
        href: "https://doi.org/" + ids.doi
      });
    }
    if (ids.arxiv) links.push({ label: "arXiv", href: "https://arxiv.org/abs/" + ids.arxiv });
    if (!links.length && raw.url && /^https?:\/\//i.test(raw.url)) {
      links.push({ label: /\.pdf($|\?)/i.test(raw.url) ? "pdf" : "link", href: raw.url });
    }

    var venue = String(raw.journal || "").trim();
    if (!venue && (raw.type === "preprint" || (ids.arxiv && !ids.doi))) venue = "Preprint";

    return {
      title: String(raw.title || "Untitled").trim(),
      year: parseInt(raw.year, 10) || 0,
      type: raw.type || "other",
      venue: venue,
      coauthors: coauthors,
      links: links
    };
  }

  function fmtCoauthors(names) {
    if (!names.length) return "";
    var shown = names.slice(0, MAX_COAUTHORS_SHOWN);
    var extra = names.length - shown.length;
    var list;
    if (extra > 0) list = shown.join(", ") + " and " + extra + " others";
    else if (shown.length === 1) list = shown[0];
    else list = shown.slice(0, -1).join(", ") + " and " + shown[shown.length - 1];
    return "with " + list;
  }

  function renderItem(e) {
    var meta = [];
    if (e.venue) meta.push('<span class="pub-venue">' + esc(e.venue) + "</span>");
    if (e.year) meta.push('<span class="pub-year">' + e.year + "</span>");
    var links = e.links.map(function (l) {
      return '<a href="' + esc(l.href) + '">' + esc(l.label) + "</a>";
    }).join("");
    return '<li class="pub">' +
      '<span class="pub-title">' + fmtTitle(e.title) + "</span>" +
      (e.coauthors.length ? '<span class="pub-authors">' + esc(fmtCoauthors(e.coauthors)) + "</span>" : "") +
      '<span class="pub-meta">' + meta.join(", ") +
      (links ? '<span class="pub-links">' + links + "</span>" : "") + "</span>" +
      "</li>";
  }

  function render(rawEntries) {
    var entries = rawEntries.map(normalize).sort(function (a, b) {
      return (b.year - a.year) || a.title.localeCompare(b.title);
    });
    var sections = [
      { title: "Books and lecture notes", test: function (e) { return e.type === "book"; } },
      { title: "Papers and preprints", test: function (e) { return e.type !== "book" && e.type !== "magazine-article"; } },
      { title: "Expository articles", test: function (e) { return e.type === "magazine-article"; } }
    ];
    return sections.map(function (s) {
      var items = entries.filter(s.test);
      if (!items.length) return "";
      return "<h3>" + s.title + '</h3>\n<ol class="pubs">\n' +
        items.map(renderItem).join("\n") + "\n</ol>";
    }).join("\n");
  }

  function getJSON(url) {
    return fetch(url, { headers: { Accept: "application/json" } }).then(function (r) {
      if (!r.ok) throw new Error("ORCID request failed (" + r.status + ")");
      return r.json();
    });
  }

  function loadFromOrcid() {
    return getJSON(API + "/works").then(function (works) {
      // ORCID groups duplicate records of the same work; keep one per group.
      var groups = (works.group || []).map(function (g) {
        var sums = g["work-summary"] || [];
        var best = sums.reduce(function (a, b) {
          return (+b["display-index"] > +a["display-index"]) ? b : a;
        }, sums[0]);
        var ids = ((g["external-ids"] || {})["external-id"] || []).map(function (x) {
          return [x["external-id-type"], x["external-id-value"]];
        });
        return { summary: best, ids: ids };
      }).filter(function (g) { return g.summary; });

      var putCodes = groups.map(function (g) { return g.summary["put-code"]; });
      var batches = [];
      for (var i = 0; i < putCodes.length; i += 50) {
        batches.push(getJSON(API + "/works/" + putCodes.slice(i, i + 50).join(",")));
      }
      return Promise.all(batches).then(function (results) {
        var byCode = {};
        results.forEach(function (res) {
          (res.bulk || []).forEach(function (b) { if (b.work) byCode[b.work["put-code"]] = b.work; });
        });
        return groups.map(function (g) {
          var s = g.summary;
          var w = byCode[s["put-code"]] || s;
          var pd = w["publication-date"] || s["publication-date"] || {};
          var contributors = ((w.contributors || {}).contributor) || [];
          return {
            ids: g.ids,
            title: (w.title && w.title.title && w.title.title.value) || "",
            year: pd.year && pd.year.value,
            type: w.type || s.type,
            journal: (w["journal-title"] && w["journal-title"].value) ||
                     (s["journal-title"] && s["journal-title"].value) || "",
            authors: contributors.map(function (c) {
              return (c["credit-name"] && c["credit-name"].value) || "";
            }),
            url: w.url && w.url.value
          };
        });
      });
    });
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { render: render, normalize: normalize };
    return;
  }

  var container = document.getElementById("publications");
  if (!container || !window.fetch) return;
  loadFromOrcid().then(function (raw) {
    if (raw.length) {
      container.innerHTML = render(raw);
      container.setAttribute("data-source", "orcid-live");
    }
  }).catch(function (err) {
    // Keep the copy already on the page.
    if (window.console) console.warn("[publications] Using saved list:", err);
  });
})();
