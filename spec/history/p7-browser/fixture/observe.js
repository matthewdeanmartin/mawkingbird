(() => {
  const main = document.querySelector("main");
  if (location.origin !== "https://garden.invalid" || !main)
    return { state: "layout" };
  if (main.dataset.challenge) return { state: "verification" };
  if (!main.dataset.viewer) return { state: "login" };
  if (main.dataset.viewer !== "robin") return { state: "changed" };
  if (main.dataset.layout !== "garden") return { state: "layout" };
  const articles = main.querySelectorAll("article");
  const posts = [];
  const seen = new Set();
  let duplicates = 0;
  let skipped = 0;
  for (const article of articles) {
    if (posts.length === 20 || posts.length + duplicates + skipped === 50)
      break;
    const link = article.querySelector("a");
    const match = /^https:\/\/garden\.invalid\/bird\/(\d{1,8})$/.exec(
      link?.href,
    );
    const text = link?.textContent.trim();
    if (!match || !text || text.length > 512) {
      skipped++;
      continue;
    }
    const id = match[1];
    if (seen.has(id)) {
      duplicates++;
      continue;
    }
    seen.add(id);
    posts.push({ id, text });
  }
  return {
    state: "ready",
    viewer: "robin",
    posts,
    duplicates,
    skipped,
    complete: skipped === 0 && posts.length + duplicates === articles.length,
  };
})();
