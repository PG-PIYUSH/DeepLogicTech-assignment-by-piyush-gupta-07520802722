async function loadStories() {
  const list = document.getElementById("stories-list");
  list.innerHTML = "<li>Loading...</li>";

  try {
    const res = await fetch("/getTimeStories");
    if (!res.ok) throw new Error("Failed to fetch stories");
    const stories = await res.json();

    list.innerHTML = "";
    stories.forEach((story) => {
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.href = story.link;
      a.textContent = story.title;
      a.target = "_blank";
      li.appendChild(a);
      list.appendChild(li);
    });
  } catch (e) {
    list.innerHTML = "<li>Failed to load stories.</li>";
    console.error(e);
  }
}

window.addEventListener("DOMContentLoaded", loadStories);
