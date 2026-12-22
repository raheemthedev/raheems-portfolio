"use strict";
const workGrid = document.querySelector(".work-grid");
const workArchive = document.querySelector(".work-archive");
const workDetailsList = document.querySelector(".work-details-list");
const filterButtons = [...document.querySelectorAll(".work-filter")];
const viewButtons = [...document.querySelectorAll(".work-view-button")];
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
if (!workArchive || !workGrid || !workDetailsList || filterButtons.length === 0 || viewButtons.length === 0) {
    throw new Error("Work archive markup is incomplete.");
}
const projectMarkup = (project, index) => {
    const caseStudyHref = `case-study.html?project=${encodeURIComponent(project.number)}`;
    const media = project.image
        ? `<img class="work-card__image work-card__image--still" src="${project.image}" alt="${project.imageAlt ?? project.title}" draggable="false" />${project.hoverImage ? `<img class="work-card__image work-card__image--hover" src="${project.hoverImage}" alt="" aria-hidden="true" draggable="false" />` : ""}`
        : `<div class="work-card__blank" aria-hidden="true"></div>`;
    const content = `
    <div class="work-card__media">${media}</div>
    <div class="work-card__details">
      <div class="work-card__heading">
        <h3 class="line-link">${project.title}</h3>
        <span>View case study <span class="arrow" aria-hidden="true"></span></span>
      </div>
      <p class="work-card__summary">${project.summary}</p>
    </div>
  `;
    return `
    <article class="work-card work-card--${project.style}" data-project="${project.number}" data-category="${project.category}" style="--project-order: ${index};">
      <a href="${caseStudyHref}" aria-label="View ${project.title} case study">${content}</a>
    </article>
  `;
};
workGrid.innerHTML = archiveProjects.map(projectMarkup).join("");
const gridLayouts = [
    "work-card--wide",
    "work-card--offset",
    "work-card--small",
    "work-card--large",
    "work-card--medium",
    "work-card--end",
];
const composeGrid = (visibleCards) => {
    workCards.forEach((card) => card.classList.remove(...gridLayouts));
    workGrid.classList.toggle("is-single", visibleCards.length === 1);
    visibleCards.forEach((card, index) => {
        card.classList.add(gridLayouts[index % gridLayouts.length]);
    });
};
const galleryFrameMarkup = (project, index) => {
    const image = project.gallery?.[index] ?? project.image;
    const content = image
        ? `<img src="${image}" alt="${project.imageAlt ?? project.title} — frame ${index + 1}" draggable="false" />`
        : `<div class="work-card__blank" aria-hidden="true"></div>`;
    const caseStudyHref = `case-study.html?project=${encodeURIComponent(project.number)}`;
    return `<a class="work-gallery__frame" href="${caseStudyHref}" aria-label="View ${project.title} case study frame ${index + 1}" style="--frame-index: ${index};">${content}</a>`;
};
const detailRowMarkup = (project) => {
    const frameCount = Math.max(7, project.gallery?.length ?? 0);
    const frames = Array.from({ length: frameCount }, (_, index) => galleryFrameMarkup(project, index)).join("");
    return `
    <article
      class="work-detail-row"
      data-category="${project.category}"
      role="listitem"
    >
      <div class="work-detail-row__header">
        <div class="work-detail-row__tags">
          ${[project.discipline, ...project.services.slice(0, 2)].map((tag) => `<span>${tag}</span>`).join("")}
        </div>
        <a class="kayak-btn kayak-btn--dark kayak-btn--small" href="case-study.html?project=${encodeURIComponent(project.number)}"><span class="kayak-btn__text">View case study <span class="arrow" aria-hidden="true"></span></span><span class="kayak-btn__bg" aria-hidden="true"></span></a>
      </div>
      <div class="work-detail-row__intro">
        <h3><strong>${project.title}:</strong> ${project.summary}</h3>
        <div class="work-detail-row__copy">
          <p>${project.summary}</p>
          <p>${project.number === "01" ? "The coin-flip idea runs through illustration, typography, and social applications." : project.number === "02" ? "Botanical forms meet an electric palette across posters, motion, and exhibition graphics." : "This slot is reserved for a future case study. Artwork and project information will be added here."}</p>
        </div>
      </div>
      <div class="work-gallery" aria-label="${project.title} project frames">
        <div class="work-gallery__motion">
          <div class="work-gallery__track" style="--gallery-duration: ${42 + Number(project.number) * 2}s;">
            ${frames}
            ${frames}
          </div>
        </div>
      </div>
    </article>
  `;
};
workDetailsList.innerHTML = archiveProjects
    .map((project) => detailRowMarkup(project))
    .join("");
const workCards = [...workGrid.querySelectorAll(".work-card")];
const workDetails = [...workDetailsList.querySelectorAll(".work-detail-row")];
const viewItems = [...workCards, ...workDetails];
const galleryRateFrames = new WeakMap();
const easeGalleryRate = (animation, targetRate, duration = 700) => {
    const existingFrame = galleryRateFrames.get(animation);
    if (existingFrame !== undefined)
        cancelAnimationFrame(existingFrame);
    const startRate = animation.playbackRate;
    const startTime = performance.now();
    const updateRate = (timestamp) => {
        const progress = Math.min((timestamp - startTime) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        animation.playbackRate = startRate + (targetRate - startRate) * eased;
        if (progress < 1) {
            galleryRateFrames.set(animation, requestAnimationFrame(updateRate));
        }
        else {
            galleryRateFrames.delete(animation);
        }
    };
    galleryRateFrames.set(animation, requestAnimationFrame(updateRate));
};
document.querySelectorAll(".work-gallery").forEach((gallery) => {
    const track = gallery.querySelector(".work-gallery__track");
    const getTrackAnimation = () => track?.getAnimations()[0];
    gallery.querySelectorAll(".work-gallery__frame").forEach((frame) => {
        frame.addEventListener("pointerenter", () => gallery.classList.add("is-frame-expanded"));
        frame.addEventListener("pointerleave", () => gallery.classList.remove("is-frame-expanded"));
    });
    gallery.addEventListener("pointerenter", () => {
        const animation = getTrackAnimation();
        if (animation)
            easeGalleryRate(animation, 0, 420);
    });
    gallery.addEventListener("pointerleave", () => {
        gallery.classList.remove("is-frame-expanded");
        const animation = getTrackAnimation();
        if (animation)
            easeGalleryRate(animation, 1, 900);
    });
    gallery.addEventListener("focusin", () => {
        const animation = getTrackAnimation();
        if (animation)
            easeGalleryRate(animation, 0, 420);
    });
    gallery.addEventListener("focusout", () => {
        const animation = getTrackAnimation();
        if (animation)
            easeGalleryRate(animation, 1, 900);
    });
});
const revealCards = () => {
    if (prefersReducedMotion.matches || !("IntersectionObserver" in window)) {
        viewItems.forEach((item) => item.classList.add("is-visible"));
        return;
    }
    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting)
                return;
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
        });
    }, { rootMargin: "0px 0px -8%", threshold: 0.08 });
    viewItems.forEach((item) => observer.observe(item));
};
const filterProjects = (filter) => {
    viewItems.forEach((item) => {
        const shouldShow = filter === "all" || item.dataset.category === filter;
        item.hidden = !shouldShow;
        if (shouldShow)
            item.classList.add("is-visible");
    });
    composeGrid(workCards.filter((card) => !card.hidden));
};
const setView = (view) => {
    workArchive.dataset.view = view;
    const activeItems = view === "details" ? workDetails : workCards;
    activeItems.forEach((item) => item.classList.add("is-visible"));
    viewButtons.forEach((button) => {
        const isActive = button.dataset.viewButton === view;
        button.classList.toggle("is-active", isActive);
        button.setAttribute("aria-pressed", String(isActive));
    });
};
filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
        filterButtons.forEach((item) => {
            const isActive = item === button;
            item.classList.toggle("is-active", isActive);
            item.setAttribute("aria-pressed", String(isActive));
        });
        filterProjects(button.dataset.filter ?? "all");
    });
});
viewButtons.forEach((button) => {
    button.addEventListener("click", () => {
        const view = button.dataset.viewButton === "details" ? "details" : "grid";
        setView(view);
    });
});
revealCards();
composeGrid(workCards);
