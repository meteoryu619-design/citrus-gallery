const categoryTabs = document.querySelector("#categoryTabs");
const subtagTabs = document.querySelector("#subtagTabs");
const gallery = document.querySelector("#gallery");
const resultCount = document.querySelector("#resultCount");
const galleryMode = document.querySelector("#galleryMode");
const emptyState = document.querySelector("#emptyState");

const collectionModal = document.querySelector("#collectionModal");
const collectionTitle = document.querySelector("#collectionTitle");
const collectionDescription = document.querySelector("#collectionDescription");
const collectionMeta = document.querySelector("#collectionMeta");
const collectionTags = document.querySelector("#collectionTags");
const collectionImages = document.querySelector("#collectionImages");

const lightbox = document.querySelector("#lightbox");
const lightboxImage = document.querySelector("#lightboxImage");
const lightboxTitle = document.querySelector("#lightboxTitle");
const lightboxDate = document.querySelector("#lightboxDate");
const lightboxDescription = document.querySelector("#lightboxDescription");
const lightboxTags = document.querySelector("#lightboxTags");
const downloadSingleButton = document.querySelector("#downloadSingle");
const downloadAllButton = document.querySelector(".download-actions .download-button.primary");
const prevButton = document.querySelector("#prevWork");
const nextButton = document.querySelector("#nextWork");
const IMAGE_BATCH_SIZE = window.matchMedia("(max-width: 720px)").matches ? 12 : 20;

const pinnedCollectionIds = ["official-artbook-wedding", "citrus-afterword-clean", "meteoryu-colorized"];

// 首页按原图清晰度和系列完整度手动编排，桌面端每行三组。
const recommendedCollectionIds = [
  "citrus-1-10", "citrus-plus-1-6", "citrus-pinjie",
  "citrus-serialization-art", "leaflet-covers", "anime-limited-cover-promo",
  "citrus-anime-backgrounds", "vertical-wallpaper-01", "vertical-wallpaper-02",
  "citrus-afterword", "daily-afterword-01", "daily-afterword-02",
  "saburouta-twitter-originals", "citrus-birthdays", "mei-birthday-0913",
  "daily-sugar-01", "daily-sugar-02", "daily-sugar-03",
  "daily-sugar-04", "daily-sugar-05", "daily-sugar-06",
  "daily-sugar-07", "daily-sugar-08", "bonus-booklet-01",
  "mei-yuzu-daily", "meimei", "nene-gallery",
  "line-manga-promo",
];

const categories = [
  { id: "All", label: "全部", english: "All", icon: "▦" },
  { id: "Cover", label: "封面", english: "Cover", icon: "▰" },
  { id: "Collage", label: "拼接图", english: "Collage", icon: "▧" },
  { id: "Wallpaper", label: "壁纸", english: "Wallpaper", icon: "▱" },
  { id: "Daily", label: "日常番外", english: "Daily", icon: "✿" },
  { id: "Collection", label: "收集图集", english: "Collection", icon: "▣" },
];

const subtags = {
  Cover: ["Citrus", "Citrus+", "单面封面", "单画封面", "特装版", "特典封面", "杂志封面", "周年纪念"],
  Collage: ["对视", "拥抱", "亲吻", "牵手", "依靠", "背影", "并肩"],
  Wallpaper: ["竖屏", "横屏", "锁屏", "桌面", "高清", "4K"],
  Daily: ["校园", "日常", "番外", "约会", "家庭", "夏天", "节日"],
  Collection: ["官方插图", "杂志图", "宣传图", "稀有图", "网络整理"],
};

let collections = [];
let visibleCollections = [];
let activeCategory = "All";
let activeSubtag = "全部";
let activeCollection = null;
let activeImageIndex = 0;
let visibleCollectionImageCount = IMAGE_BATCH_SIZE;
let collectionDownloadInProgress = false;
const pendingImageDownloads = new Map();
let galleryLoaded = false;
let galleryLoading = false;
let collectionOpener = null;
let imageOpener = null;

async function initGallery() {
  if (galleryLoading) return;
  galleryLoading = true;
  renderCategories();
  prepareDownloadAllButton();

  try {
    const rawCollections = await fetchResource("data/collections.json", "json");
    collections = rawCollections.map(normalizeCollection);
    galleryLoaded = true;
    renderSubtags();
    renderGallery();
  } catch (error) {
    gallery.innerHTML = `
      <p class="load-error">
        图集暂时无法加载，请检查网络连接后重试。
        <button type="button" data-retry-gallery>重新加载</button>
      </p>
    `;
    emptyState.hidden = true;
    console.error(error);
  } finally {
    galleryLoading = false;
  }
}

function renderCategories() {
  categoryTabs.innerHTML = categories
    .map(
      (category) => `
        <button class="category-button${category.id === activeCategory ? " is-active" : ""}" type="button" data-category="${category.id}">
          <span class="category-icon" aria-hidden="true">${escapeHtml(category.icon)}</span>
          <span class="category-copy">
            <strong>${escapeHtml(category.label)}</strong>
            <small>${escapeHtml(category.english)}</small>
          </span>
        </button>
      `,
    )
    .join("");
}

function renderSubtags() {
  const tags =
    activeCategory === "All"
      ? [...new Set(Object.values(subtags).flat())]
      : subtags[activeCategory] || [];

  subtagTabs.innerHTML = ["全部", ...tags]
    .map(
      (tag) => `
        <button class="subtag-button${tag === activeSubtag ? " is-active" : ""}" type="button" data-subtag="${escapeHtml(tag)}">
          ${escapeHtml(tag)}
        </button>
      `,
    )
    .join("");
}

function renderGallery() {
  if (!galleryLoaded) return;
  visibleCollections = collections
    .filter((collection) => {
      const categoryMatch = matchesActiveCategory(collection);
      const tagMatch =
        activeSubtag === "全部" || matchesCollectionText(collection, activeSubtag);
      return categoryMatch && tagMatch;
    })
    .sort(sortCollections);

  gallery.innerHTML = visibleCollections.map(renderCollectionCard).join("");
  updateCollectionDownloadButtons();
  resultCount.textContent = `${visibleCollections.length} 个图集`;
  galleryMode.textContent =
    activeCategory === "All"
      ? "精选图集 · 主题推荐"
      : `${getCategoryLabel(activeCategory)} · ${activeSubtag === "全部" ? "全部标签" : activeSubtag}`;
  emptyState.hidden = visibleCollections.length > 0;
}

function getHomeRank(collection) {
  const pinnedIndex = pinnedCollectionIds.indexOf(collection.id);
  if (pinnedIndex !== -1) return pinnedIndex - pinnedCollectionIds.length;
  if (collection.featured) return 0;
  if (collection.id === "past-gallery-master") return Infinity;

  const index = recommendedCollectionIds.indexOf(collection.id);
  return index === -1 ? recommendedCollectionIds.length + 1 : index + 1;
}

function sortCollections(a, b) {
  if (activeCategory === "All") {
    const rankDifference = getHomeRank(a) - getHomeRank(b);
    if (rankDifference) return rankDifference;
  }

  return new Date(b.updatedAt) - new Date(a.updatedAt);
}

function renderCollectionCard(collection, index) {
  const cover = collection.cover || collection.coverImage || collection.images?.[0]?.thumb || collection.images?.[0]?.src || "";
  const coverThumb = getImageThumb(cover);
  if (!cover) console.warn("封面加载失败", collection.id, cover);
  const tags = (collection.tags || [])
    .map((tag) => `<span class="tag-chip">${escapeHtml(tag)}</span>`)
    .join("");

  return `
    <article class="collection-card">
      <button class="collection-cover" type="button" data-cover-id="${escapeAttribute(collection.id)}" data-collection-index="${index}" aria-label="查看 ${escapeHtml(collection.title)}">
        ${
          cover
            ? `<img src="${escapeAttribute(coverThumb)}" alt="${escapeAttribute(collection.title)}" loading="lazy" decoding="async" fetchpriority="low" data-cover-id="${escapeAttribute(collection.id)}" data-cover-path="${escapeAttribute(coverThumb)}" data-cover-original="${escapeAttribute(cover)}" onerror="if (!this.dataset.originalTried && this.dataset.coverOriginal !== this.src) { this.dataset.originalTried = 'true'; this.src = this.dataset.coverOriginal; } else { this.hidden = true; this.nextElementSibling.hidden = false; console.warn('封面加载失败：路径错误', this.dataset.coverId, this.dataset.coverPath); }">`
            : ""
        }
        <span class="cover-fallback"${cover ? " hidden" : ""}>封面加载失败：路径错误</span>
        ${collection.featured ? '<span class="featured-badge">精选</span>' : ""}
      </button>
      <div class="collection-body">
        <div class="collection-card-top">
          <span>${escapeHtml(getCategoryLabel(collection.category))}</span>
          <time datetime="${escapeAttribute(collection.updatedAt)}">${escapeHtml(formatDate(collection.updatedAt))}</time>
        </div>
        <h3>${escapeHtml(collection.title)}</h3>
        <p>${escapeHtml(collection.description)}</p>
        <div class="collection-card-tags">${tags}</div>
        <div class="collection-card-footer">
          <span>${Number(collection.count || collection.images?.length || 0)} 张图片</span>
          <div class="card-actions">
            <button type="button" data-collection-index="${index}">查看图集</button>
            <button class="secondary-action" type="button" data-download-collection-index="${index}">下载图集</button>
          </div>
        </div>
      </div>
    </article>
  `;
}

function normalizeCollection(collection) {
  const images = (collection.images || []).map(normalizeImage);
  const cover = collection.cover || collection.coverImage || images[0]?.thumb || images[0]?.src || "";
  const searchableText = [
    collection.title,
    collection.id,
    cover,
    ...images.flatMap((image) => [image.thumb, image.src]),
  ]
    .join(" ")
    .toLowerCase();
  const tags = [...(collection.tags || [])];

  appendTagIfMatched(tags, searchableText, "citrus+", "Citrus+");
  appendTagIfMatched(tags, searchableText, "citrus", "Citrus");
  appendTagIfMatched(tags, searchableText, "拼接", "拼接图");
  appendTagIfMatched(tags, searchableText, "封面", "单面封面");
  appendTagIfMatched(tags, searchableText, "特典", "特典封面");
  appendTagIfMatched(tags, searchableText, "壁纸", "壁纸");
  appendTagIfMatched(tags, searchableText, "竖屏", "竖屏");
  appendTagIfMatched(tags, searchableText, "横屏", "横屏");

  return {
    ...collection,
    cover,
    images,
    category: collection.category || inferCategory(searchableText),
    tags: [...new Set(tags)],
    count: collection.count || images.length || 0,
    updatedAt: collection.updatedAt || collection.date || "",
  };
}

function normalizeImage(image) {
  if (typeof image === "string") {
    return { thumb: image, src: image };
  }

  const src = image?.src || image?.original || image?.thumb || "";
  return {
    ...image,
    thumb: image?.thumb || src,
    src,
  };
}

function appendTagIfMatched(tags, text, keyword, tag) {
  if (text.includes(keyword) && !tags.includes(tag)) tags.push(tag);
}

function inferCategory(text) {
  if (text.includes("拼接")) return "Collage";
  if (text.includes("封面")) return "Cover";
  if (text.includes("壁纸")) return "Wallpaper";
  if (text.includes("番外") || text.includes("日常")) return "Daily";
  return "Collection";
}

function getSearchableText(collection) {
  return [
    collection.title,
    collection.id,
    collection.cover,
    collection.coverImage,
    ...(collection.tags || []),
    ...(collection.images || []).flatMap((image) => [image.thumb, image.src]),
  ]
    .join(" ")
    .toLowerCase();
}

function matchesCollectionText(collection, keyword) {
  if (!keyword || keyword === "全部") return true;
  const tags = collection.tags || [];
  if (tags.includes(keyword)) return true;

  const text = getSearchableText(collection);
  const normalizedKeyword = keyword.toLowerCase();
  if (text.includes(normalizedKeyword)) return true;

  const aliases = {
    拼接图: ["拼接"],
    特典封面: ["特典"],
    单行本封面: ["单行本"],
    单面封面: ["单行本", "封面"],
    封面: ["封面"],
  };

  return (aliases[keyword] || []).some((alias) => text.includes(alias.toLowerCase()));
}

function matchesActiveCategory(collection) {
  if (activeCategory === "All") return true;
  if (collection.category === activeCategory) return true;

  const text = getSearchableText(collection);
  const tags = collection.tags || [];

  const categoryMatchers = {
    Cover: () =>
      tags.some((tag) => ["单行本封面", "单面封面", "单画封面", "特典封面", "杂志封面"].includes(tag)) ||
      text.includes("封面") ||
      text.includes("单行本") ||
      text.includes("特典"),
    Collage: () => tags.includes("拼接图") || text.includes("拼接"),
    Wallpaper: () => tags.includes("壁纸") || text.includes("壁纸") || text.includes("竖屏") || text.includes("横屏"),
    Daily: () => tags.some((tag) => ["日常", "番外", "校园", "约会"].includes(tag)) || text.includes("日常") || text.includes("番外"),
    Collection: () =>
      tags.some((tag) => ["官方插图", "杂志图", "宣传图", "稀有图", "网络整理"].includes(tag)) ||
      text.includes("官方") ||
      text.includes("杂志") ||
      text.includes("宣传") ||
      text.includes("稀有"),
  };

  return categoryMatchers[activeCategory]?.() || false;
}

function openCollection(index) {
  activeCollection = visibleCollections[index];
  if (!activeCollection) return;
  collectionOpener = document.activeElement;
  visibleCollectionImageCount = IMAGE_BATCH_SIZE;

  collectionTitle.textContent = activeCollection.title;
  collectionDescription.textContent = activeCollection.description || "";
  collectionMeta.textContent = `${getCategoryLabel(activeCollection.category)} · ${formatDate(activeCollection.updatedAt)} · ${activeCollection.count || activeCollection.images?.length || 0} 张图片`;
  collectionTags.innerHTML = (activeCollection.tags || [])
    .map((tag) => `<span class="tag-chip">${escapeHtml(tag)}</span>`)
    .join("");
  renderCollectionImages();

  collectionModal.classList.add("is-open");
  collectionModal.setAttribute("aria-hidden", "false");
  document.body.classList.add("has-lightbox");
  collectionModal.querySelector(".collection-panel").scrollTop = 0;
  collectionModal.querySelector("[data-close-collection]").focus();
  updateCollectionDownloadButtons();
}

function renderCollectionImages(reset = true) {
  const images = activeCollection?.images || [];
  const startIndex = reset ? 0 : collectionImages.querySelectorAll(".collection-image-item").length;
  const visibleImages = images.slice(startIndex, visibleCollectionImageCount);
  const hasMore = visibleCollectionImageCount < images.length;

  const markup = visibleImages
    .map(
      (image, offset) => {
        const index = startIndex + offset;
        return `
        <div class="collection-image-item">
          <button class="collection-image-button" type="button" data-image-index="${index}" aria-label="查看第 ${index + 1} 张图片">
            <img src="${escapeAttribute(getImageThumb(image))}" alt="${escapeAttribute(`${activeCollection.title} ${index + 1}`)}" loading="lazy" decoding="async" fetchpriority="low">
          </button>
          <button class="image-download-button" type="button" data-download-image-index="${index}">下载</button>
        </div>
      `;
      },
    )
    .join("") +
    (hasMore
      ? `<button class="load-more-images" type="button" data-load-more-images>加载更多</button>`
      : "");

  if (reset) {
    collectionImages.innerHTML = markup;
  } else {
    collectionImages.querySelector("[data-load-more-images]")?.remove();
    collectionImages.insertAdjacentHTML("beforeend", markup);
  }
}

function retryThumbnail(button) {
  const image = activeCollection.images[Number(button.dataset.imageIndex)];
  const url = new URL(getImageThumb(image), document.baseURI);
  url.searchParams.set("retry", Date.now());
  button.querySelector("img").src = url.href;
}

// 图片的 error 事件不冒泡，捕获阶段也能处理「加载更多」追加的图片。
collectionImages.addEventListener("error", (event) => {
  const button = event.target.closest("[data-image-index]");
  if (!button) return;
  const index = Number(button.dataset.imageIndex);

  if (!button.dataset.thumbnailAttempt) {
    button.dataset.thumbnailAttempt = "retry";
    window.setTimeout(() => {
      if (button.isConnected && collectionModal.classList.contains("is-open")) {
        retryThumbnail(button);
      }
    }, 1000);
  } else if (button.dataset.thumbnailAttempt === "retry") {
    button.dataset.thumbnailAttempt = "original";
    event.target.src = getImageSrc(activeCollection.images[index]);
  } else {
    button.dataset.thumbnailAttempt = "failed";
    button.setAttribute("aria-label", `重新加载第 ${index + 1} 张图片`);
  }
}, true);

function closeCollection() {
  if (lightbox.classList.contains("is-open")) closeLightbox();
  collectionModal.classList.remove("is-open");
  collectionModal.setAttribute("aria-hidden", "true");
  document.body.classList.remove("has-lightbox");
  if (collectionOpener?.isConnected) collectionOpener.focus();
}

function openImage(index) {
  if (!activeCollection?.images?.[index]) return;
  imageOpener = document.activeElement;
  activeImageIndex = index;
  updateLightbox();
  lightbox.classList.add("is-open");
  lightbox.setAttribute("aria-hidden", "false");
  document.body.classList.add("has-lightbox");
  downloadSingleButton.focus();
}

function closeLightbox() {
  lightbox.classList.remove("is-open");
  lightbox.setAttribute("aria-hidden", "true");
  lightboxImage.removeAttribute("src");
  if (imageOpener?.isConnected) imageOpener.focus();
  if (!collectionModal.classList.contains("is-open")) {
    document.body.classList.remove("has-lightbox");
  }
}

function updateLightbox() {
  const image = activeCollection?.images?.[activeImageIndex];
  const imageSrc = getImageSrc(image);
  if (!activeCollection || !image) return;

  lightboxImage.src = imageSrc;
  lightboxImage.alt = `${activeCollection.title} ${activeImageIndex + 1}`;
  lightboxTitle.textContent = activeCollection.title;
  lightboxDate.textContent = `${activeImageIndex + 1} / ${activeCollection.images.length}`;
  lightboxDescription.textContent = "手机端可长按图片保存。";
  lightboxTags.innerHTML = (activeCollection.tags || [])
    .map((tag) => `<span class="tag-chip">${escapeHtml(tag)}</span>`)
    .join("");
}

function showRelativeImage(direction) {
  if (!activeCollection?.images?.length) return;
  activeImageIndex =
    (activeImageIndex + direction + activeCollection.images.length) %
    activeCollection.images.length;
  updateLightbox();
}

async function downloadSingle() {
  if (downloadSingleButton.disabled) return;
  const downloadSrc = getDownloadSrc(activeCollection, activeImageIndex);
  if (!downloadSrc) return;

  const fileName = `${safeFileName(activeCollection.title)}-${activeImageIndex + 1}${getFileExtension(downloadSrc)}`;
  const originalText = downloadSingleButton.textContent;
  downloadSingleButton.disabled = true;
  downloadSingleButton.textContent = "下载中";
  try {
    await downloadUrlAsFile(downloadSrc, fileName);
  } catch (error) {
    alert("下载失败，请长按图片保存。");
    console.error(error);
  } finally {
    downloadSingleButton.disabled = false;
    downloadSingleButton.textContent = originalText;
  }
}

async function downloadCollectionImage(index, triggerButton) {
  if (triggerButton?.disabled) return;
  const downloadSrc = getDownloadSrc(activeCollection, index);
  if (!activeCollection || !downloadSrc) return;

  const originalText = triggerButton?.textContent;
  if (triggerButton) {
    triggerButton.disabled = true;
    triggerButton.textContent = "下载中";
  }

  try {
    const fileName = `${safeFileName(activeCollection.title)}-${index + 1}${getFileExtension(downloadSrc)}`;
    await downloadUrlAsFile(downloadSrc, fileName);
  } catch (error) {
    alert("下载失败，请右键或长按图片保存。");
    console.error(error);
  } finally {
    if (triggerButton) {
      triggerButton.disabled = false;
      triggerButton.textContent = originalText || "下载";
    }
  }
}

async function downloadCollection(collection, triggerButton) {
  const downloads = collection?.downloads || [];
  if (!collection || !downloads.length || collectionDownloadInProgress) return;

  collectionDownloadInProgress = true;
  updateCollectionDownloadButtons();
  const originalText = triggerButton?.textContent;
  if (triggerButton) {
    triggerButton.disabled = true;
    triggerButton.textContent = `打包中 0/${downloads.length}...`;
  }

  try {
    const JSZip = await loadJSZip();
    const zip = new JSZip();

    for (let index = 0; index < downloads.length; index += 1) {
      const downloadSrc = getDownloadSrc(collection, index);
      if (!downloadSrc) continue;

      const fileName = `${safeFileName(collection.title)}-${index + 1}${getFileExtension(downloadSrc)}`;
      zip.file(fileName, await fetchResource(downloadSrc));

      if (triggerButton) {
        triggerButton.textContent = `打包中 ${index + 1}/${downloads.length}...`;
      }
    }

    if (triggerButton) triggerButton.textContent = "正在生成 ZIP 0%...";
    const blob = await zip.generateAsync({ type: "blob" }, (metadata) => {
      if (triggerButton) triggerButton.textContent = `正在生成 ZIP ${Math.floor(metadata.percent)}%...`;
    });
    await triggerBlobDownload(blob, `${safeFileName(collection.title)}.zip`);
  } catch (error) {
    alert("下载失败，请重试");
    console.error(error);
  } finally {
    collectionDownloadInProgress = false;
    if (triggerButton) {
      triggerButton.disabled = false;
      triggerButton.textContent = originalText || "下载图集";
    }
    updateCollectionDownloadButtons();
  }
}

function prepareDownloadAllButton() {
  if (!downloadAllButton) return;
  updateCollectionDownloadButtons();
  downloadAllButton.onclick = () => downloadCollection(activeCollection, downloadAllButton);
}

function updateCollectionDownloadButtons() {
  gallery.querySelectorAll("[data-download-collection-index]").forEach((button) => {
    const collection = visibleCollections[Number(button.dataset.downloadCollectionIndex)];
    button.disabled = collectionDownloadInProgress || !collection?.downloads?.length;
  });
  if (downloadAllButton) {
    downloadAllButton.disabled = collectionDownloadInProgress || !activeCollection?.downloads?.length;
    downloadAllButton.textContent = collectionDownloadInProgress ? "正在打包图集" : "下载全部";
  }
}

async function loadJSZip() {
  if (window.JSZip) return window.JSZip;

  let timeout;
  try {
    const jszipModule = await Promise.race([
      import("./vendor/jszip.min.js"),
      new Promise((_, reject) => {
        timeout = window.setTimeout(() => reject(new Error("打包组件加载超时，请重试")), 30000);
      }),
    ]);
    return window.JSZip || jszipModule.default || jszipModule.JSZip;
  } finally {
    window.clearTimeout(timeout);
  }
}

function getImageThumb(image) {
  const source = typeof image === "string" ? image : image?.thumb || image?.src || "";
  if (!source.startsWith("images/") || source.startsWith("images/thumbs/")) return source;

  const relativePath = source
    .slice("images/".length)
    .replace(/_web\//, "/")
    .replace(/\.[^.\/]+$/, ".jpg");
  return `images/thumbs/${relativePath}`;
}

function getImageSrc(image) {
  return typeof image === "string" ? image : image?.src || image?.original || image?.thumb || "";
}

function getDownloadSrc(collection, index) {
  const download = collection?.downloads?.[index];
  if (typeof download === "string") return download;
  if (download?.src || download?.original) return download.src || download.original;

  // 回退到 images 字段
  const image = collection?.images?.[index];
  if (typeof image === "string") return image;
  return image?.src || image?.original || image?.thumb || "";
}

async function downloadUrlAsFile(url, fileName) {
  const downloadUrl = new URL(url, document.baseURI);
  if (downloadUrl.origin === window.location.origin) {
    // 同源原图直接交给浏览器下载，避免等待整个文件读入内存，并保留点击的用户手势。
    const link = document.createElement("a");
    link.href = downloadUrl.href;
    link.download = fileName;
    link.target = "_blank";
    link.rel = "noopener";
    document.body.appendChild(link);
    link.click();
    link.remove();
    return;
  }

  if (pendingImageDownloads.has(url)) return pendingImageDownloads.get(url);

  const download = (async () => {
    const blob = await fetchResource(url);
    await triggerBlobDownload(blob, fileName);
  })();
  pendingImageDownloads.set(url, download);
  try {
    await download;
  } finally {
    pendingImageDownloads.delete(url);
  }
}

async function fetchResource(url, type = "blob") {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), type === "json" ? 30000 : 120000);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      cache: type === "json" ? "no-cache" : "default",
    });
    if (!response.ok) throw new Error(`${url} 加载失败`);
    return await (type === "json" ? response.json() : response.blob());
  } finally {
    window.clearTimeout(timeout);
  }
}

function triggerBlobDownload(blob, fileName) {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = fileName;
    document.body.appendChild(link);

    window.setTimeout(() => {
      link.click();
      link.remove();
      // 留出时间让浏览器接收下载，避免大文件或移动端下载被提前中断。
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60000);
      resolve();
    }, 100);
  });
}

function getCategoryLabel(categoryId) {
  return categories.find((category) => category.id === categoryId)?.label || categoryId;
}

function formatDate(dateValue) {
  if (!dateValue) return "";
  const date = new Date(`${dateValue}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function getFileExtension(path) {
  const cleanPath = path.split("?")[0];
  const match = cleanPath.match(/\.[a-zA-Z0-9]+$/);
  return match ? match[0] : ".jpg";
}

function safeFileName(value) {
  return String(value || "citrus-collection")
    .trim()
    .replace(/[\\/:*?"<>|]/g, "-")
    .replace(/\s+/g, "-");
}

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function escapeAttribute(value) {
  return escapeHtml(value).replace(/`/g, "&#096;");
}

categoryTabs.addEventListener("click", (event) => {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  activeCategory = button.dataset.category;
  activeSubtag = "全部";
  renderCategories();
  renderSubtags();
  renderGallery();
});

subtagTabs.addEventListener("click", (event) => {
  const button = event.target.closest("[data-subtag]");
  if (!button) return;
  activeSubtag = button.dataset.subtag;
  renderSubtags();
  renderGallery();
});

gallery.addEventListener("click", (event) => {
  const retryButton = event.target.closest("[data-retry-gallery]");
  if (retryButton) {
    retryButton.disabled = true;
    retryButton.textContent = "加载中";
    initGallery();
    return;
  }

  const downloadButton = event.target.closest("[data-download-collection-index]");
  if (downloadButton) {
    const collection = visibleCollections[Number(downloadButton.dataset.downloadCollectionIndex)];
    downloadCollection(collection, downloadButton);
    return;
  }

  const button = event.target.closest("[data-collection-index]");
  if (!button) return;
  openCollection(Number(button.dataset.collectionIndex));
});

collectionModal.addEventListener("click", (event) => {
  if (event.target.matches("[data-close-collection]")) closeCollection();

  if (event.target.closest("[data-load-more-images]")) {
    visibleCollectionImageCount += IMAGE_BATCH_SIZE;
    renderCollectionImages(false);
    return;
  }

  const imageButton = event.target.closest("[data-image-index]");
  if (imageButton?.dataset.thumbnailAttempt === "failed") {
    delete imageButton.dataset.thumbnailAttempt;
    imageButton.setAttribute("aria-label", `查看第 ${Number(imageButton.dataset.imageIndex) + 1} 张图片`);
    retryThumbnail(imageButton);
    return;
  }
  if (imageButton) openImage(Number(imageButton.dataset.imageIndex));

  const downloadButton = event.target.closest("[data-download-image-index]");
  if (downloadButton) downloadCollectionImage(Number(downloadButton.dataset.downloadImageIndex), downloadButton);
});

lightbox.addEventListener("click", (event) => {
  if (event.target.matches("[data-close-lightbox]")) closeLightbox();
});

prevButton.addEventListener("click", () => showRelativeImage(-1));
nextButton.addEventListener("click", () => showRelativeImage(1));
downloadSingleButton.addEventListener("click", downloadSingle);

document.addEventListener("keydown", (event) => {
  const activeModal = lightbox.classList.contains("is-open")
    ? lightbox
    : collectionModal.classList.contains("is-open") ? collectionModal : null;
  if (activeModal && event.key === "Tab") {
    const buttons = [...activeModal.querySelectorAll("button:not(:disabled)")];
    const first = buttons[0];
    const last = buttons[buttons.length - 1];
    if (!activeModal.contains(document.activeElement) ||
        (event.shiftKey && document.activeElement === first) ||
        (!event.shiftKey && document.activeElement === last)) {
      event.preventDefault();
      (event.shiftKey ? last : first)?.focus();
    }
  }
  if (lightbox.classList.contains("is-open")) {
    if (event.key === "Escape") closeLightbox();
    if (event.key === "ArrowLeft") showRelativeImage(-1);
    if (event.key === "ArrowRight") showRelativeImage(1);
    return;
  }

  if (collectionModal.classList.contains("is-open") && event.key === "Escape") {
    closeCollection();
  }
});

initGallery();
