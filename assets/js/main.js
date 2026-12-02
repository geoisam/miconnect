const DESKTOP_WIDTH = 1080

const PACKAGE_TABLES = ["continuity", "manager", "milink2", "milink1", "miremote", "mistore"]

const THEME_ICONS = {
    light: "light_mode--outlined",
    dark: "dark_mode--outlined",
    auto: "contrast--outlined",
}



function isDesktop() {
    return window.innerWidth >= DESKTOP_WIDTH
}

function formatBytes(bytes) {
    if (typeof bytes !== "number" || isNaN(bytes) || bytes < 0) return "-"
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + " KB"
    if (bytes < 1024 * 1024 * 1024) return (bytes / 1024 / 1024).toFixed(2) + " MB"
    return (bytes / 1024 / 1024 / 1024).toFixed(2) + " GB"
}

function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
    })[ch])
}

function getGlobal(name) {
    try {
        return new Function(`return typeof ${name} === "undefined" ? undefined : ${name}`)()
    } catch (e) {
        console.warn(`数据 ${name} 未加载`, e)
        return undefined
    }
}



function renderPackageRow(item) {
    const version = escapeHtml(item?.version || "-")
    const name = escapeHtml(item?.name || "-")
    const size = formatBytes(item?.size)
    const src = typeof item?.src === "string" ? item.src.trim() : ""

    const action = src
        ? `<mdui-button variant="tonal" href="${escapeHtml(src)}" target="_blank">官链下载</mdui-button>`
        : `<mdui-button disabled>暂无直链</mdui-button>`

    return `
        <div class="pkg-item">
            <div class="pkg-info">
                <div class="pkg-version">v${version}</div>
                <div class="pkg-name">${name}</div>
            </div>
            <div class="pkg-size">${size}</div>
            <div class="pkg-action">${action}</div>
        </div>
    `
}

function renderPackageList(list) {
    const rows = Array.isArray(list) && list.length
        ? list.map(renderPackageRow).join("")
        : `<div class="pkg-empty">暂无数据</div>`

    return `<div class="pkg-list">${rows}</div>`
}

function renderDownloadList(list) {
    if (!Array.isArray(list) || !list.length) {
        return `<div class="pkg-empty">暂无数据</div>`
    }

    const rows = list.map((item) => `
        <div class="pkg-item">
            <div class="pkg-info">
                <div class="pkg-version">${escapeHtml(item?.name || "-")}</div>
                <div class="pkg-name">${escapeHtml(item?.link || "")}</div>
            </div>
            <div class="pkg-action">
                <mdui-button variant="tonal" href="${escapeHtml(item?.link || "#")}" target="_blank" rel="noopener noreferrer">前往</mdui-button>
            </div>
        </div>
    `).join("")

    return `<div class="pkg-list">${rows}</div>`
}

function renderReferences(list) {
    if (!Array.isArray(list) || !list.length) {
        return `<div class="pkg-empty">暂无数据</div>`
    }

    const items = list.map((item) =>
        `<li><a href="${escapeHtml(item?.link || "#")}" target="_blank" rel="noopener noreferrer">${escapeHtml(item?.title || item?.link || "")}</a></li>`
    ).join("")

    return `<ul>${items}</ul>`
}



function renderSection(key, list, renderer) {
    const container = document.querySelector(`[data-table="${key}"]`)
    const chip = document.querySelector(`[data-count="${key}"]`)

    if (chip) {
        chip.textContent = `${Array.isArray(list) ? list.length : 0} 个安装包`
    }

    if (container) {
        container.innerHTML = renderer(list)
    }
}

function initContent() {
    PACKAGE_TABLES.forEach((key) => {
        renderSection(key, getGlobal(key), renderPackageList)
    })

    renderSection("download", getGlobal("download"), renderDownloadList)
    renderSection("referer", getGlobal("references"), renderReferences)
}



function initAppTheme() {
    const menu = document.querySelector("#top-bar .theme")
    const icon = document.querySelector("#top-bar .mode")
    const savedTheme = localStorage.getItem("theme") || "auto"

    function applyTheme(mode) {
        mdui.setTheme(mode)
        localStorage.setItem("theme", mode)
        if (icon) icon.icon = THEME_ICONS[mode] || THEME_ICONS.auto
    }

    applyTheme(savedTheme)
    if (menu) menu.value = savedTheme

    document.documentElement.style.removeProperty("color-scheme")

    document.querySelectorAll("#top-bar .theme .item").forEach((item) => {
        item.addEventListener("click", (e) => {

            if (item.hasAttribute("selected")) {
                e.preventDefault()
                e.stopPropagation()
                return
            }
            applyTheme(e.currentTarget.getAttribute("value"))
        })
    })
}



function initDrawer() {
    const drawer = document.querySelector("#nav-drawer")
    const menuBtn = document.querySelector("#menu-btn")
    if (!drawer || !menuBtn) return

    function applyMode() {
        const toDesktop = isDesktop()

        const finalize = () => {
            if (isDesktop() !== toDesktop) return
            drawer.modal = !toDesktop
            drawer.open = toDesktop
        }

        if (drawer.open) {
            drawer.addEventListener("closed", finalize, { once: true })
            setTimeout(finalize, 600)
            drawer.open = false
        } else {
            finalize()
        }
    }

    applyMode()
    
    menuBtn.addEventListener("click", () => {
        drawer.open = !drawer.open
    })

    drawer.querySelectorAll("mdui-list-item[href]").forEach((item) => {
        item.addEventListener("click", () => {
            if (!isDesktop()) drawer.open = false
        })
    })

    let lastDesktop = isDesktop()
    window.addEventListener("resize", () => {
        const desktop = isDesktop()
        if (desktop === lastDesktop) return
        lastDesktop = desktop
        applyMode()
    })
}



function initBackToTop() {
    const btn = document.querySelector("#back-to-top")
    if (!btn) return

    window.addEventListener("scroll", () => {
        btn.classList.toggle("visible", window.scrollY >= 520)
    }, { passive: true })

    btn.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: "smooth" })
    })
}



document.addEventListener("DOMContentLoaded", () => {
    initDrawer()
    initBackToTop()
    initContent()
    initAppTheme()
})
