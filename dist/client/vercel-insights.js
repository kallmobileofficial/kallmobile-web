(() => {
    if (window.location.protocol !== "https:") return;

    const removeUrlDetails = (event) => {
        const url = new URL(event.url, window.location.origin);
        url.search = "";
        url.hash = "";
        return { ...event, url: url.href };
    };

    window.va ??= (...args) => (window.vaq ??= []).push(args);
    window.si ??= (...args) => (window.siq ??= []).push(args);
    window.va("beforeSend", removeUrlDetails);
    window.si("beforeSend", removeUrlDetails);

    for (const source of ["/_vercel/insights/script.js", "/_vercel/speed-insights/script.js"]) {
        const script = document.createElement("script");
        script.src = source;
        script.async = true;
        document.head.append(script);
    }
})();
