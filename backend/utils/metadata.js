

import dns from "node:dns/promises";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import ipaddr from "ipaddr.js";
import * as cheerio from "cheerio";

const MAX_HTML_SIZE = 5 * 1024 * 1024;
const MAX_REDIRECTS = 3;
const TIMEOUT_MS = 15000;

function isPublicAddress(address) {
  if (typeof address !== "string" || !net.isIP(address)) {
    return false;
  }

  try {
    let parsed = ipaddr.parse(address);

    if (
      parsed.kind() === "ipv6" &&
      parsed.isIPv4MappedAddress()
    ) {
      parsed = parsed.toIPv4Address();
    }

    return parsed.range() === "unicast";
  } catch {
    return false;
  }
}

async function resolvePublicHost(hostname) {
  const host = hostname.toLowerCase().replace(/\.$/, "");

  if (
    !host ||
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    throw new Error("Private or local addresses are not allowed.");
  }

  if (net.isIP(host)) {
    if (!isPublicAddress(host)) {
      throw new Error("Private or reserved IP addresses are blocked.");
    }

    return {
      address: host,
      family: net.isIP(host)
    };
  }

  let records;

  try {
    records = await dns.lookup(host, {
      all: true,
      verbatim: true
    });
  } catch {
    throw new Error("Unable to resolve website hostname. Check the URL.");
  }

  if (!Array.isArray(records) || records.length === 0) {
    throw new Error("No IP addresses were returned for this website.");
  }

  for (const record of records) {
    if (!record?.address || !isPublicAddress(record.address)) {
      throw new Error("Private or reserved network addresses are blocked.");
    }
  }

  records.sort((a, b) => a.family - b.family);

  return records[0];
}

function requestHtml(url, resolvedAddress) {
  return new Promise((resolve, reject) => {
    const client = url.protocol === "https:" ? https : http;

    const request = client.request(
      url,
      {
        method: "GET",
        headers: {
          "User-Agent": "SmartSnip-MetadataBot/1.0",
          Accept: "text/html,application/xhtml+xml",
          "Accept-Encoding": "identity"
        },
        timeout: TIMEOUT_MS,

        lookup: (hostname, options, callback) => {
          const result = {
            address: resolvedAddress.address,
            family: resolvedAddress.family
          };

          if (options?.all) {
            callback(null, [result]);
          } else {
            callback(null, result.address, result.family);
          }
        }
      },
      (response) => {
        const status = response.statusCode || 0;

        if ([301, 302, 303, 307, 308].includes(status)) {
          const location = response.headers.location;
          response.resume();

          resolve({
            redirect: location || null
          });

          return;
        }

        if (status < 200 || status >= 300) {
          response.resume();
          reject(new Error(`Website returned HTTP ${status}.`));
          return;
        }

        const contentType = response.headers["content-type"] || "";

        if (!/text\/html|application\/xhtml\+xml/i.test(contentType)) {
          response.resume();
          reject(new Error("The URL does not return an HTML webpage."));
          return;
        }

        const chunks = [];
        let totalSize = 0;

        response.on("data", (chunk) => {
          totalSize += chunk.length;

          if (totalSize > MAX_HTML_SIZE) {
            request.destroy(
              new Error("Webpage exceeds the 5 MB processing limit.")
            );
            return;
          }

          chunks.push(chunk);
        });

        response.on("end", () => {
          resolve({
            html: Buffer.concat(chunks).toString("utf8")
          });
        });

        response.on("error", reject);
      }
    );

    request.on("timeout", () => {
      request.destroy(new Error("Website request timed out."));
    });

    request.on("error", reject);
    request.end();
  });
}

async function fetchSafeHtml(url, redirects = 0) {
  if (redirects > MAX_REDIRECTS) {
    throw new Error("Too many webpage redirects.");
  }

  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    (url.port && !["80", "443"].includes(url.port))
  ) {
    throw new Error("Unsupported or unsafe URL.");
  }

  const resolvedAddress = await resolvePublicHost(url.hostname);

  const result = await requestHtml(url, resolvedAddress);

  if (result.redirect) {
    return fetchSafeHtml(
      new URL(result.redirect, url),
      redirects + 1
    );
  }

  return {
    html: result.html,
    finalUrl: url.href
  };
}

function firstMeta($, selectors) {
  for (const selector of selectors) {
    const value = $(selector).first().attr("content")?.trim();

    if (value) return value;
  }

  return "";
}

function classifyPage(text) {
  const value = text.toLowerCase();

  const rules = [
    [
      "Artificial Intelligence",
      [
        "artificial intelligence",
        "machine learning",
        "neural network",
        "deep learning",
        "llm",
        "generative ai"
      ]
    ],
    [
      "Programming",
      [
        "javascript",
        "python",
        "programming",
        "software development",
        "react",
        "node.js",
        "algorithm",
        "source code"
      ]
    ],
    [
      "Science",
      [
        "scientific",
        "physics",
        "chemistry",
        "biology",
        "experiment",
        "research paper"
      ]
    ],
    [
      "Business",
      [
        "business",
        "market",
        "revenue",
        "startup",
        "company",
        "finance"
      ]
    ],
    [
      "Research",
      [
        "research",
        "study",
        "journal",
        "abstract",
        "methodology",
        "publication"
      ]
    ],
    [
      "Technology",
      [
        "technology",
        "computer",
        "internet",
        "digital",
        "software",
        "hardware"
      ]
    ]
  ];

  for (const [category, terms] of rules) {
    if (terms.some((term) => value.includes(term))) {
      return category;
    }
  }

  return "Other";
}

export async function getPageMetadata(inputUrl) {
  if (typeof inputUrl !== "string" || !inputUrl.trim()) {
    throw new Error("A valid webpage URL is required.");
  }

  let url;

  try {
    url = new URL(inputUrl.trim());
  } catch {
    throw new Error("Please enter a valid URL.");
  }

  if (!["http:", "https:"].includes(url.protocol)) {
    throw new Error("Only HTTP and HTTPS URLs are supported.");
  }

  const { html, finalUrl } = await fetchSafeHtml(url);

  const $ = cheerio.load(html);

  const pageTitle =
    firstMeta($, [
      'meta[property="og:title"]',
      'meta[name="twitter:title"]'
    ]) ||
    $("title").first().text().trim();

  const description = firstMeta($, [
    'meta[name="description"]',
    'meta[property="og:description"]',
    'meta[name="twitter:description"]'
  ]);

  const image = firstMeta($, [
    'meta[property="og:image"]',
    'meta[name="twitter:image"]'
  ]);

  const author = firstMeta($, [
    'meta[name="author"]',
    'meta[property="article:author"]',
    'meta[name="byl"]'
  ]);

  const publishedAt = firstMeta($, [
    'meta[property="article:published_time"]',
    'meta[name="date"]',
    'meta[name="pubdate"]',
    'meta[property="og:published_time"]'
  ]);

  const keywordString = firstMeta($, [
    'meta[name="keywords"]'
  ]);

  const keywords = [
    ...new Set(
      keywordString
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean)
    )
  ].slice(0, 10);

  // Remove unnecessary webpage elements.
  $(
    "script, style, noscript, svg, nav, footer, header, aside, form, iframe"
  ).remove();

  const articleRoot = $("article").first().length
    ? $("article").first()
    : $("main").first().length
      ? $("main").first()
      : $("body");

  const extractedText = articleRoot
    .text()
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 12000);

  const suggestedContent = (
    description || extractedText
  ).slice(0, 4000);

  const combinedText = [
    pageTitle,
    description,
    keywords.join(" "),
    extractedText.slice(0, 3000)
  ].join(" ");

  const category = classifyPage(combinedText);

  const tags = keywords.length
    ? keywords
    : [
        ...new Set(
          combinedText.toLowerCase().match(
            /\b[a-z][a-z0-9-]{3,}\b/g
          ) || []
        )
      ]
        .filter(
          (word) =>
            ![
              "this",
              "that",
              "with",
              "from",
              "which",
              "have",
              "were",
              "their",
              "about",
              "there"
            ].includes(word)
        )
        .slice(0, 5);

  const wordCount = extractedText
    ? extractedText.split(/\s+/).length
    : 0;

  const finalDomain = new URL(finalUrl)
    .hostname
    .replace(/^www\./, "");

  let absoluteImage = "";

  try {
    if (image) {
      absoluteImage = new URL(image, finalUrl).href;
    }
  } catch {
    absoluteImage = "";
  }

  return {
    pageTitle: pageTitle.slice(0, 300),
    domain: finalDomain.slice(0, 255),
    description: description.slice(0, 1000),
    author: author.slice(0, 200),
    publishedAt: publishedAt.slice(0, 100),
    image: absoluteImage,
    keywords,
    extractedText,
    suggestedContent,
    category,
    tags,
    readingTime: wordCount
      ? Math.max(1, Math.ceil(wordCount / 200))
      : 0,
    finalUrl
  };
}
