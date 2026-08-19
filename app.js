(function initializeMarceenLinks() {
  "use strict";

  const platformDefinitions = Object.freeze([
    {
      id: "whatsapp",
      name: "واتساب",
      description: "تواصل معنا عبر واتساب",
      iconPath: "assets/icons/whatsapp.svg",
      allowedHosts: ["wa.me", "whatsapp.com"],
      featured: true,
    },
    {
      id: "instagram",
      name: "إنستغرام",
      description: "تابعنا على إنستغرام",
      iconPath: "assets/icons/instagram.svg",
      allowedHosts: ["instagram.com"],
    },
    {
      id: "facebook",
      name: "فيسبوك",
      description: "تابعنا على فيسبوك",
      iconPath: "assets/icons/facebook.svg",
      allowedHosts: ["facebook.com", "fb.com", "fb.me"],
    },
    {
      id: "twitter",
      name: "إكس (تويتر)",
      description: "تابع آخر أخبارنا",
      iconPath: "assets/icons/twitter.svg",
      allowedHosts: ["x.com", "twitter.com"],
    },
    {
      id: "linkedin",
      name: "لينكدإن",
      description: "تابع أخبار مارسين المهنية",
      iconPath: "assets/icons/linkedin.svg",
      allowedHosts: ["linkedin.com"],
    },
    {
      id: "tiktok",
      name: "تيك توك",
      description: "شاهد مارسين على تيك توك",
      iconPath: "assets/icons/tiktok.svg",
      allowedHosts: ["tiktok.com"],
    },
  ]);

  const socialList = document.querySelector("#socialList");
  const shareButton = document.querySelector("#shareButton");
  const statusToast = document.querySelector("#statusToast");
  const currentYear = document.querySelector("#currentYear");
  const configuredLinks = window.MARCEEN_LINKS ?? {};
  let toastTimer;

  function isAllowedHostname(hostname, allowedHosts) {
    return allowedHosts.some(
      (allowedHost) =>
        hostname === allowedHost || hostname.endsWith(`.${allowedHost}`),
    );
  }

  function getSafeExternalUrl(rawUrl, allowedHosts) {
    if (
      typeof rawUrl !== "string"
      || rawUrl.length === 0
      || rawUrl.length > 2048
    ) {
      return null;
    }

    try {
      const parsedUrl = new URL(rawUrl);
      const hostname = parsedUrl.hostname.toLowerCase();

      const hasCredentials =
        parsedUrl.username.length > 0 || parsedUrl.password.length > 0;

      if (
        parsedUrl.protocol !== "https:" ||
        parsedUrl.port.length > 0 ||
        hasCredentials ||
        !isAllowedHostname(hostname, allowedHosts)
      ) {
        return null;
      }

      return parsedUrl.href;
    } catch (error) {
      if (error instanceof TypeError) {
        return null;
      }

      throw error;
    }
  }

  function createIcon(platform) {
    const iconContainer = document.createElement("span");
    const icon = document.createElement("img");

    iconContainer.className = "social-card__icon";
    icon.src = platform.iconPath;
    icon.alt = "";
    icon.width = 30;
    icon.height = 30;
    icon.setAttribute("aria-hidden", "true");
    iconContainer.append(icon);

    return iconContainer;
  }

  function createCardContent(platform, hasLink) {
    const content = document.createDocumentFragment();
    const textContainer = document.createElement("span");
    const name = document.createElement("strong");
    const description = document.createElement("span");
    const trailing = document.createElement("span");

    textContainer.className = "social-card__text";
    name.className = "social-card__name";
    name.textContent = platform.name;
    description.className = "social-card__description";
    description.textContent = platform.description;
    textContainer.append(name, description);

    trailing.className = hasLink
      ? "social-card__arrow"
      : "social-card__pending-label";
    trailing.textContent = hasLink ? "↗" : "بانتظار الرابط";
    trailing.setAttribute("aria-hidden", "true");

    content.append(createIcon(platform), textContainer, trailing);
    return content;
  }

  function createSocialListItem(platform) {
    const listItem = document.createElement("li");
    const safeUrl = getSafeExternalUrl(
      configuredLinks[platform.id],
      platform.allowedHosts,
    );
    const card = safeUrl
      ? document.createElement("a")
      : document.createElement("div");

    card.className = "social-card";
    card.dataset.platform = platform.id;

    if (platform.featured) {
      card.classList.add("social-card--featured");
    }

    if (safeUrl) {
      card.href = safeUrl;
      card.target = "_blank";
      card.rel = "noopener noreferrer";
      card.setAttribute(
        "aria-label",
        `${platform.name} — ${platform.description} — يفتح في نافذة جديدة`,
      );
    } else {
      card.classList.add("social-card--pending");
      card.setAttribute("aria-disabled", "true");
      card.setAttribute("aria-label", `${platform.name} — الرابط غير مضاف بعد`);
    }

    card.append(createCardContent(platform, Boolean(safeUrl)));
    listItem.append(card);
    return listItem;
  }

  function renderSocialLinks() {
    const fragment = document.createDocumentFragment();

    platformDefinitions.forEach((platform) => {
      fragment.append(createSocialListItem(platform));
    });

    socialList.replaceChildren(fragment);
    socialList.setAttribute("aria-busy", "false");
  }

  function showStatus(message) {
    window.clearTimeout(toastTimer);
    statusToast.textContent = message;
    statusToast.classList.add("toast--visible");

    toastTimer = window.setTimeout(() => {
      statusToast.classList.remove("toast--visible");
    }, 3200);
  }

  function legacyCopyPageUrl() {
    const input = document.createElement("textarea");

    input.value = window.location.href;
    input.setAttribute("readonly", "");
    input.className = "copy-helper";
    document.body.append(input);

    try {
      input.select();
      return document.execCommand("copy");
    } finally {
      input.remove();
    }
  }

  async function copyPageUrl() {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(window.location.href);
        return true;
      } catch (error) {
        if (!(error instanceof DOMException)) {
          throw error;
        }
      }
    }

    return legacyCopyPageUrl();
  }

  async function sharePage() {
    const sharePayload = {
      title: document.title,
      text: "كل قنوات Marceen الرسمية في مكان واحد.",
      url: window.location.href,
    };

    if (navigator.share) {
      try {
        await navigator.share(sharePayload);
        showStatus("تم فتح خيارات المشاركة.");
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
      }
    }

    try {
      const didCopy = await copyPageUrl();
      showStatus(
        didCopy
          ? "تم نسخ رابط الصفحة."
          : "تعذّر النسخ تلقائيًا. انسخ الرابط من شريط العنوان.",
      );
    } catch {
      showStatus("تعذّر النسخ تلقائيًا. انسخ الرابط من شريط العنوان.");
    }
  }

  currentYear.textContent = String(new Date().getFullYear());
  renderSocialLinks();
  shareButton.addEventListener("click", sharePage);
})();
