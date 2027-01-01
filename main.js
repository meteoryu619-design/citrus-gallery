const { labels = {}, albums = {}, descriptions = {}, posts: postTitles = {} } = window.citrusEnglish || {};

function englishNote(text) {
  return text ? `<span class="en-note" lang="en">${escapeHtml(text)}</span>` : "";
}

function withEnglish(text, translation) {
  return translation ? `${text} · ${translation}` : text;
}

const categoryTabs = document.querySelector("#categoryTabs");
const subtagTabs = document.querySelector("#subtagTabs");
const gallery = document.querySelector("#gallery");
const resultCount = document.querySelector("#resultCount");
const galleryMode = document.querySelector("#galleryMode");
const emptyState = document.querySelector("#emptyState");
const postIndex = document.querySelector("#postIndex");
const postSearch = document.querySelector("#postSearch");
const postGroup = document.querySelector("#postGroup");
const postTopic = document.querySelector("#postTopic");
const postList = document.querySelector("#postList");
const postCount = document.querySelector("#postCount");
const lightboxSource = document.querySelector("#lightboxSource");
const postsByImage = new Map();
let postEntries = [];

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
const zipDialog = document.querySelector("#zipDialog");
const prevButton = document.querySelector("#prevWork");
const nextButton = document.querySelector("#nextWork");
const IMAGE_BATCH_SIZE = window.matchMedia("(max-width: 720px)").matches ? 12 : 20;

// 作品区按实际加工内容署名，原画出处见各图集说明。
const meteoryuEdits = {
  "new-year-2027": "贺图改编",
  "citrus-solo-covers-color": "去字换底",
  "citrus-cover-spreads-color": "拼接与换底",
  "citrus-cover-spreads-white": "拼接与换底",
  "citrus-solo-covers-original-bg": "封面去字",
  "citrus-cover-spreads-original-bg": "去字与拼接",
  "citrus-duo-covers-textless": "封面去字",
  "citrus-afterword-clean": "去字修图",
  "meteoryu-colorized": "上色",
  "gift-and-hug": "分格修复",
  "citrus-stickers-01": "抠图精修",
  "citrus-pinjie": "封面拼接",
  "vertical-wallpaper-01": "封面排版",
  "vertical-wallpaper-02": "背景修图",
};

// 署名跟随原图文件，封面和原图换序时也不会标错。
const fanArtCredits = new Map([
  ["images/竖屏壁纸01/image10.jpg", {
    artist: "ばぶ（Babu / glidesloe）",
    source: "Pixiv 组图 / Set 79166081",
    profile: "fanart.html#artist",
  }],
]);

const fanAlbums = window.citrusFanArt || [];
const dailyAlbums = ["daily-cn-birthday", "daily-cn-romance", "daily-cn-fun", "daily-cn-holidays"];
const bookletIndexId = "bonus-booklet-01";
const bookletIds = [bookletIndexId, "leaflet-covers", "meimei"];
const booklets = window.citrusBooklets || {};

// 每套图集只在一个板块展示。albums 同时决定该板块内的排列顺序。
const categories = [
  {
    id: "Saburouta", label: "三郎太推特作品", japanese: "サブロウタのX投稿", english: "Saburouta", icon: "✿",
    albums: [
      "saburouta-twitter-originals", "citrus-serialization-art", "citrus-birthdays",
      "mei-birthday-0913", "daily-sugar-03", "daily-sugar-04",
    ],
  },
  {
    id: "Meteoryu", label: "Meteoryu 作品", japanese: "Meteoryuの作品", english: "My work", icon: "✎",
    albums: Object.keys(meteoryuEdits),
  },
  {
    id: "Translations", label: "日常汉化", japanese: "中国語版", english: "Chinese ed.", icon: "✉",
    albums: dailyAlbums,
  },
  {
    id: "Official", label: "官方画作", japanese: "公式イラスト", english: "Official", icon: "✦",
    albums: [
      "citrus-1-10", "citrus-plus-1-6", "citrus-opening-posters",
      "citrus-plus-opening-posters", "citrus-duo-covers",
      "official-artbook-wedding", "citrus-anime-backgrounds", ...bookletIds, "citrus-volume-pages",
    ],
  },
  {
    id: "Promo", label: "平台宣传", japanese: "告知イラスト", english: "Promo", icon: "⚑",
    albums: ["line-manga-promo", "anime-limited-cover-promo"],
  },
  {
    id: "Manga", label: "原作选页", japanese: "原作の抜粋", english: "Manga", icon: "▥",
    albums: [
      "citrus-afterword", "daily-afterword-01", "daily-afterword-02",
      "daily-sugar-01", "daily-sugar-02", "daily-sugar-05",
      "daily-sugar-06", "daily-sugar-07", "daily-sugar-08", "nene-gallery",
    ],
  },
  {
    id: "FanArt", label: "同人图集", japanese: "ファンアート", english: "Fan art", icon: "▤",
    albums: fanAlbums.map((album) => album.id),
  },
  {
    id: "Cute", label: "萌系 Q 版", japanese: "ちびキャラ", english: "Cute", icon: "♡",
    albums: ["mei-yuzu-daily"],
  },
];

// 保留原有图集类型作为二级筛选。新标签直接取自图集数据。
const formatLabels = { Cover: "封面", Poster: "卷首海报", Collage: "拼接图", Wallpaper: "壁纸", Collection: "综合图集" };
const parentTags = new Map([
  ["官方插图", "官方"], ["Q版", "萌系"], ["购书特典", "特典"], ["Leaflet", "特典"],
  ["特典封面", "特典"], ["限定封面", "封面"], ["单面封面", "封面"],
]);
const popularTags = ["Citrus", "Citrus+", "封面", "拼接图", "壁纸", "后记", "番外", "生日", "净图版", "综合图集"];
const tagGroups = {
  来源: ["官方", "官方插图", "同人插画", "推特原图", "Meteoryu", "网络整理", "过往图集", "总合集"],
  出版与特典: ["单行本", "单面封面", "双人封面", "卷首海报", "限定封面", "特典封面", "Leaflet", "内页", "特典", "购书特典", "Blu-ray/DVD"],
  图片类型: ["萌系", "Q版", "四格", "插画", "上色版", "扉页", "宣传图", "动画", "竖屏", "横屏", "高清"],
  角色与互动: ["柚子", "芽衣", "宁音", "角色图", "牵手", "拥抱", "约会"],
  主题与节日: ["日常", "婚礼", "周年纪念", "节日", "情人节", "万圣节"],
};

let collections = [];
let visibleCollections = [];
const categoryAnchors = { Meteoryu: "#meteoryu", Translations: "#daily-cn", Official: "#official", FanArt: "#fanart" };
const openBookletsOnLoad = location.hash === "#booklets";
const linkedFanAlbum = fanAlbums.find((album) => album.id === location.hash.slice(1));
const linkedDailyAlbum = dailyAlbums.find((id) => id === location.hash.slice(1));
const linkedGreeting = location.hash === "#new-year-2027" ? "new-year-2027" : null;
const initialCollectionId = openBookletsOnLoad ? bookletIndexId : linkedGreeting || linkedDailyAlbum || linkedFanAlbum?.id;
let activeCategory = openBookletsOnLoad ? "Official" : linkedGreeting ? "Meteoryu" : linkedDailyAlbum ? "Translations" : linkedFanAlbum ? "FanArt" :
  categories.find((item) => categoryAnchors[item.id] === location.hash)?.id || categories[0].id;
let activeSubtag = openBookletsOnLoad ? "特典小册子" : "全部";
let tagsExpanded = false;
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
    collections = rawCollections.concat(fanAlbums).map(normalizeCollection).sort(sortCollections);
    galleryLoaded = true;
    renderSubtags();
    renderGallery();
    if (location.hash === "#official" || location.hash === categoryAnchors.Translations || initialCollectionId) categoryTabs.scrollIntoView();
    if (initialCollectionId) {
      const index = visibleCollections.findIndex((item) => item.id === initialCollectionId);
      if (index >= 0) openCollection(index);
    }
  } catch (error) {
    gallery.innerHTML = `
      <p class="load-error">
        图集暂时无法加载，请检查网络连接后重试。 Gallery unavailable. Check your connection.
        <button type="button" data-retry-gallery>重新加载 · Retry</button>
      </p>
    `;
    emptyState.hidden = true;
    console.error(error);
  } finally {
    galleryLoading = false;
  }
}

// 原帖资料独立加载，索引暂时不可用时仍可浏览和下载图集。
async function initPostIndex() {
  try {
    const entries = await fetchResource("data/saburouta-index.json", "json");
    const posts = new Set();
    for (const entry of entries) {
      if (!entry.post) continue;
      posts.add(entry.post);
      for (const path of entry.images || []) postsByImage.set(path, entry);
    }
    postEntries = entries;
    postIndex.querySelector("small").textContent = `${entries.length} 条记录 / records · ${posts.size} 条 X 原帖 / posts`;
    for (const topic of new Set(entries.map((entry) => entry.topic))) {
      postTopic.add(new Option(withEnglish(topic, labels[topic]), topic));
    }
    if (postIndex.open) renderPostIndex();
    if (lightbox.classList.contains("is-open")) updateImageSource();
  } catch (error) {
    postCount.textContent = "索引暂时无法加载，请刷新页面重试。 Refresh to reload the index.";
    console.error(error);
  }
}

function renderPostIndex() {
  if (!postEntries.length) return;
  const query = postSearch.value.trim().toLowerCase();
  const words = query.split(/\s+/);
  const compactQuery = words.join("");
  const matches = postEntries.filter((entry) => {
    const group = postGroup.value;
    if (group === "linked" && !entry.post) return false;
    if (group === "unlinked" && entry.post) return false;
    if (group && group !== "linked" && group !== "unlinked" && group !== entry.group) return false;
    if (postTopic.value && postTopic.value !== entry.topic) return false;
    const text = [
      entry.id, entry.title, entry.alias, entry.issue, entry.topic, entry.artist,
      entry.date, entry.post, postTitles[entry.id], labels[entry.topic],
    ].join(" ").toLowerCase();
    return text.replace(/\s+/g, "").includes(compactQuery) ||
      words.every((word) => text.includes(word));
  });

  postCount.textContent = matches.length
    ? `${matches.length} 条记录 / results · JST`
    : "没有找到匹配记录，请更换关键词或筛选条件。 No matches. Try another word or filter.";
  postList.innerHTML = matches.map((entry) => {
    const thumb = entry.images?.[0];
    const topic = withEnglish(entry.topic, labels[entry.topic]);
    const meta = thumb ? [entry.id, topic] : [topic];
    if (entry.date) meta.push(entry.post ? entry.date : `${entry.basis} ${entry.date}`);
    if (entry.seq) meta.push(`同帖 / Image ${entry.seq}`);
    if (entry.group === "百合姬封面（其他画师）") meta.push(`封面画师 / Cover art · ${entry.artist}`);
    const url = entry.post || entry.pub;
    const label = entry.post ? "X 原帖" : entry.basis === "公开报道" ? "报道" : "出版资料";
    const action = entry.post ? "View on X" : entry.basis === "公开报道" ? "Article" : "Publisher";
    return `<li>
      ${thumb
        ? `<img src="${escapeAttribute(getImageThumb(thumb))}" alt="" loading="lazy" decoding="async">`
        : `<span class="post-code">${escapeHtml(entry.id)}</span>`}
      <div><strong>${escapeHtml(entry.title)}</strong>${englishNote(postTitles[entry.id])}<small>${escapeHtml(meta.join(" · "))}</small></div>
      ${url
        ? `<a href="${escapeAttribute(url)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeAttribute(withEnglish(entry.title, postTitles[entry.id]))} · ${label} / ${action}">${label} ↗${englishNote(action)}</a>`
        : `<span>${entry.group === "出处待核" ? "出处待核" : "原帖待核"}${englishNote("Unverified")}</span>`}
    </li>`;
  }).join("");
  postList.scrollTop = 0;
}

if (location.hash === "#postIndex") postIndex.open = true;
postIndex.addEventListener("toggle", () => {
  if (postIndex.open && !postList.childElementCount) renderPostIndex();
});
postSearch.addEventListener("input", renderPostIndex);
postGroup.addEventListener("change", renderPostIndex);
postTopic.addEventListener("change", renderPostIndex);

function renderCategories() {
  postIndex.hidden = activeCategory !== "Saburouta";
  categoryTabs.innerHTML = categories
    .map(
      (category) => `
        <button class="category-button${category.id === activeCategory ? " is-active" : ""}" type="button" data-category="${category.id}" aria-pressed="${category.id === activeCategory}">
          <span class="category-icon" aria-hidden="true">${escapeHtml(category.icon)}</span>
          <span class="category-copy">
            <strong>${escapeHtml(category.label)}</strong>
            <small lang="ja">${escapeHtml(category.japanese)}</small>
            <small lang="en">${escapeHtml(category.english)}</small>
          </span>
        </button>
      `,
    )
    .join("");
}

function renderTagButton(tag) {
  const selected = tag === activeSubtag;
  const [name, translation] = tag !== "全部" ? [tag, labels[tag]]
    : activeCategory === "FanArt" ? ["全部画师", "All artists"]
    : activeCategory === "Translations" ? ["全部", "All"] : ["全部标签", labels[tag]];
  return `<button class="subtag-button${selected ? " is-active" : ""}" type="button" data-subtag="${escapeAttribute(tag)}" aria-pressed="${selected}">
    ${escapeHtml(name)}${englishNote(translation)}
  </button>`;
}

function renderTagGroups(tags) {
  const remaining = new Set(tags);
  const groups = Object.entries(tagGroups).map(([name, list]) => {
    const items = list.filter((tag) => remaining.has(tag));
    for (const tag of items) remaining.delete(tag);
    return [name, items];
  });
  if (remaining.size) groups.push(["其他", [...remaining]]);

  return groups.filter(([, items]) => items.length).map(([name, items]) => `
    <div class="tag-group" role="group" aria-label="${name}">
      <strong>${name}${englishNote(labels[name])}</strong>
      <div>${items.map(renderTagButton).join("")}</div>
    </div>
  `).join("");
}

function renderSubtags() {
  const matches = collections.filter(matchesActiveCategory);
  const available = new Set(matches.flatMap((collection) => [...collection.filterTags]));
  const priority = {
    Official: ["单行本", "封面", "卷首海报", "双人封面"],
    Meteoryu: ["净图版"],
  }[activeCategory] || [];
  const tags = [...new Set([...priority, "特典小册子", ...popularTags, ...available])].filter((tag) => available.has(tag));
  const shown = tags.slice(0, popularTags.length);
  const extra = tags.slice(popularTags.length);
  if (!tagsExpanded && extra.includes(activeSubtag)) shown.push(activeSubtag);

  subtagTabs.hidden = tags.length === 0;
  subtagTabs.classList.toggle("daily-filters", activeCategory === "Translations");
  let html = ["全部", ...shown].map(renderTagButton).join("");
  if (extra.length) {
    html += `
      <button class="subtag-button" type="button" data-toggle-tags aria-expanded="${tagsExpanded}">
        ${tagsExpanded ? "收起标签" : "更多标签"}${englishNote(tagsExpanded ? "Show less" : "More tags")}
      </button>
    `;
    if (tagsExpanded) html += renderTagGroups(extra);
  }
  subtagTabs.innerHTML = html;
}

function renderGallery() {
  if (!galleryLoaded) return;
  visibleCollections = collections
    .filter(matchesActiveCategory)
    .filter((collection) => activeSubtag === "全部" || collection.filterTags.has(activeSubtag));

  gallery.classList.toggle("daily-albums", activeCategory === "Translations");
  gallery.innerHTML = visibleCollections.map(renderCollectionCard).join("");
  updateCollectionDownloadButtons();
  resultCount.textContent = `${visibleCollections.length} 个图集 / ${visibleCollections.length === 1 ? "album" : "albums"}`;
  const category = categories.find((item) => item.id === activeCategory);
  galleryMode.textContent = withEnglish(getCategoryLabel(activeCategory), category?.english);
  if (activeSubtag !== "全部") galleryMode.textContent += " · " + withEnglish(activeSubtag, labels[activeSubtag]);
  emptyState.hidden = visibleCollections.length > 0;
}

function sortCollections(a, b) {
  return a.albumOrder - b.albumOrder || new Date(b.updatedAt) - new Date(a.updatedAt);
}

function sourceLink(url, label) {
  return `<a href="${escapeAttribute(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(label)} ↗</a>`;
}

// 保留旧名用于查图，只有确认过的地址才做成链接。
function renderAccounts(album) {
  const accounts = album.accounts.map(([name, status, en, url]) =>
    `<span>${url ? sourceLink(url, name) : escapeHtml(name)} · ${escapeHtml(status)}${englishNote(en)}</span>`
  );
  return `<span class="artist-accounts">${accounts.join("")}</span>`;
}

function renderArtistCard(album, index) {
  const preview = album.images.filter((image) => image.preview);
  const pictures = (preview.length ? preview : album.images.slice(0, 4)).map((image) =>
    `<img src="${escapeAttribute(getImageThumb(image))}" alt="${escapeAttribute(withEnglish(image.title, image.en))}" loading="lazy" decoding="async">`
  ).join("");
  const archives = album.archives.map(([name, url]) => sourceLink(url, name)).join("　");
  return `<article class="collection-card artist-card">
    <button type="button" class="artist-preview" data-collection-index="${index}" aria-label="查看图集 / Open ${escapeAttribute(album.artist)}">${pictures}</button>
    <div class="collection-body">
      <div>
        <h3>画师 / Artist　${sourceLink(album.profile, album.artist)}</h3>
        <span class="artist-sources">图源 / Sources　${archives}</span>
        ${renderAccounts(album)}
      </div>
      <div class="collection-card-footer">
        <button type="button" data-collection-index="${index}">查看 ${album.images.length} 幅作品${englishNote("Open album")}</button>
      </div>
    </div>
  </article>`;
}

function renderAlbumCredit(collection) {
  if (collection.id !== "vertical-wallpaper-01") return "";
  const credit = collection.images.map((image) => fanArtCredits.get(image.src)).find(Boolean);
  if (!credit) return "";
  return `<span class="album-credit">同人原画 / Art by ${sourceLink(credit.profile, credit.artist)}
    <span>壁纸排版 / Layout · Meteoryu</span>
    <span>${escapeHtml(credit.source)} · 原帖已失效 / Unavailable</span></span>`;
}

function renderWorkSources(image) {
  const links = [];
  if (image.safebooru) {
    links.push(sourceLink(`https://safebooru.org/index.php?page=post&s=view&id=${image.safebooru}`, `Safebooru #${image.safebooru}`));
  }
  for (const id of image.zerochan || []) {
    links.push(sourceLink(`https://www.zerochan.net/${id}`, `Zerochan #${id}`));
  }
  if (image.lily) {
    const file = image.lily === "17" ? "Citrus-2Bgif.png" : `citrus-2B${image.lily}.jpg`;
    links.push(sourceLink(`https://thelilycat.com/wp-content/uploads/2018/05/${file}`, `The Lily Cat #${image.lily}`));
  }
  let original = "未找到首发帖 / Original not found";
  if (image.pixiv) {
    const label = [`Pixiv ${image.pixiv}`, image.page].filter(Boolean).join(" · ");
    original = sourceLink(`https://www.pixiv.net/artworks/${image.pixiv}`, label) + " · 已失效 / Unavailable";
  } else if (image.post) {
    original = sourceLink(image.post, "X 旧帖 / Old post") + " · 未核实 / Unverified";
  }
  return `<span class="work-sources">${links.join("　")}<small>${original}</small></span>`;
}

function renderCollectionCard(collection, index) {
  if (collection.artist) return renderArtistCard(collection, index);
  const cover = collection.cover || collection.coverImage || collection.images?.[0]?.thumb || collection.images?.[0]?.src || "";
  const coverThumb = getImageThumb(cover);
  if (!cover) console.warn("封面加载失败", collection.id, cover);
  const tags = (collection.tags || [])
    .map((tag) => `<button type="button" class="tag-chip" data-filter-tag="${escapeAttribute(tag)}" aria-label="在当前板块筛选 / Filter by ${escapeAttribute(withEnglish(tag, labels[tag]))}">${escapeHtml(withEnglish(tag, labels[tag]))}</button>`)
    .join("");

  return `
    <article class="collection-card">
      <button class="collection-cover" type="button" data-cover-id="${escapeAttribute(collection.id)}" data-collection-index="${index}" aria-label="查看 / Open ${escapeAttribute(withEnglish(collection.title, albums[collection.id]))}">
        ${
          cover
            ? `<img src="${escapeAttribute(coverThumb)}" alt="${escapeAttribute(withEnglish(collection.title, albums[collection.id]))}" loading="lazy" decoding="async" fetchpriority="low" data-cover-id="${escapeAttribute(collection.id)}" data-cover-path="${escapeAttribute(coverThumb)}" data-cover-original="${escapeAttribute(cover)}" onerror="if (!this.dataset.originalTried && this.dataset.coverOriginal !== this.src) { this.dataset.originalTried = 'true'; this.src = this.dataset.coverOriginal; } else { this.hidden = true; this.nextElementSibling.hidden = false; console.warn('封面加载失败：路径错误', this.dataset.coverId, this.dataset.coverPath); }">`
            : ""
        }
        <span class="cover-fallback"${cover ? " hidden" : ""}>封面加载失败：路径错误 · Cover unavailable</span>
        ${collection.featured ? '<span class="featured-badge">精选 · Featured</span>' : ""}
      </button>
      <div class="collection-body">
        <div class="collection-card-top">
          <span>${escapeHtml(getCollectionLabel(collection))}</span>
          <time datetime="${escapeAttribute(collection.updatedAt)}">${escapeHtml(formatDate(collection.updatedAt))}</time>
        </div>
        <h3>${escapeHtml(collection.title)}${englishNote(albums[collection.id])}</h3>
        <p>${escapeHtml(collection.description)}</p>
        ${renderAlbumCredit(collection)}
        <div class="collection-card-tags">${tags}</div>
        <div class="collection-card-footer">
          <span>${Number(collection.count || collection.images?.length || 0)} 张图片 / images</span>
          <div class="card-actions">
            <button type="button" data-collection-index="${index}">查看图集\nOpen</button>
            <button class="secondary-action" type="button" data-download-collection-index="${index}">下载图集\nDownload</button>
          </div>
        </div>
      </div>
    </article>
  `;
}

function normalizeCollection(collection) {
  const images = (collection.images || []).map(normalizeImage);
  if (collection.id === "new-year-2027") {
    for (const image of images) {
      image.edition = image.src === "images/LINE Manga 平台宣传图/Citrus_new_year.webp"
        ? { title: "2016 原图", en: "Original" }
        : { title: "2027 改编版", en: "Edit" };
    }
  }
  const cover = collection.cover || collection.coverImage || images[0]?.thumb || images[0]?.src || "";
  const isBooklet = bookletIds.includes(collection.id) || collection.category === "Leaflet";
  const tags = [...new Set([...(isBooklet ? ["特典小册子"] : []), ...(collection.tags || [])])];
  const filterTags = new Set(tags);
  for (const tag of tags) {
    if (parentTags.has(tag)) filterTags.add(parentTags.get(tag));
  }
  if (formatLabels[collection.category]) filterTags.add(formatLabels[collection.category]);

  // 未手动排序的新图集按原分类或明确的来源标签归入板块。
  const section = categories.find((item) => item.albums.includes(collection.id));
  const category = section?.id || inferCategory(collection.category, filterTags);
  if (category === "Meteoryu") filterTags.add("Meteoryu");

  return {
    ...collection,
    cover,
    images,
    category,
    albumOrder: section ? section.albums.indexOf(collection.id) : Number.MAX_SAFE_INTEGER,
    tags,
    filterTags: collection.artist ? new Set([collection.artist]) : filterTags,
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

function inferCategory(category, tags) {
  if (categories.some((item) => item.id === category)) return category;
  if (category === "Colorized" || tags.has("Meteoryu")) return "Meteoryu";
  if (tags.has("同人插画")) return "FanArt";
  if (tags.has("特典小册子") || tags.has("Leaflet") || tags.has("购书特典")) return "Official";
  if (tags.has("推特原图") || tags.has("三郎太")) return "Saburouta";
  if (tags.has("宣传图")) return "Promo";
  if (category === "Daily" || tags.has("后记") || tags.has("番外")) return "Manga";
  if (tags.has("萌系")) return "Cute";
  if (tags.has("官方")) return "Official";
  return "Manga";
}

function matchesActiveCategory(collection) {
  return collection.category === activeCategory;
}

function bookletLine(book) {
  return `${book.series} 第 ${book.volume} 卷 · ${book.edition} · ${book.date}`;
}

function bookletLinks(book) {
  return `<span class="booklet-links">${Object.entries(book.links)
    .map(([label, url]) => sourceLink(url, label)).join("")}</span>`;
}

function filterBooklets(series) {
  const album = collections.find((item) => item.id === bookletIndexId);
  const images = album.images.filter((image) => !series || booklets[image.src]?.series === series);
  activeCollection = { ...album, images, downloads: images.map(getImageSrc), count: images.length };
  visibleCollectionImageCount = images.length;
  collectionMeta.textContent = `${series || "Citrus & Citrus+"} · ${images.length} 张封面 / covers`;
  collectionTags.querySelectorAll("[data-series]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.series === series));
  });
  renderCollectionImages();
}

function isFullPage(collection) {
  return collection.category === "Translations" || collection.id === "new-year-2027";
}

function openCollection(index) {
  activeCollection = visibleCollections[index];
  if (!activeCollection) return;
  collectionOpener = document.activeElement;
  visibleCollectionImageCount = IMAGE_BATCH_SIZE;

  const isIndex = activeCollection.id === bookletIndexId;
  const fullPage = isFullPage(activeCollection);
  collectionModal.classList.toggle("daily-pages", fullPage);
  collectionImages.classList.toggle("new-year-pair", activeCollection.id === "new-year-2027");
  lightbox.classList.toggle("daily-pages", fullPage);
  if (fullPage) history.replaceState(null, "", "#" + activeCollection.id);
  collectionModal.classList.toggle("booklet-index", isIndex);
  collectionModal.classList.toggle("artist-album", Boolean(activeCollection.artist));
  collectionTitle.innerHTML = escapeHtml(activeCollection.title) + englishNote(albums[activeCollection.id]);
  collectionDescription.innerHTML = escapeHtml(activeCollection.description || "") + englishNote(descriptions[activeCollection.id])
    + (activeCollection.artist ? renderAccounts(activeCollection) : renderAlbumCredit(activeCollection));
  collectionMeta.textContent = `${getCollectionLabel(activeCollection)} · ${formatDate(activeCollection.updatedAt)} · ${activeCollection.count || activeCollection.images?.length || 0} 张图片 / images`;
  collectionTags.innerHTML = (activeCollection.artist ? [] : activeCollection.tags || [])
    .map((tag) => `<span class="tag-chip">${escapeHtml(withEnglish(tag, labels[tag]))}</span>`)
    .join("");
  if (isIndex) {
    history.replaceState(null, "", "#booklets");
    const images = activeCollection.images;
    collectionTags.innerHTML = ["", "Citrus+", "Citrus"].map((series) => {
      const count = images.filter((image) => !series || booklets[image.src]?.series === series).length;
      return `<button class="tag-chip" data-series="${series}" type="button">${series || "全部 / All"} · ${count}</button>`;
    }).join("");
    filterBooklets("");
  } else {
    renderCollectionImages();
  }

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
        const credit = fanArtCredits.get(getImageSrc(image));
        const book = activeCollection.id === bookletIndexId && booklets[image.src];
        const title = image.edition ? withEnglish(image.edition.title, image.edition.en) :
          book ? withEnglish(book.title, book.en) :
          activeCollection.artist ? withEnglish(image.title, image.en) : activeCollection.title;
        const item = `
        <div class="collection-image-item">
          ${image.edition ? `<strong class="edition-label">${escapeHtml(title)}</strong>` : ""}
          <button class="collection-image-button" type="button" data-image-index="${index}" aria-label="查看第 ${index + 1} 张图片 / Open image ${index + 1} · ${escapeAttribute(title)}">
            <img src="${escapeAttribute(getImageThumb(image))}" alt="${escapeAttribute(`${title} ${index + 1}`)}" loading="lazy" decoding="async" fetchpriority="low">
          </button>
          ${activeCollection.artist || book ? "" : `<button class="image-download-button" type="button" data-download-image-index="${index}">下载 · Save</button>`}
        </div>
      `;
        if (book) {
          return `<figure class="credited-image">${item}
            <figcaption>
              <small>${escapeHtml(bookletLine(book))}</small>
              <strong>${escapeHtml(book.title)}</strong>${englishNote(book.en)}
              ${bookletLinks(book)}
            </figcaption>
          </figure>`;
        }
        if (activeCollection.artist) {
          return `<figure class="credited-image">${item}
            <figcaption>
              <strong>${index + 1}. ${escapeHtml(image.title)}</strong>${englishNote(image.en)}
              <small>画师 / Art by ${escapeHtml(activeCollection.artist)}</small>
              ${renderWorkSources(image)}
            </figcaption>
          </figure>`;
        }
        if (!credit) return item;
        return `<figure class="credited-image">
          ${item}
          <figcaption>
            <a href="${escapeAttribute(credit.profile)}" target="_blank" rel="noopener noreferrer">原画 / Art by ${escapeHtml(credit.artist)}</a>
            <small>${escapeHtml(credit.source)} · 原帖已失效 / Unavailable</small>
          </figcaption>
        </figure>`;
      },
    )
    .join("") +
    (hasMore
      ? `<button class="load-more-images" type="button" data-load-more-images>加载更多 · Load more</button>`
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
    button.setAttribute("aria-label", `重新加载第 ${index + 1} 张图片 / Retry image`);
  }
}, true);

function closeCollection() {
  if (location.hash === "#booklets") history.replaceState(null, "", "#official");
  if (activeCollection && location.hash === "#" + activeCollection.id && categoryAnchors[activeCollection.category]) {
    history.replaceState(null, "", categoryAnchors[activeCollection.category]);
  }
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
  lightbox.classList.add("is-open");
  lightbox.setAttribute("aria-hidden", "false");
  document.body.classList.add("has-lightbox");
  updateLightbox();
  downloadSingleButton.focus({ preventScroll: true });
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

  updateImageSource();
  lightboxImage.src = imageSrc;
  lightbox.querySelector(".lightbox-panel").scrollTop = 0;
  lightbox.querySelector(".lightbox-media").scrollTop = 0;
  const book = activeCollection.id === bookletIndexId && booklets[imageSrc];
  if (book) {
    lightboxTitle.innerHTML = escapeHtml(book.title) + englishNote(book.en);
    lightboxDate.textContent = `${activeImageIndex + 1} / ${activeCollection.images.length}　${bookletLine(book)}`;
    lightboxImage.alt = withEnglish(book.title, book.en);
    const creditLine = book.group === "合绘附册" ? "三郎太等 · Saburouta & guests" : "三郎太 · Saburouta";
    lightboxDescription.textContent = [creditLine, book.original, book.description, book.descriptionEn].filter(Boolean).join("\n");
    lightboxTags.innerHTML = bookletLinks(book);
    return;
  }
  if (activeCollection.artist) {
    lightboxTitle.innerHTML = escapeHtml(image.title) + englishNote(image.en);
    lightboxImage.alt = withEnglish(image.title, image.en) + " · " + activeCollection.artist;
    lightboxDate.textContent = `${activeImageIndex + 1} / ${activeCollection.images.length}`;
    lightboxDescription.innerHTML = `画师 / Art by ${escapeHtml(activeCollection.artist)}${renderWorkSources(image)}`;
    lightboxTags.replaceChildren();
    return;
  }
  const credit = fanArtCredits.get(imageSrc);
  const title = image.edition?.title || activeCollection.title;
  const en = image.edition?.en || albums[activeCollection.id];
  lightboxTitle.innerHTML = credit
    ? "同人原画" + englishNote("Fan art")
    : escapeHtml(title) + englishNote(en);
  lightboxImage.alt = `${credit ? "同人原画 · Fan art" : withEnglish(title, en)} ${activeImageIndex + 1}`;
  lightboxDate.textContent = `${activeImageIndex + 1} / ${activeCollection.images.length}`;
  lightboxDescription.textContent = credit
    ? `画师署名 / Artist · ${credit.artist}\n${credit.source}（原帖暂不可见 / Original unavailable）`
    : "手机端可长按图片保存。 Press and hold to save.";
  lightboxTags.innerHTML = (activeCollection.tags || [])
    .map((tag) => `<span class="tag-chip">${escapeHtml(withEnglish(tag, labels[tag]))}</span>`)
    .join("");
}

function updateImageSource() {
  const src = getImageSrc(activeCollection.images[activeImageIndex]);
  const credit = activeCollection.artist ? activeCollection : fanArtCredits.get(src);
  if (credit) {
    lightboxSource.hidden = false;
    lightboxSource.href = credit.profile;
    lightboxSource.textContent = "查看画师资料 · Artist profile ↗";
    return;
  }
  // 汉化整页和贺图改编沿用原图编号，复用原帖索引。
  const sourceId = isFullPage(activeCollection) && src.match(/[/_](C\d{3})_/)?.[1];
  const entry = sourceId ? postEntries.find((post) => post.id === sourceId && post.post) : postsByImage.get(src);
  lightboxSource.hidden = !entry;
  if (entry) {
    lightboxSource.href = entry.post;
    lightboxSource.textContent = sourceId ? `${entry.id} · 查看 X 原帖 · View on X ↗` : `${entry.id} · ${withEnglish(entry.title, postTitles[entry.id])}　查看 X 原帖 · View on X ↗`;
  } else {
    lightboxSource.removeAttribute("href");
    lightboxSource.textContent = "";
  }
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

  const fileName = imageFileName(activeCollection, activeImageIndex, downloadSrc);
  const originalText = downloadSingleButton.textContent;
  downloadSingleButton.disabled = true;
  downloadSingleButton.textContent = "下载中 · Saving";
  try {
    await downloadUrlAsFile(downloadSrc, fileName);
  } catch (error) {
    alert("下载失败，请长按图片保存。 Download failed. Press and hold to save.");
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
    triggerButton.textContent = "下载中 · Saving";
  }

  try {
    const fileName = imageFileName(activeCollection, index, downloadSrc);
    await downloadUrlAsFile(downloadSrc, fileName);
  } catch (error) {
    alert("下载失败，请右键或长按图片保存。 Download failed. Right-click or hold to save.");
    console.error(error);
  } finally {
    if (triggerButton) {
      triggerButton.disabled = false;
      triggerButton.textContent = originalText || "下载 · Save";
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
    triggerButton.textContent = `打包中 / Packing\n0/${downloads.length}...`;
  }

  try {
    const JSZip = await loadJSZip();
    const zip = new JSZip();

    for (let index = 0; index < downloads.length; index += 1) {
      const downloadSrc = getDownloadSrc(collection, index);
      if (!downloadSrc) throw new Error(`缺少第 ${index + 1} 张图片的下载地址`);

      const page = collection.category === "Translations" ? String(index + 1).padStart(2, "0") : index + 1;
      const fileName = imageFileName(collection, index, downloadSrc, page);
      zip.file(fileName, await fetchResource(downloadSrc));

      if (triggerButton) {
        triggerButton.textContent = `打包中 / Packing\n${index + 1}/${downloads.length}...`;
      }
    }

    let lastPercent = -1;
    const progress = ({ percent }) => {
      const value = Math.floor(percent);
      if (!triggerButton || value === lastPercent) return;
      lastPercent = value;
      triggerButton.textContent = `正在生成 / ZIP\n${value}%...`;
    };
    const fileName = `${safeFileName(collection.title)}.zip`;
    const appleMobile = /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
      (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
    const mobile = appleMobile || /Android|Mobile/i.test(navigator.userAgent) || navigator.userAgentData?.mobile;
    if (mobile && typeof zipDialog.showModal === "function") {
      const file = await buildMobileZip(zip, fileName, progress);
      showZipDialog(file, collection, appleMobile);
    } else {
      const blob = await zip.generateAsync({ type: "blob" }, progress);
      await triggerBlobDownload(blob, fileName);
    }
  } catch (error) {
    alert("图集打包失败，请重试。大图集建议用电脑下载。 Could not create the ZIP. Try a computer for large albums.");
    console.error(error);
  } finally {
    collectionDownloadInProgress = false;
    if (triggerButton) {
      triggerButton.disabled = false;
      triggerButton.textContent = originalText || "下载图集\nDownload";
    }
    updateCollectionDownloadButtons();
  }
}

async function buildMobileZip(zip, name, progress) {
  // 直接用 ZIP 分块构造文件，避免再拼接一份完整的大数组。
  const chunks = [];
  await new Promise((resolve, reject) => {
    zip.generateInternalStream({ type: "uint8array" })
      .on("data", (chunk, metadata) => {
        chunks.push(chunk);
        progress(metadata);
      })
      .on("error", reject)
      .on("end", resolve)
      .resume();
  });
  return new File(chunks, name, { type: "application/zip" });
}

function showZipDialog(file, collection, appleMobile) {
  // 打包可能耗时较长。让用户直接点击下载链接，避免 Safari 跳转到临时地址。
  const save = zipDialog.querySelector("#zipSave");
  const share = zipDialog.querySelector("#zipShare");
  const hint = zipDialog.querySelector("#zipHint");
  const url = URL.createObjectURL(file);
  let requested = false;
  zipDialog.querySelector("#zipTitle").innerHTML = escapeHtml(collection.title) + englishNote(albums[collection.id]);
  zipDialog.querySelector("#zipDetails").textContent =
    `${collection.downloads.length} 张图片 / images · ${(file.size / 1048576).toFixed(1)} MB`;
  save.href = url;
  save.download = file.name;
  save.onclick = () => { requested = true; };
  hint.textContent = "下载后可在浏览器的下载列表里找到 ZIP 文件。 Find the ZIP in your browser’s downloads.";

  const payload = { files: [file] };
  share.hidden = true;
  try {
    if (navigator.share && navigator.canShare?.(payload)) share.hidden = false;
  } catch {
    // 部分浏览器会拒绝检查 ZIP 分享能力，保留直接下载。
  }
  if (!share.hidden) {
    if (appleMobile) hint.textContent = "也可点「系统分享」，选择「存储到文件」。 Choose Share, then Save to Files.";
    share.onclick = async () => {
      try {
        await navigator.share(payload);
      } catch (error) {
        if (error.name !== "AbortError") hint.textContent = "系统分享暂不可用，请点「下载 ZIP」。 Use Download ZIP instead.";
      }
    };
  }

  zipDialog.onclose = () => {
    save.removeAttribute("href");
    save.onclick = share.onclick = zipDialog.onclose = null;
    if (requested) window.setTimeout(() => URL.revokeObjectURL(url), 60000);
    else URL.revokeObjectURL(url);
  };
  zipDialog.showModal();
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
    downloadAllButton.hidden = Boolean(activeCollection?.artist);
    downloadAllButton.disabled = collectionDownloadInProgress || !activeCollection?.downloads?.length;
    downloadAllButton.textContent = collectionDownloadInProgress ? "打包中 · Packing" : "下载全部 · Save all";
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

  // 这页的封面和首张预览只展示左上分镜，使用大图以保留放大后的细节。
  if (source === "images/citrus单行本1-10封面_web/cover_07.jpg") return source;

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

function getCollectionLabel(collection) {
  const edit = meteoryuEdits[collection.id];
  return edit ? `Meteoryu · ${edit}` : getCategoryLabel(collection.category);
}

function getCategoryLabel(categoryId) {
  return formatLabels[categoryId] || categories.find((category) => category.id === categoryId)?.label || categoryId;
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

function imageFileName(collection, index, src, page = index + 1) {
  const edition = collection.images[index]?.edition;
  const name = edition ? safeFileName(`Citrus-新春贺图-${edition.title}`) : `${safeFileName(collection.title)}-${page}`;
  return name + getFileExtension(src);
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

function selectCategory(category, tag = "全部") {
  activeCategory = category;
  activeSubtag = tag;
  tagsExpanded = false;
  renderCategories();
  renderSubtags();
  renderGallery();
}

categoryTabs.addEventListener("click", (event) => {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  const anchor = categoryAnchors[button.dataset.category];
  if (anchor || Object.values(categoryAnchors).includes(location.hash)) {
    history.replaceState(null, "", anchor || "#categoryTabs");
  }
  selectCategory(button.dataset.category);
  categoryTabs.querySelector(".is-active")?.focus({ preventScroll: true });
});

subtagTabs.addEventListener("click", (event) => {
  if (event.target.closest("[data-toggle-tags]")) {
    tagsExpanded = !tagsExpanded;
    renderSubtags();
    subtagTabs.querySelector("[data-toggle-tags]")?.focus({ preventScroll: true });
    return;
  }
  const button = event.target.closest("[data-subtag]");
  if (!button) return;
  activeSubtag = button.dataset.subtag;
  tagsExpanded = false;
  renderSubtags();
  renderGallery();
  subtagTabs.querySelector(".is-active")?.focus();
});

gallery.addEventListener("click", (event) => {
  const tagButton = event.target.closest("[data-filter-tag]");
  if (tagButton) {
    selectCategory(activeCategory, tagButton.dataset.filterTag);
    subtagTabs.querySelector(".is-active")?.focus({ preventScroll: true });
    categoryTabs.scrollIntoView({ block: "start" });
    return;
  }

  const retryButton = event.target.closest("[data-retry-gallery]");
  if (retryButton) {
    retryButton.disabled = true;
    retryButton.textContent = "加载中 · Loading";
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
  const filter = event.target.closest("[data-series]");
  if (filter) {
    filterBooklets(filter.dataset.series);
    return;
  }
  if (event.target.matches("[data-close-collection]")) closeCollection();

  if (event.target.closest("[data-load-more-images]")) {
    visibleCollectionImageCount += IMAGE_BATCH_SIZE;
    renderCollectionImages(false);
    return;
  }

  const imageButton = event.target.closest("[data-image-index]");
  if (imageButton?.dataset.thumbnailAttempt === "failed") {
    delete imageButton.dataset.thumbnailAttempt;
    imageButton.setAttribute("aria-label", `查看第 ${Number(imageButton.dataset.imageIndex) + 1} 张图片 / Open image`);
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
  if (zipDialog.open) return;
  const activeModal = lightbox.classList.contains("is-open")
    ? lightbox
    : collectionModal.classList.contains("is-open") ? collectionModal : null;
  if (activeModal && event.key === "Tab") {
    const buttons = [...activeModal.querySelectorAll("button:not(:disabled), a[href]:not([hidden])")];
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
initPostIndex();
